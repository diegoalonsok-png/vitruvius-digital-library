# English recension — editorial working checkpoint, 2026-12-06

Status: IN PROGRESS; not a release. Source: user-supplied `kurilo-theory-en(1).docx`, followed by `Vitruvius_EN_revision_en_curso.docx` (revision 01). Do not overwrite published PDF/DOCX until pagination, full collation and integrity are verified.

## Verified sample from revision 01
- I.praef.3 (paragraphs 1431–1432, zero-based): Latin agrees with Kurilo ES V514 and FR V554; Krohn digital text agrees apart from casing; Rose has `tradantur` instead of `traderentur`. English conveys the adopted text; retain.
- I.1.1 (1434, 1437): Latin agrees with Kurilo ES/FR. English is idiomatic and preserves fabrica and ratiocinatio. Rose differs in `qua` and `sollertia, ratione proportionis`; Krohn TEI has suspicious flattening `perficit ur` and `pro demonstrare`. Consult printed editions before any Latin intervention. Paragraph 4076 quotes a different Latin formulation without clear attribution: flag for verification.
- I.3.2 (1664–1665): Latin agrees with ES/FR including editorial supplement; English is sound; consider rendering `apta et commoda distributio` explicitly as suitable and convenient distribution. Rose differs in the supplement. Paragraph 4605 retains a Spanish translation and should be corrected in the English comparative apparatus.
- Paragraph 4603 retains `various knowledges`; harmonise with the approved translation at 1437.
- Paragraph 4083 retains `From architecture`; correct citation to `De architectura`.
- Front matter index retains Spanish headings and old pagination; regenerate after final typesetting.

## Release gate
Complete 731-locus comparison with Kurilo ES/FR, Krohn and Rose; check Greek, notes, tables and appendices; document all substantive changes, consult Budé where accessible. Generate PDF from the final DOCX, validate pagination and visual rendering, upload identical versions to GitHub and R2, update indexes, test public readers, and merge. Preserve British Library institutional citations and R2 folios. No release or binary upload performed in this checkpoint.

## Revision 03 — current working checkpoint
- Input: `Vitruvius_EN_revision_02.docx`; output: `Vitruvius_EN_revision_03.docx` (conversation attachment, binary not uploaded to GitHub or R2). SHA-256: `da828439e8dfe0999bcbc91ce1fc9945dd68b6d677788566f71ebd9970bdad16`.
- I.2.1–9 compared against Kurilo ES V514, FR V554, Krohn TEI and Rose digital transcription. Main Latin and Greek agree in wording with ES/FR and Krohn, subject to punctuation/casing and critical signs flattened by the digital source. Rose variants retained. Printed facsimiles and Budé not checked in this pass.
- Applied 37 text replacements in revision 03, including ichnography (not iconography), scenography (not set design), cubit (not elbow), thole-pins, roof-water drainage (not drip irrigation), and restoration of selected Latin and Greek terms in commentary. Main constituted text unchanged. I.3.2 English now renders apta et commoda distributio explicitly.
- All 105 other ZIP members unchanged; visual QA and pagination remain pending. Next: I.3 apparatus and I.4 onward. Full 731-locus verification and final release not completed. Do not reindex or replace published PDFs with this working checkpoint.

## Revisions 04–05 — working checkpoint
- Revision 04: I.3.1–2 and I.4.1–12 compared; 41 replacements recorded in conversation file `Vitruvius_EN_registro_revision_04.md`; DOCX SHA-256 `efb7320701ef406b478cab94184f96feb5624c2041ef474a09ab6d702d1d8a50`.
- Revision 05: I.5.1–8, I.6.1–13, I.7.1–2 compared against Kurilo ES/FR, Krohn TEI and Rose digital transcriptions. 22 of 23 reference loci agree with Krohn wording after ignoring critical brackets and punctuation; I.6.2 incerta (Kurilo and Rose) versus certa (Krohn) preserved and explicitly identified in apparatus. 74 replacements applied in commentary, including infra alveum fossae (Rose intra), gravitudo arteriace, Tritonem aereum, city blocks (not apples), Roman paces, and British spelling. Main Latin/Greek paragraphs unchanged; 105 other DOCX package members byte-identical. No facsimile or Budé verification in this pass.
- Current working DOCX `Vitruvius_EN_revision_05.docx` SHA-256 `a1ee04249fc2e004a575d64f3717d22a3137dd18d06c58736b1de91ebd334ab0`. Detailed record `Vitruvius_EN_registro_revision_05.md`. Both conversation attachments, not uploaded binaries. Next: Book II preface. Visual QA, full notes review, full 731-locus collation and publication remain open. No change to public PDF/DOCX/R2/indexes.

## Revision 05 — intermediate PDF export, 2026-12-06
- Canonical-named staging files generated from the revision 05 DOCX, not deployed: `kurilo-theory-en.docx` (9,102,230 bytes; SHA-256 `a1ee04249fc2e004a575d64f3717d22a3137dd18d06c58736b1de91ebd334ab0`) and `kurilo-theory-en.pdf` (12,279,653 bytes; SHA-256 `f7fd04ae5c3e20fc8203b0169a50347d41835b5cde239f61d64fab8454e5f79a`). LibreOffice Writer 25.2.3.2 PDF export: 1,258 physical pages, 145 × 210 mm nominal trim. Printed final folio 1,266, and static TOC still gives Colophon 1,157. Therefore pagination parity with Microsoft Word and index correctness are NOT certified; sampled page rendering only. Resolve page numbering and regenerate indices before claiming a release.
- Binary deployment not performed: available GitHub connector cannot directly ingest the local DOCX/PDF as files; R2 write access not established. Public original files and indexes remain unchanged. This commit records the staging checkpoint only, not a merged binary release. Continue from revision 05, not older public originals.
