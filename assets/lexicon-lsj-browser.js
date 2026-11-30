/* Alphabetical Greek LSJ reader, integrated in Lexicon; loaded only on demand. */
(()=>{
"use strict";
const front=document.getElementById("lx-dictionary-grc");
const open=document.createElement("button");open.id="lx-open-lsj";open.className="lx-btn";open.type="button";open.setAttribute("aria-haspopup","dialog");
const base=new URL("../data/lexicon/lsj-full/",document.currentScript.src);
const alphabet=[..."αβγδεζηθικλμνξοπρστυφχψω"];
const fold=s=>String(s||"").toLowerCase().normalize("NFD").replace(/\p{M}/gu,"").replace(/ς/g,"σ").trim();
const bucket=s=>[...s].slice(0,2).map(c=>c.codePointAt(0).toString(16)).join("-");
const decode=s=>s.split("-").map(c=>String.fromCodePoint(parseInt(c,16))).join("");
const collator=new Intl.Collator("el",{sensitivity:"base",ignorePunctuation:false});
const compare=(a,b)=>collator.compare(a,b)||(a<b?-1:a>b?1:0);
const strings={
 en:{open:"Greek dictionary · LSJ",title:"Ancient Greek dictionary",prefix:"Alphabetical group",search:"Greek headword or prefix",go:"Find",prev:"Previous",next:"Next",loading:"Loading dictionary…",none:"No entries for this spelling.",error:"Dictionary could not be loaded. Please retry.",close:"Close",article:"Full dictionary article",corpus:"Search in Lexicon",other:"Other signs",entries:"entries",group:"group",hint:"Definitions in the original English edition. Select a letter or enter a Greek headword.",source:"Original source",license:"CC BY-SA 4.0"},
 es:{open:"Diccionario griego · LSJ",title:"Diccionario de griego antiguo",prefix:"Grupo alfabético",search:"Lema griego o inicio de palabra",go:"Buscar",prev:"Anterior",next:"Siguiente",loading:"Cargando diccionario…",none:"No se encontraron entradas para esta grafía.",error:"No se pudo cargar el diccionario. Volvé a intentar.",close:"Cerrar",article:"Artículo completo",corpus:"Buscar en Lexicon",other:"Otros signos",entries:"entradas",group:"grupo",hint:"Definiciones de la edición original en inglés. Elegí una letra o escribí un lema griego.",source:"Fuente original",license:"CC BY-SA 4.0"},
 fr:{open:"Dictionnaire grec · LSJ",title:"Dictionnaire du grec ancien",prefix:"Groupe alphabétique",search:"Lemme grec ou début de mot",go:"Chercher",prev:"Précédent",next:"Suivant",loading:"Chargement du dictionnaire…",none:"Aucune entrée pour cette graphie.",error:"Impossible de charger le dictionnaire. Réessayez.",close:"Fermer",article:"Article complet",corpus:"Chercher dans Lexicon",other:"Autres signes",entries:"entrées",group:"groupe",hint:"Définitions de l'édition originale en anglais. Choisissez une lettre ou saisissez un lemme grec.",source:"Source originale",license:"CC BY-SA 4.0"}
};
const language=()=>{let l;try{l=localStorage.getItem("vitruvius-ui-lang")}catch{}return strings[document.getElementById("lx-ui")?.value]&&document.getElementById("lx-ui")?.value|| (strings[l]?l:"en")};
let t=strings[language()],dialog,manifest,manifestPromise,letter="α",group="",page=0,filter="",rows=[],sequence=0,groups=[],cache=new Map();
const PAGE=25;
const node=(tag,text,attrs={})=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);return e};
const fetchJSON=async name=>{const r=await fetch(new URL(name,base));if(!r.ok)throw Error("HTTP "+r.status);return r.json()};
function getManifest(){if(!manifestPromise)manifestPromise=fetchJSON("manifest.json").then(m=>{if(m.schema!=="vitruvia-lsj-full-v1"||!Array.isArray(m.buckets)||m.entries<110000)throw Error("LSJ manifest");return m}).catch(e=>{manifestPromise=null;throw e});return manifestPromise}
function getShard(name){if(!cache.has(name)){if(cache.size>=4)cache.delete(cache.keys().next().value);cache.set(name,fetchJSON(name+".json").catch(e=>{cache.delete(name);throw e}))}return cache.get(name)}
let ui={};
function build(){
 const css=node("style",null);css.textContent=
 '#lx-open-lsj{display:inline-flex!important;align-items:center;gap:6px;margin:8px 0 0;padding:7px 13px;border:1px solid #7778;border-radius:7px;background:transparent;color:inherit;font:600 13px/1.4 system-ui;cursor:pointer}'+
 '#lx-lsj-browser{box-sizing:border-box;width:min(1000px,94vw);max-height:90vh;padding:0;border:1px solid #7779;border-radius:14px;color:#e5e5e2;background:#151618;font:15px/1.55 system-ui;overflow:auto}'+
 'html[data-theme=light] #lx-lsj-browser{color:#202522;background:#faf9f5}#lx-lsj-browser::backdrop{background:#0008}'+
 '#lx-lsj-browser .lsjb-header{position:sticky;top:0;z-index:2;background:inherit;border-bottom:1px solid #7776;padding:16px 22px;display:flex;gap:12px;align-items:center;justify-content:space-between}'+
 '#lx-lsj-browser h2{margin:0;font:500 clamp(20px,3vw,30px)/1.2 Georgia,serif}#lx-lsj-browser .lsjb-main{padding:16px 22px 22px}'+
 '#lx-lsj-browser button,#lx-lsj-browser select,#lx-lsj-browser input{box-sizing:border-box;color:inherit;background:transparent;border:1px solid #7778;border-radius:6px;padding:7px 10px;font:inherit}'+
 '#lx-lsj-browser select option{color:#222;background:#fff}#lx-lsj-browser button{cursor:pointer}#lx-lsj-browser button:disabled{opacity:.4;cursor:default}#lx-lsj-browser button[aria-pressed=true]{background:#7774;border-color:currentColor}'+
 '#lx-lsj-browser .lsjb-alpha,#lx-lsj-browser .lsjb-controls,#lx-lsj-browser .lsjb-pager{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:12px 0}'+
 '#lx-lsj-browser .lsjb-alpha button{min-width:34px;font:500 19px/1.3 Georgia,serif}#lx-lsj-browser .lsjb-controls input{flex:1;min-width:130px}'+
 '#lx-lsj-browser .lsjb-row{padding:12px 0;border-top:1px solid #7775}#lx-lsj-browser .lsjb-row summary{cursor:pointer}'+
 '#lx-lsj-browser .lsjb-term{font:600 21px/1.35 Georgia,serif;margin-right:12px}#lx-lsj-browser .lsjb-excerpt{font:15px/1.5 Georgia,serif;overflow-wrap:anywhere}'+
 '#lx-lsj-browser .lsjb-text{font:17px/1.65 Georgia,serif;overflow-wrap:anywhere}#lx-lsj-browser a{color:inherit;text-decoration:underline}'+
 '#lx-lsj-browser .lsjb-note{font-size:12px;opacity:.83}#lx-lsj-browser .lsjb-pager{justify-content:space-between}'+
 '@media(max-width:560px){#lx-lsj-browser .lsjb-main,#lx-lsj-browser .lsjb-header{padding:12px}#lx-lsj-browser .lsjb-controls select{max-width:100%}}';
 document.head.append(css);
 dialog=node("dialog",null,{id:"lx-lsj-browser","aria-labelledby":"lsjb-title"});
 const header=node("header",null,{class:"lsjb-header"}),title=node("h2",null,{id:"lsjb-title"}),close=node("button",null,{type:"button"});header.append(title,close);
 const main=node("div",null,{class:"lsjb-main"}),hint=node("p",null,{class:"lsjb-note"}),alpha=node("div",null,{class:"lsjb-alpha"}),controls=node("form",null,{class:"lsjb-controls"});
 const select=node("select"),input=node("input",null,{type:"search",autocomplete:"off",spellcheck:"false",lang:"grc"}),go=node("button",null,{type:"submit"});controls.append(select,input,go);
 const status=node("p",null,{role:"status","aria-live":"polite"}),list=node("div"),pager=node("div",null,{class:"lsjb-pager"}),prev=node("button",null,{type:"button"}),count=node("span"),next=node("button",null,{type:"button"}),credit=node("p",null,{class:"lsjb-note"});
 pager.append(prev,count,next);main.append(hint,alpha,controls,status,list,pager,credit);dialog.append(header,main);document.body.append(dialog);
 ui={title,close,hint,alpha,select,input,go,status,list,pager,prev,count,next,credit};
 close.onclick=()=>dialog.close();
 select.onchange=()=>{group=select.value;filter="";input.value="";page=0;void load()};
 controls.onsubmit=e=>{e.preventDefault();const k=fold(input.value);if(!k){filter="";page=0;void load();return}const match=bucket(k),first=[...k][0];letter=alphabet.includes(first)?first:"other";filter=k;updateGroups();const exact=groups.find(b=>b===match);if(exact)group=exact;else if(k.length===1){group=groups[0]||"";filter=""}else{group="";}select.value=group;page=0;void load()};
 prev.onclick=()=>navigate(-1);next.onclick=()=>navigate(1);
 dialog.addEventListener("close",()=>{++sequence;if(open.isConnected)open.focus();else if(front?.isConnected)front.focus();else document.getElementById("lx-q")?.focus()});
}
function localize(){t=strings[language()];open.textContent=t.open;if(front)front.textContent=t.open;if(!dialog)return;for(const k of ["title","close","hint","go","prev","next"])ui[k].textContent=t[k];ui.input.placeholder=t.search;ui.input.setAttribute("aria-label",t.search);ui.select.setAttribute("aria-label",t.prefix)}
function updateGroups(){
 groups=manifest.buckets.filter(b=>{const f=[...decode(b)][0];return letter==="other"?!alphabet.includes(f):f===letter}).sort((a,b)=>compare(decode(a),decode(b)));
 group=groups.includes(group)?group:groups[0]||"";
 ui.alpha.replaceChildren();for(const l of [...alphabet,"other"]){const b=node("button",l==="other"?t.other:l,{type:"button","aria-pressed":String(letter===l)});b.onclick=()=>{letter=l;group="";filter="";ui.input.value="";page=0;updateGroups();void load()};ui.alpha.append(b)}
 ui.select.replaceChildren(...groups.map(b=>node("option",decode(b),{value:b})));ui.select.value=group;
}
function link(label,href){return node("a",label,{href,target:"_blank",rel:"noopener noreferrer"})}
function render(){
 const start=page*PAGE,end=Math.min(start+PAGE,rows.length);ui.list.replaceChildren();
 for(const e of rows.slice(start,end)){
  const details=node("details",null,{class:"lsjb-row"}),summary=node("summary"),term=node("span",e.head,{class:"lsjb-term",lang:"grc"});
  const raw=String(e.text||"");const excerpt=raw.length>210?raw.slice(0,210).replace(/\s+\S*$/,"")+"…":raw;
  summary.append(term,node("span",excerpt,{class:"lsjb-excerpt",lang:"en"}));
  const text=node("p",raw,{class:"lsjb-text",lang:"en"}),source=node("p",null,{class:"lsjb-note"});
  source.append(link("Logeion","https://logeion.uchicago.edu/"+encodeURIComponent(e.head))," · ",link(t.source,manifest.source+"/blob/"+manifest.revision+"/"+e.file)," · "+e.id," · ",link(t.corpus,"vitruvia-lexicon.html?mode=palabra&lang=grc&q="+encodeURIComponent(e.head)));
  details.append(summary,text,source);ui.list.append(details)
 }
 ui.status.textContent=rows.length?manifest.entries.toLocaleString(language())+" "+t.entries+" · "+t.group+" "+decode(group):t.none;
 ui.count.textContent=rows.length?(start+1)+"–"+end+" / "+rows.length:"0";
 const index=groups.indexOf(group);
 ui.prev.disabled=page===0&&(!!filter||index<=0);ui.next.disabled=end>=rows.length&&(!!filter||index<0||index===groups.length-1);
}
function navigate(delta){
 if(delta<0&&page>0){page--;render();return}
 if(delta>0&&(page+1)*PAGE<rows.length){page++;render();return}
 if(filter)return;
 const i=groups.indexOf(group)+delta;if(i<0||i>=groups.length)return;
 group=groups[i];ui.select.value=group;page=delta<0?-1:0;void load()
}
async function load(){
 const id=++sequence;ui.status.textContent=t.loading;ui.list.replaceChildren();ui.count.textContent="";ui.prev.disabled=ui.next.disabled=true;
 if(!group){rows=[];page=0;render();return}
 try{
  const shard=await getShard(group);if(id!==sequence)return;
  const keys=Object.keys(shard).filter(k=>!filter||k.startsWith(filter)).sort(compare);
  rows=keys.flatMap(k=>Array.isArray(shard[k])?shard[k]:[]);
  if(page<0)page=Math.max(0,Math.ceil(rows.length/PAGE)-1);else page=Math.max(0,Math.min(page,Math.ceil(rows.length/PAGE)-1));
  render();
 }catch(e){if(id===sequence)ui.status.textContent=t.error}
}
async function showDictionary(){
 if(!dialog)build();localize();if(!dialog.open)dialog.showModal();const id=++sequence;ui.status.textContent=t.loading;
 try{manifest=await getManifest();if(id!==sequence)return;ui.credit.replaceChildren(document.createTextNode(manifest.attribution+" "),link(t.license,manifest.license),document.createTextNode(" · "+manifest.transformation));updateGroups();await load()}
 catch(e){if(id===sequence)ui.status.textContent=t.error}
}
open.addEventListener("click",showDictionary);front?.addEventListener("click",showDictionary);
// The approved Explore chip and existing result-card control share one reader.
const entryBox=document.getElementById("lx-entry");
function attachToGreekResult(){
 const heading=entryBox?.querySelector(".lx-entry-head");
 const greek=heading?.querySelector("h2[lang=grc]")||heading?.querySelector("h2[lang=el]");
 if(entryBox?.hidden||!greek){if(open.isConnected)open.remove();return;}
 if(open.parentElement!==heading)heading.append(open);
}
if(entryBox){new MutationObserver(attachToGreekResult).observe(entryBox,{childList:true,subtree:true,attributes:true,attributeFilter:["hidden","lang"]});attachToGreekResult()}
localize();document.getElementById("lx-ui")?.addEventListener("change",()=>setTimeout(localize,0));
// Optional direct link opens the reader, without inserting anything into the front.
function openFromHash(){if(location.hash==="#greek-dictionary")void showDictionary()}
window.addEventListener("hashchange",openFromHash);openFromHash();
})();
