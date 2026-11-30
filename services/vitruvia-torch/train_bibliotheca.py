"""Offline Bibliotheca rank calibration on independently reviewed concordances.

JSONL rows: {group, split, reviewed:true, question, candidates:
[{workId, locus, excerpt, relevant:0|1|2}, ...]}.
Candidates must remain in original lexical retrieval order. Use only public
documentary practice questions; never ingest reader logs or reserved tests.
No downloads, automatic promotion or persistence of query text in the report.
"""
import argparse
import json
from pathlib import Path
import torch
from app import embeddings, EMBED_MODEL, ALLOW_DOWNLOAD
from train_context import train, ndcg

def prepare(rows, encode=embeddings):
    splits = {s: [] for s in ("train", "validation", "test")}
    groups, coverage = {}, {s: set() for s in splits}
    for row in rows:
        split, group = row["split"], row["group"]
        if split not in splits or not isinstance(group, str) or not group.strip():
            raise ValueError("invalid split or group")
        if groups.setdefault(group, split) != split or row.get("reviewed") is not True:
            raise ValueError("family leakage or unreviewed labels")
        q, candidates = row["question"], row["candidates"]
        if not isinstance(q, str) or not 1 <= len(q.strip()) <= 120 or not 2 <= len(candidates) <= 32:
            raise ValueError("invalid query or candidate count")
        if not all(isinstance(c.get("workId"), str) and c["workId"].strip()
                   and isinstance(c.get("locus"), str) and c["locus"].strip()
                   and type(c.get("relevant")) is int and c["relevant"] in (0, 1, 2)
                   and isinstance(c.get("excerpt"), str) and 1 <= len(c["excerpt"].strip()) <= 1500
                   for c in candidates):
            raise ValueError("invalid documentary label or excerpt")
        vec = encode(["query: " + q] + ["passage: " + c["excerpt"] for c in candidates])
        vec = torch.nn.functional.normalize(vec.detach().float().cpu(), dim=1)
        score = (vec[1:] @ vec[0]).tolist()
        if len(score) != len(candidates) or not torch.isfinite(vec).all():
            raise ValueError("invalid embedding")
        features = [{"direct": s, "context": 1.0/(i+1), "relevant": c["relevant"]}
                    for i, (s, c) in enumerate(zip(score, candidates))]
        splits[split].append({"candidates": features})
        coverage[split].update(c["workId"] for c in candidates)
    return splits, {s: len(v) for s, v in coverage.items()}

def calibrate(rows, encode=embeddings):
    splits, coverage = prepare(rows, encode)
    result = train(splits)
    alpha = result["direct_weight"]
    result["model"] = "bibliotheca-e5-lexical-calibration"
    result["embedding_model"] = EMBED_MODEL
    result["semantic_weight"] = alpha
    result["lexical_weight"] = 1-alpha
    result["unique_work_ids_by_split"] = coverage
    for name in ("validation", "test"):
        result[name+"_lexical_ndcg8"] = ndcg(splits[name], 0)
        result[name+"_semantic_ndcg8"] = ndcg(splits[name], 1)
    result["eligible_for_manual_review"] = (
        result["validation_candidate_ndcg8"] > max(result["validation_lexical_ndcg8"], result["validation_semantic_ndcg8"], result["validation_baseline_ndcg8"])
        and result["test_candidate_ndcg8"] > max(result["test_lexical_ndcg8"], result["test_semantic_ndcg8"], result["test_baseline_ndcg8"]))
    result["production_promoted"] = False
    return result

def main():
    p = argparse.ArgumentParser()
    p.add_argument("--labels", required=True)
    p.add_argument("--out", required=True)
    args = p.parse_args()
    if ALLOW_DOWNLOAD:
        raise RuntimeError("Model downloads must remain disabled")
    rows = [json.loads(line) for line in Path(args.labels).read_text(encoding="utf-8").splitlines() if line.strip()]
    result = calibrate(rows)
    Path(args.out).write_text(json.dumps(result, indent=2)+"\n", encoding="utf-8")

if __name__ == "__main__":
    main()
