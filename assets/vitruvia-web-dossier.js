/* VITRUVIA WEB DOSSIER
   Domain-organized evidence from Open Library, Apple iTunes catalogue and indexed results.
   Does not claim to index the entire web or fabricate works, descriptions or shop inventory.
*/
(()=>{
'use strict';
const normalized=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const language=()=>['en','fr'].includes(document.documentElement.lang)?document.documentElement.lang:'es';
const L=(es,en,fr)=>language()==='en'?en:language()==='fr'?fr:es;
const el=(t,c,v)=>{const x=document.createElement(t);if(c)x.className=c;if(v!==undefined)x.textContent=String(v);return x};
const link=(value,url)=>{const a=el('a',null,value);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a};
const remember=new Map();
async function getJSON(url){
 if(!/^https:\/\//.test(url))return null;
 const control=new AbortController();
 const timeout=setTimeout(()=>control.abort(),6500);
 try{const res=await fetch(url,{signal:control.signal,headers:{Accept:'application/json'}});if(!res.ok)throw Error('HTTP '+res.status);return await res.json()}
 finally{clearTimeout(timeout)}
}
function cached(url){
 if(!remember.has(url))remember.set(url,getJSON(url).catch(()=>null));
 return remember.get(url);
}
function isAbout(subject,title){
 const a=normalized(subject).split(' ').filter(x=>x.length>2&&!['richard','marcus','jose','joseph','saint','santo','santa'].includes(x));
 const b=normalized(title).split(' ');
 const significant=a.filter(x=>x.length>=4);
 return significant.length?significant.some(x=>b.includes(x)):normalized(title).includes(normalized(subject));
}
function identity(query,rows){
 // Si la consulta ya fue identificada en Wikidata (ficha de persona), esa entidad manda sobre las coincidencias de texto.
 const ce=window.VitruviaCurrentEntity;
 if(ce&&[ce.query,ce.corrected,ce.label].some(x=>x&&normalized(x)===normalized(query)))
  return{type:'wikipedia',title:ce.label,entityCanonical:ce.label,entityDescription:ce.description,entityKind:ce.kind,preferredWiki:true,wikidataId:ce.qid,link:ce.wiki?'https://'+(ce.wikiLang||'es')+'.wikipedia.org/wiki/'+encodeURIComponent(ce.wiki.replace(/ /g,'_')):''};
 const plan=window.VitruviaSemanticQuery?.plan(query);
 const terms=(plan?.terms||normalized(query).split(' ')).filter(x=>x.length>2);
 const identities=rows.filter(r=>r.type==='wikipedia'&&r.link&&(
  r.preferredWiki||r.pageid||r.wikidataId
 ));
 const matches=identities.map(x=>{
  const title=normalized(x.title||'');
  const parts=title.split(' ');
  const overlap=terms.filter(t=>parts.includes(t)||parts.some(p=>t.length>=5&&p.length>=5&&(
   t===p||p.startsWith(t)||t.startsWith(p)))).length;
  const exact=title===normalized(query)||title===normalized(plan?.subject||query);
  return{x,score:Number(!!x.preferredWiki)*1000+(exact?250:0)+overlap*60};
 }).sort((a,b)=>b.score-a.score);
 const first=matches[0];
 if(!first||first.score<75||(!first.x.preferredWiki&&first.score<120))return null;
 return first.x;
}
function topicType(query,rows){
 const person=identity(query,rows);
 const desc=normalized(person?.entityDescription||person?.excerpt||person?.fullExtract?.slice(0,350)||'');
 const personName=String(person?.catalogName||person?.entityCanonical||person?.title||'').replace(/\s*\([^)]*\)\s*$/,'').trim();
 const q=normalized(query);
 if(person){
  if(['music-group','band','musical-group'].includes(person.entityKind))return{kind:'music',name:personName,person};
  // A literary title is a WORK, not the writer mentioned in its description.
  const literary=/\b(novel|novella|book|books|poem|epic|epopeya|poema|poes(i|í)a|novela|libro|tragedia|comedia|play|drama|literary work|obra literaria|texto literario|treatise|tratado|cuento|relato)\b/i;
  const title=normalized(person.title||person.entityCanonical||'');
  if(literary.test(desc)&&(title===q||normalized(person.entityCanonical||'')===q)&&
    !/\b(writer|author|poet|poeta|escritor|escritora|novelist|singer|cantante|musician|musico|arquitecto|architect)\b/.test(desc.slice(0,75))){
   return{kind:'literary-work',name:personName,person};
  }
  // Classify a documented musical work before creator roles.
  if(person.entityKind!=='person'&&person.entityKind!=='band'&&!/\b(?:singer|songwriter|cantante|cantautor|musician|musico|composer|compositor|band|banda)\b/.test(desc.split(/\b(?:by|de|par)\b/)[0])){
   if(/\b(album|album musical|studio album|live album|disco de|soundtrack album)\b/.test(desc))return{kind:'album-work',name:personName,person};
   if(/\b(song|single|cancion|chanson)\b/.test(desc))return{kind:'song-work',name:personName,person};
  }
  // For people with several professions, the first documented role leads.
  const roles=[
   {kind:'music',pattern:/\b(singer|musician|composer|vocalist|cantante|musico|musica|compositor|compositora|rapero|rapper|band|grupo musical|banda|rock band|cantautor|pianista|guitarrista|interprete|musicien|musicienne|chanteur|chanteuse|compositeur|compositrice|groupe musical|groupe de rock|orchestra|orquesta|orchestre|pianist|guitarist|conductor)\b/},
   {kind:'visual',pattern:/\b(painter|sculptor|photographer|illustrator|artist|pintor|pintora|escultor|escultora|fotografo|fotografa|ilustrador|ilustradora|artista visual|peintre|sculpteur|photographe)\b/},
   {kind:'cinema',pattern:/\b(film director|filmmaker|cinematographer|director de cine|directora de cine|cineasta|realisateur|realisatrice|acteur|actrice|actor|actriz)\b/},
   {kind:'architect',pattern:/\b(architect|arquitecto|arquitecta|urbanista|engineer|ingeniero|ingeniera)\b/},
   {kind:'author',pattern:/\b(writer|author|poet|poeta|escritor|escritora|novelist|filosofo|philosopher|humanist|historiador|historian|dramaturgo|playwright)\b/}
  ].map(role=>({...role,position:desc.search(role.pattern)})).filter(role=>role.position>=0).sort((a,b)=>a.position-b.position);
  if(roles[0])return {kind:roles[0].kind,name:personName,person};
 }
 if(/\b(arquitectura|arquitectos|arquitectas|architects|architecture|architettura)\b/.test(q))
  return{kind:'architecture',name:query,person};
 if(/\b(cantante|cantantes|musicos|bandas|albums|albumes|discos|musica|music|singers|musicians)\b/.test(q))
  return{kind:'music-topic',name:query,person};
 if(/\b(escritor|escritora|poeta|poetas|autores|libros|books|literatura|writers|poets|authors)\b/.test(q))
  return{kind:'literature',name:query,person};
 return{kind:'general',name:person?.title||query,person};
}
function header(root,text){
 const h=el('h4','context-section-title',text);root.append(h);return h;
}
function info(root,text){root.append(el('p','context-note',text))}
function card(root,title,href,description,cover,metadata,cta){
 const item=el('article','web-dossier-card');
 const body=el('div','web-dossier-card-body');
 if(cover&&/^https:\/\//.test(cover)){
  const a=link('',href);a.className='web-dossier-cover-link';
  const image=el('img','web-dossier-cover');image.src=cover;image.alt=title;
  image.loading='lazy';image.decoding='async';image.addEventListener('error',()=>a.remove());
  a.append(image);item.append(a);
 }
 body.append(link(title,href));
 if(metadata)body.append(el('p','web-dossier-meta',metadata));
 if(description)body.append(el('p','web-dossier-description',description));
 body.append(link(cta||L('Consultar ficha y disponibilidad ↗','View record and availability ↗','Consulter la notice et la disponibilité ↗'),href));
 item.append(body);root.append(item);return item;
}
function catalogOrder(section,cards,compare,stack){
 const control=el('label','cultural-order',L('Ordenar por','Sort by','Trier par'));
 const select=el('select');select.setAttribute('aria-label',L('Orden del catálogo','Catalogue order','Ordre du catalogue'));
 for(const [value,text] of [['year',L('Más antiguos primero','Oldest first','Plus anciens d’abord')],['importance',L('Importancia documental','Documentary prominence','Importance documentaire')]]){const option=el('option',null,text);option.value=value;select.append(option)}
 select.addEventListener('change',()=>{for(const entry of [...cards].sort((a,b)=>compare(a.record,b.record,select.value)))stack.append(entry.item)});
 control.append(select);section.insertBefore(control,stack);return select;
}
function libraryAuthor(name){
 const url='https://openlibrary.org/search.json?'+new URLSearchParams({
  author:name,limit:'70',fields:'key,title,author_name,first_publish_year,edition_count,cover_i,first_sentence,publisher,isbn'
 });
 return cached(url);
}
function authorQueries(topic){
 const name=String(topic.name||"").trim(),names=[name,...(topic.aliases||[]).filter(x=>typeof x==="string")];
 const parts=normalized(name).split(" ").filter(Boolean),last=parts.at(-1);
 if(parts.length>=3)names.push(parts.slice(-2).join(" "));
 const valid=[...new Set(names.map(x=>String(x).trim()).filter(x=>{
  const t=normalized(x).split(" ").filter(Boolean);
  return t.length>=2&&t.at(-1)===last&&t.some(w=>w.length>=4&&w!==last);
 }))];
 return (valid.length?valid:[name]).slice(0,4);
}
function isAuthor(book,name){
 const bs=(book.author_name||[]).map(normalized);
 const subject=normalized(name),parts=subject.split(' ').filter(x=>x.length>2);
 const surname=parts.at(-1);
 return !!surname&&bs.some(a=>{
  const aParts=a.split(' ');
  return aParts.includes(surname)&&(
   parts.length===1||parts.slice(0,-1).some(x=>aParts.includes(x))||
   // A catalog can abbreviate given names ("R. Buckminster Fuller").
   (parts.length>=3&&aParts.includes(parts[parts.length-2]))
  );
 });
}
function bookDescription(book){
 const first=typeof book.first_sentence==='string'?book.first_sentence:
  Array.isArray(book.first_sentence)?book.first_sentence[0]:'';
 if(first)return String(first).slice(0,260);
 const year=book.first_publish_year;
 const count=Number(book.edition_count)||0;
 return L(
  'Referencia bibliográfica catalogada'+(year?' desde '+year:'')+(count?' · '+count+' ediciones registradas':'')+'. No se dispone de una reseña editorial verificada.',
  'Catalogued bibliographic record'+(year?' from '+year:'')+(count?' · '+count+' editions recorded':'')+'. No verified editorial synopsis available.',
  'Référence bibliographique cataloguée'+(year?' depuis '+year:'')+(count?' · '+count+' éditions recensées':'')+'. Résumé éditorial non vérifié.'
 );
}

/* Short catalog descriptions are displayed as catalog statements, not
   generated critical reviews; first publication dates are source-labelled. */
async function enrichWorkSynopsis(cardNode,record,valid){
 if(!/^\/works\/OL\d+W$/.test(record.key||''))return;
 const doc=await cached('https://openlibrary.org'+record.key+'.json');
 if(!valid()||!cardNode.isConnected)return;
 const raw=typeof doc?.description==='string'?doc.description:
  typeof doc?.description?.value==='string'?doc.description.value:'';
 const synopsis=String(raw||'').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim();
 if(!synopsis)return;
 let paragraph=cardNode.querySelector('.web-dossier-description');
 if(!paragraph){paragraph=el('p','web-dossier-description');cardNode.querySelector('.web-dossier-card-body')?.append(paragraph)}
 // At most 24 words of externally supplied synopsis, credited to its catalogue.
 paragraph.textContent=L('Descripción del catálogo: ','Catalogue description: ','Description du catalogue : ')+
  synopsis.split(/\s+/).slice(0,24).join(' ')+(synopsis.split(/\s+/).length>24?'…':'');
}
function normalizedWorkTitle(s){return normalized(s).replace(/\b(the|a|an|la|el|le|les)\b/g,'').trim()}
/* Open Library groups works and editions separately. Never treat a work's
 * first-publication year or cover as the year/cover of every later edition.
 * Fetch editions ONLY when the visitor expands that work: faster initial search.
 */
function datedEditionYear(item){
 const raw=String(item.publish_date||'');
 const match=raw.match(/(?:^|[^\d])((?:1[4-9]|20)\d{2})(?!\d)/);
 return match?Number(match[1]):null;
}
function readableEditions(data,editionId){
 return (data?.items||[]).filter(r=>r.match==='exact'&&r['ol-edition-id']===editionId&&['full access','lendable','checked out'].includes(r.status)&&
  /^https?:\/\/(?:www\.)?(?:archive\.org|openlibrary\.org)\//i.test(r.itemURL||''));
}
function attachReadingAccess(body,editionKey,valid){
 if(!body||!/^\/books\/OL\d+M$/.test(editionKey))return;
 const id=editionKey.split('/').pop(),button=el('button','web-dossier-more',L('Comprobar lectura o préstamo','Check reading or loan','Vérifier lecture ou prêt'));button.type='button';body.append(button);
 button.addEventListener('click',async()=>{
  button.disabled=true;
  const data=await cached('https://openlibrary.org/api/volumes/brief/olid/'+id+'.json');
  if(!valid()||!body.isConnected)return;
  const records=readableEditions(data,id);
  button.remove();
  if(!records.length){info(body,L('Acceso digital a esta edición no confirmado. Consultar su ficha.','Digital access to this edition not confirmed. Check its record.','Accès numérique non confirmé. Consulter la notice.'));return}
  for(const r of records){
   const label=r.status==='full access'?L('Leer ejemplar digital','Read digital copy','Lire l’exemplaire numérique'):r.status==='lendable'?L('Solicitar préstamo digital','Borrow digitally','Emprunter en ligne'):L('Consultar lista de espera','Check waitlist','Consulter la liste d’attente');
   body.append(link(label,r.itemURL.replace(/^http:/,'https:')));
  }
 });
}
function bookAccessLinks(body,title,author,isbn){
 const query=[isbn||title,author].filter(Boolean).join(' ');
 const links=el('div','web-dossier-book-access');
 links.append(link(L('Buscar en Google Books · vista previa o lectura','Find in Google Books · preview or read','Chercher dans Google Books · aperçu ou lecture'),'https://books.google.com/books?'+new URLSearchParams({q:query})));
 links.append(link(L('Buscar edición en librerías','Find edition in bookstores','Chercher cette édition en librairie'),'https://www.google.com/search?'+new URLSearchParams({q:'site:buscalibre.com.ar '+query})));
 links.append(link(L('Buscar ejemplar por ISBN o título · AbeBooks','Find copy by ISBN or title · AbeBooks','Chercher un exemplaire par ISBN ou titre · AbeBooks'),'https://www.abebooks.com/servlet/SearchResults?'+new URLSearchParams(isbn?{isbn}:{tn:title,an:author||''})));
 body?.append(links);
}
function attachEditionList(bookCard,work,valid){
 if(!/^\/works\/OL\d+W$/.test(work.key||''))return;
 const body=bookCard.querySelector('.web-dossier-card-body');if(!body)return;
 const details=el('details','web-dossier-editions');
 const summary=el('summary',null,L('Ver ediciones por año (más antiguas primero)','View editions by year (oldest first)','Voir les éditions par année (anciennes d’abord)'));
 details.append(summary);body.append(details);
 let loaded=false;
 details.addEventListener('toggle',()=>{
  if(!details.open||loaded)return;
  loaded=true;
  const content=el('div','web-dossier-list');details.append(content);
  info(content,L('Consultando ediciones documentadas…','Loading documented editions…','Chargement des éditions documentées…'));
  void (async()=>{
   try{
    // Open Library currently pages editions; this is a bounded set, not a
    // guarantee of the globally earliest surviving physical edition.
    const url='https://openlibrary.org'+work.key+'/editions.json?limit=100';
    const data=await cached(url);
    if(!valid()||!bookCard.isConnected)return;
    content.replaceChildren();
    const seen=new Set(),editions=(data?.entries||[]).filter(e=>{
     if(!/^\/books\/OL\d+M$/.test(e.key||'')||seen.has(e.key))return false;
     seen.add(e.key);return true;
    }).sort((a,b)=>(datedEditionYear(a)??99999)-(datedEditionYear(b)??99999)||
     String(a.publish_date||'').localeCompare(String(b.publish_date||''))||
     String(a.key).localeCompare(String(b.key)));
    if(!editions.length){
     info(content,L('No se recuperaron ediciones verificables para esta ficha.','No verifiable editions retrieved for this work.','Aucune édition vérifiable retrouvée.'));return;
    }
    info(content,L('Ediciones recuperadas ordenadas por fecha; las sin año se muestran al final. La lista puede ser parcial.',
      'Retrieved editions sorted by date; undated editions follow. This list may be incomplete.',
      'Éditions trouvées classées par date ; celles sans date suivent. Liste possiblement partielle.'));
    const stack=el('div','web-dossier-stack');content.append(stack);
    for(const item of editions.slice(0,35)){
     const url='https://openlibrary.org'+item.key;
     const isbn=[...(item.isbn_13||[]),...(item.isbn_10||[])].find(x=>/^(?:97[89])?[0-9Xx]{10,13}$/.test(String(x).replace(/[- ]/g,'')));
     const coverId=(item.covers||[]).find(id=>Number(id)>0);
     const cover=coverId?'https://covers.openlibrary.org/b/id/'+coverId+'-M.jpg?default=false':
      isbn?'https://covers.openlibrary.org/b/isbn/'+encodeURIComponent(isbn)+'-M.jpg?default=false':'';
     const year=datedEditionYear(item);
     const publisher=(item.publishers||[]).filter(x=>typeof x==='string').slice(0,2).join(', ');
     const metadata=[year?L('Edición: ','Edition: ','Édition : ')+year:
        L('Edición sin fecha acreditada','Edition date unknown','Édition sans date'),
       publisher,item.languages?.map(x=>x.key?.split('/').pop()).filter(Boolean).join(', '),'Open Library'].filter(Boolean).join(' · ');
     const cardNode=card(stack,String(item.title||work.title),url,'',cover,metadata,
      L('Consultar esta edición y su ficha ↗','View this edition record ↗','Consulter cette édition ↗'));
     cardNode.classList.add('cultural-book');
     const body=cardNode.querySelector('.web-dossier-card-body');
     if(isbn)info(body,'ISBN: '+isbn);
     bookAccessLinks(body,item.title||work.title,(work.author_name||[])[0],isbn);
     attachReadingAccess(body,item.key,valid);
    }
    if(editions.length>35)info(content,L('Se muestran 35 de '+editions.length+' ediciones recuperadas; consulta Open Library para seguir.',
      'Showing 35 of '+editions.length+' retrieved editions; continue in Open Library.',
      '35 éditions sur '+editions.length+' affichées ; poursuivre sur Open Library.'));
    content.append(link(L('Todas las ediciones catalogadas ↗','All catalogued editions ↗','Toutes les éditions répertoriées ↗'),
     'https://openlibrary.org'+work.key+'/editions'));
   }catch{
    if(valid()&&bookCard.isConnected){
     content.replaceChildren();
     info(content,L('No se pudo consultar el listado de ediciones. Abre la ficha externa para verificarlo.',
      'The edition catalogue is temporarily unavailable. Check the external record.',
      'La liste des éditions est indisponible. Consulter la notice externe.'));
     loaded=false;
    }
   }
  })();
 });
}
async function books(root,topic,valid){
 const heading=header(root,L('Libros y publicaciones','Books and publications','Livres et publications'));
 const section=el('div','web-dossier-list');root.append(section);
 const isPerson=!!topic.person;
 if(!isPerson&&topic.kind!=='literature'){heading.remove();section.remove();return}
 const status=el('p','context-note',L('Consultando catálogos bibliográficos…','Checking bibliographic catalogues…','Consultation des catalogues bibliographiques…'));section.append(status);
 try{
  const authorNames=authorQueries(topic);
   const responses=await Promise.all(authorNames.map(n=>libraryAuthor(n).catch(()=>null)));
   const response={docs:responses.flatMap(r=>r?.docs||[])};
  if(!valid()||!root.isConnected)return;
  section.replaceChildren();
  const docs=(response?.docs||[]).filter(x=>/^\/works\/OL\d+W$/.test(x.key||'')&&authorNames.some(n=>isAuthor(x,n)));
  const seen=new Set(),books=[];
  for(const record of docs){
   const key=normalizedWorkTitle(record.title||'');
   if(key.length<3||seen.has(key))continue;
   seen.add(key);books.push(record);
  }
  books.sort((a,b)=>(Number(a.first_publish_year)||99999)-(Number(b.first_publish_year)||99999)||(Number(b.edition_count)||0)-(Number(a.edition_count)||0));
  if(!books.length){
   info(section,L('No se recuperaron títulos atribuibles con seguridad a este autor en Open Library. Puedes consultar el catálogo externo.',
    'No titles reliably attributable to this author were recovered in Open Library. Check the external catalogue.',
    'Aucun titre attribuable avec certitude à cet auteur dans Open Library. Consultez le catalogue externe.'));
  }else{
   const note=el('p','web-dossier-count',
    L('Obras catalogadas: ','Catalogue works: ','Œuvres cataloguées : ')+books.length+
    L(' · orden cronológico de primera publicación catalogada; despliega cada obra para ver sus ediciones.',
      ' · chronological order of first catalogued publication; expand each work for its editions.',
      ' · ordre chronologique de première publication répertoriée ; ouvrir chaque œuvre pour ses éditions.'));section.append(note);
   const stack=el('div','web-dossier-stack');section.append(stack);
   // Keep right-hand book lists responsive. Show 12 covers first and reveal
   // further documented editions on demand, without issuing new API calls.
   const maxCards=Math.min(50,books.length),bookCards=[];
   let shown=0;
   function appendBatch(){
    const target=Math.min(maxCards,shown+12);
    for(;shown<target;shown++){
     const book=books[shown],url='https://openlibrary.org'+book.key;
     const isbn=(Array.isArray(book.isbn)?book.isbn:[]).find(x=>/^(?:97[89])?[0-9Xx]{10,13}$/.test(String(x).replace(/[- ]/g,'')));
     const cover=Number(book.cover_i)>0?'https://covers.openlibrary.org/b/id/'+book.cover_i+'-M.jpg?default=false':
      isbn?'https://covers.openlibrary.org/b/isbn/'+encodeURIComponent(isbn)+'-M.jpg?default=false':'';
     const metadata=[book.first_publish_year?L('Primera publicación catalogada: ','First catalogued publication: ','Première publication cataloguée : ')+book.first_publish_year:'',
       (book.author_name||[])[0],'Open Library'].filter(Boolean).join(' · ');
     const recordCard=card(stack,book.title,url,bookDescription(book),cover,metadata);
     recordCard.classList.add('cultural-book');
     attachEditionList(recordCard,book,valid);
     // Retailer search is not a claim of an in-stock book or a verified edition.
     const body=recordCard.querySelector('.web-dossier-card-body');
     bookAccessLinks(body,book.title,(book.author_name||[])[0],isbn);
     info(body,L('Abrir ediciones para comprobar lectura, préstamo y compra de un ejemplar concreto.','Expand editions to check reading, loan and purchase of a specific edition.','Ouvrir les éditions pour vérifier lecture, prêt et achat d’un exemplaire précis.'));
     bookCards.push({item:recordCard,record:book});
     if(shown<3)void enrichWorkSynopsis(recordCard,book,valid).catch(()=>{});
    }
   }
   appendBatch();
   const compare=(a,b,order)=>order==='year'?(Number(a.first_publish_year)||9999)-(Number(b.first_publish_year)||9999):(Number(b.edition_count)||0)-(Number(a.edition_count)||0);
   const sortControl=catalogOrder(section,bookCards,compare,stack);
   if(maxCards>shown){
    const more=el('button','web-dossier-more',L('Mostrar más portadas','Show more book covers','Afficher plus de couvertures'));
    more.type='button';
    more.addEventListener('click',()=>{
     appendBatch();
     for(const entry of [...bookCards].sort((a,b)=>compare(a.record,b.record,sortControl.value)))stack.append(entry.item);
     if(shown>=maxCards)more.remove();
    });
    section.append(more);
   }
   if(books.length>50)info(section,L('Se presentan 50 registros; consulta el catálogo para continuar.','Showing 50 records; continue in the catalogue.','50 notices affichées ; poursuivre dans le catalogue.'));
  }
  section.append(link(L('Buscar más obras del autor en Open Library ↗','Search more works in Open Library ↗','Chercher d’autres œuvres dans Open Library ↗'),
   'https://openlibrary.org/search?'+new URLSearchParams({author:topic.name})));
 }catch(err){if(valid()){section.replaceChildren();info(section,L('Catálogo temporalmente no disponible.','Catalogue temporarily unavailable.','Catalogue temporairement indisponible.'));}}
}
function manuscriptWitnesses(root,topic,rows){
 if(!topic.person||!['author','literature'].includes(topic.kind))return;
 const author=normalized(topic.name),workIds=new Set(rows.filter(r=>r.type==='book'&&r.workId&&normalized(r.author||'')===author).map(r=>r.workId));
 const seen=new Set();
 const bookRows=rows.filter(r=>r.type==='book'&&r.workId&&(
  normalized(r.author||'')===author||
  normalized(r.author||'').includes(author)||
  author.includes(normalized(r.author||'')||'\u0000')
 ));
 const oldest=bookRows.map(b=>({book:b,witness:window.VitruviaOldestSource?.forWork?.(b.workId)})).filter(x=>x.witness?.url);
 const manuscripts=rows.filter(r=>r.type==='manuscript'&&Array.isArray(r.workIds)&&r.workIds.some(id=>workIds.has(id))&&(r.codexViewer||r.viewerUrl||r.link))
 .filter(r=>{const url=r.codexViewer||r.viewerUrl||r.link;if(seen.has(url))return false;seen.add(url);return true})
 .sort((a,b)=>(Number(a.codexDate)||99999)-(Number(b.codexDate)||99999));
 if(!manuscripts.length&&!oldest.length)return;
 header(root,L('Manuscritos más antiguos identificados','Earliest identified manuscripts','Manuscrits les plus anciens identifiés'));
 const box=el('div','web-dossier-list cultural-manuscripts');root.append(box);
 const visited=new Set();
 for(const {book,witness} of oldest){
  if(!witness?.url||visited.has(witness.url))continue;visited.add(witness.url);
  const card=el('article','web-dossier-card cultural-witness'),body=el('div','web-dossier-card-body');
  body.append(el('p','web-dossier-meta',book.title||'Obra clásica'));
  body.append(link(witness.label||'Testimonio antiguo',witness.url));
  body.append(el('p','context-note',L('Testimonio más antiguo identificado en la ficha de esta obra; verificar datación y procedencia.','Earliest identified witness for this work; verify dating and provenance.','Plus ancien témoin identifié pour cette œuvre ; vérifier la datation et la provenance.')));
  card.append(body);box.append(card);
 }
 for(const r of manuscripts.slice(0,12)){
  const url=r.codexViewer||r.viewerUrl||r.link,card=el('article','web-dossier-card cultural-witness'),body=el('div','web-dossier-card-body');
  body.append(link(r.title||r.codexRepository||'Manuscrito',url));
  body.append(el('p','web-dossier-meta',[r.codexDate||'',r.codexRepository||'',r.meta||''].filter(Boolean).join(' · ')));
  body.append(link(L('Abrir códice ↗','Open manuscript ↗','Ouvrir le codex ↗'),url));
  card.append(body);box.append(card);
 }
}

// Lyrics are never scraped or stored without permission. A catalogue track
// identifies the recording; a service link does not establish lyric availability.
function lyricActions(parent,track){
 if(!parent||!track?.artistName||!track?.trackName)return;
 const q=track.artistName+' '+track.trackName;
 const group=el('div','web-dossier-lyrics');
 if(/^https:\/\/(?:music\.apple\.com|itunes\.apple\.com)\//i.test(track.trackViewUrl||''))
  group.append(link(L('Letra en Apple Music (si está disponible)','Lyrics in Apple Music (if available)','Paroles sur Apple Music (si disponibles)'),track.trackViewUrl));
 group.append(link(L('Buscar letra · Musixmatch','Find lyrics · Musixmatch','Chercher les paroles · Musixmatch'),'https://www.google.com/search?'+new URLSearchParams({q:'site:musixmatch.com '+q})));
 group.append(link(L('Buscar video oficial con letra','Find official lyric video','Chercher la vidéo officielle avec paroles'),'https://www.youtube.com/results?'+new URLSearchParams({search_query:q+' official lyric video'})));
 parent.append(group);
}
function albumTracks(payload,id){
 return (payload?.results||[]).filter(t=>t.wrapperType==='track'&&t.kind==='song'&&String(t.collectionId)===String(id)&&t.trackName&&t.artistName)
  .sort((a,b)=>(Number(a.discNumber)||1)-(Number(b.discNumber)||1)||(Number(a.trackNumber)||9999)-(Number(b.trackNumber)||9999));
}
function attachAlbumTracks(item,album,valid){
 const body=item.querySelector('.web-dossier-card-body');if(!body||!/^\d+$/.test(String(album.collectionId||'')))return;
 const details=el('details','web-dossier-tracklist');details.append(el('summary',null,L('Canciones y letras de esta edición','Tracks and lyrics of this edition','Titres et paroles de cette édition')));body.append(details);
 let loading=false;
 details.addEventListener('toggle',async()=>{
  if(!details.open||loading)return;loading=true;
  const box=el('div','web-dossier-list');details.append(box);info(box,L('Consultando canciones…','Loading tracks…','Chargement des titres…'));
  const data=await cached('https://itunes.apple.com/lookup?'+new URLSearchParams({id:String(album.collectionId),entity:'song',country:'US',limit:'200'}));
  if(!valid()||!item.isConnected)return;box.replaceChildren();
  const tracks=albumTracks(data,album.collectionId);
  if(!tracks.length){info(box,L('Lista no disponible; consultar la edición en Apple Music.','Track list unavailable; consult Apple Music.','Liste indisponible ; consulter Apple Music.'));return}
  const list=el('ol','web-dossier-track-items');box.append(list);
  for(const track of tracks){
   const li=el('li',null);li.append(el('strong',null,(track.discNumber>1?track.discNumber+'.':'')+(track.trackNumber||'')+' · '+track.trackName));
   if(/^https:\/\//.test(track.trackViewUrl||''))li.append(link(L('Escuchar','Listen','Écouter'),track.trackViewUrl));
   lyricActions(li,track);list.append(li);
  }
  info(box,L('Lista del catálogo consultado: '+tracks.length+' pistas. Las letras completas requieren autorización.','Catalogue list: '+tracks.length+' tracks. Full lyrics require authorization.','Liste du catalogue : '+tracks.length+' titres. Les paroles intégrales nécessitent une autorisation.'));
 });
}
async function musicalWork(root,topic,valid){
 const section=el('section','web-dossier-music-work');root.append(section);
 const isAlbum=topic.kind==='album-work';
 header(section,isAlbum?L('Ediciones del álbum y canciones','Album editions and tracks','Éditions et titres'):L('Grabaciones y letras','Recordings and lyrics','Enregistrements et paroles'));
 info(section,L('Coincidencias por título del catálogo; distinguir intérpretes y ediciones homónimas.','Catalogue title matches; distinguish performers and editions with the same title.','Correspondances de titre ; distinguer les interprètes et éditions homonymes.'));
 const data=await cached('https://itunes.apple.com/search?'+new URLSearchParams({term:topic.name,entity:isAlbum?'album':'song',media:'music',country:'US',limit:'35'}));
 if(!valid()||!section.isConnected)return;
 const wanted=normalized(topic.name),seen=new Set();
 const records=(data?.results||[]).filter(x=>{
  const title=isAlbum?x.collectionName:x.trackName,id=isAlbum?x.collectionId:x.trackId;
  if(normalized(title)!==wanted||!x.artistName||!id||seen.has(id))return false;
  if(isAlbum?x.wrapperType!=='collection':x.wrapperType!=='track'||x.kind!=='song')return false;
  seen.add(id);return true;
 }).slice(0,12);
 if(!records.length){info(section,L('Sin coincidencias exactas disponibles.','No exact matches available.','Aucune correspondance exacte.'));return}
 const stack=el('div','web-dossier-stack');section.append(stack);
 for(const r of records){
  const url=isAlbum?r.collectionViewUrl:r.trackViewUrl;
  if(!/^https:\/\/(?:music\.apple\.com|itunes\.apple\.com)\//i.test(url||''))continue;
  const item=card(stack,isAlbum?r.collectionName:r.trackName,url,r.artistName,r.artworkUrl100,[r.releaseDate?.slice(0,4),r.collectionName,'Apple Music/iTunes'].filter(Boolean).join(' · '));
  if(isAlbum)attachAlbumTracks(item,r,valid);else lyricActions(item.querySelector('.web-dossier-card-body'),r);
 }
}
async function albums(root,topic,valid){
 if(topic.kind!=='music'&&!/^(musica|music|musicos|cantantes|musicians|singers)$/.test(normalized(topic.name)))return;
 header(root,L('Álbumes y discografía','Albums and discography','Albums et discographie'));
 const section=el('div','web-dossier-list');root.append(section);
 const status=el('p','context-note',L('Consultando discografía…','Checking discography…','Consultation de la discographie…'));section.append(status);
 const artistName=topic.name;
 const artistNames=new Set([artistName,...(topic.aliases||[])].map(x=>normalized(x).replace(/^(the|los|las|el|la) /,'')));
 const baseTitle=s=>normalized(s).replace(/\b(deluxe|expanded|remastered|remaster|edition|version|edicion|anniversary|bonus|tracks|track)\b/g,'').replace(/\b\d+(st|nd|rd|th)?\b/g,'').replace(/\s+/g,' ').trim();
 try{
  const params=new URLSearchParams({term:artistName,entity:'album',limit:'90',country:'US',media:'music'});
  const d=await cached('https://itunes.apple.com/search?'+params);
  if(!valid()||!root.isConnected)return;
  section.replaceChildren();
  const matches=(d?.results||[]).filter(x=>x.wrapperType==='collection'&&x.collectionName&&!/\b(?:Single|EP)\s*$/i.test(x.collectionName)&&x.collectionViewUrl&&x.artistName&&
    artistNames.has(normalized(x.artistName).replace(/^(the|los|las|el|la) /,'')))
   .sort((a,b)=>String(a.releaseDate||'9999').localeCompare(String(b.releaseDate||'9999')));
  const seen=new Set(),records=[];
  for(const x of matches){const key=baseTitle(x.collectionName);if(seen.has(key))continue;seen.add(key);records.push(x)}
  // Dates refer to catalogued editions, not necessarily original first releases.
  records.forEach((x,index)=>{x.catalogRank=index});
  // Keep chronological order explicit after deduplication; catalogued edition dates only.
  records.sort((a,b)=>String(a.releaseDate||'9999').localeCompare(String(b.releaseDate||'9999'))||a.catalogRank-b.catalogRank);
  // Catalogue edition dates, not inferred original release years.
  window.dispatchEvent(new CustomEvent("vitruvia:albums",{detail:{
   query:artistName,albums:records.slice(0,30).map(a=>({
    title:a.collectionName,releaseDate:a.releaseDate,url:a.collectionViewUrl,collectionId:a.collectionId,artist:a.artistName,
    image:String(a.artworkUrl100||'').replace(/100x100bb/,'200x200bb')
   }))
  }}));
  if(!records.length){info(section,L('No hay álbumes atribuibles con certeza a este artista en el catálogo consultado.','No confidently attributed albums were found in the consulted catalogue.','Aucun album attribuable avec certitude dans le catalogue interrogé.'))}
  else{
   info(section,L('Catálogo de Apple Music/iTunes. Disponibilidad de compra según país y edición.','Apple Music/iTunes catalogue. Purchase availability varies by country and edition.','Catalogue Apple Music/iTunes. Disponibilité variable selon le pays et l’édition.'));
   const stack=el('div','web-dossier-stack');section.append(stack);
   const albumCards=[];
   for(const rec of records.slice(0,45)){
    const cover=String(rec.artworkUrl100||'').replace(/100x100bb/,'200x200bb');
    const meta=[rec.releaseDate?L('Edición: ','Edition: ','Édition : ')+rec.releaseDate.slice(0,4):'',rec.primaryGenreName,rec.trackCount?String(rec.trackCount)+' '+L('temas','tracks','titres'):''].filter(Boolean).join(' · ');
    const descr=L('Álbum de ','Album by ','Album de ')+rec.artistName+'. '+[rec.primaryGenreName,rec.trackCount?rec.trackCount+' '+L('pistas en esta edición','tracks in this edition','titres dans cette édition'):''].filter(Boolean).join(' · ')+'.';
    const item=card(stack,rec.collectionName,rec.collectionViewUrl,descr,cover,meta,L('Ver álbum y opciones disponibles ↗','View album and available options ↗','Voir l’album et les options disponibles ↗'));
    item.classList.add('cultural-album');
    const buy=link(L('Buscar CD o vinilo · verificar edición y stock','Find CD or vinyl · verify edition and stock','Chercher CD ou vinyle · vérifier édition et stock'),
     'https://www.google.com/search?'+new URLSearchParams({q:rec.artistName+' '+rec.collectionName+' CD vinilo comprar'}));
    buy.className='web-dossier-purchase-link';item.querySelector('.web-dossier-card-body')?.append(buy);
    attachAlbumTracks(item,rec,valid);
    albumCards.push({item,record:rec});
   }
   catalogOrder(section,albumCards,(a,b,order)=>order==='year'?String(a.releaseDate||'9999').localeCompare(String(b.releaseDate||'9999')):a.catalogRank-b.catalogRank,stack);
  }
  section.append(link(L('Buscar más discos en MusicBrainz ↗','Find more releases in MusicBrainz ↗','Chercher d’autres disques sur MusicBrainz ↗'),
   'https://musicbrainz.org/search?'+new URLSearchParams({query:artistName,type:'artist',method:'indexed'})));
 }catch{if(valid()){section.replaceChildren();info(section,L('Catálogo musical no disponible ahora.','Music catalogue unavailable at the moment.','Catalogue musical temporairement indisponible.'))}}
}

/* Catalogued tracks are linked to their actual album releases. Cross-media
 * references require explicit source evidence; generic searches are discovery only. */
async function songAlbumRelations(root,topic,valid){
 if(topic.kind!=='music')return;
 const artistName=topic.name;
 const section=el('section','web-dossier-song-relations');
 header(section,L('Canciones, letras y álbumes relacionados','Songs, lyrics and related albums','Chansons, paroles et albums associés'));
 info(section,L('Cada canción se vincula únicamente al álbum identificado en el catálogo de música. Las letras completas se consultan en fuentes autorizadas.','Songs are linked only to catalogue-identified albums. Consult licensed lyrics at the linked services.','Les chansons ne sont liées qu’aux albums identifiés. Consultez les paroles autorisées auprès des services liés.'));
 const status=el('p','context-note',L('Recuperando grabaciones catalogadas…','Retrieving catalogued recordings…','Recherche des enregistrements…'));section.append(status);root.append(section);
 try{
  const params=new URLSearchParams({term:artistName,entity:'song',limit:'120',country:'US',media:'music'});
  const payload=await cached('https://itunes.apple.com/search?'+params);
  if(!valid()||!section.isConnected)return;
  const normalizeArtist=s=>normalized(s).replace(/^(the|los|las|el|la) /,'');
  const aliases=new Set([artistName,...(topic.aliases||[])].map(normalizeArtist));
  const tracks=(payload?.results||[]).filter(x=>x.wrapperType==='track'&&x.kind==='song'&&x.trackName&&x.artistName&&aliases.has(normalizeArtist(x.artistName))&&x.trackViewUrl&&x.collectionName)
   .sort((a,b)=>String(a.releaseDate||'9999').localeCompare(String(b.releaseDate||'9999')));
  const seen=new Set(),verified=tracks.filter(x=>{const key=normalized(x.trackName)+'|'+normalized(x.collectionName);if(seen.has(key))return false;seen.add(key);return true}).slice(0,30);
  window.dispatchEvent(new CustomEvent("vitruvia:tracks",{detail:{query:artistName,tracks:verified.map(t=>({title:t.trackName,artist:t.artistName,album:t.collectionName,url:t.trackViewUrl,albumUrl:t.collectionViewUrl}))}}));
  status.textContent=verified.length?L('Grabaciones y álbumes documentados en Apple Music/iTunes. La fecha puede corresponder a una reedición.','Recordings and albums documented by Apple Music/iTunes; dates may refer to reissues.','Enregistrements et albums attestés par Apple Music/iTunes ; dates parfois celles des rééditions.'):L('No se encontraron asociaciones verificables entre canciones y álbumes en el catálogo consultado.','No reliable song-to-album associations were returned.','Aucune relation chanson-album fiable retrouvée.');
  const stack=el('div','web-dossier-stack');section.append(stack);
  for(const track of verified){
   const cover=String(track.artworkUrl100||'').replace(/100x100bb/,'200x200bb');
   const year=String(track.releaseDate||'').slice(0,4);
   const meta=[year,track.collectionName,track.trackNumber?'Pista '+track.trackNumber:''].filter(Boolean).join(' · ');
   const item=card(stack,track.trackName,track.trackViewUrl,
    L('Grabación incluida en «','Recording listed on “','Enregistrement figurant dans «')+track.collectionName+'»',
    cover,meta,L('Escuchar o consultar la grabación ↗','Listen or view track ↗','Écouter ou consulter ↗'));
   const body=item.querySelector('.web-dossier-card-body');
   if(track.collectionViewUrl)body.append(link(L('Ver álbum y portada','Album and cover','Album et pochette'),track.collectionViewUrl));
   lyricActions(body,track);
  }
  const media=el('div','context-note');
  media.append(el('strong',null,L('Cine, series y musicales','Film, television and musicals','Cinéma, télévision et comédies musicales')));
  media.append(el('p',null,L('Las relaciones con películas, series o teatro musical deben acreditarse mediante créditos, banda sonora o fuentes de producción. Enlaces de investigación, no atribuciones automáticas.','Film, television and stage-musical uses require credited soundtracks or production records; the following are research links, not automatic claims.','Les utilisations audiovisuelles demandent des génériques ou des sources de production vérifiables.')));
  const q=artistName+' soundtrack film television musical';
  media.append(link(L('Investigar bandas sonoras acreditadas','Research soundtrack credits','Rechercher les génériques des bandes sonores'),'https://musicbrainz.org/search?'+new URLSearchParams({query:q,type:'release',method:'indexed'})));
  section.append(media);
 }catch{if(valid())status.textContent=L('No fue posible recuperar el catálogo de canciones.','Song catalogue currently unavailable.','Catalogue des chansons indisponible.')}
}
/* Film adaptations of a writer's books. Each displayed relationship is a
 * direct Wikidata P144 ("based on") claim joining a film to a P50-authored work.
 * Similar titles, keyword matches and unverified recommendations are excluded. */
async function literaryFilmAdaptations(root,topic,valid){
 if(!topic.person||!['author','literature'].includes(topic.kind))return;
 const id=topic.person.wikidataId;
 if(!/^Q\d+$/.test(id||''))return;
 const section=el('section','web-dossier-film-adaptations');
 header(section,L('Adaptaciones cinematográficas de sus libros','Film adaptations of their books','Adaptations cinématographiques de ses livres'));
 const status=el('p','context-note',L('Consultando relaciones documentadas libro–película…','Checking documented book-to-film links…','Vérification des liens documentés livre–film…'));
 section.append(status);root.append(section);
 const sparql=[
  'SELECT DISTINCT ?book ?bookLabel ?film ?filmLabel ?filmDate ?directorLabel ?poster WHERE {',
  '?book wdt:P50 wd:'+id+' .',
  '?film wdt:P144 ?book ; wdt:P31 wd:Q11424 .',
  'OPTIONAL { ?film wdt:P577 ?filmDate . }',
  'OPTIONAL { ?film wdt:P57 ?director . }',
  'OPTIONAL { ?film wdt:P18 ?poster . }',
  'SERVICE wikibase:label { bd:serviceParam wikibase:language "es,en,fr" . }',
  '} LIMIT 32'
 ].join(' ');
 try{
  const url='https://query.wikidata.org/sparql?'+new URLSearchParams({query:sparql,format:'json'});
  const response=await cached(url);
  if(!valid()||!section.isConnected)return;
  const items=(response?.results?.bindings||[]).map(v=>{
   const bookId=String(v.book?.value||'').match(/\/(Q\d+)$/)?.[1];
   const filmId=String(v.film?.value||'').match(/\/(Q\d+)$/)?.[1];
   return {bookId,filmId,book:v.bookLabel?.value||'',film:v.filmLabel?.value||'',
    date:v.filmDate?.value||'',director:v.directorLabel?.value||'',
    poster:v.poster?.value||''};
  }).filter(x=>/^Q\d+$/.test(x.bookId||'')&&/^Q\d+$/.test(x.filmId||'')&&x.book&&!/^Q\d+$/.test(x.book)&&x.film&&!/^Q\d+$/.test(x.film));
  const seen=new Set();
  const movies=items.filter(x=>{const key=x.filmId+'|'+x.bookId;if(seen.has(key))return false;seen.add(key);return true})
   .sort((a,b)=>String(a.date||'9999').localeCompare(String(b.date||'9999'))).slice(0,24);
  status.textContent=movies.length?
   L('Relaciones obra literaria–película registradas explícitamente en Wikidata (P144 y P50). Las fechas, imágenes y directores son metadatos del catálogo; comprobar referencias primarias antes de citar.','Explicit work-to-film relationships recorded in Wikidata (P144 and P50); verify primary sources before citation.','Liens livre–film explicites dans Wikidata (P144 et P50) ; vérifier les sources primaires.'):
   L('No hay adaptaciones libro–película recuperadas con relación directa verificable en este catálogo; eso no implica que no existan.','No directly linked adaptations were returned; this does not prove none exist.','Aucune adaptation directement liée n’a été retrouvée ; cela ne prouve pas leur absence.');
  if(!movies.length)return;
  const cards=el('div','web-dossier-stack');section.append(cards);
  for(const movie of movies){
   const href='https://www.wikidata.org/wiki/'+movie.filmId;
   const cover=movie.poster.startsWith('http')&&movie.poster.includes('commons.wikimedia.org')?movie.poster:'';
   const year=movie.date.slice(0,4);
   const description=L('Adaptación basada en «','Adaptation based on “','Adaptation de «')+movie.book+'»';
   const metadata=[year,movie.director?L('Dirección: ','Director: ','Réalisation : ')+movie.director:'','Wikidata · P144'].filter(Boolean).join(' · ');
   const item=card(cards,movie.film,href,description,cover,metadata,
    L('Ver ficha y fuentes de la película','Film record and sources','Voir film et sources'));
   const body=item.querySelector('.web-dossier-card-body');
   body.append(link(L('Libro original · ficha','Source book record','Livre original · notice'),'https://www.wikidata.org/wiki/'+movie.bookId));
  }
 }catch{if(valid())status.textContent=L('El catálogo de adaptaciones no respondió; las portadas de libros siguen disponibles.','Adaptation catalogue unavailable; book covers remain accessible.','Catalogue d’adaptations indisponible ; couvertures de livres toujours accessibles.')}
}
/* Literary WORK queries show documented editions, not unrelated books.
   Publication chronology is bibliographic and distinct from composition date. */
function titleEquals(a,b){
 const clean=s=>normalized(s).replace(/^(the|a|an|el|la|los|las|le|les|l|il|lo|der|die|das) /,'');
 return clean(a)===clean(b);
}
function yearOfEdition(publishDate){
 const m=String(publishDate||'').match(/(?:^|\D)(1[4-9]\d{2}|20\d{2})(?:\D|$)/);
 return m?Number(m[1]):null;
}
function bookCoverFromEdition(e){
 const coverId=(e.covers||[]).find(x=>Number(x)>0);
 if(coverId)return'https://covers.openlibrary.org/b/id/'+coverId+'-M.jpg?default=false';
 const isbn=(e.isbn_13||e.isbn_10||[]).find(x=>/^[\dXx-]{10,17}$/.test(x));
 return isbn?'https://covers.openlibrary.org/b/isbn/'+encodeURIComponent(isbn)+'-M.jpg?default=false':'';
}
async function literaryEditions(root,topic,valid){
 header(root,L('Ediciones de la obra','Editions of this work','Éditions de cette œuvre'));
 const section=el('div','web-dossier-list');root.append(section);
 section.append(el('p','context-note',L('Consultando ediciones catalogadas…','Retrieving catalogued editions…','Recherche des éditions répertoriées…')));
 try{
  const url='https://openlibrary.org/search.json?'+new URLSearchParams({
   title:topic.name,limit:'35',fields:'key,title,author_name,first_publish_year,edition_count,cover_i'
  });
  const results=await cached(url);if(!valid()||!section.isConnected)return;
  const matches=(results?.docs||[]).filter(x=>/^\/works\/OL\d+W$/.test(x.key||'')&&titleEquals(x.title||'',topic.name));
  matches.sort((a,b)=>(Number(b.edition_count)||0)-(Number(a.edition_count)||0));
  const work=matches[0];
  if(!work){
   section.replaceChildren(el('p','context-note',L(
    'No se recuperaron ediciones con el título exacto en este catálogo. Consulta los registros externos.',
    'No editions with a matching title were retrieved from this catalogue. Check external records.',
    'Aucune édition correspondant exactement au titre n’a été récupérée. Consultez les notices externes.')));
  }else{
   const edURL='https://openlibrary.org'+work.key+'/editions.json?limit=100';
   const ed=await cached(edURL);if(!valid()||!section.isConnected)return;
   const records=(ed?.entries||[]).filter(e=>e.key&&String(e.key).startsWith('/books/OL'));
   records.sort((a,b)=>(yearOfEdition(a.publish_date)||9999)-(yearOfEdition(b.publish_date)||9999));
   section.replaceChildren();
   section.append(el('p','web-dossier-count',L(
    'Ediciones registradas ordenadas por año de publicación conocido; este listado no implica la fecha de composición ni reúne necesariamente todas las ediciones.',
    'Catalogued editions sorted by known publication year; these are not composition dates and the list may be incomplete.',
    'Éditions cataloguées classées par année de publication connue, non par date de composition ; la liste peut être incomplète.')));
   const stack=el('div','web-dossier-stack');section.append(stack);
   const seen=new Set();let shown=0;
   for(const item of records){
    const editionName=String(item.title||work.title),date=String(item.publish_date||'');
    const publisher=(item.publishers||[]).map(x=>typeof x==='string'?x:x.name).filter(Boolean).join(', ');
    const key=normalized(editionName)+'|'+date+'|'+normalized(publisher);
    if(seen.has(key))continue;seen.add(key);
    const publicRecord='https://openlibrary.org'+item.key;
    const cover=bookCoverFromEdition(item);
    const annotation=L('Edición registrada en un catálogo bibliográfico. Consulta la ficha para verificar traductor, editorial y disponibilidad.','Edition recorded in a bibliographic catalogue. Consult the record for translator, publisher and availability.','Édition inscrite dans un catalogue bibliographique. Consultez la notice pour traducteur, éditeur et disponibilité.');
    card(stack,editionName,publicRecord,annotation,cover,[date,publisher,'Open Library'].filter(Boolean).join(' · '));
    shown++;if(shown>=50)break;
   }
   if(!shown)info(stack,L('No hay fichas de edición identificables en la muestra consultada.','No identifiable edition records in the retrieved sample.','Aucune notice d’édition identifiable dans l’échantillon consulté.'));
  }
  section.append(link(L('Consultar todas las ediciones en Open Library ↗','Browse the full edition catalogue ↗','Consulter toutes les éditions sur Open Library ↗'),
   'https://openlibrary.org/search?'+new URLSearchParams({title:topic.name})));
 }catch{
  if(!valid()||!section.isConnected)return;
  section.replaceChildren(el('p','context-note',L('El catálogo de ediciones no responde ahora.','Edition catalogue temporarily unavailable.','Catalogue des éditions temporairement indisponible.')));
 }
}
function relatedImages(root,topic,rows){
 if(['author','architect','architecture','music','visual','cinema'].includes(topic.kind))return; // works carry their own images
 const matches=rows.filter(x=>x.image&&x.link&&(x.type==='wikipedia'||x.type==='museum'||x.type==='authority')&&
   (normalized(x.title||'')===normalized(topic.name)||
    (topic.person&&x.wikidataId&&x.wikidataId===topic.person.wikidataId)));
 if(!matches.length)return;
 header(root,L('Imágenes y documentación','Images and documentation','Images et documentation'));
 const seen=new Set(),gallery=el('div','web-dossier-images');
 for(const x of matches){
  if(seen.has(x.image))continue;seen.add(x.image);
  const fig=el('figure','web-dossier-image');
  const a=link('',x.imageRights||x.link);const img=el('img');img.src=x.image;img.alt=x.title;
  img.loading='lazy';img.decoding='async';a.append(img);fig.append(a);
  const caption=el('figcaption',null,x.title+' · '+(x.source||'Wikipedia'));fig.append(caption);
  gallery.append(fig);if(seen.size>=4)break;
 }
 root.append(gallery);
}
function render(panel,query,rows,isCurrent){
 const section=el('section','web-dossier cultural-dossier');panel.append(section);
 header(section,L('Obras y productos culturales','Works and cultural creations','Œuvres et créations culturelles'));
 const status=el('p','context-note',L('Identificando al referente y sus catálogos…','Identifying the subject and its catalogues…','Identification du sujet et de ses catalogues…'));section.append(status);
 const valid=()=>isCurrent()&&section.isConnected;
 void (async()=>{
  let authority=null;
  if(window.VitruviaQuestionIntent?.isBroadQuestion(query)){if(valid())section.remove();return}
  try{authority=await window.VitruviaEntityResolver?.resolve(query,language())}catch{}
  if(!valid())return;
  let records=rows||[];
  if(authority){
   const primary={type:'wikipedia',title:authority.canonical,entityCanonical:authority.canonical,
    catalogName:authority.catalogName,link:authority.url,pageid:authority.pageid,wikidataId:authority.wikidataId,
    preferredWiki:true,entityKind:authority.kind,entityDescription:authority.authorityDescription||authority.description,
    excerpt:authority.description,fullExtract:authority.extract};
   records=[primary,...records.filter(x=>!x.preferredWiki)];
  }
  const topic=topicType(query,records);
  // Work lists must inherit the verified Wikidata person, not a stale namesake.
  if(authority?.wikidataId&&authority.kind==='person'){
   topic.person=records[0];
   topic.name=authority.catalogName||authority.canonical;
   const role=normalized(authority.authorityDescription||authority.description||'');
   if(/\b(singer|cantante|musician|musico|composer|compositor|rapper|band|banda|music|musica)\b/.test(role))topic.kind='music';
   else if(/\b(film director|filmmaker|cineasta|director de cine|screenwriter|actor|actress|actriz)\b/.test(role))topic.kind='cinema';
   else if(/\b(architect|arquitecto|arquitecta|engineer|ingeniero|ingeniera)\b/.test(role))topic.kind='architect';
   else if(/\b(writer|author|novelist|poet|poeta|escritor|escritora)\b/.test(role))topic.kind='author';
  }
  const sameIdentity=!authority?.wikidataId||!topic.person?.wikidataId||authority.wikidataId===topic.person.wikidataId;
  topic.aliases=sameIdentity?(authority?.aliases||[]):[];
  if(sameIdentity&&authority?.catalogName&&topic.kind!=='literary-work')topic.name=authority.catalogName;
  status.remove();
  if(!topic.person&&topic.kind==='general'){section.remove();return}
  if(topic.person?.title||authority?.canonical){const title=panel.querySelector('.context-term');if(title)title.textContent=authority?.canonical||topic.person?.title}
  if(sameIdentity&&authority?.spellingMatch)section.append(el('p','cultural-correction',L('Resultado para ','Showing ','Résultat pour ')+authority.canonical+L('. Escribiste «','. You entered “','. Vous avez saisi « ')+authority.spellingMatch+L('».','”.',' ».')));
  if(topic.person)info(section,L('Obras propias, imágenes y fuentes; importancia documental o fecha a elección.',
   'The subject’s works, images and sources; choose documentary prominence or date.',
   'Œuvres du sujet, images et sources ; importance documentaire ou date au choix.'));
  const architectural=window.VitruviaArchitecture?.classify(query,records);
  // Identified architects also need the architectural works panel; without it a
   // SPARQL timeout can leave a complete biography but no building photographs.
   // Occupation/identity from the architectural authority takes precedence over
   // any generic "works" query category. Never discard a verified architect.
   if(architectural&&(architectural.kind==='person'||
     architectural.kind!=='person'&&topic.kind!=='architect'&&topic.person?.entityKind!=='person'))
    window.VitruviaArchitecture?.render(section,query,records,valid);
  const creator=authority?.kind==='person'||['author','architect','music','visual','cinema'].includes(topic.kind);
  // The requested media lead: album covers for musicians, book covers for authors.
  if(['music','music-topic'].includes(topic.kind))void albums(section,topic,valid);
  if(topic.kind==='music')void songAlbumRelations(section,topic,valid);
  if(['album-work','song-work'].includes(topic.kind))void musicalWork(section,topic,valid);
  if(topic.person&&['author','literature'].includes(topic.kind))manuscriptWitnesses(section,topic,records);
  if(topic.person&&['author','literature','architect','cinema','visual','general','music'].includes(topic.kind))void books(section,topic,valid);
  if(topic.person&&['author','literature'].includes(topic.kind))void literaryFilmAdaptations(section,topic,valid);
  if(topic.kind==='literary-work')void literaryEditions(section,topic,valid);
  const relationKind=topic.kind==='music'&&/compos/.test(normalized(topic.person?.entityDescription))&&
   !/cantante|singer|band|grupo|banda|rapper/.test(normalized(topic.person?.entityDescription))?'composer':topic.kind;
  if(creator&&topic.person?.wikidataId&&window.VitruviaCulturalWorks)
   void window.VitruviaCulturalWorks.render(section,{...(sameIdentity?authority:{}),wikidataId:topic.person.wikidataId},relationKind,valid).catch(()=>{});
  
  relatedImages(section,topic,records);
 })().catch(()=>{if(valid())status.textContent=L('No se pudo consultar el catálogo cultural.','Cultural catalogue unavailable.','Catalogue culturel indisponible.')});
}
window.VitruviaWebDossier={render,topicType,albumTracks,readableEditions};
})();
