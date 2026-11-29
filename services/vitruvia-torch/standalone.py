"""Standalone Vitruvia semantic retrieval service; no legacy routes or second model."""
import os
import json
from pathlib import Path
import re
import threading
from functools import lru_cache

import torch
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

app = FastAPI(title="Vitruvia neural research", version="0.1.0")
LOCK = threading.Lock()
EMBED_MODEL = os.getenv("VITRUVIA_EMBED_MODEL", "intfloat/multilingual-e5-small")
ALLOW_DOWNLOAD = os.getenv("VITRUVIA_ALLOW_DOWNLOAD") == "1"
DEVICE = "cuda" if torch.cuda.is_available() else "cpu"

class Source(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    excerpt: str = Field(min_length=1, max_length=2000)
    url: str = Field(default="", max_length=2048)
    author: str = Field(default='', max_length=200)
    locus: str = Field(default='', max_length=120)
    kind: str = Field(default='text', pattern='^(text|image|drawing|work)

def rank_vectors(query, passages):
    """Cosine similarity over actual Torch tensors; preserve source indexes."""
    q = torch.nn.functional.normalize(query.reshape(1, -1).float(), dim=1)
    p = torch.nn.functional.normalize(passages.float(), dim=1)
    scores = (p @ q.T).flatten()
    if not torch.isfinite(scores).all():
        raise ValueError("Non-finite embedding")
    return torch.argsort(scores, descending=True, stable=True).tolist()

@lru_cache(maxsize=1)
def embedding_model():
    from transformers import AutoModel, AutoTokenizer
    opts = dict(local_files_only=not ALLOW_DOWNLOAD, trust_remote_code=False)
    tokenizer = AutoTokenizer.from_pretrained(EMBED_MODEL, **opts)
    model = AutoModel.from_pretrained(EMBED_MODEL, **opts).to(DEVICE).eval()
    return tokenizer, model

@torch.inference_mode()
def embeddings(texts):
    tokenizer, model = embedding_model()
    tokens = tokenizer(texts, padding=True, truncation=True, max_length=512, return_tensors="pt").to(DEVICE)
    hidden = model(**tokens).last_hidden_state
    mask = tokens["attention_mask"].unsqueeze(-1)
    return (hidden * mask).sum(dim=1) / mask.sum(dim=1).clamp(min=1)

# Single server-side semantic retrieval path. Index files are provisioned outside
# GitHub, on the inference host, from the authorized documentary corpus.
class Turn(BaseModel):
    question: str = Field(min_length=1, max_length=600)
    answer: str = Field(max_length=5000)

class AskRequest(BaseModel):
    question: str = Field(min_length=1, max_length=600)
    language: str = Field(default="en", pattern="^(es|en|fr)$")
    history: list[Turn] = Field(default_factory=list, max_length=3)

@lru_cache(maxsize=1)
def documentary_index():
    root = Path(os.environ["VITRUVIA_INDEX_DIR"])
    manifest = json.loads((root / "manifest.json").read_text(encoding="utf-8"))
    if manifest["embedding_model"] != EMBED_MODEL:
        raise ValueError("Index model mismatch")
    records = [Source.model_validate(json.loads(line)) for line in
               (root / "sources.jsonl").read_text(encoding="utf-8").splitlines() if line.strip()]
    matrix = torch.load(root / "vectors.pt", map_location="cpu", weights_only=True)
    if not isinstance(matrix, torch.Tensor) or matrix.ndim != 2 or len(records) != matrix.shape[0] or not records:
        raise ValueError("Invalid index")
    if not torch.isfinite(matrix).all() or any(not re.match(r"^https?://[^/\\s]+", r.url) for r in records):
        raise ValueError("Invalid evidence or vectors")
    return records, torch.nn.functional.normalize(matrix.float(), dim=1)

@app.post("/api/vitruvia/ask")
def ask(body: AskRequest):
    if not LOCK.acquire(blocking=False):
        raise HTTPException(503, "Neural engine busy")
    try:
        records, matrix = documentary_index()
        # Only previous questions provide context, not unverified generated answers.
        context = " ".join(t.question for t in body.history[-2:])
        queries = ["query: " + body.question]
        if context:
            queries.append("query: " + context + " " + body.question)
        vectors = torch.nn.functional.normalize(embeddings(queries).float().cpu(), dim=1)
        scores = matrix @ vectors.T
        score = scores[:, 0] if len(queries) == 1 else .8 * scores[:, 0] + .2 * scores[:, 1]
        if not torch.isfinite(score).all():
            raise ValueError("Invalid scores")
        # E5 scores are similarities, not calibrated probabilities. Deployment
        # must supply an empirically calibrated threshold rather than guess.
        threshold = float(os.environ["VITRUVIA_MIN_SIMILARITY"])
        if not -1 <= threshold <= 1:
            raise ValueError("Invalid threshold")
        chosen, seen = [], set()
        for i in torch.topk(score, min(40, len(records))).indices.tolist():
            if score[i].item() < threshold:
                break
            item = records[i]
            key = (item.url, item.locus, item.excerpt, item.image_url, item.reader_url)
            if key in seen:
                continue
            seen.add(key)
            chosen.append(item)
            if len(chosen) == 8:
                break
        # All panels derive from the same semantic ranking. URLs are metadata
        # from curated records, never generated by the model.
        def unique_links(kind, field, limit):
            result, links = [], set()
            for i in torch.topk(score, min(100, len(records))).indices.tolist():
                if score[i].item() < threshold:
                    break
                item = records[i]
                value = getattr(item, field)
                if item.kind not in kind or not re.match(r"^https://[^/\s]+", value) or value in links:
                    continue
                links.add(value)
                result.append(item.model_dump())
                if len(result) >= limit:
                    break
            return result
        images = unique_links({"image", "drawing"}, "image_url", 6)
        works = unique_links({"work"}, "reader_url", 10)
        # Extractive organization: no second generative model, no fabricated synthesis.
        return {"engine": "pytorch", "status": "retrieved" if chosen else "insufficient",
                "answer": None, "sources": [item.model_dump() for item in chosen],
                "embedding_model": EMBED_MODEL, "coverage": len(records), "images": images, "works": works}
    except Exception as exc:
        raise HTTPException(503, "Semantic index or model unavailable") from exc
    finally:
        LOCK.release()
)
    image_url: str = Field(default='', max_length=2048)
    reader_url: str = Field(default='', max_length=2048)
    original_language: str = Field(default='', max_length=20)
    translation_language: str = Field(default='', max_length=20)

def rank_vectors(query, passages):
    """Cosine similarity over actual Torch tensors; preserve source indexes."""
    q = torch.nn.functional.normalize(query.reshape(1, -1).float(), dim=1)
    p = torch.nn.functional.normalize(passages.float(), dim=1)
    scores = (p @ q.T).flatten()
    if not torch.isfinite(scores).all():
        raise ValueError("Non-finite embedding")
    return torch.argsort(scores, descending=True, stable=True).tolist()

@lru_cache(maxsize=1)
def embedding_model():
    from transformers import AutoModel, AutoTokenizer
    opts = dict(local_files_only=not ALLOW_DOWNLOAD, trust_remote_code=False)
    tokenizer = AutoTokenizer.from_pretrained(EMBED_MODEL, **opts)
    model = AutoModel.from_pretrained(EMBED_MODEL, **opts).to(DEVICE).eval()
    return tokenizer, model

@torch.inference_mode()
def embeddings(texts):
    tokenizer, model = embedding_model()
    tokens = tokenizer(texts, padding=True, truncation=True, max_length=512, return_tensors="pt").to(DEVICE)
    hidden = model(**tokens).last_hidden_state
    mask = tokens["attention_mask"].unsqueeze(-1)
    return (hidden * mask).sum(dim=1) / mask.sum(dim=1).clamp(min=1)

# Single server-side semantic retrieval path. Index files are provisioned outside
# GitHub, on the inference host, from the authorized documentary corpus.
class Turn(BaseModel):
    question: str = Field(min_length=1, max_length=600)
    answer: str = Field(max_length=5000)

class AskRequest(BaseModel):
    question: str = Field(min_length=1, max_length=600)
    language: str = Field(default="en", pattern="^(es|en|fr)$")
    history: list[Turn] = Field(default_factory=list, max_length=3)

@lru_cache(maxsize=1)
def documentary_index():
    root = Path(os.environ["VITRUVIA_INDEX_DIR"])
    manifest = json.loads((root / "manifest.json").read_text(encoding="utf-8"))
    if manifest["embedding_model"] != EMBED_MODEL:
        raise ValueError("Index model mismatch")
    records = [Source.model_validate(json.loads(line)) for line in
               (root / "sources.jsonl").read_text(encoding="utf-8").splitlines() if line.strip()]
    matrix = torch.load(root / "vectors.pt", map_location="cpu", weights_only=True)
    if not isinstance(matrix, torch.Tensor) or matrix.ndim != 2 or len(records) != matrix.shape[0] or not records:
        raise ValueError("Invalid index")
    if not torch.isfinite(matrix).all() or any(not re.match(r"^https?://[^/\\s]+", r.url) for r in records):
        raise ValueError("Invalid evidence or vectors")
    return records, torch.nn.functional.normalize(matrix.float(), dim=1)

@app.post("/api/vitruvia/ask")
def ask(body: AskRequest):
    if not LOCK.acquire(blocking=False):
        raise HTTPException(503, "Neural engine busy")
    try:
        records, matrix = documentary_index()
        # Only previous questions provide context, not unverified generated answers.
        context = " ".join(t.question for t in body.history[-2:])
        queries = ["query: " + body.question]
        if context:
            queries.append("query: " + context + " " + body.question)
        vectors = torch.nn.functional.normalize(embeddings(queries).float().cpu(), dim=1)
        scores = matrix @ vectors.T
        score = scores[:, 0] if len(queries) == 1 else .8 * scores[:, 0] + .2 * scores[:, 1]
        if not torch.isfinite(score).all():
            raise ValueError("Invalid scores")
        # E5 scores are similarities, not calibrated probabilities. Deployment
        # must supply an empirically calibrated threshold rather than guess.
        threshold = float(os.environ["VITRUVIA_MIN_SIMILARITY"])
        if not -1 <= threshold <= 1:
            raise ValueError("Invalid threshold")
        chosen, seen = [], set()
        for i in torch.topk(score, min(40, len(records))).indices.tolist():
            if score[i].item() < threshold:
                break
            item = records[i]
            key = (item.url, item.locus, item.excerpt)
            if key in seen:
                continue
            seen.add(key)
            chosen.append(item)
            if len(chosen) == 8:
                break
        # Extractive organization: no second generative model, no fabricated synthesis.
        return {"engine": "pytorch", "status": "retrieved" if chosen else "insufficient",
                "answer": None, "sources": [item.model_dump() for item in chosen],
                "embedding_model": EMBED_MODEL, "coverage": len(records)}
    except Exception as exc:
        raise HTTPException(503, "Semantic index or model unavailable") from exc
    finally:
        LOCK.release()


@app.get("/health")
def health():
    return {"service": "vitruvia-pytorch-only", "device": DEVICE, "embedding_model": EMBED_MODEL, "index_loaded": bool(documentary_index.cache_info().currsize), "model_loaded": bool(embedding_model.cache_info().currsize)}
