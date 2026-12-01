/* Search the actual hosted classical texts, not catalogue-only records.
   The small registry is generated from existing files; JSON and HTML are read on demand.
   Search is literal (diacritics folded), not OCR or verified morphological lemmatization. */
(()=>{
"use strict";
if(window.ClassicsCorpusSearch)return;
const REGISTRY="data/classics-corpus/search-registry.json";
/* Shared Latin sources use existing Lexicon JSON; no text duplicates. */
const SHARED_LATIN_SOURCES={"varro-rustica":"data/lexicon/fontes/varro-rustica-la.json","frontinus":"data/lexicon/fontes/frontinus-aquaeductu-la.json","pliny":"data/lexicon/fontes/pliny-naturalis-la.json"};
const LEGACY=[
 ["theophrastus-characters","grc","Teofrasto","Caracteres"],
 ["plato-apology","grc","Platón","Apología de Sócrates"],
 ["aristotle-poetics","grc","Aristóteles","Poética"],
 ["epictetus-enchiridion","grc","Epicteto","Enchiridion"],
 ["homer-iliad","grc","Homero","Ilíada"],
 ["homer-odyssey","grc","Homero","Odisea"],
 ["caesar-gallico","la","Julio César","De bello Gallico"],
 ["virgil-aeneid","la","Virgilio","Aeneis"],
 ["virgil-georgica","la","Virgilio","Georgica"],
 ["petronius-satyrica","la","Petronio","Satyrica"],
 ["apuleius-metamorphoses","la","Apuleyo","Metamorphoses"],
 ["cicero-officiis","la","Cicerón","De officiis","corpus/cicero-de-officiis-la.html"],
 ["lucretius","la","Lucrecio","De rerum natura","corpus/lucretius-de-rerum-natura-la.html"],
 ["catullus-carmina","la","Catulo","Carmina","corpus/catullus-carmina-la.html"]
].map(([workId,language,author,title,html])=>({
 workId,language,author,title,format:html?"html-text":"json-passages",
 path:html||"data/classics-corpus/"+workId+"-"+language+".json",
 reader:html||"classics-text-reader.html?work="+workId+"&lang="+language
}));
let registered=null,registryTask=null,lastDiagnostics={mode:"not-searched",targeted:0,loaded:0,failed:0};
const cache=new Map();
function valid(e){
 return e&&/^[a-z0-9-]+$/.test(e.workId||"")&&["grc","la","en","es","fr","it","de","pt"].includes(e.language)
  &&(e.format==="html-text"?/^corpus\/[a-z0-9-]+\.html$/.test(e.path||"")
    :e.format==="json-passages"&&(/^data\/classics-corpus\/[a-z0-9-]+\.json$/.test(e.path||"")||
       /^https:\/\/libros\.vitruvius-digital-library\.org\/corpus\/[a-z0-9-]+\.json$/.test(e.path||"")||
       (e.language==="la"&&e.path===SHARED_LATIN_SOURCES[e.workId]&&Boolean(e.sourceWorkId)))
     ||e.format==="structured-bilingual"&&e.workId==="vitruvius"&&
      /^data\/structured\/(?:recensio-es|recensio-fr|theory-en)\.json$/.test(e.path||"")
     ||e.format==="critical-indexed-latin"&&e.language==="la"&&
      (e.workId==="krohn-1912-indexed"&&e.path==="data/critical-editions/krohn-1912-tei-loci.json"||
       e.workId==="rose-1899-indexed"&&e.path==="data/critical-editions/rose-1899-transcribed-loci.json"));
}
async function registry(){
 if(!registryTask)registryTask=fetch(REGISTRY).then(r=>{if(!r.ok)throw Error("HTTP "+r.status);return r.json()}).then(async j=>{
  if(j.schema!=="vitruvia-classics-search-registry-v1"||!Array.isArray(j.entries)||j.entries.length<14)throw Error("Registro de búsqueda incompleto");
  registered=j.entries.filter(valid);if(registered.length<14)throw Error("Registro con rutas o metadatos inválidos");if(registered.length!==j.entries.length)console.warn("Entradas inválidas omitidas:",j.entries.length-registered.length);
  // Greek textual editions are separately attested and served outside Pages.
  const extras=await Promise.allSettled([Promise.resolve().then(()=>window.ClassicsOffsiteGreek?.entries?.()||[]),Promise.resolve().then(()=>window.ClassicsOffsiteLatin?.entries?.()||[])]);for(const result of extras)if(result.status==="fulfilled"&&Array.isArray(result.value))registered=registered.concat(result.value);
  return registered;
 }).catch(()=>{registered=LEGACY;return LEGACY});
 return registryTask;
}
const fold=s=>window.ClassicalLexicon?window.ClassicalLexicon.fold(s):String(s||"").normalize("NFD").replace(/\p{M}/gu,"").toLowerCase().replace(/ς/g,"σ").replace(/j/g,"i").replace(/v/g,"u");
function matches(text,q){
 if(window.ClassicalLexicon)return window.ClassicalLexicon.find(text,q,{prefix:false}); // Concordancia literal: palabra/frase completa, no prefijo accidental.
 const t=fold(text),k=fold(q),out=[];if(!k)return out;
 const isLetter=c=>!!c&&/[\p{L}]/u.test(c);
 let i=t.indexOf(k);while(i>=0&&out.length<80){if(!isLetter(t[i-1])&&!isLetter(t[i+k.length]))out.push([i,i+k.length]);i=t.indexOf(k,i+Math.max(1,k.length))}return out;
}
function snippet(text,[a,b]){
 const s=Math.max(0,a-90),e=Math.min(text.length,b+140);
 return (s?"…":"")+text.slice(s,a)+"«"+text.slice(a,b)+"»"+text.slice(b,e)+(e<text.length?"…":"");
}
function loadJson(e){
 if(e.format==="remote-json-passages")
  return (e.language==="grc"?window.ClassicsOffsiteGreek?.load(e):e.language==="la"?window.ClassicsOffsiteLatin?.load(e):null)||Promise.resolve(null);
 /* El texto de las obras nuevas se sirve desde el dominio de la biblioteca
    en R2: no es del mismo origen que la página, y el cargador local lo
    rechaza. Esas rutas van por el camino remoto, que ya trae su propia
    caché y su espera entre reintentos. */
 const remota=/^https:\/\/libros\.vitruvius-digital-library\.org\//.test(e.path||"");
 if(!cache.has(e.path))cache.set(e.path,
  (async()=>{
   if(!remota&&/^data\/classics-corpus\/[a-z0-9-]+\.json$/.test(e.path)){
    const mirror=await import("./classics-r2-mirror.mjs?v=20261127-1").then(m=>m.loadCertifiedMirror(e.path,{workId:e.sourceWorkId||e.workId,language:e.language})).catch(()=>null);
    if(mirror)return mirror;
   }
   return remota&&window.VitruviaData?.remoteJSON?window.VitruviaData.remoteJSON(e.path):
    window.VitruviaData?.json&&!remota?window.VitruviaData.json(e.path):
    fetch(e.path).then(r=>{if(!r.ok)throw Error("HTTP "+r.status);return r.json()});
  })()
   .then(d=>d?.workId===(e.sourceWorkId||e.workId)&&d?.language===e.language&&Array.isArray(d.passages)?d:null).catch(()=>null));
 return cache.get(e.path);
}
function loadStructured(e){
 // Reuse one immutable source JSON for multiple languages; index only its attested passages.
 if(!cache.has(e.path))cache.set(e.path,
  (window.VitruviaData?.json?window.VitruviaData.json(e.path):
   fetch(e.path).then(r=>{if(!r.ok)throw Error("HTTP "+r.status);return r.json()}))
   .then(d=>Array.isArray(d.passages)&&d.edition===e.edition?d:null).catch(()=>null));
 return cache.get(e.path).then(d=>{
  if(!d||!(e.language==="la"||d.language===e.language))return null;
  const field=e.language==="la"?"latin":"translation";
  return {attribution:"Edición "+d.version+" · "+d.edition+
   " · texto estructurado de autoría editorial; fuente DOCX y SHA256 en el archivo",
   passages:d.passages.filter(p=>typeof p[field]==="string"&&p[field].trim())
     .map(p=>({locus:p.locus,text:p[field]}))};
 });
}
function loadCriticalIndexed(e){
 if(!cache.has(e.path))cache.set(e.path,fetch(e.path).then(r=>{if(!r.ok)throw Error("HTTP "+r.status);return r.json()}).then(d=>
  d?.edition===e.workId.replace("-indexed","")&&Array.isArray(d.passages)&&d.passages.length>=700?
   {attribution:e.sourceDescription,passages:d.passages.filter(p=>typeof p.latin==="string"&&p.latin.trim()).map(p=>({locus:p.locus,text:p.latin}))}:null
 ).catch(()=>null));
 return cache.get(e.path);
}
function loadHistoricalOcr(e){
 // Keep machine OCR separate from editorial Latin. Its locators are PDF pages only.
 if(!cache.has(e.path))cache.set(e.path,fetch(e.path).then(r=>{
  if(!r.ok)throw Error("HTTP "+r.status);return r.json();
 }).then(rows=>Array.isArray(rows)&&rows.length>=200&&rows.every(p=>
  Number.isInteger(p.page)&&typeof p.text==="string")
   ?{attribution:"Fritz Krohn (1912) · OCR por página, lectura no cotejada",
     passages:rows.filter(p=>p.text.trim().length>0).map(p=>({
       locus:"p. "+p.page,page:p.page,text:p.text
     }))}:null).catch(()=>null));
 return cache.get(e.path);
}
function loadHtml(e){
 if(!cache.has(e.path))cache.set(e.path,fetch(e.path).then(r=>{if(!r.ok)throw Error("HTTP "+r.status);return r.text()}).then(h=>{
  const doc=new DOMParser().parseFromString(h,"text/html");
  const attribution=doc.querySelector(".provenance")?.textContent?.replace(/\s+/g," ").trim().slice(0,220)
   ||doc.querySelector('meta[name="description"]')?.content||"Texto HTML alojado · ver procedencia en el lector";
  doc.querySelectorAll("script,style,nav,header,footer,aside,.apparatus").forEach(n=>n.remove());
  // Poetry may be stored as <pre> or <section><p class=poem>, without <main>.
  // Do not index critical apparatus as if it were the original ancient text.
  const selectors=["main article pre.verses","main p","main pre","main li","main blockquote",
   "section p.poem","body > pre","body > p","body > blockquote"];
  let blocks=[];
  for(const sel of selectors){blocks=[...doc.querySelectorAll(sel)];if(blocks.length)break}
  const passages=blocks.map((n,i)=>{
   const text=n.textContent.replace(/\s+/g," ").trim();
   const parent=n.closest("article[id],section[id]");
   return {text,locus:parent?.id||"¶"+(i+1),anchor:parent?.id||null};
  }).filter(p=>p.text.length>24);
  return passages.length?{attribution,passages}:null;
 }).catch(()=>null));
 return cache.get(e.path);
}
const languageName={grc:"Griego antiguo",la:"Latín",en:"Inglés",es:"Castellano",fr:"Francés",it:"Italiano",de:"Alemán",pt:"Portugués"};
/* ──────────────── Puerta del índice invertido ────────────────
 * Antes, cada búsqueda descargaba TODAS las ediciones registradas para
 * escanearlas: con 238 ediciones de unos 430 KB, cerca de cien megabytes por
 * consulta. El índice de data/index/classics dice de antemano en qué
 * ediciones está la raíz buscada, y sólo esas se descargan.
 *
 * Criterio conservador: la puerta se aplica únicamente a las ediciones que el
 * índice cubre. Las que no cubre —índices remotos, páginas de OCR histórico,
 * textos en HTML— se siguen recorriendo como antes, para no perder cobertura.
 * Si el índice no está disponible, la puerta no filtra nada y el motor se
 * comporta exactamente como antes.
 */
let indexManifestTask=null;
function indexManifest(){
 const api=window.VitruviaClassicsIndex;
 if(!api)return Promise.resolve(null);
 if(!indexManifestTask)indexManifestTask=api.manifest().catch(()=>null);
 return indexManifestTask;
}
async function indexGate(queries){
 const api=window.VitruviaClassicsIndex;
 if(!api)return null;
 const manifest=await indexManifest();
 if(!manifest||!manifest.index)return null;
 /* Cada obra del índice declara con qué claves la conoce el registro de
    búsqueda: su propia id|lengua y, cuando corresponde, las alternativas
    («vitruvius|es» para el texto latino de la recensio, que las tres
    ediciones bilingües comparten). */
 const keysOf=work=>[work.id+"|"+work.lang,...(work.gate||[])]
  .filter(key=>key.endsWith("|"+work.lang))
  .map(key=>key+"|"+work.file);
 const covered=new Set();
 const queriedLanguages=new Set();
 const present=new Set();
 /* Además de si la raíz está, el índice dice CUÁNTAS veces está en cada
    edición. Ese recuento ordena las descargas: una consulta que muestra ocho
    resultados no tiene por qué bajar noventa y siete ediciones. */
 const counts=new Map();
 let answered=false;
 for(const query of queries){
  const word=String(query||"").trim();
  if(!word||/\s/.test(word))continue;          // las frases se resuelven aparte
  let result=null;
  try{result=await api.lookup(word,{translations:true})}catch{return null}
  if(!result)continue;
  if(result.complete===false)return null; // Never exclude an edition on a failed shard.
  answered=true;
  for(const language of result.languages||[])queriedLanguages.add(language);
  for(const hit of result.hits)for(const key of keysOf(hit.work)){
   present.add(key);
   counts.set(key,(counts.get(key)||0)+hit.count);
  }
 }
 if(!answered)return null;
 for(const work of manifest.index)if(queriedLanguages.has(work.lang))for(const key of keysOf(work))covered.add(key);
 return {covered,present,counts};
}
/* Descarga acotada: las ediciones que el índice no cubre se conservan todas
   —son pocas y pequeñas, y son justamente las que no se pueden prever—, y de
   las que sí cubre se bajan las de mayor recuento hasta cubrir el número de
   resultados pedido con margen. El recuento del índice ordena, el texto de la
   edición decide. */
function boundTargets(gate,targets,limit){
 if(!gate)return targets;
 const key=edition=>edition.workId+"|"+edition.language+"|"+edition.path;
 const uncovered=targets.filter(edition=>!gate.covered.has(key(edition)));
 const indexed=targets.filter(edition=>gate.covered.has(key(edition)))
  .sort((a,b)=>(gate.counts.get(key(b))||0)-(gate.counts.get(key(a))||0));
 const budget=Math.max(6,Math.min(indexed.length,Math.ceil(limit)));
 return uncovered.concat(indexed.slice(0,budget));
}
/* Una edición pasa la puerta si el índice no la cubre o si el índice la señala. */
function throughGate(gate,edition){
 if(!gate)return true;
 const key=edition.workId+"|"+edition.language+"|"+edition.path;
 if(!gate.covered.has(key))return true;
 return gate.present.has(key);
}

async function search(q,{limit=8}={}){
 q=String(q||"").trim();
 if(fold(q).replace(/[^\p{L}]/gu,"").length<3||q.length>180||q.split(/\s+/).length>14)return[];
 const grec=/[Ͱ-Ͽἀ-῿]/.test(q),semitic=/[\u0590-\u05ff]/u.test(q),all=await registry();
 // The hosted corpus presently has no Hebrew or Aramaic passage editions.
 // Do not fetch Latin/English texts and misreport absence in an unindexed language.
 const gate=await indexGate([q]);
 const eligible=all.filter(e=>(semitic?["he","arc"].includes(e.language):grec?e.language==="grc":e.language!=="grc")&&
  (e.format!=="remote-json-passages"||(e.language==="grc"?grec&&window.ClassicsOffsiteGreek?.mightContain(e,[q]):e.language==="la"?!grec&&window.ClassicsOffsiteLatin?.mightContain(e,[q]):false))&&
  throughGate(gate,e));
 const targets=boundTargets(gate,eligible,limit);
 const rows=[];let loaded=0,failed=0,localFailed=0,remoteFailed=0;const failedSources=[];
 // Bounded parallelism avoids a sudden 20-file burst for every first search.
 for(let offset=0;offset<targets.length;offset+=4){
  await Promise.all(targets.slice(offset,offset+4).map(async e=>{
   const d=e.format==="html-text"?await loadHtml(e):e.format==="structured-bilingual"?await loadStructured(e):e.format==="critical-indexed-latin"?await loadCriticalIndexed(e):e.format==="historical-ocr-pages"?await loadHistoricalOcr(e):await loadJson(e);
   if(!d?.passages?.length){failed++;const remote=/^https?:/.test(e.path)||e.format==="remote-json-passages";if(remote)remoteFailed++;else localFailed++;failedSources.push({workId:e.workId,path:e.path,remote});return}loaded++;
   let total=0,units=0,first=null;
   for(const p of d.passages){
    if(!p||typeof p.text!=="string")continue;
    const found=matches(p.text,q);if(!found.length)continue;
    total+=found.length;units++;
    if(!first)first={passage:p,at:found[0]};
   }
   if(!first)return;
   let link=e.reader||(e.format==="html-text"?e.path:"classics-text-reader.html?work="+e.workId+"&lang="+e.language);
   link+=(link.includes("?")?"&":"?")+"q="+encodeURIComponent(q);
   if(e.format==="historical-ocr-pages")link+="&page="+encodeURIComponent(first.passage.page);
   else if(["json-passages","structured-bilingual","remote-json-passages","critical-indexed-latin"].includes(e.format))link+="&locus="+encodeURIComponent(first.passage.locus);
   else if(first.passage.anchor)link+="#"+encodeURIComponent(first.passage.anchor);
   rows.push({type:"section",kind:"classic-text",workId:e.workId,language:e.language,
    title:e.author+" · "+e.title+" · "+(languageName[e.language]||e.language)+" · "+total+" coincidencias",
    author:(languageName[e.language]||e.language)+" · "+(d.attribution||e.sourceDescription||"Texto alojado").slice(0,180),
    excerpt:(e.format==="historical-ocr-pages"?"Página OCR "+first.passage.page+": ":"Locus "+first.passage.locus+": ")+snippet(first.passage.text,first.at),
    meta:e.format==="historical-ocr-pages"?"OCR HISTÓRICO · PÁGINA DE PDF · NO TEXTO CRÍTICO NI LOCUS":e.format==="remote-json-passages"?"ORIGINAL GRIEGO O LATINO DOCUMENTADO · ÍNDICE EXTERNO · BÚSQUEDA LITERAL":"TEXTO INDEXADO LOCALMENTE · BÚSQUEDA LITERAL · NO OCR MANUSCRITO",
    rating:e.format==="historical-ocr-pages"?22+Math.min(10,total):58+Math.min(30,total),link,source:"Bibliotheca Graeca et Latina · "+e.path,
    count:total,units});
  }));
 }
 lastDiagnostics={mode:registered===LEGACY?"fallback":"registry",targeted:targets.length,loaded,failed,localFailed,remoteFailed,failedSources,indexGate:gate?"activa":"no disponible",indexCandidates:gate?gate.present.size:null,editionsEligible:eligible.length,editionsSkipped:gate?all.length-targets.length:0};
 return rows.sort((a,b)=>b.rating-a.rating||a.title.localeCompare(b.title)).slice(0,Math.max(1,Math.min(50,limit)));
}
/* Resumen inmediato desde el índice, sin descargar ninguna edición.
 *
 * Es la respuesta a «que no tarde tanto en abrir»: el índice ya sabe en qué
 * ediciones está la raíz, cuántas veces y en qué pasajes, de modo que la lista
 * puede aparecer entera antes de pedir un solo texto. Lo que NO puede dar el
 * índice es el pasaje citado: para eso hay que leer la edición. Por eso cada
 * fila se marca como `pendingText` y declara en su propio texto que la cita
 * aún no se ha leído del original. Ninguna fila afirma un pasaje que no se
 * haya verificado contra la edición.
 */
async function indexSummary(q,{limit=12,translations=true}={}){
 const api=window.VitruviaClassicsIndex;
 if(!api)return [];
 const word=String(q||"").trim();
 if(!word||/\s/.test(word))return [];
 let result=null;
 try{result=await api.lookup(word,{translations})}catch{return []}
 if(!result||!result.hits.length)return [];
 const rows=[];
 for(const hit of result.hits.slice(0,Math.max(1,limit))){
  const work=hit.work;
  const reader=work.reader||("classics-text-reader.html?work="+encodeURIComponent(work.id)+"&lang="+encodeURIComponent(work.lang));
  const link=reader.includes("{locus}")?reader.replace("{locus}",""):reader+(reader.includes("?")?"&":"?")+"q="+encodeURIComponent(word);
  rows.push({
   type:"section",kind:"classic-index",workId:({"vitruvius-recensio-la":"vitruvius","vitruvius-recensio-es":"vitruvius","vitruvius-recensio-fr":"vitruvius","vitruvius-theory-en":"vitruvius"})[work.id]||work.id,indexWorkId:work.id,language:work.lang,
   title:work.title+" · "+(languageName[work.lang]||work.lang)+" · "+hit.count+" coincidencias",
   workAuthor:work.author||"",
   author:(languageName[work.lang]||work.lang)+" · "+(work.attribution||"").slice(0,180),
   excerpt:hit.count+" apariciones de la raíz consultada"+(hit.per10k!==null?" · "+hit.per10k+" por cada 10.000 palabras":"")+
    ". El pasaje citado se lee de la edición al abrirla; el índice registra la presencia, no el texto.",
   meta:"ÍNDICE LÉXICO · RECUENTO VERIFICABLE EN LA EDICIÓN · SIN TEXTO DESCARGADO",
   rating:30+Math.min(28,hit.count),
   link,source:"Índice léxico · "+work.file,
   count:hit.count,per10k:hit.per10k,units:hit.passages.length,
   passages:hit.passages,truncated:hit.truncated,pendingText:true
  });
 }
 return rows;
}

/* Semantic retrieval uses ONLY editorial mappings already recorded in Conceptus.
   It is not a vector embedding, proof of etymology or verified inflectional analysis. */
let conceptTask=null;
async function semanticConcept(q){
 if(!conceptTask)conceptTask=fetch("data/lexicon/conceptus.json")
  .then(r=>{if(!r.ok)throw Error("HTTP "+r.status);return r.json()})
  .then(j=>Array.isArray(j.concepts)?j.concepts:[]).catch(()=>[]);
 const concepts=await conceptTask,key=fold(q).trim();
 if(!key||key.length<3)return null;
 return concepts.find(c=>[c.id,...Object.values(c.modern||{}).flat(),
   ...(c.la||[]),...(c.grc||[]),
   ...(c.he||[]).flatMap(x=>typeof x==="string"?[x]:[x.w,x.tr]),
   ...(c.arc||[]).flatMap(x=>typeof x==="string"?[x]:[x.w,x.tr])].some(v=>typeof v==="string"&&fold(v)===key))||null;
}
let semanticPostingTask=null;
async function semanticPostings(){
 if(!semanticPostingTask)semanticPostingTask=fetch("data/classics-corpus/semantic-conceptus-postings.json")
  .then(r=>{if(!r.ok)throw Error("Not generated yet");return r.json()})
  .then(j=>j?.schema==="vitruvia-classics-semantic-postings-v1"&&Array.isArray(j.versions)?j:null)
  .catch(()=>null);
 return semanticPostingTask;
}
async function semanticSearch(q,{limit=6}={}){
 q=String(q||"").trim();
 if(q.length<3||q.length>80||q.split(/\s+/).length>4)return[];
 const concept=await semanticConcept(q);if(!concept)return[];
 const entries=await registry(),rows=[];
 const staticIndex=await semanticPostings();
 // Optional static inverted index: skip JSON editions with no attested hit,
 // but search original HTML sources live. If the index is absent or stale,
 // keep the existing live search fully operational.
 // The Conceptus postings cover hosted files only; the remote Greek branch is
 // validated separately and must not invalidate the hosted inverted index.
 const hosted=entries.filter(e=>e.format!=="remote-json-passages");
 // Unanchored HTML translations have documented exclusions in the postings.
 // Validate all eligible hosted records instead of disabling the index for
 // the entire corpus because these two sources lack stable editorial loci.
 const eligible=new Set(["json-passages","structured-bilingual","html-text"]);
 const indexKey=e=>[e.workId,e.language,e.source||e.path,e.edition||""].join("|");
 const posted=new Set((staticIndex?.versions||[]).map(indexKey));
 const unanchored=new Set((staticIndex?.notIndexedFormats||[])
   .filter(x=>x.format==="html-text"&&/no stable passage anchor/i.test(x.reason||""))
   .map(x=>x.path));
 const externalExcluded=new Set((staticIndex?.notIndexedFormats||[]).filter(x=>/^https?:/.test(x.path||"")).map(x=>x.path));
 const indexValid=Boolean(staticIndex&&hosted.length&&
   staticIndex.registryEditionCount===hosted.length&&
   staticIndex.indexedEditions===staticIndex.versions.length&&
   staticIndex.indexedEditions+unanchored.size+externalExcluded.size===staticIndex.eligibleEditions&&
   !staticIndex.errors?.length&&
   hosted.filter(e=>eligible.has(e.format)).every(e=>
     posted.has(indexKey(e))||externalExcluded.has(e.path)||(e.format==="html-text"&&unanchored.has(e.path))));
 const indexed=new Map(indexValid?staticIndex.versions.map(v=>[
  [v.workId,v.language,v.source,v.edition||""].join("|"),v
 ]):[]);
 let skippedNoHit=0;
 const byLanguage={};
 // Conceptus concordances are documentary matches in the indexed source languages.
 // Translations remain searchable with literal search(), but are not presented
 // as verified Greek/Latin semantic attestations or aligned loci.
 for(const language of ["la","grc"]){
  const candidates=(language==="la"||language==="grc")?(concept[language]||[]):(concept.modern?.[language]||[]);
  byLanguage[language]=candidates.filter(v=>typeof v==="string"&&v.trim().length>1);
 }
 const semanticGate=await indexGate([...new Set(Object.values(byLanguage).flat())]);
 const semanticTargets=boundTargets(semanticGate,entries.filter(e=>throughGate(semanticGate,e)),Math.max(12,limit*3));
 let loaded=0,failed=0,examined=0,localFailed=0,remoteFailed=0;const failedSources=[];
 // A semantic result must always be supported by an actual textual match,
 // not merely the presence of a concept in the editorial dictionary.

 // Strictly bounded vocabulary, exact surface matching; never fabricate a locus.
 for(let offset=0;offset<semanticTargets.length;offset+=4){
  await Promise.all(semanticTargets.slice(offset,offset+4).map(async e=>{
   const terms=[...new Set((byLanguage[e.language]||[]).map(t=>t.trim()).filter(t=>fold(t).length>=3))].slice(0,8);
   if(!terms.length||e.format==="historical-ocr-pages"||
    e.format==="remote-json-passages"&&!(e.language==="grc"?window.ClassicsOffsiteGreek?.mightContain(e,terms):e.language==="la"?window.ClassicsOffsiteLatin?.mightContain(e,terms):false))return;
   if(indexValid&&["json-passages","structured-bilingual"].includes(e.format)){
    const version=indexed.get([e.workId,e.language,e.path,e.edition||""].join("|"));
    if(version&&!version.concepts.some(c=>c.concept===concept.id)){skippedNoHit++;return}
   }
   examined++;
   const d=e.format==="html-text"?await loadHtml(e):e.format==="structured-bilingual"?await loadStructured(e):e.format==="critical-indexed-latin"?await loadCriticalIndexed(e):e.format==="historical-ocr-pages"?await loadHistoricalOcr(e):await loadJson(e);
   if(!d?.passages?.length){failed++;const remote=/^https?:/.test(e.path)||e.format==="remote-json-passages";if(remote)remoteFailed++;else localFailed++;failedSources.push({workId:e.workId,path:e.path,remote});return}
   loaded++;
   let first=null,total=0,units=0;
   for(const passage of d.passages){
    let passageHits=0;
    if(typeof passage.text!=="string")continue;
    for(const term of terms){
     const hits=matches(passage.text,term);
     total+=hits.length;passageHits+=hits.length;
     if(!first&&hits.length)first={passage,term,at:hits[0]};
    }
    if(passageHits)units++;
   }
   if(!first)return;
   const linkBase=e.reader||(e.format==="html-text"?e.path:
      "classics-text-reader.html?work="+e.workId+"&lang="+e.language);
   let link=linkBase+(linkBase.includes("?")?"&":"?")+"q="+encodeURIComponent(first.term);
   if(e.format==="historical-ocr-pages")link+="&page="+encodeURIComponent(first.passage.page);
   else if(["json-passages","structured-bilingual","remote-json-passages","critical-indexed-latin"].includes(e.format))link+="&locus="+encodeURIComponent(first.passage.locus);
   else if(first.passage.anchor)link+="#"+encodeURIComponent(first.passage.anchor);
   else {
    // HTML text without an editorial anchor: point to a real matching
    // passage using a browser text-fragment, never a fabricated locus.
    // This preserves the source HTML unchanged.
    const raw=String(first.passage.text).replace(/\s+/g," ").trim();
    const start=Math.max(0,first.at[0]-24),end=Math.min(raw.length,first.at[1]+36);
    const quote=raw.slice(start,end).trim();
    if(quote)link+="#:~:text="+encodeURIComponent(quote);
   }
   rows.push({type:"section",kind:"classic-text",workId:e.workId,language:e.language,
    title:e.author+" · "+e.title+" · "+(languageName[e.language]||e.language),
    author:"Conceptus: "+concept.id+" · equivalente "+first.term,
    excerpt:"Locus "+first.passage.locus+": "+snippet(first.passage.text,first.at),
    meta:"CORRESPONDENCIA SEMÁNTICA EDITORIAL · CONCEPTUS DOCUMENTADO · COINCIDENCIAS EN "+units+" PASAJE(S) · NO LEMATIZACIÓN",
    rating:48+Math.min(total,20),link,source:"Conceptus · "+e.path,count:total,units,conceptId:concept.id,matchedTerm:first.term});
  }));
 }
 lastDiagnostics={mode:"semantic-conceptus",concept:concept.id,targeted:examined,loaded,failed,localFailed,remoteFailed,failedSources,matchedEditions:rows.length,staticIndexUsed:Boolean(indexValid),skippedNoHit,indexGate:semanticGate?"activa":"no disponible",editionsSkipped:entries.length-semanticTargets.length};
 const sorted=rows.sort((a,b)=>b.rating-a.rating||a.title.localeCompare(b.title));
 // Preserve at least one attested result from each ancient source language,
 // when available, before ranking the rest by match strength.
 const head=[],remaining=[...sorted];
 for(const language of ["la","grc"]){
  const i=remaining.findIndex(x=>x.language===language);
  if(i>=0)head.push(...remaining.splice(i,1));
 }
 return [...head,...remaining].slice(0,Math.max(1,Math.min(100,limit)));
}
// Bounded result cache: repeated queries should not rescan all hosted editions.
// A partial scan is never cached, so missing sources can be retried.
const queryCache=new Map(),inflightQueries=new Map(),MAX_QUERY_CACHE=16;
function cached(kind,fn){
 return async (q,options={})=>{
  const limit=Math.max(1,Math.min(100,Number(options.limit)||8));
  const key=kind+"|"+fold(String(q||"").trim())+"|"+limit;
  const hit=queryCache.get(key);
  if(hit){lastDiagnostics={...hit.diagnostics,reused:true};return hit.rows.map(x=>({...x}))}
  // Deduplicate concurrent identical requests from Vitruvia and the bridge UI.
  if(inflightQueries.has(key))return inflightQueries.get(key).then(x=>x.map(r=>({...r})));
  const running=fn(q,{...options,limit}).then(rows=>{
   if(lastDiagnostics.failed===0&&lastDiagnostics.mode!=="not-searched"){
    queryCache.set(key,{rows:rows.map(x=>({...x})),diagnostics:{...lastDiagnostics}});
    if(queryCache.size>MAX_QUERY_CACHE)queryCache.delete(queryCache.keys().next().value);
   }
   return rows;
  }).finally(()=>inflightQueries.delete(key));
  inflightQueries.set(key,running);
  return running.then(rows=>rows.map(x=>({...x})));
 };
}
/* Passage-level search for the Index locorum: links to attested units,
   never treats a semantic equivalent as a literal translation or a verified alignment. */
function balancedPreview(rows,groups,limit){
 const pools=groups.map(g=>rows.filter(r=>(r.matchedTerms||[r.term]).some(t=>g.some(v=>fold(v)===fold(t)))));
 const offsets=pools.map(()=>0),seen=new Set(),out=[];
 let advanced=true;while(out.length<limit&&advanced){advanced=false;for(let i=0;i<pools.length&&out.length<limit;i++){while(offsets[i]<pools[i].length){const r=pools[i][offsets[i]++];if(seen.has(r))continue;seen.add(r);out.push(r);advanced=true;break;}}}
 for(const r of rows){if(out.length>=limit)break;if(!seen.has(r)){seen.add(r);out.push(r)}}
 return out;
}
async function searchPassages(terms,{limit=600,workId="",language="",languages=null,maxPerEdition=200,allMatches=false,onProgress=null,maxEditions=0,previewEditions=0,includeOCR=true,balanceGroups=null,signal=null,progressLimit=0}={}){
 const checkCancelled=()=>{if(signal?.aborted)throw new DOMException("Search cancelled","AbortError")};
 checkCancelled();
 const queries=[...new Set((Array.isArray(terms)?terms:[terms]).map(q=>String(q||"").trim()).filter(q=>/\p{L}/u.test(q)&&fold(q).length>=1))].slice(0,12);
 if(!queries.length)return [];
 const groups=!allMatches&&Array.isArray(balanceGroups)?balanceGroups.slice(0,3).map(g=>Array.isArray(g)?g.filter(t=>queries.some(q=>fold(q)===fold(t))):[]).filter(g=>g.length):[];
 if(workId==="vitruvius-recensio-la"){workId="vitruvius";language="la"}
 const all=await registry(),hasGreek=queries.some(q=>/[Ͱ-Ͽἀ-῿]/u.test(q));
 checkCancelled();
 /* Misma puerta: si se pidió una obra concreta no hay nada que filtrar. */
 const gate=workId?null:await indexGate(queries);
 checkCancelled();
 const eligible=all.filter(e=>throughGate(gate,e)&&(!workId||e.workId===workId)&&(!language||e.language===language)&&(!languages||languages.includes(e.language))&&(includeOCR||e.format!=="historical-ocr-pages")&&
  (workId||e.format!=="remote-json-passages"||(e.language==="grc"?(hasGreek||e.workId===workId)&&window.ClassicsOffsiteGreek?.mightContain(e,queries):e.language==="la"?(queries.some(q=>!/[Ͱ-Ͽἀ-῿]/u.test(q))||e.workId===workId)&&window.ClassicsOffsiteLatin?.mightContain(e,queries):false)));
 /* Esta vía la usan las concordancias que se piden completas: la puerta del
    índice descarta ediciones donde la raíz no está —eso no pierde nada— pero
    NO se acota el número de ediciones salvo que quien llama lo pida con
    maxEditions. Una concordancia anunciada como completa debe serlo. */
 let targets=maxEditions?boundTargets(gate,eligible,maxEditions/2):eligible;
 if(previewEditions>0){
  const key=e=>e.workId+"|"+e.language+"|"+e.path;
  const ranked=targets.slice().sort((a,b)=>(gate?.counts.get(key(b))||0)-(gate?.counts.get(key(a))||0));
  targets=ranked.slice(0,Math.max(1,Math.floor(previewEditions)));
 }
 // Search the probable original language first, but do not omit translations
 // or other editions. This makes Latin aedes/domus and Greek λόγος visible early.
 const preferred=hasGreek?"grc":/^[\\p{Script=Latin}\\p{M}\\s-]+$/u.test(queries[0])?"la":null;
 if(preferred)targets.sort((a,b)=>(a.language===preferred?-1:0)-(b.language===preferred?-1:0));
 const rows=[];let loaded=0,failed=0,failures=[];
 for(let offset=0;offset<targets.length;offset+=4){
  checkCancelled();
  await Promise.all(targets.slice(offset,offset+4).map(async e=>{
   let d;
   try {d=e.format==="html-text"?await loadHtml(e):e.format==="structured-bilingual"?await loadStructured(e):e.format==="critical-indexed-latin"?await loadCriticalIndexed(e):e.format==="historical-ocr-pages"?await loadHistoricalOcr(e):await loadJson(e)}
   catch(err){failed++;failures.push({workId:e.workId,language:e.language,path:e.path});return}
   if(signal?.aborted)return;
   if(!d?.passages?.length&&workId){cache.delete(e.path);try{if(e.format==="structured-bilingual")d=await loadStructured(e);else if(e.format==="critical-indexed-latin")d=await loadCriticalIndexed(e);else if(e.format==="json-passages"){const raw=await fetch(e.path,{cache:"no-cache"}).then(r=>{if(!r.ok)throw Error("HTTP "+r.status);return r.json()});if(raw?.workId===(e.sourceWorkId||e.workId)&&raw.language===e.language&&Array.isArray(raw.passages))d=raw}}catch{}}
   if(!d?.passages?.length){failed++;failures.push({workId:e.workId,language:e.language,path:e.path});return}
   loaded++;
   let editionUnits=0,editionMatches=0;const groupCounts=groups.map(()=>0);
   for(const p of d.passages){
    if(typeof p?.text!=="string")continue;
    let hit=null,term=null,hitsInPassage=0;const matchedTerms=[];
    for(const q of queries){
     const m=matches(p.text,q);hitsInPassage+=m.length;if(m.length)matchedTerms.push(q);
     if(m.length&&(!hit||m[0][0]<hit[0])){hit=m[0];term=q}
    }
    if(!hit)continue;
    if(groups.length){const eligibleGroups=groups.map((g,i)=>g.some(v=>matchedTerms.some(t=>fold(v)===fold(t)))?i:-1).filter(i=>i>=0);if(eligibleGroups.length&&eligibleGroups.every(i=>groupCounts[i]>=maxPerEdition))continue;for(const i of eligibleGroups)groupCounts[i]++;}
    const base=e.reader||(e.format==="html-text"?e.path:"classics-text-reader.html?work="+e.workId+"&lang="+e.language);
    let href=base+(base.includes("?")?"&":"?")+"q="+encodeURIComponent(term);
    if(e.format==="historical-ocr-pages")href+="&page="+encodeURIComponent(p.page);
    else if(["json-passages","structured-bilingual","remote-json-passages","critical-indexed-latin"].includes(e.format))href+="&locus="+encodeURIComponent(p.locus);
    else if(p.anchor)href+="#"+encodeURIComponent(p.anchor);
    else {const quote=p.text.slice(Math.max(0,hit[0]-24),Math.min(p.text.length,hit[1]+36)).trim();
     if(quote)href+="#:~:text="+encodeURIComponent(quote)}
    rows.push({workId:e.workId,author:e.author,title:e.title,language:e.language,edition:e.edition||"",
      source:e.path,locus:String(p.locus||""),term,matchedTerms,hitsInPassage,excerpt:snippet(p.text,hit),originalText:p.text,link:href,
      ocr:e.format==="historical-ocr-pages",attribution:d.attribution||e.sourceDescription||""});
    editionMatches+=hitsInPassage;
    ++editionUnits;if(!allMatches&&(groups.length?groupCounts.every(n=>n>=maxPerEdition):editionUnits>=maxPerEdition))break;
   }
  }));
  checkCancelled();
  if(typeof onProgress==="function"){
   try{onProgress({checked:Math.min(offset+4,targets.length),total:targets.length,loaded,failed,matched:rows.length,rows:progressLimit>0?rows.slice(0,progressLimit):rows.slice()})}catch{}
  }
 }
 lastDiagnostics={mode:"passages",registrySource:registered===LEGACY?"fallback":"verified-registry",
  targeted:targets.length,loaded,failed,failures,matchedPassages:rows.length};
 rows.sort((a,b)=>a.ocr-b.ocr||a.author.localeCompare(b.author)||a.title.localeCompare(b.title)||a.locus.localeCompare(b.locus,undefined,{numeric:true}));
 const cap=Math.max(1,Math.min(600,limit));return allMatches?rows:groups.length?balancedPreview(rows,groups,cap):rows.slice(0,cap);
}
// Return representative, documented passages from works explicitly sought by author.
async function sampleWorkPassages(workIds,{limit=24,maxPerEdition=2}={}){
 const ids=new Set((workIds||[]).filter(Boolean));
 const entries=(await registry()).filter(e=>ids.has(e.workId)&&
  e.format!=="historical-ocr-pages");
 const rows=[];
 for(let offset=0;offset<entries.length&&rows.length<limit;offset+=4){
  await Promise.all(entries.slice(offset,offset+4).map(async e=>{
   try{
    const d=e.format==="html-text"?await loadHtml(e):
     e.format==="structured-bilingual"?await loadStructured(e):await loadJson(e);
    if(!d?.passages?.length)return;
    const selection=d.passages.filter(p=>typeof p.text==="string"&&p.text.trim().length>=40).slice(0,maxPerEdition);
    for(const p of selection){
     let link=e.reader||(e.format==="html-text"?e.path:
      "classics-text-reader.html?work="+encodeURIComponent(e.workId)+"&lang="+e.language);
     if(e.format==="html-text"&&p.anchor)link+="#"+encodeURIComponent(p.anchor);
     else if(e.format!=="html-text")link+=(link.includes("?")?"&":"?")+"locus="+encodeURIComponent(p.locus||"");
     rows.push({workId:e.workId,author:e.author,title:e.title,language:e.language,
      edition:e.edition||"",locus:String(p.locus||""),excerpt:p.text.slice(0,270)+(p.text.length>270?"…":""),
      link,attribution:d.attribution||e.sourceDescription||"Texto indexado",sample:true});
    }
   }catch(e){console.warn("No se pudo leer una edición para muestras de autor",e)}
  }));
 }
 return rows.slice(0,limit);
}
const literalSearch=cached("literal",search),conceptSearch=cached("semantic",semanticSearch);
/* The main Vitruvia search must not hide attested Greek/Latin Conceptus
   correspondences merely because a literal hit exists. Keep both provenance
   labels and deduplicate only the same physical indexed passage. */
async function combinedSearch(q,{limit=6,semantic=false}={}){
 // Literal by default. Conceptual correspondences only on explicit opt-in.
 const n=Math.max(1,Math.min(20,Number(limit)||6));
 if(!semantic)return literalSearch(q,{limit:n});
 const [literal,conceptual]=await Promise.allSettled([
  literalSearch(q,{limit:n}),conceptSearch(q,{limit:n})
 ]);
 const out=[],seen=new Set();
 for(const result of [literal,conceptual]){
  if(result.status!=="fulfilled")continue;
  for(const row of result.value){
   const target=new URL(row.link,"https://vitruvius.invalid/");target.searchParams.delete("q");
   const sourcePath=String(row.source||"").split(" · ").at(-1);
   const key=[row.workId,row.language,sourcePath,target.pathname,target.search,target.hash].join("|");
   if(seen.has(key))continue;
   seen.add(key);out.push(row);
  }
 }
 return out.slice(0,2*n);
}


/* Explicit full concordance: no preview caps or stem gate. Original editions
   are scanned in bounded batches; English is attached only at a unique locus. */
async function auditConcordance(forms,{onStart,onEdition,signal,english=true,translationLanguage=english?"en":""}={}){
 const all=await registry();
 const originals=all.filter(e=>["la","grc"].includes(e.language)&&e.format!=="historical-ocr-pages");
 const targets=originals.filter(e=>String(forms[e.language]||"").trim().length>=2);
 const key=e=>[e.workId,e.language,e.path].join("|");
 const unique=[...new Map(targets.map(e=>[key(e),e])).values()];
 const pause=()=>new Promise(resolve=>setTimeout(resolve,0));
 const loadEdition=e=>e.format==="html-text"?loadHtml(e):e.format==="structured-bilingual"?loadStructured(e):e.format==="critical-indexed-latin"?loadCriticalIndexed(e):loadJson(e);
 const timeLimit=async(task)=>{let timer;try{return await Promise.race([task,new Promise(resolve=>{timer=setTimeout(()=>resolve(null),45000)})])}finally{clearTimeout(timer)}};
 const trLang=["en","es","fr","de","it","pt"].includes(translationLanguage)?translationLanguage:"";
 const englishByWork=new Map();
 if(trLang)for(const e of all)if(e.language===trLang&&["json-passages","remote-json-passages","structured-bilingual"].includes(e.format)){
  if(!englishByWork.has(e.workId))englishByWork.set(e.workId,[]);
  englishByWork.get(e.workId).push(e);
 }
 onStart?.({editions:unique,allEditions:all,registrySource:registered===LEGACY?"fallback":"verified-registry"});
 let checked=0,failed=0;
 async function examine(e){
  const owned=!cache.has(e.path);
  let rows=[],status="verificada",translationStatus=trLang?"sin traducción documentada por locus":"no solicitada";
  try{
   const d=await timeLimit(loadEdition(e));
   if(!d?.passages?.length)throw Error("Texto no disponible");
   const form=String(forms[e.language]).trim();
   let lastYield=Date.now();
   for(const p of d.passages){
    if(signal?.aborted)return;
    if(typeof p.text!=="string")continue;
    const hits=matches(p.text,form);
    if(hits.length)rows.push({locus:String(p.locus||""),count:hits.length,text:p.text,translation:"",translationSource:"",source:d.attribution||e.sourceDescription||""});
    if(Date.now()-lastYield>12){await pause();lastYield=Date.now()}
   }
   if(rows.length&&trLang){
    const originalLoci=new Map();for(const p of d.passages){const locus=String(p.locus||"").trim();if(locus)originalLoci.set(locus,(originalLoci.get(locus)||0)+1)}
    for(const tr of englishByWork.get(e.workId)||[]){
     if(signal?.aborted)break;
     const ownedTr=!cache.has(tr.path);
     try{
      const doc=await timeLimit(loadEdition(tr));
      const map=new Map(),duplicate=new Set();
      for(const p of doc?.passages||[]){
       const locus=String(p.locus||"").trim();
       if(!locus||typeof p.text!=="string"||!p.text.trim())continue;
       if(map.has(locus)){map.delete(locus);duplicate.add(locus)}else if(!duplicate.has(locus))map.set(locus,p.text);
      }
      const label=[tr.sourceDescription,tr.path].filter(Boolean).join(" · ");
      for(const row of rows)if(!row.translation&&originalLoci.get(row.locus.trim())===1&&map.has(row.locus.trim())){row.translation=map.get(row.locus.trim());row.translationSource=label;row.translationLanguage=trLang}
      if(rows.every(row=>row.translation))break;
     }catch{}finally{if(ownedTr)cache.delete(tr.path)}
     await pause();
    }
    if(rows.some(row=>row.translation))translationStatus="correspondencia editorial por locus; requiere cotejo";
   }
  }catch(error){status="no disponible";failed++}
  finally{if(owned)cache.delete(e.path)}
  if(signal?.aborted)return;
  checked++;
  onEdition?.({edition:e,status,translationStatus,rows,count:status==="verificada"?rows.reduce((n,p)=>n+p.count,0):null,checked,total:unique.length,failed});
 }
 for(let offset=0;offset<unique.length&&!signal?.aborted;offset+=2){
  await Promise.all(unique.slice(offset,offset+2).map(examine));
  await pause();
 }
 return {checked,total:unique.length,failed,cancelled:!!signal?.aborted,registrySource:registered===LEGACY?"fallback":"verified-registry"};
}

/* Quantitative documentary research over selected registry entries.
   Counts are per edition, never added across duplicate or composite works. */
async function countRegisteredForm(word,{target,language="",signal,timeoutMs=4300}={}){
 const all=await registry();
 const norm=s=>String(s||"").normalize("NFD").replace(/\p{M}/gu,"").toLowerCase().replace(/ς/g,"σ").trim();
 const requested=norm(target);
 const aliases={plato:"platon",aristotle:"aristoteles",homer:"homero",cicero:"ciceron",virgil:"virgilio"};
 const subject=s=>aliases[norm(s)]||norm(s);
 const eligible=all.filter(e=>requested&&["la","grc"].includes(e.language)&&(!language||e.language===language)&&
  (subject(e.author)===subject(target)||norm(e.title)===requested||norm(e.workId)===requested)&&
  ["json-passages","structured-bilingual","critical-indexed-latin","remote-json-passages"].includes(e.format));
 const targets=[...new Map(eligible.map(e=>[[e.workId,e.language,e.path].join("|"),e])).values()].sort((a,b)=>Number(/^https:/.test(a.path))-Number(/^https:/.test(b.path))||a.workId.localeCompare(b.workId));
 const results=[];let cursor=0,closed=false,timer;
 const deadline=Date.now()+timeoutMs;
 const scan=async e=>{
  const form=e.language==="grc"&&norm(word)==="logos"?"λόγος":word;
  const normalize=s=>e.language==="grc"?norm(s):String(s||"").normalize("NFC").toLowerCase();
  const key=normalize(form);
  if(!/^[\p{L}\p{M}]+$/u.test(key)||(e.language==="grc"&&!/[\u0370-\u03ff\u1f00-\u1fff]/u.test(key)))return {entry:e,status:"unsupported-form",count:null};
  const load=e.format==="structured-bilingual"?loadStructured:e.format==="critical-indexed-latin"?loadCriticalIndexed:loadJson;
  const d=await load(e);
  if(!d?.passages?.length||d.passages.some(p=>typeof p.text!=="string"||!p.locus)||(Number.isInteger(e.passages)&&e.passages!==d.passages.length))throw Error("Incomplete edition");
  let count=0;const hits=[];
  for(const p of d.passages){
   if(closed||signal?.aborted||Date.now()>=deadline)throw Error("Cancelled");
   const n=(normalize(p.text).match(/[\p{L}\p{M}]+/gu)||[]).filter(t=>t===key).length;
   if(n){count+=n;hits.push({locus:p.locus,count:n})}
  }
  return {entry:e,status:"verified-file",form,count,hits,passages:d.passages.length};
 };
 const worker=async()=>{while(!closed&&!signal?.aborted&&Date.now()<deadline&&cursor<targets.length){
  const e=targets[cursor++];let result;
  try{result=await scan(e)}catch{result={entry:e,status:"unavailable",count:null}}
  if(!closed&&!signal?.aborted)results.push(result);
 }};
 try{await Promise.race([Promise.all(Array.from({length:Math.min(4,targets.length)},worker)),new Promise(resolve=>{timer=setTimeout(resolve,timeoutMs)})])}
 finally{closed=true;clearTimeout(timer)}
 return {results,registeredEditions:targets.length,registrySource:registered===LEGACY?"fallback":"registry",complete:registered!==LEGACY&&targets.length>0&&results.length===targets.length&&results.every(r=>r.status==="verified-file")&&!signal?.aborted};
}
window.ClassicsCorpusSearch={balancedPreview,countRegisteredForm,
 search:literalSearch,semanticSearch:conceptSearch,combinedSearch,searchPassages,sampleWorkPassages,indexSummary,auditConcordance,
 works:LEGACY.map(e=>({id:e.workId,lang:e.language,author:e.author,title:e.title})),
 registry,diagnostics:()=>({...lastDiagnostics})
};
})();
