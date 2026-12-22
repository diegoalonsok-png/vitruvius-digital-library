#!/usr/bin/env node
/* Control de la distribución por libro del Lexicon Vitruvianum: frecuencias absolutas y normalizadas,
   y coeficiente D de Juilland, contra un recuento independiente del corpus V514. */
import {readFileSync} from "node:fs";
let JSDOM;
try{({JSDOM}=await import(process.env.JSDOM_PATH||"jsdom"))}catch{({JSDOM}=await import("/tmp/jt/node_modules/jsdom/lib/api.js"))}
let fail=0,checks=0;const ok=(c,m,x="")=>{checks++;if(!c){fail++;console.error("✗ "+m+(x?" — "+x:""))}};
const corpus=JSON.parse(readFileSync("data/structured/recensio-es.json","utf8"));
const html=readFileSync("lexicon-vitruvianum.html","utf8");
ok(html.includes("lexicon-vitruvianum.mjs?v=20261222-dispersion-v1"),"la página carga la versión nueva");
const dom=new JSDOM(html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g,""),{url:"https://vitruvius-digital-library.org/lexicon-vitruvianum.html?q=symmetria",pretendToBeVisual:true});
const w=dom.window;
for(const k of ["window","document","location","navigator","HTMLElement","Node","Event","CustomEvent","getComputedStyle","localStorage","sessionStorage","requestAnimationFrame","URLSearchParams","Blob","matchMedia"])if(w[k]!==undefined&&!(k in globalThis&&k==="URLSearchParams"))try{globalThis[k]=w[k]}catch{Object.defineProperty(globalThis,k,{value:w[k],configurable:true})}
globalThis.window=w;w.matchMedia=w.matchMedia||(()=>({matches:false,addEventListener(){},removeEventListener(){}}));globalThis.matchMedia=w.matchMedia;
const J=x=>({ok:true,status:200,json:async()=>x,text:async()=>JSON.stringify(x)});
globalThis.fetch=w.fetch=async u=>{u=String(u);if(u.includes("recensio-es.json"))return J(corpus);return{ok:false,status:404,json:async()=>null,text:async()=>""}};
await import(new URL("../assets/lexicon-vitruvianum.mjs?t="+Date.now(),import.meta.url).href);
for(let i=0;i<100&&!w.document.querySelector("#words button");i++)await new Promise(r=>setTimeout(r,20));
const b=[...w.document.querySelectorAll("#words button")].find(x=>/^symmetria/i.test(x.textContent.trim()));
ok(b,"aparece la forma symmetria");b&&b.click();await new Promise(r=>setTimeout(r,30));
const box=w.document.querySelector("#detail .lx-dispersion");ok(box,"el detalle muestra la distribución por libro");
// Recuento independiente
const rx=/[\p{L}\p{M}]+/gu,fold=s=>s.normalize("NFD").replace(/\p{M}/gu,"").toLowerCase();
const words=new Map(),hits=new Map();
for(const p of corpus.passages){const b=Number(p.book);for(const m of String(p.latin||"").matchAll(rx)){words.set(b,(words.get(b)||0)+1);if(fold(m[0])==="symmetria")hits.set(b,(hits.get(b)||0)+1)}}
const rows=[...box.querySelectorAll("tbody tr")];ok(rows.length===10,"diez libros",String(rows.length));
const romans=["I","II","III","IV","V","VI","VII","VIII","IX","X"];
rows.forEach((r,i)=>{const c=[...r.children].map(x=>x.textContent);ok(c[0]===romans[i],"libro "+romans[i]);ok(Number(c[1])===(hits.get(i+1)||0),"apariciones en el libro "+romans[i],c[1]+" vs "+(hits.get(i+1)||0))});
const norm=rows.map(r=>Number(r.children[2].textContent.replace(/\./g,"").replace(",",".")));
const exp=romans.map((_,i)=>(hits.get(i+1)||0)/words.get(i+1)*10000);
ok(norm.every((x,i)=>Math.abs(x-exp[i])<exp[i]*0.08+0.02),"frecuencia por 10 000 palabras coherente con el recuento",norm.join(",")+" / "+exp.map(x=>x.toFixed(2)).join(","));
const mean=exp.reduce((a,b)=>a+b,0)/10,sd=Math.sqrt(exp.reduce((a,x)=>a+(x-mean)**2,0)/10),D=1-(sd/mean)/3;
const shownD=Number(box.querySelector(".lx-disp-note").textContent.match(/D de Juilland: ([\d,]+)/)[1].replace(",","."));
ok(Math.abs(shownD-D)<0.05,"coeficiente D de Juilland",shownD+" vs "+D.toFixed(2));
ok(box.querySelector("caption")&&box.querySelectorAll("th[scope=col]").length===4,"tabla accesible con encabezados");
ok([...box.querySelectorAll(".lx-bar")].every(x=>x.getAttribute("aria-hidden")==="true"),"las barras son decorativas");
ok(/no los manuscritos/.test(box.textContent),"declara que describe la edición V514");
console.log(`lexicon-dispersion: ${checks-fail}/${checks}`);process.exit(fail?1:0);
