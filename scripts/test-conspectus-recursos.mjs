#!/usr/bin/env node
/* Control del Conspectus codicum: cada sigla con signatura, visores, registro institucional,
   IIIF y, para H, los folios en alta resolución en R2 solo como enlaces (sin tocar imágenes). */
import {readFileSync,existsSync} from "node:fs";
let JSDOM;
try{({JSDOM}=await import(process.env.JSDOM_PATH||"jsdom"))}catch{({JSDOM}=await import("/tmp/jt/node_modules/jsdom/lib/api.js"))}
let fail=0,checks=0;const ok=(c,m,x="")=>{checks++;if(!c){fail++;console.error("✗ "+m+(x?" — "+x:""))}};
const R=JSON.parse(readFileSync("data/apparatus/conspectus-testimoniorum-recursos.json","utf8"));
const A=JSON.parse(readFileSync("data/apparatus/aparato-comparativo.json","utf8"));
const M=JSON.parse(readFileSync("data/r2/manifiesto-r2.json","utf8"));
const IDX=JSON.parse(readFileSync("images/CODEX_H_HARLEY_2767_ARCHIVO_MAESTRO_NO_BORRAR/indice-folios.json","utf8"));
// Datos
ok(JSON.stringify(R.siglas.map(s=>s.sigla))===JSON.stringify(Object.keys(A.testimonios)),"las siglas son las del aparato comparativo, en el mismo orden");
for(const s of R.siglas)ok(s.descripcion===A.testimonios[s.sigla],"la descripción de "+s.sigla+" no se altera");
const H=R.siglas.find(s=>s.sigla==="H");
const hR2=M.items.filter(i=>i.ruta.startsWith("images/CODEX_H_HARLEY_2767_ARCHIVO_MAESTRO_NO_BORRAR/")&&i.ruta.endsWith(".jpg"));
ok(H.r2.imagenes===hR2.length&&H.r2.imagenes===IDX.totalImagenes,"H: número de imágenes igual al manifiesto R2 y al índice",String(H.r2.imagenes));
ok(H.r2.muestra.url.startsWith(M.publico+"/images/CODEX_H_HARLEY_2767_ARCHIVO_MAESTRO_NO_BORRAR/"),"H: el enlace apunta al dominio público de R2",H.r2.muestra.url);
const ruta=H.r2.muestra.url.slice(M.publico.length+1);const item=M.items.find(i=>i.ruta===ruta);
ok(item&&item.sha256===H.r2.muestra.sha256,"H: la huella SHA-256 coincide con el manifiesto R2");
ok(IDX.imagenes.find(i=>"images/CODEX_H_HARLEY_2767_ARCHIVO_MAESTRO_NO_BORRAR/"+i.archivo===ruta)?.sha256===H.r2.muestra.sha256,"H: la huella coincide con el índice de folios");
ok(H.r2.muestra.etiqueta==="f.1r","H: la muestra es f.1r");
ok(existsSync(H.r2.indice),"H: el índice de folios existe");
ok(/sin redimensionar, recortar, recodificar ni reemplazar/.test(R.politicaImagenes),"política de imágenes declarada");
for(const s of R.siglas.filter(s=>!s.consenso)){ok(s.institucional.length>0,s.sigla+": tiene registro institucional");ok(s.datacion,s.sigla+": tiene datación");for(const v of s.visores)ok(existsSync(v.url),s.sigla+": el visor existe",v.url)}
for(const g of ["G","E"])ok(/^https:\/\/diglib\.hab\.de\/mss\/\d+-gud-lat\/manifest$/.test(R.siglas.find(s=>s.sigla===g).iiif||""),g+": manifiesto IIIF de la HAB");
ok(H.iiif===IDX.fuenteManifiesto,"H: manifiesto IIIF de la British Library");
ok(R.siglas.find(s=>s.sigla==="x").consenso===true,"x es sigla de consenso");
for(const s of R.siglas.filter(s=>s.sigla!=="H"))ok(s.r2===null,s.sigla+": no se inventan folios en R2");
// Página
const html=readFileSync("conspectus-testimoniorum.html","utf8");
ok(html.includes("assets/conspectus-testimoniorum.js?v=20261222-3"),"la página carga la versión nueva del script");
ok(/no se redimensionan, recortan ni recodifican/.test(html),"la página declara la política de folios");
const dom=new JSDOM(html.replace(/<script\b[^>]*src=[^>]*><\/script>/g,""),{url:"https://vitruvius-digital-library.org/conspectus-testimoniorum#sigla-H",runScripts:"outside-only"});
const w=dom.window,d=w.document;let copied="";
Object.defineProperty(w.navigator,"clipboard",{value:{writeText:async t=>{copied=t}},configurable:true});
w.fetch=async u=>{u=String(u);const J=x=>({ok:true,status:200,json:async()=>x});if(u.includes("conspectus-testimoniorum-recursos.json"))return J(R);if(u.includes("aparato-comparativo.json"))return J(A);return{ok:false,status:404}};
w.HTMLElement.prototype.scrollIntoView=function(){w.__scrolled=this.id};
w.eval(readFileSync("assets/conspectus-testimoniorum.js","utf8"));
await w.VDLConspectus.ready;
const root=d.getElementById("conspectus-sigla");
ok(root.getAttribute("data-recursos")==="5","se dibujan las cinco siglas");
ok([...root.querySelectorAll("dt")].map(x=>x.id).join()==="sigla-H,sigla-G,sigla-E,sigla-S,sigla-x","cada sigla tiene su ancla");
ok(!/\bnull\b|undefined/.test(root.textContent),"no se filtra null ni undefined en el texto");
const hDD=d.getElementById("sigla-H").nextElementSibling;
const r2a=[...hDD.querySelectorAll("a")].find(a=>a.href===H.r2.muestra.url);
ok(r2a&&r2a.rel==="noopener","H: enlace a f.1r en R2");
ok(hDD.querySelector(".cs-hash").textContent.includes(H.r2.muestra.sha256),"H: muestra la huella SHA-256");
ok(/341 imágenes/.test(hDD.textContent),"H: indica 341 imágenes");
ok([...hDD.querySelectorAll("a")].some(a=>a.getAttribute("href")==="codex-h-doble-folio.html"),"H: enlaza el visor de doble hoja");
ok([...hDD.querySelectorAll("a")].some(a=>a.href===IDX.fuenteManifiesto),"H: enlaza el IIIF de la British Library");
ok(d.querySelectorAll("img").length===0,"la página no incrusta ni reescala imágenes de los folios");
const sDD=d.getElementById("sigla-S").nextElementSibling;ok(/Sin folios propios en R2/.test(sDD.textContent),"S: declara que no hay folios propios");
const xDD=d.getElementById("sigla-x").nextElementSibling;ok(/consenso editorial/.test(xDD.textContent)&&!xDD.querySelector("ul"),"x: nota de consenso sin recursos");
ok(w.__scrolled==="sigla-H","el ancla de la dirección se respeta");
const btn=hDD.querySelector(".cs-cite");btn.click();await new Promise(r=>setTimeout(r,10));
ok(copied.startsWith("H = Londres, British Library, Harley MS 2767")&&copied.endsWith("conspectus-testimoniorum#sigla-H"),"copiar referencia con ancla",copied);
ok(btn.getAttribute("aria-label")&&btn.type==="button","el botón es accesible");
const ld=JSON.parse(d.getElementById("conspectus-sigla-ld").textContent);
ok(ld["@type"]==="ItemList"&&ld.itemListElement.length===4,"JSON-LD con los cuatro manuscritos");
ok(ld.itemListElement[0].item.associatedMedia.sha256===H.r2.muestra.sha256,"JSON-LD: H con su imagen en R2 y huella");
// Respaldo si falta el archivo nuevo
const dom2=new JSDOM(html.replace(/<script\b[^>]*src=[^>]*><\/script>/g,""),{url:"https://vitruvius-digital-library.org/conspectus-testimoniorum",runScripts:"outside-only"});
dom2.window.fetch=async u=>String(u).includes("aparato-comparativo")?{ok:true,status:200,json:async()=>A}:{ok:false,status:404};
dom2.window.eval(readFileSync("assets/conspectus-testimoniorum.js","utf8"));await dom2.window.VDLConspectus.ready;
ok(dom2.window.document.querySelectorAll("#conspectus-sigla dt").length===5,"respaldo: se listan las siglas del aparato");
console.log(`conspectus-recursos: ${checks-fail}/${checks}`);process.exit(fail?1:0);
