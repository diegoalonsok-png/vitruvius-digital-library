import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
const text=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
const json=p=>JSON.parse(text(p));
const registry=json("data/classics-corpus/search-registry.json");
const coverage=json("data/classics-corpus/coverage-audit.json");
const manifest=json("data/critical-editions/concordance-r2-sources.json");
const ocrSearch=text("assets/concordancia-ocr-vitruvio.js");
const historicalSearch=text("assets/historical-search.mjs");
const criticalSearch=text("assets/classics-corpus-search.js");
// Historical OCR is available through the dedicated page concordance and
// facsimile readers, not counted as a second critical textual edition.
for(const [id,pages,sourcePath] of [
 ["krohn-1912",314,"data/critical-editions/krohn-1912-tei-loci.json"],
 ["rose-1899",358,"data/critical-editions/rose-1899-transcribed-loci.json"]
]){
 const entry=registry.entries.find(e=>e.workId===id+"-indexed");
 assert.equal(entry?.format,"critical-indexed-latin");
 assert.equal(entry.path,sourcePath);
 assert.equal(entry.language,"la");
 const latin=json(sourcePath);
 assert.equal(latin.passages.length,731);
 assert.equal(new Set(latin.passages.map(p=>p.locus)).size,731);
 assert(latin.passages.every(p=>p.latin?.trim()),id+" empty Latin locus");
 assert.equal(new Set(latin.passages.map(p=>Number(p.locus.split(".")[0]))).size,10);
 assert(latin.passages.some(p=>/\bsymmetria\b/i.test(p.latin)));
 const source=manifest.editions.find(e=>e.edition===id);
 assert.equal(source?.path,sourcePath);
 assert.equal(source?.loci,731);
 assert.equal(createHash("sha256").update(readFileSync(new URL("../"+sourcePath,import.meta.url))).digest("hex"),source.sha256,"R2 manifest must identify the same local source bytes");
 const ocrPath="data/text/"+id+".json",ocr=json(ocrPath);
 assert.equal(ocr.length,pages);
 assert.deepEqual(ocr.map(p=>p.page),Array.from({length:pages},(_,i)=>i+1));
 assert(ocr.some(p=>/architectura/i.test(p.text)));
 assert(ocr.some(p=>/\bsymmetria\b/i.test(p.text)));
 assert(ocrSearch.includes(ocrPath),"Dedicated OCR concordance omits "+id);
 assert(historicalSearch.includes(ocrPath),"Historical page search omits "+id);
 assert(!registry.entries.some(e=>e.path===ocrPath&&e.format==="critical-indexed-latin"),"OCR must not be counted as a critical edition");
}
const report=coverage.works.find(w=>w.id==="krohn-1912-pdf");
assert(/OCR/.test(report?.notes||""),"Coverage must warn about OCR, not claim critical transcription");
assert(criticalSearch.includes("critical-indexed-latin"));
assert(ocrSearch.includes('e.id+".html?image="'));
assert(ocrSearch.includes('encodeURIComponent(term)'));
assert(historicalSearch.includes('new URLSearchParams(location.search)'));
console.log("PASS: both Latin indexes (731 loci each) and independent page OCR (314/358) retained; provenance and facsimile links checked.");
