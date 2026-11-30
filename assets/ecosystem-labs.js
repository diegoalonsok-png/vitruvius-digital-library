(() => {
"use strict";
const $ = id => document.getElementById(id);
const norm = s => String(s).normalize("NFC").toLowerCase();
const words = s => String(s).normalize("NFC").match(/[\p{L}\p{M}]+/gu) || [];
const node = (tag, text) => { const e=document.createElement(tag); if(text!==undefined)e.textContent=String(text); return e; };
const link = (text, href) => { const e=node("a",text);e.href=href;return e; };
const button = (text, fn) => { const e=node("button",text);e.type="button";e.addEventListener("click",fn);return e; };
const models = {
 rose: {source:"Rose, 1899, preface; as summarised in Index codicum.",groups:[["Tradition associated with H",["H","L","e","P"]],["Contamination / corrections",["S"]],["Separately distinguished",["G","E"]]]},
 ruffel:{source:"Ruffel & Soubiran, Pallas 9 (1960), 3–154; summary in Index codicum.",groups:[["Principal witnesses",["E","G","H","S","V","W"]],["Witnesses associated with H; internal relationships not resolved here",["L","e","P","v","f","p","b","l","c","h"]]]},
 chausserie:{source:"Chausserie-Laprée, Revue des Études Latines 47 (1969), 347–77; summary in Index codicum.",groups:[["Long-text grouping",["E","G"]],["Short-text grouping",["H","W","V","S"]]]}
};
const sigla={H:"Harley MS 2767",S:"Sélestat MS 17",G:"Gudianus 69",E:"Gudianus 132 (epitome; siglum depends on editorial system)",V:"Vaticanus Reg. lat. 1328",W:"Vaticanus Reg. lat. 2079",P:"Pithoeanus, Parisinus lat. 10277 (Rose's system)"};
function renderStemma(){
 const m=models[$("stemma-model").value];if(!m)return;
 const out=$("stemma-groups");out.replaceChildren();
 for(const [label,ids] of m.groups){
  const card=node("article");card.append(node("h3",label));
  const group=node("p");for(const id of ids){group.append(button(id,()=>{$("stemma-detail").replaceChildren(node("strong",id+" — "+(sigla[id]||"Consult the selected editorial system for the identification.")),node("p",m.source),link("Witness catalogue","index-codicum.html"),node("span"," · "),link("Critical apparatus (general)","aparato-critico.html"),node("span"," · "),link("Folio concordance (general)","concordancia-folios.html"));const matching=witnesses.filter(w=>w.siglum===id);if(matching.length===1){const w=matching[0];$("stemma-detail").append(node("p","Catalogue record: "+(w.shelfmark||w.display_title||id)+" · "+(w.date_display||w.date||"Date unknown")+" · "+(w.metadata_status||"Status not specified")));if(w.folios)$("stemma-detail").append(node("p","Recorded folios: "+w.folios));if(typeof w.view_url==="string"&&/^https:\/\//i.test(w.view_url))$("stemma-detail").append(link("Institutional record / facsimile",w.view_url));}else if(matching.length>1)$("stemma-detail").append(node("p","Multiple catalogue records use this siglum; consult the editorial system before identifying a witness."));})," ");}
  card.append(group);out.append(card);
 }
 $("stemma-detail").textContent=m.source+" Grouped model, not a proven copy tree. Choose a witness.";
}
$("stemma-model").addEventListener("change",renderStemma);renderStemma();
$("compare-run").addEventListener("click",()=>{
 const a=words($("compare-left").value.slice(0,200000)).map(norm), b=words($("compare-right").value.slice(0,200000)).map(norm);
 const out=$("compare-output");if(!a.length||!b.length){out.textContent="Enter two non-empty excerpts.";return;}
 const A=new Set(a),B=new Set(b),shared=[...A].filter(x=>B.has(x)).sort(),union=new Set([...A,...B]);
 out.textContent="A: "+a.length+" tokens / "+A.size+" distinct forms. B: "+b.length+" / "+B.size+". Shared distinct forms: "+shared.length+"; Jaccard: "+(shared.length/union.size*100).toFixed(1)+"%. "+shared.slice(0,100).join(", ")+(shared.length>100?" …":"")+". Surface forms only.";
});
let entries=new Map();
function drawGraph(e){
 const host=$("graph-visual");host.replaceChildren();const ns="http://www.w3.org/2000/svg";
 const make=(tag,attrs={},label)=>{const v=document.createElementNS(ns,tag);for(const [k,x] of Object.entries(attrs))v.setAttribute(k,x);if(label!==undefined)v.textContent=label;return v;};
 const rel=(e.rel||[]).slice(0,30),height=Math.max(160,rel.length*44+30),svg=make("svg",{viewBox:"0 0 680 "+height,role:"img","aria-label":"Editorial concept associations for "+e.lemma,width:"100%",height:height});svg.append(make("title",{},e.lemma+" — recorded associations"));
 const cy=height/2;svg.append(make("rect",{x:10,y:cy-20,width:180,height:40,rx:6,fill:"none",stroke:"currentColor"}),make("text",{x:100,y:cy+5,"text-anchor":"middle",fill:"currentColor"},e.lemma));
 rel.forEach((id,i)=>{const y=30+i*44;const name=entries.get(id)?.lemma||id;svg.append(make("line",{x1:190,y1:cy,x2:370,y2:y,stroke:"currentColor","stroke-opacity":0.55}),make("rect",{x:370,y:y-16,width:295,height:32,rx:6,fill:"none",stroke:"currentColor"}),make("text",{x:382,y:y+5,fill:"currentColor"},name));});
 host.append(svg);
}
let witnesses=[];
function renderTimeline(){
 const out=$("timeline-records");out.replaceChildren();const q=norm($("timeline-filter").value.trim());
 const found=witnesses.filter(w=>norm([w.display_title,w.shelfmark,w.institution,w.work_title,w.siglum].filter(Boolean).join(" ")).includes(q)).sort((a,b)=>(Number.isFinite(a.date_start)?a.date_start:Infinity)-(Number.isFinite(b.date_start)?b.date_start:Infinity)||String(a.display_title||a.title).localeCompare(String(b.display_title||b.title)));
 for(const w of found){const item=node("li");item.append(node("strong",w.display_title||w.title||w.id),node("p",(w.date_display||w.date||"Date unknown")+" · "+(w.institution||w.place||"Institution unspecified")),node("p","Shelfmark: "+(w.shelfmark||"Not documented")+" · "+(w.metadata_status||"Status not specified")));
 if(w.folios)item.append(node("p","Folios: "+w.folios));
 if(typeof w.view_url==="string"&&/^https:\/\//i.test(w.view_url))item.append(link("Institutional record / facsimile",w.view_url)," · ");
 item.append(link("Index codicum","index-codicum.html"));out.append(item);}
 $("timeline-status").textContent=found.length+" of "+witnesses.length+" manuscript records. Metadata status is not a textual collation.";
}
fetch("data/corpus-expansion-inventory.json",{cache:"no-cache"}).then(r=>{if(!r.ok)throw Error("HTTP "+r.status);return r.json();}).then(d=>{if(!Array.isArray(d.records))throw Error("Invalid register");witnesses=d.records.filter(w=>w.group==="manuscripts");$("timeline-filter").addEventListener("input",renderTimeline);renderTimeline();}).catch(()=>{$("timeline-status").textContent="Manuscript inventory unavailable. Consult Index codicum.";});

function renderLexical(id){
 const e=entries.get(id);if(!e)return;
 $("lexeme").value=id;const out=$("lexical-entry"),graph=$("graph-nodes");out.replaceChildren();graph.replaceChildren();
 out.append(node("h3",e.lemma||id),node("p",(e.head||"")+" · "+(e.pos||"")+" · "+(e.morph||"")));
 const list=node("ul");for(const sense of e.sens||[])list.append(node("li",sense));out.append(list);
 if(e.etym)out.append(node("p",e.etym));
 for(const x of e.loci||[]){const card=node("article");card.append(node("h4",x.c||"Reference not specified"),node("p",x.t||"No original recorded"),node("p",x.tr||"No translation recorded"));if(x.v514_alignment?.note)card.append(node("p",x.v514_alignment.note));out.append(card);}
 const refs=node("ul");for(const ref of e.refs||[])refs.append(node("li",ref));out.append(node("h4","Editorial references"),refs,link("Open full Lexicon entry","vitruvia-lexicon.html?"+new URLSearchParams({q:e.lemma||id,mode:"palabra"})));
 const center=node("article");center.append(node("h3",e.lemma||id),node("p","Selected concept"));graph.append(center);
 for(const rel of e.rel||[]){const target=entries.get(rel),card=node("article");card.append(node("p","Editorial association with "+(e.lemma||id)));if(target)card.append(button(target.lemma||rel,()=>renderLexical(rel)));else card.append(link(rel,"vitruvia-lexicon.html?"+new URLSearchParams({q:rel,mode:"palabra"})));graph.append(card);}
 if(!(e.rel||[]).length)graph.append(node("p","No recorded associations."));drawGraph(e);document.dispatchEvent(new CustomEvent("vdl:ecosystem-lexeme",{detail:{entry:e,related:(e.rel||[]).map(id=>entries.get(id)).filter(Boolean)}}));
}
function architecture(){
 const out=$("architecture-nodes");out.replaceChildren();
 for(const id of ["ordinatio","dispositio","eurythmia","symmetria","decor","distributio"]){
  const e=entries.get(id);if(!e)continue;const card=node("article");card.append(node("h3",e.lemma||id),node("p",e.sens?.[0]||""));
  for(const x of e.loci||[]){const p=node("p",x.c||"");const m=String(x.c||"").match(/^Vitr\.\s+(\d+\.\d+\.\d+)$/);if(m)p.append(" · ",link("Read locus","lector-bilingue.html?"+new URLSearchParams({edition:"recensio-es",locus:m[1]})));card.append(p);}
  card.append(link("Lexicon","vitruvia-lexicon.html?"+new URLSearchParams({q:id,mode:"palabra"})));out.append(card);
 }
}
fetch("data/lexicon/etymologicum.json",{cache:"no-cache"}).then(r=>{if(!r.ok)throw Error("HTTP "+r.status);return r.json();}).then(d=>{
 if(!Array.isArray(d.entries))throw Error("Invalid lexical register");
 entries=new Map(d.entries.filter(e=>typeof e.id==="string"&&typeof e.lemma==="string").map(e=>[e.id,e]));
 const select=$("lexeme");for(const [id,e] of [...entries].sort((a,b)=>a[1].lemma.localeCompare(b[1].lemma))){const opt=node("option",e.lemma);opt.value=id;select.append(opt);}
 if(!entries.size)throw Error("Empty register");select.disabled=false;select.addEventListener("change",()=>renderLexical(select.value));renderLexical(entries.has("symmetria")?"symmetria":entries.keys().next().value);architecture();
 $("lexical-status").textContent=entries.size+" editorial entries loaded. Source: Etymologicum; individual attestations require source checking.";
}).catch(()=>{$("lexical-status").textContent="Lexical register unavailable. Use the existing Lexicon.";});
$("kwic-run").addEventListener("click",()=>{
 const tokens=words($("kwic-text").value.slice(0,200000)),q=words($("kwic-query").value),out=$("kwic-rows"),coll=$("kwic-collocations");out.replaceChildren();coll.textContent="";
 if(q.length!==1||!tokens.length){$("kwic-status").textContent="Enter a sample and exactly one word form.";return;}
 const target=norm(q[0]),hits=[],freq=new Map();tokens.forEach((t,i)=>{if(norm(t)!==target)return;hits.push(i);for(const j of [i-1,i+1])if(j>=0&&j<tokens.length){const k=norm(tokens[j]);freq.set(k,(freq.get(k)||0)+1);}});
 for(const i of hits.slice(0,200)){const row=node("tr");for(const v of [tokens.slice(Math.max(0,i-5),i).join(" "),tokens[i],tokens.slice(i+1,i+6).join(" ")])row.append(node("td",v));out.append(row);}
 $("kwic-status").textContent=hits.length+" exact matches / "+tokens.length+" tokens; "+(hits.length/tokens.length*1000).toFixed(2)+" per 1,000 tokens. Showing "+Math.min(hits.length,200)+" contexts.";
 coll.textContent="Adjacent word counts (not statistical association): "+[...freq].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).slice(0,15).map(([w,n])=>w+" ("+n+")").join(", ");
});
})();