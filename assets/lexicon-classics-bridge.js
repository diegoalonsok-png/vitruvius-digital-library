/* Lexicon → Bibliotheca: on-demand exact full-text search across registered editions.
   No fabricated lemmata, translations, or alignment. Uses the same registry as Vitruvia.
 */
(()=>{
"use strict";
const input=document.getElementById("lx-q"),results=document.getElementById("lx-results");
if(!input||!results)return;
const parent=document.createElement("section");parent.id="lx-classics-bridge";
parent.className="lx-library-bridge";
const title=document.createElement("h3");title.textContent="Bibliotheca · búsqueda en todas las ediciones indexadas";
title.className="lx-library-heading";
const note=document.createElement("p");note.textContent="Buscar la forma exacta en los textos clásicos griegos, latinos y las traducciones alojadas. No sustituye la lematización de Lexicon ni supone que las versiones estén alineadas por loci.";
note.className="lx-library-note";
const button=document.createElement("button");button.type="button";button.textContent="Buscar término en el corpus completo";
button.className="lx-library-button";
const semantic=document.createElement("button");semantic.type="button";semantic.textContent="Buscar conceptos documentados";semantic.className="lx-library-button";
const status=document.createElement("p");status.setAttribute("role","status");status.className="lx-library-status";
const list=document.createElement("div");list.className="lx-library-list";list.id="lx-library-passages";list.tabIndex=-1;
const workSummary=document.createElement("section");workSummary.className="lx-library-work-overview";
workSummary.hidden=true;workSummary.setAttribute("aria-label","Libros que contienen la palabra y frecuencias por edición");
const controls=document.createElement("div");controls.className="lx-library-actions";controls.append(button,semantic);
const translationLabel=document.createElement("label");translationLabel.className="lx-library-translation-label";
translationLabel.textContent="Traducción del pasaje · ";
const translationSelect=document.createElement("select");
translationSelect.id="lx-library-translation-lang";translationSelect.setAttribute("data-content-language","");
translationSelect.setAttribute("aria-label","Idioma para traducir los pasajes de la obra seleccionada");
for(const [code,name] of [["es","Español"],["en","English"],["fr","Français"]]){
 const option=document.createElement("option");option.value=code;option.textContent=name;translationSelect.append(option);
}
translationSelect.value="en";
translationLabel.append(translationSelect);controls.append(translationLabel);
const styles=document.createElement("style");
const selectedTitleStyle=document.createElement("style");selectedTitleStyle.textContent="#lx-classics-bridge h4.lx-selected-work-title{font:600 clamp(24px,2.1vw,34px)/1.3 Georgia,serif!important;color:#e2bf80!important;margin:24px 0 8px!important;overflow-wrap:anywhere}html[data-theme=\"light\"] #lx-classics-bridge h4.lx-selected-work-title{color:#795322!important}#lx-classics-bridge .lx-selected-work-term{font:400 14px/1.4 system-ui;color:inherit;opacity:.8;margin:0 0 12px}";document.head.appendChild(selectedTitleStyle);
selectedTitleStyle.textContent+="#lx-classics-bridge h4.lx-selected-work-title .lx-selected-work-reader{display:inline-flex;vertical-align:middle;margin-inline-start:16px;padding:6px 12px;border:1px solid currentColor;border-radius:6px;font:500 13px/1.4 system-ui!important;color:inherit!important;text-decoration:none!important;white-space:normal;letter-spacing:0}#lx-classics-bridge .lx-selected-work-reader:hover{text-decoration:underline!important}";
const locusLayoutStyle=document.createElement("style");locusLayoutStyle.textContent="#lx-classics-bridge .lx-passage-locus{font:600 15px/1.5 system-ui;color:#d7b77e;margin:8px 0 10px;overflow-wrap:anywhere}html[data-theme=\"light\"] #lx-classics-bridge .lx-passage-locus{color:#795322}#lx-classics-bridge .lx-library-result .lx-library-excerpt,#lx-classics-bridge .lx-library-result .lx-auto-passage>p,#lx-classics-bridge .lx-library-result .lx-library-translation-text{box-sizing:border-box;text-align:justify!important;text-align-last:start!important;padding-inline:clamp(8px,1.5vw,24px);hyphens:auto;overflow-wrap:break-word}#lx-classics-bridge .lx-library-result .lx-auto-passage>p{white-space:pre-wrap}";document.head.appendChild(locusLayoutStyle);
styles.textContent=".lx-library-translation-label{display:inline-flex;align-items:center;gap:7px;flex-wrap:wrap;font:12px system-ui;color:inherit}.lx-library-translation-label select{border:1px solid #555;background:#19191b;color:#eee;border-radius:4px;padding:7px}.lx-library-parallel{border-left:2px solid #ab8648;padding:6px 12px;margin:8px 0 16px;background:rgba(80,70,50,.10)}.lx-library-parallel .lx-library-translation-text{white-space:pre-wrap;line-height:1.65;margin:6px 0;color:inherit}.lx-library-parallel .lx-library-translation-title{font:600 12px system-ui;color:#d9ae67;margin:2px 0}.lx-library-parallel .lx-library-translation-note{font:11px/1.5 system-ui;color:#aaa}.lx-library-parallel a{font-size:12px;text-decoration:underline;text-underline-offset:3px}";
styles.textContent+="\n#lx-classics-bridge .lx-library-highlight .lx-library-word{display:inline;position:relative;vertical-align:baseline;font:inherit;color:#241b06;background:#f2d46b;border:0;border-radius:2px;padding:1px 2px;margin:0;text-align:inherit;cursor:pointer;text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:3px;text-decoration-color:#70571c}\n#lx-classics-bridge .lx-library-highlight .lx-library-word:hover,#lx-classics-bridge .lx-library-highlight .lx-library-word:focus-visible{background:#f7bb31;color:#17100a;outline:2px solid #9d6a00;outline-offset:2px}\n#lx-classics-bridge .lx-library-dictionary{border:1px solid #5a5242;border-left:3px solid #e6bc61;border-radius:6px;background:#181819;padding:10px 14px;margin:11px 0 15px;color:#ededed;min-width:0}\n#lx-classics-bridge .lx-library-dictionary>summary{cursor:pointer;font:600 13px/1.5 system-ui;color:#f1d38c;overflow-wrap:anywhere}\n#lx-classics-bridge .lx-library-dictionary .cl-dict{margin-top:8px;color:inherit;--muted:#bababa;--line:#4b4b4d}\n#lx-classics-bridge .lx-library-dictionary .cl-dict .cl-entry{border-left-color:#cfa94d}\n#lx-classics-bridge .lx-library-dictionary .cl-dict .cl-gloss{line-height:1.6;overflow-wrap:anywhere}\n#lx-classics-bridge .lx-library-dictionary .lx-library-dictionary-footer{border-top:1px solid #404040;padding-top:10px;display:flex;flex-wrap:wrap;gap:9px 16px}\n#lx-classics-bridge .lx-library-dictionary a{color:#ebd29b;font-size:12px}\nhtml[data-theme=light] #lx-classics-bridge .lx-library-dictionary{background:#faf8f4;color:#222;border-color:#a49b88}\nhtml[data-theme=light] #lx-classics-bridge .lx-library-dictionary>summary,html[data-theme=light] #lx-classics-bridge .lx-library-dictionary a{color:#624713}\nhtml[data-theme=light] #lx-classics-bridge .lx-library-dictionary .cl-dict{--muted:#5c5c5c;--line:#b1a99b}\n";
parent.append(styles);
const readerEvidence=document.createElement("section");readerEvidence.className="lx-reader-attestation";readerEvidence.hidden=true;
readerEvidence.setAttribute("aria-label","Testimonio textual del lector de origen");
parent.append(title,note,readerEvidence,controls,workSummary,status,list);
styles.textContent+="#lx-classics-bridge .lx-work-catalogue>summary{cursor:pointer;font:600 17px/1.5 system-ui;padding:6px 0}#lx-classics-bridge .lx-work-filter{display:flex;align-items:center;gap:9px;flex-wrap:wrap;margin:12px 0}#lx-classics-bridge .lx-work-filter input,#lx-classics-bridge .lx-work-filter select{border:1px solid #777;border-radius:6px;padding:8px 10px;background:transparent;color:inherit;font:14px system-ui}#lx-classics-bridge .lx-work-filter input{flex:1;min-width:180px}#lx-classics-bridge .lx-work-filter span{font:13px system-ui}#lx-classics-bridge .lx-work-catalogue ol{columns:auto!important;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));grid-template-rows:repeat(var(--lx-catalogue-rows,5),auto);grid-auto-flow:column;column-gap:42px;align-items:start}#lx-classics-bridge .lx-work-catalogue li{min-width:0;overflow-wrap:anywhere}@media(max-width:720px){#lx-classics-bridge .lx-work-catalogue ol{display:block}}#lx-classics-bridge .lx-work-catalogue li{font:16px/1.55 Georgia,serif;margin:0 0 10px}#lx-classics-bridge .lx-work-catalogue li small{font:13px/1.5 system-ui}#lx-classics-bridge .lx-work-filter button:disabled{opacity:.45;cursor:default}";

styles.textContent+="\n#lx-classics-bridge .lx-library-work-overview{margin:14px 0 18px;padding:10px 0;border-block:1px solid #454549}#lx-classics-bridge .lx-library-work-overview[hidden]{display:none!important}#lx-classics-bridge .lx-library-work-overview h4{font:500 17px/1.4 Georgia,serif;color:inherit;margin:0 0 7px}#lx-classics-bridge .lx-library-work-overview ol{margin:6px 0 0;padding-left:25px;columns:2;column-gap:30px}#lx-classics-bridge .lx-library-work-overview li{break-inside:avoid;margin:0 0 8px;font:13px/1.5 Georgia,serif}#lx-classics-bridge .lx-library-work-overview li a{font-weight:600;color:inherit;text-decoration:underline;text-decoration-color:#777;text-underline-offset:3px}#lx-classics-bridge .lx-library-work-overview li small{display:block;color:#aaa;font:11px/1.5 system-ui}#lx-classics-bridge .lx-library-work-overview p{margin:5px 0;color:#a6a6aa;font:12px/1.55 system-ui}#lx-classics-bridge .lx-library-excerpt{color:#a5a5a8;line-height:1.7}html[data-theme=light] #lx-classics-bridge .lx-library-excerpt{color:#53565a}html[data-theme=light] #lx-classics-bridge .lx-library-work-overview li small{color:#606065}@media(max-width:720px){#lx-classics-bridge .lx-library-work-overview ol{columns:1}}";
styles.textContent+="#lx-classics-bridge .lx-library-work-overview .lx-work-catalogue ol li{font:400 19px/1.48 Georgia,serif!important;margin:0 0 12px!important}#lx-classics-bridge .lx-library-work-overview .lx-work-catalogue ol li a{font:500 19px/1.48 Georgia,serif!important;color:inherit;text-decoration:none!important;border:0!important;border-radius:0!important;background:transparent!important;box-shadow:none!important;cursor:pointer}#lx-classics-bridge .lx-library-work-overview .lx-work-catalogue ol li a:focus,#lx-classics-bridge .lx-library-work-overview .lx-work-catalogue ol li a:focus-visible{outline:none!important;color:#e6bd73!important;text-decoration:none!important;box-shadow:none!important}#lx-classics-bridge .lx-library-work-overview .lx-work-catalogue ol li a:hover{color:#e6bd73!important}html[data-theme=light] #lx-classics-bridge .lx-library-work-overview .lx-work-catalogue ol li a:is(:focus,:focus-visible,:hover){color:#82540f!important}#lx-classics-bridge .lx-library-work-overview .lx-work-catalogue ol li small{font:400 15px/1.5 system-ui!important;margin-top:2px}#lx-classics-bridge .lx-library-work-overview .lx-work-catalogue ol{column-gap:42px}";
styles.textContent+="\\n#lx-classics-bridge .lx-reader-attestation{padding:14px 16px;margin:12px 0 16px;border:1px solid #8e826b;border-left:4px solid #d6b67e;border-radius:8px;background:#242322;color:#f5f2eb}#lx-classics-bridge .lx-reader-attestation h4{margin:0 0 8px;font:600 17px/1.4 Georgia,serif}#lx-classics-bridge .lx-reader-attestation p{margin:6px 0;font:14px/1.7 Georgia,serif}#lx-classics-bridge .lx-reader-attestation mark{background:#f5d46b;color:#211900;padding:1px 3px;border-radius:3px}#lx-classics-bridge .lx-reader-attestation a{color:#f1d094;margin-right:12px;font:12px/1.6 system-ui}#lx-classics-bridge .lx-reader-attestation small{font:12px/1.6 system-ui;color:#d0c9bb}";
const grid=results.closest(".results-grid");
const anchor=document.getElementById("lx-encyclopedia");
if(anchor?.parentNode)anchor.parentNode.insertBefore(parent,anchor);
else if(grid)grid.parentNode.insertBefore(parent,grid);
else results.parentNode.insertBefore(parent,results);
let serial=0;
let translationContext=null,selectedLiteralRows=[];
const translationNames={es:"castellano",en:"inglés",fr:"francés"};
const translationDataCache=new Map();
const externalTranslationHosts=new Set(["penelope.uchicago.edu","www.gutenberg.org","archive.org","adfonteslibrary.org"]);
let externalTranslationsTask=null;
function verifiedExternalTranslations(workId){
 if(!externalTranslationsTask)externalTranslationsTask=fetch("data/classics-corpus/remote-translations.json?v=20261110-verified-links-v3")
  .then(r=>{if(!r.ok)throw Error("Registro externo no disponible");return r.json()})
  .then(j=>j?.schema==="vitruvius-classics-remote-translations-v1"&&Array.isArray(j.entries)?j.entries:[])
  .catch(()=>[]);
 return externalTranslationsTask.then(rows=>rows.filter(e=>e.workId===workId&&e.status==="external-only"&&e.indexedLocally===false));
}

function translationUrl(e,locus){
 let raw=e.reader||("classics-text-reader.html?work="+encodeURIComponent(e.workId)+"&lang="+encodeURIComponent(e.language));
 const href=safeLocalUrl(raw);if(!href)return null;
 const u=new URL(href);
 if(locus&&["json-passages","structured-bilingual"].includes(e.format))u.searchParams.set("locus",locus);
 return u.href;
}
async function translationEdition(workId,language,editions){
 const candidates=editions.filter(e=>e.workId===workId&&e.language===language&&
  ["json-passages","structured-bilingual"].includes(e.format)&&
  /^data\/(?:classics-corpus|structured|lexicon\/fontes)\/[a-z0-9/_-]+\.json$/.test(e.path||""));
 for(const edition of candidates){
  const key=edition.path+"|"+language;
  if(!translationDataCache.has(key)){
   translationDataCache.set(key,fetch(edition.path)
    .then(r=>{if(!r.ok)throw Error("HTTP "+r.status);return r.json()})
    .then(raw=>{
     let passages;
     if(edition.format==="structured-bilingual"){
      if(raw.edition!==edition.edition||raw.language!==language||!Array.isArray(raw.passages))return null;
      passages=raw.passages.map(p=>({locus:String(p.locus||""),text:p.translation}));
     }else{
      if(raw.workId!==(edition.sourceWorkId||workId)||raw.language!==language||!Array.isArray(raw.passages))return null;
      passages=raw.passages;
     }
     const map=new Map(),duplicate=new Set();
     for(const p of passages){
      const locus=String(p.locus||"").trim(),txt=p.text;
      if(!locus||typeof txt!=="string"||!txt.trim())continue;
      if(map.has(locus)){duplicate.add(locus);map.delete(locus);}
      else if(!duplicate.has(locus))map.set(locus,txt.trim());
     }
     return map.size?{edition,map,duplicate:duplicate.size}:null;
    }).catch(()=>null));
  }
  const ready=await translationDataCache.get(key);
  if(ready)return ready;
 }
 return null;
}
async function prepareTranslation(workId,editions){
 const language=translationSelect.value;
 const data=await translationEdition(workId,language,editions);
 return {workId,language,...(data||{edition:null,map:new Map(),duplicate:0})};
}
function appendTranslation(card,row,editions){
 if(!["la","grc"].includes(row.language)||row.ocr)return;
 const disclosure=document.createElement("details");
 const summary=document.createElement("summary");summary.textContent="Editorial translation and academic sources";disclosure.append(summary);
 const block=document.createElement("section");
 block.className="lx-library-parallel";
 block.lang=translationSelect.value;
 block.setAttribute("aria-label","Traducción vinculada al pasaje original");
 const note=document.createElement("p");
 note.className="lx-library-translation-note";
 note.textContent="Consultando traducción editorial por obra y locus…";
 block.append(note);
 disclosure.append(block);card.append(disclosure);

 // Consult only visible passages: never download dozens of translation volumes
 // during the first search. Individual source/target/locus matches are required.
 const populate=async()=>{
  if(!card.isConnected)return;
  const language=translationSelect.value;
  let info=null;
  try{
   info=translationContext?.workId===row.workId&&translationContext.language===language
    ?translationContext:await prepareTranslation(row.workId,editions);
  }catch{}
  if(!card.isConnected||translationSelect.value!==language)return;
  block.lang=language;block.replaceChildren();
  const title=document.createElement("p");title.className="lx-library-translation-title";
  title.textContent="Traducción al "+(translationNames[language]||language)+" · locus "+(row.locus||"no identificado");
  block.append(title);
  const translated=info?.map?.get(String(row.locus||"").trim());
  if(translated){
   const passage=document.createElement("p");passage.className="lx-library-translation-text";
   passage.lang=language;if(window.LexiconAutoPassageTranslation?.highlight)void window.LexiconAutoPassageTranslation.improveHighlight(passage,translated,row.term||row.matchedTerm||currentQuery,row.language,language,row.workId,()=>passage.isConnected);else passage.textContent=translated;
   block.append(passage);
   const provenance=document.createElement("p");provenance.className="lx-library-translation-note";
   provenance.textContent="Traducción editorial identificada por obra y locus compartido; la equivalencia léxica y la crítica textual requieren cotejo. "+(info.edition?.sourceDescription||"");
   block.append(provenance);
   const url=translationUrl(info.edition,String(row.locus||""));
   if(url){const a=document.createElement("a");a.href=url;a.textContent="Leer traducción en su edición";block.append(a);}
  }else{
   const caveat=document.createElement("p");caveat.className="lx-library-translation-note";
   caveat.textContent=info?.edition?
    "No existe correspondencia única de locus con la traducción seleccionada. No se inventa una equivalencia.":
    "No hay traducción textual consultable en este idioma dentro del registro de esta obra.";
   block.append(caveat);
   if(info?.edition){const url=translationUrl(info.edition,"");if(url){const a=document.createElement("a");a.href=url;a.textContent="Consultar edición sin alineación";block.append(a);}}

  }
  // External editions are links, not claims of verified locus alignment.
  const external=await verifiedExternalTranslations(row.workId);
  if(!card.isConnected||translationSelect.value!==language)return;
  for(const e of external){
   let u;try{u=new URL(e.url)}catch{continue}
   if(u.protocol!=="https:"||!externalTranslationHosts.has(u.hostname))continue;
   const line=document.createElement("p");line.className="lx-library-translation-note";
   const a=document.createElement("a");a.href=u.href;a.target="_blank";a.rel="noopener noreferrer";
   a.textContent="Leer traducción externa · "+(translationNames[e.language]||e.language)+" · "+(e.host||"fuente académica");
   line.append(a);
   if(e.note){const caveat=document.createElement("small");caveat.textContent=" · "+e.note;line.append(caveat);}
   block.append(line);
  }
  const comparison=new URL("classics-text-reader.html",location.href);
  comparison.searchParams.set("work",row.workId);
  comparison.searchParams.set("lang",row.language);
  if(["es","en","fr"].includes(language))comparison.searchParams.set("to",language);
  if(row.locus)comparison.searchParams.set("locus",row.locus);
  const searched=String(row.matchedTerm||input.value||"").trim().replace(/^=/,"");
  if(searched)comparison.searchParams.set("q",searched.slice(0,120));
  const compare=document.createElement("a");compare.href=comparison.href;compare.textContent=" · Leer en visor académico";block.append(compare);
 };
 let loaded=false;
 disclosure.addEventListener("toggle",()=>{if(disclosure.open&&!loaded){loaded=true;void populate()}});
}
const safeUrl=value=>{try{const u=new URL(value,location.href);return ["http:","https:"].includes(u.protocol)?u.href:null}catch{return null}};
let editionRegistryTask=null;
const safeLocalUrl=value=>{try{const u=new URL(String(value||""),location.href);return u.origin===location.origin&&/^https?:$/.test(u.protocol)?u.href:null}catch{return null}};
function registeredEditions(){
 if(!editionRegistryTask)editionRegistryTask=window.ClassicsCorpusSearch?.registry?.()
  .then(items=>Array.isArray(items)?items:[]).catch(()=>[]);
 return editionRegistryTask||Promise.resolve([]);
}
function editionConnections(row,editions){
 const related=editions.filter(e=>e.workId===row.workId&&e.path!==row.source&&
   ["la","grc","en","es","fr"].includes(e.language));
 const panel=document.createElement("details");panel.className="lx-library-editions";
 const summary=document.createElement("summary");summary.textContent="Otras ediciones de esta obra ("+related.length+") · consultar y comparar";panel.append(summary);
 const caveat=document.createElement("p");caveat.className="lx-library-meta";
 caveat.textContent="Enlaces al inicio de cada edición. Compartir obra no confirma que los loci, capítulos o versos estén alineados ni que una traducción sea literal.";panel.append(caveat);
 const ul=document.createElement("ul");ul.className="lx-library-editions-list";
 for(const e of related){
  const href=safeLocalUrl(e.reader||("classics-text-reader.html?work="+encodeURIComponent(e.workId)+"&lang="+encodeURIComponent(e.language)));
  if(!href)continue;
  const li=document.createElement("li"),a=document.createElement("a");a.href=href;
  a.textContent=[e.language==="grc"?"Griego":e.language==="la"?"Latín":e.language==="es"?"Castellano":e.language==="fr"?"Francés":"Inglés",e.edition,e.sourceDescription].filter(Boolean).join(" · ");
  a.setAttribute("aria-label","Abrir edición independiente: "+a.textContent);li.append(a);ul.append(li);
 }
 if(ul.childElementCount)panel.append(ul);
 const actions=document.createElement("p");actions.className="lx-library-edition-actions";
 const workUrl=new URL("bibliotheca-graeca-latina.html",location.href);
 workUrl.searchParams.set("work",row.workId);workUrl.searchParams.set("q",input.value.trim());
 const bibliotheca=document.createElement("a");bibliotheca.href=workUrl.href;bibliotheca.textContent="Buscar esta palabra en todas las ediciones de la obra";actions.append(bibliotheca);
 const academicUrl=new URL("classics-work-record.html",location.href);academicUrl.searchParams.set("work",row.workId);
 const academic=document.createElement("a");academic.href=academicUrl.href;academic.textContent="Ficha crítica de obra · códices e IIIF";actions.append(academic);
 const vitruviaUrl=new URL("vitruvia.html",location.href);
 vitruviaUrl.searchParams.set("q",input.value.trim());
 vitruviaUrl.searchParams.set("mode","all");
 const vitruvia=document.createElement("a");vitruvia.href=vitruviaUrl.href;
 vitruvia.textContent="Consultar el término en Vitruvia";actions.append(vitruvia);
 if(row.workId==="vitruvius"&&/^\d+\.\d+(?:\.\d+)?$/.test(row.locus)){
  const apparatus=new URL("aparato-critico.html",location.href);apparatus.searchParams.set("locus",row.locus);
  const a=document.createElement("a");a.href=apparatus.href;a.textContent="Aparato crítico · Vitr. "+row.locus;actions.append(a);
 }
 panel.append(actions);
 return panel;
}
/* Preservar el resaltado literal y permitir consulta individual de palabras griegas y latinas.
 * Una coincidencia de varias palabras se divide en controles independientes, sin alterar el texto. */
const LEXICAL_WORD=/[\p{L}\p{M}]+(?:['ʼ’][\p{L}\p{M}]+)*/gu;
/* Show the actual indexed paragraph, not only its KWIC excerpt.
 * Highlight only attested source tokens; keep the Greek/Latin dictionary inline.
 */
function markedOriginalPassage(node,row){
 const original=String(row.originalText||"");
 const term=String(row.term||row.matchedTerm||"").trim();
 if(!original||!term||!["la","grc"].includes(row.language))return false;
 const normalize=value=>String(value).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLocaleLowerCase().replace(/ς/g,"σ");
 const target=normalize(term);
 const re=/[\p{L}\p{M}]+(?:['ʼ’][\p{L}\p{M}]+)*/gu;
 const found=[];
 for(const match of original.matchAll(re)){
  if(normalize(match[0])===target)found.push({start:match.index,end:match.index+match[0].length,text:match[0]});
 }
 if(!found.length)return false;
 let at=0;
 for(const hit of found){
  if(hit.start>at)node.append(document.createTextNode(original.slice(at,hit.start)));
  const mark=document.createElement("mark");mark.className="lx-library-highlight";
  const word=document.createElement("button");word.type="button";word.className="lx-library-word";
  word.lang=row.language;word.textContent=hit.text;word.dataset.word=hit.text;
  word.title="Abrir significado y morfología en el diccionario";
  word.setAttribute("aria-label","Consultar diccionario: "+hit.text);
  mark.append(word);node.append(mark);at=hit.end;
 }
 if(at<original.length)node.append(document.createTextNode(original.slice(at)));
 return true;
}
function markedExcerpt(node,excerpt,language){
 const isClassical=["la","grc"].includes(language);
 const parts=String(excerpt||"").split(/(«[^»]+»)/g);
 for(const part of parts){
  if(!/^«[^»]+»$/.test(part)){node.append(document.createTextNode(part));continue;}
  const mark=document.createElement("mark");mark.className="lx-library-highlight";
  const fragment=part.slice(1,-1);
  if(!isClassical){mark.textContent=fragment;node.append(mark);continue;}
  let last=0;
  for(const match of fragment.matchAll(LEXICAL_WORD)){
   const index=match.index||0;
   if(index>last)mark.append(document.createTextNode(fragment.slice(last,index)));
   const button=document.createElement("button");button.type="button";
   button.className="lx-library-word";button.lang=language;
   button.textContent=match[0];button.dataset.word=match[0];
   button.title="Consultar diccionario: "+match[0];
   button.setAttribute("aria-label","Consultar significado y morfología de "+match[0]);
   mark.append(button);last=index+match[0].length;
  }
  if(last<fragment.length)mark.append(document.createTextNode(fragment.slice(last)));
  node.append(mark);
 }
}
/* The shared contextual dictionary owns word clicks; result cards never mount a second panel. */
function addResult(row,editions,selectedPreview=false){
 const card=document.createElement("article");card.className="lx-library-result";
 if(row.workId)card.dataset.work=row.workId;if(row.locus)card.dataset.locus=row.locus;
 const top=document.createElement("p");top.className="lx-library-meta";
 top.textContent=[row.language?.toUpperCase(),row.conceptEquivalent?"Equivalencia conceptual: λόγος / ratio (no coincidencia literal griega)":"",row.edition,row.ocr?"OCR histórico, no cotejado":""].filter(Boolean).join(" · ");
 const passage=document.createElement("a");passage.className="lx-library-result-link";
 passage.href=safeUrl(row.link)||"bibliotheca-graeca-latina.html";
 passage.textContent=[row.author,row.title].filter(Boolean).join(" · ")||"Pasaje clásico";
 const reference=document.createElement("p");reference.className="lx-passage-locus";
 const rawLocus=String(row.locus||"").trim();
 const shortLocus=rawLocus.startsWith("urn:cts:")?rawLocus.slice(rawLocus.lastIndexOf(":")+1):rawLocus;
 reference.textContent=shortLocus?"Locus · "+shortLocus:"Locus · not recorded";
 if(rawLocus)reference.title=rawLocus;
 const count=document.createElement("small");count.className="lx-library-count";
 count.textContent=" · "+row.hitsInPassage+" coincidencia"+(row.hitsInPassage===1?"":"s")+" en este pasaje";
 const excerpt=document.createElement("p");excerpt.className="lx-library-excerpt";excerpt.lang=row.language==="grc"?"grc":row.language==="la"?"la":row.language||"";
 const raw=String(row.originalText||row.excerpt||"");
 const norm=s=>String(s||"").normalize("NFD").replace(/\p{M}/gu,"").toLowerCase().replace(/ς/g,"σ");
 const sought=norm(row.term||row.matchedTerm||"");
 const hit=[...raw.matchAll(LEXICAL_WORD)].find(m=>norm(m[0])===sought);
 const marked=String(row.excerpt||"").match(/«([^»]+)»/u);
 const anchor=hit?.index??(marked?raw.indexOf(marked[1]):-1);
 const preview=window.LexiconAutoPassageTranslation?.compact?.(raw,Math.max(0,anchor),Math.max(0,anchor)+(hit?.[0]?.length||marked?.[1]?.length||0))||{text:raw,start:0,end:raw.length};
 const display=preview.text.replace(/[«»]/g,"");
 if(preview.before)excerpt.append(document.createTextNode("… "));
 if(!markedOriginalPassage(excerpt,{...row,originalText:display}))excerpt.append(document.createTextNode(display));
 if(preview.after)excerpt.append(document.createTextNode(" …"));
 const full=document.createElement("details");full.className="lx-library-full-original";
 const fullLabel=document.createElement("summary");fullLabel.textContent="Read full original passage";
 full.append(fullLabel);
 const fullText=document.createElement("p");fullText.className="lx-library-excerpt";fullText.lang=excerpt.lang;
 full.addEventListener("toggle",()=>{if(full.open&&!fullText.hasChildNodes()){if(!markedOriginalPassage(fullText,row))markedExcerpt(fullText,row.excerpt,row.language)}});
 full.append(fullText);
 passage.addEventListener("click",event=>{if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;event.preventDefault();if(!full.isConnected)card.insertBefore(full,source);full.open=true;if(!fullText.hasChildNodes()){if(!markedOriginalPassage(fullText,row))fullText.textContent=raw}full.scrollIntoView({block:"nearest",behavior:"auto"})});
 const source=document.createElement("p");source.className="lx-library-meta";
 source.textContent="Fuente digital: "+(row.attribution||row.source||"Registro sin atribución detallada");
 const copy=document.createElement("button");copy.type="button";copy.className="lx-library-cite-button";
 copy.textContent="Copiar referencia y pasaje";
 copy.addEventListener("click",async()=>{
  const citation=[row.author,row.title,row.locus,row.language,row.edition].filter(Boolean).join(" · ");
  const text=[citation,row.excerpt,"Fuente digital: "+(row.source||"sin ruta"),safeUrl(row.link),"Portal consultado: Vitruvius Digital Library · DOI del proyecto: https://doi.org/10.5281/zenodo.23868911 (no identifica ni certifica la edición clásica citada)"].filter(Boolean).join("\n");
  try{if(!navigator.clipboard?.writeText)throw Error("Clipboard unavailable");await navigator.clipboard.writeText(text);copy.textContent="Referencia copiada";}
  catch{window.prompt("Copiar referencia y pasaje:",text)}
 });
 card.append(passage,count,reference,top,excerpt);if(!row.ocr&&display)window.LexiconAutoPassageTranslation?.mount(card,{text:selectedPreview?raw:display,source:row.language,term:[hit?.[0]||marked?.[1]||row.term||row.matchedTerm||currentQuery],work:row.workId,immediate:selectedPreview,targetLanguage:translationSelect.value});if(preview.before||preview.after)card.append(full);appendTranslation(card,row,editions);const openReader=document.createElement("a");openReader.href=passage.href;openReader.textContent="Open passage in reader";openReader.className="lx-library-button";card.append(source,openReader);if(/^[a-z0-9-]{3,100}$/.test(row.workId||"")&&["la","grc"].includes(row.language)&&!row.ocr){const simple=new URL("classics-simple-parallel.html",location.href);simple.search=new URLSearchParams({work:row.workId,left:row.language,right:"auto-"+translationSelect.value}).toString();const book=document.createElement("a");book.href=simple.href;book.textContent="Read complete work · Simplified reader";book.className="lx-library-button";if(row.locus)simple.searchParams.set("locus",row.locus);const locus=document.createElement("a");locus.href=simple.href;locus.textContent="Read passage · Simplified reader";locus.className="lx-library-button";card.append(locus,book)}card.append(copy,editionConnections(row,editions));list.append(card);
}
function addSummaryResult(row){
 const card=document.createElement("article");card.className="lx-library-result";
 const a=document.createElement("a");a.className="lx-library-result-link";a.href=safeUrl(row.link)||"bibliotheca-graeca-latina.html";a.textContent=row.title||"Texto clásico";
 const desc=document.createElement("p");desc.className="lx-library-meta";desc.textContent=[row.language?.toUpperCase(),row.meta].filter(Boolean).join(" · ");
 const excerpt=document.createElement("p");excerpt.className="lx-library-excerpt";excerpt.textContent=row.excerpt||"";
 const actions=document.createElement("p");actions.className="lx-library-edition-actions";
 if(row.workId){
  const b=new URL("bibliotheca-graeca-latina.html",location.href);
  b.searchParams.set("work",row.workId);
  b.searchParams.set("q",row.matchedTerm||input.value.trim());
  const link=document.createElement("a");link.href=b.href;link.textContent="Consultar obra en Bibliotheca";actions.append(link);
 }
 const v=new URL("vitruvia.html",location.href);
 v.searchParams.set("q",row.matchedTerm||input.value.trim());v.searchParams.set("mode","all");
 const link=document.createElement("a");link.href=v.href;link.textContent="Consultar en Vitruvia";actions.append(link);
 card.append(a,desc,excerpt,actions);list.append(card);
}

/* Keep source identity and actual locus order; do not conflate distinct editions. */
let currentLiteralRows=[],currentEditions=[],currentQuery="",selectedWorkId="",selectedPage=0;
function compareLoci(a,b){
 return String(a.locus||"").localeCompare(String(b.locus||""),undefined,{numeric:true,sensitivity:"base"})||
  String(a.language||"").localeCompare(String(b.language||""))||
  String(a.edition||"").localeCompare(String(b.edition||""));
}
function groupByWork(rows){
 const groups=new Map();
 for(const row of rows){
  if(!groups.has(row.workId))groups.set(row.workId,[]);
  groups.get(row.workId).push(row);
 }
 return [...groups].sort(([a],[b])=>
  (a===selectedWorkId?-1:0)-(b===selectedWorkId?-1:0)||
  String(groups.get(a)[0]?.author||"").localeCompare(String(groups.get(b)[0]?.author||""),"es")||
  String(groups.get(a)[0]?.title||"").localeCompare(String(groups.get(b)[0]?.title||""),"es"));
}
function workSearchRank(query,author,title,aliases=""){
 if(!query)return 1;
 const tokens=query.split(/\s+/).filter(Boolean),fields=[author,title,aliases];
 if(!tokens.every(t=>fields.some(f=>f.includes(t))))return -1;
 if(fields.some(f=>f===query))return 5;
 if(fields.some(f=>f.startsWith(query)))return 4;
 if(fields.some(f=>f.includes(query)))return 3;
 if(fields.some(f=>tokens.every(t=>f.includes(t))))return 2;
 return 1;
}
/* Direct source retrieval, independent of background concordance rendering. */
let inlineRevision=0;
function exactSpans(text,term){
 const fold=v=>String(v||"").normalize("NFD").replace(/\p{M}/gu,"").toLowerCase().replace(/ς/g,"σ").replace(/j/g,"i").replace(/v/g,"u");
 const key=fold(term);
 return [...String(text||"").matchAll(/[\p{L}\p{M}]+/gu)].filter(m=>fold(m[0])===key).map(m=>[m.index,m.index+m[0].length]);
}
async function readCandidate(candidate,workId,term,meta){
 const path=String(candidate.source||"").replace(/^Índice léxico · /,"");
 const language=candidate.language,id=candidate.indexWorkId||workId;
 const structured=/^data\/structured\/(?:recensio-es|recensio-fr|theory-en)\.json$/.test(path);
 const critical=/^data\/critical-editions\/(?:krohn-1912-tei-loci|rose-1899-transcribed-loci)\.json$/.test(path);
 if(!structured&&!critical&&!/^(?:data\/classics-corpus\/[a-z0-9-]+\.json|https:\/\/libros\.vitruvius-digital-library\.org\/corpus\/[a-z0-9-]+\.json)$/.test(path))throw Error("Unregistered source");
 const abort=new AbortController(),timeout=setTimeout(()=>abort.abort(),15000);
 let data;
 try{
  const response=await fetch(path,{signal:abort.signal});
  if(!response.ok)throw Error("HTTP "+response.status);
  data=await response.json();
 }finally{clearTimeout(timeout)}
 if(!Array.isArray(data.passages)||(!structured&&!critical&&((data.workId!==id&&data.workId!==workId)||data.language!==language)))throw Error("Source identity mismatch");
 const rows=[];
 for(const p of data.passages){
  const text=String(structured||critical?p.latin||"":p.text||"");
  if(!p.locus||!text)continue;
  const spans=exactSpans(text,term);if(!spans.length)continue;
  let link;
  const params="&locus="+encodeURIComponent(p.locus)+"&q="+encodeURIComponent(term);
  if(structured)link="lector-bilingue.html?edition="+encodeURIComponent(path.split("/").pop().replace(".json",""))+params;
  else if(critical)link="apparatus-bude.html?locus="+encodeURIComponent(p.locus)+"&q="+encodeURIComponent(term);
  else link="classics-text-reader.html?work="+encodeURIComponent(id)+"&lang="+encodeURIComponent(language)+params;
  rows.push({workId,author:meta.author,title:meta.title,language,locus:String(p.locus),originalText:text,term,source:path,link,hitsInPassage:spans.length});
 }
 return rows;
}
function selectedWorkReaderLink(workId,language){
 if(!/^[a-z0-9-]{3,100}$/.test(workId||"")||!["la","grc"].includes(language))return null;
 const a=document.createElement("a");a.className="lx-selected-work-reader";
 const url=new URL("classics-simple-parallel.html",location.href);
 url.search=new URLSearchParams({work:workId,left:language,right:"auto-"+(translationSelect.value||"en")}).toString();
 a.href=url.href;a.textContent="Leer obra · Visor simple";a.setAttribute("aria-label","Read complete work in simplified reader");return a;
}
async function openIndexedPassages(id,meta,term,panel,trigger){
 const token=++inlineRevision;
 selectedWorkId=id;selectedPage=0;selectedLiteralRows=[];translationContext=null;
 if(currentLiteralRows.length)showLiteralRows(currentLiteralRows,currentEditions);
 const label=[meta.author,meta.title].filter(Boolean).join(" · ")||id;
 const active=()=>token===inlineRevision&&panel.isConnected&&input.value.trim()===term;
 panel.hidden=false;panel.replaceChildren();
 const heading=document.createElement("h4");heading.className="lx-selected-work-title";heading.textContent=label;panel.append(heading);const termLabel=document.createElement("p");termLabel.className="lx-selected-work-term";termLabel.textContent=term;panel.append(termLabel);
 const message=document.createElement("p");message.setAttribute("role","status");message.textContent="Loading original passages…";panel.append(message);
 trigger.setAttribute("aria-expanded","true");
 panel.scrollIntoView({block:"start",behavior:"auto"});
 const forms=directCorpusTerms(term);
 if(isLogosQuery(term)&&isVitruviusWork(id,meta))forms.la="ratio";
 const candidates=[...new Map(meta.editions.filter(e=>forms[e.language]).map(e=>[e.source,e])).values()];
 const attempts=await Promise.allSettled(candidates.map(e=>readCandidate(e,id,forms[e.language],meta)));
 if(!active())return;
 let rows=attempts.flatMap(a=>a.status==="fulfilled"?a.value:[]);
 let failed=attempts.some(a=>a.status==="rejected")||!candidates.length;
 if(!rows.length){
  try{
   const found=await Promise.all(Object.entries(forms).map(([language,q])=>window.ClassicsCorpusSearch.searchPassages(q,{workId:id,language,allMatches:true,includeOCR:false})));
   rows=found.flat().filter(r=>r.originalText&&exactSpans(r.originalText,r.term||term).length);
  }catch{}
 }
 if(!active())return;
 rows=[...new Map(rows.map(r=>[r.source+"|"+r.locus,r])).values()].sort(compareLoci);
 if(!rows.length){message.textContent=failed?"The original source could not be fully verified. No quotation is available.":"No exact occurrence in the original text; the root index may include inflected forms.";return}
 selectedLiteralRows=rows.map(r=>({...r,workId:id}));
 message.textContent=rows.length+" verified passages"+(failed?" · partial source coverage":"");
 // Keep the first verified result directly below the clicked catalogue, independently of background rendering.
 const first=selectedLiteralRows[0];
 const readerLink=selectedWorkReaderLink(id,first.language);if(readerLink)heading.append(readerLink);
 addResult(first,currentEditions,true);
 const card=list.lastElementChild;
 if(card){panel.append(card);const full=card.querySelector("details.lx-library-full-original");if(full)full.open=true;}
 showLiteralRows(currentLiteralRows,currentEditions);
 panel.hidden=false;
 panel.scrollIntoView({block:"start",behavior:"auto"});
 return;
}
function showIndexedWorks(rows,registry=[]){
 workSummary.replaceChildren();
 if(!Array.isArray(rows)||!rows.length){workSummary.hidden=true;return}
 const groups=new Map(),metadata=new Map(),seen=new Set();
 for(const e of registry){if(e.workId&&!metadata.has(e.workId))metadata.set(e.workId,e)}
 const kurilo=registry.find(e=>e.workId==="vitruvius"&&e.language==="la"&&e.edition==="recensio-es");if(kurilo)metadata.set("vitruvius",{...kurilo,title:"De architectura · Latin text, Kurilo V514"});
 for(let row of rows){
  if(!row.workId||!Number.isFinite(row.count)||row.count<=0)continue;
  if(row.workId==="vitruvius-recensio-la")row={...row,workId:"vitruvius"};
  const identity=[row.workId,row.language,row.source||row.link,row.count].join("|");if(seen.has(identity))continue;seen.add(identity);
  const meta=metadata.get(row.workId);
  if(!groups.has(row.workId))groups.set(row.workId,{title:meta?.title||String(row.title||row.workId).replace(/\s*·\s*[^·]+\s*·\s*\d+\s+coincidencias\s*$/i,""),author:meta?.author||row.workAuthor||"",editions:[]});
  groups.get(row.workId).editions.push(row);
 }
 if(!groups.size){workSummary.hidden=true;return}
 const make=(tag,txt)=>{const e=document.createElement(tag);if(txt!=null)e.textContent=txt;return e};
 const disclosure=make("section");disclosure.className="lx-work-catalogue lx-work-catalogue-flat";
 const summary=make("strong","Obras/ediciones candidatas · "+groups.size);summary.className="lx-work-compact-title";
 const note=make("p","El índice propone obras/ediciones candidatas, no coincidencias literales verificadas. La búsqueda consulta "+Object.values(directCorpusTerms(input.value.trim())).join(" / ")+(isLogosQuery(input.value.trim())?"; Vitruvio también por su equivalente latino ratio (no literal griego)":"")+". Los recuentos por edición no se suman como obras distintas. Para restringir por autor, utilizá el buscador principal.");
 const toolbar=make("div");toolbar.className="lx-work-filter";

 const prev=make("button","Anterior"),next=make("button","Siguiente"),counter=make("span");prev.type=next.type="button";prev.className=next.className="lx-library-button";
 toolbar.append(prev,counter,next);
 const inline=make("section");inline.className="lx-selected-original-passages";inline.hidden=true;inline.setAttribute("aria-label","Selected work passages");const ol=make("ol"),langs={la:"latín",grc:"griego",es:"castellano",en:"inglés",fr:"francés",it:"italiano",de:"alemán",pt:"portugués"};
 const empty=make("p","No se encontraron obras candidatas.");empty.setAttribute("role","status");empty.hidden=true;
 let page=0;const size=10;
 function paint(){
  const entries=[...groups].sort((a,b)=>String(a[1].author||a[1].title).localeCompare(String(b[1].author||b[1].title),"es",{sensitivity:"base"})||a[1].title.localeCompare(b[1].title,"es"));
  const max=Math.max(0,Math.ceil(entries.length/size)-1);page=Math.min(page,max);counter.textContent=(entries.length?(page+1)+" / "+(max+1):"0 / 0")+" · "+(entries.length?page*size+1:0)+"–"+Math.min((page+1)*size,entries.length)+" de "+entries.length;prev.disabled=page===0;next.disabled=page===max;ol.replaceChildren();ol.start=page*size+1;ol.style.setProperty('--lx-catalogue-rows',String(Math.max(1,Math.ceil(Math.min(size,Math.max(0,entries.length-page*size))/2))));empty.hidden=entries.length!==0;
  for(const [id,g] of entries.slice(page*size,page*size+size)){
   const li=make("li"),a=make("a",[g.author,g.title].filter(Boolean).join(" · ")),counts=make("small");
   a.href="#lx-selected-original-passages";a.setAttribute("aria-expanded",String(id===selectedWorkId));a.addEventListener("click",event=>{event.preventDefault();event.stopPropagation();for(const link of ol.querySelectorAll("a[aria-expanded]"))link.setAttribute("aria-expanded","false");void openIndexedPassages(id,g,input.value.trim(),inline,a).catch(error=>{if(inline.isConnected)inline.textContent="Could not open original passages: "+String(error.message||error)})}); if(directCorpusTerms(input.value.trim()).la==="symmetria"){const f=make("button","Formas del lema");f.type="button";f.className="lx-library-button";f.style.cssText="font-size:11px;margin-left:8px;padding:2px 6px";f.addEventListener("click",()=>void selectLibraryWork(id,g,true));counts.append(f);}
   counts.prepend(document.createTextNode(g.editions.map(v=>(langs[v.language]||v.language)+(v.conceptEquivalent?" · equivalente "+v.conceptEquivalent:"")+": "+v.count).join(" · ")));
   li.append(a,counts);ol.append(li);
  }
 }
 prev.addEventListener("click",()=>{page--;paint()});next.addEventListener("click",()=>{page++;paint()});
 const exports=make("div");exports.className="lx-work-filter";
 const action=(label,fn)=>{const b=make("button",label);b.type="button";b.className="lx-library-button";b.addEventListener("click",fn);exports.append(b);return b};
 const query=input.value.trim();
 const sorted=()=>[...groups].sort((a,b)=>String(a[1].author||a[1].title).localeCompare(String(b[1].author||b[1].title),"es",{sensitivity:"base"})||a[1].title.localeCompare(b[1].title,"es"));
 const lines=()=>sorted().flatMap(([id,g])=>g.editions.map(e=>[g.author,g.title,id,(langs[e.language]||e.language)+(e.conceptEquivalent?" · equivalente "+e.conceptEquivalent:""),e.count,e.source||""]));
 const headers=["Autor","Obra","ID","Idioma","Frecuencia preliminar","Fuente"];
 const title="Vitruvia Lexicon · "+query+" · "+groups.size+" obras · índice preliminar";
 const save=(blob,name)=>{const url=URL.createObjectURL(blob),a=make("a");a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),3000)};
 const cell=v=>{let x=String(v??"");if(/^[\s]*[=+\-@]/.test(x))x="'"+x;return '"'+x.replace(/"/g,'""')+'"'};
 const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 function report(){return '<!doctype html><html lang="es"><meta charset="utf-8"><title>'+esc(title)+'</title><style>body{font:14px/1.5 Arial;margin:24px}table{width:100%;border-collapse:collapse}th,td{border:1px solid #aaa;padding:6px;text-align:left;overflow-wrap:anywhere}thead{display:table-header-group}tr{break-inside:avoid}</style><h1>'+esc(title)+'</h1><p>Recuentos del índice por edición; no son coincidencias literales verificadas. No se suman ediciones. Para pasajes y traducciones, ejecutar la concordancia completa.</p><table><thead><tr>'+headers.map(x=>'<th>'+esc(x)+'</th>').join("")+'</tr></thead><tbody>'+lines().map(row=>'<tr>'+row.map(x=>'<td>'+esc(x)+'</td>').join("")+'</tr>').join("")+'</tbody></table></html>'}
 action("Excel · listado XLSX",()=>{try{window.VitruviaXlsx.download([[title],headers,...lines()],"vitruvia-indice.xlsx")}catch(e){status.textContent="No se pudo crear XLSX: "+e.message+". Usá CSV."}});
 action("Excel · listado CSV",()=>save(new Blob(["\uFEFF",[[title],headers,...lines()].map(row=>row.map(cell).join(";")).join("\r\n")],{type:"text/csv;charset=utf-8"}),"vitruvia-indice.csv"));
 action("Word · listado HTML",()=>save(new Blob([report()],{type:"text/html;charset=utf-8"}),"vitruvia-indice.html"));
 action("PDF · imprimir",()=>{const url=URL.createObjectURL(new Blob([report()],{type:"text/html;charset=utf-8"}));const a=make("a");a.href=url;a.target="_blank";a.rel="noopener";document.body.append(a);a.click();a.remove();});
 action("Correo",()=>{location.href="mailto:?subject="+encodeURIComponent(title)+"&body="+encodeURIComponent(title+"\nAdjuntar manualmente el informe descargado desde Lexicon.")});
 action("Pasajes y traducciones · concordancia completa",()=>{window.VitruviaFullConcordance?.startFromSearch()});
 const compactBar=make("div");compactBar.className="lx-work-compact-bar";
 const noteLabel=make("span","ⓘ");noteLabel.className="lx-work-index-info";noteLabel.tabIndex=0;
 noteLabel.title=note.textContent;noteLabel.setAttribute("aria-label",note.textContent);
 summary.title=note.textContent;
 compactBar.append(summary,noteLabel,toolbar);
 inline.id="lx-selected-original-passages";disclosure.append(compactBar,empty,ol,inline,exports);workSummary.append(disclosure);workSummary.hidden=false;paint();
}
function showLiteralRows(rows,editions){
 if(selectedWorkId&&selectedLiteralRows.length)rows=[...selectedLiteralRows,...rows.filter(r=>r.workId!==selectedWorkId),...currentLiteralRows.filter(r=>r.workId!==selectedWorkId&&!rows.some(x=>x.workId===r.workId))];
 list.replaceChildren();
 const fragment=document.createDocumentFragment();
 for(const [workId,records] of groupByWork(rows)){
  const ordered=records.slice().sort(compareLoci);
  const first=ordered[0];
  const heading=document.createElement("section");
  heading.className="lx-library-work-group";
  heading.dataset.workId=workId;
  const header=document.createElement("div");header.className="lx-library-work-header";
  const name=document.createElement("h4");if(selectedWorkId===workId)name.classList.add("lx-selected-work-title");
  name.textContent=(selectedWorkId===workId?"Obra seleccionada · ":"")+
   [first.author,first.title].filter(Boolean).join(" · ");
  const occ=ordered.reduce((n,row)=>n+(Number(row.hitsInPassage)||0),0);
  const stats=document.createElement("p");stats.className="lx-library-meta";
  stats.textContent=occ+" coincidencia"+(occ===1?"":"s")+" · "+ordered.length+" pasaje"+(ordered.length===1?"":"s")+
   (selectedWorkId===workId?" · ordenados por locus":" · vista global limitada por edición");
  if(selectedWorkId===workId){const readerLink=selectedWorkReaderLink(workId,first.language);if(readerLink){name.append(document.createTextNode(" "),readerLink)}}
  header.append(name,stats);
  if(selectedWorkId===workId&&translationContext?.workId===workId){
   const tr=document.createElement("p");tr.className="lx-library-meta";
   const n=ordered.filter(r=>["la","grc"].includes(r.language)).length;
   const matched=ordered.filter(r=>["la","grc"].includes(r.language)&&translationContext.map.has(String(r.locus||"").trim())).length;
   tr.textContent="Traducción: "+(translationNames[translationContext.language]||translationContext.language)+
    " · "+matched+" de "+n+" pasajes originales con locus compartido (solo correspondencia editorial; requiere cotejo).";
   header.append(tr);
  }
  if(selectedWorkId!==workId){
   const show=document.createElement("button");show.type="button";
   show.className="lx-library-button";
   show.textContent="Ver todos los pasajes de esta obra";
   show.setAttribute("aria-label","Mostrar primero todos los pasajes de "+[first.author,first.title].filter(Boolean).join(", "));
   show.addEventListener("click",()=>{void selectLibraryWork(workId)});
   header.append(show);
  }
  heading.append(header);
  const pageSize=10,chosen=selectedWorkId===workId;
  const offset=chosen?Math.min(selectedPage*pageSize,Math.floor((ordered.length-1)/pageSize)*pageSize):0;
  for(const row of (chosen?ordered.slice(offset,offset+pageSize):ordered)){
   addResult(row,editions);heading.append(list.lastElementChild);
  }
  if(chosen&&ordered.length>pageSize){
   const paging=document.createElement("div");paging.className="lx-work-filter";
   const pageButton=(label,step,disabled)=>{const b=document.createElement("button");b.type="button";b.className="lx-library-button";b.textContent=label;b.disabled=disabled;b.onclick=()=>{selectedPage+=step;showLiteralRows(rows,editions);list.scrollIntoView({block:"start",behavior:"auto"})};return b};
   const info=document.createElement("span");info.textContent=(offset+1)+"–"+Math.min(offset+pageSize,ordered.length)+" / "+ordered.length;
   paging.append(pageButton("Previous passages",-1,offset===0),info,pageButton("Next passages",1,offset+pageSize>=ordered.length));heading.append(paging);
  }
  fragment.append(heading);
 }
 list.append(fragment);
}

function rootMatches(text,term,lang,phil){
 const script=lang==="grc"?"greek":"latin",stem=phil.stem(term,script);
 if(!stem)return [];
 return [...String(text||"").matchAll(/[\p{L}\p{M}]+/gu)].filter(m=>phil.stem(m[0],script)===stem);
}
async function indexedWorkPassages(workId,term,registered){
 const phil=window.VitruviaPhilology;
 if(!phil)return [];
 const out=[];
 for(const e of registered.filter(e=>["la","grc"].includes(e.language)&&e.format==="json-passages")){
  if(!/^(?:data\/classics-corpus\/[a-z0-9-]+\.json|https:\/\/libros\.vitruvius-digital-library\.org\/corpus\/[a-z0-9-]+\.json)$/.test(e.path))continue;
  const res=await fetch(e.path);if(!res.ok)throw Error("HTTP "+res.status+" · "+e.path);
  const doc=await res.json();
  if(doc.workId!==(e.sourceWorkId||workId)||doc.language!==e.language||!Array.isArray(doc.passages))throw Error("Edición no concordante");
  for(const p of doc.passages){
   const text=String(p.text||""),hits=rootMatches(text,term,e.language,phil);
   if(!hits.length)continue;
   const first=hits[0],link=e.reader+(e.reader.includes("?")?"&":"?")+"locus="+encodeURIComponent(p.locus)+"&q="+encodeURIComponent(first[0]);
   out.push({workId,author:e.author,title:e.title,language:e.language,edition:"Raíz indexada · texto original",source:e.path,locus:String(p.locus),term:first[0],hitsInPassage:hits.length,excerpt:text,originalText:text,link,attribution:e.sourceDescription||"",rootMatch:true});
  }
 }
 return out;
}

// A documented direct Greek/Latin pair, not a broad semantic synonym or guessed stem.
function directCorpusTerms(q){
 const key=String(q||"").trim().normalize("NFD").replace(/\p{M}/gu,"").toLowerCase().replace(/ς/g,"σ");
 if(key==="symmetria"||key==="συμμετρια")return {la:"symmetria",grc:"συμμετρία"};
 if(key==="logos"||key==="λογοσ")return {grc:"λόγος"};
 return /[Ͱ-Ͽἀ-῿]/u.test(q)?{grc:q}:{la:q};
}
function isLogosQuery(q){return directCorpusTerms(q).grc==="λόγος"}
function logosLatinForms(){return ["ratio","rationis","rationi","rationem","ratione","rationes","rationum","rationibus"]}
function isVitruviusWork(id,meta={}){return /vitruv|krohn-1912|rose-1899/i.test([id,meta?.author,meta?.title].join(" "))}
function verifiedCorpusTerms(q,language,inflections=false){
 const terms=directCorpusTerms(q),base=terms[language];
 if(!base)return [];
 if(inflections&&terms.la==="symmetria"&&terms.grc==="συμμετρία")
  return language==="la"?["symmetria","symmetriae","symmetriam","symmetriarum","symmetriis","symmetrias"]:["συμμετρία","συμμετρίας","συμμετρίᾳ","συμμετρίαν","συμμετρίαι","συμμετριῶν","συμμετρίαις"];
 return [base];
}
async function selectLibraryWork(workId,meta=null,inflections=false){
 if(workId==="vitruvius-recensio-la")workId="vitruvius";
 const term=input.value.trim();
 if(!workId||!term||typeof window.ClassicsCorpusSearch?.searchPassages!=="function")return;
 const token=++serial;
 currentQuery=term;selectedWorkId=workId;selectedPage=0;selectedLiteralRows=[];translationContext=null;
 semantic.disabled=true;
 const label=[meta?.author,meta?.title].filter(Boolean).join(" · ")||workId;
 status.textContent="Recuperando todos los pasajes de "+label+"…";
 list.replaceChildren();
 const pending=document.createElement("p");pending.className="lx-library-meta";pending.setAttribute("role","status");pending.textContent="Loading verified passages · "+label+"…";
 const previewRows=currentLiteralRows.filter(row=>row.workId===workId);
 if(previewRows.length){selectedLiteralRows=previewRows;showLiteralRows(previewRows,currentEditions)}
 list.prepend(pending);
 list.scrollIntoView({block:"start",behavior:"auto"});list.focus({preventScroll:true});
 try{
  const editions=await registeredEditions();if(token!==serial)return;
  currentEditions=editions;
  const registered=editions.filter(e=>e.workId===workId);
  const originals=registered.filter(e=>["la","grc"].includes(e.language));
  const languages=originals.length?[...new Set(originals.map(e=>e.language))]:[...new Set(registered.map(e=>e.language))];
  const specific=[];let failedEditions=0,loadedEditions=0;
  for(const l of languages){
   const equivalent=l==="la"&&isLogosQuery(term)&&isVitruviusWork(workId,meta);
   const forms=equivalent?logosLatinForms():verifiedCorpusTerms(term,l,inflections);
   if(!forms.length)continue;
   const unique=[...new Map(forms.map(f=>[(window.ClassicalLexicon?.fold?.(f)||f.normalize("NFD").replace(/\p{M}/gu,"").toLowerCase()),f])).values()];
   const found=await window.ClassicsCorpusSearch.searchPassages(unique,{workId,language:l,allMatches:true,includeOCR:false,maxPerEdition:100000});
   specific.push(...found.map(row=>equivalent?{...row,conceptEquivalent:"ratio"}:row));
   if(token!==serial)return;
   const d=window.ClassicsCorpusSearch.diagnostics?.()||{};failedEditions+=d.failed||0;loadedEditions+=d.loaded||0;
  }
  if(token!==serial)return;
  let selected=specific.filter(row=>row.workId===workId);
  if(!selected.length&&meta?.editions?.length){
   for(const candidate of meta.editions){
    const source=String(candidate.source||"").replace(/^Índice léxico · /,"");
    const lang=candidate.language;
    if(!["la","grc"].includes(lang)||!verifiedCorpusTerms(term,lang,inflections).length)continue;
    if(!/^(?:data\/classics-corpus\/[a-z0-9-]+\.json|https:\/\/libros\.vitruvius-digital-library\.org\/corpus\/[a-z0-9-]+\.json)$/.test(source))continue;
    try{
     const res=await fetch(source,{cache:"no-cache"});if(!res.ok)throw Error("HTTP "+res.status);
     const doc=await res.json(),identity=candidate.indexWorkId||workId;
     if(doc.workId!==identity||doc.language!==lang||!Array.isArray(doc.passages))throw Error("Source identity mismatch");
     loadedEditions++;
     for(const p of doc.passages){
      if(typeof p.text!=="string"||!p.locus)continue;
      const hits=verifiedCorpusTerms(term,lang,inflections).flatMap(form=>(window.ClassicalLexicon?.find(p.text,form,{prefix:false})||[]).map(span=>({span,form})));
      if(!hits.length)continue;
      const {span,form}=hits[0],reader=new URL("classics-text-reader.html",location.href);
      reader.search=new URLSearchParams({work:identity,lang,locus:String(p.locus),q:form}).toString();
      selected.push({workId,author:doc.author||meta.author,title:doc.title||meta.title,language:lang,source,locus:String(p.locus),term:form,hitsInPassage:hits.length,excerpt:p.text.slice(Math.max(0,span[0]-90),span[0])+"«"+p.text.slice(span[0],span[1])+"»"+p.text.slice(span[1],span[1]+140),originalText:p.text,link:reader.href,attribution:doc.attribution||source});
     }
    }catch{failedEditions++}
    if(token!==serial)return;
   }
  }
  const diagnostic={failed:failedEditions,loaded:loadedEditions};
  // Root index candidates are not literal attestations. Never append stem-only passages to a word search.
  selectedLiteralRows=selected;
  if(!selected.length){
   status.textContent=label+" · "+(diagnostic.failed||!diagnostic.loaded?"No se pudo verificar el texto original. No equivale a cero coincidencias.":"No se halló la forma literal «"+term+"» en las ediciones consultadas; el índice preliminar puede contar formas flexionadas o raíces.");
   pending.textContent=diagnostic.failed||!diagnostic.loaded?"Original text unavailable for "+label+". The index alone does not establish an exact quotation.":"No exact occurrence of “"+term+"” was found in "+label+". The preliminary index may include related or inflected forms.";
   if(previewRows.length){pending.textContent+=" Previously verified passages remain visible.";selectedLiteralRows=previewRows}
   return;
  }
  showLiteralRows(selected,currentEditions);
  const count=selected.reduce((n,r)=>n+(Number(r.hitsInPassage)||0),0);
  status.textContent=[selected[0]?.author,selected[0]?.title].filter(Boolean).join(" · ")+": "+count+" coincidencias de "+(selected.some(row=>row.conceptEquivalent)?"formas latinas de ratio (equivalencia contextual de λόγος)":inflections?"formas flexionadas del lema":"grafía exacta por lengua")+" mostradas en "+selected.length+" pasajes de la obra seleccionada, ordenados por locus."+(diagnostic.failed?" Algunas ediciones no pudieron cargarse.":"");
  const section=[...list.querySelectorAll(".lx-library-work-group")].find(e=>e.dataset.workId===workId);
  (section||list).scrollIntoView({behavior:"auto",block:"start"});
  // Translations are populated by the existing per-passage reader; do not block original text on them.
 }catch(error){
  if(token===serial){status.textContent="No se pudieron recuperar los pasajes de "+label+": "+String(error.message||error);pending.textContent="Could not retrieve the original passages · "+label+": "+String(error.message||error)}
 }finally{if(token===serial){button.disabled=false;semantic.disabled=false}}
}
async function execute(mode="literal"){
 const q=input.value.trim(),token=++serial;++inlineRevision;list.replaceChildren();workSummary.replaceChildren();workSummary.hidden=true;selectedWorkId="";currentLiteralRows=[];selectedLiteralRows=[];translationContext=null;currentQuery=q;
 if(!/[\p{L}]/u.test(q)){status.textContent="Escriba una palabra griega o latina para consultar los textos indexados.";return}
 if(!window.ClassicsCorpusSearch){status.textContent="El motor de textos clásicos no está disponible.";return}
 semantic.disabled=true;status.textContent="Buscando pasajes en las ediciones indexadas…";
 try{
  if(mode==="semantic"){
   const rows=await window.ClassicsCorpusSearch.semanticSearch(q,{limit:32});
   if(token!==serial)return;
   rows.forEach(addSummaryResult);
   status.textContent=rows.length?rows.length+" ediciones con correspondencias conceptuales documentadas. Es una búsqueda diferente del recuento literal y de la lematización.":"No se registraron correspondencias conceptuales para este término.";
  }else{
   // Passage-level retrieval: source loci and actual occurrences, not only one preview per edition.
   const greek=/[Ͱ-Ͽἀ-῿]/u.test(q);
   /* Una sentencia citada se trata como frase antes que como palabras suelta.
      «mens sana in corpore sano» devuelve Juvenal, Saturae 4.10.353-362, con
      su locus; y si la frase circula con otro orden que el de su fuente, se
      dice así y no se presenta como la frase. */
   if(/\s/.test(q.trim())&&window.VitruviaClassicsIndex){
    try{
     const frase=await window.VitruviaClassicsIndex.phraseSearch(q,{works:14,perWork:3});
     if(token!==serial)return;
     if(frase&&frase.rows.length){
      for(const row of frase.rows.slice(0,12)){
       const literal=row.match==="frase literal";
       addSummaryResult({
        workId:row.work.id,language:row.language,
        title:row.work.title+" · "+row.locus,
        author:(row.work.attribution||"").slice(0,180),
        excerpt:"…"+row.left.slice(-150)+" ⟦"+row.hit+"⟧ "+row.right.slice(0,150)+"…",
        meta:(literal?"FRASE LITERAL HALLADA EN LA EDICIÓN":"MISMAS PALABRAS EN EL PASAJE, EN OTRO ORDEN")+
          " · LOCUS "+row.locus+" · VERIFICADO CONTRA LA EDICIÓN",
        link:"classics-text-reader.html?work="+encodeURIComponent(row.work.id)+"&lang="+encodeURIComponent(row.language)+"&q="+encodeURIComponent(q),
        source:row.work.file
       });
      }
      status.textContent=frase.literal+" pasaje(s) con la frase literal"+
       (frase.reordered?" y "+frase.reordered+" con las mismas palabras en otro orden":"")+
       ". Buscando además cada palabra por separado…";
     }
    }catch{}
   }
   /* Primero, el recuento por edición desde el índice léxico: aparece sin
      descargar ningún texto, de modo que la lista no se hace esperar. Las
      fichas declaran que el pasaje todavía no se ha leído del original.
      Cuando llegan los pasajes verificados, sustituyen a este resumen. */
   let summaryShown=0;
   if(window.ClassicsCorpusSearch.indexSummary){
    try{
     const terms=Object.values(directCorpusTerms(q));
     const quick=(await Promise.all(terms.map(term=>window.ClassicsCorpusSearch.indexSummary(term,{limit:10000,translations:false})))).flat();
     // Preserve Greek literal results. Add Vitruvius separately as a documented Latin equivalent.
     if(isLogosQuery(q)){
      const equivalent=await window.ClassicsCorpusSearch.indexSummary("ratio",{limit:10000,translations:false}).catch(()=>[]);
      quick.push(...equivalent.filter(row=>row.language==="la"&&isVitruviusWork(row.workId,{author:row.workAuthor,title:row.title})).map(row=>({...row,conceptEquivalent:"ratio"})));
     }
     if(token!==serial)return;
     if(quick.length){
      const metadata=await registeredEditions();if(token!==serial)return;
      showIndexedWorks(quick,metadata);
      summaryShown=quick.length;
      status.textContent=quick.length+" ediciones contienen la raíz consultada. Recuperando los párrafos literales…";
     }
    }catch{}
   }
   // Present verified source paragraphs as they arrive; do not wait for every edition.
   // Never show an index-only work as if it had an attested quotation.
   let lastPaint=0;
   const onProgress=progress=>{
    if(token!==serial||!progress?.rows?.length)return;
    const now=Date.now();
    if(now-lastPaint<650&&progress.checked<progress.total)return;
    lastPaint=now;
    currentLiteralRows=progress.rows.slice(0,160);
    showLiteralRows(currentLiteralRows,currentEditions);
    status.textContent="Pasajes literales verificados: "+currentLiteralRows.length+
     " · ediciones examinadas: "+progress.checked+"/"+progress.total+
     ". Vista rápida; el recorrido completo se inicia en Concordancia completa.";
   };
   const direct=directCorpusTerms(q);
   const rows=[];let scanFailed=0;
   for(const [language,form] of Object.entries(direct)){
    rows.push(...await window.ClassicsCorpusSearch.searchPassages(form,{limit:160,maxPerEdition:12,previewEditions:48,language,onProgress:Object.keys(direct).length===1?onProgress:null}));
    if(token!==serial)return;
    scanFailed+=window.ClassicsCorpusSearch.diagnostics?.()?.failed||0;
   }
   if(token!==serial)return;
   /* El resumen por edición se sustituye por los pasajes verificados, pero las
      fichas de la frase se conservan: son un hallazgo distinto y más preciso. */
   // The list below the work counts contains verified source passages only.
   const counts=new Map();
   for(const row of rows){const key=[row.workId,row.language,row.edition,row.source].join("|");counts.set(key,(counts.get(key)||0)+1)}
   const editionCount=counts.size;
   const editions=await registeredEditions();
   if(token!==serial)return;
   currentLiteralRows=rows;currentEditions=editions;showLiteralRows(rows,editions);
   const diagnostic={failed:scanFailed};
   status.textContent=rows.length?
    rows.length+" pasajes mostrados de "+editionCount+" ediciones indexadas, con referencia y término resaltado. La lista tiene un límite de visualización; el recuento por lema de Lexicon se calcula por separado.":
    "No se encontraron pasajes con esta grafía literal en la vista rápida. El recorrido completo puede recuperar otros pasajes.";
   status.textContent+=" Vista rápida: hasta 48 ediciones por lengua consultadas; para todo el catálogo, abrir Concordancia completa.";
   if(diagnostic.failed)status.textContent+=" "+diagnostic.failed+" fuentes no pudieron cargarse; el resultado puede ser incompleto.";
  }
 }catch(error){if(token===serial)status.textContent="No se pudo completar la búsqueda: "+String(error.message||error)}
 finally{if(token===serial){button.disabled=false;semantic.disabled=false}}
}
translationSelect.addEventListener("change",async()=>{
 const workId=selectedWorkId;if(!workId||!selectedLiteralRows.length){if(currentLiteralRows.length)showLiteralRows(currentLiteralRows,currentEditions);return;}
 const token=++serial;
 status.textContent="Consultando traducción al "+(translationNames[translationSelect.value]||translationSelect.value)+"…";
 translationContext=await prepareTranslation(workId,currentEditions);
 if(token!==serial)return;
 showLiteralRows(selectedLiteralRows,currentEditions);
 status.textContent="Se muestra el pasaje original y la traducción al "+translationNames[translationSelect.value]+
  " cuando ambos comparten un locus editorial único. Si falta, se indica expresamente.";
});
// Translation language is independent of the interface language; English is the default.
button.addEventListener("click",()=>{const full=window.VitruviaFullConcordance;if(full?.startFromSearch){full.startFromSearch();return}const panel=document.getElementById("lx-full-concordance");if(panel){panel.open=true;panel.scrollIntoView({block:"start"});return}status.textContent="La concordancia completa no se ha cargado. Recargá la página para acceder al recorrido integral."});
semantic.addEventListener("click",()=>execute("semantic"));
// Corpus complementario explícitamente bajo demanda: el buscador principal
// no debe lanzar una segunda búsqueda exhaustiva de todas las ediciones.
input.addEventListener("input",()=>{serial++;inlineRevision++;selectedWorkId="";currentLiteralRows=[];selectedLiteralRows=[];translationContext=null;currentQuery="";button.disabled=false;semantic.disabled=false;list.replaceChildren();workSummary.replaceChildren();workSummary.hidden=true;status.textContent="Escribí una palabra y pulsá Buscar para listar libros, cantidades y párrafos.";});
status.textContent="Consulta bajo demanda: no se cargan todas las ediciones al abrir Lexicon.";
// Deep links with an actual term should produce attested corpus results automatically.
// Delay until the parent Lexicon has populated its search control.

const readerParams=new URLSearchParams(location.search);
async function readerAttestation(){
 const workId=readerParams.get("work"),locus=readerParams.get("locus"),term=readerParams.get("q");
 if(!workId||!locus||!term||term.length>90||!/^[a-z0-9-]{3,60}$/.test(workId))return;
 readerEvidence.hidden=false;readerEvidence.replaceChildren();
 const h=document.createElement("h4");h.textContent="Testimonio contextual de Bibliotheca";readerEvidence.append(h);
 try{
  const response=await fetch("data/classics-corpus/search-registry.json");if(!response.ok)throw Error("Índice no disponible");
  const registry=await response.json();
  const edition=(registry.entries||[]).find(e=>e.workId===workId&&e.language==="grc"&&e.format==="json-passages")||(registry.entries||[]).find(e=>e.workId===workId&&e.language==="la"&&e.format==="json-passages");
  if(!edition||!/^data\/classics-corpus\/[a-z0-9_-]+\.json$/.test(edition.path))throw Error("Edición indexada no encontrada");
  const res=await fetch(edition.path);if(!res.ok)throw Error("Edición no disponible");
  const doc=await res.json();
  const item=(doc.passages||[]).find(p=>p.locus===locus&&typeof p.text==="string");if(!item)throw Error("Pasaje no encontrado");
  const norm=x=>String(x||"").normalize("NFD").replace(/\p{M}/gu,"").toLocaleLowerCase().replace(/ς/g,"σ");
  const words=[...item.text.matchAll(/[\p{L}\p{M}]+/gu)].filter(m=>norm(m[0])===norm(term));
  const text=document.createElement("p");const raw=item.text;let cursor=0;
  for(const match of words){text.append(document.createTextNode(raw.slice(cursor,match.index)));const mark=document.createElement("mark");mark.textContent=match[0];text.append(mark);cursor=match.index+match[0].length}
  text.append(document.createTextNode(raw.slice(cursor)));text.lang=edition.language;readerEvidence.append(text);
  const provenance=document.createElement("small");provenance.textContent=[edition.author,edition.title,"Pasaje "+locus.split(":").pop(),words.length+" coincidencia(s) exactas con normalización de diacríticos"].join(" · ");readerEvidence.append(provenance);
  const links=document.createElement("p");
  for(const [label,url] of [["Leer locus en visor académico","classics-text-reader.html?"+new URLSearchParams({work:workId,lang:edition.language,locus,q:term}).toString()],["Consultar ficha académica","classics-work-record.html?work="+encodeURIComponent(workId)]]){
   const a=document.createElement("a");a.href=url;a.textContent=label;links.append(a);
  }
  readerEvidence.append(links);
  if(!words.length){const caution=document.createElement("p");caution.textContent="La grafía solicitada no se identifica aquí como coincidencia literal. Compruebe flexión y lectura en la edición.";readerEvidence.append(caution)}
 }catch(error){const p=document.createElement("p");p.textContent="No se pudo consultar automáticamente el pasaje de origen: "+error.message;readerEvidence.append(p)}
}
void readerAttestation();


/* Author-first concordance: explicit selection, exhaustive per registered work,
   no candidate-index gate, and no inferred equivalence presented as literal. */
const authorForm=document.getElementById("lx-form");
let authorSearch=null;
if(authorForm){
 const mk=(tag,txt)=>{const el=document.createElement(tag);if(txt!=null)el.textContent=txt;return el};
 const foldName=x=>String(x||"").normalize("NFD").replace(/\p{M}/gu,"").toLowerCase().replace(/ς/g,"σ").replace(/[^\p{L}\p{N}]+/gu," ").trim();
 const variants=[
 ["julio cesar","julius caesar","gaius iulius caesar","jules cesar","giulio cesare","iulius caesar"],
 ["vitruvio","vitruvius","vitruve","marcus vitruvius pollio","marco vitruvio polion"],
 ["platon","plato","πλατων","platone"],["aristoteles","aristotle","αριστοτελης","aristote"],
 ["ciceron","cicero","marcus tullius cicero","cicerone"],["homero","homer","ομηρος","homere"],
 ["virgilio","virgil","vergilius","virgile"],["plutarco","plutarch","πλουταρχος","plutarque"],
 ["flavio josefo","flavius josephus","josephus"],["filon de alejandria","philo of alexandria","philo"]
 ].map(a=>a.map(foldName));
 const panel=mk("section");panel.id="lx-author-search";panel.setAttribute("aria-label","Búsqueda por palabra y autor");
 const label=mk("label","Autor de Bibliotheca (opcional)");label.htmlFor="lx-author-name";
 const author=mk("input");author.id="lx-author-name";author.type="search";author.placeholder="Julio César, Platón, Cicerón…";author.setAttribute("list","lx-author-names");author.autocomplete="off";
 const datalist=mk("datalist");datalist.id="lx-author-names";
 const eqLabel=mk("label");const eq=mk("input");eq.type="checkbox";eq.checked=true;eqLabel.append(eq,document.createTextNode(" Incluir equivalencias grecolatinas documentadas"));
 const stop=mk("button","Cancelar");stop.type="button";stop.hidden=true;
 const bar=mk("div");bar.className="lx-author-bar lx-author-search-pill";const lens=mk("span","⌕");lens.className="lx-author-search-icon";lens.setAttribute("aria-hidden","true");const clear=mk("button","✕");clear.type="button";clear.className="lx-author-clear";clear.title="Limpiar autor";clear.setAttribute("aria-label","Limpiar autor");bar.append(lens,author,clear,stop);
 const notice=mk("p","Usá Buscar arriba o Enter. Con autor, los pasajes aparecen aquí, debajo de la búsqueda. Las equivalencias son candidatas contextuales, no citas literales del término original.");
 const msg=mk("p");msg.setAttribute("role","status");msg.setAttribute("aria-live","polite");
 const out=mk("div");out.id="lx-author-results";panel.append(label,bar,datalist,eqLabel,notice,msg,out);
 (authorForm.closest(".search-wrap")||authorForm).after(panel);
 const css=mk("style");css.textContent="#lx-author-search{max-width:1120px;margin:14px 0;text-align:start;color:inherit}#lx-author-search .lx-author-bar{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin:6px 0}#lx-author-name{box-sizing:border-box;min-height:44px;min-width:0;max-width:100%;flex:1 1 300px;border:1px solid #888;border-radius:6px;padding:9px 12px;background:transparent;color:inherit;font:16px/1.35 system-ui}#lx-author-search button{min-height:44px;padding:8px 12px;font:16px/1.35 system-ui;color:inherit;border:1px solid #888;border-radius:6px;background:transparent;cursor:pointer}#lx-author-search label{font:600 15px/1.4 system-ui;color:inherit}#lx-author-search p{font:14px/1.5 system-ui;color:inherit;margin:6px 0}#lx-author-search article{border-bottom:1px solid #8886;padding:10px 0;overflow-wrap:anywhere}#lx-author-search article blockquote{font:18px/1.6 Georgia,serif;margin:8px 0;white-space:pre-wrap}#lx-author-search mark.lx-author-hit{background:#ffdc55!important;color:#201800!important;border-radius:3px;padding:0 2px}#lx-author-search mark.lx-author-hit button{display:inline!important;min-height:0!important;padding:0!important;margin:0!important;border:0!important;border-radius:0!important;background:transparent!important;color:inherit!important;font:inherit!important;line-height:inherit!important;text-decoration:underline;text-decoration-color:#8d6500;text-underline-offset:3px;cursor:pointer}#lx-author-search mark.lx-author-hit:hover{background:#ffbf26!important}#lx-author-search a{color:inherit;text-decoration:underline}#lx-author-search [hidden]{display:none!important}#lx-author-search :focus-visible{outline:2px solid currentColor;outline-offset:2px}@media(max-width:560px){#lx-author-name{flex-basis:100%}}";css.textContent+="#lx-author-search .lx-author-search-pill{box-sizing:border-box;display:flex;flex-wrap:nowrap;gap:8px;border:1px solid #373737;border-radius:45px;padding:5px 7px 5px 18px;min-height:60px;background:#181818;color:#e8e8e6;box-shadow:0 7px 26px #0003}#lx-author-search .lx-author-search-pill #lx-author-name{border:0!important;border-radius:0!important;background:transparent!important;box-shadow:none!important;outline:none!important;padding:4px 0!important;width:0!important;min-width:0!important;flex:1 1 0%!important;color:inherit!important;font:400 20px/1.35 Georgia,serif!important}#lx-author-search .lx-author-search-pill:focus-within{border-color:#999}#lx-author-search .lx-author-search-icon{color:#aaa;font-size:20px;flex:none}#lx-author-search .lx-author-search-pill .lx-author-clear{border:0!important;border-radius:50%!important;min-width:44px;background:transparent!important;font-size:19px;flex:none}html[data-theme=light] #lx-author-search .lx-author-search-pill{background:#fff;color:#1d2421;border-color:#c8c6bd}#lx-author-results{margin-top:12px;scroll-margin-top:90px}";document.head.append(css);

 // Own the author-hit event before generic document-level word handlers.
 // If the shared modal is unavailable, reuse the same dictionary renderer inline.
 async function openAuthorDictionary(hit){
  const word=hit.dataset.word||hit.textContent.trim(),lang=hit.lang;
  const card=hit.closest("article");if(!card||!word)return;
  const popup=window.VitruviaClassicalWordPopup;
  if(popup?.openMark){
   try{await popup.openMark(hit,word);const dialog=document.getElementById("classics-lexical-popup");if(dialog?.open&&getComputedStyle(dialog).display!=="none")return}catch(error){console.warn("Author dictionary modal:",error)}
  }
  let box=card.querySelector(".lx-author-inline-dictionary");
  if(!box){box=mk("section");box.className="lx-author-inline-dictionary";box.style.cssText="border:1px solid #bd9b44;border-radius:8px;padding:14px;margin:10px 0";card.append(box)}
  box.replaceChildren();const close=mk("button","Close dictionary");close.type="button";close.onclick=()=>{box.remove();hit.focus()};const body=mk("div");box.append(close,body);body.textContent="Loading English dictionary…";
  box.scrollIntoView({block:"nearest"});
  try{if(!window.ClassicalLexicon?.renderPanel)throw Error("Dictionary module unavailable");await window.ClassicalLexicon.renderPanel(body,word,{lang,work:card.dataset.work||"",englishOnly:true,online:false})}
  catch(error){body.textContent="The dictionary could not be loaded. ";const a=mk("a",lang==="grc"?"Open Greek dictionary (LSJ)":"Open Latin dictionary (Lewis & Short)");a.href="https://www.perseus.tufts.edu/hopper/morph?l="+encodeURIComponent(word)+"&la="+(lang==="grc"?"greek":"latin");a.target="_blank";a.rel="noopener noreferrer";body.append(a)}
 }
 window.addEventListener("click",event=>{
  const hit=event.target instanceof Element?event.target.closest("#lx-author-search .lx-author-dictionary-word"):null;
  if(!hit)return;event.preventDefault();event.stopImmediatePropagation();void openAuthorDictionary(hit);
 },true);
 let catalogueTask=null,active=null;
 function catalogue(){
  if(!catalogueTask)catalogueTask=registeredEditions().then(editions=>{
   const groups=new Map();
   for(const e of editions){if(!e.author||!e.workId||!["la","grc"].includes(e.language))continue;
    const name=String(e.author).replace(/\s*\(libro VIII: Aulo Hircio\)$/i,"").trim(),key=foldName(name);
    if(!groups.has(key))groups.set(key,{name,keys:new Set([key]),editions:[]});
    const g=groups.get(key);g.editions.push(e);g.keys.add(foldName(e.author));
   }
   for(const g of groups.values())for(const a of variants)if(a.includes(foldName(g.name)))for(const v of a)g.keys.add(v);
   const all=[...groups.values()].sort((a,b)=>a.name.localeCompare(b.name,"es"));
   datalist.replaceChildren();for(const g of all){const o=mk("option");o.value=g.name;datalist.append(o)}
   return all;
  });
  return catalogueTask;
 }
 author.addEventListener("focus",()=>void catalogue(),{once:true});
 function pick(groups,q){const key=foldName(q);if(!key)return [];const exact=groups.filter(g=>g.keys.has(key));return exact.length?exact:groups.filter(g=>[...g.keys].some(k=>key.split(" ").every(t=>k.includes(t))))}
 function formsFor(q){
  const forms=directCorpusTerms(q),out=Object.entries(forms).map(([language,term])=>({language,term,kind:"literal"}));
  if(eq.checked&&isLogosQuery(q)){for(const term of logosLatinForms())out.push({language:"la",term,kind:"posible equivalencia contextual · ratio"});for(const term of ["verbum","verbi","verbo","verba","verborum","verbis"])out.push({language:"la",term,kind:"posible equivalencia contextual · verbum"});}
  if(eq.checked&&/^(ratio|verbum)$/i.test(q))out.push({language:"grc",term:"λόγος",kind:"posible equivalencia contextual"});
  return out;
 }
 function render(rows){
  out.replaceChildren();if(!rows.length)return;
  const heading=mk("h3","Pasajes del autor seleccionado");heading.style.cssText="font:600 20px/1.4 system-ui;margin:12px 0";out.append(heading);
  let page=0;const size=20,nav=mk("div"),prev=mk("button","Anterior"),next=mk("button","Siguiente"),count=mk("span"),body=mk("div");nav.className="lx-author-bar";prev.type=next.type="button";nav.append(prev,count,next);out.append(nav,body);
  function paint(){body.replaceChildren();count.textContent=(page+1)+" / "+Math.ceil(rows.length/size)+" · "+rows.length+" pasajes";prev.disabled=page===0;next.disabled=(page+1)*size>=rows.length;
   for(const {row,forms} of rows.slice(page*size,(page+1)*size)){
    const card=mk("article"),h=mk("strong",[row.author,row.title,row.locus].filter(Boolean).join(" · ")),meta=mk("p",[forms.map(f=>f.kind+": "+f.term).join(" · "),row.language,row.edition].filter(Boolean).join(" · ")),quote=mk("blockquote");quote.lang=row.language;card.dataset.work=row.workId||"";card.dataset.locus=row.locus||"";const raw=row.originalText||"";let cursor=0;for(const [a,b] of [...new Map(forms.flatMap(f=>exactSpans(raw,f.term)).map(span=>[span.join(":"),span])).values()].sort((a,b)=>a[0]-b[0])){const hit=mk("mark");hit.className="lx-author-hit";const lexical=mk("button",raw.slice(a,b));lexical.type="button";lexical.className="lx-author-dictionary-word";lexical.lang=row.language;lexical.dataset.word=raw.slice(a,b);lexical.title="Open English dictionary";lexical.setAttribute("aria-label","Open English dictionary: "+raw.slice(a,b));hit.append(lexical);quote.append(document.createTextNode(raw.slice(cursor,a)),hit);cursor=b}quote.append(document.createTextNode(raw.slice(cursor)));card.append(h,meta,quote);
    const href=safeLocalUrl(row.link);if(href){const a=mk("a","Abrir locus en la edición");a.href=href;card.append(a)}card.append(mk("p","Fuente: "+row.source));body.append(card);
   }
  }
  prev.onclick=()=>{page--;paint()};next.onclick=()=>{page++;paint()};paint();
 }
 async function run(q=input.value.trim(),name=author.value.trim()){
  if(active)active.abort();const task=new AbortController();active=task;const signal=task.signal;const live=()=>active===task&&!signal.aborted;
  author.value=name;out.replaceChildren();stop.hidden=false;msg.textContent="Consultando el registro de Bibliotheca…";
  try{
   if(!q||!name){msg.textContent="Introducí una palabra y un autor.";return}
   if(/\p{Script=Hebrew}/u.test(q)){msg.textContent="Esta concordancia está limitada al latín y al griego.";return}
   const groups=await catalogue();if(!live())return;
   const matches=pick(groups,name);if(!matches.length){msg.textContent="Autor no localizado en el registro textual grecolatino; no equivale a cero coincidencias.";return}
   if(matches.length>1){msg.textContent="Elegí un autor preciso: "+matches.slice(0,15).map(g=>g.name).join(" · ");return}
   const g=matches[0];author.value=g.name;
   const jobs=[];for(const language of ["la","grc"]){const forms=formsFor(q).filter(f=>f.language===language);if(!forms.length)continue;for(const id of new Set(g.editions.filter(e=>e.language===language).map(e=>e.workId)))for(let i=0;i<forms.length;i+=12)jobs.push({id,language,forms:forms.slice(i,i+12)})}
   if(!jobs.length){msg.textContent=g.name+": no hay ediciones registradas en la lengua solicitada. Activá las equivalencias documentadas si están disponibles, o consultá una forma de la lengua original.";return}
   const rows=[],seen=new Map();let failed=0,loaded=0,done=0;
   for(const job of jobs){if(!live())return;
    try{
     const found=await window.ClassicsCorpusSearch.searchPassages(job.forms.map(f=>f.term),{workId:job.id,language:job.language,allMatches:true,includeOCR:false,signal});if(!live())return;
     const diag=window.ClassicsCorpusSearch.diagnostics();failed+=diag.failed||0;loaded+=diag.loaded||0;
     for(const row of found){const forms=job.forms.filter(f=>exactSpans(row.originalText,f.term).length);if(!forms.length)continue;const key=[row.workId,row.source,row.locus].join("|");let entry=seen.get(key);if(!entry){entry={row,forms:[]};seen.set(key,entry);rows.push(entry)}for(const form of forms)if(!entry.forms.some(f=>f.term===form.term))entry.forms.push(form)}
    }catch(e){if(!live())return;failed++}
    msg.textContent=g.name+" · consultas "+(++done)+"/"+jobs.length+" · "+rows.length+" pasajes recuperados";
   }
   if(!live())return;
   rows.sort((a,b)=>Number(!a.forms.some(f=>f.kind==="literal"))-Number(!b.forms.some(f=>f.kind==="literal"))||compareLoci(a.row,b.row));render(rows);
   msg.textContent=g.name+" · "+rows.length+" pasajes por edición · "+loaded+" lecturas de edición completadas."+(failed?" "+failed+" fuentes o consultas fallidas; cobertura parcial.":!loaded?" No se pudo verificar ninguna edición.":!rows.length?" Sin coincidencias en las ediciones examinadas.":"");
  }catch(e){if(live())msg.textContent="Error de consulta: "+String(e.message||e)}
  finally{if(active===task){active=null;stop.hidden=true}}
 }
 stop.onclick=()=>{active?.abort();active=null;stop.hidden=true;msg.textContent="Búsqueda cancelada."};
 const clearAuthorResults=()=>{active?.abort();active=null;stop.hidden=true;out.replaceChildren();msg.textContent=""};
 input.addEventListener("input",clearAuthorResults);author.addEventListener("input",clearAuthorResults);clear.onclick=()=>{author.value="";clearAuthorResults();author.focus()};document.getElementById("lx-clear")?.addEventListener("click",clearAuthorResults);
 const submitAuthor=()=>{++serial;++inlineRevision;workSummary.replaceChildren();workSummary.hidden=true;list.replaceChildren();currentLiteralRows=[];selectedLiteralRows=[];selectedWorkId="";void run()};
 window.addEventListener("submit",e=>{if(e.target!==authorForm)return;if(!author.value.trim()){clearAuthorResults();return}e.preventDefault();e.stopImmediatePropagation();submitAuthor()},true);
 author.addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();authorForm.requestSubmit()}});
 authorSearch=(q,name)=>{input.value=q;author.value=name;submitAuthor()};
}

const initial=new URLSearchParams(location.search).get("q");
const singleWord=q=>typeof q==="string"&&q.length<=100&&/^[\p{L}\p{M}]+(?:[-'’][\p{L}\p{M}]+)*$/u.test(q);
function autoLiteralQuery(query){
 const q=String(query||"").trim();
 if(!singleWord(q)||input.value.trim()!==q||document.getElementById("lx-author-name")?.value.trim())return;
 if(currentQuery===q&&(semantic.disabled||!workSummary.hidden||list.childElementCount))return;
 void execute("literal");
}
window.addEventListener("vitruvia:lexicon-search",event=>{
 if(event.detail?.mode==="palabra")autoLiteralQuery(event.detail?.query);
});
if(initial&&singleWord(initial)&&readerParams.get("orden")!=="vitruvio"){
 const start=()=>{if(!input.value.trim())input.value=initial;autoLiteralQuery(initial)};
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",()=>setTimeout(start,0),{once:true});
 else setTimeout(start,0);
}
/* Excepción explícita: con «orden=vitruvio» (enlaces desde los capítulos del
   Codex H) se lee primero Vitruvio y, a continuación, el resto de las obras
   clásicas. El bloque pasa debajo de los resultados vitruvianos y la búsqueda
   completa se lanza una sola vez, cuando Lexicon ya mostró los suyos. */
if(new URLSearchParams(location.search).get("orden")==="vitruvio"&&initial&&/[\p{L}]/u.test(initial.trim())){
 const after=grid||results;after.insertAdjacentElement("afterend",parent);
 title.textContent="Después de Vitruvio · el resto de las obras clásicas";
 let tries=0;const wait=()=>{if(results.children.length&&input.value.trim()){execute("literal");return}if(++tries<40)setTimeout(wait,250)};
 setTimeout(wait,400);
}
})();
