/* Vitruvia: related items use only current, attributed search records. Includes attributed album events and lazy track lookup. */
(()=>{"use strict";
const rail=document.getElementById("search-topic-rail");if(!rail)return;
const norm=s=>String(s||"").normalize("NFD").replace(/\p{M}/gu,"").toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim();
const lang=()=>document.documentElement.lang||"es";
const labels={es:["Relacionado con la búsqueda","Libros","Música","Planos y obras","Buscando documentación relacionada…","No se recuperaron obras relacionadas verificables."],en:["Related to your search","Books","Music","Plans and buildings","Finding related documentation…","No verified related works retrieved."],fr:["Lié à la recherche","Livres","Musique","Plans et œuvres","Recherche de documents associés…","Aucune œuvre associée vérifiable retrouvée."]};
let query="",identity="",rows=[],works=[],albums=[],albumSubject="",tracks=[],trackSubject="",complete=false,signature="",pictures=[],limits={},battles=[],battleId="",generation=0,catalogKey="",catalogController=null,catalogBooks=[],catalogAlbums=[];
const N=(es,en,fr)=>lang()==="fr"?fr:lang()==="es"?es:en;
const musicAuthority=()=>rows.find(r=>(r.preferredWiki||r.preferredAuthority)&&r.wikidataId);
const artistKey=s=>norm(s).replace(/^(the|los|las|el|la) /,"");
function albumMatches(subject){const a=musicAuthority();return !!subject&&[query,a?.catalogName,a?.entityCanonical,a?.title].some(x=>artistKey(x)===artistKey(subject))}
function external(label,href){const a=node("a",label);a.href=href;a.target="_blank";a.rel="noopener noreferrer";return a}
function searchLink(base,param,q){return base+new URLSearchParams({[param]:q})}
let currentAudio=null;
function safePreview(value){try{const u=new URL(value);return u.protocol==="https:"&&!u.username&&!u.password&&/(^|\.)(?:mzstatic\.com|itunes\.apple\.com)$/.test(u.hostname)?u.href:null}catch{return null}}
function trackRow(t){
 const p=node("div",null,"vr-rail-track vr-rail-playable");p.append(node("strong",t.title));
 if(t.album)p.append(node("small",t.album+" · "+(t.artist||"")));
 const preview=safePreview(t.preview||t.previewUrl);
 if(preview){
  const play=node("button",N("▶ Escuchar fragmento","▶ Play preview","▶ Écouter un extrait"));play.type="button";
  play.addEventListener("click",()=>{
   if(!play.isConnected)return;
   currentAudio?.pause();
   const old=p.querySelector("audio");if(old)old.remove();
   const audio=node("audio");audio.controls=true;audio.preload="none";audio.src=preview;audio.setAttribute("aria-label",t.title);p.append(audio);currentAudio=audio;
   audio.play().catch(()=>{});
  });p.append(play);
 }
 if(url(t.url))p.append(external(N("Escuchar tema completo","Listen to full track","Écouter le titre complet"),t.url));
 p.append(external(N("Consultar letra autorizada ↗","Find licensed lyrics ↗","Chercher les paroles autorisées ↗"),searchLink("https://www.google.com/search?","q","site:musixmatch.com "+t.artist+" "+t.title)));
 return p;
}
function trackList(card,item){
 const id=String(item.collectionId||""),name=String(item.artist||"").trim();if(!/^\d+$/.test(id)&&!name)return;
 const d=node("details"),summary=node("summary",id?N("Canciones y letras","Tracks and lyrics","Titres et paroles"):N("Escuchar canciones del artista","Listen to artist tracks","Écouter les titres de l’artiste"));
 d.append(summary);card.append(d);let loaded=false;
 d.addEventListener("toggle",async()=>{
  if(!d.open||loaded)return;loaded=true;
  const body=node("div",N("Cargando…","Loading…","Chargement…"));d.append(body);
  const token=generation;
  try{
   const res=await fetch("/api/cultural-covers",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"tracks",q:name,collectionId:id}),credentials:"omit",cache:"no-store",referrerPolicy:"no-referrer",signal:AbortSignal.timeout(6500)});
   if(!res.ok)throw Error();const data=await res.json();
   if(token!==generation||!d.isConnected)return;
   const found=(Array.isArray(data.items)?data.items:[]).filter(t=>t.category==="track"&&t.title&&t.artist);
   if(!found.length)throw Error();
   body.replaceChildren();body.append(node("small",N("Fragmentos proporcionados por Apple Music; la disponibilidad depende del catálogo.","Previews provided by Apple Music; availability depends on the catalog.","Extraits fournis par Apple Music ; disponibilité selon le catalogue.")));
   for(const t of found)body.append(trackRow(t));
  }catch{if(token!==generation||!d.isConnected)return;body.textContent=N("Lista no disponible. Consultar el álbum o el artista.","Track list unavailable. Open the album or artist.","Liste indisponible. Consulter l’album ou l’artiste.");loaded=false;d.addEventListener("toggle",()=>{if(!d.open)body.remove()},{once:true})}
 });
}

function url(value){if(!value)return null;try{const u=new URL(value,location.href);return /^https?:$/.test(u.protocol)?u.href:null}catch{return null}}
function classify(row){const t=row.type||"",m=row.medium||"";
 if(["battle","campaign","military-conflict"].includes(m)||["battle","campaign","military-conflict"].includes(t))return "battles";
 if(m==="architecture"||["architecture","plan","building","floorplan","section","elevation"].includes(t))return "plans";
 if(["manuscript","codex","facsimile"].includes(m)||["manuscript","codex","facsimile"].includes(t))return "codices";
 if(["painting","drawing","engraving","installation"].includes(m)||["painting","artwork","drawing","engraving"].includes(t))return "art";
 if(m==="sculpture"||["sculpture","bust","statue","relief"].includes(t))return "sculpture";
 if(["poem","poetry"].includes(m)||["poem","poetry"].includes(t))return "poetry";
 if(["literature"].includes(m)||["book","edition","googlebook","openlibrary"].includes(t))return /\b(poem|poema|sonnet|soneto)\b/.test(norm(row.description))?"poetry":"books";
 if(["album","music"].includes(m)||["album","music","song"].includes(t))return "music";
 if(m==="cinema"||["film","cinema","documentary"].includes(t))return "films";
 if(m==="theatre"||["theatre","opera","ballet"].includes(t))return "stage";

 return null}
function related(row,q){const subject=norm(q).split(" ").filter(x=>x.length>=4);const hay=norm([row.title,row.author,row.entityCanonical,...(row.aliases||[])].join(" "));
 return subject.length>0&&subject.every(x=>hay.split(" ").includes(x))}
function priority(role,groups){
 const has=re=>re.test(role);
 if(has(/\b(architect|arquitect[oa]|architecte)\b/))return ["plans","art","books","images"];
 if(has(/\b(military|militar|general|commander|commandant|marechal|marshal|militaire|dictator|dictateur|strategos|conquistador)\b/))return ["battles","books","codices","images"];
 if(groups.music.length||has(/\b(band|banda|musician|musicien|musico|music group|groupe musical|rock group|cantante|singer|chanteur|composer|compositor|compositeur)\b/))return ["music","stage","images","books"];
 if(has(/\b(poet|poeta|poetisa|poete|poetess)\b/))return ["poetry","books","codices","images"];
 if(has(/\b(writer|author|novelist|escritor|escritora|ecrivain|romancier|philosopher|filosofo|philosophe|historian|historiador|historien)\b/))return ["books","codices","poetry","images"];
 if(has(/\b(sculptor|escultor|escultora|sculpteur)\b/))return ["sculpture","art","images"];
 if(has(/\b(painter|pintor|pintora|peintre|artist|artista|artiste)\b/))return ["art","sculpture","images"];
 if(has(/\b(filmmaker|director de cine|cineasta|realisateur|film director|actor|actress|actriz)\b/))return ["films","stage","images"];
 return [];
}
async function loadBattles(id,token){
 if(!/^Q\d+$/.test(id)||battleId===id)return;
 battleId=id;
 const active=()=>token===generation&&identity===id;
 try{
  const api="https://www.wikidata.org/w/api.php?";
  const get=async(ids,props)=>{const res=await fetch(api+new URLSearchParams({action:"wbgetentities",ids:ids.join("|"),props,languages:[lang(),"en","es","fr"].join("|"),format:"json",origin:"*"}),{signal:AbortSignal.timeout(7000)});if(!res.ok)throw Error();return (await res.json()).entities||{}};
  const owner=(await get([id],"claims"))[id];
  if(!active())return;
  const ids=[...new Set((owner?.claims?.P607||[]).filter(c=>c.rank!=="deprecated").map(c=>c.mainsnak?.datavalue?.value?.id).filter(x=>/^Q\d+$/.test(x||"")))].slice(0,80);
  for(let i=0;i<ids.length;i+=20){
   const batch=await get(ids.slice(i,i+20),"labels|descriptions|sitelinks|claims");if(!active())return;
   for(const qid of ids.slice(i,i+20)){
    const e=batch[qid],label=e?.labels?.[lang()]?.value||e?.labels?.en?.value||e?.labels?.es?.value||e?.labels?.fr?.value;if(!label)continue;
    const site=e.sitelinks?.[lang()+"wiki"]||e.sitelinks?.enwiki||e.sitelinks?.eswiki;
    const href=site?.title?"https://"+site.site.replace(/wiki$/,"")+".wikipedia.org/wiki/"+encodeURIComponent(site.title.replace(/ /g,"_")):"https://www.wikidata.org/wiki/"+qid;
    const value=p=>(e.claims?.[p]||[]).find(c=>c.rank!=="deprecated")?.mainsnak?.datavalue?.value;
    const when=value("P585")||value("P580"),match=when?.time?.match(/^([+-])(\d+)/),year=match&&when.precision>=9?Number(match[2])*(match[1]==="-"?-1:1):null;
    const file=value("P18");battles.push({type:"battle",title:label,href,date:year===null?"":year<0?Math.abs(year)+" "+N("a. C.","BCE","av. J.-C."):String(year),year,source:"Wikidata · "+qid,image:typeof file==="string"?"https://commons.wikimedia.org/wiki/Special:FilePath/"+encodeURIComponent(file)+"?width=480":""});
   }
   battles.sort((a,b)=>(a.year??99999)-(b.year??99999));render();
  }
 }catch{/* External catalogues may be unavailable; preserve sourced search links. */}
}
function loadCovers(authority,role){
 const name=authority?.catalogName||authority?.entityCanonical||authority?.title;
 if(!name||!authority.wikidataId)return;
 const music=/\b(band|banda|musician|musicien|musico|music group|groupe musical|rock group|cantante|singer|chanteur|composer|compositor|songwriter)\b/.test(role);
 const author=/\b(writer|author|novelist|escritor|escritora|ecrivain|romancier|philosopher|filosofo|philosophe|poet|poeta|historian|historiador)\b/.test(role);
 if(!music&&!author)return;
 if(document.getElementById("search-privacy")?.getAttribute("aria-pressed")==="true")return;
 const key=identity+"|"+name+"|"+music;if(key===catalogKey)return;
 catalogController?.abort();catalogKey=key;const c=new AbortController();catalogController=c;const token=generation;
 const timer=setTimeout(()=>c.abort(),6500);
 fetch("/api/cultural-covers",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({q:name,music,author}),signal:c.signal,credentials:"omit",cache:"no-store",referrerPolicy:"no-referrer"}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(d=>{
 if(token!==generation||c.signal.aborted)return;
 const items=Array.isArray(d.items)?d.items:[];
 catalogBooks=items.filter(x=>x.category==="book");catalogAlbums=items.filter(x=>x.category==="album");render();
 }).catch(()=>{}).finally(()=>clearTimeout(timer));
}
function collect(rows,works,query,canonical){
 const groups={books:[],codices:[],music:[],plans:[],films:[],stage:[],art:[],sculpture:[],poetry:[],images:[],battles:[]},seen=new Set();
 function add(r,verified){const key=classify(r),href=url(r.href||r.link);if(!key||!href||!r.title||(!verified&&!related(r,canonical||query)&&!related(r,query)))return;
 if(!verified&&["googlebook","openlibrary"].includes(r.type)&&!(window.VitruviaSourceModel?.acceptsBook(r)))return;
 const id=key+"|"+norm(r.title)+"|"+href;if(seen.has(id)||groups[key].length>=80)return;seen.add(id);
 groups[key].push({title:r.title,href,meta:[r.author,r.date||r.year,r.source].filter(Boolean).join(" · "),plan:url(r.plan),image:url(r.image||r.cover||r.artworkUrl100),verified,collectionId:r.collectionId,artist:r.author||canonical||query});}
 for(const b of catalogBooks)add({type:"book",title:b.title,href:b.url,image:b.image,author:b.author,date:b.year,source:b.source},true);
 for(const a of [...catalogAlbums,...(albumMatches(albumSubject)?albums:[])])add({type:"album",title:a.title,href:a.url,image:a.image,date:String(a.releaseDate||"").slice(0,4),author:a.artist||albumSubject,source:"Apple Music",collectionId:a.collectionId},true);
 for(const w of works.slice().sort((a,b)=>Number(b.notable)-Number(a.notable)||Number(!!b.plan)-Number(!!a.plan)))add(w,true);
 for(const r of rows)add(r,false);
 for(const b of battles)add(b,true);
 for(const p of pictures){const href=url(p.page||p.original),image=url(p.preview||p.original),title=p.name||p.title||p.caption;if(!href||!image||!title)continue;const key=href.replace(/[#?].*$/,"");if(seen.has(key))continue;seen.add(key);groups.images.push({title,href,image,meta:p.credit||p.source||"Wikimedia Commons",verified:true});}
 return groups;
}
function node(tag,txt,cls){const e=document.createElement(tag);if(txt)e.textContent=txt;if(cls)e.className=cls;return e}
function orwellDossier(){
 const q=norm(query);
 if(!/^(?:1984|nineteen eighty four)(?: (?:book|novel|libro|novela|roman|livre|george|orwell|by|de))*$/.test(q)||q==="1984")return null;
 const commons=(file)=>"https://commons.wikimedia.org/wiki/File:"+encodeURIComponent(file.replace(/ /g,"_"));
 const photo=(file)=>"https://commons.wikimedia.org/wiki/Special:FilePath/"+encodeURIComponent(file)+"?width=420";
 const cover=(isbn)=>"https://covers.openlibrary.org/b/isbn/"+isbn+"-M.jpg?default=false";
 const section=node("section",null,"vr-rail-section");section.append(node("h3",N("1984 · Biblioteca multimedia","1984 · Multimedia library","1984 · Bibliothèque multimédia")));
 const group=(heading,items)=>{section.append(node("h3",heading));for(const [title,href,image,meta] of items){const card=node("div",null,"vr-rail-card");if(image){const im=node("img");im.src=image;im.alt=title;im.loading="lazy";im.addEventListener("error",()=>im.remove(),{once:true});card.append(im)}card.append(external(title,href));if(meta)card.append(node("small",meta));section.append(card)}};
 group(N("Leer y consultar","Read and explore","Lire et consulter"),[
 ["Open Library · "+N("Préstamos y ediciones","Loans and editions","Prêts et éditions"),"https://openlibrary.org/search?q=1984+George+Orwell"],
 ["Internet Archive · "+N("Ejemplares digitales","Digital copies","Exemplaires numériques"),"https://archive.org/search?query=1984+George+Orwell"],
 ["Google Books · "+N("Vista previa","Preview","Aperçu"),"https://books.google.com/books?q=1984+George+Orwell"],
 ["The Orwell Foundation","https://www.orwellfoundation.com/the-orwell-foundation/orwell/books-by-orwell/nineteen-eighty-four/"]]);
 group(N("Portadas históricas","Historic covers","Couvertures historiques"),[
 ["1949 · Secker & Warburg",commons("1984 first edition cover.jpg"),photo("1984 first edition cover.jpg")],
 ["1984 · Progress, Moscow",commons("Nineteen Eighty-Four cover Soviet 1984.jpg"),photo("Nineteen Eighty-Four cover Soviet 1984.jpg")],
 [N("Más ediciones y portadas","More editions and covers","Autres éditions et couvertures"),"https://commons.wikimedia.org/wiki/Category:Nineteen_Eighty-Four"]]);
 group(N("Cine y televisión","Film and television","Cinéma et télévision"),[
 ["1953 · Studio One",commons("1984 Norma Crane Eddie Albert Studio One 1953.jpg"),photo("1984 Norma Crane Eddie Albert Studio One 1953.jpg")],
 ["1954 · BBC / Peter Cushing","https://www.bfi.org.uk/features/nineteen-eighty-four-adaptations"],
 ["1956 · Michael Anderson","https://www.bfi.org.uk/features/nineteen-eighty-four-adaptations"],
 ["1984 · Michael Radford","https://www.bfi.org.uk/features/nineteen-eighty-four-adaptations"],
 ["1956 · Drive-in advertisement",commons("Encina Drive-in Ad - 17 October 1956, Santa Cruz, CA.jpg"),photo("Encina Drive-in Ad - 17 October 1956, Santa Cruz, CA.jpg")]]);
 group(N("Manga y cómics","Manga and graphic novels","Mangas et bandes dessinées"),[
 ["2014 · Herder · 1984, el manga","https://encyclopaedia.herdereditorial.com/wiki/Fonte:1984,_el_manga,_2014_1",cover("9788425433375")],
 ["2021 · Fido Nesti","https://www.penguin.co.uk/books/316288/nineteen-eighty-four-by-orwell-george/9780141992358",cover("9780141992358")],
 ["2021 · Xavier Coste","https://editions-sarbacane.com/bd/1984",cover("9782377316588")]]);
 group(N("Autor y personajes","Author and characters","Auteur et personnages"),[
 ["George Orwell · 1943",commons("George Orwell press photo.jpg"),photo("George Orwell press photo.jpg")],
 ["George Orwell · "+N("Galería","Gallery","Galerie"),"https://commons.wikimedia.org/wiki/Category:Portraits_of_George_Orwell"],
 ["Winston Smith · Big Brother",commons("Winston in front of a Big Brother poster (cropped).jpg"),photo("Winston in front of a Big Brother poster (cropped).jpg")],
 ["Winston Smith · Julia · O’Brien · Syme · Parsons · Goldstein","https://en.wikipedia.org/wiki/Nineteen_Eighty-Four"]]);
 group(N("Contexto cultural","Cultural context","Contexte culturel"),[
 ["Newspeak · Doublethink · Big Brother","https://en.wikipedia.org/wiki/Nineteen_Eighty-Four"],
 ["The Orwell Society · Orwell on Screen","https://orwellsociety.com/orwell-on-screen/"],
 ["Google Scholar · Orwell","https://scholar.google.com/scholar?q=George+Orwell+Nineteen+Eighty+Four"]]);return section;
}
function render(){rail.hidden=!query;if(!query){rail.replaceChildren();signature="";return}
 const L=labels[lang()]||labels.en,authority=rows.find(r=>(r.preferredWiki||r.preferredAuthority)&&r.wikidataId);
 const groups=collect(rows,works,query,authority?.entityCanonical||authority?.title);
 const sources=(window.VitruviaSemanticAnswers?.selectEvidence(rows,authority?.entityCanonical||query)||[]).filter(x=>x.strong).map(x=>x.row);
 const primary=authority&&url(authority.link)?authority:sources[0];
 const matchingTracks=albumMatches(trackSubject)?tracks:[];
 const role=norm(authority?.entityDescription||String(authority?.excerpt||"").slice(0,350)||authority?.entityKind);
 const order=priority(role,groups);void loadCovers(authority,role);
 if(order[0]==="battles"&&identity)void loadBattles(identity,generation);
 const poet=/\b(poet|poeta|poetisa|poete|poetess)\b/.test(role);
 const musician=groups.music.length>0||matchingTracks.length>0||/\b(music group|band|banda|musician|musico|cantante|singer|groupe musical|musicien|chanteur|songwriter|cantautor)\b/.test(role);
 const next=JSON.stringify([query,lang(),groups,limits,order,matchingTracks,poet,musician,complete,primary?.title,primary?.image,primary?.entityBirthYear,primary?.entityDeathYear,sources.map(x=>x.link)]);if(next===signature)return;signature=next;
 currentAudio?.pause();currentAudio=null;const oldScroll=rail.scrollTop;rail.replaceChildren(node("h2",L[0],"vr-rail-heading"));
 let count=0;
 const dossier=orwellDossier();if(dossier){rail.append(dossier);count++;}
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
  trackList(section,{artist:name});
  section.append(external(N("Consultar letras · Musixmatch","Find lyrics · Musixmatch","Chercher les paroles · Musixmatch"),searchLink("https://www.google.com/search?","q","site:musixmatch.com "+name)));
  const dedup=new Set();const list=matchingTracks.filter(t=>{const k=norm(t.title);if(!k||dedup.has(k))return false;dedup.add(k);return true}).slice(0,24);
  if(list.length){const details=node("details"),summary=node("summary",N("Listado de canciones","Track list","Liste des titres")+" ("+list.length+")");details.open=false;details.append(summary);for(const t of list)details.append(trackRow(t));section.append(details)}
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
 for(const key of [...new Set([...order,"music","books","codices","poetry","art","sculpture","plans","battles","films","stage","images"])]){
  if(!groups[key].length)continue;const covered=key==="music"||key==="books";const ordered=covered?groups[key].slice().sort((a,b)=>Number(!!b.image)-Number(!!a.image)):groups[key];const unique=covered?ordered.filter((item,i,a)=>a.findIndex(x=>norm(x.title)===norm(item.title))===i):ordered;const limited=unique.slice(0,limits[key]||(covered?8:4));count+=limited.length;
  const section=node("section",null,"vr-rail-section");section.append(node("h3",({books:L[1],battles:N("Batallas y campañas documentadas","Documented battles and campaigns","Batailles et campagnes documentées"),music:N("Discografía y obras musicales","Discography and musical works","Discographie et œuvres musicales"),codices:N("Códices y manuscritos","Codices and manuscripts","Codex et manuscrits"),poetry:N("Poemas","Poems","Poèmes"),art:N("Pinturas y obras de arte","Paintings and artworks","Peintures et œuvres d’art"),sculpture:N("Esculturas y bustos","Sculptures and busts","Sculptures et bustes"),images:N("Imágenes documentales","Documentary images","Images documentaires"),plans:L[3],films:N("Películas y documentales","Films and documentaries","Films et documentaires"),stage:N("Ópera y teatro","Opera and stage works","Opéra et théâtre")})[key]));
  if(covered)section.classList.add("vr-rail-covers");
  for(const item of limited){
   const card=node("div",null,"vr-rail-card"),a=node("a",item.title,"vr-rail-title");a.href=item.href;
   if(new URL(item.href).origin!==location.origin){a.target="_blank";a.rel="noopener noreferrer"}
   if(item.image){const img=node("img");img.src=item.image;img.alt="";img.loading="lazy";img.decoding="async";img.addEventListener("error",()=>img.remove(),{once:true});card.append(img)}
   card.append(a);if(item.meta)card.append(node("small",item.meta));
   if(key==="music"){if(item.collectionId)card.append(external(N("Escuchar en Apple Music","Listen on Apple Music","Écouter sur Apple Music"),item.href));card.append(external("YouTube · "+N("Buscar música","Find music","Chercher la musique"),searchLink("https://www.youtube.com/results?","search_query",item.artist+" "+item.title+" official")));if(item.collectionId)trackList(card,item);else card.append(external(N("Buscar grabaciones","Find recordings","Chercher les enregistrements"),searchLink("https://musicbrainz.org/search?","query",item.artist+" "+item.title)+"&type=recording&method=indexed"))}
   if(item.plan){const p=node("a",lang()==="en"?"Documented plan":lang()==="fr"?"Plan documenté":"Plano documentado");p.href=item.plan;p.target="_blank";p.rel="noopener noreferrer";card.append(p)}
   section.append(card);
  }
  if(limited.length<unique.length){const more=node("button",N("Mostrar 4 más","Show 4 more","Afficher 4 de plus")+" · "+(unique.length-limited.length),"vr-rail-more");more.type="button";more.dataset.nextBatch=key;more.addEventListener("click",()=>{const top=rail.scrollTop;limits[key]=limited.length+4;render();rail.scrollTop=top;rail.querySelector('[data-rail-group="'+key+'"] .vr-rail-more')?.focus({preventScroll:true})});section.append(more)}
  section.dataset.railGroup=key;rail.append(section);
 }
 // Subject-specific works lead, ahead of generic biography and lyric tools.
 const first=rail.querySelector(".vr-rail-heading");let after=first;
 for(const key of order){const section=rail.querySelector('[data-rail-group="'+key+'"]');if(section){after.after(section);after=section}}
 if(order[0]==="battles"&&!groups.battles.length){
 const section=node("section",null,"vr-rail-section");section.append(node("h3",N("Batallas y campañas","Battles and campaigns","Batailles et campagnes")));
 const name=authority?.entityCanonical||authority?.title||query;
 section.append(external(N("Consultar campañas históricas en bibliotecas","Find historical campaigns in libraries","Consulter les campagnes historiques"),searchLink("https://archive.org/search?","query",name+" "+N("batallas","battles","batailles"))));after.after(section);
 }
 if(!count)rail.append(node("p",complete?L[5]:L[4],"vr-rail-status"));
 const further=node("section",null,"vr-rail-section vr-rail-further");further.append(node("h3",N("Ampliar la investigación","Explore further","Approfondir la recherche")));
 const name=authority?.entityCanonical||authority?.title||query;
 for(const [label,href] of [[N("Bibliotheca · buscar obras","Bibliotheca · search works","Bibliotheca · chercher des œuvres"),"vitruvia.html?"+new URLSearchParams({q:name,mode:"site"})],[N("Manuscritos y libros · Internet Archive","Manuscripts and books · Internet Archive","Manuscrits et livres · Internet Archive"),searchLink("https://archive.org/search?","query",name)],[N("Imágenes y objetos · Wikimedia Commons","Images and objects · Wikimedia Commons","Images et objets · Wikimedia Commons"),searchLink("https://commons.wikimedia.org/w/index.php?","search",name)+"&title=Special:MediaSearch&type=image"],["Europeana", "https://www.europeana.eu/en/search?"+new URLSearchParams({query:name})],["Google Scholar",searchLink("https://scholar.google.com/scholar?","q",name)]]){
 const card=node("div",null,"vr-rail-card");card.append(external(label,href));further.append(card)
 }rail.append(further);rail.scrollTop=oldScroll;
}
// Inline visual documentation uses the same attributed results as the related rail.
let inlineFrame=0;
function clearInline(){document.querySelectorAll("#article-body > .vr-inline-documentary").forEach(x=>x.remove());}
function scheduleInline(){
 if(inlineFrame)return;
 inlineFrame=requestAnimationFrame(()=>{inlineFrame=0;paintInline()});
}
function paintInline(){
 const body=document.getElementById("article-body");
 if(!body||!query||document.getElementById("search-privacy")?.getAttribute("aria-pressed")==="true")return;
 if(/^(?:(?:locus|loc\.?)\s*)?(?:[ivx]+|\d+)[.:/]\d+[.:/]\d+$/i.test(query.trim()))return;
 const paragraphs=[...body.children].filter(x=>x.tagName==="P"&&!x.classList.contains("article-note")&&x.textContent.trim().length>=130);
 if(paragraphs.length<2)return;
 const authority=musicAuthority(),seen=new Set(),items=[];
 for(const p of pictures){
  const image=url(p.preview||p.original),source=url(p.page),caption=p.name||p.title||p.caption;
  if(!image||!source||!caption||seen.has(image)||!/^https:\/\/upload\.wikimedia\.org\//i.test(image)||!/^https:\/\/commons\.wikimedia\.org\//i.test(source))continue;
  seen.add(image);items.push({image,source,caption,credit:p.credit||p.source||"Wikimedia Commons"});
  if(items.length===3)break;
 }
 if(!items.length&&authority?.image&&authority?.imageRights&&/^https:\/\/upload\.wikimedia\.org\//i.test(authority.image)){
  const source=url(authority.imageRights);if(source)items.push({image:authority.image,source,caption:authority.title,credit:authority.imageCredit||"Wikipedia / Wikimedia Commons"});
 }
 if(!items.length)return;
 const desired=items.slice(0,Math.min(items.length,Math.max(1,Math.floor(paragraphs.length/3))));
 for(const [i,item] of desired.entries()){
  if([...body.querySelectorAll(".vr-inline-documentary")].some(x=>x.dataset.image===item.image))continue;
  const figure=node("figure",null,"vr-inline-documentary");figure.dataset.image=item.image;
  const a=external("",item.source),img=node("img");img.src=item.image;img.alt=item.caption;img.loading="lazy";img.decoding="async";img.referrerPolicy="no-referrer";
  img.addEventListener("error",()=>{figure.remove();seen.delete(item.image);},{once:true});
  a.append(img);const cap=node("figcaption");cap.append(node("span",item.caption),external(item.credit+" · "+N("Procedencia y licencia","Source and license","Source et licence"),item.source));figure.append(a,cap);
  paragraphs[Math.min(1+i*3,paragraphs.length-1)].after(figure);
 }
}
const articleBody=document.getElementById("article-body");
if(articleBody)new MutationObserver(records=>{if(records.some(r=>[...r.addedNodes].some(n=>n.nodeType===1&&n.tagName==="P")))scheduleInline()}).observe(articleBody,{childList:true});

function start(q){currentAudio?.pause();currentAudio=null;clearInline();catalogController?.abort();catalogKey="";catalogBooks=[];catalogAlbums=[];rail.scrollTop=0;generation++;battles=[];battleId="";query=String(q||"").trim();identity="";rows=[];works=[];albums=[];albumSubject="";tracks=[];trackSubject="";pictures=[];limits={};complete=false;render()}
function results(s){if(!s?.query)return;if(s.query!==query)start(s.query);rows=s.rows||[];complete=!!s.complete;
 const id=rows.find(r=>(r.preferredWiki||r.preferredAuthority)&&r.wikidataId)?.wikidataId||"";
 if(id!==identity){catalogController?.abort();catalogKey="";catalogBooks=[];catalogAlbums=[];generation++;identity=id;works=[];battles=[];battleId=""}render();scheduleInline()}
window.addEventListener("vitruvia:search",e=>start(e.detail?.query));
window.addEventListener("vitruvia:results",e=>results(e.detail));
window.addEventListener("vitruvia:cultural-works",e=>{if(identity&&e.detail?.wikidataId===identity){works=e.detail.works||[];render()}});
window.addEventListener("vitruvia:albums",e=>{const d=e.detail;if(!query||!albumMatches(d?.query)||!Array.isArray(d.albums))return;albumSubject=d.query;albums=d.albums;render()});
window.addEventListener("vitruvia:tracks",e=>{const d=e.detail;if(!query||!albumMatches(d?.query)||!Array.isArray(d.tracks))return;trackSubject=d.query;tracks=d.tracks;render()});
window.addEventListener("vitruvia:documentary-images",e=>{const d=e.detail;if(!query||norm(d?.query)!==norm(query)||!Array.isArray(d.items))return;pictures=d.items;render();scheduleInline()});
// Continue in small batches as the reader approaches the end of the rail.
let batchFrame=0;
rail.addEventListener("scroll",()=>{
 if(batchFrame||rail.hidden||innerWidth<1100)return;
 batchFrame=requestAnimationFrame(()=>{
  batchFrame=0;
  if(rail.scrollHeight-rail.clientHeight-rail.scrollTop>180)return;
  const more=rail.querySelector("button[data-next-batch]");
  if(!more)return;
  const key=more.dataset.nextBatch,top=rail.scrollTop;
  limits[key]=(limits[key]||4)+4;render();rail.scrollTop=top;
 });
},{passive:true});
window.addEventListener("vitruvia:clear",()=>start(""));
new MutationObserver(render).observe(document.documentElement,{attributes:true,attributeFilter:["lang"]});
window.VitruviaTopicRail={classify,collect,priority};
if(window.VitruviaSearchSnapshot?.query)results(window.VitruviaSearchSnapshot);
})();