/* Vitruvia · vectores semánticos precalculados (capa opcional y aditiva).
 *
 * El motor Python scripts/build-vitruvia-semantic-vectors.py calcula una sola vez
 * los vectores E5 (Xenova/multilingual-e5-small, ONNX q8: el mismo archivo que
 * usa transformers.js en el navegador) de los fragmentos que el modo
 * «IA semántica» coteja, y los publica en Cloudflare R2 (AGENTS.md §1).
 *
 * Este módulo sólo LEE ese índice. Con él, assets/vitruvia-ai.js:
 *   1. calcula en el navegador únicamente el vector de la consulta;
 *   2. recupera, además de lo que encuentra BM25, pasajes afines por sentido
 *      que no comparten palabras con la consulta, también entre lenguas.
 *
 * Garantías:
 *   - Si el índice no está publicado, no carga o no supera las comprobaciones
 *     (modelo, dimensiones, tamaño, SHA-256), el buscador sigue exactamente como
 *     antes: cálculo en vivo de los candidatos BM25.
 *   - Cada vector lleva la huella FNV-1a del texto exacto que lo produjo. Si la
 *     edición cambió y la huella no coincide, el vector se ignora y ese fragmento
 *     se calcula en vivo. Nunca se mezcla un vector con un texto que no es el suyo.
 *   - La similitud semántica propone candidatos; no es prueba textual. Manda la edición.
 *   - No se envía la consulta a ningún servidor: todo ocurre en el navegador.
 */
(()=>{"use strict";
const PUBLIC_BASE="https://libros.vitruvius-digital-library.org/semantic/e5-small-q8/v1/";
// Sólo para mediciones locales (pruebas de velocidad en CI): otra carpeta con el
// mismo índice puede declararse antes de cargar el módulo. En el sitio, R2.
const override=typeof window!=="undefined"?window.VitruviaDenseBase:"";
const BASE=typeof override==="string"&&/^https?:\/\/[^\s]+\/$/.test(override)?override:PUBLIC_BASE;
const MODEL="Xenova/multilingual-e5-small",DIM=384,TIMEOUT=8000;
let manifestPromise=null,manifestValue=null;
const shards=new Map(),shardPromises=new Map();

function fnv1a(s){
 let h=0x811c9dc5;
 for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,0x01000193)>>>0}
 return (h>>>0).toString(16).padStart(8,"0");
}
// Texto de entrada idéntico al que vitruvia-ai.js entrega al modelo.
const inputFor=doc=>"passage: "+doc.workTitle+". "+String(doc.excerptText||"").slice(0,1100);

async function fetchWithTimeout(url,kind){
 const ctrl=typeof AbortController==="function"?new AbortController():null;
 const timer=ctrl?setTimeout(()=>ctrl.abort(),TIMEOUT):null;
 try{
  const r=await fetch(url,{signal:ctrl?.signal,credentials:"omit"});
  if(!r.ok)throw Error(url+" HTTP "+r.status);
  return kind==="json"?r.json():r.arrayBuffer();
 }finally{if(timer)clearTimeout(timer)}
}
async function sha256Hex(buffer){
 if(!globalThis.crypto?.subtle)return "";
 const d=await crypto.subtle.digest("SHA-256",buffer);
 return [...new Uint8Array(d)].map(b=>b.toString(16).padStart(2,"0")).join("");
}
function validManifest(m){
 return m&&m.schema===1&&m.model===MODEL&&m.dimensions===DIM&&m.dtype==="int8-rowscale"&&Array.isArray(m.editions)&&m.editions.length>0;
}
// Devuelve el manifiesto o null. Nunca lanza: la capa es opcional.
function ready(){
 if(!manifestPromise)manifestPromise=fetchWithTimeout(BASE+"manifest.json","json")
  .then(m=>{manifestValue=validManifest(m)?m:null;return manifestValue})
  .catch(()=>{manifestValue=null;return null});
 return manifestPromise;
}
function editionsFor(paths){
 if(!manifestValue)return [];
 const wanted=paths?new Set(paths):null;
 return manifestValue.editions.filter(e=>e.vectors&&e.rowsFile&&(!wanted||wanted.has(e.path)));
}
async function loadShard(edition){
 if(shards.has(edition.path))return shards.get(edition.path);
 if(!shardPromises.has(edition.path))shardPromises.set(edition.path,(async()=>{
  const [buffer,rowsDoc]=await Promise.all([fetchWithTimeout(BASE+edition.vectors,"bin"),fetchWithTimeout(BASE+edition.rowsFile,"json")]);
  const rows=rowsDoc?.rows;
  if(!Array.isArray(rows)||rows.length!==edition.rows||rowsDoc.path!==edition.path)throw Error("Filas incompatibles: "+edition.path);
  if(buffer.byteLength!==rows.length*(DIM+4))throw Error("Tamaño incompatible: "+edition.path);
  if(edition.vectorsSha256){const sha=await sha256Hex(buffer);if(sha&&sha!==edition.vectorsSha256)throw Error("SHA-256 no coincide: "+edition.path)}
  const matrix=new Int8Array(buffer,0,rows.length*DIM),scales=new Float32Array(buffer,rows.length*DIM,rows.length);
  // Algunas ediciones repiten un locus: un identificador puede tener varias
  // filas, y la huella del texto decide cuál corresponde al documento.
  const byId=new Map();
  rows.forEach((r,i)=>{const id=edition.path+":"+r[0]+":"+r[1];const list=byId.get(id);if(list)list.push(i);else byId.set(id,[i])});
  const shard={edition,rows,matrix,scales,byId};
  shards.set(edition.path,shard);return shard;
 })().catch(e=>{shardPromises.delete(edition.path);throw e}));
 return shardPromises.get(edition.path);
}
// Carga los fragmentos del índice para esas rutas (todas si paths es null).
// Devuelve cuántas ediciones quedaron disponibles.
async function prepare(paths){
 const m=await ready();if(!m)return 0;
 const settled=await Promise.allSettled(editionsFor(paths).map(loadShard));
 return settled.filter(x=>x.status==="fulfilled").length;
}
function dotRow(shard,i,q){
 const off=i*DIM,M=shard.matrix;let s=0;
 for(let j=0;j<DIM;j++)s+=M[off+j]*q[j];
 return s*shard.scales[i];
}
// Similitud coseno con el vector precalculado del documento, o null si no hay
// vector o si la huella del texto no coincide (edición modificada).
function similarity(queryVec,doc){
 const path=doc?.sourcePath;if(!path)return null;
 const shard=shards.get(path);if(!shard)return null;
 const list=shard.byId.get(doc.id);if(!list)return null;
 const h=fnv1a(inputFor(doc)),i=list.find(k=>shard.rows[k][2]===h);
 if(i===undefined)return null;
 return dotRow(shard,i,queryVec);
}
// Fragmentos más afines a la consulta entre las ediciones cargadas.
function search(queryVec,{paths=null,k=24,minScore=0}={}){
 const wanted=paths?new Set(paths):null,best=[];
 for(const shard of shards.values()){
  if(wanted&&!wanted.has(shard.edition.path))continue;
  for(let i=0;i<shard.rows.length;i++){
   const score=dotRow(shard,i,queryVec);
   if(score<minScore)continue;
   if(best.length<k){best.push({shard,i,score});if(best.length===k)best.sort((a,b)=>b.score-a.score);continue}
   if(score<=best[k-1].score)continue;
   best[k-1]={shard,i,score};
   for(let j=k-1;j>0&&best[j].score>best[j-1].score;j--){const t=best[j];best[j]=best[j-1];best[j-1]=t}
  }
 }
 return best.sort((a,b)=>b.score-a.score).map(({shard,i,score})=>{
  const [locus,chunk,h]=shard.rows[i];
  return {id:shard.edition.path+":"+locus+":"+chunk,path:shard.edition.path,workId:shard.edition.workId,locus,chunk,h,score};
 });
}
function stats(){
 let rows=0;for(const s of shards.values())rows+=s.rows.length;
 return {available:!!manifestValue,editions:shards.size,rows,version:manifestValue?.version||"",built:manifestValue?.built||""};
}
window.VitruviaSemanticDense={ready,prepare,similarity,search,stats,inputFor,fnv1a,base:BASE,version:"1.0.0-precomputed-e5-q8"};
})();
