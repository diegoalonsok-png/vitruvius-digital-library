(()=>{"use strict";
/* Codex H · cita de cada folio con su fuente.
   Junto al lector de folios: referencia citable (signatura, folio, número de imagen), dirección permanente,
   huella SHA-256 del archivo, el archivo maestro en R2, el canvas IIIF y el visor de la British Library.
   Solo enlaza las imágenes: no las descarga, no las redimensiona ni las modifica.
   Además, las flechas ← y → del teclado pasan de folio cuando el foco no está en un campo. */
const VERSION="20261222-1";
const BASE="images/CODEX_H_HARLEY_2767_ARCHIVO_MAESTRO_NO_BORRAR/";
const R2="https://libros.vitruvius-digital-library.org/";
const PAGE="https://vitruvius-digital-library.org/codex-h-folios-local.html";
const $=id=>document.getElementById(id);
const label=$("label"),num=$("number");if(!label||!num)return;
const fol=x=>String(x||"").replace(/^(fs?)\.\s*(?=[0-9ivxlc])/i,(m,p)=>p+". ");
const el=(t,a={},...k)=>{const n=document.createElement(t);for(const [x,v] of Object.entries(a)){if(v==null)continue;if(x==="text")n.textContent=v;else n.setAttribute(x,v)}for(const c of k)if(c!=null)n.append(c);return n};
let data=null,shown=-1;
const box=el("section",{id:"h-folio-cita","aria-label":"Cita y fuentes del folio","aria-live":"polite"});
const tb=label.closest(".toolbar")||label.parentElement;tb.after(box);
function citation(f,i,total){return `London, British Library, Harley MS 2767 (Vitruvius, De architectura), ${fol(f.etiquetaOriginal)} [imagen digital ${i+1} de ${total}]. Fotografía del archivo maestro de Vitruvius Digital Library, SHA-256 ${f.sha256}. ${PAGE}?folio=${encodeURIComponent(fol(f.etiquetaOriginal))}`}
function render(){
 if(!data)return;const i=Number(num.value)-1;if(!Number.isInteger(i)||i<0||i>=data.imagenes.length||i===shown)return;shown=i;
 const f=data.imagenes[i],total=data.imagenes.length,perma=PAGE+"?folio="+encodeURIComponent(fol(f.etiquetaOriginal));
 const cite=citation(f,i,total);
 const btn=el("button",{type:"button",class:"hfc-copy",text:"Copiar cita del folio"});
 btn.addEventListener("click",()=>{const done=()=>{btn.textContent="Cita copiada";setTimeout(()=>{btn.textContent="Copiar cita del folio"},2400)};
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(cite).then(done,()=>{sel()});else sel()});
 const text=el("p",{class:"hfc-text",text:cite});
 const sel=()=>{const r=document.createRange();r.selectNodeContents(text);const s=getSelection();s.removeAllRanges();s.addRange(r)};
 const links=el("p",{class:"hfc-links"});
 const add=(href,txt,extern)=>{if(links.childNodes.length)links.append(" · ");links.append(el("a",{href,text:txt,rel:extern?"noopener":null}))};
 add(perma,"Dirección permanente de este folio");
 add(R2+BASE+encodeURIComponent(f.archivo),"Archivo original en R2 ("+f.archivo+")",true);
 if(f.canvasId)add(f.canvasId,"Canvas IIIF de la British Library",true);
 if(data.fuenteManifiesto)add("https://iiif.bl.uk/uv/#?manifest="+data.fuenteManifiesto+"&cv="+i,"Este folio en el visor de la British Library",true);
 box.replaceChildren(el("h2",{class:"hfc-h",text:"Citar este folio"}),text,el("p",{class:"hfc-act"},btn,el("span",{class:"hfc-note",text:" "+(data.criterioFoliacion||"")+" Las flechas ← y → del teclado pasan de folio."})),links);
}
fetch(BASE+"indice-folios.json?v="+VERSION).then(r=>{if(!r.ok)throw Error("HTTP "+r.status);return r.json()}).then(d=>{data=d;render()}).catch(e=>{box.hidden=true;console.warn(e)});
new MutationObserver(render).observe(label,{childList:true,characterData:true,subtree:true});
num.addEventListener("change",render);
const keyTarget=e=>{const t=e.target;return t&&t.closest&&t.closest("input,textarea,select,[contenteditable=''],[contenteditable='true'],#stage")};
document.addEventListener("keydown",e=>{if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||keyTarget(e))return;
 const b=e.key==="ArrowRight"?$("next"):e.key==="ArrowLeft"?$("prev"):null;if(b&&!b.disabled){e.preventDefault();b.click()}});
for(const [id,k] of [["prev","ArrowLeft"],["next","ArrowRight"]]){const b=$(id);if(b)b.setAttribute("aria-keyshortcuts",k)}
window.VDLCodexHCita={VERSION,citation,render};
})();
