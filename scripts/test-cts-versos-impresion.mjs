#!/usr/bin/env node
/* Control de los versos numerados, de la impresión con cita del Lector federado CTS y del marcado
   Dataset del Catalogus federatus. Sin red y con TEI sintéticos (no es texto de ninguna obra). */
import {readFileSync} from "node:fs";
let JSDOM;
try{({JSDOM}=await import(process.env.JSDOM_PATH||"jsdom"))}catch{({JSDOM}=await import("/tmp/jt/node_modules/jsdom/lib/api.js"))}
let fail=0,checks=0;const ok=(c,m,x="")=>{checks++;if(!c){fail++;console.error("✗ "+m+(x?" — "+x:""))}};
const lines=Array.from({length:12},(_,i)=>`<l n="${i+1}">versus ${i+1} alpha</l>`).join("");
const V=`<?xml version="1.0"?><TEI xmlns="http://www.tei-c.org/ns/1.0"><teiHeader><fileDesc><titleStmt><title>t</title></titleStmt><sourceDesc><p>x</p></sourceDesc></fileDesc></teiHeader><text><body><div type="edition"><div type="textpart" n="1">${lines}</div><div type="textpart" n="2"><p>prosa sine versibus</p></div></div></body></text></TEI>`;
const manifest={corpora:[{corpus:"test",archivo:"x",nombre:"Corpus de prueba",commit:"0123456789abcdef0123456789abcdef01234567",raw:"https://raw.example.org/c/",fuente_web:"https://web.example.org/c/",fiabilidad:"A",licencia:"CC BY-SA 4.0"}]};
const shard={works:[{u:"urn:cts:latinLit:phi9999.phi001",a:"Auctor",t:"Opus",v:[["e","ed-a","lat","A"]]}]};
const html=readFileSync("lector-cts-federado.html","utf8").replace(/<script\b[^>]*src=[^>]*><\/script>/g,"");
const dom=new JSDOM(html,{url:"https://vitruvius-digital-library.org/lector-cts-federado.html?c=test&urn=urn:cts:latinLit:phi9999.phi001&v=ed-a",runScripts:"outside-only"});
const w=dom.window;let printed=0,seen=null;
w.print=()=>{printed++;seen={body:w.document.body.className,marked:[...w.document.querySelectorAll(".fl-a-imprimir")].map(a=>a.id),cites:[...w.document.querySelectorAll(".fl-a-imprimir .fl-cita")].map(c=>c.hidden?"":c.textContent),urls:[...w.document.querySelectorAll(".fl-url-imp")].map(u=>u.textContent)}};
w.fetch=async u=>{u=String(u);const J=x=>({ok:true,status:200,json:async()=>x,headers:{get:()=>null}});
 if(u.includes("manifest.json"))return J(manifest);if(u.includes("test.json"))return J(shard);
 const t=u.includes("ed-a")?V:"";return{ok:!!t,status:t?200:404,text:async()=>t,headers:{get:()=>String(t.length)}}};
w.eval(readFileSync("assets/catalogus-federatus.js","utf8"));
for(let i=0;i<50&&!/pasajes leídos/.test(w.document.getElementById("fl-estado").textContent);i++)await new Promise(r=>setTimeout(r,20));
const d=w.document,F=w.VDLCatalogusFederatus;
// Versos
const r=F.verseHTML("1  a\n2  b\n3  c");ok(r.verse&&(r.html.match(/class="fl-v"/g)||[]).length===3,"tres versos en columna",r.html);
ok(/fl-vn fl-vn5">1</.test(r.html)&&/fl-vn">2</.test(r.html),"se rotula el primer verso y no el segundo",r.html);
ok(/fl-vn fl-vn5">10</.test(F.verseHTML("9  a\n10  b").html),"se rotula cada quinto verso");
ok(/fl-vn fl-vn5">7a</.test(F.verseHTML("6  a\n7a  b").html),"un número con letra siempre se rotula");
ok(!F.verseHTML("prosa sola").verse&&F.verseHTML("a\nb").html==="a<br>b","la prosa se deja como está");
const vs=d.querySelectorAll("#loc-1 .fl-orig .fl-v");ok(vs.length===12,"el pasaje en verso del lector tiene 12 versos",String(vs.length));
const rot=[...d.querySelectorAll("#loc-1 .fl-vn5")].map(x=>x.textContent).join();ok(rot==="1,5,10","rótulos 1, 5 y 10",rot);
ok(d.querySelector("#loc-1 .fl-orig").textContent.includes("12versus 12 alpha"),"el número sigue en el texto");
ok(!d.querySelector("#loc-2 .fl-v"),"la prosa no se dispone en versos");
const todos=d.getElementById("fl-todos");ok(todos,"hay opción para numerar todos los versos");
todos.checked=true;todos.dispatchEvent(new w.Event("change"));ok(d.getElementById("fl-texto").classList.contains("fl-todos-versos"),"la opción muestra todos los números");
// Impresión de un pasaje
d.querySelector("#loc-1 .fl-imp").click();
ok(printed===1&&seen.marked.join()==="loc-1"&&/fl-imprimir-uno/.test(seen.body),"imprime solo el pasaje elegido",JSON.stringify(seen));
ok(seen.cites[0]&&seen.cites[0].includes("Auctor")&&seen.cites[0].includes("1"),"el pasaje impreso lleva su cita",seen.cites[0]);
ok(/^https:\/\/vitruvius-digital-library\.org\/lector-cts-federado\.html\?.*loc=1/.test(seen.urls[0]||""),"y su dirección permanente",seen.urls[0]);
w.dispatchEvent(new w.Event("afterprint"));
ok(!d.querySelector(".fl-a-imprimir,.fl-url-imp")&&d.querySelector("#loc-1 .fl-cita").hidden&&!d.body.classList.contains("fl-imprimiendo"),"la página vuelve a su estado");
// Impresión de la página
d.getElementById("fl-imprimir").click();
ok(printed===2&&seen.marked.length===2&&seen.cites.every(Boolean)&&!/fl-imprimir-uno/.test(seen.body),"imprime la página con la cita de cada pasaje",JSON.stringify(seen));
w.dispatchEvent(new w.Event("afterprint"));
const css=readFileSync("lector-cts-federado.html","utf8");ok(/@media print\{body\.fl-imprimiendo/.test(css),"hay hoja de impresión para el lector");
// Marcado Dataset del Catalogus federatus
const cat=readFileSync("catalogus-federatus.html","utf8");
const ld=JSON.parse(/<script type="application\/ld\+json">(.*?)<\/script>/s.exec(cat)[1]);
const man=JSON.parse(readFileSync("data/catalogus-federatus/manifest.json","utf8"));
ok(ld["@type"]==="DataCatalog"&&Array.isArray(ld.dataset)&&ld.dataset.length===man.corpora.length,"un Dataset por corpus",String(ld.dataset?.length));
for(const [i,c] of man.corpora.entries()){const x=ld.dataset[i]||{};
 ok(x["@type"]==="Dataset"&&x.name&&x.description?.length>=50,"Dataset con nombre y descripción: "+c.corpus);
 ok(x.license==="https://creativecommons.org/licenses/by-sa/4.0/"&&c.licencia==="CC BY-SA 4.0","licencia del corpus: "+c.corpus,x.license);
 ok(x.creator?.name===c.institucion&&x.version===c.commit&&x.isBasedOn.includes(c.commit),"institución y commit: "+c.corpus);
 ok(x.distribution?.contentUrl==="https://vitruvius-digital-library.org/"+c.archivo,"descarga del índice: "+c.corpus);
 ok(x.description.includes(String(c.obras))&&x.description.includes(String(c.versiones)),"cifras tomadas del manifiesto: "+c.corpus);
 ok(x.contributor?.identifier==="https://orcid.org/0009-0004-3527-1588","ORCID del compilador: "+c.corpus);
}
console.log(fail?`${fail} de ${checks} comprobaciones fallaron`:`PASS: versos, impresión con cita y marcado Dataset (${checks} comprobaciones)`);
process.exit(fail?1:0);
