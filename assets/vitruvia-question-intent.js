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
 const subject=q.replace(/^(?:(?:por favor|please) )?(?:mostrar(?:me)?|mostra(?:me)?|buscar(?:me)?|busca(?:me)?|ver|quiero ver|show(?: me)?|find|display|montre(?: moi)?|afficher|rechercher) +/,'').trim();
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

function plan(query){
 const q=norm(query);
 if(!q)return null;
 const visual=architecturalVisual(query);
 if(visual)return {kind:'architectural-visual',topic:visual.topic,visual,reviewed:null,queries:[]};
 const occupation=globalOccupation(query);
 if(occupation)return {kind:'evaluation',topic:occupation.term+({es:' famosos',en:' famous',fr:' célèbres'}[occupation.locale]||''),reviewed:null,queries:[],occupation};
 const ranking=/\b(?:mas (?:famos[oa]s?|importantes?|influyentes?|conocid[oa]s?|reconocid[oa]s?|destacad[oa]s?)|mejor(?:es)?|most (?:famous|important|influential|renowned|well known)|greatest|best|plus (?:celebre|connu|important|influent)|meilleur(?:e|s|es)?)\b/.test(q);
 const asking=/^(?:cual(?:es)?|quien(?:es)?|que|who|what|which|quel(?:le|s|les)?|qui)\b/.test(q);
 const comparison=/^(?:compara|compare|comparaison|diferencias? entre|differences? between|quelle difference|que diferencias?|cual es la diferencia|what (?:is|are) the difference)/.test(q);
 const explanation=/^(?:por que|como|why|how|pourquoi|comment)\b/.test(q);
 if(!(ranking&&asking)&&!comparison&&!explanation)return null;
 let topic=String(query).trim().replace(/^[¿¡]+|[?!]+$/g,'').replace(/^(?:cu[aá]l(?:es)?|qui[eé]n(?:es)?|qu[eé])\s+(?:es|son|fue|fueron|era|eran)\s+(?:(?:el|la|los|las|un|una)\s+)?/i,'').replace(/^(?:who|what|which)\s+(?:is|are|was|were)\s+(?:the\s+)?/i,'').replace(/^(?:quel(?:le|s|les)?|qui)\s+(?:est|sont|[eé]tait|[eé]taient)\s+(?:(?:le|la|les)\s+)?/i,'').replace(/^(?:por qu[eé]|why|pourquoi|c[oó]mo|how|comment)\s+/i,'').trim();
 const architecture=ranking&&asking&&/\b(?:arquitect[oa]s?|architects?|architectes?)\b/.test(q)&&/\b(?:siglo (?:xx|20)|20th century|twentieth century|xxe siecle|20e siecle|xxeme siecle)\b/.test(q)&&!/\b(?:argentino|argentina|frances|francesa|french|american|americano|espanol|spanish|italiano|italian|british|britanico|mujer|women|female|femme|vivo|living|contemporaneo|premio|pritzker|japon|japanese|brasil|brazil|mexico|mexican)\b/.test(q)&&/^(?:cual|quien|who|what|which|quel|qui)\b/.test(q);
 // Only the reviewed global fame/influence question gets an editorial answer.
 const reviewed=architecture&&/^(?:cual|quien|who|what|which|quel|qui)\s+(?:(?:es|fue|era|is|was|est|etait)\s+)?(?:(?:el|la|the|le|l)\s+)?(?:(?:arquitecto|architecte?)\s+(?:mas (?:famoso|influyente|importante|conocido|reconocido)|(?:le )?plus (?:celebre|connu|influent|important))|(?:most (?:famous|influential|important|renowned)|greatest|best)\s+architect)(?:\s+(?:del|de la|du|of the|of|in the))?\s+(?:siglo (?:xx|20)|20th century|twentieth century|xxe siecle|20e siecle|xxeme siecle)$/.test(q);
 if(reviewed)topic=/\b(?:who|what|which)\b/.test(q)?'influential twentieth century architects':/\b(?:quel|qui)\b/.test(q)?'architectes influents du XXe siècle':'arquitectos influyentes del siglo XX';
 return {kind:ranking?'evaluation':comparison?'comparison':'explanation',topic:topic||String(query),reviewed:reviewed?'architects20':null,queries:reviewed?['Le Corbusier','Frank Lloyd Wright','Ludwig Mies van der Rohe']:[]};
}
const sources=[{title:'David W. Galenson · The Greatest Architects of the Twentieth Century (NBER Working Paper 14182, 2008)',url:'https://www.nber.org/papers/w14182'},{title:'UNESCO · The Architectural Work of Le Corbusier',url:'https://whc.unesco.org/en/list/1321/'}];
const answers={
 es:'Le Corbusier (1887–1965) es uno de los candidatos más sólidos si se considera la influencia histórica y el reconocimiento en los manuales de arquitectura. No existe una medida universal de fama. Un estudio de David W. Galenson basado en manuales de arquitectura lo sitúa primero, seguido de Frank Lloyd Wright y Ludwig Mies van der Rohe [1]. La UNESCO reconoce asimismo la influencia internacional de su obra sobre el Movimiento Moderno [2].',
 en:'Le Corbusier (1887–1965) is a strong candidate when historical influence and recognition in architectural textbooks are the criteria. There is no universal measure of fame. David W. Galenson’s textbook-based study places him first, followed by Frank Lloyd Wright and Ludwig Mies van der Rohe [1]. UNESCO also recognizes the international influence of his work on the Modern Movement [2].',
 fr:'Le Corbusier (1887–1965) est un candidat majeur si l’on retient l’influence historique et la reconnaissance dans les manuels d’architecture. Il n’existe pas de mesure universelle de la célébrité. L’étude de David W. Galenson fondée sur des manuels le place en tête, devant Frank Lloyd Wright et Ludwig Mies van der Rohe [1]. L’UNESCO reconnaît également l’influence internationale de son œuvre sur le Mouvement moderne [2].'
};
function reviewedAnswer(query,lang){const q=norm(query);const locale=/^(?:cual|quien|que)\b/.test(q)?'es':/^(?:who|what|which)\b/.test(q)?'en':/^(?:quel|qui)\b/.test(q)?'fr':lang;return plan(query)?.reviewed==='architects20'?{text:answers[locale]||answers.en,sources}:null}
function isBroadQuestion(query){const kind=plan(query)?.kind;return kind==='evaluation'||kind==='comparison'}
root.VitruviaQuestionIntent={plan,reviewedAnswer,globalOccupation,occupationQuery,parseOccupation,isBroadQuestion,architecturalVisual,drawingEvidence};
if(typeof document==='undefined')return;
let panel,request=null,renderId=0;
function render(q){
 const token=++renderId;request?.abort();request=null;
 if(!panel){const article=document.getElementById('vitruvia-article');if(!article)return;panel=document.createElement('section');panel.id='vr-question-answer';panel.style.cssText='margin:18px 0;padding:16px;border:1px solid var(--line,#777);border-radius:9px;line-height:1.65';article.before(panel)}
 panel.replaceChildren();const result=plan(q);panel.hidden=!result||result.kind==='architectural-visual';if(panel.hidden)return;
 const lang=document.documentElement.lang,labels={es:['Respuesta documentada','Consulta de investigación','Se necesitan fuentes que permitan responder la pregunta. La búsqueda continúa; la síntesis neuronal local puede activarse cuando esté disponible.'],en:['Documented answer','Research question','Relevant evidence is needed to answer. Search continues; local neural synthesis can be enabled when available.'],fr:['Réponse documentée','Question de recherche','Des sources pertinentes sont nécessaires. La recherche continue ; la synthèse neuronale locale peut être activée si disponible.']}[lang]||['Documented answer','Research question','Search continues; relevant evidence is required.'];
 const answer=reviewedAnswer(q,lang),h=document.createElement('h3'),p=document.createElement('p');h.textContent=answer?labels[0]:labels[1];p.textContent=answer?answer.text:labels[2];panel.append(h,p);
 if(result.occupation&&!answer){void renderOccupation(result.occupation,p,token);}
 if(answer){const list=document.createElement('ol');for(const source of answer.sources){const li=document.createElement('li'),a=document.createElement('a');a.href=source.url;a.textContent=source.title;a.target='_blank';a.rel='noopener noreferrer';li.append(a);list.append(li)}panel.append(list)}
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

root.addEventListener('vitruvia:search',e=>render(e.detail?.query));root.addEventListener('vitruvia:clear',()=>{renderId++;request?.abort();request=null;if(panel){panel.hidden=true;panel.replaceChildren()}});document.getElementById('search-privacy')?.addEventListener('click',()=>{if(root.VitruviaSearchSnapshot?.query)render(root.VitruviaSearchSnapshot.query)});document.addEventListener('vitruvius:language-changed',()=>render(root.VitruviaSearchSnapshot?.query));if(root.VitruviaSearchSnapshot?.query)render(root.VitruviaSearchSnapshot.query);
})(typeof window!=='undefined'?window:globalThis);
