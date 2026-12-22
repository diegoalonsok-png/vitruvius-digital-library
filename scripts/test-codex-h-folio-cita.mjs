#!/usr/bin/env node
/* Control de la cita por folio del Codex H: referencia, dirección permanente, SHA-256, archivo en R2,
   canvas IIIF y visor BL; flechas del teclado. Solo enlaces: la página no altera las imágenes. */
import {readFileSync} from "node:fs";
let JSDOM;
try{({JSDOM}=await import(process.env.JSDOM_PATH||"jsdom"))}catch{({JSDOM}=await import("/tmp/jt/node_modules/jsdom/lib/api.js"))}
let fail=0,checks=0;const ok=(c,m,x="")=>{checks++;if(!c){fail++;console.error("✗ "+m+(x?" — "+x:""))}};
const IDX=JSON.parse(readFileSync("images/CODEX_H_HARLEY_2767_ARCHIVO_MAESTRO_NO_BORRAR/indice-folios.json","utf8"));
const M=JSON.parse(readFileSync("data/r2/manifiesto-r2.json","utf8"));
const html=readFileSync("codex-h-folios-local.html","utf8");
ok(html.includes('src="assets/codex-h-folio-cita.js?v=20261222-1"'),"la página carga el script de cita");
const dom=new JSDOM(html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g,""),{url:"https://vitruvius-digital-library.org/codex-h-folios-local.html",runScripts:"outside-only"});
const w=dom.window,d=w.document;let copied="",fetched=[];
Object.defineProperty(w.navigator,"clipboard",{value:{writeText:async t=>{copied=t}},configurable:true});
w.fetch=async u=>{fetched.push(String(u));return String(u).includes("indice-folios.json")?{ok:true,status:200,json:async()=>IDX}:{ok:false,status:404}};
const $=id=>d.getElementById(id);
// Estado del lector como lo deja su propio script: imagen 9 (f.1r)
$("number").value="9";$("label").textContent="Folio: f. 1r";$("prev").disabled=false;$("next").disabled=false;
let clicks=[];$("prev").addEventListener("click",()=>clicks.push("prev"));$("next").addEventListener("click",()=>clicks.push("next"));
w.eval(readFileSync("assets/codex-h-folio-cita.js","utf8"));
await new Promise(r=>setTimeout(r,30));
const box=$("h-folio-cita");ok(box&&!box.hidden,"aparece el panel de cita");
const f=IDX.imagenes[8];ok(f.etiquetaOriginal==="f.1r","la imagen 9 es f.1r");
const t=box.querySelector(".hfc-text").textContent;
ok(t.startsWith("London, British Library, Harley MS 2767 (Vitruvius, De architectura), f. 1r [imagen digital 9 de 341]"),"cita con signatura, folio e imagen",t);
ok(t.includes(f.sha256),"la cita lleva la huella SHA-256 del archivo");
const hrefs=[...box.querySelectorAll("a")].map(a=>a.href);
ok(hrefs.includes("https://vitruvius-digital-library.org/codex-h-folios-local.html?folio=f.%201r"),"dirección permanente del folio",hrefs.join(" "));
const r2=hrefs.find(h=>h.startsWith(M.publico));ok(r2===M.publico+"/images/CODEX_H_HARLEY_2767_ARCHIVO_MAESTRO_NO_BORRAR/H_009_f-1r.jpg","archivo original en R2",r2);
ok(M.items.some(i=>M.publico+"/"+i.ruta===r2&&i.sha256===f.sha256),"el archivo enlazado está en el manifiesto R2 con la misma huella");
ok(hrefs.includes(f.canvasId),"canvas IIIF de la British Library");
ok(hrefs.some(h=>h.startsWith("https://iiif.bl.uk/uv/#?manifest="+IDX.fuenteManifiesto)&&h.endsWith("&cv=8")),"visor BL abierto en el mismo canvas");
ok(d.querySelectorAll("#h-folio-cita img").length===0,"el panel no incrusta imágenes");
ok(fetched.every(u=>u.includes("indice-folios.json")),"solo se lee el índice, no se descargan imágenes");
box.querySelector(".hfc-copy").click();await new Promise(r=>setTimeout(r,10));ok(copied===t,"copiar cita");
// Cambio de folio
$("number").value="10";$("label").textContent="Folio: f. 1v";await new Promise(r=>setTimeout(r,10));
ok(box.querySelector(".hfc-text").textContent.includes("f. 1v [imagen digital 10 de 341]"),"la cita sigue al folio abierto");
// Teclado
d.body.dispatchEvent(new w.KeyboardEvent("keydown",{key:"ArrowRight",bubbles:true}));
d.body.dispatchEvent(new w.KeyboardEvent("keydown",{key:"ArrowLeft",bubbles:true}));
ok(clicks.join()==="next,prev","las flechas pasan de folio",clicks.join());
$("search").dispatchEvent(new w.KeyboardEvent("keydown",{key:"ArrowRight",bubbles:true}));
$("stage").dispatchEvent(new w.KeyboardEvent("keydown",{key:"ArrowLeft",bubbles:true}));
d.body.dispatchEvent(new w.KeyboardEvent("keydown",{key:"ArrowRight",ctrlKey:true,bubbles:true}));
ok(clicks.length===2,"no interfiere con el buscador, la lupa ni los atajos con Ctrl");
$("next").disabled=true;d.body.dispatchEvent(new w.KeyboardEvent("keydown",{key:"ArrowRight",bubbles:true}));ok(clicks.length===2,"respeta el botón desactivado");
ok($("next").getAttribute("aria-keyshortcuts")==="ArrowRight","atajo declarado para lectores de pantalla");
console.log(`codex-h-folio-cita: ${checks-fail}/${checks}`);process.exit(fail?1:0);
