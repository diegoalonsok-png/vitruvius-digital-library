/* Concordancia por locus de Bibliotheca. Implementación independiente,
   inspirada en funciones de Perseus / Scaife. Solo testimonios realmente leídos.
   Los candidatos morfológicos no se presentan como lemas verificados. */
(()=>{"use strict";
const node=(tag,txt,cls)=>{const n=document.createElement(tag);if(txt!==undefined&&txt!==null)n.textContent=String(txt);if(cls)n.className=cls;return n};
const safeLink=s=>{try{const u=new URL(String(s||""),location.href);return u.origin===location.origin&&/\/([a-z0-9-]+\/)*[a-z0-9-]+\.html$/i.test(u.pathname)?u.pathname+u.search+u.hash:""}catch{return ""}};
const fold=s=>String(s||"").normalize("NFD").replace(/\p{M}/gu,"").toLowerCase().replace(/ς/g,"σ").trim();
let token=0,versions=[];
function init(){
 const parent=document.querySelector(".searcharea");
 if(!parent||document.getElementById("bibliotheca-concordance"))return;
 const pane=node("section",null,"bws-concordance");pane.id="bibliotheca-concordance";
 const h=node("h3","Concordancia filológica de obras y pasajes");
 const permalink=node("a","Copiar enlace de esta consulta");permalink.href="#bibliotheca-concordance";permalink.className="bws-concordance-permalink";permalink.hidden=true;
 permalink.addEventListener("click",async e=>{e.preventDefault();try{await navigator.clipboard.writeText(permalink.href);permalink.textContent="Enlace copiado"}catch{location.href=permalink.href}});
 const p=node("p","Búsqueda literal en textos efectivamente indexados (griego y latín). Cada resultado conserva obra, edición, locus y un enlace al pasaje. Las formas flexionadas solo se buscan si se escriben; esto no es lematización académica automática.");
 const form=node("form");form.setAttribute("role","search");form.setAttribute("aria-label","Concordancia académica");
 const q=node("input");q.type="search";q.placeholder="architectura · symmetria · Ἀχιλλεύς · πόλις";q.required=true;q.maxLength=120;q.setAttribute("aria-label","Palabra o frase exacta, griega o latina");
 const lang=node("select");lang.setAttribute("aria-label","Lengua original");
 for(const [v,t] of [["","Griego y latín"],["la","Solo latín"],["grc","Solo griego"]])lang.append(new Option(t,v));
 const works=node("select");works.setAttribute("aria-label","Obra");works.append(new Option("Todas las obras indexadas",""));
 const go=node("button","Localizar pasajes");go.type="submit";
 const controls=node("div",null,"bws-concordance-controls");controls.append(q,lang,works,go);form.append(controls);
 const count=node("p","Cargando índice de ediciones…","bws-concordance-status");count.setAttribute("role","status");count.setAttribute("aria-live","polite");
 const results=node("ol",null,"bws-concordance-hits");
 const more=node("button","Mostrar más loci");more.type="button";more.hidden=true;
 const ai=node("button","Rank retrieved passages with AI (experimental)");ai.type="button";ai.hidden=true;
 const aiStatus=node("p","","bws-help");aiStatus.setAttribute("role","status");
 const aiHint=node("p","Optional: sends this term and up to 32 already retrieved excerpts to the same-site experimental PyTorch service. Does not change literal matches or their count. No training from reader queries.","bws-help");aiHint.hidden=true;
 const semantic=node("button","Semantic search · AI (experimental)");semantic.type="button";semantic.hidden=new URLSearchParams(location.search).get("neural")!=="1";
 const semanticStatus=node("p","","bws-help");semanticStatus.setAttribute("role","status");
 const semanticResults=node("ol",null,"bws-concordance-hits");
 const semanticHint=node("p","Search by meaning in the indexed editions. Your query is sent to the same-site experimental service only when you select this button. Similarity is not an exact word match or proof of completeness.","bws-help");semanticHint.hidden=semantic.hidden;
 const method=node("p","Método: búsqueda literal sobre transcripciones con pasajes identificados; el resultado no certifica manuscritos ni establece un aparato crítico. Los manuscritos OCR y las traducciones quedan excluidos de este filtro. Los loci proceden de los registros originales; no se generan numeraciones nuevas.","bws-help");
 pane.append(h,p,form,permalink,count,ai,aiHint,aiStatus,results,more,semantic,semanticHint,semanticStatus,semanticResults,method);
 const workPanel=document.getElementById("bibliotheca-work-search");
 if(workPanel)workPanel.insertAdjacentElement("afterend",pane);else parent.append(pane);
 let hits=[],display=0,searching=false,rankController=null,lastTerm="";
 const resetRank=()=>{rankController?.abort();rankController=null;ai.hidden=true;ai.disabled=false;aiHint.hidden=true;aiStatus.textContent="";lastTerm="";};
 const render=()=>{
  results.replaceChildren();
  const batch=hits.slice(display,display+25);
  for(const x of batch){
   const li=node("li",null,"bws-concordance-hit");
   const a=node("a",[(x.author||""),(x.title||x.workId),(x.locus||"locus no indicado")].filter(Boolean).join(" · "));
   const url=safeLink(x.link);
   if(url)a.href=url;else {li.append(node("strong","Pasaje identificado; enlace de lector no validado"))}
   if(url)li.append(a);
   const meta=node("p",[
    "Lengua: "+(x.language==="grc"?"griego":x.language==="la"?"latín":x.language),
    x.edition?"Edición: "+x.edition:"",
    "Forma: "+(x.term||q.value.trim()),
    x.attribution?"Procedencia: "+x.attribution:""
   ].filter(Boolean).join(" · "),"bws-concordance-meta");
   li.append(meta,node("p",x.excerpt||"","bws-concordance-excerpt"));
   const cite=node("button","Copiar referencia");cite.type="button";
   cite.addEventListener("click",async()=>{
    const value=[x.author,x.title,x.locus,"Lengua: "+x.language,x.edition?"Edición: "+x.edition:"",x.attribution?"Procedencia: "+x.attribution:"",x.source?"Archivo: "+x.source:"",url?location.origin+url:""].filter(Boolean).join(" · ");
    try{await navigator.clipboard.writeText(value);cite.textContent="Referencia copiada"}
    catch{cite.textContent="Seleccione el enlace para copiar la referencia"}
   });
   li.append(cite);results.append(li);
  }
  display+=batch.length;more.hidden=display>=hits.length;
 };
 more.addEventListener("click",render);
 ai.addEventListener("click",async()=>{
  if(searching||hits.length<2||!lastTerm||q.value.trim()!==lastTerm)return;
  const my=token,term=lastTerm,original=hits.slice(),head=original.slice(0,32);
  rankController?.abort();const controller=new AbortController();rankController=controller;
  const timeout=setTimeout(()=>controller.abort(),8000);ai.disabled=true;aiStatus.textContent="Ranking retrieved passages…";
  try{const response=await fetch("/api/bibliotheca/rank",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({question:term,excerpts:head.map(x=>String(x.excerpt||"").slice(0,1500))}),signal:controller.signal,cache:"no-store",credentials:"same-origin"});
   if(!response.ok)throw Error("HTTP "+response.status);const data=await response.json(),order=data.order;
   if(my!==token||q.value.trim()!==term||rankController!==controller)return;
   if(data.engine!=="pytorch"||data.scope!=="candidate_rerank_only"||!Array.isArray(order)||order.length!==head.length||new Set(order).size!==head.length||order.some(i=>!Number.isInteger(i)||i<0||i>=head.length))throw Error("Invalid ranking");
   hits=order.map(i=>head[i]).concat(original.slice(head.length));display=0;render();aiStatus.textContent="PyTorch reordered "+head.length+" retrieved passages; all literal matches retained.";
  }catch{if(my===token&&rankController===controller)aiStatus.textContent="AI ranking unavailable; original concordance retained.";}
  finally{clearTimeout(timeout);if(rankController===controller){rankController=null;ai.disabled=false;}}
 });
 q.addEventListener("input",resetRank);
 let semanticController=null;
 const clearSemantic=()=>{semanticController?.abort();semanticController=null;semantic.disabled=false;semanticStatus.textContent="";semanticResults.replaceChildren();};
 q.addEventListener("input",clearSemantic);
 for(const select of [lang,works])select.addEventListener("change",clearSemantic);
 form.addEventListener("submit",clearSemantic);
 semantic.addEventListener("click",async()=>{
  const question=q.value.trim(),language=lang.value,work_id=works.value;
  clearSemantic();
  if(question.length<2){semanticStatus.textContent="Enter a search term or question.";return}
  const controller=new AbortController();semanticController=controller;semantic.disabled=true;
  semanticStatus.textContent="Searching indexed passages by meaning…";
  const timeout=setTimeout(()=>controller.abort(),20000);
  try{
   const response=await fetch("/api/bibliotheca/semantic",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({question,language,work_id}),signal:controller.signal,cache:"no-store",credentials:"same-origin"});
   if(!response.ok)throw Error("HTTP "+response.status);
   const data=await response.json();
   if(semanticController!==controller||q.value.trim()!==question||lang.value!==language||works.value!==work_id)return;
   if(data.engine!=="pytorch"||data.scope!=="semantic_passages"||!Array.isArray(data.results)||data.results.length>50||![data.indexed_works,data.indexed_editions,data.indexed_chunks,data.skipped_entries].every(n=>Number.isSafeInteger(n)&&n>=0))throw Error("Invalid response");
   const valid=new Set(versions.map(v=>[v.workId,v.language,v.path].join("|")));
   let shown=0;
   for(const x of data.results){
    if(!x||!valid.has([x.workId,x.language,x.source].join("|"))||(language&&x.language!==language)||(work_id&&x.workId!==work_id)||typeof x.excerpt!=="string"||typeof x.locus!=="string")continue;
    const link=safeLink(x.link);if(!link)continue;
    const u=new URL(link,location.href);
    if(!u.pathname.endsWith("/classics-text-reader.html")||u.searchParams.get("work")!==x.workId||u.searchParams.get("lang")!==x.language||u.searchParams.get("locus")!==x.locus)continue;
    const li=node("li",null,"bws-concordance-hit");
    const a=node("a",[x.author,x.title,x.locus].filter(Boolean).join(" · "));a.href=link;
    li.append(a,node("p",[x.language,x.edition,x.locusKind].filter(Boolean).join(" · "),"bws-concordance-meta"),node("p",x.excerpt,"bws-concordance-excerpt"));semanticResults.append(li);shown++;
   }
   semanticStatus.textContent=shown+" semantic results shown · "+data.indexed_works+" works / "+data.indexed_editions+" editions / "+data.indexed_chunks+" indexed chunks · "+data.skipped_entries+" skipped registry entries. "+(shown?"Not literal concordance counts.":"No qualifying passages shown; not evidence of absence.");
  }catch{if(semanticController===controller)semanticStatus.textContent="Semantic index or AI service unavailable. Literal concordance remains available."}
  finally{clearTimeout(timeout);if(semanticController===controller){semanticController=null;semantic.disabled=false}}
 });
 const setState=s=>{count.textContent=s};
 async function search(e){
  e?.preventDefault();const my=++token,term=q.value.trim();
  resetRank();results.replaceChildren();hits=[];display=0;more.hidden=true;
  if(fold(term).length<2){setState("Ingrese al menos dos caracteres.");return}
  const engine=window.ClassicsCorpusSearch;
  if(!engine?.searchPassages){setState("La búsqueda de pasajes no está disponible; el catálogo de títulos sigue funcionando.");return}
  const matches=versions.filter(v=>(!lang.value||v.language===lang.value)&&(!works.value||v.workId===works.value));
  const share=new URL(location.href);share.searchParams.set("concordance",term);
  if(lang.value)share.searchParams.set("c-lang",lang.value);else share.searchParams.delete("c-lang");
  if(works.value)share.searchParams.set("c-work",works.value);else share.searchParams.delete("c-work");
  share.hash="bibliotheca-concordance";permalink.href=share.href;permalink.hidden=false;permalink.textContent="Copiar enlace de esta consulta";
  if(!matches.length){setState("No hay transcripciones originales registradas con esos filtros.");return}
  searching=true;go.disabled=true;
  setState("Examinando textos y loci de las ediciones seleccionadas…");
  try{
   const list=await engine.searchPassages([term],{
    allowedWorkIds:[...new Set(matches.map(x=>x.workId))],language:lang.value,
    limit:250,maxPerEdition:80,includeOCR:false,
    isCancelled:()=>my!==token,
    onProgress:(rows,progress)=>{if(my===token)setState("Ediciones examinadas: "+progress.examined+" de "+progress.targeted+"…")}
   });
   if(my!==token)return;
   // A language filter without language selection must still hide translations.
   const allowed=new Set(matches.map(x=>[x.workId,x.language,x.source||x.path].join("|")));
   hits=list.filter(x=>["la","grc"].includes(x.language)&&!x.ocr&&
    (!works.value||x.workId===works.value)&&(!lang.value||x.language===lang.value)&&
    allowed.has([x.workId,x.language,x.source].join("|")));
   const diag=engine.diagnostics?.()||{};
   const failures=Number(diag.failed||0);
   const examined=Number(diag.loaded||0);
   const suffix=failures?" · Advertencia: "+failures+" edición(es) no pudieron leerse; el resultado es incompleto.":"";
   setState(hits.length+" loci recuperados · "+examined+" ediciones textuales leídas"+suffix+". Máximo 250 registros; no es un recuento exhaustivo.");
   if(hits.length>=2&&new URLSearchParams(location.search).get("neural")==="1"&&q.value.trim()===term&&hits.slice(0,32).every(x=>String(x.excerpt||"").trim())){lastTerm=term;ai.hidden=false;aiHint.hidden=false;}
   if(!hits.length)results.append(node("li","Sin testimonios recuperados en este ámbito. No implica ausencia en otras ediciones."));
   render();
  }catch(error){if(my===token)setState("Falló la consulta de pasajes. No se puede afirmar que el término esté ausente.")}
  finally{if(my===token){searching=false;go.disabled=false}}
 }
 form.addEventListener("submit",search);
 for(const select of [works,lang])select.addEventListener("change",()=>{token++;resetRank();hits=[];results.replaceChildren();more.hidden=true;searching=false;go.disabled=false;if(!searching)setState("Filtros actualizados; ejecute una nueva consulta.")});
 Promise.resolve().then(()=>window.ClassicsCorpusSearch?.registry?.()).then(rows=>{
  if(!Array.isArray(rows))throw Error("Corpus registry missing");
  versions=rows.filter(x=>["la","grc"].includes(x.language)&&
   ["json-passages","structured-bilingual","html-text"].includes(x.format)&&
   typeof x.workId==="string"&&typeof x.path==="string");
  const names=new Map();
  for(const x of versions){if(!names.has(x.workId))names.set(x.workId,[x.author,x.title].filter(Boolean).join(" · "))}
  for(const [id,title] of [...names.entries()].sort((a,b)=>a[1].localeCompare(b[1],"es",{sensitivity:"base"})))works.append(new Option(title,id));
  setState("Listo: "+names.size+" obras y "+versions.length+" versiones originales registradas. Busque por palabra, frase, obra y lengua.");
  const params=new URLSearchParams(location.search);
  const initQ=params.get("concordance");
  if(initQ){q.value=initQ;if(["la","grc"].includes(params.get("c-lang")))lang.value=params.get("c-lang");if(names.has(params.get("c-work")))works.value=params.get("c-work");void search();if(location.hash==="#bibliotheca-concordance")requestAnimationFrame(()=>pane.scrollIntoView({block:"start"}))}
 }).catch(()=>setState("No se pudo comprobar el registro. No se presentan falsos resultados."));
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();