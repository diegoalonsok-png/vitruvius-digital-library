/* Universal, source-linked cultural catalogue. Identity comes from an authority
   record; works require P800 or a direct authorship/creation relationship.
   Prominence is documentary (notable works + catalogue coverage), not a verdict. */
(()=>{'use strict';
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const lang=()=>['es','en','fr'].includes(document.documentElement.lang)?document.documentElement.lang:'es';
const L=(es,en,fr)=>lang()==='en'?en:lang()==='fr'?fr:es;
const el=(tag,cl,value)=>{const e=document.createElement(tag);if(cl)e.className=cl;if(value!==undefined)e.textContent=String(value);return e};
const link=(value,url)=>{const a=el('a',null,value);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a};
const qid=id=>/^Q\d+$/.test(id||'');
const values=(entity,property)=>(entity?.claims?.[property]||[]).filter(c=>c.rank!=='deprecated').sort((a,b)=>Number(b.rank==='preferred')-Number(a.rank==='preferred')).map(c=>c.mainsnak?.datavalue?.value).filter(v=>v!==undefined);
const ids=(entity,property)=>values(entity,property).map(v=>v.id).filter(qid);
const label=entity=>entity?.labels?.[lang()]?.value||entity?.labels?.en?.value||entity?.labels?.es?.value||entity?.labels?.fr?.value||'';
const description=entity=>entity?.descriptions?.[lang()]?.value||entity?.descriptions?.en?.value||entity?.descriptions?.es?.value||'';
const cache=new Map();
async function get(url){
 if(!cache.has(url)){
  const pending=(async()=>{
   const control=new AbortController(),timer=setTimeout(()=>control.abort(),8500);
   try{const response=await fetch(url,{signal:control.signal,headers:{Accept:'application/json'}});if(!response.ok)throw Error('HTTP '+response.status);const data=await response.json();if(data.error)throw Error('Catalogue unavailable');return data}
   finally{clearTimeout(timer)}
  })().catch(()=>{cache.delete(url);return null});
  cache.set(url,pending);
 }
 return cache.get(url);
}
async function entities(list){
 const unique=[...new Set(list.filter(qid))].slice(0,50);
 if(!unique.length)return {};
 const data=await get('https://www.wikidata.org/w/api.php?'+new URLSearchParams({action:'wbgetentities',ids:unique.join('|'),props:'labels|aliases|descriptions|claims|sitelinks',languages:'es|en|fr',format:'json',origin:'*'}));
 return data?.entities||{};
}
const relationships={architect:['P84','P287'],author:['P50'],music:['P175','P86','P50','P161','P57','P162','P58'],composer:['P86','P50','P175','P161','P57','P162'],visual:['P170','P110','P14574'],cinema:['P57','P58','P162','P161'],general:['P50','P84','P86','P170','P175','P57','P287','P61','P178']};
async function related(id,kind,offset=0){
 const properties=[...new Set([...(relationships[kind]||relationships.general),'P50','P170','P86','P175','P110','P84'])];
 const page=Math.max(0,Math.min(2000,Number(offset)||0));
 const query='SELECT DISTINCT ?work ?coverage WHERE { VALUES ?relation { '+properties.map(p=>'wdt:'+p).join(' ')+' } '+
  '?work ?relation wd:'+id+' . OPTIONAL { ?work wikibase:sitelinks ?coverage . } } ORDER BY DESC(?coverage) ?work LIMIT 40 OFFSET '+page;
 const data=await get('https://query.wikidata.org/sparql?'+new URLSearchParams({query,format:'json'}));
 const records=(data?.results?.bindings||[]).map(row=>({id:String(row.work?.value||'').match(/^https?:\/\/www\.wikidata\.org\/entity\/(Q\d+)$/)?.[1],coverage:Number(row.coverage?.value)||0})).filter(row=>qid(row.id));
 return {records,available:!!data};
}
// Genres are inferred only from the recorded P31 class or the source description.
// Unidentified material is never forced into a misleading discipline.
function mediumOf(entity,description,building){
 const types=ids(entity,'P31'),d=norm(description);
 const has=(...values)=>values.some(v=>d.includes(v));
 if(types.includes('Q3305213')||has('painting','pintura','cuadro','tableau','fresco','watercolor','watercolour','aquarelle','dibujo','drawing','etching','engraving','grabado','lithograph'))return 'painting';
 if(building)return 'architecture';
 if(types.includes('Q860861')||has('sculpture','escultura','statue','estatua','bust','busto','relief'))return 'sculpture';
 if(has('installation art','instalacion artistica','art installation','performance art','happening','assemblage'))return 'installation';
 if(has('opera','operetta','stage play','theatrical play','theatre play','ballet','obra teatral','musical theatre'))return 'theatre';
 if(types.includes('Q482994')||has('music album','studio album','album musical','album de musica','live album','album by','soundtrack album'))return 'album';
 if(has('symphony','sinfonia','sonata','concerto','concierto','chamber music','musical composition','musical work','cantata','requiem','song','cancion','oratorio','quartet','cuarteto','partitura'))return 'music';
 if(types.includes('Q571')||has('book','libro','novel','novela','poem','poema','treatise','tratado','essay','ensayo','literary work','manuscript','manuscrito'))return 'literature';
 if(types.includes('Q11424')||has('film','pelicula','movie','documentary','documental','audiovisual'))return 'cinema';
 return 'other';
}
function workRecord(entity,notable,coverage=0){
 const title=label(entity),instances=ids(entity,'P31');
 if(!qid(entity?.id)||!title||/^Q\d+$/.test(title)||instances.some(id=>['Q5','Q4167410','Q4167836','Q13406463'].includes(id)))return null;
 const desc=description(entity),claims=entity.claims||{};
 const buildingCandidate=!!claims.P84||/\b(building|house|museum|bridge|cathedral|edificio|casa|museo|puente|catedral|palacio|stadium|temple|templo|iglesia|church|chapel|capilla|villa|tower|torre|skyscraper|palais|eglise|chiesa|basilica|basilique|palazzo|biblioteca|library)\b/.test(norm(desc));
 // A date is meaningful only with its Wikidata property. An inauguration
 // (P1619) must not be silently treated as the year of design or construction.
 const medium=mediumOf(entity,desc,buildingCandidate),building=medium==='architecture';
 const dateProps=building?['P571','P1619','P577']:medium==='painting'?['P571','P577']:['P577','P571','P575'];
 const candidate=dateProps.map(property=>{
  const statement=(entity.claims?.[property]||[]).find(c=>c.rank!=='deprecated'&&
   typeof c.mainsnak?.datavalue?.value?.time==='string');
  return statement?{property,statement,time:statement.mainsnak.datavalue.value.time}:null;
 }).find(Boolean);
 const year=candidate?.time.match(/^([+-])(\d+)/);
 const precision=candidate?.statement?.mainsnak?.datavalue?.value?.precision;
 const numericYear=year&&Number(precision??9)>=9?Number(year[2])*(year[1]==='-'?-1:1):null;
 const dateProperty=candidate?.property||'';
 const dateKind=dateProperty==='P1619'?'opening':dateProperty==='P571'?'inception':dateProperty==='P577'?'publication':dateProperty==='P575'?'discovery':'undated';
 const dateReferenced=!!candidate?.statement?.references?.length;
 const site=entity.sitelinks?.[lang()+'wiki']||entity.sitelinks?.enwiki||entity.sitelinks?.eswiki;
 const wikiLang=site?.site?.replace(/wiki$/,'');
 const href=site?.url||(wikiLang&&site?.title?'https://'+wikiLang+'.wikipedia.org/wiki/'+encodeURIComponent(site.title.replace(/ /g,'_')):'https://www.wikidata.org/wiki/'+entity.id);
 const picture=values(entity,'P18').find(x=>typeof x==='string')||'';
 const planFile=values(entity,'P3311').find(x=>typeof x==='string')||'';
 const commonsFile=file=>file?'https://commons.wikimedia.org/wiki/Special:FilePath/'+encodeURIComponent(file.replace(/ /g,'_')):'';
 return {id:entity.id,title,description:desc,year:numericYear,date:numericYear===null?'':numericYear<0?Math.abs(numericYear)+' '+L('a. C.','BCE','av. J.-C.'):String(numericYear),
  dateKind,dateProperty,dateReferenced,
  href,picture,image:commonsFile(picture),plan:commonsFile(planFile),notable,coverage:Math.max(coverage,Object.keys(entity.sitelinks||{}).filter(x=>/wiki$/.test(x)).length),building,medium,creatorIds:ids(entity,'P170'),
  photoTitle:entity.sitelinks?.enwiki?.title||site?.title||title,wikiLang,wikiTitle:site?.title||'',aliases:Object.values(entity.labels||{}).map(x=>x.value)};
}
function compare(a,b,order='year'){
 if(order==='year')return (a.year??99999)-(b.year??99999)||a.title.localeCompare(b.title);
 return Number(b.notable)-Number(a.notable)||b.coverage-a.coverage||(a.year??99999)-(b.year??99999)||a.title.localeCompare(b.title);
}
async function catalogue(identity,kind,offset=0){
 if(!qid(identity?.wikidataId))return {works:[],available:false};
 const id=identity.wikidataId;
 const [subject,reverse]=await Promise.all([offset?Promise.resolve({}):entities([id]),related(id,kind,offset)]);
 const creator=subject[id];
 const notable=offset?[]:[...new Set([...ids(creator,'P800'),...(identity.notableWorkIds||[]).filter(qid)])].slice(0,40);
 const all=[...new Set([...notable,...reverse.records.map(x=>x.id)])].slice(0,50);
 const records=await entities(all);
 const works=all.map(work=>workRecord(records[work],notable.includes(work),reverse.records.find(x=>x.id===work)?.coverage)).filter(w=>w&&(w.medium!=='painting'||w.creatorIds.includes(id))).sort((a,b)=>compare(a,b,'year'));
 return {works,available:!!creator||reverse.available,partial:!creator||!reverse.available,hasMore:reverse.available&&reverse.records.length===40};
}
function galleryStyle(){
 if(document.getElementById('vitruvia-painting-gallery-style'))return;
 const style=el('style');style.id='vitruvia-painting-gallery-style';
 style.textContent='.cultural-painting-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,150px),1fr));gap:12px;align-items:start}.cultural-painting-grid .cultural-work{display:flex!important;flex-direction:column!important;min-width:0;width:100%;box-sizing:border-box}.cultural-painting-grid .web-dossier-card-body{min-width:0;width:100%}.cultural-painting-grid .painting-expand{display:block;width:100%;background:transparent;border:0;padding:0;cursor:zoom-in;color:inherit}.cultural-painting-grid .painting-expand img{display:block;width:100%;height:160px;object-fit:contain;background:rgba(128,128,128,.08)}.cultural-painting-grid .web-dossier-meta{font-size:12px}.vitruvia-painting-dialog{width:min(94vw,1100px);max-height:92vh;background:#151515;color:#eee;border:1px solid #888;border-radius:10px;padding:16px;overflow:auto}.vitruvia-painting-dialog::backdrop{background:rgba(0,0,0,.8)}.vitruvia-painting-dialog img{max-width:100%;max-height:72vh;object-fit:contain;display:block;margin:12px auto}.vitruvia-painting-dialog a{color:inherit}.vitruvia-painting-dialog button{float:right;color:inherit;background:transparent;border:1px solid #777;border-radius:5px;padding:8px;cursor:pointer}';
 document.head.append(style);
}
function openPainting(work,src,sourceUrl,fullImage){
 const dialog=el('dialog','vitruvia-painting-dialog');
 const close=el('button',null,L('Cerrar ×','Close ×','Fermer ×'));close.type='button';
 close.addEventListener('click',()=>dialog.close());
 const heading=el('h3',null,work.title+' · '+(work.date||L('Fecha no registrada','Date not recorded','Date non renseignée')));
 const img=el('img');img.src=fullImage||src;img.alt=work.title;
 img.addEventListener('error',()=>{if(img.src!==src)img.src=src;else img.remove()},{once:true});
 dialog.append(close,heading,img,el('p',null,work.description||''),link(L('Imagen original y licencia','Original image and license','Image originale et licence'),sourceUrl),el('span',null,' · '),link(L('Ficha de la obra','Work record','Notice de l’œuvre'),work.href));
 document.body.append(dialog);dialog.addEventListener('close',()=>dialog.remove(),{once:true});
 if(typeof dialog.showModal==='function')dialog.showModal();else{dialog.remove();window.open(sourceUrl,'_blank','noopener,noreferrer')}
}
async function preview(item,work,valid){
 let source='',href=work.href,fullImage='';
 if(work.picture){
  const d=await get('https://commons.wikimedia.org/w/api.php?'+new URLSearchParams({action:'query',titles:'File:'+work.picture,prop:'imageinfo',iiprop:'url',iiurlwidth:'420',format:'json',origin:'*'}));
  const info=Object.values(d?.query?.pages||{}).find(x=>x.imageinfo?.[0])?.imageinfo?.[0];
  source=info?.thumburl||info?.url||'';fullImage=info?.url||source;href=info?.descriptionurl||href;
 }
 if(!source&&work.medium!=='painting'&&work.wikiLang&&work.wikiTitle){
  const d=await get('https://'+work.wikiLang+'.wikipedia.org/w/api.php?'+new URLSearchParams({action:'query',titles:work.wikiTitle,redirects:'1',prop:'pageimages',piprop:'thumbnail',pithumbsize:'420',pilicense:'any',format:'json',origin:'*'}));
  const page=Object.values(d?.query?.pages||{}).find(x=>x.thumbnail?.source);
  source=page?.thumbnail?.source||'';
 }
 if(!valid()||!item.isConnected)return;
 if(work.medium==='painting'){
  if(!/^https:\/\//.test(source)){
   item.prepend(el('p','context-note',L('Imagen de la obra no disponible','Artwork image unavailable','Image de l’œuvre indisponible')));return;
  }
  galleryStyle();
  const button=el('button','painting-expand');button.type='button';button.setAttribute('aria-label',L('Ampliar ','Enlarge ','Agrandir ')+work.title);
  const image=el('img');image.src=source;image.alt=work.title;image.loading='lazy';image.decoding='async';
  image.addEventListener('error',()=>button.replaceWith(el('p','context-note',L('Imagen no disponible','Image unavailable','Image indisponible'))),{once:true});
  button.append(image);button.addEventListener('click',()=>openPainting(work,source,href,/^https:\/\//.test(fullImage)?fullImage:''));item.prepend(button);return;
 }
 if(!/^https:\/\//.test(source))return;
 const a=link('',href);a.className='web-dossier-cover-link';
 const img=el('img','web-dossier-cover');img.src=source;img.alt=work.title;img.loading='lazy';img.decoding='async';img.addEventListener('error',()=>a.remove());a.append(img);item.prepend(a);
}
function showWorks(root,works,valid){
 galleryStyle();
 const controls=el('label','cultural-order',L('Orden de las obras','Works order','Ordre des œuvres'));
 const select=el('select');select.setAttribute('aria-label',L('Orden de las obras culturales','Cultural works order','Ordre des œuvres culturelles'));
 for(const [value,text] of [['year',L('Más antiguas primero','Oldest first','Plus anciennes d’abord')],['importance',L('Importancia documental','Documentary prominence','Importance documentaire')]]){const option=el('option',null,text);option.value=value;select.append(option)}
 controls.append(select);root.append(controls);
 root.append(el('p','web-dossier-count',L(
  'Registros recuperados: '+works.length+'. Orden por la primera fecha tipificada disponible (inicio, apertura o publicación); las obras sin fecha van al final. No es un catálogo exhaustivo.',
  'Retrieved records: '+works.length+'. Ordered by earliest available typed date (inception, opening or publication); undated works follow. Not an exhaustive catalogue.',
  'Notices récupérées : '+works.length+'. Classées par date qualifiée (conception, ouverture ou publication) ; notices non datées en dernier. Catalogue non exhaustif.')));
 const stack=el('div','web-dossier-stack cultural-work-stack');root.append(stack);
 const cards=new Map();const previews=new Set();
 // First architectural drawing is expanded for the earliest documented
 // building, not for an unrelated painting or book in the same catalogue.
 let architecturalPreviewUsed=false;
 const limit=works.length;
 for(const work of works){
  let item;
  if(work.building){
   item=el('article','architecture-work-item cultural-building');item.append(link(work.title+' ↗',work.href));
   if(work.date)item.append(el('p','architecture-work-meta',
    (work.dateKind==='opening'?L('Apertura','Opening','Ouverture'):
     work.dateKind==='inception'?L('Inicio / concepción','Inception','Conception'):
     work.dateKind==='publication'?L('Publicación','Publication','Publication'):
     work.dateKind==='discovery'?L('Hallazgo','Discovery','Découverte'):
     L('Fecha registrada','Recorded date','Date enregistrée'))+': '+work.date+
    ' · Wikidata '+work.dateProperty+(work.dateReferenced?' · '+L('con referencia','with citation','avec référence'):
     ' · '+L('sin referencia de origen en el dato','no cited source in this claim','sans source citée dans la déclaration'))));
   if(work.notable)item.append(el('span','cultural-notable',L('Obra destacada','Notable work','Œuvre notable')));
   item.append(link('Wikidata ↗','https://www.wikidata.org/wiki/'+work.id));stack.append(item);
   window.VitruviaArchitectVisuals?.enhance(item,{...work,previewDrawings:!architecturalPreviewUsed});
   architecturalPreviewUsed=true;
  }else{
   item=el('article','web-dossier-card cultural-work');const body=el('div','web-dossier-card-body');
   body.append(link(work.title+' ↗',work.href));
   const dateValue=work.date?
    (work.dateKind==='publication'?L('Publicación','Publication','Publication'):
     work.dateKind==='inception'?L('Inicio','Inception','Conception'):
     work.dateKind==='opening'?L('Apertura','Opening','Ouverture'):L('Fecha','Date','Date'))+
    ': '+work.date+' · '+work.dateProperty:'';
   body.append(el('p','web-dossier-meta',[dateValue||(work.medium==='painting'?L('Fecha de creación no registrada con precisión anual','Creation year not recorded precisely','Année de création non renseignée précisément'):''),work.notable?L('Obra destacada','Notable work','Œuvre notable'):'','Wikidata · '+work.id].filter(Boolean).join(' · ')));
   if(work.description)body.append(el('p','web-dossier-description',work.description));
   body.append(link(L('Ficha y fuentes ↗','Record and sources ↗','Fiche et sources ↗'),'https://www.wikidata.org/wiki/'+work.id));item.append(body);stack.append(item);
   // Observe only after the card is mounted in its final group.
   item._vitruviaWork=work;
  }
  item.hidden=cards.size>=limit;cards.set(work.id,item);
 }
 function arrange(){
  stack.replaceChildren();
  const order=['painting','sculpture','installation','theatre','music','album','literature','cinema','architecture','other'];
  const labels={
   painting:L('Pinturas, dibujos y grabados','Paintings, drawings and prints','Peintures, dessins et estampes'),
   sculpture:L('Esculturas y relieves','Sculptures and reliefs','Sculptures et reliefs'),
   installation:L('Instalaciones y acciones artísticas','Installations and performances','Installations et performances'),
   theatre:L('Ópera, teatro y ballet','Opera, theatre and ballet','Opéra, théâtre et ballet'),
   music:L('Composiciones y obras musicales','Musical compositions','Compositions musicales'),
   album:L('Álbumes y registros sonoros','Albums and recordings','Albums et enregistrements'),
   literature:L('Libros, poesía y escritos','Books and writings','Livres et écrits'),
   cinema:L('Cine y audiovisuales','Cinema and audiovisual','Cinéma et audiovisuel'),
   architecture:L('Arquitectura y construcciones','Architecture and buildings','Architecture et bâtiments'),
   other:L('Otras obras sin género determinado','Other works with unspecified genre','Autres œuvres sans genre défini')
  };
  const groups=new Map();
  for(const work of [...works].sort((a,b)=>compare(a,b,select.value))){
   const key=order.includes(work.medium)?work.medium:'other';
   if(!groups.has(key))groups.set(key,[]);
   groups.get(key).push(work);
  }
  for(const key of order){
   const groupWorks=groups.get(key);
   if(!groupWorks?.length)continue;
   const section=el('section','cultural-medium-group');
   section.append(el('h5','context-section-title',labels[key]+' · '+groupWorks.length));
   const gallery=key==='painting'?el('div','cultural-painting-grid'):section;if(gallery!==section)section.append(gallery);
   // Progressive reveal: show a documented chronological (or prominence)
   // first set, then expand on demand. Offscreen covers stay lazy-loaded.
   let visible=0;
   const batch=8;
   const reveal=()=>{
    const end=Math.min(groupWorks.length,visible+batch);
    for(;visible<end;visible++){
     const work=groupWorks[visible],item=cards.get(work.id);gallery.append(item);
     if(item._vitruviaWork&&!previews.has(work.id)){
      previews.add(work.id);
      if(typeof IntersectionObserver!=='undefined'){
       const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)&&item.isConnected){observer.disconnect();void preview(item,work,valid)}},{rootMargin:'200px'});observer.observe(item);
      }else queueMicrotask(()=>{if(item.isConnected)void preview(item,work,valid)});
     }
    }
    if(more){more.hidden=visible>=groupWorks.length;
     more.textContent=L('Mostrar más obras','Show more works','Afficher plus d’œuvres')+' · '+(groupWorks.length-visible);}
   };
   const more=groupWorks.length>batch?el('button','cultural-show-more'):null;
   if(more){more.type='button';more.addEventListener('click',reveal)}
   stack.append(section);reveal();
   if(more)section.append(more);
  }
 }
 select.addEventListener('change',arrange);
 arrange();
}
/* Institutional multidisciplinary catalogue supplement, never an invented work. */
const ACADEMIC_DOSSIERS={
 Q4724:{
  heading:"Le Corbusier · pintura, escultura, libros y arquitectura",
  notice:"UNESCO reconoce 17 sitios arquitectónicos (2016); la inscripción no incluye toda la obra plástica. La Fundación distingue su producción personal y las esculturas realizadas con Joseph Savina.",
  groups:[
   ["Pintura","Más de 450 pinturas realizadas","https://www.fondationlecorbusier.fr/en/le-corbusier/works/art-works/painting/",["La Cheminée (1918)","Nature morte au siphon (1921)","Taureau I (1952)"]],
   ["Escultura","44 esculturas creadas junto con Joseph Savina","https://www.fondationlecorbusier.fr/en/le-corbusier/works/art-works/sculpture/",["Demi relief (1946)","Eau, ciel, terre (1954)","Femme dansant (1954)"]],
   ["Libros del autor","Cerca de 40 libros publicados","https://www.fondationlecorbusier.fr/en/le-corbusier/works/books/",["Vers une architecture (1923)","La Ville radieuse (1935)","Le Modulor (1950)","Le poème de l’angle droit (1955)"]],
   ["Patrimonio Mundial · arquitectura","17 sitios UNESCO inscritos en 2016","https://whc.unesco.org/en/list/1321/",["Villa Savoye","Unité d’habitation de Marseille","Casa Curutchet (La Plata)"]]
  ]
 },
 Q177692:{
  heading:"Andrea Palladio · libros, tratados y arquitectura",
  notice:"Separar las obras escritas por Palladio de su trabajo como editor y de la bibliografía posterior sobre él.",
  groups:[
   ["Libros del autor · 1554","Guías históricas de Roma","https://mediateca.palladiomuseum.org/palladio/oggetto.php?id=67",["L’antichità di Roma (1554)","Descritione de le chiese di Roma (1554)"]],
   ["Tratado del autor · 1570","Primera edición, ejemplar documentado","https://mediateca.palladiomuseum.org/palladio/oggetto.php?id=3",["I quattro libri dell’architettura (1570)"]],
   ["Actividad editorial","Catálogo de impresos antiguos","https://mediateca.palladiomuseum.org/palladio/oggetti.php?TSK=L",["I commentari di C. Giulio Cesare (1575) · edición, no autoría de Palladio"]]
  ]
 }
};
function renderInstitutionalDossier(root,id){
 const data=ACADEMIC_DOSSIERS[id]||ACADEMIC_DOSSIERS[id==='Q12829680'?'Q177692':id];if(!data)return;
 const section=el('section','cultural-academic-dossier');
 section.append(el('h4','context-section-title',data.heading),el('p','context-note',data.notice));
 for(const [heading,summary,url,examples] of data.groups){
  const group=el('div','cultural-academic-group');
  group.append(el('h5','context-section-title',heading),el('p','context-note',summary));
  const list=el('ul','cultural-academic-examples');
  for(const title of examples)list.append(el('li',null,title));
  group.append(list,link(L('Catálogo institucional · imágenes y cubiertas ↗','Institutional catalogue · images and covers ↗','Catalogue institutionnel · images et couvertures ↗'),url));
  section.append(group);
 }
 section.append(el('p','context-note',L('Selección documentada, no inventario exhaustivo; las imágenes, tapas y licencias se consultan en la fuente.','Documented selection, not a complete inventory; consult the source for images, covers and licenses.','Sélection documentaire non exhaustive ; images, couvertures et licences à la source.')));
 root.append(section);
}

async function render(root,identity,kind,valid){
 const section=el('section','cultural-notable-works');
 section.append(el('h4','context-section-title',kind==='architect'?L('Obras de arquitectura e ingeniería','Architecture and engineering works','Architecture et ingénierie'):L('Obras documentadas por género y fecha','Documented works by medium and date','Œuvres documentées par genre et date')));
 const status=el('p','context-note',L('Buscando obras e imágenes documentadas…','Finding documented works and images…','Recherche des œuvres et images documentées…'));section.append(status);root.append(section);
 renderInstitutionalDossier(root,identity?.wikidataId);
 const result=await catalogue(identity,kind);
 if(!valid()||!section.isConnected)return [];
 status.remove();
 const works=result.works.slice();
 const content=el('div','cultural-works-recovered');section.append(content);
 if(works.length)showWorks(content,works,valid);
 else content.append(el('p','context-note',result.available?
  L('No se recuperaron obras con atribución directa en este catálogo.','No directly attributed works were retrieved from this catalogue.','Aucune œuvre directement attribuée retrouvée dans ce catalogue.'):
  L('El catálogo de obras no está disponible ahora.','Works catalogue temporarily unavailable.','Catalogue des œuvres temporairement indisponible.')));
 // Non-blocking chronology: dates and attributed works retain Wikidata provenance.
 window.dispatchEvent(new CustomEvent("vitruvia:cultural-works",{detail:{wikidataId:identity.wikidataId,works:works.slice()}}));
 if(result.hasMore){
  const more=el('button','context-biblio-more',L('Cargar más obras documentadas','Load more sourced works','Charger plus d’œuvres documentées'));
  more.type='button';let offset=40;
  more.addEventListener('click',async()=>{
   if(more.disabled)return;more.disabled=true;
   more.textContent=L('Consultando más obras…','Finding more works…','Recherche d’autres œuvres…');
   try{
    const next=await catalogue(identity,kind,offset);
    if(!valid())return;
    if(!next.available)throw Error('Source temporarily unavailable');
    const seen=new Set(works.map(w=>w.id));
    for(const item of next.works)if(!seen.has(item.id)){works.push(item);seen.add(item.id)}
    offset+=40;
    if(next.works.length){content.replaceChildren();showWorks(content,works,valid)}
    window.dispatchEvent(new CustomEvent("vitruvia:cultural-works",{detail:{wikidataId:identity.wikidataId,works:works.slice()}}));
    more.hidden=!next.hasMore||next.works.length===0||offset>2000;
    if(!more.hidden)more.textContent=L('Cargar más obras documentadas','Load more sourced works','Charger plus d’œuvres documentées');
   }catch(_){if(valid())more.textContent=L('Fuente no disponible · reintentar','Source unavailable · retry','Source indisponible · réessayer')}
   finally{if(valid())more.disabled=false}
  });
  section.append(more);
 }
 section.append(link(L('Consultar el catálogo de origen ↗','Open source catalogue ↗','Consulter le catalogue source ↗'),'https://www.wikidata.org/wiki/'+identity.wikidataId));
 return works;
}
window.VitruviaCulturalWorks={render,catalogue,compare,workRecord};
})();
