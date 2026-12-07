"""Rebuild derived English indexes from the canonical author upload; fail closed."""
import hashlib, json, pathlib, subprocess, tempfile, sys, re, unicodedata
import fitz

ROOT = pathlib.Path(__file__).resolve().parents[1]
def read(path):
    return json.loads((ROOT/path).read_text(encoding="utf-8"))
def write(path, obj, compact=False):
    (ROOT/path).write_text(json.dumps(obj, ensure_ascii=False, **({"separators":(",",":")} if compact else {"indent":2}))+"\n",encoding="utf-8")
def run(*args):
    subprocess.run(args,cwd=ROOT,check=True)
def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()
pdf=ROOT/"documents/kurilo-theory-en.pdf"
docx=ROOT/"documents/kurilo-theory-en.docx"
assert sha(docx)=="7bdde04540b064e7fa6537b7cf09415d91806674edb89ca94f920d0d1d11e9ff", "Unexpected DOCX revision"
assert sha(pdf)=="dece0f48a54122153e6aa6b0f669af4157cf8c4f6b050e6705f7e8e087f99472", "Unexpected PDF revision"
# Report actual heading/paragraph structure before attempting extraction.
import zipfile, collections
from lxml import etree
ns={"w":"http://schemas.openxmlformats.org/wordprocessingml/2006/main"}
with zipfile.ZipFile(docx) as archive:
    body=etree.fromstring(archive.read("word/document.xml"))
ps=body.xpath("//w:body/w:p",namespaces=ns)
styles=collections.Counter()
for i,p in enumerate(ps):
    t="".join(p.xpath(".//w:t/text()",namespaces=ns)).strip()
    st="".join(p.xpath("./w:pPr/w:pStyle/@w:val",namespaces=ns))
    styles[st]+=1
    if len(t)<180 and (re.search(r"\b(?:LIBER|BOOK|CHAPTER|PRAEFATIO)\s+(?:[IVX]+|[0-9]+)",t,re.I) or re.match(r"^(?:Praefatio|Preface|Academic translation|English translation)$",t,re.I)):
        print("HEADING",i,repr(st),repr(t),flush=True)
print("PARAGRAPH STYLES",len(ps),styles,flush=True)
for i in range(len(ps)):
    p=ps[i]
    t="".join(p.xpath(".//w:t/text()",namespaces=ns)).strip()
    if t == "LIBER II":
        for n in range(max(0,i-2),min(len(ps),i+22)):
            q=ps[n]
            print("BOOK II SAMPLE",n,repr("".join(q.xpath("./w:pPr/w:pStyle/@w:val",namespaces=ns))),repr("".join(q.xpath(".//w:t/text()",namespaces=ns))[:230]),flush=True)
        break

old=read("data/structured/theory-en.json")
with fitz.open(pdf) as document:
    pages=[{"page":i+1,"text":page.get_text("text",sort=True)} for i,page in enumerate(document)]
assert len(pages)==1258
assert sum(len(p["text"].strip())>20 for p in pages)>1100
write("data/text/theory-en.json",pages,True)
with tempfile.TemporaryDirectory() as tmp:
    (pathlib.Path(tmp)/"kurilo-theory-en_V297.docx").symlink_to(docx)
    run(sys.executable,"scripts/index-docx.py",tmp,"--english-only")
new=read("data/structured/theory-en.json")
def coverage(c):
    loci=[]
    for p in c["passages"]:
        assert p["latin"].strip() and p["translation"].strip(),p["locus"]
        loci.extend(f'{p["book"]}.{p["chapter"]}.{n}' for n in range(p["section"],p.get("section_end",p["section"])+1))
    assert len(set(loci))==len(loci),"Overlapping loci"
    return set(loci)
expected=coverage(read("data/structured/recensio-es.json"))
actual=coverage(new)
print("COVERAGE",len(actual),"missing",sorted(expected-actual),"extra",sorted(actual-expected),flush=True)
assert actual==coverage(old)==expected, "Canonical coverage mismatch; do not publish"
assert len(coverage(new))==731
assert new["source"]["sha256"]==sha(docx)
def fold(s):
    return re.sub(r"[^a-z0-9]","", "".join(c for c in unicodedata.normalize("NFD",s.lower()) if not unicodedata.combining(c)).replace("v","u").replace("j","i"))
old_by={p["locus"]:p for p in old["passages"]}
for p in new["passages"]:
    previous=old_by.get(p["locus"])
    if previous and previous.get("index_revision"):
        # Earlier manually repaired passage must not silently regress.
        assert fold(p["latin"])==fold(previous["latin"]),("Previously repaired Latin changed",p["locus"])
        assert fold(p["translation"])==fold(previous["translation"]),("Previously repaired translation requires renewed manual validation",p["locus"])
    assert fold(p["translation"])!=fold(p["latin"]),("Latin mistaken for English",p["locus"])
for path in ("data/catalog.json","data/catalog-completo.json"):
    obj=read(path)
    def visit(value):
        if isinstance(value,list):
            for x in value:visit(x)
        elif isinstance(value,dict):
            if value.get("id")=="theory-en":
                value["pages"]=len(pages)
                if "searchable_pages" in value:value["searchable_pages"]=sum(bool(p["text"].strip()) for p in pages)
                if "indexed_passages" in value:value["indexed_passages"]=len(new["passages"])
            else:
                for x in value.values():visit(x)
    visit(obj);write(path,obj)
run(sys.executable,"scripts/build-pages-index.py")
run(sys.executable,"scripts/build-loci-candidates.py")
run("node","scripts/build-search-pdf-references.mjs")
run(sys.executable,"scripts/build-latin-texto.py")
run(sys.executable,"scripts/build-verba-capitalia.py")
run(sys.executable,"scripts/build-tablas-libros.py")
# Never keep a stale English PDF page pointer when no exact match is found.
refs=read("data/search-pdf-references.json")["editions"]["theory-en"]["loci"]
by_locus={p["locus"]:p for p in new["passages"]}
mapping=read("data/loci-map.json")
for entry in mapping["loci"]:
    if "theory-en" not in entry["pages"]:continue
    entry["pages"].pop("theory-en")
    p=by_locus.get(entry["locus"],{})
    n=p.get("pdf_pages",{}).get("latin") or refs.get(entry["locus"],{}).get("latin",{}).get("page")
    entry["note"]="ES/FR references retained. Previous English page superseded by revision 14; "+(f"unique exact Latin prefix at physical PDF page {n}." if n else "English page not verified.")
    if n:entry["pages"]["theory-en"]=n
write("data/loci-map.json",mapping)
run(sys.executable,"scripts/r2-copiar.py","--solo-manifiesto")
run("node","scripts/academic-integrity.mjs","--write")
run("node","scripts/academic-integrity.mjs","--check")
run("node","scripts/build-corpus-snapshot.mjs","2026-12-07")
print("Validated 1258 PDF pages and 731 canonical loci; ES/FR source files unchanged.")
