/* Lightweight semantic relevance model trained in PyTorch CPU on synthetic
 * preferences (2560 train / 640 holdout). Browser inference, no network,
 * no user query retention, no generative assertions. Not a live benchmark. */
(()=>{"use strict";
const W=[3.591265916824341,0.766498327255249,2.7830448150634766,6.826137065887451,1.8336180448532104,1.4881283044815063,-0.21374540030956268,3.9281675815582275,-0.17113633453845978,0.2774456739425659,-3.707343816757202],B=-5.950647830963135;
const norm=s=>String(s||"").normalize("NFD").replace(/\p{M}/gu,"").toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim();
const stop=new Set("de del la las los el un una que con por para como cual quien sobre donde es en a y o the of or and to in le des les sur du et what who was is read leer lire libros books livres works obras oeuvre oeuvres biografia biography bibliografia bibliography".split(" "));
const toks=s=>[...new Set(norm(s).split(" ").filter(x=>x.length>=2&&!stop.has(x)))];
const groups=[
"symmetria simetria symmetry symetrie συμμετρια","decor decoro propriety convenance","eurythmia euritmia eurythmy eurythmie","proportio proporcion proportion αναλογια","firmitas solidez durability solidite","utilitas utilidad utility utilite","venustas belleza beauty beaute","architectura arquitectura architecture architettura","domus casa house maison","templum aedes templo temple","columna columnae columna column colonne","urbs civitas ciudad city ville polis","aquaeductus aquaeductus acueducto aqueduct aqueduc","theatrum teatro theater theatre","logos λογος","philosophia filosofia philosophy philosophie","manuscrito manuscript codex codice manuscrit","vitruvio vitruvius vitruve","homer homero homere homerus","platon plato","aristoteles aristotle aristote","cicero ciceron","lucretius lucrecio lucrece","agustin augustine augustin augustinus","akhenaton akhenaten akenaton ajenaton","tutankamon tutankhamun tutankhamon","julio cesar julius caesar jules cesar","constantino constantine constantin","novela novel roman","musica music musique","pelicula film movie cinema","pintura painting peinture","escultura sculpture","astronomia astronomy astronomie","matematica mathematics mathematiques","medicina medicine","biologia biology biologie","ingenieria engineering ingenierie"
].map(x=>new Set(toks(x)));
const has=(s,t)=>(" "+s+" ").includes(" "+t+" ");
const coverage=(q,field)=>q.length?q.filter(t=>has(field,t)).length/q.length:0;
function prepare(query){const raw=norm(query),q=toks(query),concepts=groups.filter(g=>q.some(t=>g.has(t)));return{raw,q,concepts,reading:/\b(lee|leer|lectura|read|reading|lire|lecture|texto completo|full text|texte integral)\b/.test(raw)}}
function readable(row){return !!(row.localReader?.verified||row.localViewer||row.readable||row.links?.some(x=>/^(?:corpus|documents)\//.test(x.url||""))||/^(?:lector-bilingue|classics-text-reader)\.html(?:\?|$)/.test(row.link||""))}
function score(p,row){
 if(!p.q.length||!row?.title)return 0;
 const title=norm(row.title),author=norm(row.author),all=norm([row.title,row.author,row.entityCanonical,row.excerpt,row.latin,row.translation,...(row.aliases||[])].join(" ").slice(0,12000));
 const semantic=p.concepts.length?p.concepts.filter(g=>[...g].some(t=>has(all,t))).length/p.concepts.length:0;
 const authorSemantic=p.concepts.length?p.concepts.filter(g=>[...g].some(t=>has(author,t))).length/p.concepts.length:0;
 const rd=Number(readable(row)),ri=Number(p.reading);
 const f=[Number(title===p.raw),coverage(p.q,title),Math.max(coverage(p.q,author),authorSemantic),semantic,coverage(p.q,all),Number(has(all,p.q.join(" "))),rd,Number(!!(row.wikidataId&&(row.preferredWiki||row.preferredAuthority))),ri,rd*ri,Number(/\b(restaurant|restaurante|pizzeria|hotel)\b/.test(title)&&!(/\b(restaurant|restaurante|pizzeria|hotel)\b/.test(p.raw)))];
 const z=f.reduce((s,v,i)=>s+W[i]*v,B);
 return 1/(1+Math.exp(-z));
}
function boost(p,row){if(!p.q.length||!row?.title)return 0;return Math.round((score(p,row)-.5)*360)}
window.VitruviaTorchRank={prepare,score,boost,readable,version:"torch-linear-semantic-v1"};
const host=document.getElementById("vr-direct-classics-links");if(!host)return;
let current="",lastRows=[],lastSignature="";
const labels={en:["Read the work","Read De architectura · Latin and translation","Read original text","Browse work in Bibliotheca"],es:["Leer la obra","Leer De architectura · latín y traducción","Leer texto original","Consultar obra en Bibliotheca"],fr:["Lire l’œuvre","Lire De architectura · latin et traduction","Lire le texte original","Consulter l’œuvre dans Bibliotheca"]};
function renderLinks(){
 const lang=document.documentElement.lang||"en",L=labels[lang]||labels.en;
 const subject=norm(window.VitruviaEntityResolver?.subject(current)||current);
 const out=[],seen=new Set();
 const add=(title,href)=>{if(!href||seen.has(href)||!/^(?:lector-bilingue\.html|classics-text-reader\.html|bibliotheca-graeca-latina\.html|corpus\/|documents\/)[^\s]*$/i.test(href))return;seen.add(href);out.push({title,href})};
 if(/^(?:vitruvio|vitruvius|vitruve|marco vitruvio polion|marcus vitruvius pollio|de architectura|los diez libros de arquitectura|the ten books on architecture)$/.test(subject)){
  add(L[1],"lector-bilingue.html?edition="+({es:"recensio-es",en:"theory-en",fr:"recensio-fr"}[lang]||"theory-en"));
 }
 for(const row of lastRows){
  if(row.type!=="book"||!row.workId||!row.curatedAcademic&&row.source!=="Bibliotheca Graeca et Latina")continue;
  const names=[row.title,row.author,...(row.aliases||[])].map(norm);
  if(!names.some(n=>n===subject||n.startsWith(subject+" ")&&subject.length>=5))continue;
  for(const reading of row.originalReadings||[])add(L[2]+" · "+row.title,reading.url);
  for(const v of row.links||[])if(/^(?:corpus\/|lector-bilingue\.html|classics-text-reader\.html)/.test(v.url||""))add(v.label||L[2],v.url);
 }
 const items=out.slice(0,6),sig=JSON.stringify([lang,items]);if(sig===lastSignature)return;lastSignature=sig;host.replaceChildren();host.hidden=!items.length;
 if(!items.length)return;const h=document.createElement("strong");h.textContent=L[0];host.append(h);
 for(const item of items){const a=document.createElement("a");a.href=item.href;a.textContent=item.title;host.append(a)}
}
window.addEventListener("vitruvia:search",e=>{current=e.detail?.query||"";lastRows=[];renderLinks()});
window.addEventListener("vitruvia:results",e=>{if(e.detail?.query!==current)return;lastRows=e.detail?.rows||[];renderLinks()});
window.addEventListener("vitruvia:clear",()=>{current="";lastRows=[];renderLinks()});
new MutationObserver(renderLinks).observe(document.documentElement,{attributes:true,attributeFilter:["lang"]});

})();
