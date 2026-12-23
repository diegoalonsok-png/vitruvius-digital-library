#!/usr/bin/env node
/** Pruebas de la capa semántica precalculada de Vitruvia (aditiva).
 *  Run: node scripts/test-vitruvia-semantic-dense.mjs
 *
 *  1. Paridad Python ↔ navegador: los fragmentos, identificadores y huellas que
 *     escribe scripts/build-vitruvia-semantic-vectors.py coinciden 1:1 con los
 *     documentos que arma vitruvia-ai.js sobre las seis fuentes de ai-corpora.
 *  2. Cableado completo del modo «IA semántica» con un modelo sustituto
 *     determinista (scripts/fixtures/fake-transformers.mjs): con índice, sólo se
 *     calcula la consulta y se suman pasajes afines; sin índice, el cálculo en
 *     vivo de siempre.
 *  3. Integridad: si el texto de una edición cambia, el vector precalculado se
 *     descarta y ese fragmento se calcula en vivo; un SHA-256 erróneo anula la capa.
 *  No certifica la calidad semántica del modelo real (eso lo mide el flujo de CI).
 */
import assert from "node:assert/strict";
import {readFileSync,mkdtempSync,readdirSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {execFileSync} from "node:child_process";
import {createHash,webcrypto} from "node:crypto";
import {register} from "node:module";
import vm from "node:vm";

register("./fixtures/fake-transformers-hooks.mjs",import.meta.url);
const {fakeVector}=await import("./fixtures/fake-transformers.mjs");
const ROOT=new URL("../",import.meta.url);
const read=p=>readFileSync(new URL(p,ROOT),"utf8");
const BASE="https://libros.vitruvius-digital-library.org/semantic/e5-small-q8/v1/";

// 1) Motor Python en modo de prueba (sin modelo): fragmentos y huellas.
const out=mkdtempSync(join(tmpdir(),"vitruvia-vectors-"));
execFileSync("python3",[new URL("scripts/build-vitruvia-semantic-vectors.py",ROOT).pathname,"--dry-run","--output",out],{stdio:"pipe"});
const pyManifest=JSON.parse(readFileSync(join(out,"manifest.json"),"utf8"));
assert.equal(pyManifest.editions.length,6,"seis fuentes de ai-corpora");

// Índice sustituto con la misma disposición binaria que el real (int8 + escala por fila).
const served=new Map();
function quantize(vectors){
 const n=vectors.length,buf=new ArrayBuffer(n*384+n*4),q=new Int8Array(buf,0,n*384),sc=new Float32Array(buf,n*384,n);
 vectors.forEach((v,i)=>{let m=0;for(const x of v)m=Math.max(m,Math.abs(x));m=m||1;sc[i]=m/127;for(let j=0;j<384;j++)q[i*384+j]=Math.max(-127,Math.min(127,Math.round(v[j]/m*127)))});
 return Buffer.from(buf);
}
const manifest={...pyManifest,dtype:"int8-rowscale",editions:[]};
for(const e of pyManifest.editions){
 const inputs=readFileSync(join(out,e.rowsFile.replace(".rows.json",".inputs.jsonl")),"utf8").trim().split("\n").map(l=>JSON.parse(l));
 const bin=quantize(inputs.map(r=>fakeVector(r.input)));
 const name=e.rowsFile.replace(".rows.json",".bin");
 served.set(BASE+name,bin);served.set(BASE+e.rowsFile,readFileSync(join(out,e.rowsFile)));
 manifest.editions.push({...e,vectors:name,vectorsSha256:createHash("sha256").update(bin).digest("hex")});
}
served.set(BASE+"manifest.json",Buffer.from(JSON.stringify(manifest)));

function engine({withIndex=true,corrupt=false,editedLocus=null}={}){
 const calls=[];
 const files=new Map();
 const local=p=>{
  if(!files.has(p)){const d=JSON.parse(read(p));
   if(editedLocus&&p==="data/structured/recensio-es.json")d.passages=d.passages.map(x=>x.locus===editedLocus?{...x,latin:"Textus mutatus. "+x.latin}:x);
   files.set(p,d)}
  return files.get(p);
 };
 const window={dispatchEvent(){}};
 const context={window,document:{getElementById:()=>null},navigator:{connection:{saveData:false}},
  CustomEvent:class{constructor(t,o){this.type=t;this.detail=o?.detail}},
  crypto:webcrypto,AbortController,setTimeout,clearTimeout,console,URL,URLSearchParams,
  fetch:async(input)=>{
   const url=String(input);calls.push(url);
   if(url.startsWith(BASE)){
    if(!withIndex)return {ok:false,status:404};
    let body=served.get(url);if(!body)return {ok:false,status:404};
    if(corrupt&&url.endsWith(".bin")){body=Buffer.from(body);body[0]^=1}
    const copy=body.buffer.slice(body.byteOffset,body.byteOffset+body.byteLength);
    return {ok:true,status:200,json:async()=>JSON.parse(Buffer.from(copy).toString("utf8")),arrayBuffer:async()=>copy};
   }
   if(/^https?:/.test(url))return {ok:false,status:404};
   const p=url.replace(/^\.\//,"").split("?")[0];
   try{return {ok:true,status:200,json:async()=>local(p)}}catch{return {ok:false,status:404}}
  }};
 vm.createContext(context);
 const opts={importModuleDynamically:vm.constants.USE_MAIN_CONTEXT_DEFAULT_LOADER};
 vm.runInContext(read("assets/vitruvia-semantic-dense.js"),context,{filename:"vitruvia-semantic-dense.js",...opts});
 vm.runInContext(read("assets/vitruvia-ai.js"),context,{filename:"vitruvia-ai.js",...opts});
 return {ai:window.VitruviaAI,dense:window.VitruviaSemanticDense,calls,local};
}

// 1) Paridad de identidad y huella con los documentos del navegador.
{
 const {ai,dense,local}=engine();
 const sources=JSON.parse(read("data/ai-corpora.json")).sources;
 let total=0,matched=0;
 for(const s of sources){
  const rows=JSON.parse(served.get(BASE+manifest.editions.find(e=>e.path===s.url).rowsFile).toString()).rows;
  // Multiconjunto (identificador, huella): algunas ediciones repiten un locus.
  const keys=new Map();for(const r of rows){const k=s.url+":"+r[0]+":"+r[1]+"|"+r[2];keys.set(k,(keys.get(k)||0)+1)}
  const docs=ai.editionDocuments(s,local(s.url),null);
  assert.equal(docs.length,rows.length,"mismo número de fragmentos en "+s.url);
  for(const d of docs){total++;const k=d.id+"|"+dense.fnv1a(dense.inputFor(d));if(keys.get(k)>0){keys.set(k,keys.get(k)-1);matched++}}
 }
 assert.equal(matched,total,"todas las huellas coinciden ("+matched+"/"+total+")");
 console.log("PASS: paridad Python ↔ navegador en",total,"fragmentos de 6 ediciones.");
}

// 2) Cableado con índice: consulta dirigida a Vitruvio.
const Q="Vitruvio elección de un lugar saludable para la ciudad";
{
 const {ai}=engine();
 const r=await ai.search(Q,{method:"neural",learning:false});
 assert.equal(r.mode,"neural");
 assert.ok(r.dense,"la capa precalculada debe intervenir");
 assert.ok(r.dense.precomputed>0,"vectores leídos del índice");
 assert.equal(r.dense.live,0,"ningún fragmento de Vitruvio se recalcula en vivo");
 assert.equal(globalThis.__fakePipe.calls,1,"sólo se calcula la consulta");
 assert.ok(r.rows.length>0&&r.rows.every(x=>x.workId==="vitruvius"));
 console.log("PASS: con índice se calcula sólo la consulta:",r.dense,"·",r.rows.length,"filas.");
}
// 3) Sin índice: comportamiento anterior intacto.
{
 const {ai}=engine({withIndex:false});
 globalThis.__fakePipe.calls=0;
 const r=await ai.search(Q,{method:"neural",learning:false});
 assert.equal(r.mode,"neural");assert.equal(r.dense,null);
 assert.ok(globalThis.__fakePipe.calls>1,"cálculo en vivo de los candidatos");
 console.log("PASS: sin índice, cálculo en vivo como antes ("+globalThis.__fakePipe.calls+" textos).");
}
// 4) Edición modificada: la huella no coincide y ese fragmento se recalcula.
{
 const {ai,dense,local}=engine({editedLocus:"1.4.1"});
 await dense.prepare(null);
 const s=JSON.parse(read("data/ai-corpora.json")).sources[0];
 const docs=ai.editionDocuments(s,local(s.url),null);
 const q=fakeVector("query: lugar saludable");
 const changed=docs.filter(d=>d.locus==="1.4.1"),kept=docs.filter(d=>d.locus==="1.4.2");
 assert.ok(changed.length&&changed.every(d=>dense.similarity(q,d)===null),"vector descartado si el texto cambió");
 assert.ok(kept.length&&kept.every(d=>typeof dense.similarity(q,d)==="number"),"los demás se conservan");
 // precisión de la cuantización int8 por fila
 for(const d of kept){const live=[...fakeVector(dense.inputFor(d))].reduce((a,x,i)=>a+x*q[i],0);assert.ok(Math.abs(live-dense.similarity(q,d))<.02)}
 console.log("PASS: huella por fragmento y error de cuantización < 0,02.");
}
// 5) SHA-256 erróneo: la capa no se usa.
{
 const {ai}=engine({corrupt:true});
 const r=await ai.search(Q,{method:"neural",learning:false});
 assert.equal(r.dense,null,"un binario alterado no se usa");
 console.log("PASS: binario alterado rechazado; se vuelve al cálculo en vivo.");
}
// 6) Consulta amplia (sin obra nombrada): el índice suma pasajes afines aunque
//    la selección léxica del registro no haya elegido esas ediciones.
{
 const {ai}=engine();
 const r=await ai.search("salubridad del aire y de los vientos al trazar las calles",{method:"neural",learning:false});
 assert.equal(r.mode,"neural");assert.ok(r.dense&&r.dense.added>0,"pasajes añadidos por afinidad");
 console.log("PASS: consulta amplia:",r.dense,"·",r.rows.length,"filas.");
}
{ // Lugares reservados para lo más afín por sentido: nada se pierde, sólo se desplaza.
 const {ai}=engine();
 const row=id=>({doc:{id}}),sorted=Array.from({length:14},(_,i)=>row("d"+i));
 const sem=new Map([["d12",1],["d0",2],["d13",3]]);
 const out2=Array.from(ai.reserveSemantic(sorted,sem,3)).map(x=>x.doc.id);
 assert.equal(out2.length,14);assert.deepEqual(out2.slice(0,10),["d0","d1","d2","d3","d4","d5","d6","d7","d12","d13"]);
 assert.deepEqual(Array.from(ai.reserveSemantic(sorted,sem,0)).map(x=>x.doc.id),sorted.map(x=>x.doc.id));
 console.log("PASS: lugares reservados por afinidad de sentido sin quitar resultados.");
}
console.log("Archivos temporales en",out,"(",readdirSync(out).length,"archivos, fuera del repositorio).");
