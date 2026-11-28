/* VITRUVIA · comprensión de la consulta en la página de resultados.
   1. Corrige errores de tipeo: vuelve a buscar con la forma corregida y ofrece volver a la original.
   2. Responde preguntas con un dato verificable (p. ej., ganador de un torneo) citando Wikidata.
   3. Ficha de persona o grupo en la columna derecha: reseña, nacimiento, muerte, estilos o géneros,
      obras una debajo de la otra y enlaces para comprar libros o escuchar música.
   No se muestran retratos de personas reales. */
(()=>{
"use strict";
const $=id=>document.getElementById(id);
const lang=()=>["en","fr"].includes(document.documentElement.lang)?document.documentElement.lang:"es";
const T=(es,en,fr)=>lang()==="en"?en:lang()==="fr"?fr:es;
const el=(t,c,v)=>{const x=document.createElement(t);if(c)x.className=c;if(v!=null)x.textContent=String(v);return x};
const a=(text,url)=>{const x=el("a",null,text);x.href=url;x.target="_blank";x.rel="noopener noreferrer";return x};
let serial=0,skipCorrectionFor="",originalBeforeCorrection="",current=null;
const MONTHS={es:["ene","feb","mar","abr","may","jun","jul","ago","sep","oct","nov","dic"],en:["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"],fr:["janv","févr","mars","avr","mai","juin","juil","août","sept","oct","nov","déc"]};
function fmt(d){if(!d)return"";if(d.precision<11)return d.year.replace(/^-(\d+)/,"$1 a. C.");const [y,m,dd]=d.iso.replace(/^-/,"").split("-");return (+dd)+" "+MONTHS[lang()][+m-1]+" "+(d.iso.startsWith("-")?y+" a. C.":y)}
function css(){if($("vitruvia-entity-style"))return;const s=el("style");s.id="vitruvia-entity-style";s.textContent=`
.vu-banner{margin:0 0 14px;font:14px/1.5 Arial,Helvetica,sans-serif;color:inherit;opacity:.92}.vu-banner button{background:none;border:0;color:#8ab4f8;cursor:pointer;font:inherit;padding:0;text-decoration:underline}
.vu-senses{font:13.5px/1.9 Arial,Helvetica,sans-serif;margin:0 0 14px;opacity:.95}.vu-sense{margin:0 6px 4px 0;border:1px solid rgba(150,140,120,.6);background:transparent;color:inherit;border-radius:999px;padding:3px 11px;cursor:pointer;font:12.5px Arial,sans-serif}.vu-answer{border:1px solid rgba(201,168,76,.55);border-radius:12px;padding:16px 18px;margin:0 0 18px;font:14px/1.5 Arial,Helvetica,sans-serif}
.vu-answer .k{font:600 11px/1.4 Arial,sans-serif;letter-spacing:.12em;text-transform:uppercase;opacity:.7}.vu-answer .v{font:400 26px/1.25 Georgia,"Times New Roman",serif;margin:4px 0 6px}.vu-answer small{opacity:.75}
.vu-card{border:1px solid rgba(150,140,120,.45);border-radius:14px;padding:18px 18px 14px;margin:0 0 18px;font:14px/1.55 Arial,Helvetica,sans-serif}
.vu-card h2{font:400 30px/1.12 Georgia,"Times New Roman",serif;margin:0 0 4px}.vu-card .vu-desc{font-size:15px;opacity:.9;margin:0 0 10px}
.vu-card dl{display:grid;grid-template-columns:max-content 1fr;gap:4px 12px;margin:10px 0}.vu-card dt{font-weight:700;opacity:.8}.vu-card dd{margin:0}
.vu-card h3{font:600 11px/1.4 Arial,sans-serif;letter-spacing:.14em;text-transform:uppercase;margin:16px 0 8px;opacity:.75}
.vu-work{border-top:1px solid rgba(150,140,120,.3);padding:9px 0}.vu-work strong{display:block;font:400 17px/1.3 Georgia,serif}.vu-work p{margin:2px 0 4px;opacity:.85}
.vu-links{display:flex;flex-wrap:wrap;gap:6px 12px;font-size:13px}.vu-links a{text-decoration:underline;text-underline-offset:3px}
.vu-src{font-size:11px;opacity:.65;margin-top:12px}.vu-year{opacity:.7;font:600 13px Arial,sans-serif}.vu-fold summary{cursor:pointer;font:600 12px/1.5 Arial,sans-serif;letter-spacing:.08em;text-transform:uppercase;opacity:.8;margin:12px 0 6px}.vu-more{margin:8px 0;border:1px solid rgba(150,140,120,.6);background:transparent;color:inherit;border-radius:999px;padding:7px 14px;cursor:pointer}`;document.head.append(s)}
function ensureHosts(){
 css();const list=$("result-list");if(!list)return{};
 let top=$("vitruvia-understanding");if(!top){top=el("div");top.id="vitruvia-understanding";list.before(top)}
 return{top};
}
function shopLinks(kind,name){
 const q=encodeURIComponent(name);
 if(kind==="music")return[["Spotify","https://open.spotify.com/search/"+q],["Apple Music","https://music.apple.com/search?term="+q],["YouTube Music","https://music.youtube.com/search?q="+q],["Bandcamp","https://bandcamp.com/search?q="+q],["Discos y vinilos · Discogs","https://www.discogs.com/search/?q="+q+"&type=all"]];
 const books=[["Amazon","https://www.amazon.com/s?k="+q+"&i=stripbooks"],["Google Books","https://www.google.com/search?tbm=bks&q="+q],["Bookshop.org","https://bookshop.org/search?keywords="+q],["Casa del Libro","https://www.casadellibro.com/?q="+q],["IberLibro (usados)","https://www.iberlibro.com/servlet/SearchResults?kn="+q]];
 return books;
}
function classify(f){
 const occ=(f.occupations||[]).map(x=>x.label.toLowerCase()).join(" ")+" "+(f.description||"").toLowerCase();
 if(f.kind==="band"||/cantante|músic|music|compositor|composer|singer|rapper|banda|guitarr|pianist|cantautor/.test(occ))return"music";
 if(/arquitect|architect|urbanist|ingenier/.test(occ))return"architect";
 if(/escritor|poeta|novelist|writer|author|ensayist|filósof|philosoph|historiador|dramaturg/.test(occ))return"author";
 if(/director de cine|cineasta|realizador|film director|filmmaker|réalisat/.test(occ))return"film";
 if(/pintor|painter|escultor|sculptor|artist/.test(occ))return"artist";
 return"person";
}

function actions(w,artist){
 const q=encodeURIComponent((w.kind==="album"||w.kind==="song"||w.kind==="book"||w.kind==="film"?artist+" ":"")+w.label);
 const L=[];const add=(t,u)=>L.push([t,u]);
 if(w.kind==="album"){add("Spotify","https://open.spotify.com/search/"+q);add("Apple Music","https://music.apple.com/search?term="+q);add("YouTube Music","https://music.youtube.com/search?q="+q);add(T("CD y vinilo · Discogs","CD & vinyl · Discogs","CD et vinyle · Discogs"),"https://www.discogs.com/search/?q="+q+"&type=release")}
 else if(w.kind==="song"){add("Spotify","https://open.spotify.com/search/"+q);add("YouTube","https://www.youtube.com/results?search_query="+q)}
 else if(w.kind==="book"){add("Amazon","https://www.amazon.com/s?k="+q+"&i=stripbooks");add("Casa del Libro","https://www.casadellibro.com/?q="+q);add("Google Books","https://www.google.com/search?tbm=bks&q="+q);
  if(+w.year&&+w.year<1930){add(T("Descarga libre · Internet Archive","Free download · Internet Archive","Téléchargement libre · Internet Archive"),"https://archive.org/search?query="+q+"&and[]=mediatype%3A%22texts%22");add("Project Gutenberg","https://www.gutenberg.org/ebooks/search/?query="+q)}}
 else if(w.kind==="film"){add(T("Dónde verla · JustWatch","Where to watch · JustWatch","Où la voir · JustWatch"),"https://www.justwatch.com/es/buscar?q="+encodeURIComponent(w.label));add("Amazon","https://www.amazon.com/s?k="+q+"&i=movies-tv")}
 else if(w.kind==="painting"){add("Google Arts & Culture","https://artsandculture.google.com/search?q="+encodeURIComponent(w.label));add("Commons","https://commons.wikimedia.org/w/index.php?search="+encodeURIComponent(w.label))}
 else if(w.kind==="building"){if(w.lat!=null)add(T("Mapa","Map","Carte"),"https://www.openstreetmap.org/?mlat="+w.lat+"&mlon="+w.lon+"#map=16/"+w.lat+"/"+w.lon);add(T("Planos y fotos · Commons","Plans and photos · Commons","Plans et photos · Commons"),"https://commons.wikimedia.org/w/index.php?search="+encodeURIComponent(w.label))}
 else add(T("Buscar","Search","Rechercher"),"https://www.google.com/search?q="+q);
 return L;
}
const HEAD={album:["Discografía · álbumes por fecha","Discography · albums by date","Discographie · albums par date"],song:["Canciones por fecha","Songs by date","Chansons par date"],film:["Filmografía por fecha","Filmography by date","Filmographie par date"],book:["Libros y obras escritas por fecha","Books and writings by date","Livres et écrits par date"],painting:["Pinturas y obras por fecha","Paintings and works by date","Peintures et œuvres par date"],building:["Edificios y proyectos por fecha","Buildings and projects by date","Bâtiments et projets par date"],work:["Obras por fecha","Works by date","Œuvres par date"]};
async function renderWorks(box,f,kind){
 const all=await window.VitruviaUnderstand.works(f.qid,lang()).catch(()=>[]);
 box.replaceChildren();
 const prefer=kind==="music"?["album","song"]:kind==="architect"?["building","work"]:kind==="author"?["book","work"]:kind==="artist"?["painting","work"]:kind==="film"?["film"]:["album","film","book","painting","building","work"];
 let main=null;for(const k of prefer){const n=all.filter(w=>w.kind===k);if(n.length){main=k;break}}
 let list=main?all.filter(w=>w.kind===main):[];
 // Escritores con pocas obras en Wikidata: libros por fecha de primera publicación desde Open Library, con tapa.
 if(kind==="author"&&(main!=="book"||list.length<5)){const ol=await window.VitruviaUnderstand.olBooks(f.label).catch(()=>[]);
  if(ol.length>list.length){list=ol;main="book"}}
 if(!list.length&&f.works?.length){list=f.works.map(w=>({label:w.label,description:w.description,kind:kind==="architect"?"building":kind==="music"?"album":kind==="author"?"book":"work",article:w.wiki?"https://"+lang()+".wikipedia.org/wiki/"+encodeURIComponent(w.wiki.replace(/ /g,"_")):""}));main=list[0].kind}
 if(!list.length){box.append(el("p","vu-src",T("Wikidata no registra obras atribuidas a esta persona.","Wikidata records no works attributed to this person.","Wikidata n’enregistre aucune œuvre attribuée.")));return}
 const h=HEAD[main]||HEAD.work;box.append(el("h3",null,T(...h)+" · "+list.length));
 const draw=n=>{box.querySelectorAll(".vu-work,.vu-more").forEach(x=>x.remove());
  for(const w of list.slice(0,n)){const item=el("div","vu-work");const info=el("div");
   const showCover=w.kind!=="album"&&w.kind!=="song"; // las portadas de discos suelen ser retratos del artista: no se muestran
   if(showCover){const img=el("img","vu-cover");img.alt=T("Tapa o imagen de ","Cover or image of ","Couverture ou image de ")+w.label;img.loading="lazy";img.decoding="async";
    img.addEventListener("error",()=>{img.remove();item.classList.add("no-cover")});
    if(w.image)img.src=w.image;else if(w.kind==="book"){item.classList.add("no-cover");window.VitruviaUnderstand.olCover(w.label,f.label).then(c=>{if(c?.cover){img.src=c.cover;item.classList.remove("no-cover");item.prepend(img)}}).catch(()=>{})}
    if(w.image)item.append(img)}else item.classList.add("no-cover");
   const title=el("strong");if(w.year)title.append(el("span","vu-year",w.year.replace(/^-(\d+)/,"$1 a. C.")+" · "));title.append(w.label);info.append(title);
   const meta=[w.description,w.collection].filter(Boolean).join(" · ");if(meta)info.append(el("p",null,meta));
   const ln=el("p","vu-links");if(w.article)ln.append(a(w.source==="Open Library"?T("Ficha · Open Library ↗","Record · Open Library ↗","Notice · Open Library ↗"):T("Reseña · Wikipedia ↗","Overview · Wikipedia ↗","Présentation · Wikipédia ↗"),w.article));
   for(const [t,u] of actions(w,f.label))ln.append(a(t+" ↗",u));info.append(ln);item.append(info);box.append(item)}
  if(list.length>n){const more=el("button","vu-more",T("Ver todas (","Show all (","Tout afficher (")+list.length+")");more.type="button";more.addEventListener("click",()=>draw(list.length));box.append(more)}};
 draw(12);
 // Si el dossier de catálogos ya muestra libros o álbumes con portada, la cronología de Wikidata queda plegada
 // para no repetir la misma lista dos veces en la columna.
 // Lo mismo con los edificios cuando el panel de arquitectura ya los lista con foto y planta.
 if(["book","album","building"].includes(main)){const panel=document.getElementById("vitruvia-context");let done=false;
  const fold=()=>{if(done||!panel||!box.isConnected)return;
   const ready=main==="building"?panel.querySelector(".architecture-built-list .architecture-work-item"):panel.querySelector(".web-dossier .web-dossier-cover");if(!ready)return;done=true;
   const det=el("details","vu-fold");const sum=el("summary",null,T("Cronología completa según Wikidata · ","Full chronology from Wikidata · ","Chronologie complète selon Wikidata · ")+list.length);det.append(sum);
   while(box.firstChild)det.append(box.firstChild);box.append(det);det.querySelector("h3")?.remove()};
  fold();if(panel){const mo=new MutationObserver(fold);mo.observe(panel,{childList:true,subtree:true});setTimeout(()=>mo.disconnect(),15000)}}
 const others=[...new Set(all.map(w=>w.kind))].filter(k=>k!==main&&k!=="song"&&HEAD[k]);
 if(others.length){const o=el("p","vu-src",T("También hay en Wikidata: ","Also in Wikidata: ","Aussi dans Wikidata : ")+others.map(k=>T(...HEAD[k]).split(" · ")[0].toLowerCase()+" ("+all.filter(w=>w.kind===k).length+")").join(", "));box.append(o)}
}
async function renderCard(r){
 const f=r.entity;if(f){window.VitruviaCurrentEntity={qid:f.qid,label:f.label,description:f.description,query:r.original,corrected:r.corrected,wiki:f.wiki,wikiLang:f.wikiLang,kind:f.kind};window.dispatchEvent(new CustomEvent("vitruvia:entity",{detail:window.VitruviaCurrentEntity}))}
 if(!f||!["person","band"].includes(f.kind))return;
 // Entidad identificada (Wikidata): los demás paneles la usan para no confundir homónimos (p. ej., Madonna y la Virgen María).
 window.VitruviaCurrentEntity={qid:f.qid,label:f.label,description:f.description,query:r.original,corrected:r.corrected,wiki:f.wiki,wikiLang:f.wikiLang,kind:f.kind};
 window.dispatchEvent(new CustomEvent("vitruvia:entity",{detail:window.VitruviaCurrentEntity}));
 const panel=$("vitruvia-context");if(!panel)return;
 const kind=classify(f);
 const card=el("section","vu-card");card.id="vitruvia-entity-card";card.setAttribute("aria-label",T("Ficha de ","Profile of ","Fiche de ")+f.label);
 card.append(el("h2",null,f.label));if(f.description)card.append(el("p","vu-desc",f.description));
 const dl=el("dl");const row=(k,v)=>{if(!v)return;dl.append(el("dt",null,k),el("dd",null,v))};
 if(f.kind==="person"){
  row(T("Nacimiento","Born","Naissance"),[fmt(f.birth),f.birthPlace?.label].filter(Boolean).join(", "));
  row(T("Muerte","Died","Décès"),[fmt(f.death),f.deathPlace?.label].filter(Boolean).join(", "));
 }else row(T("Formación","Formed","Formation"),fmt(f.founded));
 row(T("Ocupación","Occupation","Profession"),(f.occupations||[]).slice(0,4).map(x=>x.label).join(", "));
 row(T("Estilo o movimiento","Style or movement","Style ou mouvement"),(f.movements||[]).slice(0,4).map(x=>x.label).join(", "));
 row(T("Géneros","Genres","Genres"),(f.genres||[]).slice(0,5).map(x=>x.label).join(", "));
 if(f.members?.length)row(T("Integrantes","Members","Membres"),f.members.slice(0,6).map(x=>x.label).join(", "));
 card.append(dl);
 const sm=f.wiki?await window.VitruviaUnderstand.summary(f.wiki,f.wikiLang).catch(()=>null):null;
 if(sm?.extract){card.append(el("h3",null,T("Reseña","Overview","Présentation")));card.append(el("p",null,sm.extract.length>700?sm.extract.slice(0,700).replace(/\s\S*$/,"")+"…":sm.extract));
  const l=el("p","vu-links");l.append(a(T("Leer en Wikipedia ↗","Read on Wikipedia ↗","Lire sur Wikipédia ↗"),"https://"+f.wikiLang+".wikipedia.org/wiki/"+encodeURIComponent(f.wiki.replace(/ /g,"_"))));card.append(l)}
 // Obras en orden cronológico (Wikidata): álbumes, películas, libros, cuadros o edificios según la persona.
 const worksBox=el("div","vu-works");worksBox.append(el("p","vu-src",T("Buscando obras…","Looking for works…","Recherche des œuvres…")));card.append(worksBox);
 if(window.VitruviaCulturalWorks&&["music","author","architect","artist","film"].includes(kind))worksBox.remove();
 else renderWorks(worksBox,f,kind);
 card.append(el("h3",null,kind==="music"?T("Escuchar y comprar música","Listen and buy music","Écouter et acheter"):T("Comprar libros","Buy books","Acheter des livres")));
 const shop=el("p","vu-links");for(const [t,u] of shopLinks(kind==="music"?"music":"books",f.label))shop.append(a(t+" ↗",u));card.append(shop);
 card.append(el("p","vu-src",T("Datos: Wikidata (","Data: Wikidata (","Données : Wikidata (")+f.qid+T(") y Wikipedia. Enlaces de compra: búsquedas en cada tienda, sin afiliación.",") and Wikipedia. Shop links are store searches, without affiliation.",") et Wikipédia. Liens d’achat : recherches dans chaque boutique, sans affiliation.")));
 current={qid:f.qid,card};place();
}
function place(){
 const panel=$("vitruvia-context");if(!panel||!current)return;
 if(!panel.contains(current.card)){const catalogue=panel.querySelector(".cultural-dossier");if(catalogue)catalogue.after(current.card);else panel.prepend(current.card)}panel.hidden=false;
}
async function onSearch(query){
 const me=++serial;current=null;window.VitruviaCurrentEntity=null;$("vitruvia-entity-card")?.remove();const hosts=ensureHosts();if(hosts.top)hosts.top.replaceChildren();
 if(!window.VitruviaUnderstand||!query||query.length<2||window.VitruviaQuestionIntent?.isBroadQuestion(query))return;
 if(/^(?:vitr|[ivx]+\.\d|\d+\.\d|f\.|fol)/i.test(query.trim()))return; // locus o folio: lo resuelve el índice propio
 const r=await Promise.race([window.VitruviaUnderstand.resolve(query,lang()),new Promise(res=>setTimeout(()=>res(null),15000))]).catch(()=>null);
 if(me!==serial||!r)return;
 const top=ensureHosts().top;
 // 1. Corrección automática de tipeo (una sola vez por consulta).
 if(r.corrected&&skipCorrectionFor!==query){
  skipCorrectionFor=r.corrected;originalBeforeCorrection=query;
  const input=$("query"),form=$("search-form");if(input&&form){input.value=r.question?query.replace(new RegExp(r.subject.replace(/[.*+?^${}()|[\]\\]/g,"\\$&"),"i"),r.corrected):r.corrected;form.requestSubmit();return}
 }
 if(originalBeforeCorrection&&skipCorrectionFor&&query!==originalBeforeCorrection){
  const b=el("p","vu-banner");b.append(T("Se muestran resultados de «","Showing results for «","Résultats pour «")+query+"». ");
  const back=el("button",null,T("Buscar en cambio «","Search instead for «","Rechercher plutôt «")+originalBeforeCorrection+"»");back.type="button";
  const orig=originalBeforeCorrection;back.addEventListener("click",()=>{skipCorrectionFor=orig;originalBeforeCorrection="";$("query").value=orig;$("search-form").requestSubmit()});
  b.append(back);top.append(b);originalBeforeCorrection="";
 }
 // 2. Respuesta directa a la pregunta.
 if(r.answer){
  const box=el("section","vu-answer");box.setAttribute("aria-label",T("Respuesta","Answer","Réponse"));
  box.append(el("div","k",(r.entity?.label||r.subject)+" · "+r.answer.label));
  if(r.answer.values.length){box.append(el("div","v",r.answer.values.map(v=>v.label).join(", ")))}
  else box.append(el("p",null,T("Wikidata todavía no registra este dato para «","Wikidata does not yet record this fact for «","Wikidata n’enregistre pas encore cette donnée pour «")+(r.entity?.label||r.subject)+T("». Consulta el artículo enciclopédico y las noticias recientes.","». Check the encyclopedia article and recent news.","». Consultez l’article et l’actualité récente.")));
  const s=el("small");s.append(T("Fuente: ","Source: ","Source : "),a("Wikidata "+r.entity.qid,r.answer.source));
  if(r.entity?.wiki){s.append(" · ",a("Wikipedia","https://"+r.entity.wikiLang+".wikipedia.org/wiki/"+encodeURIComponent(r.entity.wiki.replace(/ /g,"_"))))}
  box.append(s);top.append(box);
 }
 // 3. Una sola acepción a la vez: se indica cuál se muestra y se ofrecen las demás aparte.
 if(r.entity&&r.senses?.length){
  const sb=el("p","vu-senses");sb.append(T("Se muestra: ","Showing: ","Affiché : "));sb.append(el("strong",null,r.entity.label+(r.entity.description?" ("+r.entity.description+")":"")));
  sb.append(T(". ¿Buscabas otra acepción? ",". Looking for something else? ",". Autre sens ? "));
  r.senses.forEach((x,i)=>{const b=el("button","vu-sense",x.label+" · "+x.description);b.type="button";
   b.addEventListener("click",()=>{try{const m=JSON.parse(sessionStorage.getItem("vitruvia-sense")||"{}");m[window.VitruviaUnderstand.fold(r.subject)]=x.id;sessionStorage.setItem("vitruvia-sense",JSON.stringify(m))}catch{};skipCorrectionFor=query;$("query").value=query;$("search-form").requestSubmit()});
   sb.append(b)});
  top.append(sb);
 }
 // 4. Ficha de persona o grupo musical.
 await renderCard(r);
}
window.addEventListener("vitruvia:search",e=>onSearch(e.detail?.query||""));
// Corrección general: si la búsqueda no da resultados (o casi), se prueba la forma corregida de cualquier palabra.
const triedFallback=new Set();
window.addEventListener("vitruvia:results",async e=>{setTimeout(place,0);
 const q=String(e.detail?.query||"").trim(),n=(e.detail?.rows||[]).length;
 if(!q||window.VitruviaQuestionIntent?.isBroadQuestion(q)||n>2||triedFallback.has(q)||skipCorrectionFor===q||!window.VitruviaUnderstand)return;triedFallback.add(q);
 // A sparse early result batch must not replace a still-resolving proper
 // name with a dictionary word (Radiohed → Radio → an unrelated article).
 if(window.VitruviaEntityResolver){
  const identity=await window.VitruviaEntityResolver.resolve(q,lang()).catch(()=>null);
  if(identity||String($("query")?.value||"").trim()!==q)return;
 }
 const U=window.VitruviaUnderstand;
 let fix=(await U.bestTitle(q,lang()).catch(()=>null))?.corrected||null;
 if(!fix)fix=U.localCorrect(q)||await U.generalCorrect(q).catch(()=>null);
 if(!fix||U.fold(fix)===U.fold(q))return;
 if(String($("query")?.value||"").trim()!==q)return;
 // Without a resolved identity, offer the proposed word instead of silently
 // switching the visitor to a different subject.
 const top=ensureHosts().top;if(!top)return;
 const suggestion=el("p","vu-banner"),button=el("button",null,T("¿Quisiste decir «","Did you mean “","Vouliez-vous dire « ")+fix+T("»?","”?"," » ?"));button.type="button";
 button.addEventListener("click",()=>{skipCorrectionFor=fix;originalBeforeCorrection=q;$("query").value=fix;$("search-form").requestSubmit()});
 suggestion.append(button);top.append(suggestion);
});
window.addEventListener("vitruvia:clear",()=>{serial++;current=null;$("vitruvia-entity-card")?.remove();$("vitruvia-understanding")?.replaceChildren()});
document.addEventListener("DOMContentLoaded",()=>{const panel=$("vitruvia-context");if(panel)new MutationObserver(()=>{if(current&&!panel.contains(current.card))setTimeout(place,0)}).observe(panel,{childList:true})});
})();
