# Vitruvia PyTorch service — experimental, not deployed

Run on a separate Python host with provisioned model weights; this is not a Cloudflare Pages static asset or an R2 inference runtime. Install dependencies in a virtual environment, provision the E5 and Qwen models locally (downloads are disabled by default), then run from this directory:

    uvicorn app:app --host 127.0.0.1 --port 8000

GET /health reports whether models are loaded, not merely configured. POST /research accepts a question, language and bounded source excerpts, ranks them with E5/PyTorch and attempts cited Qwen generation. Zero-based source_indices map citation numbering to input sources. Citation validation checks format, not factual entailment. No automatic network retrieval or training is included. Run behind an authenticated, rate-limited proxy before exposing publicly; do not enable cross-origin browser access or transmit private queries without an explicit privacy policy. Existing static search remains unchanged until an actual backend is provisioned and verified.

Model downloads, service deployment and end-to-end inference are pending. No claim of Google AI Mode parity. Do not upload model weights or library corpus into GitHub.

## Vitruvia IA — semantic endpoint

The independent `vitruvia-torch.html` uses POST `/api/vitruvia/ask`, with E5 only. Set `VITRUVIA_INDEX_DIR` to the authorized local index, `VITRUVIA_MIN_SIMILARITY` to a calibrated passage threshold, and optionally `VITRUVIA_MIN_SENTENCE_SIMILARITY` to a separately calibrated sentence threshold. Without the last setting the endpoint returns documentary extracts only. With it, the same E5 encoder ranks up to 48 candidate sentences from retrieved passages and selects up to three verbatim sentences with 1-based source references. This is extractive retrieval, not generative reasoning or proof of factual relevance. The interface rejects sentences not present verbatim in the referenced excerpt. `timing_ms` separates index, embedding, ranking, answer selection and total server time; browser network time is separate. Calibrate thresholds on independent reviewed cases, including irrelevant but lexically similar documents, multilingual questions, and cases without evidence. Do not expose the endpoint before authentication, rate limits, privacy policy, host/index and real model validation. No new models or downloads are required by the sentence selector itself; the original E5 weights remain a deployment prerequisite.
