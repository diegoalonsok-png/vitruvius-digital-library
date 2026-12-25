/* Regression checks for static-site security and bibliographic integrity.
 * This does not replace the browser smoke tests or establish philological accuracy.
 */
import assert from "node:assert/strict";
import {readFileSync,existsSync} from "node:fs";
import {resolve,dirname} from "node:path";
import {fileURLToPath} from "node:url";
import vm from "node:vm";
const root=resolve(dirname(fileURLToPath(import.meta.url)),"..");
const read=p=>readFileSync(resolve(root,p),"utf8");
const json=p=>JSON.parse(read(p));
/* The three provenance inventories describe different acquisitions, not
   three copies of every edition. Keep exact URL, work, language and hash checks. */
const remoteBase="https://libros.vitruvius-digital-library.org/corpus/";
const legacy=json("data/r2/corpus-manifest.json");
const expansion=json("data/r2/classics-expansion-manifest.json");
const translations=json("data/r2/classics-translation-manifest.json");
assert.equal(legacy.schema,"vdl-corpus-r2-1");
assert.equal(expansion.schema,"vdl-classics-expansion-manifest-v1");
assert.equal(translations.schema,"vdl-classics-translation-manifest-v1");
const manifiestoR2=[
 ...legacy.obras.map(o=>({...o,url:remoteBase+o.archivo})),
 ...[...expansion.editions,...translations.editions].map(o=>({...o,archivo:o.filename,pasajes:o.passages}))
];
function matchingRemote(entry){
 // The explicitly documented grouped Homeric record preserves a distinct
 // CTS source; this is an identity check, not a claim of textual equivalence.
 const alias=entry.workId==="cts-tlg1805-tlg005"&&entry.sourceWorkId==="cts-tlg1805-tlg006"&&entry.sourceUrn==="urn:cts:greekLit:tlg1805.tlg006.1st1K-grc1"&&entry.sha256==="0135e0fd160b26ac65146360ba9866a9e81b7ffbd95557b0b3957a704e67848d";
 return manifiestoR2.find(o=>o.url===entry.path&&o.workId===(alias?entry.sourceWorkId:entry.workId)&&o.language===entry.language&&o.pasajes>0&&/^[a-f0-9]{64}$/.test(o.sha256||"")&&(!entry.sha256||entry.sha256===o.sha256)&&(!entry.passages||entry.passages===o.pasajes)&&(!entry.sourceUrn||entry.sourceUrn===o.sourceUrn||o.sources?.some(v=>v.editionUrn===entry.sourceUrn)));
}

const mainPages=["index.html","vitruvia.html","bibliotheca-graeca-latina.html","classics-text-reader.html","classics-parallel-reader.html"];
for(const page of mainPages){
 const html=read(page);
 assert.match(html,/<meta\s+name="referrer"\s+content="strict-origin-when-cross-origin">/i,"Missing referrer policy: "+page);
 assert.equal((html.match(/<meta\s+name="referrer"/gi)||[]).length,1,"Duplicate referrer policy: "+page);
}
// El Index locorum debe permanecer al final de la barra del Scriptorium y conducir a una página existente.
const scriptorium=read("scriptorium.html");
assert.match(scriptorium, /<nav class="script-section-nav"[^>]*>[\s\S]*<a class="script-index-locorum" href="index-locorum\.html"[^>]*>Index locorum<\/a><\/nav>/, "Scriptorium: falta botón Index locorum al final de herramientas");
assert(existsSync(resolve(root,"index-locorum.html")), "Falta la página destino del Index locorum");
const catalogue=json("data/bibliotheca-graeca-latina-I-bce-I-ce.json");
const registry=json("data/classics-corpus/search-registry.json");
const report=json("data/classics-corpus/coverage-audit.json");
assert(Array.isArray(catalogue.works)&&catalogue.works.length>0,"Classical catalogue empty");
const workIds=catalogue.works.map(w=>w.id);
const supplement=json("data/bibliotheca-expansion-publicada-2026-11-16.json").works;
const allIds=[...workIds,...supplement.map(w=>w.id)];
assert.equal(new Set(allIds).size,allIds.length,"Duplicate work identifiers across catalogues");
const listed=new Set(allIds),indexed=new Set();
const languages=new Set(["la","grc","es","en","fr","de","it","pt"]);
// Three originals reuse immutable, already-hosted Lexicon sources. This strict
// allowlist rejects arbitrary alternate paths, languages and source aliases.
const sharedLatinSources=new Map([
 ["varro-rustica",{path:"data/lexicon/fontes/varro-rustica-la.json",sourceWorkId:"varro-rustica"}],
 ["frontinus",{path:"data/lexicon/fontes/frontinus-aquaeductu-la.json",sourceWorkId:"frontinus-aquaeductu"}],
 ["pliny",{path:"data/lexicon/fontes/pliny-naturalis-la.json",sourceWorkId:"pliny-naturalis"}]
]);
const isSharedLatin=(id,language,path,sourceWorkId)=>{
 const allowed=sharedLatinSources.get(id);
 return language==="la"&&Boolean(allowed)&&path===allowed.path&&sourceWorkId===allowed.sourceWorkId;
};

for(const entry of registry.entries){
 const critical=entry.language==="la"&&entry.format==="critical-indexed-latin"&&
  (entry.workId==="krohn-1912-indexed"&&entry.path==="data/critical-editions/krohn-1912-tei-loci.json"||
   entry.workId==="rose-1899-indexed"&&entry.path==="data/critical-editions/rose-1899-transcribed-loci.json");
 assert(listed.has(entry.workId)||critical,"Index references unknown work "+entry.workId);
 assert(languages.has(entry.language),"Unrecognized language "+entry.language);
 assert(typeof entry.path==="string"&&!entry.path.startsWith("/")&&!entry.path.includes(".."),"Unsafe corpus path");
 if(/^https:/.test(entry.path))
  assert(/^https:\/\/libros\.vitruvius-digital-library\.org\/corpus\/[a-z0-9-]+\.json$/.test(entry.path),"Ruta remota inesperada "+entry.path);
 else assert(existsSync(resolve(root,entry.path)),"Missing indexed text "+entry.path);
 if(entry.format==="json-passages"&&/^https:/.test(entry.path)){
  /* Texto alojado en R2: el repositorio guarda el manifiesto, no el texto. */
  const ficha=matchingRemote(entry);
  assert(ficha,"Texto en R2 sin coincidencia de identidad, idioma, procedencia o huella en los manifiestos: "+entry.path);
 }else if(entry.format==="json-passages"){
  const canonical=/^data\/classics-corpus\/[a-z0-9-]+\.json$/.test(entry.path);
  const shared=isSharedLatin(entry.workId,entry.language,entry.path,entry.sourceWorkId);
  assert(canonical||shared,"Unexpected corpus pathname or unverified shared source: "+entry.path);
  assert(!entry.sourceWorkId||shared,"Unverified source alias: "+entry.workId);
  const source=json(entry.path);
  assert.equal(source.workId,shared?entry.sourceWorkId:entry.workId,"Work ID differs: "+entry.path);
  assert.equal(source.language,entry.language,"Wrong translation language: "+entry.path);
  assert(Array.isArray(source.passages)&&source.passages.length>0,"Empty indexed corpus: "+entry.path);
 }
 if(!critical)indexed.add(entry.workId);
}
for(const work of catalogue.works){
 for(const [language,path] of Object.entries(work.corpusFiles||{})){
  assert(languages.has(language),"Unsupported language for "+work.id);
  const canonical=new RegExp("^data/classics-corpus/[a-z0-9-]+-"+language+"\\.json$").test(path);
  const entry=registry.entries.find(e=>e.workId===work.id&&e.language===language&&e.path===path);
  const shared=entry&&isSharedLatin(work.id,language,path,entry.sourceWorkId);
  const remote=entry&&path.startsWith("https://libros.vitruvius-digital-library.org/corpus/")&& /^[a-z0-9-]+\.json$/.test(path.split("/").pop())&&
   Boolean(matchingRemote(entry));
  assert(canonical||shared||remote,"Unexpected work text path "+path);
  assert(registry.entries.some(e=>e.workId===work.id&&e.language===language&&e.path===path),
   "Unregistered reader text "+path);
 }
}
assert.equal(registry.entries.length,registry.count,"Registry version total differs");
assert.equal(new Set(registry.entries.map(e=>e.workId)).size,registry.works,"Registry distinct work total differs");
assert.equal(indexed.size,registry.works-2,"The two independently indexed historical Vitruvius editions must not inflate the ancient-work catalogue");
assert.equal(report.counts.cataloguedWorks,catalogue.works.length,"Published catalogue audit stale");
assert.equal(report.counts.indexedTextVersions,
 registry.entries.filter(e=>workIds.includes(e.workId)).length,
 "Published primary-catalogue text count stale; supplementary versions are separate");
const source=read("assets/bibliotheca-graeca-latina.js");
const begin=source.indexOf("function safePublicHref(value){");
const end=source.indexOf("function navLink(url,txt)",begin);
assert(begin!==-1&&end>begin,"Safe URL guard not present");
const sandbox={URL};vm.runInNewContext(source.slice(begin,end)+"\nthis.check=safePublicHref;",sandbox);
for(const unsafe of ["javascript:alert(1)","data:text/html,foo","http://example.org/","//evil.example/p","../secret.html","https://user:pass@example.org/x"]){
 assert.equal(sandbox.check(unsafe),"","Unsafe destination was allowed: "+unsafe);
}
assert.equal(sandbox.check("https://atlas.perseus.tufts.edu/"),"https://atlas.perseus.tufts.edu/");
assert.equal(sandbox.check("classics-text-reader.html?work=didache"),"classics-text-reader.html?work=didache");
console.log("PASS public pages: referrer policies, safe outbound URL schemes, "+catalogue.works.length+" catalogue records, "+registry.entries.length+" registered text versions.");
