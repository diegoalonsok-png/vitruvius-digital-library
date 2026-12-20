#!/usr/bin/env python3
"""Catalogus federatus CTS · construcción reproducible.

Reúne, en fichas livianas, todas las obras con URN CTS que cinco repositorios
abiertos publican en TEI EpiDoc, para que la Bibliotheca las abra en el momento
desde su fuente, sin copiar ningún texto a GitHub ni a Cloudflare R2
(AGENTS.md §1-§2: aquí sólo se guardan metadatos).

Fuente de cada ficha: los archivos __cts__.xml (inventario CTS de grupo textual
y de obra) de cada repositorio, leídos en un commit fijo. Sólo entra una
versión (edición, traducción o comentario) cuando el archivo XML que la
contiene existe de verdad en el árbol de ese commit; las URN provisionales
«tmp…» de Patrologia Latina quedan fuera porque no son identificadores CTS
asignados y sus archivos carecen de título y de licencia.

Uso (con clones superficiales y dispersos de los repositorios, sólo __cts__.xml):
  git clone --depth 1 --filter=blob:none --no-checkout --sparse URL DIR
  git -C DIR sparse-checkout set --no-cone '**/__cts__.xml' && git -C DIR checkout
  python3 scripts/build-catalogus-federatus.py --src perseus-grc=DIR --src perseus-lat=DIR \
     --src first1k=DIR --src csel=DIR --src pl=DIR

No usa la red: el resultado depende sólo de los commits leídos.
"""
import argparse, json, os, re, subprocess, sys
import xml.etree.ElementTree as ET
from datetime import date

NS = {"ti": "http://chs.harvard.edu/xmlns/cts"}
XL = "{http://www.w3.org/XML/1998/namespace}lang"
OUT = "data/catalogus-federatus"

CORPORA = {
    "perseus-grc": {
        "repositorio": "PerseusDL/canonical-greekLit",
        "nombre": "Perseus Digital Library · canonical-greekLit",
        "institucion": "Perseus Digital Library, Tufts University",
        "licencia": "CC BY-SA 4.0",
        "licencia_fuente": "license.md del repositorio",
        "fiabilidad": "A",
        "fiabilidad_texto": "Ediciones impresas de referencia transcritas y codificadas en TEI EpiDoc por Perseus; texto revisado por el proyecto, sin aparato crítico completo.",
    },
    "perseus-lat": {
        "repositorio": "PerseusDL/canonical-latinLit",
        "nombre": "Perseus Digital Library · canonical-latinLit",
        "institucion": "Perseus Digital Library, Tufts University",
        "licencia": "CC BY-SA 4.0",
        "licencia_fuente": "license.md del repositorio",
        "fiabilidad": "A",
        "fiabilidad_texto": "Ediciones impresas de referencia transcritas y codificadas en TEI EpiDoc por Perseus; texto revisado por el proyecto, sin aparato crítico completo.",
    },
    "first1k": {
        "repositorio": "OpenGreekAndLatin/First1KGreek",
        "nombre": "Open Greek and Latin · First Thousand Years of Greek",
        "institucion": "Open Greek and Latin (Universidad de Leipzig, Tufts University, Harvard CHS)",
        "licencia": "CC BY-SA 4.0",
        "licencia_fuente": "license.md del repositorio",
        "fiabilidad": "B",
        "fiabilidad_texto": "Ediciones impresas de dominio público digitalizadas y codificadas en TEI; el grado de corrección varía de una obra a otra.",
    },
    "csel": {
        "repositorio": "OpenGreekAndLatin/csel-dev",
        "nombre": "Open Greek and Latin · Corpus Scriptorum Ecclesiasticorum Latinorum (CSEL)",
        "institucion": "Open Greek and Latin, Universidad de Leipzig",
        "licencia": "CC BY-SA 4.0",
        "licencia_fuente": "encabezado TEI de cada archivo (el repositorio no tiene archivo de licencia); el lector muestra la licencia que declara el archivo abierto",
        "fiabilidad": "C",
        "fiabilidad_texto": "Versión EpiDoc «corregida por máquina» (README del repositorio) de volúmenes del CSEL en dominio público: OCR con corrección automática, no revisado palabra por palabra.",
    },
    "pl": {
        "repositorio": "OpenGreekAndLatin/patrologia_latina-dev",
        "nombre": "Open Greek and Latin · Patrologia Latina (Migne)",
        "institucion": "Open Greek and Latin, Universidad de Leipzig",
        "licencia": "CC BY-SA 4.0",
        "licencia_fuente": "encabezado TEI de cada archivo (el repositorio no tiene archivo de licencia); el lector muestra la licencia que declara el archivo abierto",
        "fiabilidad": "C",
        "fiabilidad_texto": "Versión EpiDoc «corregida por máquina» (README del repositorio) de la Patrologia Latina de Migne: OCR con corrección automática, no revisado palabra por palabra.",
    },
}

LOCAL_READER = ["data/clasicos-perseus.json", "data/clasicos-perseus-extra.json"]


def clean(s, n=None):
    s = re.sub(r"\s+", " ", s or "").strip()
    return s[:n].rstrip() + "…" if n and len(s) > n else s


def git(d, *args):
    return subprocess.run(["git", "-C", d, *args], capture_output=True, text=True, check=True).stdout


def local_reader_ids():
    ids = {}
    for f in LOCAL_READER:
        data = json.load(open(f, encoding="utf-8"))
        for w in data.get("works", data if isinstance(data, list) else []):
            u = w.get("urn", "")
            if u.startswith("urn:cts:") and w.get("id"):
                ids.setdefault(u, w["id"])
    return ids


ENGLISH = re.compile(r" (the|of|on|and|against|for|to|war|letters|speech|speeches|life|lives|concerning|about|with|from|book|books|treatise|oration|history|histories|works) ")
GREEK = re.compile(r"[\u0370-\u03ff\u1f00-\u1fff]")
def original_title(w, title):
    """Título en lengua original, tomado del rótulo de una edición en griego o latín del mismo
    inventario __cts__.xml. Solo se acepta si el inventario lo declara: rótulo de una edición cuyo
    idioma es grc o lat, distinto del título de la obra y de los rótulos de sus traducciones, y, en
    griego, escrito en alfabeto griego. Nada se traduce ni se completa por conjetura."""
    tr = {clean(x.text or "").lower() for v in w.findall("ti:translation", NS) for x in v.findall("ti:label", NS)}
    for v in w.findall("ti:edition", NS):
        lang = v.get(XL) or w.get(XL) or ""
        for lab in v.findall("ti:label", NS):
            t = clean(lab.text or "", 200)
            if not t or t.lower() == title.lower() or t.lower() in tr:
                continue
            if lang == "grc" and GREEK.search(t):
                return t
            # En latín el título de la obra suele estar ya en latín; el rótulo de la edición solo se
            # toma cuando el título de la obra está en inglés (p. ej. «On Architecture»), porque en los
            # demás casos el rótulo describe la edición (recensio, selección) y no la obra.
            if (lang in ("lat", "la") and not GREEK.search(t) and (lab.get(XL) or lang) in ("lat", "la")
                    and ENGLISH.search(" " + title.lower() + " ")):
                return t
    return ""


def build(key, d, local):
    meta = CORPORA[key]
    sha = git(d, "rev-parse", "HEAD").strip()
    files = set(git(d, "ls-tree", "-r", "--name-only", "HEAD", "data").split())
    works, skipped = [], {"tmp": 0, "sin_archivo": 0, "xml_ilegible": 0, "version_repetida": 0}
    for tg in sorted(os.listdir(os.path.join(d, "data"))):
        tgp = os.path.join(d, "data", tg, "__cts__.xml")
        if not os.path.exists(tgp):
            continue
        try:
            g = ET.parse(tgp).getroot()
        except ET.ParseError:
            skipped["xml_ilegible"] += 1
            continue
        gn = g.find("ti:groupname", NS)
        author = clean(gn.text if gn is not None else tg)
        for wk in sorted(os.listdir(os.path.join(d, "data", tg))):
            wp = os.path.join(d, "data", tg, wk, "__cts__.xml")
            if not os.path.exists(wp):
                continue
            try:
                w = ET.parse(wp).getroot()
            except ET.ParseError:
                skipped["xml_ilegible"] += 1
                continue
            urn = w.get("urn") or ""
            if not urn.startswith("urn:cts:"):
                continue
            if "tmp" in urn.split(":")[-1]:
                skipped["tmp"] += 1
                continue
            t = w.find("ti:title", NS)
            versions = []
            for kind in ("edition", "translation", "commentary"):
                for v in w.findall("ti:" + kind, NS):
                    vu = v.get("urn") or ""
                    if not vu.startswith(urn + "."):
                        continue
                    ver = vu[len(urn) + 1:]
                    if any(x[1] == ver for x in versions):
                        skipped["version_repetida"] += 1
                        continue
                    path = f"data/{tg}/{wk}/{vu.split(':')[-1]}.xml"
                    if path not in files:
                        skipped["sin_archivo"] += 1
                        continue
                    de = v.find("ti:description", NS)
                    lang = v.get(XL) or (w.get(XL) if kind == "edition" else "") or ""
                    versions.append([kind[0], ver, lang, clean(de.text if de is not None else "", 240)])
            if not versions:
                continue
            rec = {"u": urn, "a": author, "t": clean(t.text if t is not None else wk), "l": w.get(XL, "")}
            orig = original_title(w, rec["t"])
            if orig:
                rec["o"] = orig
            # Ruta derivable: data/{grupo}/{obra}/{grupo}.{obra}.{versión}.xml (comprobado arriba).
            rec["v"] = versions
            if urn in local:
                rec["b"] = local[urn]
            works.append(rec)
    shard = {
        "schema": "vdl-catalogus-federatus-1",
        "corpus": key,
        **meta,
        "commit": sha,
        "raw": f"https://raw.githubusercontent.com/{meta['repositorio']}/{sha}/",
        "fuente_web": f"https://github.com/{meta['repositorio']}/blob/{sha}/",
        "instantanea": date.today().isoformat(),
        "excluidas": skipped,
        "works": works,
    }
    return shard


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--src", action="append", required=True, help="clave=directorio")
    a = ap.parse_args()
    src = dict(s.split("=", 1) for s in a.src)
    missing = [k for k in CORPORA if k not in src]
    if missing:
        sys.exit("faltan repositorios: " + ", ".join(missing))
    local = local_reader_ids()
    os.makedirs(OUT, exist_ok=True)
    seen, summary, shards = {}, [], []
    for key in CORPORA:
        shard = build(key, src[key], local)
        # Una URN aparece una sola vez en el catálogo: la ficha la conserva el primer corpus (orden de
        # CORPORA, de mayor a menor fiabilidad). Las versiones que otro repositorio publica para la misma
        # obra no se pierden: se añaden a esa ficha marcadas con su corpus (quinto elemento), y el lector
        # las descarga de su propio repositorio y commit.
        kept, dup = [], 0
        for w in shard["works"]:
            if w["u"] in seen:
                dup += 1
                first = seen[w["u"]]
                have = {x[1] for x in first["v"]}
                first["v"].extend([*x, key] for x in w["v"] if x[1] not in have)
                continue
            seen[w["u"]] = w
            kept.append(w)
        shard["works"] = kept
        shard["excluidas"]["duplicada_en_otro_corpus"] = dup
        shards.append(shard)
    for shard in shards:
        key, kept = shard["corpus"], shard["works"]
        path = f"{OUT}/{key}.json"
        with open(path, "w", encoding="utf-8") as f:
            json.dump(shard, f, ensure_ascii=False, separators=(",", ":"))
        v = [x for w in kept for x in w["v"]]
        summary.append({
            "corpus": key, "nombre": shard["nombre"], "institucion": shard["institucion"], "repositorio": shard["repositorio"], "commit": shard["commit"],
            "licencia": shard["licencia"], "licencia_fuente": shard["licencia_fuente"], "fiabilidad": shard["fiabilidad"], "archivo": path, "raw": shard["raw"], "fuente_web": shard["fuente_web"],
            "versiones_de_otros_corpus": sum(1 for x in v if len(x) > 4),
            "obras": len(kept), "versiones": len(v),
            "ediciones": sum(1 for x in v if x[0] == "e"), "traducciones": sum(1 for x in v if x[0] == "t"),
            "comentarios": sum(1 for x in v if x[0] == "c"),
            "obras_con_traduccion": sum(1 for w in kept if any(x[0] == "t" for x in w["v"])),
            "obras_ya_en_lector_clasico": sum(1 for w in kept if "b" in w),
            "excluidas": shard["excluidas"], "bytes": os.path.getsize(path),
        })
    total = {k: sum(s[k] for s in summary) for k in ("obras", "versiones", "ediciones", "traducciones", "comentarios", "obras_con_traduccion", "obras_ya_en_lector_clasico")}
    manifest = {
        "schema": "vdl-catalogus-federatus-manifest-1",
        "titulo": "Catalogus federatus CTS",
        "instantanea": date.today().isoformat(),
        "metodo": "Inventarios __cts__.xml leídos en el commit indicado de cada repositorio; una versión entra sólo si su archivo XML existe en ese commit. Ningún texto se copia: el lector lo descarga del commit fijado en el momento de la consulta.",
        "generador": "scripts/build-catalogus-federatus.py",
        "control": "scripts/test-catalogus-federatus.mjs",
        "total": total,
        "obras_nuevas_para_la_bibliotheca": total["obras"] - total["obras_ya_en_lector_clasico"],
        "corpora": summary,
    }
    with open(f"{OUT}/manifest.json", "w", encoding="utf-8") as f:
        json.dump(manifest, f, ensure_ascii=False, indent=1)
    print(json.dumps(manifest["total"], ensure_ascii=False), "nuevas:", manifest["obras_nuevas_para_la_bibliotheca"])
    for s in summary:
        print(s["corpus"], s["obras"], s["versiones"], s["bytes"], s["excluidas"])


if __name__ == "__main__":
    main()
