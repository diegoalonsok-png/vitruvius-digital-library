(()=>{
"use strict";
const $=id=>document.getElementById(id),status=$("graph-index-status"),out=$("graph-index-results"),input=$("graph-query"),run=$("graph-search"),exp=$("graph-expansions");
const make=(tag,t)=>{const e=document.createElement(tag);if(t!==undefined)e.textContent=t;return e;};
const link=(t,h)=>{const a=make("a",t);a.href=h;return a;};
const isWord=q=>/^[\p{L}\p{M}]+$/u.test(q)&&q.length<=100;
const lexicon=q=>"vitruvia-lexicon.html?"+new URLSearchParams({q,mode:"palabra"});
let seq=0;
const facets=window.VitruviaEcosystemFacets,language=$("graph-language"),period=$("graph-period"),genre=$("graph-genre"),facetStatus=$("graph-facet-status");
const metadata=new Map();let loaded=false;
for(const [select,items] of [[period,facets.options().periods],[genre,facets.options().genres]])for(const [value,label] of items){const o=make("option",label);o.value=value;select.append(o);}
period.disabled=genre.disabled=true;
const metadataTask=fetch("data/lexicon/ecosystem-work-facets.json").then(r=>{if(!r.ok)throw Error("metadata");return r.json();}).then(d=>{if(d.schema!=="vdl-ecosystem-facets-1"||!Array.isArray(d.records))throw Error("metadata");for(const w of d.records)metadata.set(w.id,w);loaded=true;period.disabled=genre.disabled=false;facetStatus.textContent=metadata.size+" catalogue identities loaded. Unknown genres and unresolved dates can be filtered separately.";}).catch(()=>{facetStatus.textContent="Catalogue metadata unavailable; period and genre filters disabled.";});
const filters=()=>({language:language.value,period:period.value,genre:genre.value});
function meta(hit){return facets.metadata(metadata,hit.work.id);}
function filterChange(){seq++;run.disabled=false;out.replaceChildren();status.textContent="Filters updated. Search to retrieve matching evidence.";}
for(const select of [language,period,genre])select.addEventListener("change",filterChange);
$("graph-filter-reset").addEventListener("click",()=>{language.value=period.value=genre.value="";filterChange();});
function setQuery(q){input.value=q;if(language.value&&window.VitruviaPhilology){const lang=window.VitruviaPhilology.detectScript(q)==="greek"?"grc":"la";if(language.value!==lang)language.value="";}seq++;run.disabled=false;out.replaceChildren();status.textContent="Selected "+q+". Search to retrieve indexed evidence.";}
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
  await metadataTask;if(id!==seq)return;
  const selected=filters(),script=window.VitruviaPhilology?.detectScript(q),queryLanguage=script==="greek"?"grc":"la";
  if(script==="hebrew"||(selected.language&&selected.language!==queryLanguage)){status.textContent="The query script does not match the selected language. Choose a documented Greek or Latin form in the tree, or use automatic language.";return;}
  if(!loaded&&(selected.genre||selected.period)){status.textContent="Metadata unavailable; cannot certify this filter.";return;}
  const base=await api.lookup(q,{languages:[queryLanguage]});if(id!==seq)return;
  const hits=base.hits.filter(h=>facets.match(h,meta(h),selected));
  const result={...base,hits,works:hits.length,total:hits.reduce((n,h)=>n+h.count,0)};
  if(selected.genre||selected.period)out.append(make("p","Filtered results: "+hits.length+" of "+base.hits.length+" candidate edition records. Unclassified records are included only when the selected facet allows them."));
  const title=make("h4",q+" · indexed stem: "+result.stem);
  out.append(title,make("p",result.works+" candidate edition records · "+result.total+" stem occurrences. "+(result.complete===false?"Coverage is partial; one or more index segments could not be read.":"Available index segments queried; coverage is not the entire library by definition.")),link("Explore corpus in Lexicon",lexicon(q)));
  if(!result.hits.length){status.textContent=base.hits.length?"No indexed candidates match the selected filters. Try broader filters or include unclassified records.":"No candidates returned by the available index. This is not proof of absence.";return;}
  const list=make("ol");
  for(const h of result.hits.slice(0,12)){const w=meta(h);const li=make("li",(w?.author?w.author+" · ":"")+(h.work.title||w?.title||h.work.id)+" — "+h.count+" candidates"+(h.per10k===null?"":" · "+h.per10k+" per 10,000 tokens"));li.append(make("p",(h.language==="grc"?"Ancient Greek":"Latin")+" · "+(w?.dating||"Date not documented")+" · "+(w?.genre||"Genre not documented")));list.append(li);}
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