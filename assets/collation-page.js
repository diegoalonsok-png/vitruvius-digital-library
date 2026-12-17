/* Tabla de colación por locus: V514 frente a Rose (1899) y Krohn (1912), con lecturas divergentes,
   aparato crítico de las ediciones Kurilo y folio del Codex Harleianus. */
(()=>{
"use strict";
const $=s=>document.querySelector(s);
const R=["","I","II","III","IV","V","VI","VII","VIII","IX","X"];
const norm=w=>String(w||"").normalize("NFD").replace(/\p{M}/gu,"").toLowerCase().replace(/v/g,"u").replace(/j/g,"i");
const el=(t,c,txt)=>{const n=document.createElement(t);if(c)n.className=c;if(txt!=null)n.textContent=txt;return n};
const label=l=>{const [b,c,s]=String(l).split(".");return (R[+b]||b)+"."+c+"."+s};
function words(text){return [...String(text||"").matchAll(/[\p{L}\p{M}]+/gu)].filter(m=>/\p{L}/u.test(m[0])&&!/^\d+$/.test(m[0])&&m[0].length>1).map(m=>({w:m[0],n:norm(m[0]),i:m.index,j:m.index+m[0].length}))}
/* Alineación por LCS de palabras normalizadas: devuelve operaciones de diferencia. */
function diff(a,b){
 const n=a.length,m=b.length,dp=Array.from({length:n+1},()=>new Uint16Array(m+1));
 for(let i=n-1;i>=0;i--)for(let j=m-1;j>=0;j--)dp[i][j]=a[i].n===b[j].n?dp[i+1][j+1]+1:Math.max(dp[i+1][j],dp[i][j+1]);
 const ops=[];let i=0,j=0;
 while(i<n||j<m){
  if(i<n&&j<m&&a[i].n===b[j].n){ops.push({t:"=",a:i,b:j});i++;j++}
  else if(j<m&&(i===n||dp[i][j+1]>=dp[i+1][j])){ops.push({t:"+",b:j});j++}
  else{ops.push({t:"-",a:i});i++}
 }
 return ops;
}
/* Agrupa operaciones contiguas en lecturas: «base ] testigo». */
function readings(a,b,ops){
 const out=[];let cur=null;
 for(const o of ops){
  if(o.t==="="){if(cur){out.push(cur);cur=null}continue}
  cur=cur||{base:[],wit:[],at:o.a!=null?o.a:null};
  if(o.t==="-")cur.base.push(a[o.a].w);else cur.wit.push(b[o.b].w);
  if(cur.at==null&&o.a!=null)cur.at=o.a;
 }
 if(cur)out.push(cur);
 return out;
}
function marked(text,toks,flag){
 const p=el("p","coll-text");p.lang="la";let last=0;
 toks.forEach((t,k)=>{if(t.i>last)p.append(text.slice(last,t.i));if(flag.has(k)){p.append(el("mark",null,t.w))}else p.append(t.w);last=t.j});
 if(last<text.length)p.append(text.slice(last));return p;
}

/* Herramientas de lectura independientes: preferencias y anotaciones en el navegador. */
const COLORS={paper:"#19191b",ink:"#e7e7e5",underline:"#bf9a52"};
/* Colores por defecto según el tema del sitio; solo se guardan los que el lector elige. */
const THEME_COLORS={dark:{paper:"#19191b",ink:"#e7e7e5"},light:{paper:"#fffdf8",ink:"#1f1f22"}};
function themeColors(){return THEME_COLORS[document.documentElement.dataset.theme==="dark"?"dark":"light"]}
function storeGet(key,fallback){try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}}
function storePut(key,data){try{localStorage.setItem(key,JSON.stringify(data))}catch{}}
function annotationKey(locus,id){return "vitruvius:subrayados:v1:"+locus+":"+id}
function nodesIn(root){const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);const list=[];while(w.nextNode())list.push(w.currentNode);return list}
function offsetOf(root,node,offset){
 let total=0;
 for(const n of nodesIn(root)){
  if(n===node)return total+offset;
  if(n.parentNode?.contains(node)){
   const r=document.createRange();r.selectNodeContents(n.parentNode);r.setEnd(node,offset);
   return total+r.toString().length;
  }
  total+=n.textContent.length;
 }
 return null;
}
function applyUnderline(root,start,end){
 const text=root.textContent||"";
 if(start<0||end>text.length||end<=start)return false;
 let pos=0,first=null,last=null;
 for(const n of nodesIn(root)){
  const next=pos+n.textContent.length;
  if(!first&&start<next)first={node:n,at:start-pos};
  if(first&&end<=next){last={node:n,at:end-pos};break}
  pos=next;
 }
 if(!first||!last)return false;
 const range=document.createRange();range.setStart(first.node,first.at);range.setEnd(last.node,last.at);
 const span=el("span","coll-underline");
 try{span.append(range.extractContents());range.insertNode(span);return true}catch{return false}
}
function addReadTools(card,readable,locus,id){
 readable.classList.add("coll-readable");
 const key="vitruvius:card:v1:"+id;
 const pref=Object.assign({font:"Georgia,serif",size:17,paper:null,ink:null,lupa:false},storeGet(key,{}));
 /* Versiones anteriores guardaban siempre el fondo oscuro por defecto: se trata como «sin elegir». */
 if(pref.paper===COLORS.paper)pref.paper=null;if(pref.ink===COLORS.ink)pref.ink=null;
 const bar=el("div","coll-cardtools");bar.setAttribute("role","toolbar");bar.setAttribute("aria-label","Lectura independiente "+id);
 const persist=()=>storePut(key,pref);
 function apply(){card.style.setProperty("--card-font",pref.font);card.style.setProperty("--card-size",pref.size+"px");if(pref.paper)card.style.setProperty("--card-paper",pref.paper);else card.style.removeProperty("--card-paper");if(pref.ink)card.style.setProperty("--card-ink",pref.ink);else card.style.removeProperty("--card-ink");card.classList.toggle("coll-read-lupa",pref.lupa);persist()}
 const font=el("select");font.setAttribute("aria-label","Tipografía");
 for(const [name,value] of [["Serif","Georgia,serif"],["Clásica","Garamond,Georgia,serif"],["Sans","Arial,sans-serif"],["Monoespaciada","monospace"]]){const op=el("option",null,name);op.value=value;font.append(op)}
 font.value=pref.font;font.addEventListener("change",()=>{pref.font=font.value;apply()});
 const pick=(name,val,onChange)=>{const lbl=el("label",null,name);const input=document.createElement("input");input.type="color";input.value=val||themeColors()[name==="Fondo"?"paper":"ink"];input.dataset.role=name==="Fondo"?"paper":"ink";input.setAttribute("aria-label",name);input.addEventListener("input",()=>{onChange(input.value);apply()});lbl.append(input);return lbl};
 const smaller=el("button",null,"A−");smaller.type="button";smaller.title="Reducir letra";smaller.addEventListener("click",()=>{pref.size=Math.max(12,pref.size-1);apply()});
 const bigger=el("button",null,"A+");bigger.type="button";bigger.title="Agrandar letra";bigger.addEventListener("click",()=>{pref.size=Math.min(34,pref.size+1);apply()});
 const lupa=el("button",null,"🔍 Lupa");lupa.type="button";lupa.setAttribute("aria-pressed",String(pref.lupa));lupa.addEventListener("click",()=>{pref.lupa=!pref.lupa;lupa.setAttribute("aria-pressed",String(pref.lupa));apply()});
 const underline=el("button",null,"S̲ Subrayar");underline.type="button";underline.title="Selecciona texto del cuadro y pulsa Subrayar";
 underline.addEventListener("mousedown",ev=>ev.preventDefault());
 underline.addEventListener("click",()=>{
  const sel=window.getSelection();if(!sel||sel.isCollapsed||sel.rangeCount===0)return;
  const range=sel.getRangeAt(0);
  if(!readable.contains(range.startContainer)||!readable.contains(range.endContainer))return;
  const start=offsetOf(readable,range.startContainer,range.startOffset),end=offsetOf(readable,range.endContainer,range.endOffset);
  if(start===null||end===null||end<=start)return;
  const annotations=storeGet(annotationKey(locus,id),[]);
  if(annotations.some(a=>a[0]===start&&a[1]===end))return;
  if(applyUnderline(readable,start,end)){annotations.push([start,end]);storePut(annotationKey(locus,id),annotations);sel.removeAllRanges()}
 });
 const clear=el("button",null,"Borrar subrayados");clear.type="button";clear.addEventListener("click",()=>{
  localStorage.removeItem(annotationKey(locus,id));
  // Reconstruir el contenido de forma segura manteniendo los marcadores filológicos.
  const marks=[...readable.querySelectorAll(".coll-underline")];
  for(const mark of marks){mark.replaceWith(...mark.childNodes)}readable.normalize();
 });
 bar.append(font,smaller,bigger,lupa,pick("Fondo",pref.paper,v=>pref.paper=v),pick("Texto",pref.ink,v=>pref.ink=v),underline,clear);
 new MutationObserver(()=>{for(const input of bar.querySelectorAll("input[type=color][data-role]")){if(!pref[input.dataset.role])input.value=themeColors()[input.dataset.role]}}).observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]});
 const help=el("span","coll-help","Selecciona una frase y pulsa Subrayar");bar.append(help);
 const heading=card.querySelector("h3");if(heading)heading.after(bar);else card.prepend(bar);
 apply();
 const ranges=storeGet(annotationKey(locus,id),[]);
 for(const [start,end] of ranges.slice().sort((a,b)=>b[0]-a[0]))applyUnderline(readable,start,end);
}

let corpus=[],coll=null,idx=-1,translations=[];
const historicalLatin={"rose-1899":new Map(),"krohn-1912":new Map()};
async function show(locus){
 idx=corpus.findIndex(p=>p.locus===locus);if(idx<0)idx=0;const P=corpus[idx];locus=P.locus;
 const u=new URL(location.href);u.searchParams.set("locus",locus);history.replaceState(null,"",u);
 $("#coll-locus").value=label(locus);if($("#coll-all-loci"))$("#coll-all-loci").value=locus;if($("#coll-preface"))$("#coll-preface").value=locus.includes(".praef.")?locus:"";$("#coll-prev").disabled=idx===0;$("#coll-next").disabled=idx>=corpus.length-1;
 document.title="Colación · Vitr. "+label(locus)+" · Vitruvius Digital Library";
 const root=$("#coll-body");root.replaceChildren();
 const head=el("h2",null,"Vitr., De arch. "+label(locus));root.append(head);
 // Evidence links follow the same canonical locus without implying that
 // a manuscript observation exists (or is independently verified) for it.
 const evidenceNav=el("nav","coll-evidence-nav");
 evidenceNav.setAttribute("aria-label","Documentación crítica del locus");
 const registerLink=el("a",null,"Aparato editorial y glosas de este locus");
 registerLink.href="registro-ecdotico.html?q="+encodeURIComponent(locus);
 const hLink=el("a",null,"Buscar observaciones de H (si existen; pendientes de revisión)");
 hLink.href="registro-ecdotico.html?tipo=lectura-h&q="+encodeURIComponent(locus);
 const methodLink=el("a",null,"Alcance del cotejo");
 methodLink.href="guia-aparato-digital.html";
 for(const a of [registerLink,hLink,methodLink]){
  a.style.marginRight="16px";
  evidenceNav.append(a);
 }
 evidenceNav.style.cssText="display:flex;flex-wrap:wrap;gap:6px 4px;margin:7px 0 16px;font:13px/1.6 system-ui,sans-serif";
 root.append(evidenceNav);
 const base=words(P.latin);
 const baseBox=el("section","coll-row coll-base");baseBox.append(el("h3",null,"V514 · texto latino de la edición de Diego Kurilo (base)"));
 const baseFlags=new Set();const rows=[];
 for(const w of coll.witnesses){
  const rec=coll.loci[locus]?.[w.id];if(!rec)continue;
  const independent=historicalLatin[w.id]?.get(locus)||null;
  const wt=words(independent?.latin||rec.text),ops=independent?diff(base,wt):[];
  const flagW=new Set(ops.filter(o=>o.t==="+").map(o=>o.b));ops.filter(o=>o.t==="-").forEach(o=>baseFlags.add(o.a));
  rows.push({w,rec,wt,ops,flagW,independent});
 }
 const baseText=marked(P.latin,base,baseFlags);baseBox.append(baseText);addReadTools(baseBox,baseText,locus,"recensio-es-latin");
 const links=el("p","coll-links");
 const a1=el("a",null,"Leer en el lector bilingüe →");a1.href="lector-bilingue.html?edition=recensio-es&locus="+encodeURIComponent(locus);links.append(a1);
 baseBox.append(links);root.append(baseBox);
 // Cuadros de lectura sin nuevos visores: reutilizan los mismos JSON por locus.
 const grid=el("section","coll-translation-grid");grid.setAttribute("aria-label","Traducciones disponibles del pasaje");
 for(const spec of translations){
  const passage=spec.byLocus.get(locus);
  // V297 10.1.1 is indexed as an apparatus note, not a translated passage.
  // Do not present philological commentary as the English translation.
  const translation=String(passage?.translation||"").trim();
  const isApparatus=/^\s*(?:apparatus\s+criticus|critical\s+apparatus)\s*\(/i.test(translation);
  if(!translation||isApparatus){
   const card=el("article","coll-translation");
   card.lang=spec.lang;
   card.append(el("h3",null,spec.label));
   const warning=spec.id==="theory-en"
    ?"La edición V297 no tiene una traducción inglesa del pasaje identificada y alineada en este locus. El índice contiene una nota de aparato crítico, que no debe confundirse con una traducción. Puede consultarse el libro original para verificar si la traducción figura en otra sección."
    :"No consta una traducción alineada y verificable en el índice de esta edición para este locus.";
   card.append(el("p","coll-warning",warning));
   const a=el("a",null,"Consultar la edición en el lector →");
   a.href="lector-bilingue.html?edition="+encodeURIComponent(spec.id)+"&locus="+encodeURIComponent(locus);
   card.append(a);grid.append(card);continue;
  }
  const card=el("article","coll-translation");
  card.lang=spec.lang;
  const passageText=el("p",null,translation);card.append(el("h3",null,spec.label),passageText);addReadTools(card,passageText,locus,spec.id);
  const a=el("a",null,"Abrir en el lector existente →");
  a.href="lector-bilingue.html?edition="+encodeURIComponent(spec.id)+"&locus="+encodeURIComponent(locus);
  card.append(a);grid.append(card);
 }
 if(grid.childElementCount)root.append(grid);
 // Historical OCR has unverified Greek lettering, footnotes and pagination mixed
 // into the text. Preserve historical source access, but do not publish it as
 // diplomatic transcription or generate spurious LCS variant readings.
 const witnesses=el("section","coll-witnesses");
 witnesses.setAttribute("aria-label","Fuentes históricas en facsímil");
 const historicalSources={
  "rose-1899":"rose-1899.html",
  "krohn-1912":"krohn-1912.html"
 };
 for(const {w,rec,independent} of rows){
  const box=el("section","coll-row");
  box.append(el("h3",null,w.label+" · imagen digital "+rec.page+(rec.pageEnd?"–"+rec.pageEnd:"")+" · facsímil"));
  box.append(el("p","coll-cite",w.citation));
  // The opening of Book I is noticeably cleaner than Book X, but still
  // contains minor OCR mistakes. Show only this narrowly verified sample
  // as provisional reading; no automatic textual variants are asserted.
  const readablePreface=locus==="1.praef.1"&&Number(rec.score)>=0.9&&
   !/[|{}\\]/.test(rec.text)&&String(rec.text||"").length>200;
  if(independent?.latin){
   const verified=independent.status!=="alignment_needs_editorial_review";
   box.append(el("p","coll-warning",w.id==="rose-1899"?"Texto latino independiente: Project Gutenberg, edición Rose 1899. "+(verified?"Cotejo con imagen impresa aún pendiente.":"Alineación del locus pendiente de comprobación editorial."):"Texto latino TEI: Perseus, edición Krohn 1912. Cotejo con imagen impresa aún pendiente."));
   const passage=el("p","coll-text",independent.latin);passage.lang="la";box.append(passage);addReadTools(box,passage,locus,w.id+"-digital");
  }else if(readablePreface){
   box.append(el("p","coll-warning","Pasaje del prefacio I localizado en la edición histórica; la transcripción OCR es auxiliar y puede contener erratas. Para citar una lectura textual, contrástala con el facsímil."));
   const passage=el("p","coll-text",rec.text);passage.lang="la";box.append(passage);
   addReadTools(box,passage,locus,w.id);
  }else{
   box.append(el("p","coll-warning","Edición crítica histórica identificada. La transcripción OCR empleada para localizar este pasaje puede incluir erratas o notas editoriales; consulta el facsímil para comprobar la lectura antes de citar una variante."));
  }
  const a=el("a",null,"Consultar la edición original (facsímil) ↗");
  a.href=historicalSources[w.id]?historicalSources[w.id]+"?image="+rec.page+"&locus="+encodeURIComponent(locus):"bibliotheca-graeca-latina.html";
  a.target="_blank";a.rel="noopener";
  box.append(a);witnesses.append(box);
 }
 // Codex Harleianus
 const hBox=el("section","coll-row");hBox.append(el("h3",null,"Codex Harleianus (H) · British Library, Harley MS 2767"));
 try{const c=await window.CodexHConcordance?.locate(locus);
  if(c){const ex=c.exact?.[0];const f=ex?ex.folio:c.estimate?.folio;
   const p=el("p",null,ex?("Folio "+ex.folio+" · "+(window.CodexHConcordance.label?.(ex.status)||ex.status||"verificado")):(c.estimate?("Folio estimado "+c.estimate.folio+" (entre "+c.estimate.from+" y "+c.estimate.to+"; estimación proporcional dentro del libro)"):"Sin folio asignado."));hBox.append(p);
   if(f){const a=el("a",null,(ex?"Examinar folio "+f+" en alta definición →":"Examinar folio aproximado "+f+" en alta definición →"));a.href="codex-h-folios-local.html?folio="+encodeURIComponent(f)+"&locus="+encodeURIComponent(locus);hBox.append(a);
   const src=el("a",null,"Catálogo y manifest IIIF · British Library →");src.href="https://searcharchives.bl.uk/catalog/040-002048598";src.target="_blank";src.rel="noopener noreferrer";src.style.display="block";src.style.marginTop="8px";hBox.append(src);
   const desc=el("p","coll-meta",ex?"Correspondencia material registrada: "+(ex.note||"el locus se vincula con este folio; comprobar lectura letra a letra."):"Ubicación orientativa por interpolación: no afirmar el folio como comprobado.");hBox.append(desc)}}
 }catch{hBox.append(el("p","coll-meta","Concordancia de folios no disponible."))}
 hBox.append(el("p","coll-warning","H es un testimonio manuscrito, no una edición impresa. La identificación de un folio, incluso materialmente comprobada, no certifica la lectura de cada palabra. No se generan variantes automáticas a partir de una localización estimada."));
 const hEvidence=el("a",null,"Lecturas de H documentadas para este locus · grado de verificación →");
 hEvidence.href="registro-ecdotico.html?tipo=lectura-h&q="+encodeURIComponent(locus);
 hEvidence.style.display="block";hEvidence.style.marginTop="10px";hBox.append(hEvidence);
 witnesses.append(hBox);
 witnesses.setAttribute("aria-label","Colación comparativa: Rose, Krohn y Codex Harleianus H");
 if(witnesses.childElementCount)root.append(witnesses);
 // Aparato crítico de las ediciones Kurilo
 const apBox=el("section","coll-row");apBox.append(el("h3",null,"Aparato crítico · ediciones de Diego Kurilo (V514 · V554 · V297)"));
 try{const hits=await window.KuriloApparatus.forLocus(locus,{lang:"es",limit:10});
  if(!hits.length)apBox.append(el("p","coll-meta","No hay notas del aparato vinculadas a este locus."));
  for(const e of hits){const d=el("div","coll-note");d.append(el("p","coll-meta",[e.version,e.label||window.KuriloApparatus.kindLabel(e.kind,"es"),"p. "+e.page,window.KuriloApparatus.relationLabel?.(e.relation,"es")||e.relation].filter(Boolean).join(" · ")));
   d.append(el("p",null,window.KuriloApparatus.excerpt?window.KuriloApparatus.excerpt(e.text,locus):String(e.text).slice(0,600)));
   if(e.pdf){const a=el("a",null,"Abrir la página de la edición ↗");a.href=e.pdf;a.target="_blank";a.rel="noopener";d.append(a)}apBox.append(d)}
 }catch{apBox.append(el("p","coll-meta","Aparato no disponible."))}
 root.append(apBox);
 root.append(el("p","coll-method","Criterio editorial: las ediciones críticas históricas de Rose y Krohn están identificadas y disponibles en facsímil. Sus correspondencias digitales por locus sirven para navegar; las lecturas OCR no equivalen por sí mismas a variantes filológicas verificadas."));
 window.dispatchEvent(new CustomEvent("vitruvius:collation-locus",{detail:{locus}}));
}
function parse(v){
 const q=String(v||"").trim();if(!q)return null;
 const L=window.CodexQuery?.locus?.(q);if(L&&corpus.some(p=>p.locus===L))return L;
 const m=q.replace(/^vitr\.?\s*/i,"").match(/^([ivxlc]+|\d+)[.\s,]+(\w+)[.\s,]+(\d+)$/i);
 if(m){const b=/^\d+$/.test(m[1])?+m[1]:R.indexOf(m[1].toUpperCase());const l=b+"."+m[2].toLowerCase()+"."+m[3];if(corpus.some(p=>p.locus===l))return l}
 return corpus.find(p=>p.locus===q)?.locus||null;
}
async function boot(){
 const [c,d]=await Promise.all([fetch("data/structured/recensio-es.json").then(r=>r.json()),fetch("data/collation-loci.json").then(r=>r.json())]);
 corpus=c.passages;coll=d;
  await Promise.all([["rose-1899","data/critical-editions/rose-1899-transcribed-loci.json"],["krohn-1912","data/critical-editions/krohn-1912-tei-loci.json"]].map(async ([id,url])=>{try{const r=await fetch(url);if(!r.ok)throw Error("HTTP "+r.status);const data=await r.json();if(!Array.isArray(data.passages)||data.passages.length!==731)throw Error("Índice incompleto");historicalLatin[id]=new Map(data.passages.map(p=>[p.locus,p]));}catch(error){console.warn("Texto digital "+id+" no disponible:",error);}}));
 const editions=[
  {id:"recensio-es",lang:"es",label:"Castellano · V514",data:c},
  {id:"recensio-fr",lang:"fr",label:"Français · V554"},
  {id:"theory-en",lang:"en",label:"English · V297"}
 ];
 translations=(await Promise.all(editions.map(async spec=>{
  try{
   const data=spec.data||await fetch("data/structured/"+spec.id+".json").then(r=>{if(!r.ok)throw Error("HTTP "+r.status);return r.json()});
   return {...spec,byLocus:new Map((data.passages||[]).map(p=>[p.locus,p]))};
  }catch{return {...spec,byLocus:new Map()}}
 })));
 
 const list=$("#coll-list"),all=$("#coll-all-loci");let currentGroup=null,lastBook="";
 for(const p of corpus){
  const o=el("option");o.value=label(p.locus);list.append(o);
  if(all){const book=p.locus.split(".")[0];if(book!==lastBook){currentGroup=el("optgroup");currentGroup.label="Libro "+(R[Number(book)]||book)+" · "+book;all.append(currentGroup);lastBook=book}
   const opt=el("option",null,p.locus.includes(".praef.")?"Prefacio · § "+p.locus.split(".")[2]+" · "+label(p.locus):"Capítulo "+p.locus.split(".")[1]+" · § "+p.locus.split(".")[2]+" · "+label(p.locus));
   opt.value=p.locus;currentGroup.append(opt);
  }
 }
 if(all)all.addEventListener("change",()=>{if(all.value)show(all.value)});
 // The canonical corpus includes prefatory passages for every one of the ten books.
 const preface=$("#coll-preface");
 if(preface){
  for(let book=1;book<=10;book++){
   const passages=corpus.filter(p=>p.locus.startsWith(book+".praef."));
   if(!passages.length)continue;
   const group=document.createElement("optgroup");
   group.label="Libro "+R[book]+" · Prefacio";
   for(const passage of passages){
    const option=el("option",null,"Libro "+R[book]+" · Prefacio § "+passage.locus.split(".").at(-1));
    option.value=passage.locus;group.append(option);
   }
   preface.append(group);
  }
  preface.addEventListener("change",()=>{if(preface.value)show(preface.value)});
 }
 $("#coll-form").addEventListener("submit",e=>{e.preventDefault();const l=parse($("#coll-locus").value);if(l)show(l);else $("#coll-status").textContent="Locus no reconocido. Ejemplos: I.2.4 · 3.1.1 · 5.praef.1"});
 $("#coll-prev").addEventListener("click",()=>show(corpus[idx-1].locus));$("#coll-next").addEventListener("click",()=>show(corpus[idx+1].locus));
 $("#coll-status").textContent=Object.entries(coll.counts).map(([k,v])=>coll.witnesses.find(w=>w.id===k).label+": "+v+" loci alineados").join(" · ");
 show(parse(new URLSearchParams(location.search).get("locus"))||"1.1.1");
}
boot().catch(e=>{$("#coll-status").textContent="No se pudo cargar la colación: "+e.message});
})();
