/* Curated historical senses, independent of concordance counts. */
(()=>{
"use strict";
const bridge=document.getElementById("lx-classics-bridge"),q=document.getElementById("lx-q");
if(!bridge||!q)return;
const anchor=bridge.querySelector(".lx-library-status");if(!anchor)return;
const panel=document.createElement("section");panel.id="lx-philosophical-context";panel.hidden=true;panel.setAttribute("aria-label","Historia filosófica del concepto");anchor.before(panel);
const style=document.createElement("style");style.textContent="#lx-philosophical-context{border-block:1px solid #7776;padding:20px 0;margin:16px 0 24px}#lx-philosophical-context[hidden]{display:none!important}#lx-philosophical-context h3{font:500 25px/1.3 var(--lx-text,Georgia,serif);margin:0 0 12px}#lx-philosophical-context .lx-phil-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));gap:16px}#lx-philosophical-context article{border:1px solid #7775;border-radius:18px;padding:20px 22px;min-width:0;background:rgba(128,128,128,.035)}#lx-philosophical-context h4{margin:0 0 4px;font:600 17px/1.4 system-ui}#lx-philosophical-context p{margin:7px 0;font:400 17px/1.65 var(--lx-text,Georgia,serif)}#lx-philosophical-context small,#lx-philosophical-context a{font:400 12px/1.5 system-ui}#lx-philosophical-context a{color:inherit;text-decoration:underline;text-underline-offset:3px}";document.head.append(style);
const el=(tag,text)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;return n};
const norm=s=>String(s||"").trim().replace(/^@/,"").normalize("NFD").replace(/\p{M}/gu,"").toLowerCase().replace(/ς/g,"σ");
let task=null,revision=0,current="";
const locale=()=>{try{return localStorage.getItem("vitruvius-ui-lang")||"en"}catch{return "en"}};
function dataset(){if(!task)task=fetch("data/lexicon/philosophical-context.json?v=20261129-en-v2").then(r=>{if(!r.ok)throw Error("HTTP "+r.status);return r.json()}).then(d=>d.schema==="vitruvia-philosophical-context-v1"&&Array.isArray(d.entries)?d.entries:[]).catch(()=>{task=null;return []});return task}
async function render(raw){
 const key=norm(raw),lang=locale(),cacheKey=key+"|"+lang;if(cacheKey===current)return;current=cacheKey;const token=++revision;panel.hidden=true;panel.replaceChildren();if(!key)return;
 const entries=await dataset();if(token!==revision)return;
 const entry=entries.find(e=>e.aliases?.some(a=>norm(a)===key));if(!entry)return;
 const en=lang!=="es",view=en&&entry.en?entry.en:entry;panel.lang=en?"en":"es";panel.setAttribute("aria-label",en?"Meaning and philosophical tradition":"Significado y tradición filosófica");
 panel.append(el("h3",(en?"Meaning and philosophical tradition · ":"Significado y tradición filosófica · ")+view.title),el("p",view.summary));
 panel.append(el("small",en?"Interpretive summaries with source references; not direct quotations or corpus counts.":"Síntesis interpretativas con referencias a las fuentes; no son citas textuales ni recuentos del corpus."));
 const grid=el("div");grid.className="lx-phil-grid";
 for(const r of entry.readings||[]){const v=en&&r.en?r.en:r;const a=el("article");a.append(el("h4",v.author),el("small",[v.dates,v.period].filter(Boolean).join(" · ")),el("p",v.meaning),el("p",v.reference));grid.append(a)}
 panel.append(grid);panel.hidden=false;
}
q.addEventListener("input",()=>{revision++;current="";panel.hidden=true});
document.getElementById("lx-form")?.addEventListener("submit",()=>void render(q.value));
window.addEventListener("vitruvia:lexicon-search",e=>void render(e.detail?.query||q.value));
bridge.querySelector(".lx-library-actions button")?.addEventListener("click",()=>void render(q.value));
document.addEventListener("vitruvius:language-changed",()=>void render(q.value));
document.getElementById("lx-ui")?.addEventListener("change",()=>void render(q.value));
const initial=new URLSearchParams(location.search).get("q");if(initial)void render(initial);
})();
