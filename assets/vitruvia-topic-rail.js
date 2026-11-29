/* Vitruvia: related items use only current, attributed search records. Includes attributed album events and lazy track lookup. */
(()=>{"use strict";
const rail=document.getElementById("search-topic-rail");if(!rail)return;
const norm=s=>String(s||"").normalize("NFD").replace(/\p{M}/gu,"").toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim();
const lang=()=>document.documentElement.lang||"es";
const labels={es:["Relacionado con la búsqueda","Libros","Música","Planos y obras","Buscando documentación relacionada…","No se recuperaron obras relacionadas verificables."],en:["Related to your search","Books","Music","Plans and buildings","Finding related documentation…","No verified related works retrieved."],fr:["Lié à la recherche","Livres","Musique","Plans et œuvres","Recherche de documents associés…","Aucune œuvre associée vérifiable retrouvée."]};
let query="",identity="",rows=[],works=[],albums=[],albumSubject="",tracks=[],trackSubject="",complete=false,signature="",pictures=[],limits={};
const N=(es,en,fr)=>lang()==="fr"?fr:lang()==="es"?es:en;
const musicAuthority=()=>rows.find(r=>(r.preferredWiki||r.preferredAuthority)&&r.wikidataId);
const artistKey=s=>norm(s).replace(/^(the|los|las|el|la) /,"");
function albumMatches(subject){const a=musicAuthority();return !!subject&&[query,a?.catalogName,a?.entityCanonical,a?.title].some(x=>artistKey(x)===artistKey(subject))}
function external(label,href){const a=node("a",label);a.href=href;a.target="_blank";a.rel="noopener noreferrer";return a}
function searchLink(base,param,q){return base+new URLSearchParams({[param]:q})}
function trackList(card,item){if(!/^\d+$/.test(String(item.collectionId||"")))return;const d=node("details"),summary=node("summary",N("Canciones y letras","Tracks and lyrics","Titres et paroles"));d.append(summary);card.append(d);let loaded=false;d.addEventListener("toggle",async()=>{if(!d.open||loaded)return;loaded=true;const body=node("div",N("Cargando…","Loading…","Chargement…"));d.append(body);try{const res=await fetch("https://itunes.apple.com/lookup?"+new URLSearchParams({id:String(item.collectionId),entity:"song",country:"US",limit:"200"}),{signal:AbortSignal.timeout(8000)});if(!res.ok)throw Error();const data=await res.json();const tracks=(data.results||[]).filter(t=>t.wrapperType==="track"&&t.kind==="song"&&String(t.collectionId)===String(item.collectionId)&&t.trackName&&t.artistName).sort((a,b)=>(a.discNumber||1)-(b.discNumber||1)||(a.trackNumber||0)-(b.trackNumber||0));if(!tracks.length)throw Error();body.replaceChildren();for(const t of tracks){const p=node("div",null,"vr-rail-track");p.append(node("strong",t.trackName));const u=url(t.trackViewUrl);if(u)p.append(external(N("Escuchar","Listen","Écouter"),u));p.append(external(N("Buscar letra autorizada","Find licensed lyrics","Chercher les paroles autorisées"),searchLink("https://www.google.com/search?","q","site:musixmatch.com "+t.artistName+" "+t.trackName)));body.append(p)}}catch{body.textContent=N("Lista no disponible. Consultar el álbum.","Track list unavailable. Open album.","Liste indisponible. Consulter l’album.");loaded=false;d.addEventListener("toggle",()=>{if(!d.open)body.remove()},{once:true})}})}
function url(value){if(!value)return null;try{const u=new URL(value,location.href);return /^https?:$/.test(u.protocol)?u.href:null}catch{return null}}
function classify(row){const t=row.type||"",m=row.medium||"";
 if(["manuscript","codex","facsimile"].includes(m)||["manuscript","codex","facsimile"].includes(t))return "codices";
 if(["painting","drawing","engraving","installation"].includes(m)||["painting","artwork","drawing","engraving"].includes(t))return "art";
 if(m==="sculpture"||["sculpture","bust","statue","relief"].includes(t))return "sculpture";
 if(["poem","poetry"].includes(m)||["poem","poetry"].includes(t))return "poetry";
 if(["literature"].includes(m)||["book","edition","googlebook","openlibrary"].includes(t))return /\b(poem|poema|sonnet|soneto)\b/.test(norm(row.description))?"poetry":"books";
 if(["album","music"].includes(m)||["album","music","song"].includes(t))return "music";
 if(m==="cinema"||["film","cinema","documentary"].includes(t))return "films";
 if(m==="theatre"||["theatre","opera","ballet"].includes(t))return "stage";
 if(m==="architecture"||["architecture","plan","drawing","building"].includes(t))return "plans";
 return null}
function related(row,q){const subject=norm(q).split(" ").filter(x=>x.length>=4);const hay=norm([row.title,row.author,row.entityCanonical,...(row.aliases||[])].join(" "));
 return subject.length>0&&subject.every(x=>hay.split(" ").includes(x))}
function collect(rows,works,query,canonical){
 const groups={books:[],codices:[],music:[],plans:[],films:[],stage:[],art:[],sculpture:[],poetry:[],images:[]},seen=new Set();
 function add(r,verified){const key=classify(r),href=url(r.href||r.link);if(!key||!href||!r.title||(!verified&&!related(r,canonical||query)&&!related(r,query)))return;
 if(!verified&&["googlebook","openlibrary"].includes(r.type)&&!(window.VitruviaSourceModel?.acceptsBook(r)))return;
 const id=key+"|"+norm(r.title)+"|"+href;if(seen.has(id)||groups[key].length>=80)return;seen.add(id);
 groups[key].push({title:r.title,href,meta:[r.author,r.date||r.year,r.source].filter(Boolean).join(" · "),plan:url(r.plan),image:url(r.image||r.cover||r.artworkUrl100),verified,collectionId:r.collectionId,artist:r.author||canonical||query});}
 for(const a of (albumMatches(albumSubject)?albums:[]))add({type:"album",title:a.title,href:a.url,image:a.image,date:String(a.releaseDate||"").slice(0,4),author:a.artist||albumSubject,source:"Apple Music",collectionId:a.collectionId},true);
 for(const w of works.slice().sort((a,b)=>Number(b.notable)-Number(a.notable)||Number(!!b.plan)-Number(!!a.plan)))add(w,true);
 for(const r of rows)add(r,false);
 for(const p of pictures){const href=url(p.page||p.original),image=url(p.preview||p.original),title=p.name||p.title||p.caption;if(!href||!image||!title)continue;const key=href.replace(/[#?].*$/,"");if(seen.has(key))continue;seen.add(key);groups.images.push({title,href,image,meta:p.credit||p.source||"Wikimedia Commons",verified:true});}
 return groups;
}
function node(tag,txt,cls){const e=document.createElement(tag);if(txt)e.textContent=txt;if(cls)e.className=cls;return e}
function render(){rail.hidden=!query;if(!query){rail.replaceChildren();signature="";return}
 const L=labels[lang()]||labels.en,authority=rows.find(r=>(r.preferredWiki||r.preferredAuthority)&&r.wikidataId);
 const groups=collect(rows,works,query,authority?.entityCanonical||authority?.title);
 const sources=(window.VitruviaSemanticAnswers?.selectEvidence(rows,authority?.entityCanonical||query)||[]).filter(x=>x.strong).map(x=>x.row);
 const primary=authority&&url(authority.link)?authority:sources[0];
 const matchingTracks=albumMatches(trackSubject)?tracks:[];
 const role=norm([authority?.entityDescription,authority?.excerpt,authority?.entityKind].join(" "));
 const poet=/\b(poet|poeta|poetisa|poete|poetess)\b/.test(role);
 const musician=groups.music.length>0||matchingTracks.length>0||/\b(music group|band|banda|musician|musico|cantante|singer|groupe musical|musicien|chanteur|songwriter|cantautor)\b/.test(role);
 const next=JSON.stringify([query,lang(),groups,limits,matchingTracks,poet,musician,complete,primary?.title,primary?.image,primary?.entityBirthYear,primary?.entityDeathYear,sources.map(x=>x.link)]);if(next===signature)return;signature=next;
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
 if(musician||poet){
 const section=node("section",null,"vr-rail-section vr-rail-lyrics");
 const name=authority?.catalogName||authority?.entityCanonical||authority?.title||query;
 section.append(node("h3",musician?N("Canciones y letras","Songs and lyrics","Chansons et paroles"):N("Poemas y textos","Poems and texts","Poèmes et textes")));
 if(musician){
  section.append(external(N("Consultar letras · Musixmatch","Find lyrics · Musixmatch","Chercher les paroles · Musixmatch"),searchLink("https://www.google.com/search?","q","site:musixmatch.com "+name)));
  const dedup=new Set();const list=matchingTracks.filter(t=>{const k=norm(t.title);if(!k||dedup.has(k))return false;dedup.add(k);return true}).slice(0,24);
  if(list.length){const details=node("details"),summary=node("summary",N("Listado de canciones","Track list","Liste des titres")+" ("+list.length+")");details.open=true;details.append(summary);for(const t of list){const p=node("div",null,"vr-rail-track");p.append(node("strong",t.title));if(url(t.url))p.append(external(N("Escuchar","Listen","Écouter"),t.url));p.append(external(N("Consultar letra ↗","Find lyrics ↗","Chercher les paroles ↗"),searchLink("https://www.google.com/search?","q","site:musixmatch.com "+t.artist+" "+t.title)));details.append(p)}section.append(details)}
  section.append(external(N("Buscar videos con letra","Find lyric videos","Chercher les vidéos avec paroles"),searchLink("https://www.youtube.com/results?","search_query",name+" official lyric video")));
 }
 if(poet){
  const wlang=["es","en","fr"].includes(lang())?lang():"en",wiki="https://"+wlang+".wikisource.org/w/index.php?";
  section.append(external(N("Consultar poemas en Wikisource","Find poems in Wikisource","Chercher les poèmes dans Wikisource"),searchLink(wiki,"search",name)));
  for(const w of works.filter(w=>w.medium==="literature"&&/\b(poem|poema|poetry|poesie|poesia|poeme|sonnet|soneto)\b/.test(norm(w.description||""))).slice(0,8)){
    const p=node("div",null,"vr-rail-track");p.append(node("strong",w.title),external(N("Buscar texto disponible","Find available text","Chercher le texte disponible"),searchLink(wiki,"search",w.title+" "+name)));section.append(p)
  }
 }
 rail.append(section);count++;
 }
 for(const key of ["music","books","codices","poetry","art","sculpture","plans","films","stage","images"]){
  if(!groups[key].length)continue;const limited=groups[key].slice(0,limits[key]||4);count+=limited.length;
  const section=node("section",null,"vr-rail-section");section.append(node("h3",({books:L[1],music:N("Discografía y obras musicales","Discography and musical works","Discographie et œuvres musicales"),codices:N("Códices y manuscritos","Codices and manuscripts","Codex et manuscrits"),poetry:N("Poemas","Poems","Poèmes"),art:N("Pinturas y obras de arte","Paintings and artworks","Peintures et œuvres d’art"),sculpture:N("Esculturas y bustos","Sculptures and busts","Sculptures et bustes"),images:N("Imágenes documentales","Documentary images","Images documentaires"),plans:L[3],films:N("Películas y documentales","Films and documentaries","Films et documentaires"),stage:N("Ópera y teatro","Opera and stage works","Opéra et théâtre")})[key]));
  for(const item of limited){
   const card=node("div",null,"vr-rail-card"),a=node("a",item.title,"vr-rail-title");a.href=item.href;
   if(new URL(item.href).origin!==location.origin){a.target="_blank";a.rel="noopener noreferrer"}
   if(item.image){const img=node("img");img.src=item.image;img.alt="";img.loading="lazy";img.decoding="async";img.addEventListener("error",()=>img.remove(),{once:true});card.append(img)}
   card.append(a);if(item.meta)card.append(node("small",item.meta));
   if(key==="music"){if(item.collectionId)card.append(external(N("Escuchar en Apple Music","Listen on Apple Music","Écouter sur Apple Music"),item.href));card.append(external("YouTube · "+N("Buscar música","Find music","Chercher la musique"),searchLink("https://www.youtube.com/results?","search_query",item.artist+" "+item.title+" official")));if(item.collectionId)trackList(card,item);else card.append(external(N("Buscar grabaciones","Find recordings","Chercher les enregistrements"),searchLink("https://musicbrainz.org/search?","query",item.artist+" "+item.title)+"&type=recording&method=indexed"))}
   if(item.plan){const p=node("a",lang()==="en"?"Documented plan":lang()==="fr"?"Plan documenté":"Plano documentado");p.href=item.plan;p.target="_blank";p.rel="noopener noreferrer";card.append(p)}
   section.append(card);
  }
  if(limited.length<groups[key].length){const more=node("button",N("Mostrar 4 más","Show 4 more","Afficher 4 de plus")+" · "+(groups[key].length-limited.length),"vr-rail-more");more.type="button";more.addEventListener("click",()=>{const top=rail.scrollTop;limits[key]=limited.length+4;render();rail.scrollTop=top;rail.querySelector('[data-rail-group="'+key+'"] .vr-rail-more')?.focus({preventScroll:true})});section.append(more)}
  section.dataset.railGroup=key;rail.append(section);
 }
 if(!count)rail.append(node("p",complete?L[5]:L[4],"vr-rail-status"));
 const further=node("section",null,"vr-rail-section vr-rail-further");further.append(node("h3",N("Ampliar la investigación","Explore further","Approfondir la recherche")));
 const name=authority?.entityCanonical||authority?.title||query;
 for(const [label,href] of [[N("Bibliotheca · buscar obras","Bibliotheca · search works","Bibliotheca · chercher des œuvres"),"vitruvia.html?"+new URLSearchParams({q:name,mode:"site"})],[N("Manuscritos y libros · Internet Archive","Manuscripts and books · Internet Archive","Manuscrits et livres · Internet Archive"),searchLink("https://archive.org/search?","query",name)],[N("Imágenes y objetos · Wikimedia Commons","Images and objects · Wikimedia Commons","Images et objets · Wikimedia Commons"),searchLink("https://commons.wikimedia.org/w/index.php?","search",name)+"&title=Special:MediaSearch&type=image"],["Europeana", "https://www.europeana.eu/en/search?"+new URLSearchParams({query:name})],["Google Scholar",searchLink("https://scholar.google.com/scholar?","q",name)]]){
 const card=node("div",null,"vr-rail-card");card.append(external(label,href));further.append(card)
 }rail.append(further);
}
function start(q){query=String(q||"").trim();identity="";rows=[];works=[];albums=[];albumSubject="";tracks=[];trackSubject="";pictures=[];limits={};complete=false;render()}
function results(s){if(!s?.query)return;if(s.query!==query)start(s.query);rows=s.rows||[];complete=!!s.complete;
 const id=rows.find(r=>(r.preferredWiki||r.preferredAuthority)&&r.wikidataId)?.wikidataId||"";
 if(id!==identity){identity=id;works=[]}render()}
window.addEventListener("vitruvia:search",e=>start(e.detail?.query));
window.addEventListener("vitruvia:results",e=>results(e.detail));
window.addEventListener("vitruvia:cultural-works",e=>{if(identity&&e.detail?.wikidataId===identity){works=e.detail.works||[];render()}});
window.addEventListener("vitruvia:albums",e=>{const d=e.detail;if(!query||!albumMatches(d?.query)||!Array.isArray(d.albums))return;albumSubject=d.query;albums=d.albums;render()});
window.addEventListener("vitruvia:tracks",e=>{const d=e.detail;if(!query||!albumMatches(d?.query)||!Array.isArray(d.tracks))return;trackSubject=d.query;tracks=d.tracks;render()});
window.addEventListener("vitruvia:documentary-images",e=>{const d=e.detail;if(!query||norm(d?.query)!==norm(query)||!Array.isArray(d.items))return;pictures=d.items;render()});
window.addEventListener("vitruvia:clear",()=>start(""));
new MutationObserver(render).observe(document.documentElement,{attributes:true,attributeFilter:["lang"]});
window.VitruviaTopicRail={classify,collect};
if(window.VitruviaSearchSnapshot?.query)results(window.VitruviaSearchSnapshot);
})();