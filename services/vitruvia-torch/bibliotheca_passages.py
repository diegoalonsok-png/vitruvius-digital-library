"""Bibliotheca passage index using the shared E5 encoder, never a new model.
Offline input: existing authorized registry and local mirror of its JSON files.
Output: new directory on an authorized inference host, never GitHub.
"""
import argparse
import hashlib
import json
from pathlib import Path
from urllib.parse import urlsplit, parse_qs, urlencode, urlunsplit
import torch

LANGS = {"la", "grc", "en", "es", "fr"}
FORMATS = {"json-passages", "remote-json-passages", "structured-bilingual"}

def local_source(root, path):
    u = urlsplit(path)
    if u.scheme or u.netloc:
        if u.scheme != "https" or u.netloc != "libros.vitruvius-digital-library.org" or u.query or u.fragment:
            raise ValueError("unapproved remote source")
        relative = "r2/" + u.path.lstrip("/")
    else:
        relative = path
    target = (root / relative).resolve()
    if not target.is_relative_to(root.resolve()) or not target.is_file():
        raise ValueError("source missing from authorized mirror")
    return target

def passage_link(entry, locus):
    u = urlsplit(entry["reader"])
    params = parse_qs(u.query)
    if u.scheme or u.netloc or u.fragment or u.path.lstrip("/") != "classics-text-reader.html":
        raise ValueError("reader not supported")
    if params.get("work") != [entry["workId"]] or params.get("lang") != [entry["language"]]:
        raise ValueError("reader identity mismatch")
    params["locus"] = [locus]
    return urlunsplit(("", "", "classics-text-reader.html", urlencode(params, doseq=True), ""))

def chunks(text, max_chars=1200):
    # Contiguous excerpts; preserve original locus, never invent a citation.
    start = 0
    while start < len(text):
        end = min(start + max_chars, len(text))
        if end < len(text):
            boundary = text.rfind(" ", start+max_chars//2, end)
            if boundary > start:
                end = boundary
        value = text[start:end].strip()
        if value:
            yield value
        start = end

def extract(entry, root):
    if entry.get("format") not in FORMATS or entry.get("language") not in LANGS:
        raise ValueError("format or language not supported by this pilot")
    path = local_source(root, entry["path"])
    raw = path.read_bytes()
    doc = json.loads(raw)
    if entry["format"] == "structured-bilingual":
        # Structured bilingual editions require an explicit registered field.
        field = entry.get("field")
        if field not in {"latin", "greek", "text", "translation"}:
            raise ValueError("bilingual field not explicit")
    else:
        field = "text"
        if doc.get("workId") != entry.get("sourceWorkId", entry["workId"]) or doc.get("language") != entry["language"]:
            raise ValueError("source identity mismatch")
    if not isinstance(doc.get("passages"), list) or not doc["passages"]:
        raise ValueError("empty passage list")
    records = []
    digest = hashlib.sha256(raw).hexdigest()
    for p in doc["passages"]:
        locus, value = p.get("locus"), p.get(field)
        if not isinstance(locus, str) or not locus.strip() or not isinstance(value, str) or not value.strip():
            raise ValueError("unidentified or empty passage")
        link = passage_link(entry, locus)
        for number, excerpt in enumerate(chunks(value)):
            records.append({"workId":entry["workId"], "language":entry["language"],
                "author":entry.get("author",""), "title":entry.get("title",""),
                "source":entry["path"], "edition":entry.get("sourceUrn") or entry.get("edition") or entry["path"],
                "locus":locus, "locusKind":p.get("locusKind") or "source locator; critical status unverified",
                "link":link, "excerpt":excerpt, "chunk":number, "sourceFileSha256":digest})
    if entry.get("passages") is not None and entry["passages"] != len(doc["passages"]):
        raise ValueError("declared passage count differs from source")
    return records

def build(registry, root, out, encode, model, batch=32):
    if out.exists():
        raise ValueError("output must be a new directory")
    entries = registry["entries"]
    if not entries or not 1 <= batch <= 64:
        raise ValueError("empty registry or invalid batch")
    out.mkdir(parents=True)
    failures, works, editions, count = [], set(), set(), 0
    # Shard each batch: bounded memory during construction; source locators remain intact.
    with (out/"sources.jsonl").open("x", encoding="utf-8") as stream:
        for entry in entries:
            key = (entry.get("workId"), entry.get("language"), entry.get("path"))
            if key in editions:
                continue
            try:
                rows = extract(entry, root)
            except (ValueError, KeyError, TypeError, OSError) as exc:
                failures.append({"workId":key[0],"language":key[1],"source":key[2],"reason":str(exc)})
                continue
            # Do not mark edition indexed until every chunk is encoded.
            vectors = []
            for start in range(0, len(rows), batch):
                v = encode(["passage: "+r["excerpt"] for r in rows[start:start+batch]])
                v = v.detach().float().cpu()
                if v.ndim != 2 or len(v) != len(rows[start:start+batch]) or not torch.isfinite(v).all() or (v.norm(dim=1)==0).any():
                    raise ValueError("invalid embedding batch; build not complete")
                vectors.append(torch.nn.functional.normalize(v,dim=1))
            matrix = torch.cat(vectors)
            torch.save(matrix, out/("vectors-%06d.pt"%len(editions)))
            for row in rows:
                stream.write(json.dumps(row,ensure_ascii=False)+"\n")
            editions.add(key)
            works.add(key[0])
            count += len(rows)
    if not count:
        raise ValueError("no usable passages; manifest not published")
    manifest = {"schema":"vdl-bibliotheca-passage-v1","embedding_model":model,
        "registry_entries":len(entries),"registry_unique_editions":len({(e.get("workId"),e.get("language"),e.get("path")) for e in entries}),
        "indexed_editions":len(editions),"indexed_works":len(works),"chunks":count,
        "skipped_entries":failures,"complete_for_registry":not failures,
        "filological_completeness_certified":False}
    (out/"manifest.json").write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    return manifest

def main():
    from app import embeddings, EMBED_MODEL, ALLOW_DOWNLOAD
    p=argparse.ArgumentParser()
    p.add_argument("--registry",required=True,type=Path)
    p.add_argument("--mirror",required=True,type=Path)
    p.add_argument("--out",required=True,type=Path)
    p.add_argument("--batch",type=int,default=32)
    a=p.parse_args()
    if ALLOW_DOWNLOAD:
        raise RuntimeError("model downloads must remain disabled")
    result=build(json.loads(a.registry.read_text(encoding="utf-8")),a.mirror,a.out,embeddings,EMBED_MODEL,a.batch)
    print(json.dumps({k:v for k,v in result.items() if k!="skipped_entries"},indent=2))

def retrieve(root, question_vector, model, language="", work_id="", threshold=0.0, limit=25):
    """Scan precomputed shards; no network or generated passage text."""
    if language and language not in LANGS:
        raise ValueError("invalid language")
    if not 1 <= limit <= 50 or not -1 <= threshold <= 1:
        raise ValueError("invalid retrieval parameters")
    meta = json.loads((root/"manifest.json").read_text(encoding="utf-8"))
    if meta["schema"] != "vdl-bibliotheca-passage-v1" or meta["embedding_model"] != model:
        raise ValueError("index schema/model mismatch")
    q = question_vector.detach().float().cpu().reshape(1,-1)
    if not torch.isfinite(q).all() or q.norm() == 0:
        raise ValueError("invalid query vector")
    q = torch.nn.functional.normalize(q,dim=1)
    best = {}
    scanned = eligible = 0
    with (root/"sources.jsonl").open(encoding="utf-8") as stream:
        for i in range(meta["indexed_editions"]):
            matrix = torch.load(root/("vectors-%06d.pt"%i),map_location="cpu",weights_only=True)
            if not isinstance(matrix,torch.Tensor) or matrix.ndim != 2 or matrix.shape[1] != q.shape[1] or not torch.isfinite(matrix).all():
                raise ValueError("invalid vector shard")
            rows = [json.loads(stream.readline()) for _ in range(len(matrix))]
            scores = (matrix @ q.T).flatten()
            for row, score in zip(rows,scores.tolist()):
                scanned += 1
                if (language and row["language"] != language) or (not language and row["language"] not in {"la","grc"}) or (work_id and row["workId"] != work_id):
                    continue
                eligible += 1
                if score < threshold:
                    continue
                key = (row["workId"],row["language"],row["source"],row["locus"])
                item = (score, -scanned, row)
                # Retain the best chunk of each distinct edition/locus before
                # applying top-k. A long locus cannot crowd out other loci.
                if key in best:
                    if item[:2] > best[key][:2]:
                        best[key] = item
                elif len(best) < limit:
                    best[key] = item
                else:
                    worst = min(best, key=lambda k: best[k][:2])
                    if item[:2] > best[worst][:2]:
                        del best[worst]
                        best[key] = item
        if stream.readline() or scanned != meta["chunks"]:
            raise ValueError("source/vector count mismatch")
    results = [{**row,"similarity":score}
               for score, _, row in sorted(best.values(),key=lambda x:x[:2],reverse=True)]
    return {"results":results,"indexed_works":meta["indexed_works"],
            "indexed_editions":meta["indexed_editions"],"indexed_chunks":scanned,
            "eligible_chunks":eligible,"skipped_entries":len(meta["skipped_entries"]),
            "complete_for_registry":meta["complete_for_registry"]}

if __name__=="__main__":
    main()
