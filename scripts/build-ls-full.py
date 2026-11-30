#!/usr/bin/env python3
"""Build the full Lewis & Short dictionary from a pinned Perseus TEI edition.
No R2 writes. Preserve original articles and source IDs; flatten markup to text.
"""
import collections,json,pathlib,sys,unicodedata,re
import xml.etree.ElementTree as ET
REV="1c34cdf756c63cf37db61bd366d733431dbd7aa0"
SOURCE="https://github.com/PerseusDL/lexica"
FILE="CTS_XML_TEI/perseus/pdllex/lat/ls/lat.ls.perseus-eng2.xml"
LICENSE="https://creativecommons.org/licenses/by-sa/4.0/"
DEST=pathlib.Path(__file__).resolve().parents[1]/"data/lexicon/ls-full"
def key(s):
    return "".join(c for c in unicodedata.normalize("NFD",s.lower()) if not unicodedata.category(c).startswith("M")).strip()
def bucket(s):return "-".join(format(ord(c),"x") for c in s[:2])
def tag(e):return e.tag.rsplit("}",1)[-1]
def text(e):return " ".join("".join(e.itertext()).split())
def write(path,data):path.write_text(json.dumps(data,ensure_ascii=False,separators=(",",":"))+"\n",encoding="utf-8")
def build(source):
    shards=collections.defaultdict(lambda:collections.defaultdict(list))
    count=0
    for _,entry in ET.iterparse(source,events=("end",)):
        if tag(entry) not in ("entry","entryFree"):continue
        eid=entry.get("{http://www.w3.org/XML/1998/namespace}id") or entry.get("id") or str(count+1)
        raw=entry.get("key") or entry.get("n") or ""
        orth=next((x for x in entry.iter() if tag(x) in ("orth","head") and text(x)),None)
        head=text(orth) if orth is not None else raw
        k=key(re.sub(r"\d+$","",raw)) if raw else ""
        if not re.fullmatch(r"[a-z]+(?:[- '][a-z]+)*",k):
            k=key(head)
        if k and head and text(entry):
            shards[bucket(k)][k].append({"head":head,"id":eid,"file":FILE,"text":text(entry)})
            count+=1
        entry.clear()
    assert count>=40000,f"Unexpectedly small Lewis & Short: {count}"
    for word in ("aedes","aqua","ratio","virtus","domus"):
        assert word in shards[bucket(word)],f"Missing control lemma {word}"
    DEST.mkdir(parents=True,exist_ok=True)
    for name,shard in sorted(shards.items()):write(DEST/(name+".json"),dict(sorted(shard.items())))
    write(DEST/"manifest.json",{"schema":"vitruvia-ls-full-v1","entries":count,"buckets":sorted(shards),"revision":REV,"source":SOURCE,"license":LICENSE,"attribution":"Charlton T. Lewis and Charles Short, A Latin Dictionary (1879). Digital edition: Perseus Digital Library, Tufts University (https://www.perseus.tufts.edu/).","transformation":"TEI to plain text; typography and sense markup flattened. Original article wording and citations retained."})
    print("PASS",count,"entries",len(shards),"shards")
if __name__=="__main__":build(pathlib.Path(sys.argv[1])/FILE)
