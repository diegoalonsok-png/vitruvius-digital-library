"""Offline supervised calibration of the existing E5/PyTorch retrieval score.
Input JSONL: one reviewed query per line, group, split (train/validation/test),
candidates [{direct,context,relevant}]. Scores must be measured E5 cosine
similarities; labels are independent human-reviewed relevance (0,1,2).
No network, no private query logs, no automatic production promotion.
"""
import argparse
import json
import math
import random
from pathlib import Path
import torch

def load(path):
    rows = [json.loads(line) for line in Path(path).read_text().splitlines() if line.strip()]
    groups = {}
    for r in rows:
        split = r["split"]
        if split not in ("train", "validation", "test"):
            raise ValueError("unknown split")
        if not r["group"] or groups.setdefault(r["group"], split) != split:
            raise ValueError("group leakage between splits")
        if r.get("reviewed") is not True:
            raise ValueError("unreviewed relevance labels")
        c = r["candidates"]
        if not 2 <= len(c) <= 100:
            raise ValueError("candidate count")
        for x in c:
            if x["relevant"] not in (0, 1, 2) or any(not math.isfinite(x[k]) or abs(x[k]) > 1.00001 for k in ("direct", "context")):
                raise ValueError("invalid label or cosine")
    return {s: [r for r in rows if r["split"] == s] for s in ("train", "validation", "test")}

def ndcg(rows, alpha, k=8):
    scores = []
    for r in rows:
        c = r["candidates"]
        actual = sorted(c, key=lambda x: alpha*x["direct"]+(1-alpha)*x["context"], reverse=True)
        ideal = sorted(c, key=lambda x:x["relevant"], reverse=True)
        def dcg(xs):
            return sum((2**x["relevant"]-1)/math.log2(i+2) for i,x in enumerate(xs[:k]))
        denom = dcg(ideal)
        if denom:
            scores.append(dcg(actual)/denom)
    if not scores:
        raise ValueError("no positive labels for metric")
    return sum(scores)/len(scores)

def train(splits, epochs=100):
    train, val, test = (splits[s] for s in ("train","validation","test"))
    if min(map(len,(train,val,test))) < 10:
        raise ValueError("at least ten independently reviewed queries per split")
    pairs = []
    for r in train:
        for a in r["candidates"]:
            for b in r["candidates"]:
                if a["relevant"] > b["relevant"]:
                    pairs.append([a["direct"]-b["direct"],a["context"]-b["context"]])
    if not pairs:
        raise ValueError("no preference pairs")
    torch.manual_seed(29)
    x = torch.tensor(pairs,dtype=torch.float32)
    w = torch.nn.Parameter(torch.tensor(math.log(4.0)))
    optimizer = torch.optim.Adam([w],lr=.05)
    best = (.8,ndcg(val,.8))
    for _ in range(epochs):
        alpha = w.sigmoid()
        margin = 10*(alpha*x[:,0]+(1-alpha)*x[:,1])
        loss = torch.nn.functional.softplus(-margin).mean()
        optimizer.zero_grad()
        loss.backward()
        optimizer.step()
        candidate = float(w.detach().sigmoid())
        score = ndcg(val,candidate)
        if score > best[1]+1e-8:
            best = (candidate,score)
    alpha,validation=best
    baseline_test=ndcg(test,.8)
    candidate_test=ndcg(test,alpha)
    return {"model":"e5-context-calibration","torch":str(torch.__version__),"pairs":len(pairs),
        "queries":{s:len(v) for s,v in splits.items()},"direct_weight":alpha,"context_weight":1-alpha,
        "validation_baseline_ndcg8":ndcg(val,.8),"validation_candidate_ndcg8":validation,
        "test_baseline_ndcg8":baseline_test,"test_candidate_ndcg8":candidate_test,
        "eligible_for_manual_review":validation>ndcg(val,.8) and candidate_test>baseline_test,
        "production_promoted":False,"epochs":epochs}

def main():
    p=argparse.ArgumentParser()
    p.add_argument("--labels",required=True)
    p.add_argument("--out",required=True)
    args=p.parse_args()
    splits=load(args.labels)
    result=train(splits)
    Path(args.out).write_text(json.dumps(result,indent=2)+"\n")
    print(json.dumps(result,indent=2))
if __name__=="__main__":
    main()
