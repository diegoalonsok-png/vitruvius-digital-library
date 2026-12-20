/* Registro de validación del Catalogus federatus CTS: descarga una muestra sistemática de obras desde el
   commit fijado de cada repositorio y la analiza con el mismo código del lector federado.
   Uso: npm i --no-save jsdom && node scripts/validate-catalogus-federatus.mjs   (necesita red) */
const {JSDOM}=await import(process.env.JSDOM_PATH||"jsdom");
import {readFileSync,writeFileSync} from "node:fs";
const ROOT=process.cwd()+"/";
const dom=new JSDOM("<!doctype html><body></body>",{runScripts:"outside-only"});const w=dom.window;
w.eval(readFileSync(ROOT+"assets/catalogus-federatus.js","utf8"));
const {parseTEI,filePath}=w.VDLCatalogusFederatus;
const m=JSON.parse(readFileSync(ROOT+"data/catalogus-federatus/manifest.json","utf8"));
// Muestra determinista: cada k-ésima obra de cada corpus (k = obras/15), sin elegir a mano.
const PER=15,results=[];
for(const c of m.corpora){
 const s=JSON.parse(readFileSync(ROOT+c.archivo,"utf8"));const step=Math.max(1,Math.floor(s.works.length/PER));
 const pick=s.works.filter((_,i)=>i%step===0).slice(0,PER);
 for(const wk of pick){
  const v=wk.v.find(x=>x[0]==="e")||wk.v[0];const corp=m.corpora.find(x=>x.corpus===(v[4]||c.corpus));
  const url=corp.raw+filePath(wk.u,v[1]);let r={corpus:c.corpus,urn:wk.u+"."+v[1]};
  try{const res=await fetch(url);r.http=res.status;if(res.ok){const o=parseTEI(await res.text());r.pasajes=o.passages.length;r.citas_canonicas=o.canonical;r.licencia=!!o.head.licence&&/by-sa\/4\.0|Attribution-ShareAlike 4\.0/i.test((o.head.licence.target||"")+" "+o.head.licence.text);r.legible=o.passages.length>0}}
  catch(e){r.error=String(e.message).slice(0,120);r.legible=false}
  results.push(r);
 }
}
const by={};for(const r of results){const b=by[r.corpus]??={muestra:0,legibles:0,con_citas_canonicas:0,con_licencia_cc_by_sa_en_el_archivo:0};b.muestra++;if(r.legible)b.legibles++;if(r.citas_canonicas)b.con_citas_canonicas++;if(r.licencia)b.con_licencia_cc_by_sa_en_el_archivo++}
const out={schema:"vdl-catalogus-federatus-validacion-1",fecha:new Date().toISOString().slice(0,10),metodo:`Muestra sistemática de hasta ${PER} obras por corpus (una de cada k fichas, en el orden del catálogo); se descarga la primera edición de cada obra desde el commit fijado y se analiza con el mismo código del lector (assets/catalogus-federatus.js, parseTEI).`,generador:"scripts/validate-catalogus-federatus.mjs",por_corpus:by,resultados:results};
writeFileSync(ROOT+"data/catalogus-federatus/validacion.json",JSON.stringify(out,null,1));
console.log(JSON.stringify(by));for(const r of results.filter(r=>!r.legible||!r.licencia))console.log(JSON.stringify(r));
