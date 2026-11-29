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
// Related queries run in a separate region. Never mutate lx-q, submit the
// primary form, or replace the original result list.
function renderExcerpt(node,text){
 for(const part of String(text||"").split(/(«[^»]+»)/gu)){
  if(/^«[^»]+»$/u.test(part)){const mark=el("mark",part.slice(1,-1));mark.style.cssText="background:#f4d66b;color:#171717";node.append(mark)}
  else node.append(document.createTextNode(part));
 }
}
function addRelatedSearch(host,word,concept,q,consent){
 const b=el("button",word);b.type="button";b.className="lx-library-button";b.style.margin="3px";
 const target=el("div");target.hidden=true;target.setAttribute("aria-live","polite");
 target.style.cssText="margin:6px 0 12px;padding:8px 12px;border-left:2px solid #a88b55";
 let active=false,loaded=false;
 b.setAttribute("aria-expanded","false");
 b.onclick=async()=>{
  if(!target.hidden){target.hidden=true;b.setAttribute("aria-expanded","false");return}
  target.hidden=false;b.setAttribute("aria-expanded","true");
  if(consent?.checked&&concept)remember(q,concept.id);
  if(active||loaded)return;active=true;
  target.replaceChildren(el("p","Searching indexed passages…"));
  try{
   const api=window.ClassicsCorpusSearch;if(!api?.searchPassages)throw Error("Corpus search unavailable");
   const rows=await api.searchPassages(word,{limit:6,maxPerEdition:2,previewEditions:12,includeOCR:false});
   if(!target.isConnected)return;
   target.replaceChildren(el("strong","Related lexical matches · "+word));
   const note=el("p",rows.length?"Preview of indexed passages, not an exhaustive concordance. These results are separate from the original search.":"No exact match in this limited preview. This does not establish absence from the corpus.");
   target.append(note);
   for(const row of rows.slice(0,6)){
    const article=el("article");article.style.cssText="padding:6px 0;border-top:1px solid #8884";
    const title=[row.author,row.title,row.locus].filter(Boolean).join(" · ");
    const link=el("a",title||"Indexed passage");
    try{const u=new URL(row.link,location.href);if(!["http:","https:"].includes(u.protocol))throw Error("Unsafe URL");link.href=u.href;link.target="_blank";link.rel="noopener"}catch{}
    const p=el("p");article.append(link,p);target.append(article);
    const raw=String(row.originalText||""),term=String(row.term||word),folded=norm(term);
    const hit=[...raw.matchAll(/[\p{L}\p{M}]+/gu)].find(m=>norm(m[0])===folded);
    const preview=hit&&["la","grc"].includes(row.language)?window.LexiconAutoPassageTranslation?.compact?.(raw,hit.index,hit.index+hit[0].length):null;
    if(preview?.text){
     if(preview.before)p.append(document.createTextNode("… "));
     let at=0;
     for(const match of preview.text.matchAll(/[\p{L}\p{M}]+/gu)){
      if(norm(match[0])!==folded)continue;
      p.append(document.createTextNode(preview.text.slice(at,match.index)));
      const mark=el("mark",match[0]);mark.style.cssText="background:#f4d66b;color:#171717";p.append(mark);at=match.index+match[0].length;
     }
     p.append(document.createTextNode(preview.text.slice(at)+(preview.after?" …":"")));
     window.LexiconAutoPassageTranslation?.mount(article,{text:preview.text,source:row.language,term});
    }else renderExcerpt(p,row.excerpt);
   }
   const full=el("a","Open full Lexicon search ↗"),url=new URL(location.href);
   url.searchParams.set("q",word);url.searchParams.set("mode","palabra");full.href=url.href;full.target="_blank";full.rel="noopener";target.append(full);loaded=true;
  }catch(e){target.replaceChildren(el("p","Related search unavailable. The original search is unaffected. Select the term again to retry."))}
  finally{active=false}
 };
 host.append(b,target);
}
async function run(value){
 const q=String(value||"").trim(),key=norm(q);if(key===last)return;last=key;const version=++serial;panel.hidden=true;panel.replaceChildren();
 if(!key||q.length>220)return;
 const parsed=analyzeQuery(q);
 if(["compare","define"].includes(parsed.intent)){
  const heading=el("strong",parsed.intent==="compare"?"Compare concepts · separate verified searches":"Lexical question · suggested search");
  panel.append(heading,el("p","Select a term to inspect its indexed passages here without losing the original search. This is query assistance, not a generated scholarly answer."));
  if(parsed.context)panel.append(el("small","Requested context: "+parsed.context+" · apply author/work filters to the results."));
  for(const term of parsed.terms){
   addRelatedSearch(panel,term,null,q,null);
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
 const note=el("p",neural?"Neural suggestions can be checked against indexed passages here. The original query and verified corpus results remain unchanged.":"Documented semantic equivalents; not identical meanings in every context.");
 note.style.cssText="margin:4px 0;color:inherit;opacity:.8";panel.append(note);
 let count=0;
 for(const concept of matches.slice(0,3)){
  const line=el("div");line.append(el("span",(concept.id||"")+" · "));
  for(const w of [...new Set([...(concept.la||[]),...(concept.grc||[])])].filter(w=>norm(w)!==key).slice(0,6)){addRelatedSearch(line,w,concept,q,consent);count++}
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
