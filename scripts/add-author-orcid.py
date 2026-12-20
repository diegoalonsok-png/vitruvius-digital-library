#!/usr/bin/env python3
"""Declara el ORCID del autor (0009-0004-3527-1588) en los metadatos para citar.

Solo agrega; no borra ni reescribe nada:
- <meta name="citation_author_orcid"> después de cada citation_author de Diego Kurilo
  (Highwire Press: lo leen Google Académico y Zotero);
- en las fichas de las tres ediciones (documents/edicion-v*.html), el ORCID en la persona
  Kurilo del JSON-LD (identifier y sameAs) y una línea visible con el enlace a orcid.org;
- en la ficha V297, el DOI de todas las versiones y el de la versión más reciente en Zenodo.
Las páginas con candado (.github/workflows/candado-correcciones.yml) no se tocan.
Uso: python3 scripts/add-author-orcid.py [--check]
"""
import json, re, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
ORCID = "https://orcid.org/0009-0004-3527-1588"
TAG = f'<meta name="citation_author_orcid" content="{ORCID}">'
cand = (ROOT/".github/workflows/candado-correcciones.yml").read_text(encoding="utf-8")
PROTECTED = set(re.findall(r'([\w./-]+\.(?:html|js|json))', cand))
AUTHOR = re.compile(r'<meta name="citation_author" content="(?:Kurilo, Diego(?: A\.)?|Diego A\.? Kurilo)">')
def is_kurilo(n): return "kurilo" in str(n or "").lower()
def add_orcid_person(p):
    changed = False
    if isinstance(p, dict) and p.get("@type") == "Person" and is_kurilo(p.get("name")):
        if not p.get("identifier"): p["identifier"] = ORCID; changed = True
        sa = p.get("sameAs")
        if not sa: p["sameAs"] = ORCID; changed = True
        elif isinstance(sa, str) and sa != ORCID: p["sameAs"] = [sa, ORCID]; changed = True
        elif isinstance(sa, list) and ORCID not in sa: sa.append(ORCID); changed = True
    return changed
def walk(o):
    ch = False
    if isinstance(o, dict):
        ch |= add_orcid_person(o)
        for v in o.values(): ch |= walk(v)
    elif isinstance(o, list):
        for v in o: ch |= walk(v)
    return ch
check = "--check" in sys.argv
todo = []
for f in sorted(ROOT.rglob("*.html")):
    rel = f.relative_to(ROOT).as_posix()
    if rel in PROTECTED or rel.startswith(("node_modules/", ".git/")): continue
    s = f.read_text(encoding="utf-8"); o = s
    if AUTHOR.search(s) and TAG not in s:
        s = AUTHOR.sub(lambda m: m.group(0) + TAG, s, count=1)
    if rel.startswith("documents/edicion-v"):
        def fix(m):
            d = json.loads(m.group(1))
            if not walk(d) and "kurilo" not in m.group(1).lower():
                d["editor"] = {"@type": "Person", "name": "Diego A. Kurilo", "identifier": ORCID, "sameAs": ORCID}
            return '<script type="application/ld+json">' + json.dumps(d, ensure_ascii=False, separators=(",", ":")) + '</script>'
        s = re.sub(r'<script type="application/ld\+json">(.*?)</script>', fix, s, count=1, flags=re.S)
        if 'class="vdl-orcid"' not in s:
            line = f'<p class="vdl-orcid">ORCID: <a href="{ORCID}">0009-0004-3527-1588</a> (Diego A. Kurilo).'
            if rel == "documents/edicion-v297.html":
                line += (' All versions in Zenodo: <a href="https://doi.org/10.5281/zenodo.23885403">10.5281/zenodo.23885403</a>;'
                         ' latest deposited version (17 December 2026): <a href="https://doi.org/10.5281/zenodo.25337263">10.5281/zenodo.25337263</a>.')
            line += '</p>'
            s = re.sub(r'(<p>(?:Citation|Référence|Referencia|Cita|Citación)[^\n]*?</p>)', lambda m: m.group(1) + line, s, count=1)
    if s != o:
        todo.append(rel)
        if not check: f.write_text(s, encoding="utf-8")
print(f"{len(todo)} páginas {'por actualizar' if check else 'actualizadas'}")
if check and todo: sys.exit(1)
