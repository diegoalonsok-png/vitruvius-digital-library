#!/usr/bin/env python3
"""Vitruvia · índice semántico precalculado (capa adicional, no sustituye nada).

Calcula, UNA sola vez y fuera del navegador, los vectores E5 de los mismos
fragmentos que el modo «IA semántica» de Vitruvia (assets/vitruvia-ai.js)
cotejaba en cada búsqueda. Así el navegador del lector sólo calcula el vector
de la consulta y puede además recuperar pasajes afines por sentido aunque no
compartan palabras con ella, también entre lenguas.

Fidelidad con el navegador (comprobada por scripts/test-vitruvia-semantic-vectors.mjs):
  * mismo modelo y misma cuantización: Xenova/multilingual-e5-small, ONNX q8
    (onnx/model_quantized.onnx), el archivo que descarga transformers.js;
  * mismo texto de entrada: "passage: " + título + ". " + fragmento[:1100],
    con el mismo troceado (340 palabras, solape 48) y el mismo filtro (>= 4
    términos) que prepareCorpus() de vitruvia-ai.js;
  * misma identidad de fragmento: ruta + ":" + locus + ":" + n.º de trozo;
  * huella FNV-1a de cada texto de entrada: el navegador la recalcula y, si la
    edición cambió, ignora el vector precalculado y vuelve al cálculo en vivo.

Almacenamiento (AGENTS.md §1): los índices semánticos derivados de los libros
van a Cloudflare R2, nunca a GitHub. Este script escribe SIEMPRE fuera del
repositorio (--output) y sólo sube a R2 con --publish y credenciales R2_*.
Nunca borra ni sobrescribe objetos existentes de R2: cada versión usa un
prefijo propio y se niega a escribir sobre una clave ya presente.

No modifica ediciones, traducciones, folios ni los motores existentes
(build-embeddings.py, build-semantic-index.py, services/vitruvia-torch).

Uso:
  python scripts/build-vitruvia-semantic-vectors.py --dry-run --output /tmp/vs
  python scripts/build-vitruvia-semantic-vectors.py --model-dir /tmp/e5 --output /tmp/vs
  python scripts/build-vitruvia-semantic-vectors.py --model-dir /tmp/e5 --output /tmp/vs --publish
"""
from __future__ import annotations

import argparse
import datetime as dt
import hashlib
import json
import os
import subprocess
import sys
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
REGISTRY = ROOT / "data" / "classics-corpus" / "search-registry.json"
AI_CORPORA = ROOT / "data" / "ai-corpora.json"
MODEL_REPO = "Xenova/multilingual-e5-small"
MODEL_FILE = "onnx/model_quantized.onnx"
INDEX_VERSION = "v1"
R2_PREFIX = f"semantic/e5-small-q8/{INDEX_VERSION}/"
PUBLIC_BASE = "https://libros.vitruvius-digital-library.org/"
MAX_WORDS, OVERLAP, INPUT_CHARS = 340, 48, 1100

# Copia literal del conjunto `stop` de assets/vitruvia-ai.js (sólo decide el
# filtro de fragmentos con menos de cuatro términos; no ordena nada).
STOP = set("de del la el los las un una unos unas y en por para a al con del sobre the of and for in on a an is are it into le les des du et il elle un une auf die der das und ein eine di degli della che".split(" "))


# ---------------------------------------------------------------- texto ----
def js_ws(ch: str) -> bool:
    """Equivalente de \\s en JavaScript (ECMAScript WhiteSpace + LineTerminator)."""
    return ch in "\t\n\v\f\r \u00a0\u1680\u2028\u2029\u202f\u205f\u3000\ufeff" or "\u2000" <= ch <= "\u200a"


def as_string(value) -> str:
    """asString(): String(s||"").replace(/\\s+/g," ").trim()."""
    s = "" if value in (None, False, 0, "") else str(value)
    out, last_ws = [], False
    for ch in s:
        if js_ws(ch):
            if not last_ws:
                out.append(" ")
            last_ws = True
        else:
            out.append(ch)
            last_ws = False
    return "".join(out).strip(" ")


def normalize(value: str) -> str:
    """normalize() de vitruvia-ai.js: NFD, sin marcas, minúsculas, σ, sólo letras/números."""
    s = unicodedata.normalize("NFD", str(value or ""))
    s = "".join(c for c in s if not unicodedata.category(c).startswith("M")).lower()
    s = s.replace("ς", "σ").replace("ϲ", "σ")
    out = []
    for ch in s:
        cat = unicodedata.category(ch)
        out.append(ch if cat[0] in "LN" or js_ws(ch) else " ")
    return as_string("".join(out))


def utf16_len(s: str) -> int:
    return len(s.encode("utf-16-le")) // 2


def utf16_slice(s: str, n: int) -> str:
    """String.prototype.slice(0,n): corta en unidades UTF-16, como el navegador."""
    b = s.encode("utf-16-le")[: 2 * n]
    return b.decode("utf-16-le", errors="ignore")


def terms(s: str) -> list[str]:
    return [t for t in normalize(s).split(" ") if utf16_len(t) > 1 and t not in STOP]


def slice_into_chunks(raw: str, max_words=MAX_WORDS, overlap=OVERLAP) -> list[str]:
    words = [w for w in as_string(raw).split(" ") if w]
    if len(words) <= max_words:
        return [" ".join(words)]
    out, step, i = [], max_words - overlap, 0
    while i < len(words):
        part = " ".join(words[i : i + max_words])
        if part:
            out.append(part)
        if i + max_words >= len(words):
            break
        i += step
    return out


def fnv1a(s: str) -> str:
    """FNV-1a de 32 bits sobre unidades UTF-16 (idéntico en assets/vitruvia-semantic-dense.js)."""
    h = 0x811C9DC5
    b = s.encode("utf-16-le")
    for i in range(0, len(b), 2):
        h ^= b[i] | (b[i + 1] << 8)
        h = (h * 0x01000193) & 0xFFFFFFFF
    return f"{h:08x}"


# -------------------------------------------------------------- fuentes ----
def load_sources() -> list[dict]:
    """Reproduce loadSources() de vitruvia-ai.js: registro + data/ai-corpora.json."""
    by_path: dict[str, dict] = {}
    registry = json.loads(REGISTRY.read_text(encoding="utf-8"))
    for e in registry.get("entries", []):
        if e.get("format") not in ("json-passages", "structured-bilingual"):
            continue
        p = e.get("path")
        if not isinstance(p, str) or p in by_path:
            continue
        by_path[p] = {"url": p, "workId": e.get("workId"), "workTitle": e.get("title"),
                      "author": e.get("author"), "edition": e.get("edition") or e.get("language"),
                      "language": e.get("language"), "format": e.get("format")}
    manifest = json.loads(AI_CORPORA.read_text(encoding="utf-8"))
    for e in manifest.get("sources", []):
        by_path[e["url"]] = {**by_path.get(e["url"], {}), **e}
    return list(by_path.values())


def scope_sources(sources: list[dict], scope: str) -> list[dict]:
    if scope == "ai-corpora":
        wanted = [e["url"] for e in json.loads(AI_CORPORA.read_text(encoding="utf-8"))["sources"]]
        by = {s["url"]: s for s in sources}
        return [by[u] for u in wanted if u in by and not u.startswith("https://")]
    if scope == "vitruvius":
        return [s for s in sources if s.get("workId") == "vitruvius" and not s["url"].startswith("https://")]
    raise SystemExit("Alcance desconocido: " + scope)


def fragments(source: dict) -> tuple[list[dict], str]:
    """Fragmentos de una edición, idénticos a los documentos de prepareCorpus()."""
    path = ROOT / source["url"]
    raw = path.read_bytes()
    data = json.loads(raw.decode("utf-8"))
    title = source.get("workTitle") or data.get("title") or "Texto antiguo"
    rows = []
    for passage in data.get("passages", []):
        locus = passage.get("locus") if isinstance(passage, dict) else None
        if not isinstance(locus, str) or not locus.strip():
            continue
        original = as_string(passage.get("latin") or passage.get("original") or passage.get("greek") or passage.get("text") or "")
        translation = as_string(passage.get("translation") or "")
        for n, chunk in enumerate(slice_into_chunks(original + " " + translation)):
            if len(terms(chunk)) < 4:
                continue
            text = "passage: " + title + ". " + utf16_slice(chunk, INPUT_CHARS)
            rows.append({"id": f"{source['url']}:{locus}:{n}", "locus": locus, "chunk": n,
                         "h": fnv1a(text), "input": text})
    return rows, hashlib.sha256(raw).hexdigest()


# --------------------------------------------------------------- modelo ----
class E5:
    """multilingual-e5-small ONNX q8 con pooling medio y L2, como transformers.js."""

    def __init__(self, model_dir: Path):
        import numpy as np
        import onnxruntime as ort
        from tokenizers import Tokenizer
        self.np = np
        self.tok = Tokenizer.from_file(str(model_dir / "tokenizer.json"))
        self.tok.enable_truncation(512)
        self.tok.enable_padding(pad_id=self.tok.token_to_id("<pad>") or 0, pad_token="<pad>")
        opts = ort.SessionOptions()
        opts.intra_op_num_threads = os.cpu_count() or 2
        self.sess = ort.InferenceSession(str(model_dir / MODEL_FILE), opts, providers=["CPUExecutionProvider"])
        self.inputs = {i.name for i in self.sess.get_inputs()}

    def encode(self, texts: list[str]):
        np = self.np
        enc = self.tok.encode_batch(texts)
        ids = np.array([e.ids for e in enc], dtype=np.int64)
        mask = np.array([e.attention_mask for e in enc], dtype=np.int64)
        feed = {"input_ids": ids, "attention_mask": mask}
        if "token_type_ids" in self.inputs:
            feed["token_type_ids"] = np.zeros_like(ids)
        hidden = self.sess.run(None, feed)[0]
        m = mask[..., None].astype(np.float32)
        pooled = (hidden * m).sum(1) / np.clip(m.sum(1), 1, None)
        norm = np.linalg.norm(pooled, axis=1, keepdims=True)
        return (pooled / np.clip(norm, 1e-12, None)).astype(np.float32)


def quantize(vectors):
    """int8 con escala por fila: q = round(v / s * 127), s = max|v| de la fila."""
    import numpy as np
    scale = np.abs(vectors).max(axis=1)
    scale[scale == 0] = 1
    q = np.clip(np.rint(vectors / scale[:, None] * 127), -127, 127).astype(np.int8)
    return q, (scale / 127).astype(np.float32)


def slug(url: str) -> str:
    return url.replace("data/", "", 1).replace("/", "__").removesuffix(".json")


# ------------------------------------------------------------- principal ----
def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--scope", default="ai-corpora", choices=["ai-corpora", "vitruvius"])
    ap.add_argument("--model-dir", type=Path, help="carpeta con tokenizer.json y onnx/model_quantized.onnx")
    ap.add_argument("--output", type=Path, required=True, help="carpeta de salida FUERA del repositorio")
    ap.add_argument("--batch-size", type=int, default=32)
    ap.add_argument("--dry-run", action="store_true", help="sólo fragmentos y huellas, sin modelo")
    ap.add_argument("--publish", action="store_true", help="subir a R2 (requiere R2_*)")
    args = ap.parse_args()

    out = args.output.resolve()
    if out == ROOT or ROOT in out.parents:
        raise SystemExit("AGENTS.md §1: la salida debe quedar fuera del repositorio.")
    out.mkdir(parents=True, exist_ok=True)

    sources = scope_sources(load_sources(), args.scope)
    if not sources:
        raise SystemExit("No hay fuentes en el alcance pedido.")
    model = None if args.dry_run else E5(args.model_dir)
    try:
        commit = subprocess.check_output(["git", "-C", str(ROOT), "rev-parse", "HEAD"], text=True).strip()
    except Exception:
        commit = ""
    editions, total = [], 0
    for source in sources:
        rows, sha = fragments(source)
        name = slug(source["url"])
        meta = {"path": source["url"], "workId": source.get("workId"), "workTitle": source.get("workTitle"),
                "language": source.get("language"), "edition": source.get("edition"),
                "sourceSha256": sha, "rows": len(rows)}
        rows_doc = {"schema": 1, "path": source["url"], "sourceSha256": sha,
                    "rows": [[r["locus"], r["chunk"], r["h"]] for r in rows]}
        if model is not None:
            import numpy as np
            vecs = []
            for i in range(0, len(rows), args.batch_size):
                vecs.append(model.encode([r["input"] for r in rows[i : i + args.batch_size]]))
                print(f"  {name}: {min(i + args.batch_size, len(rows))}/{len(rows)}", flush=True)
            matrix = np.concatenate(vecs) if vecs else np.zeros((0, 384), np.float32)
            q, scale = quantize(matrix)
            blob = q.tobytes(order="C") + scale.astype("<f4").tobytes()
            (out / f"{name}.bin").write_bytes(blob)
            centroid = matrix.mean(0)
            centroid /= max(float(np.linalg.norm(centroid)), 1e-12)
            meta.update({"vectors": f"{name}.bin", "vectorsSha256": hashlib.sha256(blob).hexdigest(),
                         "centroid": [round(float(x), 5) for x in centroid]})
            np.save(out / f"{name}.f32.npy", matrix)  # sólo para la evaluación local; no se publica
        rows_bytes = json.dumps(rows_doc, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
        (out / f"{name}.rows.json").write_bytes(rows_bytes)
        meta.update({"rowsFile": f"{name}.rows.json", "rowsSha256": hashlib.sha256(rows_bytes).hexdigest()})
        (out / f"{name}.inputs.jsonl").write_text("".join(json.dumps({"id": r["id"], "h": r["h"], "input": r["input"]}, ensure_ascii=False) + "\n" for r in rows), encoding="utf-8")
        editions.append(meta)
        total += len(rows)
        print(f"{source['url']}: {len(rows)} fragmentos", flush=True)

    manifest = {
        "schema": 1, "version": INDEX_VERSION, "scope": args.scope,
        "model": MODEL_REPO, "modelFile": MODEL_FILE, "runtime": "@huggingface/transformers@3.8.1 · dtype q8",
        "pooling": "mean", "normalize": True, "dimensions": 384,
        "dtype": "int8-rowscale", "layout": "int8[rows×384] seguido de float32[rows] (escala por fila, little-endian)",
        "queryPrefix": "query: ", "passageInput": "passage: <título>. <fragmento[:1100]>",
        "chunking": {"maxWords": MAX_WORDS, "overlap": OVERLAP, "minTerms": 4},
        "fingerprint": "FNV-1a 32 bits sobre UTF-16 del texto de entrada",
        "modelSha256": (hashlib.sha256((args.model_dir / MODEL_FILE).read_bytes()).hexdigest() if model is not None else ""),
        "rows": total, "editions": editions, "commit": commit,
        "built": dt.datetime.now(dt.timezone.utc).replace(microsecond=0).isoformat(),
        "authority": "Recuperación orientativa: la similitud semántica no es prueba textual; manda la edición.",
    }
    (out / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"Total: {total} fragmentos en {len(editions)} ediciones → {out}")

    if args.publish:
        if args.dry_run:
            raise SystemExit("--publish no se combina con --dry-run")
        publish(out, editions)
    return 0


def publish(out: Path, editions: list[dict]) -> None:
    import boto3
    from botocore.exceptions import ClientError
    # Mismo criterio que los demás guiones de R2 del repositorio: si los secretos
    # de cuenta y depósito no están definidos, se usan la cuenta y el depósito de
    # la biblioteca (el que sirve libros.vitruvius-digital-library.org).
    account = os.environ.get("R2_ACCOUNT_ID") or "4e936bf2c4f185a87075ca506de93e69"
    s3 = boto3.client("s3", region_name="auto",
                      endpoint_url="https://" + account + ".r2.cloudflarestorage.com",
                      aws_access_key_id=os.environ["R2_ACCESS_KEY_ID"],
                      aws_secret_access_key=os.environ["R2_SECRET_ACCESS_KEY"])
    bucket = os.environ.get("R2_BUCKET") or "vitruvius-bibliotheca"
    files = [f for e in editions for f in (e["vectors"], e["rowsFile"])] + ["manifest.json"]
    for name in files:  # el manifiesto va último: sin él, el navegador no usa nada
        key = R2_PREFIX + name
        try:
            s3.head_object(Bucket=bucket, Key=key)
            raise SystemExit(f"Ya existe {key}: no se sobrescribe. Subir con una versión nueva.")
        except ClientError as error:
            if error.response.get("Error", {}).get("Code") not in ("404", "NoSuchKey", "NotFound"):
                raise
        body = (out / name).read_bytes()
        ctype = "application/json; charset=utf-8" if name.endswith(".json") else "application/octet-stream"
        s3.put_object(Bucket=bucket, Key=key, Body=body, ContentType=ctype,
                      CacheControl="public, max-age=31536000, immutable")
        got = s3.get_object(Bucket=bucket, Key=key)["Body"].read()
        if hashlib.sha256(got).digest() != hashlib.sha256(body).digest():
            raise SystemExit(f"Verificación fallida en {key}")
        print(f"R2 ✓ {key} ({len(body)} bytes)")
    print("Manifiesto público:", PUBLIC_BASE + R2_PREFIX + "manifest.json")


if __name__ == "__main__":
    sys.exit(main())
