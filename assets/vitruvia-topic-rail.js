/* Vitruvia: related items use only current, attributed search records. No new search calls. */
(()=>{"use strict";
const rail=document.getElementById("search-topic-rail");if(!rail)return;
const norm=s=>String(s||"").normalize("NFD").replace(/\p{M}/gu,"").toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim();
const lang=()=>document.documentElement.lang||"es";
const labels={es:["Relacionado con la búsqueda","Libros","Música","Planos y obras","Buscando documentación relacionada…","No se recuperaron obras relacionadas verificables."],en:["Related to your search","Books","Music","Plans and buildings","Finding related documentation…","No verified related works retrieved."],fr:["Lié à la recherche","Livres","Musique","Plans et œuvres","Recherche de documents associés…","Aucune œuvre associée vérifiable retrouvée."]};
let query="",identity="",rows=[],works=[],complete=false,signature="";
function url(value){if(!value)return null;try{const u=new URL(value,location.href);return /^https?:$/.test(u.protocol)?u.href:null}catch{return null}}
function classify(row){const t=row.type||"",m=row.medium||"";
 if(["literature"].includes(m)||["book","edition","manuscript","googlebook","openlibrary"].includes(t))return "books";
 if(["album","music"].includes(m)||["album","music","song"].includes(t))return "music";
 if(m==="architecture"||["architecture","plan","drawing","building"].includes(t))return "plans";
 return null}
function related(row,q){const subject=norm(q).split(" ").filter(x=>x.length>=4);const hay=norm([row.title,row.author,row.entityCanonical,...(row.aliases||[])].join(" "));
 return subject.length>0&&subject.every(x=>hay.split(" ").includes(x))}
function collect(rows,works,query,canonical){
 const groups={books:[],music:[],plans:[]},seen=new Set();
 function add(r,verified){const key=classify(r),href=url(r.href||r.link);if(!key||!href||!r.title||(!verified&&!related(r,canonical||query)&&!related(r,query)))return;
 if(!verified&&["googlebook","openlibrary"].includes(r.type)&&!(window.VitruviaSourceModel?.acceptsBook(r)))return;
 const id=key+"|"+norm(r.title);if(seen.has(id)||groups[key].length>=5)return;seen.add(id);
 groups[key].push({title:r.title,href,meta:[r.author,r.date||r.year,r.source].filter(Boolean).join(" · "),plan:url(r.plan),image:verified&&key==="plans"?url(r.image):null,verified});}
 for(const w of works.slice().sort((a,b)=>Number(b.notable)-Number(a.notable)||Number(!!b.plan)-Number(!!a.plan)))add(w,true);
 for(const r of rows)add(r,false);return groups;
}
function node(tag,txt,cls){const e=document.createElement(tag);if(txt)e.textContent=txt;if(cls)e.className=cls;return e}
function render(){rail.hidden=!query;if(!query){rail.replaceChildren();signature="";return}
 const L=labels[lang()]||labels.es,authority=rows.find(r=>(r.preferredWiki||r.preferredAuthority)&&r.wikidataId);
 const groups=collect(rows,works,query,authority?.entityCanonical||authority?.title);
 const sources=(window.VitruviaSemanticAnswers?.selectEvidence(rows,authority?.entityCanonical||query)||[]).filter(x=>x.strong).map(x=>x.row);
 const primary=authority&&url(authority.link)?authority:sources[0];
 const next=JSON.stringify([query,lang(),groups,complete,primary?.title,primary?.image,primary?.entityBirthYear,primary?.entityDeathYear,sources.map(x=>x.link)]);if(next===signature)return;signature=next;
 rail.replaceChildren(node("h2",L[0],"vr-rail-heading"));
 let count=0;
 const summary=[primary,...sources].filter(x=>x&&url(x.link)).filter((x,i,a)=>a.findIndex(y=>y.link===x.link)===i).slice(0,2);
 for(const row of summary){
  const card=node("div",null,"vr-rail-card vr-rail-source"),a=node("a",row.title,"vr-rail-title");a.href=url(row.link);a.target="_blank";a.rel="noopener noreferrer";
  if(/^https:\/\/(?:upload\.wikimedia\.org\/|commons\.wikimedia\.org\/wiki\/Special:FilePath\/)/i.test(row.image||"")){const im=node("img");im.src=row.image;im.alt=row.title;im.loading="lazy";im.decoding="async";im.addEventListener("error",()=>im.remove(),{once:true});card.append(im)}
  card.append(node("small",row.source||row.author||""),a);
  const years=[row.entityBirthYear,row.entityDeathYear].filter(Number.isFinite).map(String).join(" – ");if(years)card.append(node("small",years));
  const excerpt=String(row.excerpt||"").replace(/<[^>]*>/g," ").trim();if(excerpt)card.append(node("small",excerpt.slice(0,125)+(excerpt.length>125?"…":"")));
  rail.append(card);count++;
 }
 let remaining=2;
 for(const [i,key] of ["books","music","plans"].entries()){
  if(!groups[key].length||remaining<=0)continue;const limited=groups[key].slice(0,remaining);remaining-=limited.length;count+=limited.length;
  const section=node("section",null,"vr-rail-section");section.append(node("h3",L[i+1]));
  for(const item of limited){
   const card=node("div",null,"vr-rail-card"),a=node("a",item.title,"vr-rail-title");a.href=item.href;
   if(new URL(item.href).origin!==location.origin){a.target="_blank";a.rel="noopener noreferrer"}
   if(item.image){const img=node("img");img.src=item.image+(item.image.includes("?")?"&":"?")+"width=120";img.alt="";img.loading="lazy";img.decoding="async";img.addEventListener("error",()=>img.remove(),{once:true});card.append(img)}
   card.append(a);if(item.meta)card.append(node("small",item.meta));
   if(item.plan){const p=node("a",lang()==="en"?"Documented plan":lang()==="fr"?"Plan documenté":"Plano documentado");p.href=item.plan;p.target="_blank";p.rel="noopener noreferrer";card.append(p)}
   section.append(card);
  }rail.append(section);
 }if(!count)rail.append(node("p",complete?L[5]:L[4],"vr-rail-status"));
 if(count){const more=node("a",lang()==="en"?"Show all":lang()==="fr"?"Tout afficher":"Mostrar todo","vr-rail-more");more.href="#results";rail.append(more)}
}
function start(q){query=String(q||"").trim();identity="";rows=[];works=[];complete=false;render()}
function results(s){if(!s?.query)return;if(s.query!==query)start(s.query);rows=s.rows||[];complete=!!s.complete;
 const id=rows.find(r=>(r.preferredWiki||r.preferredAuthority)&&r.wikidataId)?.wikidataId||"";
 if(id!==identity){identity=id;works=[]}render()}
window.addEventListener("vitruvia:search",e=>start(e.detail?.query));
window.addEventListener("vitruvia:results",e=>results(e.detail));
window.addEventListener("vitruvia:cultural-works",e=>{if(identity&&e.detail?.wikidataId===identity){works=e.detail.works||[];render()}});
window.addEventListener("vitruvia:clear",()=>start(""));
new MutationObserver(render).observe(document.documentElement,{attributes:true,attributeFilter:["lang"]});
window.VitruviaTopicRail={classify,collect};
if(window.VitruviaSearchSnapshot?.query)results(window.VitruviaSearchSnapshot);
})();