"""Read-only local deployment gate. No downloads, no queries from users, no writes.
Run on the authorized inference host: python preflight.py
A successful preflight proves local retrieval for a fixed test question,
not academic quality, public endpoint availability or Google parity.
"""
import os
import sys
import json
import math
import time
import importlib.util
from pathlib import Path

# Force local-only model loading even if the surrounding environment permits downloads.
os.environ["VITRUVIA_ALLOW_DOWNLOAD"] = "0"

def main():
    report = {"ready": False, "downloads_allowed": False, "stage": "dependencies"}
    started = time.perf_counter()
    try:
        required = ("torch", "transformers", "fastapi", "pydantic", "uvicorn")
        report["dependencies_missing"] = [name for name in required if importlib.util.find_spec(name) is None]
        names = ("VITRUVIA_INDEX_DIR", "VITRUVIA_MIN_SIMILARITY", "VITRUVIA_MIN_SENTENCE_SIMILARITY")
        report["configuration_missing"] = [name for name in names if not os.environ.get(name)]
        root = os.environ.get("VITRUVIA_INDEX_DIR")
        report["index_files_missing"] = [name for name in ("manifest.json", "sources.jsonl", "vectors.pt") if not root or not (Path(root) / name).is_file()]
        report["stage"] = "prerequisites"
        if report["dependencies_missing"] or report["configuration_missing"] or report["index_files_missing"]:
            raise ValueError("Prerequisites incomplete")
        import torch
        from app import documentary_index, embeddings, AskRequest, ask, EMBED_MODEL, DEVICE
        report.update(torch=str(torch.__version__), model=EMBED_MODEL, device=DEVICE)
        report["stage"] = "configuration"
        for name in names[1:]:
            value = float(os.environ[name])
            if not math.isfinite(value) or not -1 <= value <= 1:
                report["invalid_setting"] = name
                raise ValueError("Invalid calibration")
        report["stage"] = "documentary_index"
        records, matrix = documentary_index()
        report.update(index_records=len(records), index_dimensions=int(matrix.shape[1]))
        report["stage"] = "local_embedding"
        vector = embeddings(["query: What is architectural proportion?"])
        if vector.ndim != 2 or vector.shape != (1, matrix.shape[1]) or not torch.isfinite(vector).all() or not vector.norm().item():
            raise ValueError("Embedding and index incompatible")
        report["stage"] = "local_retrieval"
        data = ask(AskRequest(question="What is architectural proportion?", language="en"))
        if data.get("engine") != "pytorch" or data.get("status") not in ("retrieved", "insufficient"):
            raise ValueError("Unexpected retrieval response")
        report.update(retrieval_status=data["status"], source_count=len(data.get("sources", [])), timing_ms=data.get("timing_ms"))
        # Abstention can be legitimate; it is not a successful content smoke test.
        report["answer_sentence_count"] = len(data.get("answer_sentences", []))
        report["ready"] = bool(data.get("sources")) and data["status"] == "retrieved"
        report["stage"] = "complete" if report["ready"] else "no_evidence_in_smoke_test"
    except Exception as exc:
        report["error_type"] = type(exc).__name__
        # Avoid exposing paths, credentials or contents of source records.
    report["elapsed_ms"] = round((time.perf_counter()-started)*1000, 2)
    print(json.dumps(report, ensure_ascii=False, indent=2))
    return 0 if report["ready"] else 1

if __name__ == "__main__":
    sys.exit(main())
