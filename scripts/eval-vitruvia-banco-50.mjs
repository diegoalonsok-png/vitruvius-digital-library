#!/usr/bin/env node
/** Banco de 50 casos para aprobar la publicación de las mejoras de Vitruvia.
 *  node scripts/eval-vitruvia-banco-50.mjs --vectors DIR --baseline-ai FILE [--out report.json]
 *
 *  Semántica (25): el MOTOR REAL del navegador (assets/vitruvia-ai.js + índice léxico federado
 *  + capa precalculada) con transformers.js real y el mismo modelo q8. Se comparan:
 *    ANTES   = vitruvia-ai.js de main, cálculo en vivo (lo publicado hoy);
 *    DESPUÉS = vitruvia-ai.js de esta rama con el índice precalculado.
 *  Nombres (25): la identidad que resuelve Vitruvia (VitruviaEntityResolver, en castellano)
 *  con Wikipedia y Wikidata en vivo, más el orden por importancia del módulo nuevo.
 *  Tiempos: Node en el ejecutor de CI, no el navegador de un lector. Sirven para comparar
 *  antes y después en la misma máquina, no como promesa de tiempos en otro equipo.
 */
import {appendFileSync,readFileSync,existsSync,writeFileSync} from "node:fs";
import {join} from "node:path";
import {register} from "node:module";
import {webcrypto} from "node:crypto";
import vm from "node:vm";
const arg=k=>{const i=process.argv.indexOf(k);return i>0?process.argv[i+1]:null};
const VECTORS=arg("--vectors"),BASELINE=arg("--baseline-ai"),OUT=arg("--out");
register(process.env.EVAL_FAKE_MODEL?"./fixtures/fake-transformers-hooks.mjs":"./fixtures/real-transformers-hooks.mjs",import.meta.url);
const ROOT=new URL("../",import.meta.url);
const read=p=>readFileSync(new URL(p,ROOT),"utf8");
const bank=JSON.parse(read("data/eval/vitruvia-banco-50.json"));
if(process.env.EVAL_LIMIT){const n=+process.env.EVAL_LIMIT;bank.semantic=bank.semantic.slice(0,n);bank.names=bank.names.slice(0,n)}
const UA="VitruviusDigitalLibrary-CI/1.0 (https://vitruvius-digital-library.org)";
const BASE="https://libros.vitruvius-digital-library.org/semantic/e5-small-q8/v1/";
const now=()=>Number(process.hrtime.bigint()/1000n)/1000;
const jsonCache=new Map();
function makeFetch({dense}){
 return async(input,opts={})=>{
  const url=String(input);
  if(url.startsWith(BASE)){
   if(!dense)return {ok:false,status:404,json:async()=>({}),arrayBuffer:async()=>new ArrayBuffer(0)};
   const f=join(VECTORS,url.slice(BASE.length));
   if(!existsSync(f))return {ok:false,status:404};
   const b=readFileSync(f);const ab=b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);
   return {ok:true,status:200,json:async()=>JSON.parse(b.toString("utf8")),arrayBuffer:async()=>ab};
  }
  if(/^https?:/.test(url)){
   const r=await fetch(url,{...opts,headers:{...(opts.headers||{}),"user-agent":UA,"api-user-agent":UA}});
   return r;
  }
  const p=url.replace(/^\.\//,"").split("?")[0];
  if(!jsonCache.has(p)){try{jsonCache.set(p,JSON.parse(read(p)))}catch{jsonCache.set(p,null)}}
  const d=jsonCache.get(p);
  return d===null?{ok:false,status:404,json:async()=>({})}:{ok:true,status:200,json:async()=>d};
 };
}
function context(fetchImpl){
 const window={dispatchEvent(){},addEventListener(){}};
 const ctx={window,document:{getElementById:()=>null,documentElement:{lang:"es"}},navigator:{connection:{saveData:false}},
  CustomEvent:class{constructor(t,o){this.type=t;this.detail=o?.detail}},crypto:webcrypto,AbortController,setTimeout,clearTimeout,
  console,URL,URLSearchParams,TextEncoder,TextDecoder,fetch:fetchImpl};
 ctx.self=ctx;ctx.globalThis=ctx;window.fetch=fetchImpl;
 vm.createContext(ctx);return {ctx,window};
}
const opts={importModuleDynamically:vm.constants.USE_MAIN_CONTEXT_DEFAULT_LOADER};
function engine({aiSource,dense,trace=false}){
 const {ctx,window}=context(makeFetch({dense}));
 vm.runInContext(read("assets/classics-lexical-index.js"),ctx,{filename:"classics-lexical-index.js",...opts});
 if(!window.VitruviaClassicsIndex&&ctx.VitruviaClassicsIndex)window.VitruviaClassicsIndex=ctx.VitruviaClassicsIndex;
 if(dense)vm.runInContext(read("assets/vitruvia-semantic-dense.js"),ctx,{filename:"vitruvia-semantic-dense.js",...opts});
 vm.runInContext(aiSource,ctx,{filename:"vitruvia-ai.js",...opts});
 return trace?Object.assign(Object.create(window.VitruviaAI),{__window:window}):window.VitruviaAI;
}
const hit=(rows,gold)=>{const top=(rows||[]).slice(0,10);const i=top.findIndex(r=>r.workId==="vitruvius"&&gold.some(g=>String(r.locus||"").startsWith(g)));return i<0?null:i+1};
const report={generated:new Date().toISOString(),semantic:[],names:[]};

// ---- Semántica ----------------------------------------------------------------
const before=engine({aiSource:readFileSync(BASELINE,"utf8"),dense:false});
// EVAL_FUSION={"k":..,"semanticWeight":..} prueba otra fusión sin tocar el archivo publicado.
let afterSource=read("assets/vitruvia-ai.js");
if(process.env.EVAL_FUSION){const f=JSON.parse(process.env.EVAL_FUSION);
 const patched=afterSource.replace(/const FUSION=Object\.freeze\(\{[^}]*\}\);/,"const FUSION=Object.freeze({k:"+(+f.k)+",semanticWeight:"+(+f.semanticWeight)+",semanticSlots:"+(+(f.semanticSlots||0))+"});");
 if(!/const FUSION=Object\.freeze\(\{[^}]*\}\);/.test(afterSource))throw Error("EVAL_FUSION: no se encontró FUSION en vitruvia-ai.js");afterSource=patched}
const after=engine({aiSource:afterSource,dense:true,trace:!!process.env.EVAL_TRACE});
let lastTrace=null;
if(after.__window)after.__window.VitruviaFusionTrace=t=>{lastTrace=t};
// Calentamiento: el modelo se descarga una vez; no se cuenta en los tiempos.
for(const e of [before,after])await e.search("arquitectura y proporción",{method:"neural",learning:false});
// Control aparte (no cuenta para los 50 ni se usa para elegir parámetros).
const CONTROL=process.argv.includes("--control")?process.argv[process.argv.indexOf("--control")+1]:null;
const controlCases=CONTROL?JSON.parse(readFileSync(CONTROL,"utf8")).semantic.map(c=>({...c,control:true})):[];
report.control=[];
for(const c of [...bank.semantic,...controlCases]){
 const row={q:c.q,lang:c.lang,gold:c.gold,new:c.new,control:!!c.control};
 for(const [name,e] of [["before",before],["after",after]]){
  const t=now();let r;try{r=await e.search(c.q,{method:"neural",learning:false})}catch(err){r={rows:[],mode:"error:"+err.message}}
  row[name]={ms:Math.round(now()-t),mode:r.mode,rank:hit(r.rows,c.gold),top:(r.rows||[]).slice(0,3).map(x=>x.workId+" "+x.locus),dense:r.dense||null};
 }
 if(process.env.EVAL_TRACE&&lastTrace)appendFileSync(process.env.EVAL_TRACE,JSON.stringify({q:c.q,gold:c.gold,new:!!c.new,control:!!c.control,rows:lastTrace.rows})+"\n");
 lastTrace=null;
 (c.control?report.control:report.semantic).push(row);
 console.error("semántica",row.before.rank,row.after.rank,row.before.ms,row.after.ms,c.q);
}
// ---- Nombres ------------------------------------------------------------------
const {ctx:nctx,window:nwin}=context(makeFetch({dense:false}));
vm.runInContext(read("assets/vitruvia-entity-resolver.js"),nctx,{filename:"vitruvia-entity-resolver.js"});
vm.runInContext(read("assets/vitruvia-entity-order.js"),nctx,{filename:"vitruvia-entity-order.js"});
const R=nwin.VitruviaEntityResolver,O=nwin.VitruviaEntityOrder;
if(process.env.EVAL_SKIP_NAMES)bank.names=[];
for(const c of bank.names){
 const t=now();let id=null,label="",err="";
 try{const v=await R.resolve(c.q,"es");id=v?.wikidataId||null;label=(v?.canonical||"")+(v?.description?" · "+String(v.description).slice(0,60):"")}catch(e){err=String(e.message||e)}
 const ms=Math.round(now()-t);
 report.names.push({q:c.q,gold:c.gold,new:c.new,resolved:id,label,ok:id===c.gold,ms,err});
 console.error("nombre",id===c.gold?"✓":"✗",c.q,id,label);
 await new Promise(r=>setTimeout(r,300));
}
// Verificación del dato esperado: etiqueta y descripción de la QID de oro en Wikidata.
if(bank.names.length){try{
 const ids=bank.names.map(c=>c.gold).join("|");
 const r=await fetch("https://www.wikidata.org/w/api.php?"+new URLSearchParams({action:"wbgetentities",ids,props:"labels|descriptions",languages:"es|en",format:"json"}),{headers:{"user-agent":UA,"api-user-agent":UA}});
 const ents=(await r.json()).entities||{};
 for(const x of report.names){const e=ents[x.gold]||{};x.goldLabel=((e.labels?.es||e.labels?.en)?.value||"")+" · "+String((e.descriptions?.es||e.descriptions?.en)?.value||"").slice(0,60)}
}catch(e){console.error("verificación de QID esperadas:",e.message)}}
// ---- Informe ------------------------------------------------------------------
const S=report.semantic,N=report.names;
const okB=S.filter(x=>x.before.rank).length,okA=S.filter(x=>x.after.rank).length,okN=N.filter(x=>x.ok).length;
const med=xs=>{const s=[...xs].sort((a,b)=>a-b);return s.length?s[Math.floor((s.length-1)/2)]:null};
const avg=xs=>Math.round(xs.reduce((a,b)=>a+b,0)/Math.max(1,xs.length));
report.summary={semanticBefore:okB,semanticAfter:okA,names:okN,total:okA+okN,of:S.length+N.length,
 msBefore:{median:med(S.map(x=>x.before.ms)),mean:avg(S.map(x=>x.before.ms))},msAfter:{median:med(S.map(x=>x.after.ms)),mean:avg(S.map(x=>x.after.ms))},
 msNames:{median:med(N.map(x=>x.ms)),mean:avg(N.map(x=>x.ms))}};
const L=[];
L.push("### Vitruvia · banco de 50 casos"+(process.env.EVAL_FUSION?" · fusión de prueba "+process.env.EVAL_FUSION:"")+(process.env.EVAL_SKIP_NAMES?" · solo semántica":""),"",`**Resultado: ${okA+okN}/50** (semántica ${okA}/25 con el índice, nombres ${okN}/25).`,"");
L.push("| | Antes (main, cálculo en vivo) | Después (índice precalculado) |","| --- | --- | --- |");
L.push(`| Semántica: aciertos en 10 | ${okB}/25 | ${okA}/25 |`);
L.push(`| Semántica: tiempo por búsqueda, mediana | ${report.summary.msBefore.median} ms | ${report.summary.msAfter.median} ms |`);
L.push(`| Semántica: tiempo por búsqueda, media | ${report.summary.msBefore.mean} ms | ${report.summary.msAfter.mean} ms |`,"");
L.push("| Búsqueda semántica | Nueva | Antes | Después | ms antes → después |","| --- | --- | --- | --- | --- |");
for(const x of S)L.push(`| ${x.q} | ${x.new?"sí":""} | ${x.before.rank?"✓ "+x.before.rank:"✗"} | ${x.after.rank?"✓ "+x.after.rank:"✗ "+x.after.top.join(", ")} | ${x.before.ms} → ${x.after.ms} |`);
L.push("","| Nombre | Nuevo | Esperada | Identificada | ¿Acierto? | ms |","| --- | --- | --- | --- | --- | --- |");
for(const x of N)L.push(`| ${x.q} | ${x.new?"sí":""} | ${x.gold} ${String(x.goldLabel||"").replace(/\|/g,"/")} | ${x.resolved||"—"} ${x.label.replace(/\|/g,"/")} | ${x.ok?"✓":"✗"} | ${x.ms} |`);
if(report.control.length){const C=report.control;
 L.push("",`**Control aparte (no cuenta en los 50): antes ${C.filter(x=>x.before.rank).length}/${C.length} · después ${C.filter(x=>x.after.rank).length}/${C.length}.**`,"","| Control | Antes | Después |","| --- | --- | --- |");
 for(const x of C)L.push(`| ${x.q} | ${x.before.rank?"✓ "+x.before.rank:"✗"} | ${x.after.rank?"✓ "+x.after.rank:"✗ "+x.after.top.join(", ")} |`)}
L.push("","Tiempos medidos en Node en el ejecutor de GitHub Actions (CPU), misma máquina para antes y después.");
console.log(L.join("\n"));
if(OUT)writeFileSync(OUT,JSON.stringify(report,null,1));
