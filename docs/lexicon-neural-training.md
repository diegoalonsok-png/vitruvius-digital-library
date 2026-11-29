# Lexicon neural assistant
Independent CPU-only PyTorch concept classifier. It is not a language model, translator, lemmatizer or substitute for the corpus index.

- Training source: existing Conceptus multilingual aliases plus editorially reviewed feedback.
- Daily GitHub Actions schedule: 06:25 UTC (03:25 Buenos Aires); also runs on relevant pushes and manual dispatch.
- Model export: `data/lexicon/neural-model.json`; validation report: `data/lexicon/neural-report.json`.
- Candidate must match or exceed the character-ngram baseline on held-out aliases (top-1/top-3) and not regress against an existing comparable model. Rejected candidates do not overwrite existing weights.
- The web assistant only suggests attested conceptual vocabulary and never rewrites the original query automatically. If weights are missing, documented Conceptus suggestions remain available.
- Optional local feedback: select “Save selected suggestions on this device for review”, then choose a suggested term. Export locally, review each example and add only non-personal, correct lexical terms to `data/lexicon/neural-reviewed-feedback.json` with `reviewed: true`. Unreviewed entries are ignored.
- The site does not collect or transmit visitor query history. The feedback loop is editorially supervised, not unsupervised self-training from every query.
- Remove the assistant script from the HTML to disable it; existing Lexicon functionality is independent.
- Before claiming production readiness: inspect the first workflow run, the numerical report, the actual published model, and browser tests against live corpus results. Held-out aliases alone do not establish retrieval quality for complex philological questions.
