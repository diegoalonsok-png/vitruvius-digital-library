#!/usr/bin/env node
/* Control de las citas del Lector federado CTS (assets/catalogus-federatus.js).
   Monta lector-cts-federado.html en jsdom con un TEI de prueba sintético (no es texto de ninguna obra:
   AGENTS.md prohíbe guardar textos en GitHub) y comprueba, sin red:
   - que la edición impresa se lee del sourceDesc del TEI y no se completa por conjetura;
   - que los cuatro estilos llevan autor, obra, locus, URN CTS del pasaje y el repositorio;
   - que BibTeX, RIS y CSL-JSON son válidos y llevan la URN y el commit fijado;
   - que un TEI sin unidades citables no produce una URN de pasaje falsa.
   Con TEI_FILE=/ruta.xml se prueba además un archivo real descargado aparte (no se guarda). */
import {readFileSync} from "node:fs";
let JSDOM;
try{({JSDOM}=await import(process.env.JSDOM_PATH||"jsdom"))}catch{({JSDOM}=await import("/tmp/jt/node_modules/jsdom/lib/api.js"))}
let fail=0,checks=0;
const ok=(c,msg,extra="")=>{checks++;if(!c){fail++;console.error("✗ "+msg+(extra?" — "+extra:""))}};

const TEI=(cited=true)=>`<?xml version="1.0" encoding="UTF-8"?>
<TEI xmlns="http://www.tei-c.org/ns/1.0"><teiHeader><fileDesc><titleStmt><title>Prueba</title></titleStmt>
<publicationStmt><availability><licence target="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</licence></availability></publicationStmt>
<sourceDesc><biblStruct><monogr><author>Auctor Probationis</author><title xml:lang="lat">Opus Probationis</title><editor>Fridericus Exemplum</editor><editor role="translator">Maria Versio</editor>
<imprint><pubPlace>Lipsiae</pubPlace><publisher>In aedibus Probationis</publisher><date>1912</date></imprint></monogr>
<series><title>Bibliotheca Probationis</title></series><ref target="https://archive.org/details/exemplum00test">Internet Archive</ref></biblStruct></sourceDesc></fileDesc></teiHeader>
<text><body><div type="edition" n="urn:cts:latinLit:phi9999.phi001.test-lat1" xml:lang="lat">${cited?
`<div type="textpart" subtype="book" n="1"><div type="textpart" subtype="chapter" n="1"><p>alpha beta gamma</p></div><div type="textpart" subtype="chapter" n="2"><p>delta epsilon</p></div></div>`:
`<p>alpha beta gamma</p><p>delta epsilon</p>`}</div></body></text></TEI>`;

const manifest={corpora:[{corpus:"test",archivo:"x",nombre:"Corpus de prueba",commit:"0123456789abcdef0123456789abcdef01234567",raw:"https://raw.example.org/c/",fuente_web:"https://web.example.org/c/",fiabilidad:"A",licencia:"CC BY-SA 4.0"}]};
const shard={works:[{u:"urn:cts:latinLit:phi9999.phi001",a:"Auctor",t:"Opus probationis",v:[["e","test-lat1","lat","Descripción del inventario"]]}]};

async function mount(tei){
 const html=readFileSync("lector-cts-federado.html","utf8").replace(/<script\b[^>]*src=[^>]*><\/script>/g,"");
 const dom=new JSDOM(html,{url:"https://vitruvius-digital-library.org/lector-cts-federado.html?c=test&urn=urn:cts:latinLit:phi9999.phi001&v=test-lat1&t=0",runScripts:"outside-only",pretendToBeVisual:true});
 const w=dom.window;const downloads=[];
 w.fetch=async u=>{u=String(u);
  if(u.includes("manifest.json"))return{ok:true,status:200,json:async()=>manifest,headers:{get:()=>null}};
  if(u.includes("test.json"))return{ok:true,status:200,json:async()=>shard,headers:{get:()=>null}};
  if(u.startsWith("https://raw.example.org/"))return{ok:true,status:200,text:async()=>tei,headers:{get:()=>String(tei.length)}};
  return{ok:false,status:404,headers:{get:()=>null}}};
 w.Blob=class{constructor(parts){this.t=parts.join("")}};w.URL.createObjectURL=b=>{downloads.push(b);return "blob:x"};w.URL.revokeObjectURL=()=>{};
 w.HTMLAnchorElement.prototype.click=function(){downloads.push(this.download)};
 Object.defineProperty(w.navigator,"clipboard",{value:{writeText:async()=>{}},configurable:true});
 w.eval(readFileSync("assets/catalogus-federatus.js","utf8"));
 for(let i=0;i<50&&!/pasajes leídos/.test(w.document.getElementById("fl-estado").textContent);i++)await new Promise(r=>setTimeout(r,20));
 return{w,d:w.document,downloads};
}
const blobText=async b=>b.t;

/* 1. TEI con unidades citables */
{const {w,d,downloads}=await mount(TEI(true));
 const ficha=d.getElementById("fl-ficha").textContent;
 ok(/Edición impresa de base/.test(ficha),"la ficha muestra la edición impresa");
 ok(/ed\. Fridericus Exemplum/.test(ficha)&&/trad\. Maria Versio/.test(ficha),"editor y traductor tomados del TEI",ficha);
 ok(/Lipsiae: In aedibus Probationis, 1912/.test(ficha),"pie de imprenta del TEI");
 ok(!!d.querySelector('#fl-ficha a[href="https://archive.org/details/exemplum00test"]'),"enlace al facsímil de la edición impresa");
 ok(!!d.querySelector('#fl-ficha a[href^="https://raw.example.org/"]'),"enlace al XML del commit fijado");
 const sel=d.getElementById("fl-estilo");
 ok(sel&&[...sel.options].map(o=>o.value).join()==="clasica,chicago,mla,apa","cuatro estilos de cita");
 const F=w.VDLCatalogusFederatus;
 const art=d.getElementById("loc-1.2");ok(!!art,"pasaje 1.2 presente");
 for(const st of ["clasica","chicago","mla","apa"]){
  sel.value=st;sel.dispatchEvent(new w.Event("change"));
  art.querySelector(".fl-citar").click();await new Promise(r=>setTimeout(r,10));
  const c=art.querySelector(".fl-cita").textContent;
  ok(c.includes("urn:cts:latinLit:phi9999.phi001.test-lat1:1.2"),st+": URN CTS del pasaje",c);
  ok(c.includes("Auctor")&&c.includes("Opus probationis"),st+": autor y obra",c);
  ok(c.includes("Corpus de prueba"),st+": repositorio de origen",c);
  ok(/1912/.test(c),st+": año de la edición impresa",c);
  ok(/Exemplum/.test(c),st+": editor de la edición impresa",c);
  const wc=d.getElementById("fl-cita-obra").textContent;ok(wc.includes("test-lat1")&&!wc.includes(":1.2"),st+": cita de la versión sin locus",wc);
 }
 d.getElementById("fl-bib").click();d.getElementById("fl-risobra").click();d.getElementById("fl-csl").click();art.querySelector(".fl-ris").click();
 const blobs=downloads.filter(x=>typeof x!=="string"),names=downloads.filter(x=>typeof x==="string");
 ok(names.join()==="phi9999.phi001.test-lat1.bib,phi9999.phi001.test-lat1.ris,phi9999.phi001.test-lat1.json,phi9999.phi001.test-lat1_1.2.ris","nombres de archivo de exportación",names.join());
 const [bib,risW,csl,risP]=await Promise.all(blobs.map(blobText));
 ok(/^@book\{phi9999_phi001_test_lat1,/.test(bib)&&/editor = \{Fridericus Exemplum\}/.test(bib)&&/translator = \{Maria Versio\}/.test(bib)&&/year = \{1912\}/.test(bib)&&/commit 0123456789abcdef/.test(bib),"BibTeX con editor, traductor, año y commit",bib);
 ok((bib.match(/\{/g)||[]).length===(bib.match(/\}/g)||[]).length,"BibTeX con llaves balanceadas");
 ok(/^TY  - BOOK\r\n/.test(risW)&&/\r\nED  - Fridericus Exemplum\r\n/.test(risW)&&/\r\nER  - \r\n$/.test(risW),"RIS de la versión bien formado",risW);
 ok(/urn:cts:latinLit:phi9999\.phi001\.test-lat1:1\.2/.test(risP),"RIS del pasaje con URN del pasaje");
 let item=null;try{item=JSON.parse(csl)[0]}catch(e){}
 ok(item&&item.type==="book"&&item.editor?.[0]?.family==="Exemplum"&&item.issued?.["date-parts"]?.[0]?.[0]===1912&&item["publisher-place"]==="Lipsiae"&&/commit 0123/.test(item.note),"CSL-JSON válido con editor, año y lugar",csl);
 ok(item&&item["collection-title"]==="Bibliotheca Probationis","CSL-JSON con la serie");
}

/* 2. TEI sin unidades citables: no hay URN de pasaje inventada */
{const {d}=await mount(TEI(false));
 const art=d.getElementById("loc-§1");ok(!!art,"pasaje §1 presente");
 art.querySelector(".fl-citar").click();await new Promise(r=>setTimeout(r,10));
 const c=art.querySelector(".fl-cita").textContent;
 ok(!/test-lat1:§/.test(c)&&/segmentación del visor/.test(c),"sin URN de pasaje falsa y con advertencia",c);
}

/* 3. TEI sin edición impresa declarada: la cita la omite */
{const {d}=await mount(TEI(true).replace(/<sourceDesc>[\s\S]*<\/sourceDesc>/,"<sourceDesc><p>Texto nacido digital.</p></sourceDesc>"));
 ok(!/Edición impresa de base/.test(d.getElementById("fl-ficha").textContent),"sin edición impresa no se muestra la fila");
 const c=d.getElementById("fl-cita-obra").textContent;ok(!/ed\.|1912/.test(c),"la cita no completa datos por conjetura",c);
}

/* 4. Opcional: un TEI real descargado aparte */
if(process.env.TEI_FILE){
 const {w}=await mount(TEI(true));
 const F=w.VDLCatalogusFederatus;const o=F.parseTEI(readFileSync(process.env.TEI_FILE,"utf8"));
 console.log(JSON.stringify(o.head.printed),o.passages.length);
 ok(o.head.printed&&o.head.printed.title,"TEI real: edición impresa leída");
}
console.log(fail?`${fail} de ${checks} comprobaciones fallaron`:`PASS: citas del Lector federado CTS (${checks} comprobaciones)`);
process.exit(fail?1:0);
