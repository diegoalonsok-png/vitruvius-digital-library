const $=id=>document.getElementById(id);
const key="villard-honnecourt-fr19093",q=new URLSearchParams(location.search);
const manifest="https://gallica.bnf.fr/iiif/ark:/12148/btv1b10509412z/manifest.json",source="https://gallica.bnf.fr/ark:/12148/btv1b10509412z";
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
const editions=[
 {id:key+"-commons",name:"Manuscrito · copia de estudio (66 imágenes)",min:66,max:66,source:"https://commons.wikimedia.org/wiki/File:Villard_de_Honnecourt.djvu",credit:"Bibliothèque nationale de France, Français 19093. Reproducción de estudio vía Wikimedia Commons (2009), identificada como dominio público por Commons.",description:"Copia de estudio de resolución limitada (420 × 630 px). Conserva la secuencia de 66 caras."},
 {id:"villard-honnecourt-getty-1895",name:"Facsímil de 1895 · Getty · alta resolución (96 páginas)",min:96,max:96,source:"https://archive.org/details/gri_33125015342203",credit:"Getty Research Institute, ejemplar de la edición facsimilar de 1895. Digitalización accesible en Internet Archive; conservar los créditos y condiciones del ejemplar.",description:"Edición facsimilar histórica independiente de 1895, con páginas editoriales incluidas. No se equiparan sus 96 páginas digitales con los 66 folios recto/verso de la copia de estudio."},
 {id:key,name:"Manuscrito · digitalización institucional BnF",min:66,max:90,source:source,credit:"Source gallica.bnf.fr / Bibliothèque nationale de France, Français 19093. Consultar condiciones de reutilización de la institución.",description:"Digitalización institucional del manuscrito; conserva las etiquetas y el orden de la fuente."}
];
function r2Pages(d,e){
 const prefix="https://libros.vitruvius-digital-library.org/folios/"+e.id+"/";
 if(d.schema!=="vdl-folios-obra-1"||d.obra!==e.id||!Array.isArray(d.folios)||d.imagenes!==d.imagenesEnLaFuente||d.imagenes!==d.folios.length||d.imagenes<e.min||d.imagenes>e.max)throw Error("Índice no completo");
 return d.folios.map((f,i)=>{
  const n=i+1,num=String(n).padStart(4,"0");
  if(f.imagenDigital!==n||f.imagen!==prefix+"f"+num+".jpg"||f.miniatura!==prefix+"t"+num+".jpg"||!f.sha256)throw Error("Secuencia inválida");
  return {n,label:f.etiquetaFuente||"Imagen "+n,image:f.imagen,thumb:f.miniatura,original:f.imagen};
 });
}
async function start(){
 $("title").textContent="Villard de Honnecourt · Album de dessins et croquis";
 $("edition").textContent="Siglo XIII · Bibliothèque nationale de France · Français 19093";
 $("credit").textContent="Source gallica.bnf.fr / Bibliothèque nationale de France, Français 19093.";
 $("source").href=source;$("manifest").href=manifest;$("original").href=source;
 const candidates=await Promise.all(editions.map(async e=>{
  for(const url of ["data/r2/folios/"+e.id+".json?v=20261202-hd", "https://libros.vitruvius-digital-library.org/folios/"+e.id+"/indice-folios.json"]){
   try{const d=await get(url);return {...e,pages:r2Pages(d,e),rights:d.derechos||""}}catch{}
  }
  return null;
 }));
 const available=candidates.filter(Boolean);
 if(!available.length){$("status").textContent="El índice completo todavía no está disponible. Consulta el ejemplar original en Gallica.";return;}
 const preferred=q.get("edicion"),legacy=q.has("imagen")&&!preferred;
 const chosen=available.find(e=>e.id===preferred)||(!legacy&&available.find(e=>e.id==="villard-honnecourt-getty-1895"))||(!legacy&&available.find(e=>e.id===key))||available[0];
 const select=$("work");select.replaceChildren();
 for(const e of available){const option=document.createElement("option");option.value=e.id;option.textContent=e.name;select.append(option)}
 select.value=chosen.id;
 if(available.length>1){select.parentElement.hidden=false;select.parentElement.firstChild.textContent="Edición o testimonio ";select.onchange=()=>{const u=new URL(location.href);u.searchParams.set("edicion",select.value);u.searchParams.delete("imagen");location.href=u.href;}}
 pages=chosen.pages;origin=chosen.name+" · R2";
 if(preferred&&preferred!==chosen.id){$("description").dataset.fallback="1";}
 $("edition").textContent="Siglo XIII · Français 19093 · "+chosen.name;
 $("description").textContent="Cuaderno de dibujos de arquitectura, geometría y mecanismos. "+chosen.description+(preferred&&preferred!==chosen.id?" La edición solicitada no está disponible en este momento; se muestra una copia alternativa.":"");
 $("credit").textContent=chosen.credit+(chosen.rights?" Derechos declarados: "+chosen.rights:"");
 $("source").href=chosen.source;
 const pdf=document.createElement("a");pdf.target="_blank";pdf.rel="noopener noreferrer";
 if(chosen.id==="villard-honnecourt-getty-1895"){pdf.href="https://libros.vitruvius-digital-library.org/folios/"+chosen.id+"/original.pdf";pdf.textContent="PDF completo de la edición de 1895";}
 else if(chosen.id.endsWith("-commons")){pdf.href="https://libros.vitruvius-digital-library.org/folios/"+chosen.id+"/original.djvu";pdf.textContent="Archivo DjVu de la copia de estudio";}
 if(pdf.getAttribute("href")){$("source").parentElement.append(document.createTextNode(" · "),pdf);}
 $("page").max=pages.length;filter();open(Number(q.get("imagen"))||1,false);
}
function filter(){let t=norm($("search").value);filtered=pages.filter(p=>!t||String(p.n)===t||norm("imagen "+p.n)===t||norm(p.label).includes(t));shown=0;$("gallery").replaceChildren();more()}
function more(){const g=$("gallery");for(const p of filtered.slice(shown,shown+48)){const b=document.createElement("button"),im=document.createElement("img"),s=document.createElement("strong"),l=document.createElement("small");b.className="thumb";b.type="button";b.dataset.n=p.n;b.setAttribute("aria-current",String(p.n===current));im.src=p.thumb;im.loading="lazy";im.alt="";im.onerror=()=>{im.onerror=null;im.src=p.image};s.textContent="Imagen "+p.n;l.textContent=p.label||"Sin etiqueta IIIF";b.append(im,s,l);b.onclick=()=>open(p.n,true);g.append(b)}shown=Math.min(shown+48,filtered.length);$("count").textContent=shown+" / "+filtered.length+" imágenes";$("more").hidden=shown>=filtered.length}
function open(n,scroll){if(!pages.length)return;n=Math.max(1,Math.min(pages.length,Math.trunc(n)||1));current=n;const p=pages[n-1],id=++serial,im=$("image");$("page").value=n;$("label").textContent=n+" / "+pages.length+" · "+(p.label||"Sin etiqueta IIIF");$("prev").disabled=n<=1;$("next").disabled=n>=pages.length;$("original").href=p.original;$("status").textContent="Abriendo imagen "+n+"…";im.hidden=true;$("loupe").style.display="none";im.onload=()=>{if(id!==serial)return;im.hidden=false;$("magnified").src=im.src;fit();$("status").textContent="Imagen "+n+" de "+pages.length+" · "+origin+" · "+im.naturalWidth+" × "+im.naturalHeight+" px"};im.onerror=()=>{if(id===serial)$("status").textContent="No se pudo cargar la imagen "+n+". Consulta el original institucional."};im.src=p.image;document.querySelectorAll(".thumb").forEach(b=>b.setAttribute("aria-current",String(Number(b.dataset.n)===n)));const u=new URL(location.href);u.searchParams.delete("obra");u.searchParams.set("edicion",$("work").value);u.searchParams.set("imagen",n);history.replaceState(null,"",u);if(scroll)$("reader").scrollIntoView({behavior:"smooth",block:"start"})}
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
