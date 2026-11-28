# Vitruvia PyTorch service — experimental, not deployed

Run on a separate Python host with provisioned model weights; this is not a Cloudflare Pages static asset or an R2 inference runtime. Install dependencies in a virtual environment, provision the E5 and Qwen models locally (downloads are disabled by default), then run from this directory:

    uvicorn app:app --host 127.0.0.1 --port 8000

GET /health reports whether models are loaded, not merely configured. POST /research accepts a question, language and bounded source excerpts, ranks them with E5/PyTorch and attempts cited Qwen generation. Zero-based source_indices map citation numbering to input sources. Citation validation checks format, not factual entailment. No automatic network retrieval or training is included. Run behind an authenticated, rate-limited proxy before exposing publicly; do not enable cross-origin browser access or transmit private queries without an explicit privacy policy. Existing static search remains unchanged until an actual backend is provisioned and verified.

Model downloads, service deployment and end-to-end inference are pending. No claim of Google AI Mode parity. Do not upload model weights or library corpus into GitHub.
