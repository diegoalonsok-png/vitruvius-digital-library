/* Question intent routing: separate research questions from entity names.
 * Editorial answers are narrowly scoped, explicitly sourced, not generated. */
(function(root){
'use strict';
const norm=s=>String(s||'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[¿?¡!.,;:’']/g,' ').replace(/\s+/g,' ').trim();

// Global prominence questions: a constrained, reusable structured retrieval route.
// Sitelink count measures encyclopedic coverage, NOT artistic quality or fame.
const occupations=[
 {id:'Q42973',es:'arquitectos',en:'architects',fr:'architectes',aliases:'arquitecto arquitectos arquitecta arquitectas architect architects architecte architectes'},
 {id:'Q1028181',es:'pintores',en:'painters',fr:'peintres',aliases:'pintor pintores pintora pintoras painter painters peintre peintres'},
 {id:'Q4964182',es:'filósofos',en:'philosophers',fr:'philosophes',aliases:'filosofo filosofos filosofa filosofas philosopher philosophers philosophe philosophes'},
 {id:'Q36180',es:'escritores',en:'writers',fr:'écrivains',aliases:'escritor escritores escritora escritoras writer writers ecrivain ecrivains ecrivaine ecrivaines'}
];
function editDistance(a,b){
 let prev=Array.from({length:b.length+1},(_,i)=>i);
 for(let i=1;i<=a.length;i++){const row=[i];for(let j=1;j<=b.length;j++)row[j]=Math.min(prev[j]+1,row[j-1]+1,prev[j-1]+Number(a[i-1]!==b[j-1]));prev=row}return prev[b.length];
}
function globalOccupation(query){
 const q=norm(query);
 let m=q.match(/^(?:cuales son|quienes son|cual es|quien es|quienes fueron|cual fue|quien fue|que) (?:los |las |el |la )?([a-z]+) mas (?:famosos?|famosas?|conocidos?|conocidas?|reconocidos?|reconocidas?) (?:del mundo|de la historia|de todos los tiempos)$/);
 let locale='es';
 if(!m){m=q.match(/^(?:who|what|which) (?:are|is|were|was) (?:the )?most (?:famous|well known|renowned) ([a-z]+) (?:in the world|of all time|in history)$/);locale='en'}
 if(!m){m=q.match(/^(?:quels sont|quelles sont|qui sont|quel est) (?:les |le |la )?([a-z]+) (?:les |le |la )?plus (?:celebres?|connus?|connues?) (?:du monde|de l histoire|de tous les temps)$/);locale='fr'}
 if(!m)return null;
 const word=m[1];const exact=occupations.filter(o=>o.aliases.split(' ').includes(word));
 const candidates=exact.length?exact:word.length>=6?occupations.filter(o=>o.aliases.split(' ').some(a=>editDistance(word,a)===1)):[];
 if(candidates.length!==1)return null;
 const o=candidates[0];return {id:o.id,locale,term:o[locale]};
}
function occupationQuery(occupation){
 if(!occupations.some(o=>o.id===occupation?.id))return null;
 const locale=['es','en','fr'].includes(occupation.locale)?occupation.locale:'en';
 return 'SELECT ?person ?personLabel ?personDescription ?links WHERE { { SELECT DISTINCT ?person ?links WHERE { ?person wdt:P106 wd:'+occupation.id+'; wdt:P31 wd:Q5; wikibase:sitelinks ?links. } ORDER BY DESC(?links) ?person LIMIT 12 } SERVICE wikibase:label { bd:serviceParam wikibase:language "'+locale+',en". } } ORDER BY DESC(?links) ?person';
}
function parseOccupation(data){
 const seen=new Set(),out=[];
 for(const b of data?.results?.bindings||[]){
  const id=String(b.person?.value||'').match(/^https?:\/\/www\.wikidata\.org\/entity\/(Q\d+)$/)?.[1],name=String(b.personLabel?.value||'').trim(),links=Number(b.links?.value);
  if(!id||seen.has(id)||!name||/^Q\d+$/.test(name)||!Number.isSafeInteger(links)||links<1)continue;
  seen.add(id);out.push({id,name:name.slice(0,180),description:String(b.personDescription?.value||'').slice(0,350),links});
 }
 return out.sort((a,b)=>b.links-a.links).slice(0,10);
}

function architecturalVisual(query){
 const q=norm(query).replace(/\b(?:arquictura|arquitetura|arqitectura|arqutectura|arquitecura)\b/g,'arquitectura');
 const kinds=[];
 if(/\b(?:plantas?|planos?|floor plans?|ground plans?|grundriss|plans? d architecture|plans? architecturaux)\b/.test(q))kinds.push('plan');
 if(/\b(?:cortes?|secciones?|sections?|coupes?|schnitt)\b/.test(q))kinds.push('section');
 if(/\b(?:alzados?|fachadas?|elevations?|facades?|ansicht)\b/.test(q))kinds.push('elevation');
 if(!kinds.length||/^(?:que es|que son|what is|what are|como (?:se|hacer|dibujar)|how to|pourquoi|por que)\b/.test(q))return null;
 const arch=/\b(?:arquitectura|architecture|arquitectonic[oa]s?|architectural|edificios?|buildings?|bauhaus|corbusier|palladio|wright|mies|villa|casas?|houses?|templos?|temples?|catedral(?:es)?|cathedrals?)\b/.test(q);
 if(!arch||/\b(?:plantas medicinales|plantas electricas|power plants|botanica|botany|cortes de pelo|haircuts)\b/.test(q))return null;
 const modern=/\b(?:arquitectura moderna|modern architecture|architecture moderne|movimiento moderno|modern movement)\b/.test(q);
 const subject=q.replace(/^(?:me mostras|me muestras|me podes mostrar|me puedes mostrar) +/,'').replace(/^(?:(?:por favor|please) )?(?:mostrar(?:me)?|mostra(?:me)?|buscar(?:me)?|busca(?:me)?|ver|quiero ver|show(?: me)?|find|display|montre(?: moi)?|afficher|rechercher) +/,'').trim();
 const topic=subject.replace(/\b(?:plantas?|planos?|floor plans?|ground plans?|grundriss|cortes?|secciones?|sections?|coupes?|schnitt|alzados?|fachadas?|elevations?|facades?|ansicht)\b/g,' ').replace(/\b(?:de|del|la|las|el|los|of|the|and|y|et|des|du|d)\b/g,' ').replace(/\s+/g,' ').trim();
 const broadModern=modern&&/^(?:arquitectura moderna|modern architecture|architecture moderne|movimiento moderno|modern movement)$/.test(topic);
 const terms={plan:'"floor plan"',section:'"architectural section"',elevation:'"architectural elevation"'};
 const queries=[];
 for(const k of kinds){queries.push((modern?'"modern architecture"':topic)+' '+terms[k]);if(broadModern){for(const name of ['Bauhaus Dessau','Frank Lloyd Wright','Mies van der Rohe'])queries.push(name+' '+terms[k]);}}
 return {kinds,subject,topic,modern:broadModern,queries:[...new Set(queries)].slice(0,6)};
}
function drawingEvidence(title,description,kinds){
 const name=norm(title).replace(/_/g,' '),desc=norm(description).replace(/_/g,' ');
 const rules={plan:/\b(?:floor plans?|ground plans?|ground floor plan|first floor plan|site plans?|architectural plans?|grundriss(?:e)?|planta(?:s)? arquitectonica(?:s)?|planta baja|plan du|plan de masse|plan sch[eé]matique|plan of the)\b/,section:/\b(?:architectural sections?|cross sections?|building sections?|sectional drawings?|schnitt|coupe architecturale|seccion arquitectonica|corte arquitectonico)\b/,elevation:/\b(?:architectural elevations?|building elevations?|elevation drawings?|front elevation|side elevation|ansicht|alzado|elevation architecturale|facade drawing)\b/};
 return kinds.some(k=>rules[k]?.test(name+' '+desc));
}


// Direct reading requests are actions, not encyclopedic entity lookups.
function readingIntent(query){
 const raw=String(query||'').trim().replace(/^[¿¡]+|[?!]+$/g,'').trim().replace(/^(?:me gustar[ií]a leer|me pod[eé]s mostrar el libro|me puedes mostrar el libro)\s+/i,'leer ');
 const patterns=[['es',/^(?:(?:por favor|puedes|pod[eé]s|podr[ií]as|me dej[aá]s) +)?(?:dejarme leer|dejame leer|d[eé]jame leer|quiero leer|leer|abrir(?: el libro)?|mostrame el texto completo de|mu[eé]strame el texto completo de|mostrar el texto completo de|dame el texto completo de|buscar (?:el libro|una edici[oó]n) de) +/i],['en',/^(?:(?:please|can you) +)?(?:i want to read|let me read|read|open (?:the book )?|show me the full text of) +/i],['fr',/^(?:je veux lire|laisse moi lire|lire|ouvrir(?: le livre)?|montre moi le texte integral de) +/i]];
 for(const [locale,rx] of patterns){
  if(!rx.test(raw))continue;
  let title=raw.replace(rx,'').trim().replace(/^(?:un libro (?:libre de derechos|de dominio p[uú]blico) (?:como|titulado)|el libro titulado|el libro|the book) +/i,'').replace(/\s+(?:libre de derechos|de dominio p[uú]blico|gratis|gratuitamente|in the public domain|for free|du domaine public)$/i,'').trim();
  if(!title||title.length>160||/^(?:sobre|acerca de|about|sur|un libro|a book|un livre)\b/i.test(title))return null;
  const language=title.match(/\s+(?:en|in) (espa[nñ]ol|castellano|ingl[eé]s|franc[eé]s|spanish|english|french|fran[cç]ais|lat[ií]n|latin|griego antiguo|griego|ancient greek|greek)$/i);
  const requested=language?norm(language[1]):'';
  if(language)title=title.slice(0,language.index).trim();
  const lang=/^(?:espanol|castellano|spanish)$/.test(requested)?'es':/^(?:ingles|english)$/.test(requested)?'en':/^(?:frances|french|francais)$/.test(requested)?'fr':/^(?:latin)$/.test(requested)?'la':/^(?:griego antiguo|griego|ancient greek|greek)$/.test(requested)?'grc':locale;
  if(!title)return null;
  return {title,locale,language:lang};
 }
 return null;
}
const readingKey=s=>norm(s).replace(/^(?:el|la|los|las|the|le|les|l) +/,'').replace(/\s+/g,' ').trim();
function registeredReading(intent){
 const key=readingKey(intent.title);
 if(intent.language==='es'&&/^(?:(?:don )?quijote(?: de la mancha)?|el ingenioso hidalgo don quijote de la mancha)(?: de (?:miguel de )?cervantes(?: saavedra)?)?$/.test(key))
  return [{id:2000,title:'Don Quijote',author:'Miguel de Cervantes Saavedra',language:'es',url:'https://www.gutenberg.org/files/2000/2000-h/2000-h.htm',record:'https://www.gutenberg.org/ebooks/2000',reader:'classics-simple-parallel.html?work=gutenberg-2000&source=gutenberg'}];
 return [];
}

const readingAliases={'homer-iliad':['iliada','iliad'],'homer-odyssey':['odisea','odyssey'],'plato-republic':['republica de platon','republica','republic'],'plato-symposium':['banquete de platon','banquete','symposium'],'aristotle-poetics':['poetica de aristoteles','poetica','poetics'],'virgil-aeneid':['eneida','aeneid'],'marcus-aurelius-meditations':['meditaciones de marco aurelio','meditaciones','meditations'],'caesar-gallico':['guerra de las galias','guerra de las galias de julio cesar','gallic war'],'cicero-officiis':['los deberes','on duties'],'apuleius-metamorphoses':['asno de oro','golden ass','metamorfosis de apuleyo'],'seneca-de-brevitate':['brevedad de la vida','on the shortness of life'],'xenophon-anabasis':['anabasis','anabasis de jenofonte'],'vitruvius':['de architectura','los diez libros de arquitectura','diez libros de arquitectura','de architectura de vitruvio']};
function libraryReadingCandidates(entries,intent){
 const key=readingKey(intent.title),groups=new Map();
 for(const e of entries||[]){
  if(!/^[a-z0-9-]{3,100}$/.test(e.workId||'')||!['json-passages','structured-bilingual','html-text'].includes(e.format)||!e.title||!e.language||! /^(?:classics-text-reader|lector-bilingue)\.html\?[^#\s<>]+$/.test(e.reader||''))continue;
  if(!groups.has(e.workId))groups.set(e.workId,[]);groups.get(e.workId).push(e);
 }
 const explicit=[...groups].filter(([id])=>(readingAliases[id]||[]).some(a=>readingKey(a)===key));
 const matches=explicit.length?explicit:[...groups].filter(([id,all])=>all.some(e=>[e.title,...String(e.title).split(' · ')].some(t=>readingKey(t)===key)));
 if(matches.length!==1)return [];
 const [id,all]=matches[0],seen=new Set(),out=[];
 for(const e of all.sort((a,b)=>Number(b.language===intent.language)-Number(a.language===intent.language)||Number(!!b.sha256)-Number(!!a.sha256))){
  if(seen.has(e.language))continue;seen.add(e.language);
  out.push({id,title:e.title,author:e.author||'',language:e.language,reader:e.reader,record:'bibliotheca-graeca-latina.html?work='+encodeURIComponent(id),local:true,source:e.sourceDescription||'',requested:e.language===intent.language});
 }
 return out.slice(0,6);
}
let readingRegistryPromise=null;
function readingRegistry(){
 if(!readingRegistryPromise){
  const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),4500);
  readingRegistryPromise=fetch('data/classics-corpus/search-registry.json',{signal:ctl.signal}).then(r=>{if(!r.ok)throw Error('registry');return r.json()}).then(d=>d.entries||[]).catch(()=>{readingRegistryPromise=null;return []}).finally(()=>clearTimeout(timer));
 }
 return readingRegistryPromise;
}

function publicReadingCandidates(data,intent){
 const key=readingKey(intent.title).replace(/\b(?:de|by|par)\s+.+$/,'').trim();
 const all=readingKey(intent.title);const out=[],seen=new Set();
 for(const b of data?.results||[]){
  if(b.copyright!==false||!Number.isSafeInteger(b.id)||b.id<1||seen.has(b.id)||!b.languages?.includes(intent.language))continue;
  const title=String(b.title||'').trim(),normalized=readingKey(title);
  const author=(b.authors||[]).map(a=>String(a.name||'')).filter(Boolean).join('; ');
  const titleMatch=normalized===all||normalized.startsWith(all+':')||normalized.startsWith(all+' ;')||normalized.startsWith(all+' ');
  const authorMatch=key!==all&&key.length>=4&&(normalized===key||normalized.startsWith(key+' '))&&all.slice(key.length).replace(/^(?: de | by | par )/,'').split(' ').every(word=>norm(author).includes(word));
  if(!title||(!titleMatch&&!authorMatch))continue;
  const html=Object.entries(b.formats||{}).find(([type,url])=>/^text\/html(?:;|$)/i.test(type)&&/^https:\/\/www\.gutenberg\.org\/(?:files|cache\/epub|ebooks)\//.test(url))?.[1];
  if(!html)continue;seen.add(b.id);
  out.push({id:b.id,title,author,language:intent.language,url:html,record:'https://www.gutenberg.org/ebooks/'+b.id});
 }
 return out.slice(0,5);
}

function plan(query){
 const q=norm(query);
 if(!q)return null;
 const reading=readingIntent(query);
 if(reading)return {kind:'reading',topic:reading.title,reading,reviewed:null,queries:[]};
 const definition=q.match(/^(?:que significa|cual es el significado(?: latino| griego)? de|definicion de|what does|meaning of|definition of|que signifie|definition de)\s+(.+?)\s*(?: mean)?$/)||q.match(/^(?:que es (?:el|la|un|una))\s+(.+)$/);
 if(definition){const topic=definition[1].trim();return {kind:'definition',topic,reviewed:null,queries:[topic]};}
 const examples=q.match(/^(?:dame|muestra|busca|give me|show me|donne moi|montre moi)\s+(?:ejemplos|examples|exemples)\s+(?:de|of)\s+(.+)$/);
 if(examples){return {kind:'examples',topic:examples[1],reviewed:null,queries:[examples[1]]};}
 const visual=architecturalVisual(query);
 if(visual)return {kind:'architectural-visual',topic:visual.topic,visual,reviewed:null,queries:[]};
 const occupation=globalOccupation(query);
 if(occupation)return {kind:'evaluation',topic:occupation.term+({es:' famosos',en:' famous',fr:' célèbres'}[occupation.locale]||''),reviewed:null,queries:[],occupation};
 const ranking=/\b(?:mas (?:famos[oa]s?|importantes?|influyentes?|conocid[oa]s?|reconocid[oa]s?|destacad[oa]s?)|mejor(?:es)?|most (?:famous|important|influential|renowned|well known)|greatest|best|plus (?:celebre|connu|important|influent)|meilleur(?:e|s|es)?)\b/.test(q);
 const asking=/^(?:cual(?:es)?|quien(?:es)?|que|who|what|which|quel(?:le|s|les)?|qui)\b/.test(q);
 const comparison=/^(?:quiero comparar|me gustaria comparar|compara|compare|comparaison|diferencias? entre|differences? between|quelle difference|que diferencias?|cual es la diferencia|cuales son las diferencias|que relacion existe entre|que relacion hay entre|relaciona|relacion entre|relacionar|what (?:is|are) the difference|relationship between|comparez|quelle relation)/.test(q);
 const explanation=/^(?:(?:explicame|explica|quisiera saber|podes explicar|puedes explicar|podrias explicar)\s+)?(?:por que|como|why|how|pourquoi|comment)\b/.test(q)||/^(?:explica(?:me)?|explain|explique(?:z)?)\s+/.test(q);
 if(!(ranking&&asking)&&!comparison&&!explanation)return null;
 let topic=String(query).trim().replace(/^[¿¡]+|[?!]+$/g,'').replace(/^(?:cu[aá]l(?:es)?|qui[eé]n(?:es)?|qu[eé])\s+(?:es|son|fue|fueron|era|eran)\s+(?:(?:el|la|los|las|un|una)\s+)?/i,'').replace(/^(?:who|what|which)\s+(?:is|are|was|were)\s+(?:the\s+)?/i,'').replace(/^(?:quel(?:le|s|les)?|qui)\s+(?:est|sont|[eé]tait|[eé]taient)\s+(?:(?:le|la|les)\s+)?/i,'').replace(/^(?:por qu[eé]|why|pourquoi|c[oó]mo|how|comment)\s+/i,'').trim();
 const architecture=ranking&&asking&&/\b(?:arquitect[oa]s?|architects?|architectes?)\b/.test(q)&&/\b(?:siglo (?:xx|20)|20th century|twentieth century|xxe siecle|20e siecle|xxeme siecle)\b/.test(q)&&!/\b(?:argentino|argentina|frances|francesa|french|american|americano|espanol|spanish|italiano|italian|british|britanico|mujer|women|female|femme|vivo|living|contemporaneo|premio|pritzker|japon|japanese|brasil|brazil|mexico|mexican)\b/.test(q)&&/^(?:cual|quien|who|what|which|quel|qui)\b/.test(q);
 // Only the reviewed global fame/influence question gets an editorial answer.
 const reviewed=architecture&&/^(?:cual|quien|who|what|which|quel|qui)\s+(?:(?:es|fue|era|is|was|est|etait)\s+)?(?:(?:el|la|the|le|l)\s+)?(?:(?:arquitecto|architecte?)\s+(?:mas (?:famoso|influyente|importante|conocido|reconocido)|(?:le )?plus (?:celebre|connu|influent|important))|(?:most (?:famous|influential|important|renowned)|greatest|best)\s+architect)(?:\s+(?:del|de la|du|of the|of|in the))?\s+(?:siglo (?:xx|20)|20th century|twentieth century|xxe siecle|20e siecle|xxeme siecle)$/.test(q);
 if(reviewed)topic=/\b(?:who|what|which)\b/.test(q)?'influential twentieth century architects':/\b(?:quel|qui)\b/.test(q)?'architectes influents du XXe siècle':'arquitectos influyentes del siglo XX';
 const comparisonParts=comparison?q.replace(/^(?:quiero comparar|me gustaria comparar|compara|comparez?|comparaison|diferencias? entre|differences? between|quelle difference entre|que diferencias? entre|cual es la diferencia entre|cuales son las diferencias entre|que relacion (?:existe|hay) entre|relaciona|relacionar|relacion entre|what (?:is|are) the differences? between|relationship between|quelle relation entre)\s+/,'').split(/\s+(?:y|con|and|with|et|avec)\s+/).filter(x=>x.length>1):[];
 const queries=reviewed?['Le Corbusier','Frank Lloyd Wright','Ludwig Mies van der Rohe']:comparisonParts.length===2?comparisonParts:[];
 return {kind:ranking?'evaluation':comparison?'comparison':'explanation',topic:topic||String(query),reviewed:reviewed?'architects20':null,queries};
}
const sources=[{title:'David W. Galenson · The Greatest Architects of the Twentieth Century (NBER Working Paper 14182, 2008)',url:'https://www.nber.org/papers/w14182'},{title:'UNESCO · The Architectural Work of Le Corbusier',url:'https://whc.unesco.org/en/list/1321/'}];
const answers={
 es:'Le Corbusier (1887–1965) es uno de los candidatos más sólidos si se considera la influencia histórica y el reconocimiento en los manuales de arquitectura. No existe una medida universal de fama. Un estudio de David W. Galenson basado en manuales de arquitectura lo sitúa primero, seguido de Frank Lloyd Wright y Ludwig Mies van der Rohe [1]. La UNESCO reconoce asimismo la influencia internacional de su obra sobre el Movimiento Moderno [2].',
 en:'Le Corbusier (1887–1965) is a strong candidate when historical influence and recognition in architectural textbooks are the criteria. There is no universal measure of fame. David W. Galenson’s textbook-based study places him first, followed by Frank Lloyd Wright and Ludwig Mies van der Rohe [1]. UNESCO also recognizes the international influence of his work on the Modern Movement [2].',
 fr:'Le Corbusier (1887–1965) est un candidat majeur si l’on retient l’influence historique et la reconnaissance dans les manuels d’architecture. Il n’existe pas de mesure universelle de la célébrité. L’étude de David W. Galenson fondée sur des manuels le place en tête, devant Frank Lloyd Wright et Ludwig Mies van der Rohe [1]. L’UNESCO reconnaît également l’influence internationale de son œuvre sur le Mouvement moderne [2].'
};
function reviewedAnswer(query,lang){const q=norm(query);const locale=/^(?:cual|quien|que)\b/.test(q)?'es':/^(?:who|what|which)\b/.test(q)?'en':/^(?:quel|qui)\b/.test(q)?'fr':lang;return plan(query)?.reviewed==='architects20'?{text:answers[locale]||answers.en,sources}:null}
function isBroadQuestion(query){const kind=plan(query)?.kind;return kind==='evaluation'||kind==='comparison'}
// In-memory context only. Never silently bind a new named entity to an old query.
function followup(query,subject){
 const raw=String(query||'').trim(),q=norm(raw),s=String(subject||'').trim();
 if(!s||s.length>160||!q)return null;
 const rules=[
  [/^(?:y )?(?:cuales (?:fueron|son) |muestrame |dame |lista )?sus (?:principales |mejores )?(obras|libros|discos|albumes|canciones|plantas arquitectonicas|planos|batallas|templos|cuadros|esculturas|poemas|manuscritos|folios)$/,'es'],
  [/^(?:and )?(?:what (?:were|are) |show me |list )?(?:his|her|their|its) (?:main |major )?(works|books|albums|songs|floor plans|drawings|battles|temples|paintings|sculptures|poems|manuscripts|folios)$/,'en'],
  [/^(?:et )?(?:quelles sont |quels sont |montre moi )?ses (?:principales? )?(oeuvres|livres|albums|chansons|plans|batailles|temples|tableaux|sculptures|poemes|manuscrits|folios)$/,'fr'],
 ];
 for(const [re,lang] of rules){const m=q.match(re);if(m)return {subject:s,query:s+' '+m[1],language:lang};}
 const aspects=[
  [/^(?:y )?(?:que|cual es su) (?:origen|etimologia)(?: tiene)?$/,'etimología','es'],
  [/^(?:y )?(?:su|sus) (biografia|cronologia|bibliografia|influencia|contexto historico|fuentes|referencias)$/,'$1','es'],
  [/^(?:y )?(?:en (latin|griego|ingles|castellano|frances))$/,'texto en $1','es'],
  [/^(?:y )?(?:dame|muestrame|cita) (?:sus |las )?(fuentes|referencias|citas|ejemplos|traducciones|pasajes|obras)$/,'$1','es'],
  [/^(?:and )?(?:show me |give me )?(?:the )?(sources|references|original text|translations|examples|chronology)$/,'$1','en'],
  [/^(?:et )?(?:montre moi |donne moi )?(?:les |le )?(sources|references|texte original|traductions|exemples|chronologie)$/,'$1','fr'],
 ];
 for(const [re,pattern,lang] of aspects){const m=q.match(re);if(m)return{subject:s,query:s+' '+pattern.replace('$1',m[1]||''),language:lang};}
 const scope=raw.match(/^[¿¡]?(?:y )?(?:qu[eé] significa|c[oó]mo se entiende) (?:para|en) (.{2,100}?)[?!.]*$/i);
 if(scope&&!/^(?:el|la|los|las)\b/i.test(scope[1]))return{subject:s,query:s+' en '+scope[1],language:'es'};
 if(/^(?:y )?que significa para vitruvio$/.test(q))return{subject:s,query:s+' en Vitruvio',language:'es'};
 if(/^(?:y )?(?:muestrame|dame|cita) (?:el )?(?:pasaje|texto) (?:latino|original)$/.test(q))return{subject:s,query:s+' pasaje original',language:'es'};
 if(/^(?:y )?cuando nacio$/.test(q))return{subject:s,query:'Cuándo nació '+s,language:'es'};
 if(/^(?:y )?cuando murio$/.test(q))return{subject:s,query:'Cuándo murió '+s,language:'es'};
 if(/^(?:and )?when was (?:he|she) born$/.test(q))return{subject:s,query:'When was '+s+' born',language:'en'};
 const cmp=q.match(/^(?:y )?compara(?:lo|la)? con (.+)$/);
 if(cmp)return{subject:s,query:'Compara '+s+' con '+raw.replace(/^[¿¡]?(?:y )?comp[aá]ra(?:lo|la)? con /i,'').replace(/[?!.]+$/,''),language:'es'};
 return null;
}
// A small session state separates the principal subject from the last task.
// Explicit new subjects replace it; ambiguous references never invent an entity.
function comparisonFollowup(query,previous){
 const q=norm(query),topics=Array.isArray(previous?.topics)?previous.topics.filter(x=>typeof x==='string'&&x.length<=160).slice(0,2):[];
 if(topics.length!==2)return null;
 const index=/^(?:y )?(?:el|la) primer[oa]$|^(?:and )?the first(?: one)?$|^(?:et )?le premier$/.test(q)?0:/^(?:y )?(?:el|la) segund[oa]$|^(?:and )?the second(?: one)?$|^(?:et )?le second$/.test(q)?1:-1;
 if(index>=0)return{query:topics[index],subject:topics[index],topics:[],followup:true,requiresContext:false};
 const relation=/^(?:y )?(?:que tienen en comun|en que se parecen|cuales son sus diferencias|en que se diferencian|compara ambos|compara los dos|compara las dos)$|^(?:and )?(?:what do they have in common|how do they differ|compare both)$|^(?:et )?(?:qu ont ils en commun|compare les deux)$/.test(q);
 const sources=/^(?:y )?(?:dame|muestrame|cita) (?:las )?(?:fuentes|referencias|pasajes) (?:de ambos|de los dos|de ambas|de las dos)$|^(?:show me|give me) (?:the )?(?:sources|references|passages) (?:for|of) both$/.test(q);
 if(relation||sources)return {query:'Compara '+topics[0]+' con '+topics[1],subject:previous.subject||'',topics,followup:true,requiresContext:false,focus:sources?'sources':'comparison'};
 return null;
}
function conversationTurn(query,previous,parseFact){
 const raw=String(query||'').trim(),prior=String(previous?.subject||'').trim();
 const comparative=comparisonFollowup(raw,previous);
 if(comparative)return comparative;
 if(comparisonFollowup(raw,{topics:['__first__','__second__']}))return {query:raw,subject:prior,topics:[],followup:false,requiresContext:true};
 const expanded=followup(raw,prior),requiresContext=!expanded&&!!followup(raw,'__context__');
 if(expanded){const p=plan(expanded.query);return {query:expanded.query,subject:prior,topics:p?.kind==='comparison'?p.queries:[],followup:true,requiresContext:false};}
 if(requiresContext)return {query:raw,subject:prior,followup:false,requiresContext:true};
 const p=plan(raw),f=typeof parseFact==='function'?parseFact(raw):null;
 let subject=p?.kind==='definition'||p?.kind==='reading'?p.topic:f?.prop?f.subject:'';
 if(!subject&&f?.question&&!p&&/^(?:quien (?:es|fue|era)|who (?:is|was)|qui (?:est|etait))\b/.test(norm(raw)))subject=f.subject;
 if(!subject&&!p&&!f?.question&&raw.split(/\s+/).length<=6&&!/[?!¿¡]/.test(raw))subject=raw.replace(/^(?:hablame de|háblame de|tell me about|parlez-moi de)\s+/i,'');
 return {query:raw,subject:subject.length<=160?subject:'',topics:p?.kind==='comparison'?p.queries:[],followup:false,requiresContext:false};
}
function evidenceGroups(rows,topics,variants){
 const aliases=typeof variants==='function'?variants:()=>[];
 const normText=x=>' '+norm(x)+' ',seen=new Set();
 const safeTopics=[...new Set((topics||[]).filter(x=>typeof x==='string'&&norm(x).length>=2))].slice(0,3);
 const groups=safeTopics.map(topic=>({topic,primary:[],research:[],context:[],counts:{primary:0,research:0,context:0}}));
 for(const r of rows||[]){
  if(!r?.title||!r?.link||!/^(?:https:\/\/|[a-z0-9][a-z0-9_/-]*\.html(?:[?#]|$))/i.test(r.link))continue;
  const key=r.workId&&r.locus&&r.edition?[r.workId,r.edition,r.language||'',r.locus].join('|'):[r.link,r.locus||'',r.edition||''].join('|');if(seen.has(key))continue;seen.add(key);
  const kind=r.evidenceClass==='document'&&r.locus&&r.edition?'primary':r.evidenceClass==='research-record'||r.evidenceClass==='catalogue'||r.evidenceClass==='institution'?'research':'context';
  const field=normText([r.title,r.author,r.excerpt,r.latin,r.greek,r.translation,r.originalText,r.matchedQuery].filter(Boolean).join(' '));
  for(const g of groups){
   const term=norm(g.topic),tokens=term.split(' ').filter(x=>x.length>1);
   const direct=field.includes(' '+term+' ')||tokens.length>1&&tokens.every(t=>field.includes(' '+t+' '));
   const matched=[...new Set([r.matchedQuery,...(Array.isArray(r.matchedTerms)?r.matchedTerms:[])].filter(Boolean))];
   const alternate=!direct&&matched.find(t=>[...aliases(g.topic)].some(v=>norm(v)===norm(t)));
   if(direct||alternate){g.counts[kind]++;if(g[kind].length<3)g[kind].push(alternate?{...r,variantMatch:alternate}:r);}

  }
 }
 return groups;
}
root.VitruviaQuestionIntent={comparisonFollowup,conversationTurn,evidenceGroups,followup,plan,reviewedAnswer,globalOccupation,occupationQuery,parseOccupation,isBroadQuestion,architecturalVisual,drawingEvidence,readingIntent,registeredReading,publicReadingCandidates,libraryReadingCandidates,showReading:query=>{if(typeof document!=='undefined'&&readingIntent(query)&&(!panel||panel.hidden||panel.dataset.query!==query))render(query)}};
if(typeof document==='undefined')return;
let panel,request=null,renderId=0;
function render(q,conversation=null){
 const token=++renderId;request?.abort();request=null;
 if(!panel||!panel.isConnected){panel=document.getElementById('vr-question-answer');if(!panel){const host=document.getElementById('results');if(!host)return;panel=document.createElement('section');panel.id='vr-question-answer';host.prepend(panel)}}
 panel.dataset.query=String(q||'');
 panel.replaceChildren();const result=plan(q);panel.hidden=(!result||result.kind==='architectural-visual')&&!conversation;if(panel.hidden)return;
 if(conversation?.subject){const context=document.createElement('p');context.className='article-note';context.textContent=({en:'Continuing: ',es:'Continuando sobre: ',fr:'Suite de la recherche : '}[document.documentElement.lang]||'Continuing: ')+conversation.subject;panel.append(context)}
 if(!result||result.kind==='architectural-visual')return;
 const lang=document.documentElement.lang,labels={es:['Respuesta documentada','Consulta de investigación','Buscando evidencia pertinente. Los extractos no constituyen por sí solos una conclusión.'],en:['Documented answer','Research question','Retrieving relevant evidence. Excerpts alone do not establish a conclusion.'],fr:['Réponse documentée','Question de recherche','Recherche de sources pertinentes. Les extraits ne suffisent pas à établir une conclusion.']}[lang]||['Documented answer','Research question','Search continues; relevant evidence is required.'];
 if(result.reading){void renderReading(result.reading,token);return;}
 const answer=reviewedAnswer(q,lang),h=document.createElement('h3'),p=document.createElement('p');h.textContent=answer?labels[0]:labels[1];p.textContent=answer?answer.text:labels[2];panel.append(h,p);
 if(result.occupation&&!answer){void renderOccupation(result.occupation,p,token);}
 if(answer){const list=document.createElement('ol');for(const source of answer.sources){const li=document.createElement('li'),a=document.createElement('a');a.href=source.url;a.textContent=source.title;a.target='_blank';a.rel='noopener noreferrer';li.append(a);list.append(li)}panel.append(list)}
}


async function renderReading(intent,token){
 const labels={es:['Leer la obra','Buscando una edición de acceso libre…','Leer texto','Ficha de la edición','No se encontró una edición coincidente de acceso libre. Consulta los catálogos.','Consultar catálogos','Dominio público en EE. UU. según Project Gutenberg; verificar derechos en el país de lectura y edición.'],en:['Read the work','Looking for an open edition…','Read full text','Edition record','No matching open edition found. Consult the catalogues.','Consult catalogues','Public domain in the US according to Project Gutenberg; check local and edition rights.'],fr:['Lire l’œuvre','Recherche d’une édition libre…','Lire le texte','Notice de l’édition','Aucune édition libre correspondante. Consultez les catalogues.','Consulter les catalogues','Domaine public aux États-Unis selon Project Gutenberg ; vérifier les droits locaux et de l’édition.']}[intent.locale];
 const node=(tag,value)=>{const e=document.createElement(tag);if(value)e.textContent=value;return e};
 const link=(label,url)=>{const a=node('a',label);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a};
 const status=node('p',labels[1]);status.setAttribute('role','status');panel.append(node('h3',labels[0]+' · '+intent.title),status);
 const cards=node('div');panel.append(cards);
 const show=rows=>{if(token!==renderId)return;cards.replaceChildren();status.textContent=rows.length?(rows.every(r=>r.local)?{es:'Ediciones registradas en Bibliotheca; consultar procedencia y cobertura en el lector.',en:'Registered Bibliotheca editions; see provenance and coverage in the reader.',fr:'Éditions enregistrées dans Bibliotheca ; consulter la provenance dans le lecteur.'}[intent.locale]:labels[6]):labels[4];for(const row of rows){const p=node('p');p.append(node('strong',row.title),document.createTextNode(' — '+row.author+' · '+row.language.toUpperCase()+' · '),link(labels[2],row.reader||row.url),document.createTextNode(' · '),link(labels[3],row.record));cards.append(p)}};
 const known=registeredReading(intent);if(known.length){show(known);return}
 const local=libraryReadingCandidates(await readingRegistry(),intent);if(token!==renderId)return;
 if(local.some(x=>x.requested)){show(local);return}
 if(local.length){show(local);status.textContent={es:'Bibliotheca: no hay edición registrada en el idioma pedido. Se muestran otras lenguas disponibles.',en:'Bibliotheca: no registered edition in the requested language. Other available languages are shown.',fr:'Bibliotheca : aucune édition enregistrée dans la langue demandée. Autres langues disponibles.'}[intent.locale];}
 const privateSearch=()=>document.getElementById('search-privacy')?.getAttribute('aria-pressed')==='true';
 const more=node('p',labels[5]+': ');more.append(link('Project Gutenberg','https://www.gutenberg.org/ebooks/search/?'+new URLSearchParams({query:intent.title})),document.createTextNode(' · '),link('Wikisource','https://'+intent.language+'.wikisource.org/wiki/Special:Search?'+new URLSearchParams({search:intent.title})));panel.append(more);
 if(privateSearch()){if(!local.length)status.textContent=labels[5];return}
 const ctrl=new AbortController();request=ctrl;const timer=setTimeout(()=>ctrl.abort(),8000);
 try{const res=await fetch('https://gutendex.com/books/?'+new URLSearchParams({search:intent.title,languages:intent.language,copyright:'false'}),{signal:ctrl.signal,credentials:'omit',referrerPolicy:'no-referrer'});if(!res.ok)throw Error('HTTP '+res.status);const data=await res.json();if(!privateSearch()){const remote=publicReadingCandidates(data,intent);if(remote.length||!local.length)show([...remote,...local])}}
 catch{if(!privateSearch()&&!local.length)show([])}finally{clearTimeout(timer);if(request===ctrl)request=null}
}

async function renderOccupation(occupation,paragraph,token){
 const locale=occupation.locale;
 const strings={
 es:['Consultando personas documentadas en Wikidata…','La fama no tiene una medida universal. Esta selección se ordena por presencia enciclopédica (cantidad de enlaces a proyectos Wikimedia), no por mérito ni influencia histórica.','No se pudieron recuperar candidatos documentados. Continúan las demás fuentes de búsqueda.','Consulta privada: no se inicia esta búsqueda complementaria.','enlaces'],
 en:['Retrieving documented people from Wikidata…','Fame has no universal measure. This selection is ordered by encyclopedic coverage (Wikimedia sitelinks), not by merit or historical influence.','Documented candidates could not be retrieved. Other search sources remain available.','Private search: supplementary lookup is disabled.','links'],
 fr:['Recherche de personnes documentées dans Wikidata…','La célébrité n’a pas de mesure universelle. Cette sélection est ordonnée par couverture encyclopédique (liens Wikimedia), non par mérite ou influence historique.','Impossible de récupérer des candidats documentés. Les autres sources restent disponibles.','Recherche privée : recherche complémentaire désactivée.','liens']
 }[locale];
 const privateSearch=()=>document.getElementById('search-privacy')?.getAttribute('aria-pressed')==='true';
 if(privateSearch()){paragraph.textContent=strings[3];return}
 const query=occupationQuery(occupation);if(!query)return;
 paragraph.textContent=strings[0];
 const ctrl=new AbortController();request=ctrl;const timer=setTimeout(()=>ctrl.abort(),8500);
 try{
  const url='https://query.wikidata.org/sparql?'+new URLSearchParams({query,format:'json'});
  const response=await fetch(url,{signal:ctrl.signal,headers:{Accept:'application/sparql-results+json'},credentials:'omit',referrerPolicy:'no-referrer'});
  if(!response.ok)throw Error('HTTP '+response.status);
  const rows=parseOccupation(await response.json());
  if(token!==renderId||privateSearch())return;
  if(!rows.length){paragraph.textContent=strings[2];return}
  paragraph.textContent=strings[1];
  const list=document.createElement('ul');
  for(const row of rows){const li=document.createElement('li'),a=document.createElement('a');a.href='https://www.wikidata.org/wiki/'+row.id;a.textContent=row.name;a.target='_blank';a.rel='noopener noreferrer';li.append(a,document.createTextNode((row.description?' — '+row.description:'')+' ('+row.links+' '+strings[4]+')'));list.append(li)}
  const a=document.createElement('a');a.href='https://query.wikidata.org/#'+encodeURIComponent(query);a.target='_blank';a.rel='noopener noreferrer';a.textContent='Wikidata Query Service · SPARQL';panel.append(list,a);
 }catch{if(token===renderId)paragraph.textContent=privateSearch()?strings[3]:strings[2]}finally{clearTimeout(timer);if(request===ctrl)request=null}
}

function showEvidence(snapshot){
 if(!panel||panel.hidden||panel.dataset.query!==snapshot?.query||!snapshot?.evidenceGroups?.length)return;
 const lang=document.documentElement.lang,L={
 es:['Evidencia por concepto','Pasajes documentados','Investigación y catálogos','Contexto enciclopédico','Sin evidencia recuperada para este concepto','Recuperación en curso','Fin de la recuperación disponible; no equivale a cobertura total','Abrir fuente'],
 en:['Evidence by concept','Documented passages','Research and catalogues','Encyclopedic context','No evidence retrieved for this concept','Retrieval in progress','Available retrieval finished; not a guarantee of full coverage','Open source'],
 fr:['Sources par concept','Passages documentés','Recherche et catalogues','Contexte encyclopédique','Aucune source retrouvée pour ce concept','Recherche en cours','Recherche disponible terminée ; couverture non exhaustive','Ouvrir la source']
 }[lang]||['Evidence by concept','Documented passages','Research and catalogues','Encyclopedic context','No evidence retrieved for this concept','Retrieval in progress','Available retrieval finished; not a guarantee of full coverage','Open source'];
 const make=(tag,txt)=>{const e=document.createElement(tag);if(txt)e.textContent=txt;return e};
 const block=make('div');block.className='vr-concept-evidence';block.append(make('h4',L[0]));
 for(const g of snapshot.evidenceGroups){
  const section=make('section');section.append(make('h4',g.topic));
  let count=0;
  for(const [key,label] of [['primary',L[1]],['research',L[2]],['context',L[3]]]){
   if(!g[key]?.length)continue;count+=g[key].length;
   const details=make('details');details.open=key==='primary';details.append(make('summary',label+' · '+g[key].length+'/'+(g.counts?.[key]||g[key].length)));
   for(const r of g[key]){const p=make('p'),a=make('a',r.title);a.href=r.link;a.rel='noopener noreferrer';p.append(a);if(r.source||r.locus)p.append(document.createTextNode(' · '+[r.source,r.locus].filter(Boolean).join(' · ')));if(r.variantMatch)p.append(make('small',({en:'Matched variant: ',es:'Variante encontrada: ',fr:'Forme retrouvée : '}[lang]||'Matched variant: ')+r.variantMatch));if(r.excerpt)p.append(make('small',String(r.excerpt).slice(0,260)));details.append(p)}
   section.append(details);
  }
  if(!count)section.append(make('p',L[4]));block.append(section);
 }
 block.append(make('small',snapshot.complete?L[6]:L[5]));
 const prev=panel.querySelector('.vr-concept-evidence');
 if(prev){const opened=[...prev.querySelectorAll('details')].map(x=>[x.querySelector('summary')?.textContent?.split(' · ')[0],x.open]);[...block.querySelectorAll('details')].forEach((x,i)=>{if(opened[i]?.[0]===x.querySelector('summary')?.textContent?.split(' · ')[0])x.open=opened[i][1]});prev.replaceWith(block)}else panel.append(block);
}
root.addEventListener('vitruvia:results',e=>showEvidence(e.detail));
root.addEventListener('vitruvia:search',e=>render(e.detail?.query,e.detail?.conversation));root.addEventListener('vitruvia:clear',()=>{renderId++;request?.abort();request=null;if(panel){panel.hidden=true;panel.replaceChildren()}});document.getElementById('search-privacy')?.addEventListener('click',()=>{if(root.VitruviaSearchSnapshot?.query)render(root.VitruviaSearchSnapshot.query)});document.addEventListener('vitruvius:language-changed',()=>render(root.VitruviaSearchSnapshot?.query));if(root.VitruviaSearchSnapshot?.query)render(root.VitruviaSearchSnapshot.query);
})(typeof window!=='undefined'?window:globalThis);
