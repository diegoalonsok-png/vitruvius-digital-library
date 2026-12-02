# Vitruvia PyTorch service — experimental, not deployed

Run on a separate Python host with provisioned model weights; this is not a Cloudflare Pages static asset or an R2 inference runtime. Install dependencies in a virtual environment, provision the E5 and Qwen models locally (downloads are disabled by default), then run from this directory:

    uvicorn app:app --host 127.0.0.1 --port 8000

GET /health reports whether models are loaded, not merely configured. POST /research accepts a question, language and bounded source excerpts, ranks them with E5/PyTorch and attempts cited Qwen generation. Zero-based source_indices map citation numbering to input sources. Citation validation checks format, not factual entailment. No automatic network retrieval or training is included. Run behind an authenticated, rate-limited proxy before exposing publicly; do not enable cross-origin browser access or transmit private queries without an explicit privacy policy. Existing static search remains unchanged until an actual backend is provisioned and verified.

Model downloads, service deployment and end-to-end inference are pending. No claim of Google AI Mode parity. Do not upload model weights or library corpus into GitHub.

## Independent semantic retrieval

POST `/rank` accepts the same JSON as `/research` and returns ranked zero-based source indices without invoking Qwen. `/research` returns `retrieval_only` with a null answer if generation fails after successful ranking. A ranking failure is still HTTP 503. This ranks supplied passages; it does not yet retrieve the entire corpus from a vector index.

CPU contract tests: `python -m pip install httpx` then `python -m unittest -v test_retrieval` from this directory. Tests use synthetic Torch vectors and mocked embedding/generation calls; real E5 accuracy, model availability and live latency require a separate benchmark with provisioned weights. No new public deployment or credentials are configured.
