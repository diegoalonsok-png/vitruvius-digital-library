#!/usr/bin/env python3
"""Evaluación de la capa semántica precalculada sobre De architectura.

Compara, con el banco independiente data/eval/vitruvia-semantic-queries.json:
  * BM25: aproximación del BM25 del navegador (mismos fragmentos y términos;
    sin la ampliación de vocabulario académico de vitruvia-ai.js);
  * E5 denso: el índice precalculado por build-vitruvia-semantic-vectors.py;
  * Híbrido RRF: fusión 1/(60+r) de ambos, como en vitruvia-ai.js.
Métrica: acierto en los 10 primeros (capítulo) y rango recíproco medio (MRR@10).
No usa el banco de 50 preguntas ambiguas. Un acierto no es prueba filológica.
"""
from __future__ import annotations
import argparse, importlib.util, json, math, sys
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("vs", ROOT / "scripts" / "build-vitruvia-semantic-vectors.py")
vs = importlib.util.module_from_spec(spec); spec.loader.exec_module(vs)


def main() -> int:
    import numpy as np
    ap = argparse.ArgumentParser()
    ap.add_argument("--model-dir", type=Path, required=True)
    ap.add_argument("--vectors", type=Path, required=True)
    ap.add_argument("--report", type=Path)
    ap.add_argument("--k", type=int, default=10)
    args = ap.parse_args()
    bank = json.loads((ROOT / "data/eval/vitruvia-semantic-queries.json").read_text(encoding="utf-8"))
    manifest = json.loads((args.vectors / "manifest.json").read_text(encoding="utf-8"))
    rows, mats = [], []
    for e in manifest["editions"]:
        if e.get("workId") != bank["work"]:
            continue
        name = e["rowsFile"].removesuffix(".rows.json")
        for line in (args.vectors / f"{name}.inputs.jsonl").read_text(encoding="utf-8").splitlines():
            r = json.loads(line)
            locus = r["id"][len(e["path"]) + 1:].rsplit(":", 1)[0]
            rows.append({"locus": locus, "text": r["input"]})
        mats.append(np.load(args.vectors / f"{name}.f32.npy"))
    matrix = np.concatenate(mats)
    # BM25 (k1 1,4 · b 0,72, como vitruvia-ai.js) sobre los mismos fragmentos.
    tfs = [Counter(vs.terms(r["text"].split(". ", 1)[-1])) for r in rows]
    lens = [sum(t.values()) for t in tfs]; avg = sum(lens) / len(lens); n = len(rows)
    df = Counter(t for tf in tfs for t in tf)
    def bm25(q):
        qt = set(vs.terms(q)); out = []
        for i, tf in enumerate(tfs):
            s = 0.0
            for t in qt:
                f = tf.get(t, 0)
                if f:
                    idf = math.log(1 + (n - df[t] + .5) / (df[t] + .5))
                    s += idf * f * 2.4 / (f + 1.4 * (1 - .72 + .72 * lens[i] / avg))
            out.append(s)
        return np.array(out)
    model = vs.E5(args.model_dir)
    def ranks(scores, positive_only=False):
        order = np.argsort(-scores, kind="stable")
        if positive_only:
            order = [i for i in order if scores[i] > 0]
        return list(order)
    def evaluate(order, gold):
        for pos, i in enumerate(order[: args.k]):
            if any(rows[i]["locus"].startswith(g) for g in gold):
                return 1, 1 / (pos + 1)
        return 0, 0.0
    table, totals = [], {m: [0, 0.0] for m in ("bm25", "dense", "hybrid")}
    for case in bank["cases"]:
        qv = model.encode(["query: " + case["q"]])[0]
        dense = matrix @ qv
        lex = bm25(case["q"])
        lo, do = ranks(lex, True), ranks(dense)
        lr = {i: p + 1 for p, i in enumerate(lo)}; dr = {i: p + 1 for p, i in enumerate(do)}
        fused = np.array([1 / (60 + lr.get(i, n + 1)) + 1 / (60 + dr[i]) for i in range(n)])
        res = {"q": case["q"], "lang": case["lang"], "gold": case["gold"]}
        for m, order in (("bm25", lo), ("dense", do), ("hybrid", ranks(fused))):
            hit, rr = evaluate(order, case["gold"])
            res[m] = {"hit": hit, "rr": round(rr, 3), "top": [rows[i]["locus"] for i in order[:3]]}
            totals[m][0] += hit; totals[m][1] += rr
        table.append(res)
    N = len(bank["cases"])
    summary = {m: {"hit@10": f"{v[0]}/{N}", "mrr@10": round(v[1] / N, 3)} for m, v in totals.items()}
    lines = ["### Vitruvia · índice semántico precalculado: evaluación", "",
             f"Banco independiente: {N} consultas parafrásticas en es/en/fr/it/de sobre De architectura (capítulo como unidad).", "",
             "| Motor | Aciertos en 10 | MRR@10 |", "| --- | --- | --- |"]
    for m, label in (("bm25", "BM25 (aprox. del navegador)"), ("dense", "E5 denso precalculado"), ("hybrid", "Híbrido RRF")):
        lines.append(f"| {label} | {summary[m]['hit@10']} | {summary[m]['mrr@10']} |")
    lines += ["", "| Consulta | Lengua | BM25 | E5 | Híbrido |", "| --- | --- | --- | --- | --- |"]
    for r in table:
        mk = lambda m: ("✓ " if r[m]["hit"] else "✗ ") + ", ".join(r[m]["top"])
        lines.append(f"| {r['q']} | {r['lang']} | {mk('bm25')} | {mk('dense')} | {mk('hybrid')} |")
    lines += ["", "La similitud semántica propone candidatos; no es prueba textual. Manda la edición."]
    print("\n".join(lines))
    if args.report:
        args.report.write_text(json.dumps({"summary": summary, "cases": table, "model": manifest["model"], "built": manifest["built"]}, ensure_ascii=False, indent=1), encoding="utf-8")
    return 0


if __name__ == "__main__":
    sys.exit(main())
