#!/usr/bin/env node
/* Control del Catalogus federatus CTS (data/catalogus-federatus/).
   Comprueba, sin red: esquema de cada ficha, unicidad de las URN entre corpus, forma de los commits,
   coherencia de las cifras del manifiesto con las fichas, enlaces al Lector clásico existentes y que
   ninguna ficha contenga texto de obra (AGENTS.md: GitHub guarda sólo metadatos livianos). */
import {readFileSync,statSync} from "node:fs";
const D="data/catalogus-federatus/";
const m=JSON.parse(readFileSync(D+"manifest.json","utf8"));
let fail=0,checks=0;
const ok=(c,msg)=>{checks++;if(!c){fail++;console.error("✗ "+msg)}};
const local=new Set();
for(const f of ["data/clasicos-perseus.json","data/clasicos-perseus-extra.json"]){const d=JSON.parse(readFileSync(f,"utf8"));for(const w of d.works||[])if(w.id)local.add(w.id)}
const seen=new Map(),keys=new Set(m.corpora.map(c=>c.corpus));
const tot={obras:0,versiones:0,ediciones:0,traducciones:0,comentarios:0,obras_con_traduccion:0,obras_ya_en_lector_clasico:0};
for(const c of m.corpora){
 const s=JSON.parse(readFileSync(c.archivo,"utf8"));
 ok(s.schema==="vdl-catalogus-federatus-1",c.corpus+": esquema");
 ok(/^[0-9a-f]{40}$/.test(s.commit)&&s.commit===c.commit,c.corpus+": commit de 40 caracteres y coincidente con el manifiesto");
 ok(s.raw===`https://raw.githubusercontent.com/${s.repositorio}/${s.commit}/`,c.corpus+": lectura fijada al commit");
 ok(["A","B","C"].includes(s.fiabilidad),c.corpus+": grado de fiabilidad declarado");
 ok(statSync(c.archivo).size<1.5e6,c.corpus+": ficha liviana (<1,5 MB)");
 let v=0,e=0,t=0,co=0,wt=0,wb=0;
 for(const w of s.works){
  ok(/^urn:cts:[A-Za-z]+:[A-Za-z0-9]+\.[A-Za-z0-9]+$/.test(w.u),"URN de obra bien formada: "+w.u);
  ok(!/tmp/.test(w.u.split(":").pop()),"sin URN provisional: "+w.u);
  ok(!seen.has(w.u),"URN única entre corpus: "+w.u+" ("+seen.get(w.u)+", "+c.corpus+")");seen.set(w.u,c.corpus);
  ok(typeof w.a==="string"&&w.a&&typeof w.t==="string"&&w.t,"autor y título: "+w.u);
  if("o" in w){ok(typeof w.o==="string"&&w.o&&w.o!==w.t,"título original distinto del título de la obra: "+w.u);const g=/[\u0370-\u03ff\u1f00-\u1fff]/.test(w.o);ok(g?w.v.some(x=>x[0]==="e"&&x[2]==="grc"):w.v.some(x=>x[0]==="e"&&/^(lat|la)$/.test(x[2])),"el título original corresponde a la lengua de una edición: "+w.u)}
  ok(Array.isArray(w.v)&&w.v.length>0,"al menos una versión: "+w.u);
  const ids=new Set();
  for(const x of w.v){
   v++;ok(["e","t","c"].includes(x[0]),"tipo de versión: "+w.u);
   ok(/^[A-Za-z0-9_-]+$/.test(x[1])&&!ids.has(x[1]),"identificador de versión único y bien formado: "+w.u+"."+x[1]);ids.add(x[1]);
   ok(typeof x[3]==="string"&&x[3].length<=241,"descripción bibliográfica breve (sin texto de obra): "+w.u+"."+x[1]);
   ok(x.length===4||(x.length===5&&keys.has(x[4])&&x[4]!==c.corpus),"procedencia de versión de otro corpus: "+w.u+"."+x[1]);
   if(x[0]==="e")e++;else if(x[0]==="t")t++;else co++;
  }
  if(w.v.some(x=>x[0]==="t"))wt++;
  if(w.b){wb++;ok(local.has(w.b),"enlace al Lector clásico existente: "+w.b)}
 }
 ok(c.obras===s.works.length&&c.versiones===v&&c.ediciones===e&&c.traducciones===t&&c.comentarios===co&&c.obras_con_traduccion===wt&&c.obras_ya_en_lector_clasico===wb,c.corpus+": cifras del manifiesto = fichas");
 tot.obras+=s.works.length;tot.versiones+=v;tot.ediciones+=e;tot.traducciones+=t;tot.comentarios+=co;tot.obras_con_traduccion+=wt;tot.obras_ya_en_lector_clasico+=wb;
}
for(const k in tot)ok(m.total[k]===tot[k],"total del manifiesto: "+k);
ok(m.obras_nuevas_para_la_bibliotheca===tot.obras-tot.obras_ya_en_lector_clasico,"obras nuevas = obras − ya en el Lector clásico");
const html=readFileSync("catalogus-federatus.html","utf8");
ok(html.includes(tot.obras.toLocaleString("de-DE"))||html.includes(String(tot.obras)),"la página declara el total vigente de obras");
ok(html.includes('id="alcance"')&&html.includes('id="fiabilidad"'),"la página declara alcance, límites y fiabilidad");
ok(readFileSync("lector-cts-federado.html","utf8").includes("assets/catalogus-federatus.js"),"el lector carga su guion");
console.log(`${checks-fail}/${checks} comprobaciones del Catalogus federatus correctas · ${tot.obras} obras, ${tot.versiones} versiones`);
process.exit(fail?1:0);
