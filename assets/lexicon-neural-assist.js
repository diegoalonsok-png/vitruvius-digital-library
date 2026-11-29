/* Independent, optional conceptual suggestions. No remote query transmission. */
(()=>{
"use strict";
const input=document.getElementById("lx-q"),form=document.getElementById("lx-form");
if(!input||!form)return;
const norm=s=>String(s||"").toLowerCase().normalize("NFD").replace(/\p{M}/gu,"").replace(/ς/g,"σ").trim().replace(/\s+/gu," ");
const el=(tag,text)=>{const n=document.createElement(tag);if(text)n.textContent=text;return n};
const panel=el("section");panel.id="lx-neural-assist";panel.hidden=true;
panel.style.cssText="margin:12px 0;padding:10px 14px;border:1px solid #8885;border-radius:8px;font:14px/1.55 system-ui;color:inherit";
form.insertAdjacentElement("afterend",panel);
let task,conceptTask,serial=0,last="";
const read=(path)=>fetch(path,{credentials:"same-origin"}).then(r=>{if(!r.ok)throw Error("Unavailable");return r.json()});
function valid(m){return m?.schema==="lexicon-neural-v1"&&m.dim===256&&Array.isArray(m.labels)&&m.labels.length>=3&&m.labels.length<=3000&&m.weights?.length===m.labels.length&&m.bias?.length===m.labels.length&&m.weights.every(r=>Array.isArray(r)&&r.length===256&&r.every(Number.isFinite))&&m.bias.every(Number.isFinite)}
function model(){return task??=(read("data/lexicon/neural-model.json").then(m=>valid(m)?m:null).catch(()=>null))}
function concepts(){return conceptTask??=read("data/lexicon/conceptus.json").then(j=>Array.isArray(j.concepts)?j.concepts:[]).catch(()=>[])}
function bucket(s){let h=2166136261;for(const ch of s)h=Math.imul(h^ch.codePointAt(0),16777619)>>>0;return h%256}
function features(s){const a=Array.from("^"+norm(s)+"$"),v=new Float64Array(256);for(const n of [2,3,4])for(let i=0;i+n<=a.length;i++)v[bucket(a.slice(i,i+n).join(""))]++;const mag=Math.sqrt(v.reduce((sum,x)=>sum+x*x,0))||1;return v.map(x=>x/mag)}
function infer(m,q){const v=features(q),scores=m.weights.map((row,i)=>row.reduce((s,x,j)=>s+x*v[j],m.bias[i]));const max=Math.max(...scores),sum=scores.reduce((s,x)=>s+Math.exp(x-max),0);return scores.map((x,i)=>({concept:m.labels[i],score:Math.exp(x-max)/sum})).sort((a,b)=>b.score-a.score)}
// Recognize only bounded, explicit query templates. Never treat extracted words as evidence.
function analyzeQuery(value){
 const q=String(value||"").normalize("NFC").trim().replace(/^[¿¡]+|[?!.]+$/gu,"").trim();
 const word="[\\p{L}\\p{M}][\\p{L}\\p{M}’'-]{0,79}";
 const compare=new RegExp("^(?:qu[eé] relaci[oó]n (?:existe|hay) entre|qu[eé] diferencias? (?:existen?|hay) entre|diferencias? entre|comparar|compare|difference between|relationship between|diff[eé]rences? entre|comparer)\\s+(?:la palabra |le mot |the word )?("+word+")\\s+(?:latina? |griega? )?(?:y|and|et|con|with|versus|vs\\.?)\\s+(?:la palabra |the word |le mot )?("+word+")(?:\\s+(?:en|in|chez|dans)\\s+(.{1,80}))?$","iu");
 const m=q.match(compare);
 if(m)return {intent:"compare",terms:[m[1],m[2]],context:m[3]||""};
 const define=new RegExp("^(?:cu[aá]l es el significado (?:latino |griego )?de|qu[eé] significa|significado de|meaning of|what does|what is the meaning of|que signifie|quel est le sens de)\\s+(?:la palabra |el t[eé]rmino |the word |le mot |du mot )?("+word+")(?:\\s+mean)?$","iu");
 const d=q.match(define);if(d)return {intent:"define",terms:[d[1]],context:""};
 if(new RegExp("^"+word+"$","u").test(q))return {intent:"word",terms:[q],context:""};
 return {intent:"unknown",terms:[],context:""};
}
const storageKey="vdl-lexicon-neural-feedback-v1";
function getFeedback(){try{return JSON.parse(localStorage.getItem(storageKey)||"[]")}catch{return []}}
function remember(q,id){try{if(!/^[\p{L}\p{M}]+(?: [\p{L}\p{M}]+){0,3}$/u.test(q)||q.length>80)return;const rows=getFeedback().filter(x=>x.term!==q||x.concept!==id);rows.push({term:q,concept:id,reviewed:false});localStorage.setItem(storageKey,JSON.stringify(rows.slice(-200)))}catch{}}
function exportFeedback(){const blob=new Blob([JSON.stringify({schema:"lexicon-neural-feedback-v1",entries:getFeedback()},null,2)],{type:"application/json"});const url=URL.createObjectURL(blob),a=el("a");a.href=url;a.download="lexicon-feedback-review.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
const aliases=c=>[...(c.la||[]),...(c.grc||[]),...Object.values(c.modern||{}).flat()];
function button(word,concept,q,consent){const b=el("button",word);b.type="button";b.className="lx-library-button";b.style.margin="3px";b.onclick=()=>{if(consent.checked)remember(q,concept.id);input.value=word;input.dispatchEvent(new Event("input",{bubbles:true}));form.requestSubmit()};return b}
async function run(value){
 const q=String(value||"").trim(),key=norm(q);if(key===last)return;last=key;const version=++serial;panel.hidden=true;panel.replaceChildren();
 if(!key||q.length>220)return;
 const parsed=analyzeQuery(q);
 if(["compare","define"].includes(parsed.intent)){
  const heading=el("strong",parsed.intent==="compare"?"Compare concepts · separate verified searches":"Lexical question · suggested search");
  panel.append(heading,el("p","Open each term in Lexicon to inspect real passages. This is query assistance, not a generated scholarly answer."));
  if(parsed.context)panel.append(el("small","Requested context: "+parsed.context+" · apply author/work filters to the results."));
  for(const term of parsed.terms){
   const a=el("a",term);const url=new URL(location.href);url.searchParams.set("q",term);url.searchParams.set("mode","palabra");a.href=url.href;a.target=parsed.intent==="compare"?"_blank":"_self";a.rel="noopener";a.style.cssText="display:inline-block;margin:4px 12px 4px 0;font-weight:600;color:inherit";panel.append(a);
  }
  panel.hidden=false;return;
 }
 if(parsed.intent!=="word"&&!/^\p{L}[\p{L}\p{M}\s'’\-]*$/u.test(q))return;
 const cs=await concepts();if(version!==serial)return;
 const exact=cs.filter(c=>aliases(c).some(a=>norm(a)===key));
 let matches=exact,neural=false;
 if(!matches.length){const m=await model();if(version!==serial)return;if(!m)return;const ranking=infer(m,q);if(ranking[0]?.score<.40)return;matches=ranking.slice(0,3).filter(x=>x.score>=.12).map(x=>x.concept);neural=true}
 if(!matches.length)return;
 const title=el("strong",neural?"Related concepts · neural suggestions":"Related concepts · documented Conceptus");panel.append(title);
 const consent=el("input");consent.type="checkbox";const label=el("label"," Save selected suggestions on this device for review");label.prepend(consent);
 const note=el("p",neural?"Suggestions only; the original query and verified corpus results remain unchanged.":"Documented semantic equivalents; not identical meanings in every context.");
 note.style.cssText="margin:4px 0;color:inherit;opacity:.8";panel.append(note);
 let count=0;
 for(const concept of matches.slice(0,3)){
  const line=el("div");line.append(el("span",(concept.id||"")+" · "));
  for(const w of [...new Set([...(concept.la||[]),...(concept.grc||[])])].filter(w=>norm(w)!==key).slice(0,6)){line.append(button(w,concept,q,consent));count++}
  panel.append(line);
 }
 if(!count){panel.replaceChildren();return}
 const footer=el("details");footer.append(el("summary","Optional local feedback"),label);
 const exp=el("button","Export for editorial review");exp.type="button";exp.onclick=exportFeedback;const clear=el("button","Clear local feedback");clear.type="button";clear.onclick=()=>{try{localStorage.removeItem(storageKey)}catch{}};footer.append(el("p","Nothing is sent to a server. Exported entries require human approval before training."),exp,clear);panel.append(footer);
 panel.hidden=false;
}
form.addEventListener("submit",()=>void run(input.value));
window.addEventListener("vitruvia:lexicon-search",e=>void run(e.detail?.query||input.value));
const initial=new URLSearchParams(location.search).get("q");if(initial)void run(initial);
window.LexiconNeuralAssist=Object.freeze({infer,features,analyzeQuery});
})();
