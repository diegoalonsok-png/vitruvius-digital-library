/* Catalogus federatus CTS y lector federado de Vitruvius Digital Library.
   Las fichas (data/catalogus-federatus/*.json) salen de los inventarios __cts__.xml de cinco repositorios
   abiertos, leídos en un commit fijo (scripts/build-catalogus-federatus.py). El texto no se copia: el lector
   descarga el TEI del mismo commit en el momento de la consulta, de modo que la cita es reproducible.
   Una misma página puede ser el catálogo (#fc-catalogo) o el lector (#fc-lector). */
(()=>{
"use strict";
const $=id=>document.getElementById(id);
const esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;"}[c]));
const fold=s=>String(s||"").normalize("NFD").replace(/\p{M}/gu,"").toLowerCase().replace(/v/g,"u").replace(/j/g,"i").replace(/ς/g,"σ");
const DATA="data/catalogus-federatus/";
const VERSION="20261220-v1";
const KIND={e:"edición",t:"traducción",c:"comentario"};
const LANG={grc:"griego",lat:"latín",la:"latín",eng:"inglés",en:"inglés",fre:"francés",fra:"francés",fr:"francés",ger:"alemán",deu:"alemán",ita:"italiano",spa:"castellano",heb:"hebreo",ara:"árabe",cop:"copto",syc:"siríaco"};
const langName=l=>LANG[l]||l||"sin declarar";
const FIAB={A:"A · edición de referencia revisada",B:"B · digitalización codificada, corrección variable",C:"C · OCR corregido por máquina"};
const json=u=>fetch(u).then(r=>{if(!r.ok)throw Error("HTTP "+r.status+" en "+u);return r.json()});
let manifest=null;const shards={};
async function loadManifest(){if(!manifest)manifest=await json(DATA+"manifest.json?v="+VERSION);return manifest}
async function loadShard(key){if(!shards[key])shards[key]=json(DATA+key+".json?v="+VERSION);return shards[key]}
const corpusInfo=key=>manifest.corpora.find(c=>c.corpus===key);
function filePath(workUrn,ver){
 const id=workUrn.split(":")[3]||"",[tg,wk]=id.split(".");
 return `data/${tg}/${wk}/${tg}.${wk}.${ver}.xml`;
}
const versionCorpus=(v,shardKey)=>v[4]||shardKey;

/* ======================= Catálogo ======================= */
async function catalogPage(){
 const m=await loadManifest();
 const t=m.total;
 $("fc-cifras").innerHTML=`<div class="scroll"><table><thead><tr><th>Corpus</th><th>Obras</th><th>Versiones</th><th>Traducciones</th><th>Ya en el Lector clásico</th><th>Fiabilidad</th><th>Licencia</th><th>Commit</th></tr></thead><tbody>${
  m.corpora.map(c=>`<tr><td>${esc(c.nombre)}</td><td>${c.obras.toLocaleString("es")}</td><td>${c.versiones.toLocaleString("es")}</td><td>${c.traducciones.toLocaleString("es")}</td><td>${c.obras_ya_en_lector_clasico.toLocaleString("es")}</td><td>${esc(c.fiabilidad)}</td><td>${esc(c.licencia)}</td><td><a href="https://github.com/${esc(c.repositorio)}/tree/${esc(c.commit)}"><code>${esc(c.commit.slice(0,10))}</code></a></td></tr>`).join("")
 }<tr><th>Total</th><th>${t.obras.toLocaleString("es")}</th><th>${t.versiones.toLocaleString("es")}</th><th>${t.traducciones.toLocaleString("es")}</th><th>${t.obras_ya_en_lector_clasico.toLocaleString("es")}</th><th colspan="3">${m.obras_nuevas_para_la_bibliotheca.toLocaleString("es")} obras nuevas para la Bibliotheca · instantánea del ${esc(m.instantanea)}</th></tr></tbody></table></div>`;
 const sel=$("fc-corpus");for(const c of m.corpora)sel.append(new Option(c.nombre,c.corpus));
 $("fc-estado").textContent="Cargando las fichas de los cinco corpus…";
 const all=[];
 for(const c of m.corpora){const s=await loadShard(c.corpus);for(const w of s.works)all.push({...w,c:c.corpus,f:c.fiabilidad,k:fold(w.a+" "+w.t+" "+w.u)})}
 let shown=0,hits=[];
 const params=new URLSearchParams(location.search);
 if(params.get("q"))$("fc-q").value=params.get("q").slice(0,120);
 if(params.get("corpus"))sel.value=params.get("corpus");
 const lang=w=>{const e=w.v.find(x=>x[0]==="e");return e?e[2]:w.l};
 function apply(){
  const q=fold($("fc-q").value).trim().split(/\s+/).filter(Boolean),c=sel.value,l=$("fc-lengua").value,tr=$("fc-trad").checked,nu=$("fc-nuevas").checked;
  hits=all.filter(w=>(!c||w.c===c)&&(!l||(l==="lat"?/^(lat|la)$/.test(lang(w)):l==="grc"?lang(w)==="grc":!/^(lat|la|grc)$/.test(lang(w))))&&(!tr||w.v.some(x=>x[0]==="t"))&&(!nu||!w.b)&&q.every(x=>w.k.includes(x)));
  shown=0;$("fc-lista").replaceChildren();more();
  const u=new URL(location.href);$("fc-q").value.trim()?u.searchParams.set("q",$("fc-q").value.trim()):u.searchParams.delete("q");c?u.searchParams.set("corpus",c):u.searchParams.delete("corpus");history.replaceState(null,"",u.pathname+u.search);
 }
 function more(){
  const frag=document.createDocumentFragment();
  for(const w of hits.slice(shown,shown+60)){
   const li=document.createElement("li");li.className="fc-obra";
   const vers=w.v.map(x=>`<span class="fc-v" title="${esc(x[3])}">${esc(KIND[x[0]])} · ${esc(langName(x[2]))}</span>`).join(" ");
   const read=`lector-cts-federado.html?c=${encodeURIComponent(w.c)}&urn=${encodeURIComponent(w.u)}`;
   li.innerHTML=`<p class="fc-tit"><strong>${esc(w.a)}</strong> · <i>${esc(w.t)}</i></p><p class="fc-meta"><code>${esc(w.u)}</code> · fiabilidad ${esc(w.f)} · ${vers}</p><p class="fc-acc"><a href="${read}">Leer en la fuente (lector federado)</a>${w.b?` · <a href="lector-clasico.html?obra=${encodeURIComponent(w.b)}">Abrir en el Lector clásico</a>`:` · <span class="fc-nueva">nueva para la Bibliotheca</span>`}</p>`;
   frag.append(li);
  }
  shown=Math.min(hits.length,shown+60);$("fc-lista").append(frag);
  $("fc-mas").hidden=shown>=hits.length;
  $("fc-estado").textContent=`${hits.length.toLocaleString("es")} obras de ${all.length.toLocaleString("es")} · se muestran ${shown.toLocaleString("es")}.`;
 }
 $("fc-form").onsubmit=e=>{e.preventDefault();apply()};
 for(const id of ["fc-corpus","fc-lengua","fc-trad","fc-nuevas"])$(id).onchange=apply;
 $("fc-mas").onclick=more;
 apply();
}

/* ======================= TEI → pasajes ======================= */
const entityBox=document.createElement("textarea");
function decodeEntities(xml){
 return String(xml).replace(/<!DOCTYPE[^>[]*(\[[^\]]*\])?>/i,"").replace(/&([a-zA-Z][a-zA-Z0-9]*);/g,(m,n)=>{if(/^(amp|lt|gt|quot|apos)$/.test(n))return m;entityBox.innerHTML=m;const c=entityBox.value;return c===m?"":c.replace(/&/g,"&amp;").replace(/</g,"&lt;")});
}
function textOf(node){
 const c=node.cloneNode(true);
 for(const x of [...c.getElementsByTagNameNS("*","note"),...c.getElementsByTagNameNS("*","bibl"),...c.getElementsByTagNameNS("*","del"),...c.getElementsByTagNameNS("*","fw")])x.remove();
 const lines=[...c.getElementsByTagNameNS("*","l")];
 if(lines.length)return lines.map(l=>(l.getAttribute("n")?l.getAttribute("n")+"  ":"")+l.textContent.replace(/\s+/g," ").trim()).join("\n");
 return c.textContent.replace(/\s+/g," ").trim();
}
function header(doc){
 const first=(n)=>doc.getElementsByTagNameNS("*",n)[0];
 const lic=first("licence");const av=first("availability");
 const src=first("sourceDesc");
 return{
  licence:lic?{text:lic.textContent.replace(/\s+/g," ").trim(),target:lic.getAttribute("target")||""}:av?{text:av.textContent.replace(/\s+/g," ").trim(),target:""}:null,
  source:src?src.textContent.replace(/\s+/g," ").trim().slice(0,400):"",
  title:(first("title")?.textContent||"").replace(/\s+/g," ").trim()
 };
}
function parseTEI(xml){
 const doc=new DOMParser().parseFromString(decodeEntities(xml),"text/xml");
 if(doc.getElementsByTagName("parsererror").length)throw Error("el archivo TEI no es XML bien formado");
 const body=doc.getElementsByTagNameNS("*","body")[0];if(!body)throw Error("TEI sin cuerpo");
 const out=[];
 const isPart=d=>((d.localName==="div"&&d.getAttribute("type")==="textpart")||(/^div\d$/.test(d.localName)&&d.getAttribute("n")!=null));
 function walk(node,path){
  const kids=[...node.children].filter(isPart);
  if(!kids.length){const t=textOf(node);if(t)out.push({locus:path.join(".")||"1",text:t});return}
  kids.forEach((k,i)=>walk(k,[...path,(k.getAttribute("n")||String(i+1)).trim()]));
 }
 const top=[...body.children].filter(d=>d.localName==="div"||/^div\d$/.test(d.localName));
 for(const d of top){if(isPart(d)){walk(d,[(d.getAttribute("n")||"1").trim()]);continue}if([...d.getElementsByTagNameNS("*","div")].some(isPart))walk(d,[])}
 let canonical=true;
 // Poema sin subdivisiones (himnos, epigramas): versos numerados agrupados de 30 en 30; el locus es el
 // tramo de versos («1-30»), que es una referencia CTS válida.
 if(!out.length){
  const lines=[...body.getElementsByTagNameNS("*","l")].filter(l=>l.getAttribute("n")&&!l.closest("note"));
  if(lines.length&&!body.getElementsByTagNameNS("*","p").length){
   for(let i=0;i<lines.length;i+=30){const part=lines.slice(i,i+30);const a=part[0].getAttribute("n").trim(),b=part.at(-1).getAttribute("n").trim();
    out.push({locus:a===b?a:a+"-"+b,text:part.map(l=>l.getAttribute("n").trim()+"  "+textOf(l)).join("\n")})}
  }
 }
 // Sin unidades citables declaradas (frecuente en la Patrologia Latina): segmentación del visor por
 // párrafo o grupo de versos, rotulada «§n». No es una cita canónica y así se advierte en la pantalla.
 if(!out.length){
  canonical=false;let k=0;
  for(const p of body.querySelectorAll("p, lg")){if(p.closest("note"))continue;if(p.localName==="p"&&p.closest("lg"))continue;const t=textOf(p);if(t.length>1)out.push({locus:"§"+(++k),text:t})}
 }
 return{passages:out,canonical,head:header(doc)};
}

/* ======================= Lector ======================= */
async function readerPage(){
 const params=new URLSearchParams(location.search);
 const urn=(params.get("urn")||"").trim();
 const status=$("fl-estado");
 if(!/^urn:cts:[A-Za-z]+:[A-Za-z0-9]+\.[A-Za-z0-9]+$/.test(urn)){status.innerHTML='Indique una obra con su URN CTS, por ejemplo desde el <a href="catalogus-federatus.html">Catalogus federatus</a>.';return}
 const m=await loadManifest();
 let key=params.get("c"),work=null;
 if(key&&corpusInfo(key))work=(await loadShard(key)).works.find(w=>w.u===urn);
 if(!work)for(const c of m.corpora){const s=await loadShard(c.corpus);const w=s.works.find(x=>x.u===urn);if(w){work=w;key=c.corpus;break}}
 if(!work){status.textContent="Esa URN no figura en el catálogo federado.";return}
 document.title=work.a+" · "+work.t+" · Lector federado CTS | Vitruvius Digital Library";
 $("fl-titulo").innerHTML=`${esc(work.a)} · <i>${esc(work.t)}</i>`;
 const eds=work.v.filter(x=>x[0]!=="t"),trs=work.v.filter(x=>x[0]==="t");
 const pick=(list,id)=>list.find(x=>x[1]===id)||null;
 let ed=pick(eds,params.get("v"))||eds[0]||work.v[0];
 let tr=params.get("t")==="0"?null:(pick(trs,params.get("t"))||(eds.length?trs.find(x=>/^(eng|en)$/.test(x[2]))||trs[0]:null)||null);
 const vSel=$("fl-version"),tSel=$("fl-trad");
 for(const x of eds.length?eds:work.v)vSel.append(new Option(`${KIND[x[0]]} · ${langName(x[2])} · ${x[1]}`,x[1]));
 tSel.append(new Option("sin traducción enfrentada","0"));
 for(const x of trs)if(x!==ed)tSel.append(new Option(`${langName(x[2])} · ${x[1]}`,x[1]));
 vSel.value=ed[1];tSel.value=tr?tr[1]:"0";
 const go=()=>{const u=new URL(location.href);u.searchParams.set("v",vSel.value);u.searchParams.set("t",tSel.value);u.searchParams.delete("loc");location.href=u.pathname+u.search};
 vSel.onchange=go;tSel.onchange=go;
 const srcFor=v=>{const c=corpusInfo(versionCorpus(v,key));const p=filePath(work.u,v[1]);return{c,raw:c.raw+p,web:c.fuente_web+p}};
 async function load(v){
  const s=srcFor(v);const r=await fetch(s.raw);if(!r.ok)throw Error("el repositorio respondió "+r.status);
  const len=Number(r.headers.get("content-length")||0);if(len>40e6)throw Error("archivo demasiado grande para leerlo en el navegador");
  return{...parseTEI(await r.text()),...s,v};
 }
 status.textContent="Descargando el TEI desde el commit fijado del repositorio…";
 let O,T=null;
 try{[O,T]=await Promise.all([load(ed),tr?load(tr).catch(e=>({error:e.message,v:tr,...srcFor(tr)})):null])}
 catch(e){status.innerHTML=`No se pudo leer la fuente: ${esc(e.message)}. El texto no se sustituye por otro. Archivo: <a href="${esc(srcFor(ed).web)}">${esc(filePath(work.u,ed[1]))}</a>.`;return}
 const ci=O.c;
 const licence=(h,c)=>h.licence?(h.licence.target?`<a href="${esc(h.licence.target)}">${esc(h.licence.text||h.licence.target)}</a>`:esc(h.licence.text)):`el archivo no declara licencia en su encabezado TEI; licencia del repositorio: ${esc(c.licencia)} (${esc(c.licencia_fuente||"archivo de licencia del repositorio")})`;
 $("fl-ficha").innerHTML=`<dl class="fl-dl">
  <dt>URN de la obra</dt><dd><code>${esc(work.u)}</code></dd>
  <dt>Versión leída</dt><dd><code>${esc(work.u+"."+ed[1])}</code> · ${esc(KIND[ed[0]])} · ${esc(langName(ed[2]))}${ed[3]?" · "+esc(ed[3]):""}</dd>
  <dt>Fuente</dt><dd>${esc(ci.nombre)} · <a href="${esc(O.web)}">archivo TEI en el commit <code>${esc(ci.commit.slice(0,10))}</code></a></dd>
  <dt>Licencia del archivo</dt><dd>${licence(O.head,ci)}</dd>
  <dt>Fiabilidad del texto</dt><dd>${esc(FIAB[ci.fiabilidad]||ci.fiabilidad)} (<a href="catalogus-federatus.html#fiabilidad">criterios</a>)</dd>
  ${T?`<dt>Traducción enfrentada</dt><dd>${T.error?"no disponible: "+esc(T.error):`<code>${esc(work.u+"."+tr[1])}</code> · ${esc(langName(tr[2]))}${tr[3]?" · "+esc(tr[3]):""} · <a href="${esc(T.web)}">archivo TEI</a> · licencia: ${licence(T.head,T.c)}`}</dd>`:""}
  <dt>Citas</dt><dd>${O.canonical?"loci según las unidades citables del TEI (libro, capítulo, sección o verso)":"<strong>el TEI no declara unidades citables</strong>: los rótulos «§n» son una segmentación del visor por párrafo, útil para localizar, no para citar; cite por la edición impresa que indica el encabezado"}</dd>
 </dl>`;
 if(!O.passages.length){status.textContent="El archivo no contiene texto legible en su cuerpo.";return}
 const trans=T&&!T.error?T.passages:[];
 const tMap=new Map(trans.map(p=>[p.locus,p]));
 function partner(p){
  if(!trans.length)return null;
  const ex=tMap.get(p.locus);if(ex)return{list:[ex],exact:true};
  const parts=p.locus.split(".");
  for(let k=parts.length-1;k>0;k--){const pre=parts.slice(0,k).join(".");const c=trans.filter(t=>t.locus===pre||t.locus.startsWith(pre+"."));if(c.length)return{list:c.slice(0,3),exact:false,pre}}
  return null;
 }
 const PAGE=25;let page=0,list=O.passages,query="";
 const mark=t=>{if(!query)return esc(t);const ws=query.split(/\s+/).filter(w=>w.length>1).map(fold);return t.split(/(\s+)/).map(tok=>{const f=fold(tok.replace(/[^\p{L}\p{N}]/gu,""));return f&&ws.some(w=>f===w||(w.length>=4&&f.startsWith(w)))?"<mark>"+esc(tok)+"</mark>":esc(tok)}).join("")};
 const lang=/^(grc)$/.test(ed[2])?"grc":/^(lat|la)$/.test(ed[2])?"la":(ed[2]||"und");
 function citation(p){
  const d=new Date().toLocaleDateString("es",{day:"numeric",month:"long",year:"numeric"});
  const purn=O.canonical?`${work.u}.${ed[1]}:${p.locus}`:"";
  return `${work.a}, ${work.t} ${O.canonical?p.locus:"("+p.locus+", segmentación del visor)"}. Texto: ${ci.nombre}${purn?", "+purn:""}, commit ${ci.commit.slice(0,10)}, ${O.web}, consultado el ${d}.`;
 }
 function render(){
  const box=$("fl-texto");box.replaceChildren();
  const slice=list.slice(page*PAGE,page*PAGE+PAGE);
  for(const p of slice){
   const art=document.createElement("article");art.className="fl-pasaje"+(trans.length?" fl-dos":"");art.id="loc-"+p.locus;
   const pt=partner(p);
   art.innerHTML=`<header><a class="fl-locus" href="?${esc(new URLSearchParams({c:key,urn:work.u,v:ed[1],t:tr?tr[1]:"0",loc:p.locus}).toString())}">${esc(p.locus)}</a> <button type="button" class="fl-citar">Citar</button></header><div class="fl-orig" lang="${lang}">${mark(p.text).replace(/\n/g,"<br>")}</div>${trans.length?`<div class="fl-tr" lang="${esc(tr[2]==="eng"?"en":tr[2])}">${pt?(pt.exact?"":`<p class="fl-aviso">Sin locus idéntico en la traducción; se muestra la sección ${esc(pt.pre)}.</p>`)+pt.list.map(x=>`<p><span class="fl-locus-t">${esc(x.locus)}</span> ${mark(x.text).replace(/\n/g,"<br>")}</p>`).join(""):'<p class="fl-aviso">La traducción no tiene una sección que corresponda a este locus.</p>'}</div>`:""}<p class="fl-cita" hidden></p>`;
   art.querySelector(".fl-citar").onclick=async e=>{const c=citation(p);const out=art.querySelector(".fl-cita");out.textContent=c;out.hidden=false;try{await navigator.clipboard.writeText(c);e.target.textContent="Cita copiada ✓"}catch{e.target.textContent="Cita abajo"}};
   box.append(art);
  }
  const pages=Math.max(1,Math.ceil(list.length/PAGE));
  $("fl-pag").textContent=`Página ${page+1} de ${pages} · ${list.length.toLocaleString("es")} ${query?"pasajes con coincidencias":"pasajes"} de ${O.passages.length.toLocaleString("es")}`;
  $("fl-prev").disabled=page<=0;$("fl-next").disabled=page>=pages-1;
 }
 $("fl-prev").onclick=()=>{if(page>0){page--;render();$("fl-texto").scrollIntoView()}};
 $("fl-next").onclick=()=>{if((page+1)*PAGE<list.length){page++;render();$("fl-texto").scrollIntoView()}};
 $("fl-buscar").onsubmit=e=>{e.preventDefault();query=$("fl-q").value.trim();const ws=query.split(/\s+/).filter(w=>w.length>1).map(fold);
  list=ws.length?O.passages.filter(p=>{const words=fold(p.text).split(/[^\p{L}\p{N}]+/u);const tw=fold(partner(p)?.list.map(x=>x.text).join(" ")||"").split(/[^\p{L}\p{N}]+/u);return ws.every(w=>words.some(x=>x===w||(w.length>=4&&x.startsWith(w)))||tw.some(x=>x===w||(w.length>=4&&x.startsWith(w))))}):O.passages;page=0;render()};
 $("fl-ir").onsubmit=e=>{e.preventDefault();const l=$("fl-loc").value.trim();const i=O.passages.findIndex(p=>p.locus===l||p.locus.startsWith(l+"."));if(i<0){$("fl-pag").textContent="No hay un locus «"+l+"» en esta versión.";return}query="";list=O.passages;page=Math.floor(i/PAGE);render();document.getElementById("loc-"+O.passages[i].locus)?.scrollIntoView()};
 $("fl-txt").onclick=()=>{const L=[work.a+" · "+work.t,`${work.u}.${ed[1]} · ${ci.nombre} · commit ${ci.commit} · ${O.web}`,"Licencia: "+(O.head.licence?.text||"no declarada en el archivo"),""];
  for(const p of O.passages){L.push("["+p.locus+"]",p.text);const pt=partner(p);if(pt&&pt.exact)L.push("— "+pt.list.map(x=>x.text).join(" "));L.push("")}
  const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([L.join("\n")],{type:"text/plain;charset=utf-8"}));a.download=(work.u.split(":").pop()+"."+ed[1]+".txt");document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},800)};
 status.textContent=`${O.passages.length.toLocaleString("es")} pasajes leídos de la fuente${trans.length?` · traducción con ${trans.length.toLocaleString("es")} secciones`:""}.`;
 const want=params.get("loc");
 if(want){const i=O.passages.findIndex(p=>p.locus===want);if(i>=0){page=Math.floor(i/PAGE);render();document.getElementById("loc-"+want)?.scrollIntoView();return}}
 render();
}

const run=f=>f().catch(e=>{const s=$("fc-estado")||$("fl-estado");if(s)s.textContent="No se pudo cargar el catálogo federado: "+e.message});
if($("fc-catalogo"))run(catalogPage);
if($("fc-lector"))run(readerPage);
window.VDLCatalogusFederatus={parseTEI,filePath};
})();
