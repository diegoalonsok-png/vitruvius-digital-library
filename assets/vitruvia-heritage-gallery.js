/* Galería contextual de obras y testimonios. Sin imágenes ficticias, con fuentes. */
(()=>{'use strict';
const get=id=>document.getElementById(id);
const norm=s=>String(s||'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const L=(es,en,fr)=>(document.documentElement.lang||'es').startsWith('en')?en:(document.documentElement.lang||'es').startsWith('fr')?fr:es;
const el=(tag,cl,t)=>{const x=document.createElement(tag);if(cl)x.className=cl;if(t!=null)x.textContent=t;return x;};
const link=(title,url)=>{const a=el('a','',title);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a;};
const verifiedUrl=u=>{try{const x=new URL(u,location.href);return /^https?:$/.test(x.protocol)?x.href:''}catch{return ''}};
const doc=get('vitruvia-article'),preview=get('article-image-preview');
if(!doc||!preview)return;
const gallery=el('section','vitruvia-heritage-gallery');gallery.id='vitruvia-heritage-gallery';gallery.hidden=true;
gallery.setAttribute('aria-label','Obras, códices, álbumes y distinciones documentadas');
const imageGrid=get('vitruvia-image-grid');
const articleBody=get('article-body');
if(imageGrid)imageGrid.before(gallery);else preview.after(gallery);
let sequence=0,query='',resultRows=[];
const cached=new Map();
async function json(url){
 if(cached.has(url))return cached.get(url);
 const pending=(async()=>{const abort=new AbortController(),timeout=setTimeout(()=>abort.abort(),8000);try{
 const res=await fetch(url,{signal:abort.signal});if(!res.ok)throw Error('HTTP '+res.status);return res.json();
 }finally{clearTimeout(timeout)}})().catch(()=>null);
 cached.set(url,pending);return pending;
}
function card(parent,r){
 const url=verifiedUrl(r.url);if(!url)return;
 const art=el('article','vhg-card'),poster=link('',url),desc=el('div','vhg-info');
 poster.className='vhg-image-link';poster.setAttribute('aria-label',r.title);
 if(r.image&&verifiedUrl(r.image)){
  const img=el('img','vhg-image');img.src=r.image;img.alt=r.title;img.loading='lazy';img.decoding='async';
  img.onerror=()=>{poster.replaceChildren(el('span','vhg-placeholder',r.kind==='music'?'♫':r.kind==='award'?'★':'▤'))};
  poster.append(img);
 }else poster.append(el('span','vhg-placeholder',r.kind==='music'?'♫':r.kind==='award'?'★':'▤'));
 const name=link(r.title,url);name.className='vhg-name';desc.append(name);
 const detail=[r.date,r.location,r.description].filter(Boolean).join(' · ');
 if(detail)desc.append(el('p','vhg-detail',detail));
 const src=link(L('Consultar fuente ↗','Source record ↗','Notice d’origine ↗'),url);src.className='vhg-source';desc.append(src);
 if(r.kind==='music'){
  desc.append(link(L('Ver contenido y escuchar ↗','Album contents and listening ↗','Contenu et écoute ↗'),url));
  desc.append(link(L('Buscar compra de CD o vinilo ↗','Find CD or vinyl to buy ↗','Chercher CD ou vinyle ↗'),
   'https://www.google.com/search?'+new URLSearchParams({q:[query,r.title,'CD vinilo comprar'].join(' ')})));
 }
 if(r.kind==='architecture'){
  art.classList.add('vhg-architecture-card');
  const drawings=el('div','vhg-drawings');art.append(desc,drawings,poster);parent.append(art);
  window.VitruviaArchitectVisuals?.attachDrawings(drawings,{title:r.title,photoTitle:r.photoTitle,url:r.url,plan:r.plan});
 }else{art.append(poster,desc);parent.append(art);}

}
function block(root,title,records,note){
 if(!records.length)return;
 const sec=el('section','vhg-block');sec.append(el('h4','',title));
 if(note)sec.append(el('p','vhg-caption',note));
 const rows=el('div','vhg-cards');sec.append(rows);
 const architectural=records.some(r=>r.kind==='architecture');
 if(architectural){
  const ordered=[...records.filter(r=>r.kind==='architecture').sort((a,b)=>String(a.date||'9999').localeCompare(String(b.date||'9999'),undefined,{numeric:true})||a.title.localeCompare(b.title)),...records.filter(r=>r.kind!=='architecture')];
  let shown=0;const more=el('button','vhg-catalogue-link');more.type='button';
  const reveal=()=>{const end=Math.min(shown+6,ordered.length);for(;shown<end;shown++)card(rows,ordered[shown]);more.hidden=shown>=ordered.length;more.textContent=L('Mostrar más obras','Show more works','Afficher plus d’œuvres')+' · '+(ordered.length-shown)};
  more.addEventListener('click',reveal);reveal();sec.append(more);
 }else records.forEach(r=>card(rows,r));
 const info=el('p','vhg-caption',L('Registros documentados: ','Documented records: ','Notices documentées : ')+records.length);
 sec.append(info);root.append(sec);
}
const leonardo=[
 {title:'Codex Atlanticus',location:'Biblioteca Ambrosiana · Milán',date:'Siglos XV–XVI',url:'https://www.ambrosiana.it/en/discover/masterpieces/codex-atlanticus/',kind:'codex'},
 {title:'Codex Arundel · MS 263',location:'British Library · Londres',date:'1478–1518',url:'https://searcharchives.bl.uk/catalog/040-002039546',kind:'codex'},
 {title:'Códices Madrid I y II',location:'Biblioteca Nacional de España · Madrid',url:'https://www.bne.es/es/publicaciones/leonardo-interactivo',kind:'codex'}
];
function classify(name,description){
 const n=norm(name),d=norm(description);
 if(/\b(futbol|football|soccer|athlete|sportsperson|futbolista|deportista|tennis|tenista|basketball|boxer)\b/.test(d)||/^(lionel|leo) messi$/.test(n))return 'athlete';
 if(/\b(composer|compositor|compositora)\b/.test(d))return 'composer';
 if(/\b(musician|singer|cantante|band|rock|music group|grupo musical|banda)\b/.test(d)||/the beatles|rolling stones|nirvana|radiohead/.test(n))return 'music';
 if(/\b(architect|architecte|arquitecto|arquitecta|architetto|engineer|ingeniero|ingeniera)\b/.test(d))return 'architect';
 if(/\b(writer|novelist|author|poet|escritor|poeta|dramaturg|filosofo)\b/.test(d))return 'author';
 if(/\b(painter|artist|sculptor|pintor|pintora|escultor)\b/.test(d)||/leonardo da vinci|vinci leonardo/.test(n))return 'visual';

 return 'general';
}
// The local scientific atlas is the first source for classical architects.
const classicalProfiles={
 vitruvius:{aliases:['vitruvio','vitruvius','marco vitruvio polion','marcus vitruvius pollio','marcus pollio vitruvius','vitruve'],ids:['fano-basilica','harley2767-1r','harley2767-120r','cesariano-1521-homo-ad-circulum-50r','leonardo-vitruviano'],links:[
  ['Basílica de Fano · De architectura V.1','basilica-fano.html','Descripción antigua y reconstrucciones posteriores; no dibujos autógrafos conservados.'],
  ['Fra Giocondo · 1511','giocondo-1511.html','Edición ilustrada renacentista.'],
  ['Cesare Cesariano · 1521','cesariano-1521.html','Ilustraciones de la recepción renacentista.'],
  ['Daniele Barbaro · 1567','barbaro-1567.html','Edición comentada e ilustrada.'],
  ['Claude Perrault · 1673','perrault-1673.html','Interpretación editorial posterior.']
 ]},
 palladio:{aliases:['palladio','andrea palladio'],ids:['palladio-rotonda-pianta-1570','palladio-rotonda-sezione-1778','palladio-trissino-progetto-1570','palladio-teatro-olimpico-pianta-1776','palladio-pantheon-plan','palladio-pantheon-section-1570'],links:[
  ['I quattro libri dell’architettura · 1570','obras-notables.html?obra=palladio-quattro-libri','Tratado ilustrado del autor, lectura folio por folio.'],
  ['Palladio Museum · catálogo','https://mediateca.palladiomuseum.org/palladio/oggetto.php?id=3','Ejemplar de 1570.'],
  ['The Met · I quattro libri','https://www.metmuseum.org/art/collection/search/591828','Registro institucional de la edición.']
 ]},
 cesariano:{aliases:['cesare cesariano','cesar cesariano','cesar cesarin','cesare cesarin','cesare cesarini','cesariano'],ids:['cesariano-1521-homo-ad-circulum-50r'],links:[
  ['De architectura · Como, 1521','cesariano-1521.html','Visor de la edición traducida, comentada e ilustrada.'],
  ['Catedral de Milán · planta y alzado','https://www.loc.gov/item/2004682215/','Library of Congress · ilustración de la edición de 1521; no atribuirle el edificio.'],
  ['Elementos arquitectónicos · planta y alzado','https://www.loc.gov/item/2004682214/','Library of Congress · ilustración de 1521.'],
  ['The Met · edición de 1521','https://www.metmuseum.org/art/collection/search/367690','Vitruvio, autor; Cesariano, ilustrador.']
 ]},
 brunelleschi:{aliases:['brunelleschi','filippo brunelleschi','brunellesci','filippo brunellesci'],ids:[],links:[
  ['Cúpula de Santa Maria del Fiore · 1420–1436','https://duomo.firenze.it/en/discover/dome','Obra proyectada por Brunelleschi.'],
  ['Modelo de la cúpula y dos tribunas · 1419–1436','https://duomo.firenze.it/en/discover/opera-duomo-museum/the-halls/galleria-della-cupola/8638/','Modelo de madera atribuido a Brunelleschi; ficha y fotografías del museo.'],
  ['Modelo de la linterna · 1436','https://duomo.firenze.it/en/discover/opera-duomo-museum/the-halls/galleria-della-cupola/8639/filippo-brunelleschi-modello-architettonico-della-lanterna','Modelo atribuido; no es una perspectiva dibujada.'],
  ['Ospedale degli Innocenti','https://www.museodeglinnocenti.it/en/museo/percorsi-espositivi/architettura/','Documentación institucional de la obra iniciada en 1419.']
 ]}
};
function classicalProfile(name){const n=norm(name).replace(/^(?:arquitecto|architect|architetto|arquitecte) /,'');return Object.entries(classicalProfiles).find(([k,p])=>p.aliases.includes(n))||null}
async function classicalDossier(root,profile,valid){
 const [key,p]=profile,sec=el('section','vhg-block vhg-classical-archive');
 sec.append(el('h4','',L('Archivo gráfico histórico · fuentes primarias y recepción','Historical graphic archive · primary sources and reception','Archives graphiques historiques · sources primaires et réception')));
 sec.append(el('p','vhg-caption',L('Las láminas se identifican por autor, edición y fecha; los levantamientos y reconstrucciones posteriores no son dibujos autógrafos.','Plates retain their creator, edition and date; later surveys and reconstructions are not autograph drawings.','Les planches conservent auteur, édition et date ; les relevés et restitutions ne sont pas autographes.')));
 const archive=el('div','vhg-classical-links');
 for(const [title,url,note] of p.links){
  const row=el('div','vhg-classical-record');row.append(link(title+' ↗',verifiedUrl(url)),el('p','vhg-caption',note));archive.append(row);
 }
 sec.append(archive);root.append(sec);
 if(!p.ids.length)return;
 const data=await json(new URL('data/iconografia-vitruviana.json',location.href).href);
 if(!valid()||!sec.isConnected)return;
 const map=new Map((data?.primaryRecords||[]).map(x=>[x.id,x]));
 const rows=el('div','vhg-cards vhg-classical-plates');
 for(const id of p.ids){
  const r=map.get(id);if(!r)continue;
  const url=verifiedUrl('iconografia-vitruviana.html?folio='+encodeURIComponent(id));
  const image=r.localImage||r.image?verifiedUrl(r.localImage||r.image):'';
  card(rows,{title:r.title,kind:'historical-plate',date:r.date,location:[r.author,r.institution,r.folio].filter(Boolean).join(' · '),description:[r.visualType,r.locus,r.status].filter(Boolean).join(' · '),image,url});
 }
 if(rows.children.length)sec.insertBefore(rows,archive);
}
async function awards(qid){
 if(!/^Q\d+$/.test(qid||''))return [];
 const wd=await json('https://www.wikidata.org/w/api.php?'+new URLSearchParams({action:'wbgetentities',ids:qid,props:'claims',format:'json',origin:'*'}));
 const ids=[...new Set((wd?.entities?.[qid]?.claims?.P166||[]).filter(x=>x.rank!=='deprecated').map(x=>x.mainsnak?.datavalue?.value?.id).filter(x=>/^Q\d+$/.test(x||'')))].slice(0,15);
 if(!ids.length)return [];
 const data=await json('https://www.wikidata.org/w/api.php?'+new URLSearchParams({action:'wbgetentities',ids:ids.join('|'),props:'claims|labels',languages:'es|en|fr',format:'json',origin:'*'}));
 return ids.map(id=>{const x=data?.entities?.[id],name=x?.labels?.es?.value||x?.labels?.en?.value;const pic=x?.claims?.P18?.find(a=>a.mainsnak?.datavalue?.value)?.mainsnak?.datavalue?.value;return name?{title:name,kind:'award',url:'https://www.wikidata.org/wiki/'+id,
 image:typeof pic==='string'?'https://commons.wikimedia.org/wiki/Special:FilePath/'+encodeURIComponent(pic):'',location:'Wikidata · distinción registrada'}:null}).filter(Boolean);
}
/* Artista identificado por catálogo de autoridad MusicBrainz; recorrer todas
   las páginas de release-groups, no limitar la discografía a diez resultados
   de la búsqueda comercial de iTunes. */
const musicKey=n=>norm(n).replace(/^(the|los|las|el|la) /,'');
const musicType=rg=>{
 const primary=String(rg['primary-type']||'Other').toLowerCase();
 const secondary=(rg['secondary-types']||[]).map(x=>String(x).toLowerCase());
 if(secondary.includes('compilation'))return 'compilation';
 if(secondary.includes('live'))return 'live';
 if(secondary.includes('soundtrack'))return 'soundtrack';
 if(secondary.includes('remix'))return 'remix';
 return primary==='album'?'album':primary==='ep'?'ep':primary==='single'?'single':'other';
};
const sortChrono=(a,b)=>String(a.sortDate||'9999').localeCompare(String(b.sortDate||'9999'))||a.title.localeCompare(b.title);
async function appleAlbums(name){
 const raw=await json('https://itunes.apple.com/search?'+new URLSearchParams({term:name,entity:'album',limit:'200',country:'US',media:'music'}));
 return (raw?.results||[]).filter(r=>r.wrapperType==='collection'&&r.collectionViewUrl&&r.collectionName&&musicKey(r.artistName)===musicKey(name))
 .map(r=>({title:r.collectionName,sortDate:r.releaseDate||'',date:r.releaseDate?.slice(0,4),kind:'music',category:'album',
 image:r.artworkUrl100?.replace('100x100bb','300x300bb'),location:'Apple Music / iTunes · edición registrada',url:r.collectionViewUrl}));
}
async function musicBrainzAlbums(name){
 const found=await json('https://musicbrainz.org/ws/2/artist/?'+new URLSearchParams({query:'artist:"'+name.replace(/"/g,'')+'"',fmt:'json',limit:'10'}));
 const candidates=found?.artists||[];
 const selected=candidates.find(a=>musicKey(a.name)===musicKey(name)&&Number(a.score)>=80);
 if(!selected?.id)return {items:[],complete:false,total:0,source:''};
 const pages=[],PAGE=100,MAX=2000;let total=Infinity,offset=0;
 while(offset<total&&offset<MAX){
  const data=await json('https://musicbrainz.org/ws/2/release-group/?'+new URLSearchParams({artist:selected.id,fmt:'json',limit:String(PAGE),offset:String(offset)}));
  if(!data?.['release-groups'])break;
  total=Number(data['release-group-count'])||data['release-groups'].length;
  const batch=data['release-groups'];if(!batch.length)break;
  pages.push(...batch);offset+=batch.length;
  // MusicBrainz public API is rate limited to approximately 1 request/second.
  if(offset<total)await new Promise(resolve=>setTimeout(resolve,1100));
 }
 const unique=new Map();
 for(const rg of pages){
  if(!rg.id||!rg.title)continue;
  // MusicBrainz groups releases, so remasters of the same album don't each
  // become a new original work; explicit reissue groups stay separately sourced.
  unique.set(rg.id,{title:rg.title,sortDate:rg['first-release-date']||'',date:rg['first-release-date']?.slice(0,4)||'',
   kind:'music',category:musicType(rg),image:'https://coverartarchive.org/release-group/'+rg.id+'/front-250',
   location:'MusicBrainz · grupo de publicaciones',url:'https://musicbrainz.org/release-group/'+rg.id});
 }
 return {items:[...unique.values()].sort(sortChrono),complete:offset>=total,total,source:'https://musicbrainz.org/artist/'+selected.id};
}
async function albums(name){
 const [authority,store]=await Promise.all([musicBrainzAlbums(name),appleAlbums(name)]);
 if(authority.items.length){
  const art=new Map(store.map(r=>[musicKey(r.title),r]));
  for(const item of authority.items){
   const match=art.get(musicKey(item.title));
   if(match){item.image=match.image||item.image;item.purchaseUrl=match.url;}
  }
  return {items:authority.items,complete:authority.complete,source:authority.source,total:authority.total,provider:'MusicBrainz'};
 }
 const seen=new Map();for(const r of store)if(!seen.has(musicKey(r.title)))seen.set(musicKey(r.title),r);
 return {items:[...seen.values()].sort(sortChrono),complete:false,total:0,source:'https://musicbrainz.org/search?'+new URLSearchParams({query:name,type:'artist',method:'indexed'}),provider:'Apple Music / iTunes'};
}
const musicTitles={
 album:['Álbumes de estudio y otros álbumes','Studio and other albums','Albums studio et autres albums'],
 soundtrack:['Bandas sonoras','Soundtracks','Bandes originales'],
 live:['Álbumes en vivo','Live albums','Albums live'],
 compilation:['Recopilatorios','Compilations','Compilations'],
 ep:['EP','EPs','EP'],
 single:['Sencillos','Singles','Singles'],
 remix:['Remixes','Remixes','Remixes'],
 other:['Otras publicaciones','Other releases','Autres publications']
};
async function authoredBooks(name){
 // Direct author identifier + paginated works. Avoid truncated text searches
 // falsely presented as a complete oeuvre.
 const found=await json('https://openlibrary.org/search/authors.json?'+new URLSearchParams({q:name,limit:'20'}));
 const author=(found?.docs||[]).find(a=>norm(a.name)===norm(name)&&/^OL\d+A$/.test(a.key||''));
 if(!author)return {items:[],complete:false,source:'https://openlibrary.org/search/authors?'+new URLSearchParams({q:name})};
 const items=[],PAGE=100,MAX=3000;let offset=0,total=Infinity;
 while(offset<total&&offset<MAX){
  const data=await json('https://openlibrary.org/authors/'+author.key+'/works.json?'+new URLSearchParams({limit:String(PAGE),offset:String(offset)}));
  if(!Array.isArray(data?.entries))break;
  total=Number(data.size)||data.entries.length;
  const batch=data.entries;if(!batch.length)break;
  for(const w of batch){
   if(!/^\/works\/OL\d+W$/.test(w.key||'')||!w.title)continue;
   const cover=(w.covers||[]).find(x=>Number.isInteger(x)&&x>0);
   const year=String(w.first_publish_date||'').match(/(?:1[0-9]{3}|20[0-9]{2})/);
   items.push({title:w.title,kind:'book',sortDate:year?.[0]||'',date:year?.[0]||'',image:cover?'https://covers.openlibrary.org/b/id/'+cover+'-M.jpg?default=false':'',
    location:'Open Library · obra atribuida',url:'https://openlibrary.org'+w.key});
  }
  offset+=batch.length;
 }
 const seen=new Map();for(const w of items)if(!seen.has(w.url))seen.set(w.url,w);
 return {items:[...seen.values()].sort(sortChrono),complete:offset>=total,source:'https://openlibrary.org/authors/'+author.key+'/works'};
}
async function works(qid,kind){
 if(!window.VitruviaCulturalWorks?.catalogue)await window.VitruviaFeatures?.load('research').catch(()=>{});
 if(!window.VitruviaCulturalWorks?.catalogue)return [];
 const data=await window.VitruviaCulturalWorks.catalogue({wikidataId:qid},kind).catch(()=>null);
 const records=(data?.works||[]).filter(w=>w.href);
 return (kind==='architect'||records.some(w=>w.building||w.medium==='architecture')?records:records.slice(0,16)).map(w=>({title:w.title,date:w.date,kind:w.building||w.medium==='architecture'?'architecture':'work',description:w.description,photoTitle:w.photoTitle,plan:w.plan,
 image:w.image,url:w.href,location:'Wikidata / Commons · verificar ubicación en ficha'}));
}
function manuscripts(rows){
 const seen=new Set();
 return rows.filter(x=>x.type==='manuscript'&&verifiedUrl(x.codexViewer||x.viewerUrl||x.link)&&x.codexShelfmark)
 .filter(x=>{const id=x.codexShelfmark;if(seen.has(id))return false;seen.add(id);return true}).slice(0,8)
 .map(x=>({title:[x.title,x.codexShelfmark].filter(Boolean).join(' · '),date:x.codexDate,location:x.codexRepository,kind:'codex',
 url:x.codexViewer||x.viewerUrl||x.link,image:x.imageRights?x.image:''}));
}
async function render(name,entity,rows){
 const id=++sequence,container=el('div','vhg-content'),profile=classicalProfile(name)||classicalProfile(query),kind=profile?'architect':classify(name,entity?.description||entity?.authorityDescription||'');
 const qid=entity?.qid||entity?.wikidataId;
 if(kind==='architect'&&articleBody){const anchor=articleBody.querySelector('.article-research-item')?.parentElement; if(anchor&&anchor.parentElement===articleBody)anchor.before(gallery);else {const grid=articleBody.closest('.article-grid');if(grid)grid.after(gallery);else articleBody.after(gallery);}}else if(imageGrid)imageGrid.before(gallery);
 gallery.replaceChildren();gallery.hidden=false;
 const title=el('div','vhg-header');title.append(el('h3','',L('Obras y testimonios documentados','Documented works and witnesses','Œuvres et témoins documentés')));
 title.append(el('p','vhg-caption',L('Imágenes de catálogos reales y vínculos a registros de origen. Las colecciones no se infieren por semejanza visual.',
 'Images from source catalogues and direct records. Collections are not inferred from appearance.',
 'Images de catalogues documentés et liens directs.')));gallery.append(title,container);
 if(/leonardo da vinci|leonardo di ser piero da vinci/.test(norm(name)))block(container,L('Cuadernos y códices conservados','Surviving notebooks and codices','Carnets et codex conservés'),leonardo);
 if(kind==='author'||kind==='general')block(container,L('Testimonios manuscritos del catálogo','Manuscript witnesses in the catalogue','Témoins manuscrits du catalogue'),manuscripts(rows));
 if(profile)void classicalDossier(container,profile,()=>id===sequence).catch(()=>{});
 const tasks=[];
 if(kind==='athlete'&&qid)tasks.push(awards(qid).then(items=>({label:L('Distinciones documentadas','Documented awards','Distinctions documentées'),items,note:L('Las distinciones individuales registradas no constituyen una lista completa de copas o títulos de equipo.','Individual awards are not an exhaustive list of team trophies.','Les distinctions individuelles ne représentent pas tous les titres collectifs.')})));
 if(kind==='music')tasks.push(albums(name).then(result=>({kind:'music',label:L('Discografía y portadas','Discography and album covers','Discographie et pochettes'),...result})));
 if(kind==='author')tasks.push(authoredBooks(name).then(result=>({kind:'books',label:L('Bibliografía documentada','Documented bibliography','Bibliographie documentée'),...result})));
 if(qid&&!['athlete','music','author'].includes(kind)&&!['vitruvius','cesariano'].includes(profile?.[0]))tasks.push(works(qid,kind).then(items=>({label:kind==='visual'?L('Pinturas y obras atribuidas','Attributed artworks','Œuvres attribuées'):kind==='composer'?L('Composiciones documentadas','Documented compositions','Compositions documentées'):kind==='architect'?L('Obras · plantas, cortes, alzados, perspectivas y croquis','Works · plans, sections, elevations, perspectives and sketches','Œuvres · plans, coupes, élévations, perspectives et croquis'):L('Obras de la persona','Works by this person','Œuvres de la personne'),items})));
 if(!tasks.length&&!container.children.length){gallery.hidden=true;return}
 const loaded=await Promise.allSettled(tasks);
 if(id!==sequence)return;
 for(const entry of loaded){
  if(entry.status!=='fulfilled')continue;
  const result=entry.value;
  if(result.kind==='music'){
   const note=result.complete?L('Catálogo paginado de MusicBrainz: ', 'Paged MusicBrainz catalogue: ', 'Catalogue MusicBrainz paginé : ')+result.items.length+
    L(' publicaciones registradas. Fechas de primeras ediciones catalogadas.', ' documented release groups. Dates refer to first catalogued release.', ' publications documentées. Dates de première parution.') :
    L('Catálogo parcial recuperado; consultar la fuente para posibles obras adicionales.', 'Partial catalogue returned; consult the source for further works.', 'Catalogue partiel ; consulter la source pour d’autres œuvres.');
   container.append(el('p','vhg-caption',note));
   for(const type of ['album','soundtrack','live','compilation','ep','single','remix','other']){
    const group=result.items.filter(r=>r.category===type);
    if(group.length)block(container,L(...musicTitles[type])+' ('+group.length+')',group);
   }
  }else if(result.kind==='books'){
   block(container,result.label+' ('+result.items.length+')',result.items,result.complete?
    L('Obras recuperadas mediante el índice paginado del autor.','Works retrieved from the author’s paginated catalogue.','Œuvres issues du catalogue paginé de l’auteur.'):
    L('Resultados parciales. El catálogo de origen puede contener más obras.','Partial results. The source catalogue may contain further works.','Résultats partiels ; le catalogue peut contenir davantage d’œuvres.'));
  }else block(container,result.label,result.items,result.note);
  if(result.source&&['music','books'].includes(result.kind)){
   const source=link(L('Consultar catálogo completo ↗','Browse source catalogue ↗','Consulter le catalogue complet ↗'),result.source);
   source.className='vhg-catalogue-link';container.append(source);
  }
 }
 if(!container.children.length)gallery.hidden=true;
 else if(get('vitruvia-images'))get('vitruvia-images').hidden=false;
}
function schedule(q,rows){
 query=String(q||'').trim();resultRows=Array.isArray(rows)?rows:[];
 if(!query){sequence++;gallery.hidden=true;gallery.replaceChildren();return}
 const entity=window.VitruviaCurrentEntity;
 const current=entity?.qid||entity?.wikidataId?entity:null;
 const name=current?.label||current?.catalogName||current?.canonical||query;
 void render(name,current,resultRows);
}
window.addEventListener('vitruvia:results',e=>schedule(e.detail?.query||get('query')?.value,e.detail?.rows));
window.addEventListener('vitruvia:entity',e=>schedule(get('query')?.value||query,resultRows));
window.addEventListener('vitruvia:clear',()=>schedule('',[]));
const initial=window.VitruviaSearchSnapshot;
if(initial?.query)schedule(initial.query,initial.rows);
})();
