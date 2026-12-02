const $=id=>document.getElementById(id);
const catalog={
"serlio-1584":{title:"Tutte l’opere d’architettura",author:"Sebastiano Serlio",edition:"Venecia, Francesco de’ Franceschi, 1584 · serie iniciada en 1537",desc:"Geometría, perspectiva, órdenes y composición arquitectónica.",id:8693020,doi:"26987",shelf:"Rar 6799"},
"vignola-1607":{title:"Regola delli cinque ordini d’architettura",author:"Giacomo Barozzi da Vignola",edition:"Roma, Andreas Vaccarius, 1607 · primera edición de la obra: 1562",desc:"Tratado ilustrado de los cinco órdenes clásicos.",id:2921653,doi:"9949",shelf:"Rar 116"},
"scamozzi-1615":{title:"Dell’ idea architettura universale",author:"Vincenzo Scamozzi",edition:"Venecia, presso l’autore, 1615",desc:"Teoría y práctica de la arquitectura renacentista.",id:1979214,doi:"7579",shelf:"Rar 9240"}};
const q=new URLSearchParams(location.search),key=document.documentElement.dataset.work,w=catalog[key];
const manifest="https://www.e-rara.ch/i3f/v20/"+w.id+"/manifest",doi="https://doi.org/10.3931/e-rara-"+w.doi;
const base="https://libros.vitruvius-digital-library.org/folios/"+key+"/";
const expected={"serlio-1584":800,"scamozzi-1615":820}[key];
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
async function get(url){const r=await fetch(url,{headers:{Accept:"application/json,application/ld+json"},signal:AbortSignal.timeout(12000)});if(!r.ok)throw Error("HTTP "+r.status);return r.json()}
function r2Pages(d){
 if(d.schema!=="vdl-folios-obra-1"||d.obra!==key||!Array.isArray(d.folios)||d.folios.length!==expected||d.imagenes!==expected||(d.imagenesEnLaFuente!=null&&d.imagenesEnLaFuente!==expected)||(d.paginasPDF!=null&&d.paginasPDF!==expected+1))throw Error("Índice no completo");
 const resolve=(value,pattern)=>{if(typeof value!=="string")throw Error("Imagen inválida");const u=new URL(value,base);if(!u.href.startsWith(base)||!pattern.test(u.pathname.split("/").pop()))throw Error("Ruta inválida");return u.href};
 return d.folios.map((f,i)=>{if(f.imagenDigital!==i+1)throw Error("Secuencia inválida");const image=resolve(f.imagen,/^f\d{4}\.jpg$/),thumb=resolve(f.miniatura,/^t\d{4}\.jpg$/);return {n:i+1,label:f.etiquetaFuente||"Imagen "+(i+1),image,thumb,original:image}});
}
async function start(){
 $("work").value=key;$("title").textContent=w.author+" · "+w.title;$("edition").textContent=w.edition;$("description").textContent=w.desc;$("credit").textContent=w.author+". "+w.title+". "+w.edition+". ETH-Bibliothek Zürich, "+w.shelf+" · e-rara · DOI "+doi+" · Public Domain Mark."; $("source").href=doi;$("manifest").href=manifest;$("original").href=doi;
 document.title=w.author+" · "+w.title+" · Vitruvius";
 for(const u of [base+"indice-folios.json",base+"indice-local.json","data/r2/folios/"+key+".json"]){try{pages=r2Pages(await get(u));origin="copia alojada en R2";break}catch{}}
 if(!pages.length){try{const d=await get(manifest);const items=d.sequences?.flatMap(s=>s.canvases||[])||d.items||[];const mapped=items.map(fromCanvas);if(mapped.length!==expected||mapped.some(p=>!safe(p.image)||!safe(p.thumb)))throw Error("Manifiesto incompleto");pages=mapped;origin="fuente IIIF institucional (R2 aún no confirmado)"}catch(e){$("status").textContent="No se pudo abrir el índice. Consulta el ejemplar institucional: "+e.message;return}}
 $("page").max=pages.length;filter();open(Number(q.get("imagen"))||1,false);
}
function filter(){let t=norm($("search").value);filtered=pages.filter(p=>!t||String(p.n)===t||norm("imagen "+p.n)===t||norm(p.label).includes(t));shown=0;$("gallery").replaceChildren();more()}
function more(){const g=$("gallery");for(const p of filtered.slice(shown,shown+48)){const b=document.createElement("button"),im=document.createElement("img"),s=document.createElement("strong"),l=document.createElement("small");b.className="thumb";b.type="button";b.dataset.n=p.n;b.setAttribute("aria-current",String(p.n===current));im.src=p.thumb;im.loading="lazy";im.alt="";im.onerror=()=>{im.onerror=null;im.src=p.image};s.textContent="Imagen "+p.n;l.textContent=p.label||"Sin etiqueta IIIF";b.append(im,s,l);b.onclick=()=>open(p.n,true);g.append(b)}shown=Math.min(shown+48,filtered.length);$("count").textContent=shown+" / "+filtered.length+" imágenes";$("more").hidden=shown>=filtered.length}
function open(n,scroll){if(!pages.length)return;n=Math.max(1,Math.min(pages.length,Math.trunc(n)||1));current=n;const p=pages[n-1],id=++serial,im=$("image");$("page").value=n;$("label").textContent=n+" / "+pages.length+" · "+(p.label||"Sin etiqueta IIIF");$("prev").disabled=n<=1;$("next").disabled=n>=pages.length;$("original").href=p.original;$("status").textContent="Abriendo imagen "+n+"…";im.hidden=true;$("loupe").style.display="none";im.onload=()=>{if(id!==serial)return;im.hidden=false;$("magnified").src=im.src;fit();$("status").textContent="Imagen "+n+" de "+pages.length+" · "+origin};im.onerror=()=>{if(id===serial)$("status").textContent="No se pudo cargar la imagen "+n+". Consulta el original institucional."};im.src=p.image;document.querySelectorAll(".thumb").forEach(b=>b.setAttribute("aria-current",String(Number(b.dataset.n)===n)));const u=new URL(location.href);u.searchParams.delete("obra");u.searchParams.set("imagen",n);history.replaceState(null,"",u);if(scroll)$("reader").scrollIntoView({behavior:"smooth",block:"start"})}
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
