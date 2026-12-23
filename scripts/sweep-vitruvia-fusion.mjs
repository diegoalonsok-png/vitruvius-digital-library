#!/usr/bin/env node
/* Barrido de la fusión RRF del modo «IA semántica» sobre los rasgos que la
 * evaluación del banco de 50 deja con EVAL_TRACE (scripts/eval-vitruvia-banco-50.mjs).
 *
 * Protocolo (revisado el 23 dic 2026): la primera ronda eligió el peso solo con
 * las 18 preguntas anteriores y dejó las 7 nuevas como control (18/18 y 5/7).
 * Como las 7 nuevas ya se usaron para diagnosticar, la elección se hace ahora
 * con las 25 del banco y el control limpio es un conjunto aparte, nunca usado
 * para elegir: data/eval/vitruvia-control-semantico.json (trazas control:true).
 * Desempate: el cambio más pequeño respecto de la fusión vigente. Nada se
 * aplica solo: el resultado se copia a mano en FUSION de assets/vitruvia-ai.js
 * y se vuelve a correr el banco real.
 *
 * Uso: node scripts/sweep-vitruvia-fusion.mjs trace.jsonl [--top 10]
 */
import {readFileSync} from "node:fs";
const file=process.argv[2];if(!file){console.error("falta trace.jsonl");process.exit(2)}
const TOP=+(process.argv.includes("--top")?process.argv[process.argv.indexOf("--top")+1]:10);
const traces=readFileSync(file,"utf8").split("\n").filter(Boolean).map(l=>JSON.parse(l));
const fused=(r,c)=>1/(c.k+r.l)+c.semanticWeight/(c.k+r.s)+(r.lexical>=75?.011:0)+(r.locusHit?1:0);
// Misma regla que reserveSemantic() de assets/vitruvia-ai.js.
function order(t,c){
 const sorted=t.rows.map(r=>({r,f:fused(r,c)})).sort((a,b)=>b.f-a.f);
 if(!(c.semanticSlots>0)||sorted.length<=TOP)return sorted;
 const head=new Set(sorted.slice(0,TOP).map(x=>x.r.id));
 const promote=sorted.filter(x=>!head.has(x.r.id)&&x.r.s<=c.semanticSlots).sort((a,b)=>a.r.s-b.r.s);
 const ids=new Set(promote.map(x=>x.r.id)),rest=sorted.filter(x=>!ids.has(x.r.id)),at=TOP-promote.length;
 return [...rest.slice(0,at),...promote,...rest.slice(at)];
}
const hit=(t,c)=>order(t,c).slice(0,TOP).some(({r})=>r.workId==="vitruvius"&&t.gold.some(g=>String(r.locus||"").startsWith(g)));
const grid=[];
for(const k of [10,20,30,60])for(const semanticWeight of [1,1.5,2,2.5,3])for(const semanticSlots of [0,1,2,3])grid.push({k,semanticWeight,semanticSlots});
const bank=traces.filter(t=>!t.control),control=traces.filter(t=>t.control);
const old=bank.filter(t=>!t.new),nw=bank.filter(t=>t.new);
const n=(xs,c)=>xs.filter(t=>hit(t,c)).length;
const score=c=>({c,bank:n(bank,c),old:n(old,c),nw:n(nw,c),ctl:n(control,c),
 dist:Math.abs(Math.log(c.semanticWeight))+Math.abs(Math.log(60/c.k))+c.semanticSlots*.5});
const res=grid.map(score).sort((a,b)=>b.bank-a.bank||a.dist-b.dist);
const cur=score({k:60,semanticWeight:1,semanticSlots:0}),best=res[0];
console.log("### Barrido de la fusión RRF (modo IA semántica, top "+TOP+")\n");
console.log("Elegida con las "+bank.length+" búsquedas semánticas del banco; el control aparte ("+control.length+" búsquedas nuevas, verificadas en el texto latino) no se usa para elegir.\n");
console.log("| k | peso semántico | lugares reservados | banco (anteriores · nuevas) | control |\n| --- | --- | --- | --- | --- |");
for(const r of res.slice(0,12))console.log(`| ${r.c.k} | ${r.c.semanticWeight} | ${r.c.semanticSlots} | ${r.bank}/${bank.length} (${r.old} · ${r.nw}) | ${r.ctl}/${control.length} |`);
console.log(`\nVigente (k 60, peso 1, sin reserva): banco ${cur.bank}/${bank.length} · control ${cur.ctl}/${control.length}.`);
console.log(`Elegida: k ${best.c.k}, peso ${best.c.semanticWeight}, ${best.c.semanticSlots} lugares → banco ${best.bank}/${bank.length} · control ${best.ctl}/${control.length}.`);
const miss=traces.filter(t=>!hit(t,best.c));
if(miss.length){console.log("\nSiguen fuera del top "+TOP+" con la elegida:");for(const t of miss){
 const g=t.rows.filter(r=>r.workId==="vitruvius"&&t.gold.some(x=>String(r.locus||"").startsWith(x)));
 const bestG=g.sort((a,b)=>a.s-b.s)[0];
 console.log("- "+t.q+(t.control?" (control)":t.new?" (nueva)":"")+": "+(bestG?"el pasaje esperado está entre los candidatos (rango léxico "+bestG.l+", semántico "+bestG.s+")":"el pasaje esperado no llega a los candidatos"));}}
console.log("\nJSON:"+JSON.stringify(best.c));
