const $=id=>document.getElementById(id);
const catalog={
 "escurialensis-egger-1905-plates":{title:"Codex Escurialensis · Tafeln",edition:"Hermann Egger, 1905 · volumen de láminas",count:150,desc:"Facsímil histórico de las láminas, no la digitalización contemporánea del manuscrito de El Escorial."},
 "martini-saluzzo-1841-v1":{title:"Francesco di Giorgio Martini · Trattato di architettura civile e militare",edition:"Saluzzo / Promis · Turín, 1841 · volumen I",count:366,desc:"Edición histórica impresa del tratado, no un facsímil del códice Saluzziano."},
 "martini-saluzzo-1841-v2":{title:"Francesco di Giorgio Martini · Trattato di architettura civile e militare",edition:"Saluzzo / Promis · Turín, 1841 · volumen II",count:366,desc:"Volumen de comentarios históricos de Carlo Promis; no un manuscrito original."},
 "filarete-oettingen-1890":{title:"Filarete · Tractat über die Baukunst",edition:"Wolfgang von Oettingen · Viena, 1890",count:774,desc:"Edición impresa histórica, no la reproducción íntegra del códice Magliabechiano."}
};
const q=new URLSearchParams(location.search),key=q.get("obra")||"martini-saluzzo-1841-v2",w=catalog[key];
const base="https://libros.vitruvius-digital-library.org/folios/"+key+"/";
let pages=[],filtered=[],shown=0,current=0,serial=0,fitWidth=0,origin="";
const norm=s=>String(s??"").normalize("NFD").replace(/\p{M}/gu,"").toLowerCase().trim();
const str=v=>typeof v==="string"?v:Object.values(v||{}).flat().join(" · ");
const safe=u=>typeof u==="string"&&u.startsWith("https://");
function fromCanvas(c,i){
 const body=c.images?.[0]?.resource||c.items?.[0]?.items?.[0]?.body;
 const resource=Array.isArray(body)?body[0]:body,service=resource?.service||resource?.services;
 const srv=Array.isArray(service)?service[0]:service,id=typeof srv==="string"?srv:srv?.id||srv?.["@id"];
 const url=resource?.id||resource?.["@id"],root=safe(id)?id.replace(/\/$/,""):null;
 return {n:i+1,label:str(c.label),image:root?root+"/full/1800,/0/default.jpg":url,thumb:root?root+"/full/260,/0/default.jpg":url,original:root?root+"/full/full/0/default.jpg":url};
}
async function get(url){const r=await fetch(url,{headers:{Accept:"application/json,application/ld+json"},cache:"no-store",signal:AbortSignal.timeout(12000)});if(!r.ok)throw Error("HTTP "+r.status);return r.json()}
function r2Pages(d,k){
 const w=catalog[k],prefix="https://libros.vitruvius-digital-library.org/folios/"+k+"/";
 if(d.schema!=="vdl-folios-obra-1"||d.obra!==k||d.imagenes!==w.count||d.imagenesEnLaFuente!==w.count||!Array.isArray(d.folios)||d.folios.length!==w.count)throw Error("Índice incompleto");
 return d.folios.map((f,i)=>{const n=i+1,num=String(n).padStart(4,"0");if(f.imagenDigital!==n||f.imagen!==prefix+"f"+num+".jpg"||f.miniatura!==prefix+"t"+num+".jpg"||!f.sha256)throw Error("Secuencia inválida");return {n,label:f.etiquetaFuente||"Página digital "+n,image:f.imagen,thumb:f.miniatura,original:f.imagen}});
}
async function start(){
 const available=(await Promise.all(Object.keys(catalog).map(async k=>{
 for(const url of ["data/r2/folios/"+k+".json?v=20261202-hd","https://libros.vitruvius-digital-library.org/folios/"+k+"/indice-folios.json"]){
  try{const d=await get(url);return {key:k,d,pages:r2Pages(d,k)}}catch{}
 }
 return null;
}))).filter(Boolean);
 const select=$("work");
 for(const e of available){const o=document.createElement("option");o.value=e.key;o.textContent=catalog[e.key].edition;select.append(o)}
 const selected=available.find(e=>e.key===key);
 if(!selected){$("status").textContent="La edición solicitada todavía no tiene un índice completo verificado.";if(available.length){select.selectedIndex=-1;select.onchange=()=>location.search="?obra="+encodeURIComponent(select.value);}return;}
 select.value=key;select.onchange=()=>location.search="?obra="+encodeURIComponent(select.value);
 pages=selected.pages;origin="copia verificada en R2";
 $("title").textContent=w.title;$("edition").textContent=w.edition;$("description").textContent=w.desc;
 $("credit").textContent="Fuente: "+selected.d.institucion+". Derechos declarados: "+selected.d.derechos;
 $("source").href=selected.d.fuente;$("manifest").href="data/r2/folios/"+key+".json";$("original-pdf").href=base+"original.pdf";
 document.title=w.title+" · Vitruvius Digital Library";
 $("page").max=pages.length;filter();open(Number(q.get("imagen"))||1,false);
}
function filter(){let t=norm($("search").value);filtered=pages.filter(p=>!t||String(p.n)===t||norm("imagen "+p.n)===t||norm(p.label).includes(t));shown=0;$("gallery").replaceChildren();more()}
function more(){const g=$("gallery");for(const p of filtered.slice(shown,shown+48)){const b=document.createElement("button"),im=document.createElement("img"),s=document.createElement("strong"),l=document.createElement("small");b.className="thumb";b.type="button";b.dataset.n=p.n;b.setAttribute("aria-current",String(p.n===current));im.src=p.thumb;im.loading="lazy";im.alt="";im.onerror=()=>{im.alt="Miniatura no disponible; pulsa para abrir la imagen completa";};s.textContent="Imagen "+p.n;l.textContent=p.label||"Sin etiqueta IIIF";b.append(im,s,l);b.onclick=()=>open(p.n,true);g.append(b)}shown=Math.min(shown+48,filtered.length);$("count").textContent=shown+" / "+filtered.length+" imágenes";$("more").hidden=shown>=filtered.length}
function open(n,scroll){if(!pages.length)return;n=Math.max(1,Math.min(pages.length,Math.trunc(n)||1));current=n;const p=pages[n-1],id=++serial,im=$("image");$("page").value=n;$("label").textContent=n+" / "+pages.length+" · "+(p.label||"Sin etiqueta IIIF");$("prev").disabled=n<=1;$("next").disabled=n>=pages.length;$("original").href=p.original;$("status").textContent="Abriendo imagen "+n+"…";im.hidden=true;$("loupe").style.display="none";im.onload=()=>{if(id!==serial)return;im.hidden=false;$("magnified").src=im.src;fit();$("status").textContent="Imagen "+n+" de "+pages.length+" · "+origin+" · "+im.naturalWidth+" × "+im.naturalHeight+" px"};im.onerror=()=>{if(id===serial)$("status").textContent="No se pudo cargar la imagen "+n+". Consulta el original institucional."};im.src=p.image;document.querySelectorAll(".thumb").forEach(b=>b.setAttribute("aria-current",String(Number(b.dataset.n)===n)));const u=new URL(location.href);u.searchParams.set("obra",key);u.searchParams.set("imagen",n);history.replaceState(null,"",u);if(scroll)$("reader").scrollIntoView({behavior:"smooth",block:"start"})}
function fit(){const im=$("image"),s=$("stage");if(!im.naturalWidth)return;fitWidth=Math.max(50,Math.min(s.clientWidth-28,(s.clientHeight-28)*im.naturalWidth/im.naturalHeight));$("zoom").value=100;s.scrollTop=0;s.scrollLeft=0;filters()}
function filters(){const v="brightness("+$("brightness").value+"%) contrast("+$("contrast").value+"%) saturate("+$("sat").value+"%)"+($("gray").checked?" grayscale(1)":"")+($("negative").checked?" invert(1)":"");$("image").style.filter=v;$("magnified").style.filter=v;$("image").style.width=fitWidth*Number($("zoom").value)/100+"px";$("zoomValue").textContent=$("zoom").value+"%"}
$("search").oninput=filter;$("clear").onclick=()=>{$("search").value="";filter()};$("more").onclick=more;$("prev").onclick=()=>open(current-1,false);$("next").onclick=()=>open(current+1,false);$("open").onclick=()=>open(Number($("page").value),false);$("page").onchange=$("open").onclick;$("fit").onclick=fit;
$("full").onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await $("reader").requestFullscreen()}catch{$("status").textContent="Pantalla completa no disponible en este navegador."}};
for(const id of ["zoom","sat","brightness","contrast","negative","gray"])$(id).oninput=filters;
for(const [id,d] of [["plus",25],["minus",-25]])$(id).onclick=()=>{$("zoom").value=Math.max(50,Math.min(400,Number($("zoom").value)+d));filters()};
$("reset").onclick=()=>{for(const id of ["sat","brightness","contrast"])$(id).value=100;$("negative").checked=$("gray").checked=false;fit()};
$("magnify").onchange=()=>{$("loupe").style.display="none"};
$("stage").onpointermove=e=>{const im=$("image"),l=$("loupe"),m=$("magnified"),r=im.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;if(!$("magnify").checked||im.hidden||x<0||y<0||x>r.width||y>r.height){l.style.display="none";return}l.style.display="block";l.style.left=Math.max(0,Math.min(innerWidth-212,e.clientX+16))+"px";l.style.top=Math.max(0,Math.min(innerHeight-212,e.clientY-105))+"px";m.style.width=r.width*3+"px";m.style.height=r.height*3+"px";m.style.left=105-x*3+"px";m.style.top=105-y*3+"px"};
$("stage").onpointerleave=()=>{$("loupe").style.display="none"};window.addEventListener("resize",fit);document.addEventListener("fullscreenchange",fit);document.addEventListener("keydown",e=>{if(e.target.matches("input,select,button,textarea"))return;if(e.key==="ArrowLeft")open(current-1,false);if(e.key==="ArrowRight")open(current+1,false)});start();
