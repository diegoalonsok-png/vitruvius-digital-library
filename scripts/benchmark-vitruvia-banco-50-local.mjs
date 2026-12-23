#!/usr/bin/env node
/** Rapidez de Vitruvia antes y después, en Chromium, con los 50 casos del banco.
 *  BEFORE=http://127.0.0.1:8101 AFTER=http://127.0.0.1:8102 VECTORS=http://127.0.0.1:8103/ \
 *    node scripts/benchmark-vitruvia-banco-50-local.mjs --out reports/banco-50-rapidez.json
 *  ANTES y DESPUÉS se sirven en la MISMA máquina (CI) y se alternan consulta por consulta.
 *  Mide: modo «Todo» con las 50 consultas (primer resultado y búsqueda completa, del propio
 *  buscador: #result-state) y modo «IA semántica · E5» con las 25 búsquedas semánticas.
 *  Sólo lee: no cambia el sitio publicado. No es el tiempo en el equipo de un lector.
 */
import {chromium} from "playwright";
import {readFileSync,writeFileSync,mkdirSync} from "node:fs";
const arg=k=>{const i=process.argv.indexOf(k);return i>0?process.argv[i+1]:null};
const bank=JSON.parse(readFileSync(new URL("../data/eval/vitruvia-banco-50.json",import.meta.url),"utf8"));
const SIDES={before:process.env.BEFORE,after:process.env.AFTER};
const browser=await chromium.launch({headless:true,args:["--no-sandbox"]});
async function open(side){
 const context=await browser.newContext({viewport:{width:1366,height:820},locale:"es-AR"});
 if(side==="after"&&process.env.VECTORS)await context.addInitScript(v=>{window.VitruviaDenseBase=v},process.env.VECTORS);
 const page=await context.newPage();
 page.__log=[];
 page.on("console",m=>{if(/error|warn/i.test(m.type()))page.__log.push(m.type()+": "+m.text().slice(0,200))});
 page.on("requestfailed",r=>page.__log.push("falló "+r.url().slice(0,120)+" · "+(r.failure()?.errorText||"")));
 page.on("response",r=>{if(r.status()>=400)page.__log.push("HTTP "+r.status()+" "+r.url().slice(0,120))});
 await page.goto(SIDES[side]+"/vitruvia.html",{waitUntil:"domcontentloaded",timeout:60000});
 await page.locator("#query").waitFor({state:"visible",timeout:30000});
 await page.waitForTimeout(1500);
 return page;
}
async function textSearch(page,q){
 await page.evaluate(()=>{const d=document.querySelector("#result-state")?.dataset;if(d){delete d.firstResultMs;delete d.completeMs}});
 await page.locator("#query").fill(q);const t=Date.now();await page.locator("#query").press("Enter");
 try{await page.waitForFunction(()=>Boolean(document.querySelector("#result-state")?.dataset.completeMs),null,{timeout:20000,polling:80})}catch{}
 const d=await page.locator("#result-state").evaluate(el=>({first:el.dataset.firstResultMs,complete:el.dataset.completeMs}));
 return {firstMs:d.first?+d.first:null,completeMs:d.complete?+d.complete:null,wallMs:Date.now()-t};
}
async function aiSearch(page,q){
 // El buscador vuelve el motor a BM25 al cambiar de estado; se fija E5 justo antes
 // de cada búsqueda, sin disparar el evento change (que lanzaría otra búsqueda).
 await page.evaluate(()=>{const s=document.getElementById("ai-status");if(s){s.dataset.phase="";s.textContent=""}
  const m=document.getElementById("ai-method");if(m)m.value="neural";window.__aiSearchDone=null;
  const A=window.VitruviaAI;if(A&&!A.__wrapped){const f=A.search;A.search=async function(...a){const t=performance.now();const v=await f.apply(this,a);
   window.__aiSearchDone={method:a[1]?.method||"",mode:v?.mode||"",ms:Math.round(performance.now()-t),dense:v?.dense||null};return v};A.__wrapped=true}});
 await page.locator("#query").fill(q);const t=Date.now();await page.locator("#query").press("Enter");
 let phase="timeout";
 try{await page.waitForFunction(()=>{const s=document.getElementById("ai-status");return s&&/^(?:success|fallback)$/.test(s.dataset.phase||"")&&/IA semántica activa|BM25|no se pudo/i.test(s.textContent||"")},null,{timeout:+(process.env.AI_TIMEOUT_MS||90000),polling:100});
  phase=await page.evaluate(()=>document.getElementById("ai-status").dataset.phase)}catch{}
 try{await page.waitForFunction(()=>window.__aiSearchDone&&window.__aiSearchDone.method==="neural",null,{timeout:+(process.env.AI_TIMEOUT_MS||90000),polling:100})}catch{}
 const done=await page.evaluate(()=>window.__aiSearchDone);
 const status=await page.evaluate(()=>document.getElementById("ai-status")?.textContent||"");
 const e5=await page.evaluate(()=>document.querySelector("#result-state")?.dataset.e5||"");
 const dense=await page.evaluate(()=>window.VitruviaSemanticDense?.stats?.()||null);
 // ms: tiempo del propio VitruviaAI.search con E5 (lo que cambia esta mejora).
 const ok=done&&done.method==="neural"&&done.mode==="neural";
 return {ms:ok?done.ms:Date.now()-t,phase:ok?"success":phase==="success"?"other-engine":phase,wallMs:Date.now()-t,precomputed:!!done?.dense,engine:done?.method||"",mode:done?.mode||"",status:status.slice(0,160),e5,denseEditions:dense?.editions??null};
}
async function aiMode(page){
 await page.locator('[data-mode="ai"]').first().click();
 // El selector de motor está oculto en la interfaz pública (se elige con ?engine=e5);
 // se fija su valor como lo hace la propia página al leer ese parámetro.
 await page.evaluate(()=>{const s=document.getElementById("ai-method");s.value="neural";s.dispatchEvent(new Event("change",{bubbles:true}))});
}
const report={generated:new Date().toISOString(),text:[],ai:[]};
const pages={before:await open("before"),after:await open("after")};
const queries=[...bank.semantic.map(c=>c.q),...bank.names.map(c=>c.q)];
for(const q of queries){
 const row={q};
 for(const side of ["before","after"])row[side]=await textSearch(pages[side],q);
 report.text.push(row);console.error("todo",JSON.stringify(row));
}
for(const side of ["before","after"])await aiMode(pages[side]);
// Calentamiento: descarga del modelo E5 (una vez por lado; no se cuenta).
for(const side of ["before","after"])await aiSearch(pages[side],"arquitectura y proporción");
// Diagnóstico de la capa precalculada en el navegador (sin efecto en la medición).
report.dense={};
for(const side of ["before","after"])report.dense[side]=await pages[side].evaluate(async()=>{
 const D=window.VitruviaSemanticDense;let ready=null,err="";
 try{ready=D?await D.ready():null}catch(e){err=String(e&&e.message||e)}
 return {loaded:!!D,base:D?.base||null,ready,err,stats:D?.stats?.()||null,ai:window.VitruviaAI?.version||null,secure:window.isSecureContext,saveData:navigator.connection?.saveData===true};
});
console.error("capa densa",JSON.stringify(report.dense).slice(0,600));
// Registro de llamadas a la capa densa durante la medición (solo diagnóstico).
await pages.after.evaluate(()=>{const D=window.VitruviaSemanticDense;if(!D)return;window.__denseLog=[];
 for(const k of ["prepare","search"]){const f=D[k];D[k]=function(...a){
  const out=f.apply(this,a);const rec={k,args:k==="prepare"?(a[0]?a[0].length:null):null};
  if(out&&typeof out.then==="function")return out.then(v=>{rec.result=v;window.__denseLog.push(rec);return v},e=>{rec.error=String(e);window.__denseLog.push(rec);throw e});
  rec.result=Array.isArray(out)?out.length:out;window.__denseLog.push(rec);return out}}});
for(const c of bank.semantic){
 const row={q:c.q};
 for(const side of ["before","after"])row[side]=await aiSearch(pages[side],c.q);
 report.ai.push(row);console.error("ia",JSON.stringify(row));
}
report.denseCalls=await pages.after.evaluate(()=>(window.__denseLog||[]).slice(0,30));
console.error("llamadas a la capa densa",JSON.stringify(report.denseCalls));
const local=x=>x.filter(l=>/127\.0\.0\.1/.test(l));
report.log={before:local(pages.before.__log).slice(0,40),after:local(pages.after.__log).slice(0,40)};
console.error("registro del navegador",JSON.stringify(report.log));
await browser.close();
const vals=(rows,side,k)=>rows.map(r=>r[side][k]).filter(Number.isFinite);
const med=xs=>{const s=[...xs].sort((a,b)=>a-b);return s.length?s[Math.floor((s.length-1)/2)]:null};
const p90=xs=>{const s=[...xs].sort((a,b)=>a-b);return s.length?s[Math.min(s.length-1,Math.ceil(.9*s.length)-1)]:null};
const avg=xs=>xs.length?Math.round(xs.reduce((a,b)=>a+b,0)/xs.length):null;
const stat=(rows,side,k)=>({median:med(vals(rows,side,k)),mean:avg(vals(rows,side,k)),p90:p90(vals(rows,side,k)),n:vals(rows,side,k).length});
report.summary={
 textFirst:{before:stat(report.text,"before","firstMs"),after:stat(report.text,"after","firstMs")},
 textComplete:{before:stat(report.text,"before","completeMs"),after:stat(report.text,"after","completeMs")},
 ai:{before:stat(report.ai,"before","ms"),after:stat(report.ai,"after","ms"),afterUsedIndex:report.ai.filter(r=>r.after.precomputed).length},
 aiPaired:(()=>{const ok=report.ai.filter(r=>r.before.phase==="success"&&r.after.phase==="success");
  return {n:ok.length,before:stat(ok,"before","ms"),after:stat(ok,"after","ms"),medianDiff:med(ok.map(r=>r.after.ms-r.before.ms)),
   timeouts:{before:report.ai.filter(r=>r.before.phase==="timeout").length,after:report.ai.filter(r=>r.after.phase==="timeout").length}}})()
};
const S=report.summary,f=x=>x==null?"—":x+" ms";
const L=["### Vitruvia · rapidez antes y después (Chromium, misma máquina)","",
 "| Medida | Antes | Después |","| --- | --- | --- |",
 `| Modo Todo, 50 consultas: primer resultado (mediana / p90) | ${f(S.textFirst.before.median)} / ${f(S.textFirst.before.p90)} | ${f(S.textFirst.after.median)} / ${f(S.textFirst.after.p90)} |`,
 `| Modo Todo, 50 consultas: búsqueda completa (mediana / p90) | ${f(S.textComplete.before.median)} / ${f(S.textComplete.before.p90)} | ${f(S.textComplete.after.median)} / ${f(S.textComplete.after.p90)} |`,
 `| IA semántica E5, 25 búsquedas (mediana / p90) | ${f(S.ai.before.median)} / ${f(S.ai.before.p90)} | ${f(S.ai.after.median)} / ${f(S.ai.after.p90)} |`,
 `| IA semántica E5, solo las que terminaron en ambos lados (${S.aiPaired.n}): mediana | ${f(S.aiPaired.before.median)} | ${f(S.aiPaired.after.median)} |`,
 "",`Diferencia mediana por búsqueda E5 (después − antes, mismas consultas): ${f(S.aiPaired.medianDiff)}. Sin terminar en 90 s: antes ${S.aiPaired.timeouts.before}, después ${S.aiPaired.timeouts.after}.`,
 `Búsquedas E5 que usaron el índice precalculado después: ${S.ai.afterUsedIndex}/25.`];
console.log(L.join("\n"));
const out=arg("--out");if(out){mkdirSync(out.replace(/\/[^/]+$/,""),{recursive:true});writeFileSync(out,JSON.stringify(report,null,1))}
