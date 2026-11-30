/* Citable Greek/Latin classical editor, not manuscript OCR or guaranteed morphosyntax. */
(()=>{
"use strict";
const $=id=>document.getElementById(id);
const ACADEMIC=window.ClassicsAcademicReader;
const displayLocus=value=>ACADEMIC?.shortLocus(value)||value;
const p=new URLSearchParams(location.search),work=p.get("work")||"apuleius-metamorphoses";
const allowed={"apuleius-metamorphoses":"Apuleyo · Metamorphoses (Asinus aureus)","petronius-satyrica":"Petronio · Satyrica / Satyricon","theophrastus-characters":"Teofrasto · Ἠθικοὶ χαρακτῆρες (Caracteres)"};
const LEX=window.ClassicalLexicon;
if(!/^[a-z0-9-]{3,60}$/.test(work)){$("source-title").textContent="Obra no identificada en este lector";return}
const base="data/classics-corpus/"+work+"-";
const langSelect=$("language"),editionSelect=$("edition-version"),input=$("query");let data,active=0,results=[],search="",hostedEditions=[],resultPage=0,searchIndex=null,searchMeta="",suggestions=[];
const editionKey=e=>e?.sha256?e.sha256.slice(0,16):e?.path||"";
const editionMatches=(e,requested)=>!!requested&&(editionKey(e)===requested||e.path===requested||e.sha256===requested);
function selectHostedEdition(language,requested="",defaultPath=""){
 if(!editionSelect)return;
 const versions=hostedEditions.filter(e=>e.language===language);
 const choices=versions.map((entry,i)=>{
  const option=document.createElement("option");
  option.value=editionKey(entry);
  const source=entry.sourceUrn||entry.editionCitation||entry.edition||entry.path.split("/").at(-1);
  option.textContent="Versión "+(i+1)+" · "+String(source).slice(0,120);
  return option;
 });
 editionSelect.replaceChildren(...choices);
 const active=versions.find(e=>editionMatches(e,requested))||
   versions.find(e=>e.path===defaultPath)||versions[0];
 if(active)editionSelect.value=editionKey(active);
 const multi=versions.length>1;
 editionSelect.hidden=!multi;
 const label=$("edition-version-label");
 if(label)label.hidden=!multi;
}

/* Small, independent scholarly cross-link below the existing toolbar.
   Does not alter the approved reader controls or require a new viewer. */
const lexiconShortcut=document.createElement("a");
lexiconShortcut.id="reader-lexicon-current";
lexiconShortcut.textContent="Analizar palabra y obra en Lexicon";
lexiconShortcut.style.cssText="display:inline-block;margin:4px 0 12px;font:13px/1.5 system-ui;text-decoration:underline;text-underline-offset:3px;color:inherit";
lexiconShortcut.href="vitruvia-lexicon.html?"+new URLSearchParams({work,mode:"palabra",lang:"auto"});
$("reading-reference")?.insertAdjacentElement("afterend",lexiconShortcut);
function refreshLexiconShortcut(rec){
 const selectedWord=(input?.value||"").trim();
 const full=new URL("vitruvia-lexicon.html",location.href);
 full.searchParams.set("work",work);
 full.searchParams.set("mode",selectedWord&&selectedWord.trim().split(/\s+/u).length>1?"frase":"palabra");
 full.searchParams.set("lang",["la","grc"].includes(data?.language)?data.language:"auto");
 if(selectedWord&&selectedWord.length<=160)full.searchParams.set("q",selectedWord);
 // Lexicon can inspect the exact original locus when it has a literal lemma query.
 if(selectedWord&&rec?.locus&&["la","grc"].includes(data?.language))full.searchParams.set("locus",rec.locus);
 lexiconShortcut.href=full.pathname+full.search;
 lexiconShortcut.textContent=selectedWord?"Analizar en Lexicon · "+selectedWord.slice(0,36):"Explorar vocabulario de esta obra en Lexicon";
}
input?.addEventListener("input",()=>refreshLexiconShortcut(data?.passages?.[active]));
const searchMode=$("search-mode");
const searchScope=$("search-scope");
if(searchScope)searchScope.value=p.get("scope")==="chapter"?"chapter":"book";
if(searchMode)searchMode.value=p.get("expanded")==="1"?"lexical":"literal";
input.value=p.get("q")||"";
/* A trusted same-origin parallel reader may request ordinal passage navigation.
   Does not infer lexical/critical alignment across editions. */
window.addEventListener("message",event=>{
 if(event.origin!==location.origin||event.source!==window.parent||window.parent===window)return;
 const cmd=event.data;
 if(!cmd||cmd.type!=="vitruvia-parallel-goto"||cmd.work!==work||cmd.lang!==data?.language)return;
 if(!Number.isInteger(cmd.index)||cmd.index<0||cmd.index>=data.passages.length)return;
 select(cmd.index);
});

/* Recover iframe initialization if the parent missed the initial ready event.
   Same-origin parent only; the source edition and active locus are never changed. */
window.addEventListener("message",event=>{
 if(event.origin!==location.origin||event.source!==window.parent||window.parent===window)return;
 const cmd=event.data;
 if(!cmd||cmd.type!=="vitruvia-parallel-probe"||cmd.work!==work||cmd.lang!==data?.language)return;
 window.parent.postMessage({type:"vitruvia-parallel-ready",work,lang:data.language,count:data.passages.length},location.origin);
});

/* Appearance controls supplied by the same-origin twin reader; editorial text is unchanged. */
const PARALLEL_FONTS={serif:'Georgia, "Times New Roman", serif',sans:'system-ui, sans-serif',mono:'ui-monospace, monospace',typewriter:'"Courier New","Liberation Mono",monospace',courier:'"Courier New",Courier,monospace',ibm:'"IBM Plex Mono",ui-monospace,monospace',classic:'"Palatino Linotype", "Book Antiqua", Palatino, serif'};
window.addEventListener("message",event=>{
 if(event.origin!==location.origin||event.source!==window.parent||window.parent===window)return;
 const cmd=event.data;
 if(!cmd||cmd.type!=="vitruvia-parallel-style"||cmd.work!==work||cmd.lang!==data?.language)return;
 applyParentAppearance(cmd);
});
const fold=s=>LEX?LEX.fold(s):String(s||"").normalize("NFD").replace(/\p{M}/gu,"").toLowerCase().replace(/[ςϲ]/g,"σ").replace(/j/g,"i").replace(/v/g,"u");
const tokenize=s=>fold(s).match(/[\p{L}]{3,}/gu)||[];
const equivalences=[
 ["asno","burro","asno","asinus","asini","ass","donkey"],
 ["magia","hechizo","bruja","magic","witch","magus","maga","veneficium","venefica"],
 ["amor","amore","amores","amantes","love","loves","cupido","eros"],
 ["banquete","cena","cenae","convivium","feast","dinner","trimalcion","trimalchio"],
 ["metamorfosis","transformacion","transformar","metamorphoses","mutare","mutatio","change"],
 ["esclavo","servus","servi","slaves","slave","libertus","libertini"],
 ["fortuna","azar","destino","fate","chance","fortunae"],
 ["filosofia","sapientia","philosophy","philosophia","sabiduria"],
 ["psique","psyche","cupido","alma","anima","soul"]
];
function expand(q){
 const tokens=tokenize(q),set=new Set(tokens);
 if(tokens.length!==1)return [...set];
 for(const group of equivalences)if(group.some(w=>fold(w)===tokens[0]))group.forEach(w=>set.add(fold(w)));
 return [...set];
}
function stem(w){
 const x=fold(w);
 if(x.length<6)return x;
 // Surface-form heuristic only, never an accredited lemmatizer.
 return x.replace(/(ibus|orum|arum|aeque|oque|orum|arum|arum|orum|ntur|batur|erunt|issent|ibus|arum|ibus|atis|atur|enda|endum|orum|arum|ibus|ium|ere|are|ire|ant|ent|unt|tis|bus|is|us|um|am|em|ae|as|os|es|at|it|et|nt)$/,"").slice(0,9);
}
function match(text,q,semantic=false){
 const normalized=fold(text),target=fold(q);
 if(!target)return false;
 if(normalized.includes(target))return true;
 if(!semantic)return false;
 const qstems=expand(q).filter(x=>x.length>=4);
 const words=tokenize(text);
 return qstems.some(t=>words.some(w=>w===t||((t.length>=5)&&(stem(w).length>=4)&&stem(t)===stem(w))));
}
function markText(target,text,q,spans){
 // The concordance and reader highlight the very same attested source forms.
 if(Array.isArray(spans)){
  target.replaceChildren();let cursor=0;const hits=[];
  for(const [a,b] of spans){
   if(a<cursor||b<=a)continue;
   target.append(document.createTextNode(text.slice(cursor,a)));
   const m=document.createElement("mark");m.className=p.get("parallel")==="1"?"cl-hit cl-parallel-hit":"cl-hit";
   m.textContent=text.slice(a,b);target.append(m);hits.push(m);cursor=b;
  }
  target.append(document.createTextNode(text.slice(cursor)));return hits;
 }
 if(LEX){const found=LEX.highlightInto(target,text,q)||[];if(p.get("parallel")==="1")for(const mark of found)mark.classList.add("cl-parallel-hit");return found;}
 target.replaceChildren();target.textContent=text;return[];
}
let hitMarks=[],hitAt=-1;
function focusHit(step){
 if(!hitMarks.length)return;
 hitMarks[hitAt]?.classList.remove("cl-current");
 hitAt=(hitAt+step+hitMarks.length)%hitMarks.length;
 const m=hitMarks[hitAt];m.classList.add("cl-current");m.scrollIntoView({block:"center",behavior:"smooth"});
 const c=$("hit-count");if(c)c.textContent=(hitAt+1)+" / "+hitMarks.length;
}
const unitLabel=()=>data?.language==="la"?"Locus":data?.language==="grc"?(work==="theophrastus-characters"?"Carácter":work==="plato-apology"?"Stephanus":"Capítulo"):"Bloque";
function setQuery(q){search=q.trim();input.value=search;}
function unquoteQuery(value){
 const q=String(value||"").trim(),pairs={'"':'"',"'":"'","“":"”","‘":"’","«":"»"};
 return q.length>1&&pairs[q[0]]===q.at(-1)?q.slice(1,-1).trim():q;
}
// Keep direct references instead of re-querying every TOC button on each locus change.
let tocButtons=[],selectedTocButton=null;
function renderToc(){
 const target=$("toc"),fragment=document.createDocumentFragment();
 tocButtons=[];selectedTocButton=null;
 data.passages.forEach((v,i)=>{
  const li=document.createElement("li"),btn=document.createElement("button");btn.type="button";
  btn.title=v.locus;btn.textContent=(data.language==="la"?"§ ":"")+displayLocus(v.locus)+(v.title?" · "+v.title:"");if(v.title)btn.lang=data.language;
  btn.setAttribute("aria-current",String(i===active));btn.addEventListener("click",()=>select(i));
  tocButtons.push(btn);if(i===active)selectedTocButton=btn;
  li.append(btn);fragment.append(li);
 });
 target.replaceChildren(fragment);
}
function chapterKey(record){
 const named=record?.chapter||record?.chapterNumber||record?.sourceChapter;
 if(record?.sourceBook!=null&&named!=null)return String(record.sourceBook)+"."+String(named);
 const locus=String(record?.locus||"");
 const tail=locus.includes(":")?locus.slice(locus.lastIndexOf(":")+1):locus;
 const pair=/^(\d+)\.(\d+)(?:\.|$)/.exec(tail);
 if(pair)return pair[1]+"."+pair[2];
 const book=/^book-(\d+)\.local-/.exec(tail);
 return book?"book-"+book[1]:null;
}
function inCurrentChapter(i){
 const selected=data?.passages?.[active];if(!selected)return false;
 const chapter=chapterKey(selected);
 return chapter?chapterKey(data.passages[i])===chapter:i===active;
}
function select(i){
 if(!data)return;
 active=Math.max(0,Math.min(data.passages.length-1,i));
 const rec=data.passages[active];
 refreshLexiconShortcut(rec);
 if(search&&searchScope?.value==="chapter"&&searchScope.dataset.lastChapter!==String(chapterKey(rec)||rec.locus)){
  searchScope.dataset.lastChapter=String(chapterKey(rec)||rec.locus);resultPage=0;renderSearch();
 }
 if($("locus-query"))$("locus-query").value=displayLocus(rec.locus);
 if($("locus-status"))$("locus-status").textContent="";
 $("current-locus").textContent=unitLabel()+" "+displayLocus(rec.locus)+(rec.title?" · "+rec.title:"")+" · "+(active+1)+"/"+data.passages.length;
 $("prev").disabled=active===0;$("next").disabled=active>=data.passages.length-1;
 const target=$("passages"),p1=document.createElement("p"),label=document.createElement("span");
 label.className="locus";label.textContent=unitLabel()+" "+displayLocus(rec.locus)+(rec.title?" · "+rec.title:"");
 p1.append(label);const txt=document.createElement("span");const matches=results.find(x=>x.i===active);
 hitMarks=markText(txt,rec.text,search,matches?.locations||[])||[];hitAt=-1;p1.append(txt);
 target.replaceChildren(p1);target.setAttribute("lang",data.language);

 // Original-only editions: on-demand machine translation of ONE selected passage.
 // Never replace the source or count generated output as an accredited translation.
 const localTranslationAvailable=hostedEditions.some(e=>e.workId===work&&["es","en","fr","it","de","pt"].includes(e.language));
 if(p.get("parallel")!=="1"&&["la","grc"].includes(data.language)&&!localTranslationAvailable&&!document.querySelector(".cl-dual-reader")){
  window.VitruviaInlineTranslation?.attach(p1,{sourceLanguage:data.language,originalText:rec.text});
 }
 const nav=$("hit-nav");if(nav){nav.hidden=!hitMarks.length;$("hit-count").textContent=hitMarks.length?hitMarks.length+" en este pasaje":"";}
 if(hitMarks.length)requestAnimationFrame(()=>focusHit(1));
 // O(1) selection update: no full TOC traversal on every Next/Previous action.
 const nextTocButton=tocButtons[active];
 if(selectedTocButton!==nextTocButton){
  selectedTocButton?.setAttribute("aria-current","false");
  nextTocButton?.setAttribute("aria-current","true");
  selectedTocButton=nextTocButton;
 }
 const u=new URL(location.href);u.searchParams.set("locus",rec.locus);if(search)u.searchParams.set("q",search);else u.searchParams.delete("q");
 if(searchMode?.value==="literal"){u.searchParams.set("literal","1");u.searchParams.delete("expanded")}else{u.searchParams.delete("literal");u.searchParams.set("expanded","1")};
 if(searchScope?.value==="chapter")u.searchParams.set("scope","chapter");else u.searchParams.delete("scope");
 history.replaceState(null,"",u);
 document.dispatchEvent(new CustomEvent("vitruvia:classics-passage",{
  detail:{work,language:data.language,locus:rec.locus,title:rec.title||"",text:rec.text,
   importedText:rec.importedText||"",notes:rec.readingNotes||[],locusKind:rec.locusKind||"",
   source:data.source,sourceSha256:data.sourceSha256||"",metadata:data.readingMetadata||{},editions:hostedEditions,
   number:active+1,total:data.passages.length}
 }));
 if(rec.readingNotes?.length){
  const marks=document.createElement("nav");marks.className="cl-note-markers";marks.setAttribute("aria-label","Notas al pie del pasaje");
  marks.append(document.createTextNode("Notas: "));
  rec.readingNotes.forEach((n,j)=>{const a=document.createElement("a");a.href="#edition-note-"+(j+1);a.textContent=String(j+1);marks.append(a)});
  target.append(marks);
 }
 if(p.get("parallel")==="1"&&window.parent!==window){
  // Every new section begins at the same top-of-sheet coordinate.
  // The parent may then link proportional scrolling for matched loci.
  window.scrollTo(0,0);
  window.parent.postMessage({type:"vitruvia-parallel-position",work,lang:data.language,index:active,locus:rec.locus},location.origin);
 }
}
const SEARCH_PAGE_SIZE=18;
const GREEK_QUERY=/[\u0370-\u03ff\u1f00-\u1fff]/u;
const GREEK_ROMAN={α:"a",β:"b",γ:"g",δ:"d",ε:"e",ζ:"z",η:"e",θ:"th",ι:"i",κ:"k",λ:"l",μ:"m",ν:"n",ξ:"x",ο:"o",π:"p",ρ:"r",σ:"s",ς:"s",ϲ:"s",τ:"t",υ:"y",φ:"ph",χ:"ch",ψ:"ps",ω:"o"};
const WORD_TOKEN=/[\p{L}][\p{L}\p{M}'’ʼ-]*/gu;
function greekRoman(word){
 const normalized=String(word||"").normalize("NFD").replace(/\p{M}/gu,"").toLowerCase();
 return [...normalized].map(ch=>GREEK_ROMAN[ch]||ch).join("");
}
function romanKey(word,language){
 // Greek quotations remain Greek even inside a Latin edition. The query can
 // likewise use either alphabet, independently of the edition's language.
 if(language==="grc"||GREEK_QUERY.test(word))return greekRoman(word).replace(/ou/g,"u").replace(/ph/g,"f").replace(/th/g,"t");
 return fold(word).replace(/ph/g,"f").replace(/th/g,"t");
}
function limitedDistance(a,b,limit){
 if(Math.abs(a.length-b.length)>limit)return limit+1;
 let prev=Array.from({length:b.length+1},(_,i)=>i);
 for(let i=1;i<=a.length;i++){
  const next=[i];let min=i;
  for(let j=1;j<=b.length;j++){
   const d=Math.min(prev[j]+1,next[j-1]+1,prev[j-1]+(a[i-1]===b[j-1]?0:1));
   next[j]=d;min=Math.min(min,d);
  }
  if(min>limit)return limit+1;
  prev=next;
 }
 return prev[b.length];
}
const semanticResourceCache=new Map();
const commonFormCache=new Map();
function optionalSearchJson(path){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),6000);
 return fetch(path,{signal:controller.signal}).then(r=>r.ok?r.json():null).catch(()=>null).finally(()=>clearTimeout(timer));
}
function loadSearchResources(language){
 const key=work+":"+language;
 if(!semanticResourceCache.has(key)){
  const safeWork=/^[a-z0-9-]{3,60}$/.test(work);
  // Didache has no work-specific glossary files: avoid known 404s in the parallel reader.
  // Common validated Greek/Latin forms remain available as fallback.
  const glossary=(safeWork&&work!=="didache"?optionalSearchJson("data/classics-lexicon/"+work+"-"+language+".json"):Promise.resolve(null))
   .then(doc=>{
    if(doc?.forms&&doc?.lemmas)return doc;
    if(!["la","grc"].includes(language))return null;
    // Reuse the documented common forms when this work has no own glossary.
    // An absent work-specific index must not disable lemma/equivalence search.
    if(!commonFormCache.has(language))commonFormCache.set(language,optionalSearchJson("data/lexicon/forms-"+language+".json"));
    return commonFormCache.get(language);
   });
  const concepts=optionalSearchJson("data/lexicon/conceptus.json");
  const promise=Promise.all([glossary,concepts]).then(([glossary,conceptus])=>{
   const formToLemmas=new Map(),lemmasByRoman=new Map();
   if(glossary?.forms&&glossary?.lemmas){
    for(const [lemma,value] of Object.entries(glossary.lemmas)){
     const key=romanKey(lemma,language);
     if(!lemmasByRoman.has(key))lemmasByRoman.set(key,new Set());
     lemmasByRoman.get(key).add(lemma);
    }
    for(const [form,analysis] of Object.entries(glossary.forms)){
     const candidates=(Array.isArray(analysis)?analysis:[])
       .map(x=>Array.isArray(x)?x[0]:x).filter(x=>typeof x==="string");
     const key=fold(form),values=formToLemmas.get(key)||new Set();
     candidates.forEach(lemma=>values.add(fold(lemma)));formToLemmas.set(key,values);
    }
   }
   return {glossary,concepts:conceptus?.concepts||[],aliases:conceptus?.queryAliases||[],formToLemmas,lemmasByRoman};
  });
  semanticResourceCache.set(key,promise);
 }
 return semanticResourceCache.get(key);
}
function editionTokens(){
 if(!data)return[];
 if(data._tokens)return data._tokens;
 data._tokens=data.passages.map(r=>{
  const words=[];
  for(const m of r.text.matchAll(WORD_TOKEN)){
   const word=m[0].replace(/['’ʼ-]+$/u,"");
   if(!word.length)continue;
   words.push({start:m.index,end:m.index+word.length,original:word,key:romanKey(word,data.language),lemmaSet:searchIndex?.formToLemmas.get(fold(word))||new Set()});
  }
  return words;
 });
 return data._tokens;
}
function interpretQuery(query){
 const q=unquoteQuery(query),key=romanKey(q,data.language),direct=new Set([fold(q)]),targets=new Set(),explanations=[];
 const glossary=searchIndex?.glossary,concepts=searchIndex?.concepts||[];
 if(searchMode?.value==="literal")return {key,direct:new Set(),targets,label:"",concepts:[]};
 for(const lemma of searchIndex?.lemmasByRoman.get(key)||[])direct.add(fold(lemma));
 for(const lemma of searchIndex?.formToLemmas.get(fold(q))||[])direct.add(lemma);
 const sameQuery=v=>typeof v==="string"&&(fold(v)===fold(q)||romanKey(v,data.language)===key);
 const aliases=(searchIndex?.aliases||[]).filter(alias=>(alias.queries||[]).some(sameQuery)||(alias.terms||[]).some(sameQuery));
 const aliasTerms=aliases.flatMap(alias=>alias.terms||[]);
 for(const alias of aliases){
  if(alias.language!==data.language)continue;
  for(const term of alias.terms||[]){
   direct.add(fold(term));
   for(const lemma of searchIndex?.lemmasByRoman.get(romanKey(term,data.language))||[])direct.add(fold(lemma));
  }
 }
 const matchedConcepts=concepts.filter(concept=>{
  const variants=[concept.id,...Object.values(concept.modern||{}).flat(),...(concept.grc||[]),...(concept.la||[]),...(concept.entries||[])];
  return variants.some(v=>sameQuery(v)||aliasTerms.some(term=>fold(v)===fold(term)));
 });
 for(const concept of matchedConcepts){
  for(const term of concept[data.language]||concept.modern?.[data.language]||[]){
   targets.add(fold(term));
   const termKey=romanKey(term,data.language);
   for(const lemma of searchIndex?.lemmasByRoman.get(termKey)||[])targets.add(fold(lemma));
  }
  explanations.push(concept.id);
 }
 // For English words not present in Conceptus, find exact words in the
 // documented LSJ glossary. This is a lexicographic lead, not a translation.
 if(direct.size===1&&!searchIndex?.lemmasByRoman.has(key)&&!searchIndex?.formToLemmas.has(fold(q))&&!targets.size&&glossary?.lemmas&&/^[a-z]+(?:[ -][a-z]+)*$/i.test(q)&&q.length>=3){
  const norm=s=>String(s).toLowerCase().replace(/[^a-z]+/g," ").trim();
  const needle=" "+norm(q)+" ";
  const hits=[];
  for(const [lemma,item] of Object.entries(glossary.lemmas)){
   const g=" "+norm(item?.g||"")+" ";
   if(g.includes(needle))hits.push(lemma);
  }
  // Avoid silently treating a highly ambiguous English gloss as a verified lemma.
  if(hits.length>0&&hits.length<=8){
   hits.forEach(l=>targets.add(fold(l)));
   explanations.push("glosa inglesa LSJ: correspondencia orientativa");
  }
 }
 const explicitLemma=[...targets].map(k=>[...(searchIndex?.lemmasByRoman.get(romanKey(k,data.language))||[])][0]||k);
 const label=explicitLemma.slice(0,7).join(", ");
 return {key,direct,targets,label,concepts:explanations};
}
function locateQuery(query){
 const tokens=editionTokens(),q=unquoteQuery(query),key=romanKey(q,data.language),meaning=interpretQuery(q);
 const expanded=searchMode?.value==="lexical";
 const queryWords=[...q.matchAll(WORD_TOKEN)].map(m=>romanKey(m[0],data.language));
 if(!key||key.length<2)return [];
 const result=tokens.map((words,i)=>{
  const locations=[],forms=new Set();let literalCount=0,indexedCount=0,equivalentCount=0;
  if(queryWords.length>1){
   // Phrases were previously compared with one token, so could never match.
   for(let at=0;at<=words.length-queryWords.length;at++){
    if(!queryWords.every((word,j)=>word===words[at+j].key))continue;
    const a=words[at].start,b=words[at+queryWords.length-1].end;
    locations.push([a,b]);forms.add(data.passages[i].text.slice(a,b));literalCount++;at+=queryWords.length-1;
   }
   return {i,r:data.passages[i],locations,forms:[...forms],literalCount,indexedCount,equivalentCount};
  }
  for(const token of words){
   const literal=token.key===key;
   const indexed=expanded&&!literal&&[...token.lemmaSet].some(l=>meaning.direct.has(l));
   const equivalent=expanded&&!literal&&!indexed&&(meaning.targets.has(fold(token.original))||[...token.lemmaSet].some(l=>meaning.targets.has(l)));
   if(!literal&&!indexed&&!equivalent)continue;
   if(literal)literalCount++;else if(indexed)indexedCount++;else equivalentCount++;
   locations.push([token.start,token.end]);forms.add(token.original);
  }
  return {i,r:data.passages[i],locations,forms:[...forms],literalCount,indexedCount,equivalentCount};
 }).filter(x=>x.locations.length&&(searchScope?.value!=="chapter"||inCurrentChapter(x.i))).sort((a,b)=>{
   const rank=x=>x.literalCount?0:x.indexedCount?1:2;
   return rank(a)-rank(b)||a.i-b.i;
  });
 searchMeta=searchMode?.value==="literal"?"Búsqueda literal; admite diacríticos, grafías u/v e i/j y transliteración del griego.":meaning.label&&queryWords.length===1?"Equivalencias léxicas o glosas de consulta: "+meaning.label+". La acepción se verifica en cada pasaje.":
  "Coincidencias textuales y, en modo léxico, formas indexadas sin desambiguación contextual.";
 // For unknown/typo queries, show proposals but never put them in concordance.
 suggestions=[];
 if(!result.length&&searchIndex?.lemmasByRoman?.size&&key.length>=4){
  for(const [roman,lemmas] of searchIndex.lemmasByRoman){
   if(limitedDistance(roman,key,1)===1)for(const lemma of lemmas)suggestions.push({lemma,roman});
   if(suggestions.length>=7)break;
  }
 }
 return result;
}
function makeConcordanceExcerpt(text,from,to){
 const left=Math.max(0,from-95),right=Math.min(text.length,to+150);
 const node=document.createElement("span");node.className="search-passage-excerpt";
 if(left)node.append(document.createTextNode("…"));
 node.append(document.createTextNode(text.slice(left,from)));
 const mark=document.createElement("mark");mark.className="search-excerpt-hit";mark.textContent=text.slice(from,to);
 mark.title="Clic: consultar significado en el diccionario";
 node.append(mark,document.createTextNode(text.slice(to,right)));
 if(right<text.length)node.append(document.createTextNode("…"));
 return node;
}
function renderSearch(){
 const target=$("results");target.replaceChildren();
 const section=$("search-results-section");
 if(!search){results=[];resultPage=0;if(section)section.hidden=true;return}
 if(section)section.hidden=false;
 // The full indexed edition is scanned; Roman-letter queries transliterate Greek.
 results=locateQuery(search);
 const total=results.reduce((n,x)=>n+x.locations.length,0);
 const counts=results.reduce((n,x)=>[n[0]+x.literalCount,n[1]+x.indexedCount,n[2]+x.equivalentCount],[0,0,0]);
 const header=document.createElement("p");header.className="search-summary";
 header.textContent=results.length+" pasajes "+(searchScope?.value==="chapter"?"en el capítulo o unidad actual":"en toda la obra")+" · "+total+
   " apariciones: "+counts[0]+" textuales, "+counts[1]+" por formas indexadas y "+counts[2]+" por equivalencias léxicas. "+searchMeta;
 target.append(header);
 if(!results.length){
  const no=document.createElement("p");no.className="search-empty";
  no.textContent="No se encontraron pasajes con esta expresión en la edición "+(data.language==="grc"?"griega":data.language==="la"?"latina":"seleccionada")+
   ". El buscador distingue lemas y equivalencias documentadas. Las erratas se muestran como sugerencias; no como pasajes encontrados.";
  target.append(no);
  if(searchMode?.value==="literal"){
   const retry=document.createElement("button");retry.type="button";retry.className="lexical-suggestion";
   retry.textContent="Probar búsqueda ampliada";retry.addEventListener("click",()=>document.getElementById("mode-expanded")?.click());
   target.append(retry);
  }
  if(suggestions.length){
   const label=document.createElement("p");label.className="search-empty";label.textContent="Posibles correcciones (no son resultados): ";target.append(label);
   for(const suggestion of suggestions.slice(0,6)){
    const button=document.createElement("button");button.className="lexical-suggestion";
    button.type="button";button.textContent=suggestion.lemma;
    button.addEventListener("click",()=>{setQuery(suggestion.lemma);resultPage=0;renderSearch();if(results.length)select(results[0].i);});
    target.append(button);
   }
  }
  return;
 }
 const start=resultPage*SEARCH_PAGE_SIZE;
 const page=results.slice(start,start+SEARCH_PAGE_SIZE);
 const list=document.createElement("ol");list.className="search-passage-list";list.start=start+1;
 for(const {i,r,locations,forms,literalCount,indexedCount,equivalentCount} of page){
  const li=document.createElement("li"),button=document.createElement("button");
  button.type="button";button.className="search-passage-jump";
  const title=document.createElement("strong");title.textContent=unitLabel()+" "+displayLocus(r.locus)+(r.title?" · "+r.title:"")+
    (locations.length?" · "+locations.length+" "+(locations.length===1?"aparición":"apariciones"):" · coincidencia experimental");
  button.append(title);
  const kind=document.createElement("span");kind.className="search-passage-more";
  kind.textContent=[literalCount?literalCount+" textual(es)":"",indexedCount?indexedCount+" forma(s) indexada(s)":"",equivalentCount?equivalentCount+" equivalencia(s) léxica(s)":""].filter(Boolean).join(" · ");button.append(kind);
  if(forms?.length){const note=document.createElement("span");note.className="search-passage-more";note.textContent="Formas documentadas: "+forms.slice(0,6).join(", ")+(forms.length>6?"…":"");button.append(note);}
  if(locations.length){
   for(const [a,b] of locations.slice(0,3)){
    const excerpt=makeConcordanceExcerpt(r.text,a,b);excerpt.lang=data.language;
    button.append(excerpt);
   }
   if(locations.length>3){
    const more=document.createElement("span");more.className="search-passage-more";
    more.textContent="+"+(locations.length-3)+" apariciones más en este pasaje";button.append(more);
   }
  }else{
   const excerpt=document.createElement("span");excerpt.className="search-passage-excerpt";
   excerpt.textContent=r.text.slice(0,300)+(r.text.length>300?"…":"");excerpt.lang=data.language;
   button.append(excerpt);
  }
  button.addEventListener("click",event=>{
   const mark=event.target.closest?.("mark.search-excerpt-hit");
   if(mark&&LEX&&["la","grc"].includes(data.language)){
    const word=LEX.wordAt(event)||LEX.wordOfMark(mark);
    if(word&&/^[\p{L}\p{M}ʼ’\u0027-]+$/u.test(word)){
     void LEX.renderPanel($("lexicon"),word,{lang:data.language,work});
     $("lexicon").scrollIntoView({block:"nearest",behavior:"smooth"});return;
    }
   }
   select(i);
   $("passages").scrollIntoView({block:"start",behavior:"smooth"});
  });
  li.append(button);list.append(li);
 }
 target.append(list);
 const pages=Math.ceil(results.length/SEARCH_PAGE_SIZE);
 if(pages>1){
  const nav=document.createElement("div");nav.className="search-pagination";
  const previous=document.createElement("button");previous.type="button";previous.textContent="← Resultados anteriores";previous.disabled=resultPage===0;
  const label=document.createElement("span");label.textContent="Resultados "+(start+1)+"–"+Math.min(start+SEARCH_PAGE_SIZE,results.length)+" de "+results.length;
  const next=document.createElement("button");next.type="button";next.textContent="Más resultados →";next.disabled=resultPage>=pages-1;
  previous.addEventListener("click",()=>{resultPage--;renderSearch()});
  next.addEventListener("click",()=>{resultPage++;renderSearch()});
  nav.append(previous,label,next);target.append(nav);
 }
}

function morphology(token){
 const t=fold(token),x=t.toLowerCase();let possibilities=[];
 if(/(nt|ntur|mus|tis|tur|tur|bat|bant|bit|bunt|avit|ebat|erat|erunt|isse|are|ere|ire)$/.test(x))
  possibilities.push("Posible forma verbal; tiempo, persona y conjugación no establecidos");
 if(/(us|um|is|ae|am|em|ibus|orum|arum|as|os)$/.test(x))
  possibilities.push("Posible flexión nominal o adjetival; caso y número no establecidos");
 if(/(que|ve|ne)$/.test(x))possibilities.push("Posible enclítica: revisar contexto");
 if(!possibilities.length)possibilities.push("Forma no clasificada por reglas de terminación");
 const box=$("lexicon");box.replaceChildren();
 const strong=document.createElement("strong");strong.textContent="Forma observada: "+token;box.append(strong);
 const info=document.createElement("p");info.textContent=possibilities.join(" · ")+". Análisis sintáctico contextual no certificado.";box.append(info);
 const link=document.createElement("a");link.href="https://atlas.perseus.tufts.edu/";link.target="_blank";link.rel="noopener noreferrer";link.textContent="Consultar léxico y formas en Perseus ATLAS ↗";box.append(link);
}
if(LEX)LEX.attachClick($("passages"),$("lexicon"),()=>(data&&["la","grc"].includes(data.language))?{lang:data.language,work}:null);
else{
$("passages").addEventListener("dblclick",()=>{if(data?.language!=="la")return;const selection=window.getSelection()?.toString()?.trim();if(selection&&/^[A-Za-zÀ-ž]{3,40}$/.test(selection))morphology(selection)});
}
let manuscriptRequest=null;
async function showHoldingLibraries(){
 const host=$("reader-manuscripts");if(!host)return;
 const h=document.createElement("strong");h.textContent="Códices y bibliotecas custodias";
 const p=document.createElement("p");
 const link=(root,label,url)=>{
  if(!/^https:\/\//.test(url||""))return;
  const a=document.createElement("a");a.href=url;a.target="_blank";a.rel="noopener noreferrer";a.textContent=label;root.append(a);
 };
 host.replaceChildren(h);
 try{
  if(!manuscriptRequest)manuscriptRequest=fetch("data/bibliotheca-testimonia-verified.json")
   .then(r=>{if(!r.ok)throw Error("HTTP "+r.status);return r.json()})
   .catch(e=>{manuscriptRequest=null;throw e});
  const catalog=await manuscriptRequest;
  const items=(catalog.records||[]).filter(x=>Array.isArray(x.workIds)&&x.workIds.includes(work))
   .sort((a,b)=>(Number.isFinite(a.dateStart)?a.dateStart:99999)-(Number.isFinite(b.dateStart)?b.dateStart:99999));
  if(!items.length){
   p.textContent="No hay todavía un testimonio material individualizado en el registro de esta obra. No se infiere ausencia de manuscritos.";
   host.append(p);
  }else{
   p.textContent=items.length+" testimonio(s) identificados. Orden cronológico del registro local, no afirmación del códice más antiguo conservado universalmente.";
   host.append(p);
   const list=document.createElement("ul");list.style.cssText="margin:8px 0;padding-left:22px";
   for(const ms of items.slice(0,8)){
    const li=document.createElement("li");li.style.margin="7px 0";
    const title=document.createElement("strong");
    title.textContent=[ms.title||ms.shelfmark,ms.date].filter(Boolean).join(" · ");
    li.append(title,document.createTextNode(" — "+[ms.library,ms.shelfmark].filter(Boolean).join(" · ")));
    if(ms.coverage){const small=document.createElement("div");small.textContent="Contenido conservado: "+ms.coverage;li.append(small)}
    const sources=document.createElement("div");sources.style.cssText="display:flex;flex-wrap:wrap;gap:12px";
    link(sources,"Catálogo de la biblioteca",ms.record||ms.verificationUrl);
    link(sources,"Leer folios",ms.viewer||ms.localViewer);
    link(sources,"IIIF",ms.manifest);
    if(sources.childNodes.length)li.append(sources);
    list.append(li);
   }
   host.append(list);
  }
 }catch(err){p.textContent="No se pudo cargar el registro de manuscritos. Consulte la ficha codicológica individual.";host.append(p)}
 const foot=document.createElement("p");
 link(foot,"Ficha codicológica y filológica completa","https://vitruvius-digital-library.org/classics-work-record.html?work="+encodeURIComponent(work));
 host.append(foot);
}
let editionRequest=0;
let editionLabelsPromise;
function editorialLabels(){
 return editionLabelsPromise||=(fetch("data/classics-corpus/edition-list-labels.json",{cache:"no-cache"})
  .then(r=>r.ok?r.json():null).then(j=>j?.works||{}).catch(()=>({})));
}
// Catullus' registered Ellis HTML edition is a source, not a new corpus.
function isCatullusHtml(e){return e?.workId==="catullus-carmina"&&e.language==="la"&&e.format==="html-text"&&e.path==="corpus/catullus-carmina-la.html";}
function romanPoem(s){
 if(!/^[IVXLCDM]+$/.test(s))return 0;
 const values={I:1,V:5,X:10,L:50,C:100,D:500,M:1000};
 let n=0,last=0;
 for(const c of [...s].reverse()){const v=values[c];n+=v<last?-v:v;last=Math.max(last,v);}
 return n;
}
function readCatullusHtml(html){
 const doc=new DOMParser().parseFromString(html,"text/html"),passages=[],seen=new Set();
 for(const article of doc.querySelectorAll("article.poem[data-number]")){
  const roman=article.dataset.number||"",number=romanPoem(roman);
  const verse=article.querySelector("pre.verses"),apparatus=article.querySelector("details.apparatus pre");
  if(!number||number>116||[18,19,20].includes(number)||seen.has(number)||article.id!=="carmen-"+roman||!verse?.textContent.trim())throw Error("La numeración de la edición de Ellis no coincide");
  seen.add(number);
  passages.push({locus:String(number),title:"Carmen "+roman,text:verse.textContent.trim(),readingNotes:apparatus?.textContent.trim()?[{kind:"textual",text:apparatus.textContent}]:[],sourceAnchor:article.id});
 }
 if(passages.length!==113||passages.some((x,i)=>i&&Number(x.locus)<=Number(passages[i-1].locus)))throw Error("No se recuperaron los 113 poemas de la edición registrada");
 return {workId:"catullus-carmina",language:"la",sourceType:"html-text",
  source:"corpus/catullus-carmina-la.html",attribution:"Catullus · Catulli Carmina · Robinson Ellis, Oxford, Clarendon Press, 1904 · Project Gutenberg 23294",
  editor:"Robinson Ellis",sourceUrn:"urn:cts:latinLit:phi0472.phi001",license:"Fuente y créditos en la edición HTML registrada",
  alignment:"Correspondencia nominal por número de poema, no por verso; XVIII–XX ausentes en Ellis. Aparato crítico conservado en la edición HTML.",
  editorialStatus:"Edición latina de Ellis (1904); 113 poemas numerados, no facsímil ni cotejo manuscrito propio.",passages};
}
async function load(language,requestId){
 const resourceRequest=loadSearchResources(language).catch(err=>{console.warn("Índice léxico complementario no disponible",err);return null});
 const selected=editionSelect?.value||p.get("edition")||"";
 const indexed=hostedEditions.find(e=>e.language===language&&editionMatches(e,selected))||hostedEditions.find(e=>e.language===language);
 const path=indexed?.path||base+language+".json";
 let corpus=null;
 // An optional mirror/certificate request must not block a readable edition.
 const readPath=async()=>{const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),12000);try{
  const response=await fetch(path,{signal:ctrl.signal});
  if(!response.ok)throw Error("HTTP "+response.status);return isCatullusHtml(indexed)?readCatullusHtml(await response.text()):await response.json();
 }finally{clearTimeout(timer)}};
 try{corpus=await readPath()}catch(error){
  if(indexed?.format==="json-passages"&&/^data\/classics-corpus\/[a-z0-9-]+\.json$/.test(path)){
   corpus=await Promise.race([import("./classics-r2-mirror.mjs?v=20261127-1").then(m=>m.loadCertifiedMirror(path,{workId:indexed.sourceWorkId||work,language})).catch(()=>null),new Promise(resolve=>setTimeout(()=>resolve(null),14000))]);
  }
  if(!corpus)throw Error("No se pudo recuperar la edición "+language+" · "+error.message);
 }
 if(indexed?.format==="structured-bilingual"){
  if(!Array.isArray(corpus.passages)||!corpus.passages.length||!["la","es","en","fr"].includes(language))throw Error("Edición estructurada no disponible");
  const editorial=corpus;
  corpus={
   workId:work,language,sourceType:"structured-bilingual",
   source:editorial.source?.filename||indexed.path,
   attribution:"Vitruvio · "+(editorial.edition||indexed.edition||"edición")+" · "+(editorial.version||"")+" · Diego A. Kurilo",
   license:"Edición académica con derechos y procedencia según el fichero de origen",
   alignment:"Paralelo por loci editoriales; las recensiones difieren y su igualdad textual no se presume.",
   editorialStatus:"Texto de edición estructurada, no OCR ni colación autóptica",
   passages:editorial.passages.map(item=>({
    locus:String(item.locus||""),text:language==="la"?item.latin:item.translation
   })).filter(item=>item.locus&&typeof item.text==="string"&&item.text.trim())
  };
 }
 const minimumText=indexed?.sha256&&indexed.passages>0?12:350;
 if(corpus.workId!==(indexed?.sourceWorkId||work)||corpus.language!==language||!Array.isArray(corpus.passages)||!corpus.passages.length||corpus.passages.reduce((n,p)=>n+(typeof p.text==="string"?p.text.trim().length:0),0)<minimumText)throw Error("El documento no pasó validación de integridad");
 const editionSearchIndex=null;
 // Only the most recent selection may replace the visible edition and index.
 if(requestId!==editionRequest)return;
 if(work==="apuleius-metamorphoses"&&language==="es"){
  // Never block access to any of the 312 original anthology units on optional metadata.
  // The note is visible immediately; the provenance file may refine it asynchronously.
  const fallback="Esta antología histórica conserva sus 312 unidades textuales sin recortar. t22–t245 corresponden provisionalmente a la narración de Metamorfosis; las restantes unidades y paratextos se conservan íntegros. No hay alineación certificada por loci con el latín.";
  corpus={...corpus,alignment:(corpus.alignment||"")+" "+fallback};
  const savedCorpus=corpus;
  const abort=new AbortController();
  const timeout=setTimeout(()=>abort.abort(),4000);
  fetch("data/classics-corpus/source-scope.json",{signal:abort.signal})
   .then(r=>r.ok?r.json():null)
   .then(scopes=>{
    const scope=(scopes?.entries||[]).find(x=>x.workId===work&&x.language===language&&x.sourcePath===path);
    if(!scope?.noteEs||data!==savedCorpus)return;
    data={...data,alignment:(savedCorpus.alignment||"").replace(fallback,scope.noteEs)};
    $("method-note").textContent=data.editorialStatus+". "+data.alignment+". Fuente y atribución: "+data.attribution;
    $("toc-help").textContent=data.alignment;
   })
   .catch(()=>{})
   .finally(()=>clearTimeout(timeout));
 }

 if(ACADEMIC)try{corpus=await ACADEMIC.prepare(corpus)}catch(err){console.warn("Notas editoriales opcionales no disponibles",err)}
 if(requestId!==editionRequest)return;
 data=corpus;active=0;resultPage=0;searchIndex=editionSearchIndex;
 resourceRequest.then(index=>{if(requestId!==editionRequest||data!==corpus)return;searchIndex=index;if(search&&searchMode?.value!=="literal"){setQuery(input.value);renderSearch();select(active)}}).catch(()=>{});
 void showHoldingLibraries();
 // The lexical index is optional; source text and literal search always remain available.
 $("source-title").textContent=corpus.attribution+" · "+corpus.passages.length+" unidades textuales";
 const sourceBox=$("reader-source-identification");
 if(sourceBox){
  const mk=(tag,value)=>{const e=document.createElement(tag);e.textContent=value;return e};
  sourceBox.replaceChildren();
  const original=["grc","la"].includes(language);
  const workName=work==="homer-odyssey"?"Homero · Odisea":work;
  sourceBox.append(mk("strong","Identificación de la versión en lectura · "+workName));
  sourceBox.append(mk("p",original?
   "Texto en lengua original ("+(language==="grc"?"griego antiguo":"latín")+"): edición/transcripción moderna de una obra antigua; no es una traducción.":
   "Traducción al "+({en:"inglés",es:"castellano",fr:"francés",it:"italiano",de:"alemán",pt:"portugués"}[language]||language)+"."));
  const add=(label,value)=>{if(value){const row=mk("p",label+": "+value);row.style.margin="4px 0";sourceBox.append(row)}};
  add("Fuente declarada por el archivo",corpus.attribution||indexed?.sourceDescription||corpus.source);
  add("Edición o referencia bibliográfica",corpus.chicago18Bibliography||indexed?.editionCitation||[corpus.readingMetadata?.title,corpus.readingMetadata?.volume?"vol. "+corpus.readingMetadata.volume:null,corpus.readingMetadata?.place,corpus.readingMetadata?.publisher,corpus.readingMetadata?.date].filter(Boolean).join(" · ")||"Consultar el registro editorial de la fuente");
  if(!original){
   const translator=mk("p","Traductor: "+(corpus.translator||indexed?.translator||"No acreditado para este archivo"));
   const date=mk("p","Año de publicación: "+(corpus.publicationYear||corpus.translationYear||indexed?.publicationYear||indexed?.translationYear||"No documentado"));
   sourceBox.append(translator,date);
   editorialLabels().then(labels=>{
    if(requestId!==editionRequest||!translator.isConnected)return;
    const ed=(labels[work]||[]).find(e=>e.path===path&&e.language===language);
    if(!ed)return;
    if(ed.translator)translator.textContent="Traductor: "+ed.translator;
    if(ed.publicationYear)date.textContent="Año de publicación: "+ed.publicationYear;
   });
  }
  else add("Editor del texto",corpus.editor||indexed?.editor||corpus.readingMetadata?.editor||"Consultar el registro editorial de la fuente");
  add("Versión/URN",corpus.ctsUrn||corpus.sourceUrn||indexed?.sourceUrn||indexed?.urn||"Sin identificador de edición acreditado");
  if(isCatullusHtml(indexed)){const link=document.createElement("a");link.href=indexed.path;link.textContent="Consultar edición Ellis íntegra y aparato crítico por poema ↗";sourceBox.append(link);}
  if(work==="homer-odyssey"){
   const ref=mk("p","Referencia editorial externa: Perseus/Scaife documenta la edición griega de A. T. Murray (1919) y su traducción inglesa. No se atribuye automáticamente a este archivo sin cotejar sus metadatos.");
   const a=document.createElement("a");a.href="https://atlas.perseus.tufts.edu/library/urn:cts:greekLit:tlg0012.tlg002/";a.target="_blank";a.rel="noopener noreferrer";a.textContent="Consultar versiones de la Odisea en Perseus ↗";
   sourceBox.append(ref,a);
  }
 }
 const declaredAlignment=corpus.alignment||"No existe alineación filológica certificada entre este texto, traducciones y manuscritos.";
 const sourceCoverage=indexed?.sourceWorkId?indexed.sourceDescription:"";
 $("method-note").textContent=[corpus.editorialStatus,declaredAlignment,sourceCoverage,"Fuente y atribución: "+corpus.attribution].filter(Boolean).join(" · ");
 $("attribution").textContent=(corpus.chicago18Bibliography?"Referencia bibliográfica (Chicago, 18.ª ed.): "+corpus.chicago18Bibliography+" · ":"")+corpus.source+" · "+corpus.license+" · La biblioteca no atribuye traducciones al códice; toda comparación requiere cotejo filológico.";
 $("toc-help").textContent=sourceCoverage||declaredAlignment;
 const u=new URL(location.href);u.searchParams.set("lang",language);
 if(hostedEditions.filter(e=>e.language===language).length>1)
  u.searchParams.set("edition",editionKey(indexed));
 else u.searchParams.delete("edition");
 history.replaceState(null,"",u);
 renderToc();
 const locus=new URLSearchParams(location.search).get("locus");
 const at=ACADEMIC?ACADEMIC.findLocus(data.passages,locus):data.passages.findIndex(x=>x.locus===locus);
 const chosen=at>=0?at:0;active=chosen;setQuery(input.value||"");
 if(search){renderSearch();const first=results[0]?.i;const anchored=results.some(x=>x.i===at);select(anchored?at:Number.isInteger(first)?first:chosen)}
 else{renderSearch();select(chosen)}
 if(locus&&at<0){
  // Do not silently present the first passage as the requested citation.
  const message="El locus solicitado no coincide con una unidad única de esta edición: "+locus+". Se muestra el primer pasaje disponible; compruebe el índice y la referencia CTS.";
  if($("locus-status"))$("locus-status").textContent=message;
  if($("method-note"))$("method-note").textContent=message;
 }
 if(window.parent!==window)window.parent.postMessage({type:"vitruvia-parallel-ready",work,lang:language,count:data.passages.length},"*");
}
async function swap(lang){
 const requestId=++editionRequest;
 try{await load(lang,requestId)}catch(err){
  if(requestId!==editionRequest)return;
  console.error("Classics reader failed to load",work,lang,err);$("source-title").textContent=err.message;data=null;$("passages").textContent="No se puede mostrar esta traducción sin un archivo local acreditado.";
 }
}
const setTitle=t=>{$("work-title").textContent=t;document.title=t+" · Bibliotheca Graeca et Latina"};if(allowed[work])setTitle(allowed[work]);$("codex-link").href="bibliotheca-graeca-latina.html?work="+work+"&view=triplecodex";
$("locus-form")?.addEventListener("submit",event=>{
 event.preventDefault();if(!data)return;
 const value=$("locus-query").value.trim();
 const i=ACADEMIC?ACADEMIC.findLocus(data.passages,value):data.passages.findIndex(x=>x.locus===value);
 if(i<0){$("locus-status").textContent="No se encontró un locus único en esta edición. Seleccione una unidad del índice.";return}
 select(i);$("passages").scrollIntoView({block:"nearest"});
});
$("language").addEventListener("change",e=>{
 selectHostedEdition(e.target.value);
 swap(e.target.value);
});
editionSelect?.addEventListener("change",()=>swap(langSelect.value));
$("find").addEventListener("click",()=>{
 if(!data)return;
 setQuery(input.value);resultPage=0;renderSearch();
 // Stay on the selected locus when it contains a real match. Jump to the
 // first occurrence only if the current passage has no matching form.
 const selected=results.some(row=>row.i===active)?active:results.length?results[0].i:active;
 select(selected);
});
function syncSearchModeButtons(){
 for(const [mode,id] of [["literal","mode-exact"],["lexical","mode-expanded"]]){
  $(id)?.setAttribute("aria-pressed",String(searchMode?.value===mode));
 }
}
for(const [mode,id] of [["literal","mode-exact"],["lexical","mode-expanded"]]){
 $(id)?.addEventListener("click",()=>{
  if(!searchMode)return;
  searchMode.value=mode;searchMode.dispatchEvent(new Event("change"));
 });
}
syncSearchModeButtons();
function syncSearchScopeButtons(){
 for(const [scope,id] of [["chapter","scope-chapter"],["book","scope-book"]]){
  $(id)?.setAttribute("aria-pressed",String(searchScope?.value===scope));
 }
}
for(const [scope,id] of [["chapter","scope-chapter"],["book","scope-book"]]){
 $(id)?.addEventListener("click",()=>{
  if(!searchScope)return;
  searchScope.value=scope;
  searchScope.dispatchEvent(new Event("change"));
 });
}
syncSearchScopeButtons();
searchMode?.addEventListener("change",()=>{syncSearchModeButtons();$("find").click()});
searchScope?.addEventListener("change",()=>{
 syncSearchScopeButtons();
 if(!data)return;resultPage=0;searchScope.dataset.lastChapter=String(chapterKey(data.passages[active])||data.passages[active].locus);
 renderSearch();select(active);
});
/* Same-origin parallel study: independent literal queries and amber highlights. */
window.addEventListener("message",event=>{
 if(event.origin!==location.origin||event.source!==window.parent||window.parent===window)return;
 const cmd=event.data;
 if(!cmd||cmd.type!=="vitruvia-parallel-find"||cmd.work!==work||cmd.lang!==data?.language||typeof cmd.query!=="string")return;
 if(searchMode){searchMode.value="literal";syncSearchModeButtons();}
 setQuery(cmd.query.slice(0,120));resultPage=0;renderSearch();
 if(results.length)select(results[0].i);else select(active);
 window.parent.postMessage({type:"vitruvia-parallel-search-result",work,lang:data.language,sections:results.length},location.origin);
});
input.addEventListener("keydown",e=>{if(e.key==="Enter"){$("find").click()}});
$("hit-prev")?.addEventListener("click",()=>focusHit(-1));$("hit-next")?.addEventListener("click",()=>focusHit(1));
$("clear").addEventListener("click",()=>{setQuery("");resultPage=0;renderSearch();if(data)select(active)});
$("print").addEventListener("click",()=>window.print());
// Apariencia funcional: variables CSS compartidas por lector independiente y panel comparado.
const READER_STYLE_KEY="vitruvia.classic.appearance.v3."+work;
const OLD_COLOR_KEY="vitruvia.classic.colors."+work;
const APPEARANCE_DEFAULTS=Object.freeze({background:"#18191b",foreground:"#e5e5e5",font:"serif",size:20,italic:false,align:"justify"});
const appearance={...APPEARANCE_DEFAULTS};
const validHex=x=>typeof x==="string"&&/^#[0-9a-f]{6}$/i.test(x);
const invertHex=x=>"#"+[1,3,5].map(i=>(255-parseInt(x.slice(i,i+2),16)).toString(16).padStart(2,"0")).join("");
function validAppearance(obj){
 if(!obj||typeof obj!=="object")return;
 if(validHex(obj.background))appearance.background=obj.background;
 if(validHex(obj.foreground))appearance.foreground=obj.foreground;
 if(Object.hasOwn(PARALLEL_FONTS,obj.font))appearance.font=obj.font;
 if(Number.isInteger(obj.size)&&obj.size>=14&&obj.size<=38)appearance.size=obj.size;
 if(typeof obj.italic==="boolean")appearance.italic=obj.italic;
 if(["justify","left"].includes(obj.align))appearance.align=obj.align;
}
function paintAppearance(persist=true){
 const reader=document.querySelector(".reader");
 if(!reader)return;
 const vars={
  "--reader-bg":appearance.background,"--reader-fg":appearance.foreground,
  "--reader-font":PARALLEL_FONTS[appearance.font],"--reader-size":appearance.size+"px",
  "--reader-italic":appearance.italic?"italic":"normal","--reader-align":appearance.align
 };
 for(const [key,value] of Object.entries(vars))reader.style.setProperty(key,value);
 // Color y tipografía exclusivamente en los textos del lector, NO en toda la página.
 reader.style.setProperty("--cl-translation-bg",appearance.background);
 reader.style.setProperty("--cl-translation-fg",appearance.foreground);
 reader.style.setProperty("--cl-shared-bg",appearance.background);
 reader.style.setProperty("--cl-shared-fg",appearance.foreground);
 if(document.documentElement.dataset.readerPageTheme==="custom")
  delete document.documentElement.dataset.readerPageTheme;
 $("reader-bg").value=appearance.background;$("reader-fg").value=appearance.foreground;
 $("reader-font").value=appearance.font;$("reader-size").textContent=appearance.size+" px";
 $("reader-italic").setAttribute("aria-pressed",String(appearance.italic));
 $("reader-align").setAttribute("aria-pressed",String(appearance.align==="justify"));
 $("reader-align").textContent=appearance.align==="justify"?"Justificado":"Alineado a izquierda";
 if(persist)try{localStorage.setItem(READER_STYLE_KEY,JSON.stringify(appearance))}catch{}
}
function applyParentAppearance(cmd){
 // La barra del lector paralelo controla únicamente el panel correspondiente.
 if(validHex(cmd.background))appearance.background=cmd.background;
 if(validHex(cmd.foreground))appearance.foreground=cmd.foreground;
 if(Object.hasOwn(PARALLEL_FONTS,cmd.font))appearance.font=cmd.font;
 if(Number.isInteger(cmd.size)&&cmd.size>=14&&cmd.size<=38)appearance.size=cmd.size;
 paintAppearance(false);
}
try{
 const saved=JSON.parse(localStorage.getItem(READER_STYLE_KEY)||"null");
 if(saved)validAppearance(saved);
 else{
  const legacy=JSON.parse(localStorage.getItem(OLD_COLOR_KEY)||"null");
  if(legacy)validAppearance({background:legacy.bg,foreground:legacy.fg});
 }
}catch{}
if(["#fffdf7","#e6d5b7"].includes(appearance.background.toLowerCase())){appearance.background="#18191b";appearance.foreground="#e5e5e5";}
if(p.get("parallel")==="1")document.documentElement.dataset.parallelView="true";
paintAppearance(false);
for(const [id,bg,fg] of [
 ["reader-ivory","#242426","#e5e5e5"],["reader-sepia","#202023","#dddde0"],["reader-night","#101011","#e5e5e5"]
]){
 $(id).addEventListener("click",()=>{appearance.background=bg;appearance.foreground=fg;paintAppearance()});
}
$("reader-invert").addEventListener("click",()=>{
 appearance.background=invertHex(appearance.background);appearance.foreground=invertHex(appearance.foreground);paintAppearance();
});
$("reader-bg").addEventListener("input",e=>{if(validHex(e.target.value)){appearance.background=e.target.value;paintAppearance()}});
$("reader-fg").addEventListener("input",e=>{if(validHex(e.target.value)){appearance.foreground=e.target.value;paintAppearance()}});
$("reader-font").addEventListener("change",e=>{if(Object.hasOwn(PARALLEL_FONTS,e.target.value)){appearance.font=e.target.value;paintAppearance()}});
$("reader-smaller").addEventListener("click",()=>{appearance.size=Math.max(14,appearance.size-2);paintAppearance()});
$("reader-larger").addEventListener("click",()=>{appearance.size=Math.min(38,appearance.size+2);paintAppearance()});
$("reader-italic").addEventListener("click",()=>{appearance.italic=!appearance.italic;paintAppearance()});
$("reader-align").addEventListener("click",()=>{appearance.align=appearance.align==="justify"?"left":"justify";paintAppearance()});
$("reader-reset").addEventListener("click",()=>{Object.assign(appearance,APPEARANCE_DEFAULTS);paintAppearance()});

$("prev").addEventListener("click",()=>select(active-1));$("next").addEventListener("click",()=>select(active+1));
(async()=>{
 try{
  const catalog=await Promise.race([fetch("data/bibliotheca-graeca-latina-I-bce-I-ce.json").then(r=>r.ok?r.json():{}).catch(()=>({})),new Promise(resolve=>setTimeout(()=>resolve({}),2000))]);
  const record=(catalog.works||[]).find(x=>x.id===work);
  // The search registry is the canonical list of hosted, searchable JSON editions.
  // The bibliographic catalogue may lag behind, notably with partial translations.
  const registry=await fetch("data/classics-corpus/search-registry.json").then(r=>{if(!r.ok)throw Error("Registro editorial no disponible");return r.json()});
  // El registro editorial, no una lista fija de obras, decide qué ediciones se pueden enfrentar.
  const hosted=(registry.entries||[]).filter(e=>e.workId===work&&(isCatullusHtml(e)||(
   ["json-passages","structured-bilingual"].includes(e.format)&&
   ["grc","la","es","en","fr","it","de","pt"].includes(e.language)&&
   (/^data\/(?:classics-corpus|structured|lexicon\/fontes)\/[a-z0-9/_-]+\.json$/.test(e.path||"")||
    /^https:\/\/libros\.vitruvius-digital-library\.org\/corpus\/[a-z0-9_-]+\.json$/.test(e.path||"")))));
  if(!hosted.length){
   // Some older, fully readable classics are hosted as edition-specific HTML
   // (e.g. Cicero De officiis). A JSON-only viewer cannot render their pages.
   // Open the documented edition directly instead of showing an empty reader.
   const html=(registry.entries||[]).filter(e=>e.workId===work&&e.format==="html-text"&&
    ["grc","la","es","en","fr","it","de","pt"].includes(e.language)&&
    /^corpus\/[a-z0-9/_-]+\.html$/.test(e.path||""));
   const requested=p.get("lang");
   const chosen=html.find(e=>e.language===requested)||
    html.find(e=>e.language==="la")||html.find(e=>e.language==="grc")||html[0];
   if(chosen){
    $("source-title").textContent="Abriendo la edición de "+chosen.language.toUpperCase()+" en su lector textual…";
    const url=new URL(chosen.reader&&/^corpus\/[a-z0-9/_-]+\.html$/.test(chosen.reader)?chosen.reader:chosen.path,location.href);
    if(p.get("q"))url.searchParams.set("q",p.get("q"));
    location.replace(url.href);
    return;
   }
   throw Error("Esta obra no tiene una edición textual compatible registrada. Consulte la ficha académica.");
  }
   hostedEditions=hosted;
  if(!allowed[work])setTitle((record?.author||hosted[0].author)+" · "+(record?.title||hosted[0].title));
  const available=new Set(hosted.map(e=>e.language));
  for(const o of [...langSelect.options])if(!available.has(o.value))o.remove();
  if(![...langSelect.options].some(o=>o.value===p.get("lang")))langSelect.value=available.has("grc")?"grc":available.has("la")?"la":langSelect.options[0]?.value||"en";
  else langSelect.value=p.get("lang");
  selectHostedEdition(langSelect.value,p.get("edition")||"",record?.corpusFiles?.[langSelect.value]||"");
  await swap(langSelect.value);
 }catch(err){$("source-title").textContent=err.message;$("method-note").textContent="No se pudo cargar esta edición. Consulte la ficha de la obra y sus fuentes; el error de acceso no indica que el texto falte en el catálogo."}
})();
})();
