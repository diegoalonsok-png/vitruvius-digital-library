(()=>{"use strict";
/* Conspectus codicum: siglas del aparato comparativo con signatura, datación,
   visores del sitio, folios en alta resolución en R2 (solo enlaces, sin tocar
   las imágenes) y registros e IIIF institucionales. */
const VERSION="20261222-2";
const root=document.getElementById("conspectus-sigla");if(!root)return;
const el=(tag,attrs={},...kids)=>{const n=document.createElement(tag);for(const [k,v] of Object.entries(attrs)){if(v==null)continue;if(k==="text")n.textContent=v;else n.setAttribute(k,v)}for(const c of kids){if(c!=null)n.append(c)}return n};
const add=(parent,...kids)=>{for(const c of kids){if(c!=null)parent.append(c)}};
const ext=(href,label)=>el("a",{href,rel:"noopener",text:label});
const mb=b=>(b/1048576).toLocaleString("es",{maximumFractionDigits:1})+" MB";
const linkRow=(label,links)=>{if(!links.length)return null;const li=el("li",{},el("span",{class:"cs-k",text:label+": "}));links.forEach((a,i)=>{if(i)li.append(" · ");li.append(a)});return li};
function entry(s,base){
 const dt=el("dt",{id:"sigla-"+s.sigla,text:s.sigla});
 const dd=el("dd",{},el("span",{class:"cs-desc",text:s.descripcion}));
 if(s.consenso){dd.append(el("p",{class:"cs-nota",text:"Sigla de consenso editorial: no corresponde a un manuscrito ni a imágenes propias."}));return [dt,dd]}
 const ul=el("ul",{class:"cs-rec","aria-label":"Recursos del testimonio "+s.sigla});
 if(s.datacion)add(ul,linkRow("Datación",[document.createTextNode(s.datacion)]));
 const r2=s.r2;
 if(r2){
  const li=el("li",{class:"cs-r2"},el("span",{class:"cs-k",text:"Folios del archivo maestro (R2): "}));
  li.append(`${r2.imagenes} imágenes del archivo maestro, ${mb(r2.bytes)}, servidas tal como fueron descargadas y guardadas: sin redimensionar, recortar ni recodificar. `);
  li.append(ext(r2.muestra.url,`Abrir ${r2.muestra.etiqueta} en R2`)," · ",el("a",{href:r2.indice,text:"índice de las imágenes con huellas SHA-256"}));
  li.append(el("span",{class:"cs-hash",text:`SHA-256 de ${r2.muestra.etiqueta}: ${r2.muestra.sha256}`}));
  li.append(el("span",{class:"cs-nota",text:r2.criterio}));
  ul.append(li);
 }
 add(ul,linkRow("En este sitio",(s.visores||[]).map(v=>el("a",{href:v.url,text:v.titulo}))));
 const inst=(s.institucional||[]).map(i=>ext(i.url,i.titulo));
 if(s.iiif)inst.push(ext(s.iiif,"manifiesto IIIF institucional"));
 add(ul,linkRow("Registro de la institución",inst));
 if(r2&&r2.derechos)add(ul,linkRow("Condiciones",[document.createTextNode(r2.derechos)]));
 if(!r2)ul.append(el("li",{class:"cs-nota",text:"Sin folios propios en R2 para este testimonio: la consulta remite al registro institucional."}));
 dd.append(ul);
 const cite=el("button",{type:"button",class:"cs-cite","aria-label":"Copiar la referencia del testimonio "+s.sigla,text:"Copiar referencia"});
 cite.addEventListener("click",()=>{const url=base+"#sigla-"+s.sigla;const txt=`${s.sigla} = ${s.titulo||s.descripcion}${s.datacion?", "+s.datacion:""}. Conspectus testimoniorum, Vitruvius Digital Library. ${url}`;
  const done=()=>{cite.textContent="Referencia copiada";setTimeout(()=>{cite.textContent="Copiar referencia"},2400)};
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(txt).then(done,()=>{cite.textContent=txt});else cite.textContent=txt});
 dd.append(cite);
 return [dt,dd];
}
function jsonld(d,base){
 const parts=(d.siglas||[]).filter(s=>!s.consenso).map(s=>({"@type":"ArchiveComponent","@id":base+"#sigla-"+s.sigla,"name":s.titulo||s.descripcion,"alternateName":"Sigla "+s.sigla,"temporalCoverage":s.datacion||undefined,"holdingArchive":s.custodia?{"@type":"ArchiveOrganization","name":s.custodia}:undefined,"sameAs":[...(s.institucional||[]).map(i=>i.url),...(s.iiif?[s.iiif]:[])],"associatedMedia":s.r2?{"@type":"ImageObject","contentUrl":s.r2.muestra.url,"sha256":s.r2.muestra.sha256,"caption":s.r2.muestra.etiqueta}:undefined}));
 const sc=el("script",{type:"application/ld+json",id:"conspectus-sigla-ld"});sc.textContent=JSON.stringify({"@context":"https://schema.org","@type":"ItemList","name":"Conspectus codicum · De architectura","itemListElement":parts.map((p,i)=>({"@type":"ListItem","position":i+1,"item":p}))});
 document.head.append(sc);
}
const fallback=d=>{root.replaceChildren();for(const [sigla,description] of Object.entries(d.testimonios||{}))root.append(el("dt",{text:sigla}),el("dd",{text:description}))};
const fail=e=>{root.replaceChildren(el("dt",{text:"—"}),el("dd",{text:"El catálogo de siglas no está disponible. Consulte el aparato crítico."}));console.warn(e)};
const base=(location.origin&&location.origin!=="null"?location.origin+location.pathname:"https://vitruvius-digital-library.org/conspectus-testimoniorum");
const ready=fetch("data/apparatus/conspectus-testimoniorum-recursos.json?v="+VERSION).then(r=>{if(!r.ok)throw Error("HTTP "+r.status);return r.json()}).then(d=>{
 root.replaceChildren();for(const s of d.siglas||[])root.append(...entry(s,base));
 root.setAttribute("data-recursos",String((d.siglas||[]).length));jsonld(d,base);
 if(location.hash&&location.hash.startsWith("#sigla-")){const t=document.getElementById(location.hash.slice(1));if(t&&t.scrollIntoView)t.scrollIntoView()}
}).catch(e=>{console.warn(e);return fetch("data/apparatus/aparato-comparativo.json").then(r=>{if(!r.ok)throw Error("HTTP "+r.status);return r.json()}).then(fallback).catch(fail)});
window.VDLConspectus={VERSION,entry,ready};
})();
