#!/usr/bin/env node
/* Barrido de la fusión RRF del modo «IA semántica» sobre los rasgos que la
 * evaluación del banco de 50 deja con EVAL_TRACE (scripts/eval-vitruvia-banco-50.mjs).
 *
 * Protocolo: la configuración se elige SOLO con las preguntas anteriores del
 * banco (new:false) y se informa aparte lo que da en las nuevas (new:true),
 * que actúan como control. Desempate: el cambio más pequeño respecto de la
 * fusión vigente (k 60, peso 1). Nada se aplica solo: el resultado se copia a
 * mano en FUSION de assets/vitruvia-ai.js y se vuelve a correr el banco real.
 *
 * Uso: node scripts/sweep-vitruvia-fusion.mjs trace.jsonl [--top 10]
 */
import {readFileSync} from "node:fs";
const file=process.argv[2];if(!file){console.error("falta trace.jsonl");process.exit(2)}
const TOP=+(process.argv.includes("--top")?process.argv[process.argv.indexOf("--top")+1]:10);
const traces=readFileSync(file,"utf8").split("\n").filter(Boolean).map(l=>JSON.parse(l));
const fused=(r,c)=>1/(c.k+r.l)+c.semanticWeight/(c.k+r.s)+(r.lexical>=75?.011:0)+(r.locusHit?1:0);
const hit=(t,c)=>{const top=t.rows.map(r=>({r,f:fused(r,c)})).sort((a,b)=>b.f-a.f).slice(0,TOP);
 return top.some(({r})=>r.workId==="vitruvius"&&t.gold.some(g=>String(r.locus||"").startsWith(g)))};
const grid=[];
for(const k of [5,10,20,30,60])for(const semanticWeight of [1,1.25,1.5,2,2.5,3,4])grid.push({k,semanticWeight});
const old=traces.filter(t=>!t.new),nw=traces.filter(t=>t.new);
const score=c=>({c,old:old.filter(t=>hit(t,c)).length,nw:nw.filter(t=>hit(t,c)).length,
 dist:Math.abs(Math.log(c.semanticWeight))+Math.abs(Math.log(60/c.k))});
const res=grid.map(score).sort((a,b)=>b.old-a.old||a.dist-b.dist);
const cur=score({k:60,semanticWeight:1}),best=res[0];
console.log("### Barrido de la fusión RRF (modo IA semántica, top "+TOP+")\n");
console.log("Elegida solo con las "+old.length+" preguntas anteriores; las "+nw.length+" nuevas son control.\n");
console.log("| k | peso semántico | anteriores | nuevas |\n| --- | --- | --- | --- |");
for(const r of res.slice(0,12))console.log(`| ${r.c.k} | ${r.c.semanticWeight} | ${r.old}/${old.length} | ${r.nw}/${nw.length} |`);
console.log(`\nVigente (k 60, peso 1): ${cur.old}/${old.length} anteriores · ${cur.nw}/${nw.length} nuevas.`);
console.log(`Elegida: k ${best.c.k}, peso ${best.c.semanticWeight} → ${best.old}/${old.length} anteriores · ${best.nw}/${nw.length} nuevas.`);
const miss=traces.filter(t=>!hit(t,best.c));
if(miss.length){console.log("\nSiguen fuera del top "+TOP+" con la elegida:");for(const t of miss){
 const g=t.rows.filter(r=>r.workId==="vitruvius"&&t.gold.some(x=>String(r.locus||"").startsWith(x)));
 const bestG=g.sort((a,b)=>a.s-b.s)[0];
 console.log("- "+t.q+(t.new?" (nueva)":"")+": "+(bestG?"el pasaje esperado está entre los candidatos (rango léxico "+bestG.l+", semántico "+bestG.s+")":"el pasaje esperado no llega a los candidatos"));}}
console.log("\nJSON:"+JSON.stringify(best.c));
