(()=>{
"use strict";
const $=id=>document.getElementById(id),status=$("graph-index-status"),out=$("graph-index-results"),input=$("graph-query"),run=$("graph-search"),exp=$("graph-expansions");
const make=(tag,t)=>{const e=document.createElement(tag);if(t!==undefined)e.textContent=t;return e;};
const link=(t,h)=>{const a=make("a",t);a.href=h;return a;};
const isWord=q=>/^[\p{L}\p{M}]+$/u.test(q)&&q.length<=100;
const lexicon=q=>"vitruvia-lexicon.html?"+new URLSearchParams({q,mode:"palabra"});
let seq=0;
function setQuery(q){input.value=q;seq++;run.disabled=false;out.replaceChildren();status.textContent="Selected "+q+". Search to retrieve indexed evidence.";}
function addForm(q,label){if(!isWord(q))return;const b=make("button",label);b.type="button";b.addEventListener("click",()=>{setQuery(q);search();});exp.append(b);}
document.addEventListener("vdl:ecosystem-lexeme",ev=>{
 const {entry,related}=ev.detail||{};if(!entry)return;setQuery(entry.lemma);exp.replaceChildren();const seen=new Set([entry.lemma.normalize("NFC").toLowerCase()]);
 for(const x of [...(entry.gr||[]),...(entry.la||[])]){if(typeof x.w!=="string")continue;const k=x.w.normalize("NFC").toLowerCase();if(seen.has(k))continue;seen.add(k);addForm(x.w,x.w+" · "+(x.g||"editorial relation"));}
 for(const e of related||[]){if(typeof e.lemma!=="string")continue;const k=e.lemma.normalize("NFC").toLowerCase();if(seen.has(k))continue;seen.add(k);addForm(e.lemma,e.lemma+" · related concept");}
});
function sourceLink(row,q){
 const w=row.work,loc=String(row.locus||"");
 if(/^vitruvius-recensio-la$/.test(w.id)&&/^\d+\.\d+\.\d+$/.test(loc))return "lector-bilingue.html?"+new URLSearchParams({edition:"recensio-es",locus:loc});
 return "classics-text-reader.html?"+new URLSearchParams({work:w.id,lang:row.language,locus:loc,q});
}
async function search(){
 const q=input.value.trim(),id=++seq;out.replaceChildren();
 if(!isWord(q)){status.textContent="Enter one Latin or Greek word form. For phrases, use Lexicon.";run.disabled=false;return;}
 const api=window.VitruviaClassicsIndex;
 if(!api?.lookup||!api?.concordance){status.textContent="Index unavailable.";out.append(link("Open Lexicon",lexicon(q)));return;}
 run.disabled=true;status.textContent="Retrieving index candidates for "+q+"…";
 try{
  const result=await api.lookup(q);if(id!==seq)return;
  const title=make("h4",q+" · indexed stem: "+result.stem);
  out.append(title,make("p",result.works+" candidate edition records · "+result.total+" stem occurrences. "+(result.complete===false?"Coverage is partial; one or more index segments could not be read.":"Available index segments queried; coverage is not the entire library by definition.")),link("Explore corpus in Lexicon",lexicon(q)));
  if(!result.hits.length){status.textContent="No candidates returned by the available index. This is not proof of absence.";return;}
  const list=make("ol");
  for(const h of result.hits.slice(0,12)){const li=make("li",(h.work.title||h.work.id)+" — "+h.count+" candidates"+(h.per10k===null?"":" · "+h.per10k+" per 10,000 tokens"));list.append(li);}
  out.append(make("h4","Candidate distribution (first 12 edition records)"),list);
  status.textContent="Checking normalized exact word forms against selected source passages…";
  const rows=await api.concordance(result,{exact:q,works:4,perWork:2,window:90});if(id!==seq)return;
  out.append(make("h4","Verified normalized-form sample (not a complete concordance)"));
  for(const row of rows){const article=make("article");article.append(make("p",(row.work.title||row.work.id)+" · "+(row.locus||"Locus not supplied")),link("Read original locus",sourceLink(row,q)));if(row.work.attribution)article.append(make("p",row.work.attribution));out.append(article);}
  if(!rows.length)out.append(make("p","No normalized exact-form passage verified in this bounded sample. Inflected forms, truncated candidate lists or unavailable editions may explain this; inspect the full Lexicon."));
  status.textContent=rows.length+" normalized exact-form passages verified by the existing concordance engine in a bounded sample.";
 }catch{if(id===seq){status.textContent="Index query could not be completed; no results are invented.";out.append(link("Open existing Lexicon",lexicon(q)));}}
 finally{if(id===seq)run.disabled=false;}
}
run.addEventListener("click",search);input.addEventListener("input",()=>{seq++;run.disabled=false;out.replaceChildren();status.textContent="Search the entered word to retrieve evidence.";});input.addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();search();}});
})();