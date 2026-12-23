#!/usr/bin/env node
/** Pruebas del orden por entidad e importancia (assets/vitruvia-entity-order.js).
 *  Run: node scripts/test-vitruvia-entity-order.mjs
 *  Wikidata simulada: no certifica datos en vivo (eso lo hace vitruvia-entity-bank.yml).
 */
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
const code=readFileSync(new URL("../assets/vitruvia-entity-order.js",import.meta.url),"utf8");
const ENT={
 Q5592:{labels:{es:{value:"Miguel Ángel"},en:{value:"Michelangelo"},fr:{value:"Michel-Ange"}},aliases:{en:[{value:"Michelangelo Buonarroti"},{value:"Michelangelo di Lodovico Buonarroti Simoni"}],es:[{value:"Miguel Ángel Buonarroti"}]},descriptions:{es:{value:"pintor, escultor y arquitecto italiano"}},sitelinks:Object.fromEntries(Array.from({length:230},(_,i)=>["w"+i,{}]))},
 Q1:{labels:{es:{value:"Miguel Ángel"}},descriptions:{es:{value:"futbolista español"}},sitelinks:Object.fromEntries(Array.from({length:9},(_,i)=>["w"+i,{}]))},
 Q2:{labels:{es:{value:"Miguel Ángel"}},descriptions:{es:{value:"nombre de pila masculino"}},sitelinks:Object.fromEntries(Array.from({length:25},(_,i)=>["w"+i,{}]))},
 Q3:{labels:{es:{value:"Miguel Ángel"}},descriptions:{es:{value:"pizzería en Buenos Aires"}},sitelinks:{}},
 Q4:{labels:{es:{value:"Miguel Ángel Asturias"}},descriptions:{es:{value:"escritor guatemalteco"}},sitelinks:Object.fromEntries(Array.from({length:100},(_,i)=>["w"+i,{}]))}
};
const listeners={};let fetches=0;
const window={addEventListener:(t,f)=>{listeners[t]=f}};
const context={window,URLSearchParams,AbortController,setTimeout,clearTimeout,console,
 fetch:async url=>{fetches++;const ids=new URL(String(url)).searchParams.get("ids").split("|");return {ok:true,json:async()=>({entities:Object.fromEntries(ids.map(id=>[id,ENT[id]||{missing:""}]))})}}};
vm.runInNewContext(code,context);
const O=window.VitruviaEntityOrder;

// 1) Importancia: entre homónimos exactos gana el más notable; comercios y nombres de pila quedan atrás.
const cands=[["Q3","pizzería en Buenos Aires"],["Q1","futbolista español"],["Q2","nombre de pila masculino"],["Q4","escritor guatemalteco"],["Q5592","pintor, escultor y arquitecto italiano"]]
 .map(([id,description])=>({id,label:id==="Q4"?"Miguel Ángel Asturias":"Miguel Ángel",description}));
const ranked=await O.rankCandidates("Miguel Ángel",cands);
assert.deepEqual(Array.from(ranked,x=>x.id),["Q5592","Q1","Q4","Q2","Q3"],ranked.map(x=>x.id+":"+Math.round(x.importance)).join(" "));
console.log("PASS: importancia:",ranked.map(x=>x.id+" "+Math.round(x.importance)).join(" · "));

// 2) Orden de resultados con la entidad identificada (filas reales de vitruvia.html, 23 dic 2026).
await O.learn({qid:"Q5592",label:"Miguel Ángel",query:"Miguel Ángel"});
const rows=[
 {title:"MIGUEL ÁNGEL",author:"JOSE MARÍA SUBIRACHS SITJAR"},
 {title:"Miguel Ángel Rendón Rojas",author:"Miguel Ángel Rendón Rojas, Gustavo Saldanha"},
 {title:"Miguel Ángel, poeta",author:"Néstor Madrid Malo"},
 {title:"Miguel Ángel Buonarroti",author:"Guillermo Fernández"},
 {title:"Miguel Angel Asturias",author:"Jacque Lafaye"},
 {title:"MIGUEL ANGEL RIOS.",author:"Christopher Stackhouse"},
 {title:"Miguel Ángel Asturias",author:"Luis Cardoza y Aragón"},
 {title:"La bóveda de la Capilla Sixtina",author:"",excerpt:"Fresco de Michelangelo entre 1508 y 1512"}
];
const ordered=O.order(rows,"Miguel Ángel");
assert.ok(ordered&&ordered.length===rows.length,"no se quita ningún resultado");
assert.deepEqual(Array.from(ordered,r=>r.title),["Miguel Ángel Buonarroti","La bóveda de la Capilla Sixtina","MIGUEL ÁNGEL","Miguel Ángel, poeta","Miguel Ángel Rendón Rojas","Miguel Angel Asturias","MIGUEL ANGEL RIOS.","Miguel Ángel Asturias"]);
console.log("PASS: orden coherente con la entidad:",ordered.map(r=>r.title).join(" | "));

// 3) Otra consulta: no se toca el orden.
assert.equal(O.order(rows,"Asturias"),null);
// 4) Sin entidad: no se toca el orden.
await O.learn(null);assert.equal(O.order(rows,"Miguel Ángel"),null);
// 5) Caché: la misma entidad no se vuelve a pedir.
const before=fetches;await O.learn({qid:"Q5592",label:"Miguel Ángel",query:"Miguel Ángel"});assert.equal(fetches,before);
console.log("PASS: sin entidad o con otra consulta el orden no cambia; caché de Wikidata.");
