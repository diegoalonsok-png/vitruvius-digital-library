#!/usr/bin/env python3
"""Build an independent, on-demand LSJ dictionary from the pinned Logeion TEI.
Does not touch corpus files, R2, local editorial glosses or other dictionaries.
"""
import collections
import json
import pathlib
import re
import sys
import unicodedata
import xml.etree.ElementTree as ET

REV = "52c6f0735179539dabe8c4251ff700773051c5c2"
SOURCE = "https://github.com/helmadik/LSJLogeion"
LICENSE = "https://creativecommons.org/licenses/by-sa/4.0/"
ROOT = pathlib.Path(__file__).resolve().parents[1]
DEST = ROOT / "data/lexicon/lsj-full"
def key(word):
    s = unicodedata.normalize("NFD", word.lower())
    return "".join(c for c in s if not unicodedata.category(c).startswith("M")).replace("ς", "σ").strip()
def bucket(k):
    return "-".join(format(ord(c), "x") for c in k[:2])
def text(e):
    return " ".join("".join(e.itertext()).split())
def write(path, data):
    path.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
def build(source):
    shards = collections.defaultdict(lambda: collections.defaultdict(list))
    seen = set()
    files = sorted(source.glob("greatscott*.xml"))
    assert len(files) == 86, "Incomplete upstream snapshot"
    for path in files:
        root = ET.parse(path).getroot()
        for entry in root.iter("div2"):
            if entry.get("type") not in ("main", "hapax", "gloss", "xref", "foreign", "supplement") and not entry.get("orig_id"):
                continue
            h = entry.find("head")
            if h is None:
                continue
            word = text(h)
            if not word or not re.search(r"[\u0370-\u03ff\u1f00-\u1fff]", word):
                continue
            k = key(word)
            eid = entry.get("orig_id") or entry.get("id")
            if not eid:
                raise ValueError(f"Missing entry identifier: {path.name} {word}")
            uid = (path.name, eid, word)
            if uid in seen:
                continue
            seen.add(uid)
            article = text(entry)
            if not article:
                continue
            shards[bucket(k)][k].append({"head":word,"id":eid,"file":path.name,"text":article})
    count = sum(len(v) for shard in shards.values() for v in shard.values())
    assert count >= 110000, f"Unexpectedly small LSJ: {count}"
    for word in ("λόγος", "ἄνθρωπος", "συμμετρία", "φιλοσοφία", "ἀρετή"):
        k = key(word)
        assert k in shards[bucket(k)], f"Missing control lemma {word}"
    DEST.mkdir(parents=True, exist_ok=True)
    for name, shard in sorted(shards.items()):
        write(DEST / (name+".json"), dict(sorted(shard.items())))
    write(DEST / "manifest.json", {"schema":"vitruvia-lsj-full-v1","entries":count,
          "normalizedKeys":sum(len(s) for s in shards.values()),"buckets":sorted(shards),
          "revision":REV,"source":SOURCE,"license":LICENSE,
          "attribution":"Liddell, Scott, Jones, A Greek-English Lexicon (1940); Perseus Digital Library, Tufts University; Helma Dik and Logeion, University of Chicago.",
          "transformation":"TEI to plain text; typography and sense markup flattened; original citations retained as text. Homographs are grouped but not merged."})
    print(f"PASS {count} entries; {len(shards)} shards")
if __name__ == "__main__":
    build(pathlib.Path(sys.argv[1]))
