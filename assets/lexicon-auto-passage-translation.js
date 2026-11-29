/* Lexicon only: automatic reading translation, never an editorial witness. */
(()=>{
"use strict";
const names={en:"English",es:"Castellano",fr:"Français"};
const pending=[];let active=0;
const MAX_ACTIVE=2;
function pump(){
 while(active<MAX_ACTIVE&&pending.length){
  const job=pending.shift();active++;
  Promise.resolve().then(job.run).then(job.resolve,job.reject).finally(()=>{active--;pump()});
 }
}
function schedule(run){return new Promise((resolve,reject)=>{pending.push({run,resolve,reject});pump()})}
// One provider-sized excerpt, centered on the attested match, not the entire locus.
function compact(value,hitStart=0,hitEnd=hitStart){
 const raw=String(value||"");const bytes=s=>new TextEncoder().encode(s).length;
 const startHit=Math.max(0,Math.min(raw.length,hitStart||0));
 const endHit=Math.max(startHit,Math.min(raw.length,hitEnd||startHit));
 let start=Math.max(0,startHit-85),end=Math.min(raw.length,Math.max(endHit+100,startHit+100));
 if(start>0){const m=raw.slice(start,startHit).match(/\s+/u);start=m?start+m.index+m[0].length:startHit}
 if(end<raw.length){const tail=raw.slice(endHit,end);const matches=[...tail.matchAll(/\s+/gu)];end=matches.length?endHit+matches.at(-1).index:endHit}
 while((bytes(raw.slice(start,end))>400||end-start>240)&& (start<startHit||end>endHit)){
  if(end-endHit>startHit-start){const m=[...raw.slice(endHit,end).matchAll(/\s+/gu)].at(-1);end=m?endHit+m.index:endHit}
  else{const m=raw.slice(start,startHit).match(/\s+/u);start=m?start+m.index+m[0].length:startHit}
 }
 return {text:raw.slice(start,end).trim(),start,end,before:start>0,after:end<raw.length};
}

const cache=new Map();
function translate(text,source,target){
 const key=JSON.stringify([source,target,text]);
 if(cache.has(key))return cache.get(key);
 const task=schedule(()=>{
  if(!window.VitruviaInlineTranslation?.translate)throw Error("Translation service unavailable");
  return window.VitruviaInlineTranslation.translate(text,source,target);
 });
 cache.set(key,task);
 task.catch(()=>cache.delete(key));
 if(cache.size>100)cache.delete(cache.keys().next().value);
 return task;
}
function mount(host,{text,source}){
 if(!host||!["la","grc"].includes(source)||!String(text||"").trim())return;
 const original=String(text).trim();
 const el=(tag,content)=>{const node=document.createElement(tag);if(content)node.textContent=content;return node};
 const block=el("section");block.className="lx-auto-passage";
 block.style.cssText="margin:8px 0;padding:6px 0;border-top:1px solid #7775;font:16px/1.5 system-ui,sans-serif";
 const label=el("label","Automatic translation · ");
 const select=el("select");
 select.setAttribute("aria-label","Automatic translation language");
 for(const [value,name] of Object.entries(names)){const option=el("option",name);option.value=value;select.append(option)}
 select.value="en";label.append(select);
 const output=el("p","Translation loading…");output.setAttribute("role","status");output.style.whiteSpace="pre-wrap";
 const note=el("small","Machine translation, not a critical edition. Public source text may be sent to external translation services. Ancient Greek accuracy is limited.");
 note.style.cssText="display:block;opacity:.8;font-size:12px";
 const retry=el("button","Retry");retry.type="button";retry.hidden=true;retry.className="lx-library-button";
 block.append(label,output,note,retry);host.append(block);
 let version=0,started=false;
 async function run(){
  started=true;const token=++version,target=select.value;
  output.lang=target;output.textContent={en:"Translating…",es:"Traduciendo…",fr:"Traduction…"}[target];retry.hidden=true;
  try{
   const result=await translate(original,source,target);
   if(token!==version||!block.isConnected)return;
   output.textContent=result.text;
   note.textContent=[result.provider,"Machine translation; not a critical edition.",result.partial?"Partial translation.":"",source==="grc"?"Ancient Greek may be treated as modern Greek by the provider.":""].filter(Boolean).join(" · ");
  }catch(error){
   if(token!==version||!block.isConnected)return;
   output.textContent={en:"Automatic translation unavailable.",es:"Traducción automática no disponible.",fr:"Traduction automatique indisponible."}[target];retry.hidden=false;
  }
 }
 retry.onclick=()=>void run();
 select.onchange=()=>void run();
 if("IntersectionObserver" in window){
  const observer=new IntersectionObserver(entries=>{
   if(entries.some(e=>e.isIntersecting)){observer.disconnect();if(!started)void run()}
  },{rootMargin:"160px"});
  observer.observe(host);
 }else{queueMicrotask(()=>{if(block.isConnected&&!started)void run()});}
}
window.LexiconAutoPassageTranslation=Object.freeze({mount,compact});
})();