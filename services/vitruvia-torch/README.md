# Vitruvia PyTorch service — experimental, not deployed

Run on a separate Python host with provisioned model weights; this is not a Cloudflare Pages static asset or an R2 inference runtime. Install dependencies in a virtual environment, provision the E5 and Qwen models locally (downloads are disabled by default), then run from this directory:

    uvicorn app:app --host 127.0.0.1 --port 8000

GET /health reports whether models are loaded, not merely configured. POST /research accepts a question, language and bounded source excerpts, ranks them with E5/PyTorch and attempts cited Qwen generation. Zero-based source_indices map citation numbering to input sources. Citation validation checks format, not factual entailment. No automatic network retrieval or training is included. Run behind an authenticated, rate-limited proxy before exposing publicly; do not enable cross-origin browser access or transmit private queries without an explicit privacy policy. Existing static search remains unchanged until an actual backend is provisioned and verified.

Model downloads, service deployment and end-to-end inference are pending. No claim of Google AI Mode parity. Do not upload model weights or library corpus into GitHub.

## Vitruvia IA — semantic endpoint

The independent `vitruvia-torch.html` uses POST `/api/vitruvia/ask`, with E5 only. Set `VITRUVIA_INDEX_DIR` to the authorized local index, `VITRUVIA_MIN_SIMILARITY` to a calibrated passage threshold, and optionally `VITRUVIA_MIN_SENTENCE_SIMILARITY` to a separately calibrated sentence threshold. Without the last setting the endpoint returns documentary extracts only. With it, the same E5 encoder ranks up to 48 candidate sentences from retrieved passages and selects up to three verbatim sentences with 1-based source references. This is extractive retrieval, not generative reasoning or proof of factual relevance. The interface rejects sentences not present verbatim in the referenced excerpt. `timing_ms` separates index, embedding, ranking, answer selection and total server time; browser network time is separate. Calibrate thresholds on independent reviewed cases, including irrelevant but lexically similar documents, multilingual questions, and cases without evidence. Do not expose the endpoint before authentication, rate limits, privacy policy, host/index and real model validation. No new models or downloads are required by the sentence selector itself; the original E5 weights remain a deployment prerequisite.


## Bibliotheca: optional neural concordance ranking
Experimental branch only. With the authorized Python host, local E5 weights, authenticated rate-limited same-origin proxy and `VITRUVIA_BIBLIOTHECA_RANK=1`, open `bibliotheca-graeca-latina.html?neural=1`. Submit a literal concordance and explicitly click the AI ranking button. Only the first 32 retrieved passages may be reordered; all candidates, editions, links and the count are retained. Disabled/unavailable service, stale response, timeout or invalid permutation falls back to the original concordance. The application does not store query text; verify proxy/access-log privacy before enabling. No automatic logging, clicks-as-labels, model downloads or learning on private reader queries.

Offline practice: collect authorized public Latin/Greek concordance exercises from the existing corpus, verify excerpts against their exact edition/locus, and have relevance independently reviewed. Keep candidate order, query families separated across train/validation/test, and reserved benchmarks untouched. JSONL format: {"group":"family-id","split":"train","reviewed":true,"question":"public practice term","candidates":[{"workId":"catalogue-id","locus":"verified locus","excerpt":"verified excerpt","relevant":2}, ...]}. Require at least ten independently reviewed queries per split; report unique work IDs, not catalogue totals. Run with downloads disabled and locally provisioned E5:

    python train_bibliotheca.py --labels /authorized/reviewed-lexical-practice.jsonl --out /authorized/calibration-report.json

This reuses the existing supervised PyTorch calibration (E5 cosine plus reciprocal original rank), not full E5 weight training. Report held-out nDCG@8 versus lexical-only, E5-only and previous blend. Set `VITRUVIA_BIBLIOTHECA_SEMANTIC_WEIGHT` manually only after verified improvement, regression checks and authorization; otherwise default 1 (E5). Do not claim all works are indexed or trained without evidence. Training data, reports containing private data, corpus and model weights stay outside GitHub. Rollback: disable feature flag and remove the experimental URL parameter; traditional search is independent.


## Bibliotheca semantic passage retrieval (experimental)
Separate from the optional reranker: the Semantic search button on the same
concordance form, visible only with `?neural=1`, queries an offline passage
index, not just literal hits. It uses the same E5 encoder and respects work
and original-language filters. Results retain the registered source, edition,
locus and contiguous excerpt; technical segments are not critical loci.
The ordinary concordance remains unchanged.

On an authorized inference host, provision the existing search registry and
its authorized local mirror (repository-relative files; R2 objects under
mirror/r2/<object path>). No downloader is included. Run:

    python bibliotheca_passages.py --registry /authorized/search-registry.json --mirror /authorized/mirror --out /authorized/bibliotheca-index-v1

The pilot supports registered JSON passages with explicit identities and
locators, including explicit bilingual fields; other formats and unavailable
objects are recorded as skipped, never assumed complete. The index consists
of edition shards, source rows and a final manifest, all outside GitHub.
Large derivative corpus files must follow the R2 policy. No new books,
downloads or changes to original texts. Count actual distinct work IDs,
editions and chunks; chunks are not unique philological loci. The pilot
performs a disk-shard scan and requires latency measurement before expansion.

After independent relevance, coverage, source/locus, and latency tests,
provision the authenticated rate-limited same-origin proxy and enable
`VITRUVIA_BIBLIOTHECA_SEMANTIC=1`, `VITRUVIA_BIBLIOTHECA_INDEX_DIR` and
a separately calibrated `VITRUVIA_BIBLIOTHECA_MIN_SIMILARITY`.
Do not expose before privacy/access-log review and deployment approval.
Latin/ancient Greek semantic quality must be measured, not assumed from
modern multilingual E5 capabilities. Turn off the flag to roll back.
No actual index build or inference is implied by these instructions.
