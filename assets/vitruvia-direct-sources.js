/* Independent sourced web results: no neural model or scholarly catalogue prerequisite. */
(()=>{
"use strict";
const $=id=>document.getElementById(id);
const panel=$("vitruvia-direct-sources"),form=$("search-form"),input=$("query");
if(!panel||!form||!input)return;
let active=null,sequence=0;
const L=(en,es,fr)=>document.documentElement.lang==="fr"?fr:document.documentElement.lang==="es"?es:en;
const element=(tag,value)=>{const n=document.createElement(tag);if(value!==undefined)n.textContent=value;return n;};
function eligible(query,mode){
 const q=query.normalize("NFD").replace(/\p{M}/gu,"").trim().toLowerCase();
 return q.length>0&&q.length<=400&&["all","external","wiki"].includes(mode)&&
 !/[\u0370-\u03ff\u1f00-\u1fff]/.test(query)&&
 !/^(?:leer|abrir|read|open|lire|traducir|translate)\b/.test(q)&&
 !/^(?:[ivx]+|\d+)[.,:/]\d+/i.test(q)&&
 !/\b(?:codex|harley|harleianus|locus|loci|praefatio|prefacio|manuscri\w*|lemma|lema|lexicon|kwic|cotejo|aparato critico|etimologia|declinacion|krohn|cesariano|firmitas|utilitas|venustas|symmetria)\b/.test(q)&&
 !/\b(?:libro|book|livre|liber)\s+(?:[ivx]+|\d+)\b/.test(q);
}
function clean(raw){try{const u=new URL(raw);return /^https?:$/.test(u.protocol)&&!u.username&&!u.password?u:null}catch{return null}}
function clear(){sequence++;active?.controller.abort();active=null;panel.hidden=true;panel.replaceChildren();}
async function run(query){
 const mode=document.querySelector('button.tab[aria-pressed="true"]')?.dataset.mode||"all";
 if(!eligible(query,mode)||$("search-privacy")?.getAttribute("aria-pressed")==="true"){clear();return}
 const key=mode+"\n"+query+"\n"+document.documentElement.lang;
 if(active?.key===key)return;
 clear();const id=sequence,controller=new AbortController();active={key,controller};
 const valid=()=>id===sequence&&!controller.signal.aborted;
 const title=element("h2",L("Web sources","Fuentes de Internet","Sources du Web"));
 const status=element("p",L("Searching…","Buscando…","Recherche…"));status.setAttribute("role","status");
 panel.append(title,status);panel.hidden=false;
 const timer=setTimeout(()=>controller.abort(),5800);
 try{
  const response=await fetch("/api/web-search",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({q:query,lang:document.documentElement.lang}),credentials:"omit",cache:"no-store",referrerPolicy:"no-referrer",signal:controller.signal});
  if(!response.ok)throw Error("unavailable");
  const data=await response.json();if(!valid())return;
  const seen=new Set(),rows=(Array.isArray(data.results)?data.results:[]).flatMap(r=>{
   const url=clean(r?.url);if(!url||!r.title||seen.has(url.href))return [];
   if(mode==="wiki"&&!/(^|\.)wikipedia\.org$/i.test(url.hostname))return [];
   seen.add(url.href);return [{url,title:String(r.title).slice(0,280),excerpt:String(r.content||"").slice(0,850),source:String(r.source||url.hostname).slice(0,90)}];
  }).slice(0,12);
  status.textContent=rows.length?rows.length+L(" results · verified links to returned sources"," resultados · enlaces a las fuentes recuperadas"," résultats · liens vers les sources récupérées"):L("No close web results; consult the library below.","Sin resultados web cercanos; consultá la biblioteca debajo.","Aucun résultat proche ; consultez la bibliothèque.");
  const list=element("div");list.className="direct-source-list";
  for(const r of rows){const article=element("article"),a=element("a",r.title);
   a.href=r.url.href;a.target="_blank";a.rel="noopener noreferrer";a.referrerPolicy="no-referrer";
   article.append(element("small",r.source+" · "+r.url.hostname),a);
   if(r.excerpt)article.append(element("p",r.excerpt));list.append(article);}
  panel.append(list);
 }catch{if(id===sequence)status.textContent=L("Web source unavailable. Academic results remain independent.","La fuente web no respondió. Los resultados académicos siguen siendo independientes.","Source Web indisponible. Les résultats académiques restent indépendants.")}
 finally{clearTimeout(timer)}
}
form.addEventListener("submit",()=>{clear();void run(input.value.trim())},true);
window.addEventListener("vitruvia:search",e=>{void run(String(e.detail?.originalQuery||e.detail?.query||input.value).trim())});
window.addEventListener("vitruvia:clear",clear);
$("search-privacy")?.addEventListener("click",clear);
for(const id of ["clear-search","clear-all","vitruvia-erase-session"])$(id)?.addEventListener("click",clear);
window.addEventListener("pagehide",clear);
})();