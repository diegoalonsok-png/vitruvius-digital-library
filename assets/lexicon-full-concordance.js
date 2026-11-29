/* Full corpus report: explicitly started, cancellable, partial exports allowed. */
(()=>{
"use strict";
const bridge=document.getElementById("lx-classics-bridge"),q=document.getElementById("lx-q"),api=window.ClassicsCorpusSearch;
if(!bridge||!q||!api?.auditConcordance)return;
const el=(tag,txt)=>{const n=document.createElement(tag);if(txt!=null)n.textContent=txt;return n};
const makeButton=(txt,fn)=>{const b=el("button",txt);b.type="button";b.className="lx-library-button";b.addEventListener("click",fn);return b};
const panel=el("details");panel.id="lx-full-concordance";panel.hidden=true;panel.append(el("summary","Concordancia completa · todas las obras y exportación"));
const help=el("p","Búsqueda exacta de las grafías indicadas, sin límite de pasajes. El índice rápido no equivale a un recuento literal. Las obras sin texto o con errores no se consideran cero. Las traducciones disponibles se vinculan por locus editorial único, no por alineación crítica.");
panel.append(help);
const fields=el("div");fields.className="lx-full-actions";
function field(label){const l=el("label",label+" ");const i=el("input");i.type="text";i.maxLength=100;l.append(i);fields.append(l);return i}
const latin=field("Forma latina"),greek=field("Forma griega");
const translationNames={en:"Inglés",es:"Castellano",fr:"Francés",de:"Alemán",it:"Italiano",pt:"Portugués","":"Sin traducción"};const translationLabel=el("label","Traducción documentada ");const language=el("select");language.setAttribute("data-content-language","");for(const [v,t] of Object.entries(translationNames)){const o=el("option",t);o.value=v;language.append(o)}language.value="en";translationLabel.append(language);fields.append(translationLabel);
panel.append(fields);
const actions=el("div");actions.className="lx-full-actions";
const status=el("p","Abrí el desplegable y pulsá Iniciar. No se descarga todo el corpus durante la búsqueda rápida.");status.setAttribute("role","status");
const progress=el("progress");progress.max=1;progress.value=0;
let run=null,records=[],catalogue=[],report=null,page=0,selected="",registrySource="",lastPaint=0;
const start=makeButton("Iniciar búsqueda completa",()=>void launch());
const stop=makeButton("Detener",()=>{run?.abort();status.textContent="Deteniendo la búsqueda…"});stop.disabled=true;
const exportSummary=makeButton("Excel · obras (XLSX)",()=>downloadCsv(false,true));
const exportPassages=makeButton("Excel · pasajes (XLSX)",()=>downloadCsv(true,true));
const exportHtml=makeButton("Word · informe HTML",()=>downloadReport());
const printReport=makeButton("Imprimir / guardar PDF",()=>downloadReport(true));
const mail=makeButton("Compartir resumen por correo",()=>sendSummary());
for(const b of [exportSummary,exportPassages,exportHtml,printReport,mail])b.disabled=true;
actions.append(start,stop,exportSummary,exportPassages,exportHtml,printReport,mail);panel.append(actions,status,progress);
const filter=el("select");for(const [v,t] of [["hits","Obras con coincidencias"],["all","Todas las obras"],["pending","Pendientes o sin texto"],["zero","Verificadas sin coincidencias"]]){const o=el("option",t);o.value=v;filter.append(o)}
filter.setAttribute("aria-label","Filtrar obras");
const nav=el("div");nav.className="lx-full-actions";const prev=makeButton("Anterior",()=>{page=Math.max(0,page-1);paint()}),next=makeButton("Siguiente",()=>{page++;paint()}),pageNote=el("span");const search=el("input");search.type="text";search.placeholder="Buscar por autor u obra…";search.setAttribute("aria-label","Buscar por autor u obra");nav.append(search,filter,prev,pageNote,next);const catalogueDetails=el("details");catalogueDetails.open=true;const catalogueTitle=el("summary","Listado de obras");catalogueDetails.append(catalogueTitle,nav);panel.append(catalogueDetails);
const table=el("div"),detail=el("div");table.className="lx-full-table";catalogueDetails.append(table);panel.append(detail);
for(const node of [filter])node.addEventListener("change",()=>{page=0;paint()});search.addEventListener("input",()=>{page=0;paint()});
const css=el("style");css.textContent="#lx-full-concordance{margin:18px 0;padding:14px;border:1px solid #7777;border-radius:8px}#lx-full-concordance>summary{cursor:pointer;font:600 16px/1.5 system-ui}#lx-full-concordance p{line-height:1.6}#lx-full-concordance .lx-full-actions{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin:10px 0}#lx-full-concordance input[type=text],#lx-full-concordance select{background:transparent;color:inherit;border:1px solid #888;border-radius:5px;padding:7px;max-width:100%}#lx-full-concordance progress{width:100%}#lx-full-concordance .lx-full-table{overflow:auto}#lx-full-concordance table{width:100%;border-collapse:collapse;font:14px/1.5 system-ui}#lx-full-concordance th,#lx-full-concordance td{padding:8px;border-bottom:1px solid #7775;text-align:start;vertical-align:top}#lx-full-concordance button:disabled{opacity:.5;cursor:default}#lx-full-concordance .lx-full-passage{padding:12px 0;border-bottom:1px solid #7775}";css.textContent+="#lx-full-concordance[hidden]{display:none!important} #lx-full-concordance table{font-size:16px}#lx-full-concordance .lx-full-actions input[placeholder]{flex:1;min-width:180px}";panel.append(css);bridge.querySelector(".lx-library-work-overview")?.before(panel);
function concordanceForms(value){
 const v=String(value||"").trim(),key=v.normalize("NFD").replace(/\p{M}/gu,"").toLowerCase().replace(/ς/g,"σ");
 const pairs={logos:"λόγος",symmetria:"συμμετρία",techne:"τέχνη",physis:"φύσις",kosmos:"κόσμος"};
 for(const [la,grc] of Object.entries(pairs))if(key===la||key===grc.normalize("NFD").replace(/\p{M}/gu,"").replace(/ς/g,"σ"))return {la,grc};
 return /[\u0370-\u03ff\u1f00-\u1fff]/u.test(v)?{la:"",grc:v}:{la:v,grc:""};
}
function syncQuery(){const v=q.value.trim();if(!v)return;const forms=concordanceForms(v);latin.value=forms.la;greek.value=forms.grc}
panel.addEventListener("toggle",()=>{if(!panel.open){panel.hidden=true;return}if(!run&&!report)syncQuery()});
q.addEventListener("input",()=>{if(!run)syncQuery()});
window.addEventListener("vitruvia:lexicon-search",()=>{if(!run)syncQuery()});
syncQuery();
const editionKey=e=>[e.workId,e.language,e.path].join("|");
function allWorks(){
 const map=new Map(catalogue.map(w=>[w.id,{id:w.id,author:w.author,title:w.title,editions:[]}]));
 for(const r of records){const e=r.edition;if(!map.has(e.workId))map.set(e.workId,{id:e.workId,author:e.author,title:e.title,editions:[]});map.get(e.workId).editions.push(r)}
 return [...map.values()].sort((a,b)=>String(a.author||"").localeCompare(String(b.author||""),"es")||String(a.title||"").localeCompare(String(b.title||""),"es"));
}
function stateOf(w){if(!w.editions.length)return "sin edición examinada en las lenguas seleccionadas";if(w.editions.some(e=>e.count>0))return "coincidencias";if(w.editions.some(e=>e.status!=="verificada"))return "pendiente o no disponible";return "sin coincidencias verificadas"}
function paint(){
 const norm=x=>String(x||"").normalize("NFD").replace(/\p{M}/gu,"").toLowerCase().replace(/ς/g,"σ");const works=allWorks();catalogueTitle.textContent="Listado de obras · "+works.length+" registradas";
 const query=norm(search.value).trim(),tokens=query.split(/\s+/).filter(Boolean);
 const rank=w=>{const fields=[norm(w.author),norm(w.title),norm(w.id),/vitruv|krohn-1912|rose-1899/i.test([w.id,w.author,w.title].join(" "))?"vitruvio vitruvius vitruve marcus vitruvius pollio marco vitruvio polion de architectura":""];if(!tokens.every(t=>fields.some(f=>f.includes(t))))return -1;if(!query)return 1;if(fields.some(f=>f===query))return 5;if(fields.some(f=>f.startsWith(query)))return 4;if(fields.some(f=>f.includes(query)))return 3;return fields.some(f=>tokens.every(t=>f.includes(t)))?2:1};
 const list=works.filter(w=>rank(w)>=0).sort((a,b)=>rank(b)-rank(a)||String(a.author||a.title||"").localeCompare(String(b.author||b.title||""),"es",{sensitivity:"base"})||String(a.title||"").localeCompare(String(b.title||""),"es")).filter(w=>filter.value==="all"||filter.value==="hits"&&w.editions.some(e=>e.count>0)||filter.value==="pending"&&stateOf(w)!=="coincidencias"&&stateOf(w)!=="sin coincidencias verificadas"||filter.value==="zero"&&stateOf(w)==="sin coincidencias verificadas");
 const max=Math.max(0,Math.ceil(list.length/10)-1);page=Math.min(max,page);prev.disabled=page===0;next.disabled=page>=max;pageNote.textContent=(page+1)+" / "+(max+1)+" · "+list.length+" obras";
 const t=el("table"),head=el("thead"),h=el("tr");for(const title of ["Autor / obra","Recuento por edición original","Estado"])h.append(el("th",title));head.append(h);t.append(head);
 const body=el("tbody");for(const w of list.slice(page*10,page*10+10)){const tr=el("tr"),name=el("td"),counts=el("td");name.append(el("strong",w.author||"—"),el("div",w.title||w.id));for(const r of w.editions){const line=el("div");line.append(document.createTextNode(r.edition.language.toUpperCase()+" · "+(r.edition.edition||r.edition.path.split("/").pop())+" · "+(r.count==null?r.status:r.count+" apariciones")));if(r.count>0)line.append(document.createTextNode(" "),makeButton("Pasajes ("+r.rows.length+")",()=>showDetail(r)));counts.append(line)}tr.append(name,counts,el("td",stateOf(w)));body.append(tr)}t.append(body);table.replaceChildren(t);
}
function showDetail(record,offset=0){
 selected=editionKey(record.edition);detail.replaceChildren(el("h4",record.edition.title+" · "+record.edition.language+" · "+record.count+" apariciones"));
 const n=record.rows.length,nav=el("div");nav.className="lx-full-actions";
 if(offset>0)nav.append(makeButton("Pasajes anteriores",()=>showDetail(record,Math.max(0,offset-20))));
 nav.append(el("span",(offset+1)+"–"+Math.min(offset+20,n)+" de "+n));if(offset+20<n)nav.append(makeButton("Más pasajes",()=>showDetail(record,offset+20)));detail.append(nav);
 for(const row of record.rows.slice(offset,offset+20)){
  const a=el("article");a.className="lx-full-passage";a.dataset.work=record.edition.workId;a.dataset.locus=row.locus;
  a.append(el("h5",row.locus+" · "+row.count+" apariciones"));
  const p=el("p");p.className="lx-library-excerpt";p.lang=record.edition.language;
  const hits=window.ClassicalLexicon?.find(row.text,report.forms[record.edition.language],{prefix:false})||[];
  const preview=window.LexiconAutoPassageTranslation?.compact?.(row.text,hits[0]?.[0],hits[0]?.[1])||{text:row.text,start:0,end:row.text.length};
  function renderOriginal(node,start,end){
   let at=start;
   for(const [x,y] of hits){if(x<start||y>end||x<at)continue;node.append(document.createTextNode(row.text.slice(at,x)));const mark=el("mark"),b=el("button",row.text.slice(x,y));b.type="button";b.className="lx-library-word";b.lang=p.lang;mark.className="lx-library-highlight";mark.append(b);node.append(mark);at=y}
   node.append(document.createTextNode(row.text.slice(at,end)));
  }
  if(preview.before)p.append(document.createTextNode("… "));
  renderOriginal(p,preview.start,preview.end);
  if(preview.after)p.append(document.createTextNode(" …"));
  a.append(p);
  window.LexiconAutoPassageTranslation?.mount(a,{text:preview.text,source:record.edition.language,term:hits.length?hits.slice(0,4).map(([x,y])=>row.text.slice(x,y)):report.forms[record.edition.language],work:record.edition.workId});
  if(preview.before||preview.after){const full=el("details"),original=el("p");original.className="lx-library-excerpt";original.lang=p.lang;full.append(el("summary","Read full original passage"),original);full.addEventListener("toggle",()=>{if(full.open&&!original.hasChildNodes())renderOriginal(original,0,row.text.length)});a.append(full)}
  const editorial=el("details");editorial.append(el("summary","Editorial translation and academic sources"));
  const translation=el("p",row.translation||"Sin traducción documentada para este locus.");translation.className=row.translation?"lx-library-translation-text":"lx-library-translation-note";translation.lang=row.translationLanguage||report.translationLanguage||"en";if(row.translation)void window.LexiconAutoPassageTranslation?.improveHighlight?.(translation,row.translation,hits.length?hits.slice(0,4).map(([x,y])=>row.text.slice(x,y)):report.forms[record.edition.language],record.edition.language,translation.lang,record.edition.workId);editorial.append(translation,el("small",row.translationSource||row.source));a.append(editorial);detail.append(a);
 }
}
async function launch(){
 const forms={la:latin.value.trim(),grc:greek.value.trim()};if(!Object.values(forms).some(v=>v.length>=2)){status.textContent="Indicá al menos una forma de dos letras.";return}
 if(run)return;
 run=new AbortController();const signal=run.signal;records=[];catalogue=[];report={forms,translationLanguage:language.value,done:false,checked:0,total:0,failed:0};registrySource="";page=0;detail.replaceChildren();start.disabled=true;stop.disabled=false;status.textContent="Cargando registro de obras…";progress.value=0;filter.value="hits";for(const b of [exportSummary,exportPassages,exportHtml,printReport,mail])b.disabled=true;paint();
 try{
  const c=await fetch("data/classics-corpus/coverage-audit.json",{cache:"no-cache"}).then(r=>r.ok?r.json():null).catch(()=>null);catalogue=Array.isArray(c?.works)?c.works:[];
  const result=await api.auditConcordance(forms,{translationLanguage:report.translationLanguage,signal,onStart(info){
   registrySource=info.registrySource;report.total=info.editions.length;progress.max=Math.max(1,report.total);records=info.editions.map(edition=>({edition,status:"pendiente",count:null,rows:[]}));const positions=new Map(records.map((r,i)=>[editionKey(r.edition),i]));report.positions=positions;
   // Include registry-only titles even when their original language is not requested.
   const known=new Set(catalogue.map(w=>w.id));for(const e of info.allEditions)if(!known.has(e.workId)){known.add(e.workId);catalogue.push({id:e.workId,author:e.author,title:e.title})}
   for(const b of [exportSummary,exportPassages,exportHtml,printReport,mail])b.disabled=false;status.textContent="0/"+report.total+" ediciones · "+allWorks().length+" obras registradas. Comenzando la verificación textual…";paint();
  },onEdition(info){
   records[report.positions.get(editionKey(info.edition))]=info;report.checked=info.checked;report.failed=info.failed;progress.value=info.checked;
   status.textContent=info.checked+"/"+info.total+" ediciones examinadas · "+new Set(records.filter(r=>r.count>0).map(r=>r.edition.workId)).size+" obras con coincidencias verificadas · "+info.failed+" no disponibles. Se puede exportar un informe parcial.";
   if(Date.now()-lastPaint>650){lastPaint=Date.now();paint()}
  }});
  report.done=!result.cancelled&&result.checked===result.total;status.textContent=(result.cancelled?"Búsqueda detenida; informe parcial.":"Recorrido terminado.")+" "+result.checked+"/"+result.total+" ediciones examinadas; "+new Set(records.filter(r=>r.count>0).map(r=>r.edition.workId)).size+" obras con coincidencias verificadas; "+result.failed+" no disponibles."+(registrySource==="fallback"?" Registro de respaldo: cobertura incompleta.":"");
 }catch(e){status.textContent="No se pudo completar el recorrido: "+e.message}
 finally{run=null;start.disabled=false;stop.disabled=true;paint()}
}
function reportLabel(){return "Vitruvia Lexicon · Concordancia "+(report?.done?"recorrido terminado":"parcial")+" · "+Object.values(report?.forms||{}).filter(Boolean).join(" / ")+" · "+(report?.checked||0)+"/"+(report?.total||0)+" ediciones · "+(report?.failed||0)+" no disponibles · registro "+registrySource}
const safeCell=x=>{let s=String(x??"");if(/^[=+\-@\t\r]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'};
function save(parts,type,name){const blob=new Blob(parts,{type});const url=URL.createObjectURL(blob),a=el("a");a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000)}
function downloadCsv(passages,xlsx=false){
 if(!report)return;
 const lines=[["Informe",reportLabel()],["Método","Forma literal normalizada; recuentos por edición, sin sumarlos; traducción por locus único, sin cotejo crítico."]];
 if(passages){lines.push(["Autor","Obra","ID","Lengua","Edición","Locus","Apariciones","Original","Traducción ("+(translationNames[report.translationLanguage]||"—")+")","Fuente original","Fuente traducción"]);for(const r of records)for(const p of r.rows)lines.push([r.edition.author,r.edition.title,r.edition.workId,r.edition.language,r.edition.path,p.locus,p.count,p.text,p.translation,p.source,p.translationSource])}
 else{lines.push(["Autor","Obra","ID","Lengua","Edición","Apariciones","Pasajes","Estado"]);for(const w of allWorks()){if(!w.editions.length)lines.push([w.author,w.title,w.id,"","","","",stateOf(w)]);for(const r of w.editions)lines.push([w.author,w.title,w.id,r.edition.language,r.edition.path,r.count,r.rows.length,r.status])}}
 if(xlsx){try{window.VitruviaXlsx.download(lines,"vitruvia-"+(passages?"pasajes":"obras")+".xlsx");return}catch(e){status.textContent="XLSX no disponible: "+e.message+". Se descarga CSV."}}
 save(["\uFEFF",...lines.map(row=>row.map(safeCell).join(";")+"\r\n")],"text/csv;charset=utf-8","vitruvia-"+(passages?"pasajes":"obras")+".csv");
}
const esc=x=>String(x??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function downloadReport(print=false){
 if(!report)return;
 const parts=['<!doctype html><html lang="es"><meta charset="utf-8"><title>Concordancia Vitruvia</title><style>body{font:16px/1.65 Georgia,serif;margin:2cm}table{border-collapse:collapse;width:100%;font:12px Arial}td,th{border:1px solid #bbb;padding:6px;text-align:left}article{break-inside:avoid}small{font:11px Arial}</style><h1>'+esc(reportLabel())+'</h1><p>Recuentos por edición original, sin sumar variantes ni traducciones. Correspondencia de traducción por locus único: requiere cotejo. Los campos vacíos no significan cero.</p><table><tr><th>Autor y obra</th><th>Edición</th><th>Coincidencias</th><th>Estado</th></tr>'];
 for(const w of allWorks()){if(!w.editions.length)parts.push("<tr><td>"+esc(w.author+" · "+w.title)+"</td><td>—</td><td>—</td><td>"+esc(stateOf(w))+"</td></tr>");for(const r of w.editions)parts.push("<tr><td>"+esc(w.author+" · "+w.title)+"</td><td>"+esc(r.edition.language+" · "+r.edition.path)+"</td><td>"+esc(r.count??"—")+"</td><td>"+esc(r.status)+"</td></tr>")}parts.push("</table><h2>Pasajes documentados</h2>");
 for(const r of records.filter(r=>r.rows.length)){parts.push("<h3>"+esc(r.edition.author+" · "+r.edition.title+" · "+r.edition.path)+"</h3>");for(const p of r.rows)parts.push("<article><h4>"+esc(p.locus)+" · "+p.count+"</h4><p>"+esc(p.text)+"</p><p>"+esc(p.translation||"Sin traducción documentada")+"</p><small>"+esc(p.source+" · "+p.translationSource)+"</small></article>")}
 parts.push("</html>");if(print){const blob=new Blob(parts,{type:"text/html;charset=utf-8"});const url=URL.createObjectURL(blob);const a=el("a");a.href=url;a.target="_blank";a.rel="noopener";document.body.append(a);a.click();a.remove();status.textContent="Informe abierto en otra pestaña: usá Ctrl+P o Cmd+P → Guardar como PDF.";}else save(parts,"text/html;charset=utf-8","vitruvia-concordancia.html");
}
window.VitruviaFullConcordance=Object.freeze({startFromSearch(){panel.hidden=false;panel.open=true;panel.scrollIntoView({block:"start",behavior:"auto"});if(run)return;syncQuery();void launch()}});
function sendSummary(){if(!report)return;location.href="mailto:?subject="+encodeURIComponent("Concordancia Vitruvia Lexicon")+"&body="+encodeURIComponent(reportLabel()+"\nAdjuntar manualmente los archivos CSV o HTML descargados desde Lexicon.")}
})();
