#!/usr/bin/env node
/* Control de la colación de dos ediciones en el Lector federado CTS, sin red y con TEI sintéticos
   (no es texto de ninguna obra). Comprueba que se marcan solo las palabras que difieren, que la
   puntuación y las mayúsculas no cuentan, que los acentos sí cuentan, y que el lector rotula la
   columna como edición comparada y advierte que no es un aparato crítico. */
import {readFileSync} from "node:fs";
let JSDOM;
try{({JSDOM}=await import(process.env.JSDOM_PATH||"jsdom"))}catch{({JSDOM}=await import("/tmp/jt/node_modules/jsdom/lib/api.js"))}
let fail=0,checks=0;const ok=(c,m,x="")=>{checks++;if(!c){fail++;console.error("✗ "+m+(x?" — "+x:""))}};
const tei=(a,b)=>`<?xml version="1.0"?><TEI xmlns="http://www.tei-c.org/ns/1.0"><teiHeader><fileDesc><titleStmt><title>t</title></titleStmt><sourceDesc><p>x</p></sourceDesc></fileDesc></teiHeader><text><body><div type="edition"><div type="textpart" n="1"><p>${a}</p></div><div type="textpart" n="2"><p>${b}</p></div></div></body></text></TEI>`;
const A=tei("alpha beta, gamma delta.","ἄλφα βῆτα"), B=tei("Alpha beta gamma epsilon delta","ἄλφα βήτα");
const manifest={corpora:[{corpus:"test",archivo:"x",nombre:"Corpus de prueba",commit:"0123456789abcdef0123456789abcdef01234567",raw:"https://raw.example.org/c/",fuente_web:"https://web.example.org/c/",fiabilidad:"A",licencia:"CC BY-SA 4.0"}]};
const shard={works:[{u:"urn:cts:greekLit:tlg9999.tlg001",a:"Auctor",t:"Opus",v:[["e","ed-a","grc","A"],["e","ed-b","grc","B"],["t","tr-1","eng","T"]]}]};
const html=readFileSync("lector-cts-federado.html","utf8").replace(/<script\b[^>]*src=[^>]*><\/script>/g,"");
const dom=new JSDOM(html,{url:"https://vitruvius-digital-library.org/lector-cts-federado.html?c=test&urn=urn:cts:greekLit:tlg9999.tlg001&v=ed-a&t=ed-b",runScripts:"outside-only"});
const w=dom.window;
w.fetch=async u=>{u=String(u);const J=x=>({ok:true,status:200,json:async()=>x,headers:{get:()=>null}});
 if(u.includes("manifest.json"))return J(manifest);if(u.includes("test.json"))return J(shard);
 const t=u.includes("ed-a")?A:u.includes("ed-b")?B:"";return{ok:!!t,status:t?200:404,text:async()=>t,headers:{get:()=>String(t.length)}}};
w.eval(readFileSync("assets/catalogus-federatus.js","utf8"));
for(let i=0;i<50&&!/pasajes leídos/.test(w.document.getElementById("fl-estado").textContent);i++)await new Promise(r=>setTimeout(r,20));
const d=w.document,F=w.VDLCatalogusFederatus;
const c=F.collate("alpha beta, gamma delta.","Alpha beta gamma epsilon delta");
ok(c.n===1&&/<mark class="fl-var">epsilon<\/mark>/.test(c.b)&&!/<mark/.test(c.a),"solo la palabra añadida se marca; puntuación y mayúsculas no cuentan",JSON.stringify(c));
ok(F.collate("ὁδὸν ἦλθε","ὁδόν, ἦλθε").n===0,"el grave equivale al agudo");
const g=F.collate("ἄλφα βῆτα","ἄλφα βήτα");ok(g.n===2,"el acento distinto cuenta como variante",JSON.stringify(g));
ok(F.collate("<b>x</b>","<b>y</b>").a.includes("&lt;b&gt;"),"el texto se escapa");
const dt=[...d.querySelectorAll("#fl-ficha dt")].map(x=>x.textContent);
ok(dt.includes("Edición comparada"),"la ficha rotula la edición comparada",dt.join("|"));
const st=d.getElementById("fl-estado").textContent;
ok(/2 pasajes con diferencias/.test(st)&&/no sustituye un aparato crítico/.test(st),"el estado cuenta los pasajes con diferencias y advierte",st);
ok(d.querySelectorAll("#loc-1 .fl-tr mark.fl-var").length===1&&d.querySelectorAll("#loc-1 .fl-orig mark.fl-var").length===0,"marcas en el pasaje 1");
const opt=[...d.querySelectorAll("#fl-trad optgroup option")].map(o=>o.value);ok(opt.join()==="ed-b","la otra edición se ofrece en su grupo",opt.join());
console.log(fail?`${fail} de ${checks} comprobaciones fallaron`:`PASS: colación de ediciones en el Lector federado (${checks} comprobaciones)`);
process.exit(fail?1:0);
