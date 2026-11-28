/* Question intent routing: separate research questions from entity names.
 * Editorial answers are narrowly scoped, explicitly sourced, not generated. */
(function(root){
'use strict';
const norm=s=>String(s||'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[¿?¡!.,;:’']/g,' ').replace(/\s+/g,' ').trim();
function plan(query){
 const q=norm(query);
 if(!q)return null;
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
root.VitruviaQuestionIntent={plan,reviewedAnswer};
if(typeof document==='undefined')return;
let panel;
function render(q){
 if(!panel){const article=document.getElementById('vitruvia-article');if(!article)return;panel=document.createElement('section');panel.id='vr-question-answer';panel.style.cssText='margin:18px 0;padding:16px;border:1px solid var(--line,#777);border-radius:9px;line-height:1.65';article.before(panel)}
 panel.replaceChildren();const result=plan(q);panel.hidden=!result;if(!result)return;
 const lang=document.documentElement.lang,labels={es:['Respuesta documentada','Consulta de investigación','Se necesitan fuentes que permitan responder la pregunta. La búsqueda continúa; la síntesis neuronal local puede activarse cuando esté disponible.'],en:['Documented answer','Research question','Relevant evidence is needed to answer. Search continues; local neural synthesis can be enabled when available.'],fr:['Réponse documentée','Question de recherche','Des sources pertinentes sont nécessaires. La recherche continue ; la synthèse neuronale locale peut être activée si disponible.']}[lang]||['Documented answer','Research question','Search continues; relevant evidence is required.'];
 const answer=reviewedAnswer(q,lang),h=document.createElement('h3'),p=document.createElement('p');h.textContent=answer?labels[0]:labels[1];p.textContent=answer?answer.text:labels[2];panel.append(h,p);
 if(answer){const list=document.createElement('ol');for(const source of answer.sources){const li=document.createElement('li'),a=document.createElement('a');a.href=source.url;a.textContent=source.title;a.target='_blank';a.rel='noopener noreferrer';li.append(a);list.append(li)}panel.append(list)}
}
root.addEventListener('vitruvia:search',e=>render(e.detail?.query));root.addEventListener('vitruvia:clear',()=>{if(panel){panel.hidden=true;panel.replaceChildren()}});document.addEventListener('vitruvius:language-changed',()=>render(root.VitruviaSearchSnapshot?.query));if(root.VitruviaSearchSnapshot?.query)render(root.VitruviaSearchSnapshot.query);
})(typeof window!=='undefined'?window:globalThis);
