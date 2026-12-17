/* Semantic questions: verified subject + facts, without paid inference. */
(function(root){"use strict";
const clean=s=>String(s||"").trim().replace(/^[¿¡\s]+|[?!.;\s]+$/g,"").trim();
const fold=s=>clean(s).normalize("NFD").replace(/\p{M}/gu,"").toLowerCase();
const patterns=[
 ["firstWork",/^(?:cu[aá]l (?:fue|es|era) (?:la primera obra|el primer libro|la primera novela|el primer edificio|la primera composici[oó]n|la primera pel[ií]cula|el primer cuadro) de|primera obra de|qu[eé] obra (?:escribi[oó]|realiz[oó]|compuso) primero)\s+(.+)$/i,/^what was the first work of (.+)$/i],
 ["birth",/^(?:cu[aá]ndo naci[oó]|fecha de nacimiento de)\s+(.+)$/i,/^when was (.+?) born$/i,/^quand est n[eé]e?\s+(.+)$/i],
 ["death",/^(?:cu[aá]ndo (?:muri[oó]|falleci[oó])|fecha de (?:muerte|fallecimiento) de)\s+(.+)$/i,/^when did (.+?) die$/i],
 ["birthPlace",/^d[oó]nde naci[oó]\s+(.+)$/i,/^where was (.+?) born$/i],
 ["architect",/^qui[eé]n (?:dise[nñ][oó]|proyect[oó]|fue el arquitecto de)\s+(.+)$/i,/^who designed (.+)$/i,/^qui a con[cç]u (.+)$/i],
 ["author",/^qui[eé]n (?:escribi[oó]|es el autor de|fue el autor de)\s+(.+)$/i,/^who wrote (.+)$/i,/^qui a [eé]crit (.+)$/i],
 ["capital",/^cu[aá]l es la capital de\s+(.+)$/i,/^what is the capital of (.+)$/i],
 ["works",/^(?:qu[eé]|cu[aá]les?)\s+(?:obras|libros|novelas|tratados|composiciones)\s+(?:escribi[oó]|compuso|cre[oó]|public[oó]|realiz[oó])\s+(.+)$/i,/^what (?:books|works) did (.+?) (?:write|compose|create)$/i],

 ["deathPlace",/^(?:d[oó]nde (?:muri[oó]|falleci[oó])|lugar de (?:muerte|fallecimiento) de)\s+(.+)$/i,/^where did (.+?) die$/i],
 ["birthPlace",/^lugar de nacimiento de\s+(.+)$/i],
 ["occupations",/^(?:a qu[eé] se dedicaba|qu[eé] profesi[oó]n ten[ií]a|cu[aá]l era la profesi[oó]n de)\s+(.+)$/i],
 ["movements",/^(?:a qu[eé] (?:movimiento|corriente|estilo) pertenec[ií]a|cu[aá]l (?:es|era) el estilo (?:arquitect[oó]nico )?de)\s+(.+)$/i],
 ["genres",/^(?:qu[eé] g[eé]nero (?:musical )?(?:tocaba|interpretaba|ten[ií]a)|cu[aá]l es el g[eé]nero musical de)\s+(.+)$/i],
 ["members",/^(?:qui[eé]nes (?:son|eran|fueron) los (?:integrantes|miembros) de|qui[eé]nes integraban)\s+(.+)$/i,/^who were the members of (.+)$/i],
 ["country",/^(?:en qu[eé] pa[ií]s (?:est[aá]|se encuentra|queda))\s+(.+)$/i,/^which country is (.+?) in$/i],
 ["place",/^(?:d[oó]nde (?:est[aá]|se encuentra|queda|se ubica))\s+(.+)$/i,/^where is (.+)$/i],
 ["founded",/^(?:cu[aá]ndo (?:se fund[oó]|fue fundad[oa]|se cre[oó])|en qu[eé] a[nñ]o se fund[oó])\s+(.+)$/i,/^when was (.+?) founded$/i],
 ["publication",/^(?:cu[aá]ndo (?:se public[oó]|fue publicad[oa])|en qu[eé] a[nñ]o se public[oó])\s+(.+)$/i,/^when was (.+?) published$/i],
 ["completion",/^(?:cu[aá]ndo (?:se construy[oó]|se inaugur[oó]|fue construid[oa])|en qu[eé] a[nñ]o se construy[oó])\s+(.+)$/i],
 ["date",/^(?:cu[aá]ndo (?:ocurri[oó]|sucedi[oó]|tuvo lugar|fue)|en qu[eé] a[nñ]o (?:ocurri[oó]|sucedi[oó]|fue))\s+(.+)$/i,/^when did (.+?) happen$/i],
 ["composer",/^(?:qui[eé]n (?:compuso|es el compositor de))\s+(.+)$/i,/^who composed (.+)$/i],
 ["creator",/^(?:qui[eé]n (?:pint[oó]|esculpi[oó]|cre[oó]))\s+(.+)$/i,/^who painted (.+)$/i],
 ["discoverer",/^(?:qui[eé]n (?:descubri[oó]|realiz[oó] el descubrimiento de))\s+(.+)$/i,/^who discovered (.+)$/i],
 ["inventor",/^(?:qui[eé]n invent[oó])\s+(.+)$/i,/^who invented (.+)$/i],
 ["director",/^(?:qui[eé]n dirigi[oó])\s+(.+)$/i,/^who directed (.+)$/i],
 ["winner",/^(?:qui[eé]n gan[oó])\s+(.+)$/i,/^who won (.+)$/i],
 ["definition",/^(?:qui[eé]n (?:fue|es)|qu[eé] (?:es|era|fue|significa))\s+(.+)$/i,/^(?:who|what) (?:is|was) (.+)$/i,/^(?:qui [eé]tait|qu['’]est-ce que)\s+(.+)$/i]
];
// Explicit classical-language questions use the local dictionary before web retrieval.
function lexicalPlan(raw){
 const q=clean(raw).replace(/[¿?¡!.,;:]+$/gu,"").replace(/^[¿¡]+/u,"").trim(),n=fold(q);
 const greek=/\b(?:griego|griega|greek|grec|grecque)\b/.test(n),latin=/\b(?:latin|latino|latina|latine)\b/.test(n);
 // Language is optional: exact attested entries determine it, not a guessed Latin default.
 if(!/\b(?:signific\w*|definici\w*|etimologi\w*|traduc\w*|meaning|mean|definition|etymology|sens|traduction)\b/.test(n))return null;
 let term=q.match(/(?:palabra|t[eé]rmino|vocablo|word|term|mot)\s+["“«']?([\p{L}\p{M}]+)["”»']?(?:\s+(?:en|in)\s+(?:lat[ií]n|griego|latin|greek))?$/iu)?.[1];
 if(!term)term=q.match(/(?:significa|significado\s+(?:de|del)|definici[oó]n\s+de|meaning\s+of|sens\s+de|etimolog[ií]a\s+de)\s+["“«']?([\p{L}\p{M}]+)["”»']?\s+(?:en|in)\s+(?:lat[ií]n|griego|latin|greek)$/iu)?.[1];
 if(!term)term=q.match(/(?:significa|significado|definici[oó]n|meaning|etimolog[ií]a|sens)\s+(?:en\s+)?(?:lat[ií]n|latin[oa]|grieg[oa]|latin|greek|grec)\s+(?:de\s+)?["“«']?([\p{L}\p{M}]+)["”»']?$/iu)?.[1];
 if(!term&&!greek&&!latin)term=q.match(/^(?:(?:cu[aá]l es el|qu[eé] es el)\s+significado\s+(?:de|del)|qu[eé] significa|significado\s+(?:de|del)|definici[oó]n\s+de|etimolog[ií]a\s+de|what does|what is the meaning of|meaning of|definition of|que signifie)\s+(?:(?:la|el|the)\s+)?(?:(?:palabra|t[eé]rmino|vocablo|word|term|mot)\s+)?["“«']?([\p{L}\p{M}]+)["”»']?(?:\s+mean)?$/iu)?.[1];
 if(!term){
  // General lexical questions: remove language and grammatical framing, never select an arbitrary final word.
  const tail=q.match(/(?:palabra|t[eé]rmino|vocablo|word|term|mot)\s+(.+)$/iu)?.[1] ||
   q.match(/(?:signific(?:a|ado)|definici[oó]n|etimolog[ií]a|meaning|definition|etymology|sens)\s+(?:de(?:l)?\s+|of\s+|du\s+)?(.+)$/iu)?.[1];
  if(tail){
   const parts=tail.replace(/["“”«»']/gu,"").split(/\s+/u).filter(w=>! /^(?:de|del|la|el|en|in|of|the|du|le|latin|latino|latina|latín|griego|griega|greek|grec|grecque|latine|clásico|clasico|classical|mean)$/iu.test(w));
   if(parts.length===1&&/^[\p{L}\p{M}]+$/u.test(parts[0]))term=parts[0];
  }
 }
 if(!term)return null;
 return {kind:"lexical",subject:term,language:greek?"grc":latin?"la":"auto",question:q};
}
const lexFold=x=>fold(x).replace(/ς/g,"σ");
function lexicalRecord(entry,language,locale="es"){
 if(!entry?.lemma)return null;
 const term=entry.lemma,el=locale==="en",fr=locale==="fr";
 const gloss=el?entry.en:fr?entry.fr:entry.es;
 if(!gloss)return null;
 const localLink="vitruvia-lexicon.html?q="+encodeURIComponent(term);
 const isSym=language==="la"&&lexFold(term)==="symmetria";
 const body=isSym?(el?"Symmetria (from Greek συμμετρία) means proportional correspondence or commensurability. Vitruvius defines it as the correspondence of the parts of a work to one another and to the whole according to a common measure. It is not merely modern mirror symmetry. De architectura I.2.4: «Item symmetria est ex ipsius operis membris conveniens consensus».":fr?"Symmetria (du grec συμμετρία) signifie proportion et commensurabilité. Vitruve la définit comme la correspondance des parties entre elles et avec l’ensemble selon une mesure commune. Il ne s’agit pas seulement de symétrie axiale. De architectura I.2.4 : «Item symmetria est ex ipsius operis membris conveniens consensus».":"Symmetria (del griego συμμετρία) significa proporción o conmensurabilidad. Para Vitruvio, es la correspondencia de las partes de una obra entre sí y con el conjunto según una medida común. No equivale simplemente a la simetría axial moderna. De architectura I.2.4: «Item symmetria est ex ipsius operis membris conveniens consensus»."):
 [term+": "+gloss+".",locale==="es"?entry.pos:null,locale==="es"?entry.senses?.[0]:null,locale==="es"?entry.vitruvian:null,entry.verified===false?(el?"Preliminary editorial gloss; check the original context.":fr?"Glose éditoriale provisoire ; vérifier le contexte.":"Glosa editorial preliminar; comprobar el contexto original."):null].filter(Boolean).join(" ");
 return {type:"topic",title:term,excerpt:body,source:isSym?"Vitruvio · De architectura I.2.4 · V514":"Vitruvia · Lexicon",link:isSym?"symmetria-en-vitruvio.html#locus-1-2-4":localLink,lexicalEvidence:true,verifiedPrimary:isSym,meta:entry.pos||"",rating:9000};
}

function matchEtymology(data,subject,language="auto"){
 const key=lexFold(subject);
 return (data?.entries||[]).filter(e=>["la","grc"].includes(e.l)&&(language==="auto"||language===e.l)&&[e.id,e.lemma,e.tr].filter(Boolean).some(x=>lexFold(x)===key));
}
function sharedLexicalRecord(entry,context,locale,latinData){
 const en=locale==="en",fr=locale==="fr",lang=entry.l;
 const l=latinData?.entries?.find(x=>lexFold(x.lemma)===lexFold(entry.lemma));
 const philosophical=(context?.entries||[]).find(x=>x.id===entry.id);
 const localized=en?philosophical?.en?.summary:fr?null:philosophical?.summary;
 const gloss=localized||(en?l?.en:fr?l?.fr:null);
 const senses=(entry.sens||[]).filter(Boolean).join(" ");
 const body=[entry.head||entry.lemma,lang==="grc"?(en?"Ancient Greek.":fr?"Grec ancien.":"Griego antiguo."):(en?"Latin.":fr?"Latin.":"Latín."),gloss||(en||fr?(en?"Editorial senses (Spanish): ":"Sens éditoriaux (espagnol) : ")+senses:senses),
 (!en&&!fr&&entry.etym)?entry.etym:null,
 entry.la?.length?(en?"Latin equivalents or related words (see entry): ":fr?"Équivalents ou mots latins apparentés (voir la fiche) : ":"Equivalentes o términos latinos relacionados (según la ficha): ")+entry.la.map(x=>x.w).join(", ")+".":null,
 entry.loci?.[0]?.c?(en?"Textual reference: ":fr?"Référence textuelle : ":"Referencia textual: ")+entry.loci[0].c+".":null].filter(Boolean).join(" ");
 return {type:"topic",title:entry.lemma,excerpt:body,source:"Vitruvia Lexicon · Etymologicum"+(entry.refs?.length?" · "+entry.refs.slice(0,2).join("; "):""),link:"vitruvia-lexicon.html?q="+encodeURIComponent(entry.lemma)+"&mode=palabra",lexicalEvidence:true,lexicalLanguage:lang,meta:entry.morph||"",rating:9000};
}
async function lookupShared(p,locale,signal){
 const load=(url)=>Promise.resolve(root.VitruviaData?.json(url,{signal,timeoutMs:8000})).catch(()=>null);
 const [etym,context,latin]=await Promise.all([load("data/lexicon/etymologicum.json"),load("data/lexicon/philosophical-context.json"),load("data/latin-lexicon.json")]);
 if(signal?.aborted)return null;
 const entries=matchEtymology(etym,p.subject,p.language);
 if(entries.length===1)return sharedLexicalRecord(entries[0],context,locale,latin);
 if(entries.length>1)return {type:"topic",title:p.subject,excerpt:entries.map(e=>sharedLexicalRecord(e,context,locale,latin).excerpt).join("\n\n"),link:"vitruvia-lexicon.html?q="+encodeURIComponent(p.subject),source:"Vitruvia Lexicon · Etymologicum",lexicalEvidence:true,rating:9000};
 const key=lexFold(p.subject);
 const local=(latin?.entries||[]).find(e=>(p.language==="grc"?[e.greek]:p.language==="la"?[e.lemma,...(e.forms||[])]:[e.lemma,e.greek,...(e.forms||[])]).filter(Boolean).some(x=>lexFold(x)===key));
 if(local){const greek=p.language==="grc"||p.language==="auto"&&local.greek&&lexFold(local.greek)===key;return lexicalRecord(greek?{...local,lemma:local.greek}:local,greek?"grc":"la",locale)}
 return null;
}

async function lookupLexical(p,locale,signal){
 if((p.language==="la"||p.language==="auto")&&["symmetria","symmetriae","symmetriam","symmetriarum"].includes(lexFold(p.subject)))return lexicalRecord({lemma:"symmetria",es:"conmensurabilidad",en:"commensurability",fr:"commensurabilité",pos:"Sustantivo femenino"},p.language,locale);
 return lookupShared(p,locale,signal);
}

function plan(raw){
 const compound=root.VitruviaClassicalResearch?.plan(raw);if(compound)return compound;
 const lex=lexicalPlan(raw);if(lex)return lex;
 const q=clean(raw).replace(/^(?:por favor[, ]+|(?:me )?pod[eé]s decir(?:me)?\s+|(?:me )?puedes decir(?:me)?\s+|quisiera saber\s+)/i,"");if(!q||q.length>180)return null;
 for(const [kind,...rules] of patterns)for(const re of rules){const m=q.match(re);if(!m)continue;
 const subject=clean(m[1]);if(subject.length<2||/\b(?:y por que|o por que|y como|and why|and how|y cuando|y donde|y quien|and when|and where)\b/.test(fold(subject)))return null;
 return {kind,subject,question:q};}return null;
}
function valueList(kind,f){
 if(!f)return [];
 if(["birth","death","date","founded","publication","completion"].includes(kind)){const v=f[kind]?.iso||f[kind]?.year;return v?[v]:[]}
 if(["birthPlace","deathPlace","place","country"].includes(kind))return f[kind]?.label&&!/^Q\d+$/.test(f[kind].label)?[f[kind].label]:[];
 return (Array.isArray(f[kind])?f[kind]:[]).map(x=>x?.label).filter(x=>x&&!/^Q\d+$/.test(x));
}

const stop=new Set("el la los las un una de del al en por para con y o a es fue era son fueron quien quienes que cual cuales como cuando donde why how what who the of in and for is was are to le les des du et est sur".split(" "));
const norm=x=>fold(x).replace(/[^\p{L}\p{N}]+/gu," ").trim();
const tokens=x=>norm(x).split(" ").filter(t=>t.length>1&&!stop.has(t));
function excerptOf(r){return String(r?.fullExtract||r?.excerpt||"").replace(/<[^>]*>/g," ").replace(/\s+/g," ").trim()}
function safeLink(x){return typeof x==="string"&&(/^(https?:\/\/[^/\s]+(?:\/|$)|(?:\.\/)?[a-z0-9_-]+\.html(?:[?#]|$))/i.test(x))&&!/[\u0000-\u001f]/.test(x)}
function selectEvidence(rows,query,kind="topic"){
 if(root.VitruviaDialogueUI?.contextIntent(query))return [];
 const q=tokens(query),qn=q.join(" ");if(!q.length)return [];
 return (rows||[]).map(r=>{
  if(!r?.title||!safeLink(r.link)||excerptOf(r).length<25)return null;
  if(/\b(?:restaurant|restaurante|hotel|pizzeria|cafeteria|tienda|shopping)\b/.test(norm([r.title,r.meta].join(" ")))&&!q.some(x=>["restaurant","restaurante","hotel","pizzeria","cafeteria","tienda","shopping"].includes(x)))return null;
  const names=[r.title,r.entityCanonical,...(Array.isArray(r.aliases)?r.aliases:[])].map(x=>tokens(x).join(" ")).filter(Boolean);
  const exact=names.includes(qn);
  const titleSet=new Set(tokens([r.title,r.entityCanonical,r.author].join(" ")));
  const textSet=new Set(tokens([r.title,r.author,excerptOf(r)].join(" ")));
  const coverage=q.filter(t=>textSet.has(t)).length/q.length;
  const fullTitle=q.every(t=>titleSet.has(t));
  const preferred=(r.preferredWiki||r.preferredAuthority)&&/^Q\d+$/.test(r.wikidataId||"");
  const strong=!!(r.documentedConcept||preferred&&fullTitle||exact);
  if(!strong&&!(coverage>=.75&&q.length>=2||fullTitle))return null;
  if(!strong&&kind==="definition")return null;
  const document=["passage","manuscript","edition","book","apparatus","topic","museum","authority"].includes(r.type);
  return {row:r,strong,score:(strong?100:0)+(exact?50:0)+(preferred?35:0)+(fullTitle?15:0)+(document?4:0)+coverage*20};
 }).filter(Boolean).sort((a,b)=>b.score-a.score).filter((x,i,a)=>a.findIndex(y=>y.row.link===x.row.link)===i).slice(0,3);
}
function concise(r){const text=excerptOf(r);if(text.length<=800)return text;const cut=text.slice(0,800),last=Math.max(cut.lastIndexOf(". "),cut.lastIndexOf("。"));return last>250?cut.slice(0,last+1):cut.replace(/\s+\S*$/,"")+"…"}

function earliestDatedWork(rows,question=""){
 const n=fold(question);
 const kind=/\b(libro|novela)\b/.test(n)?"book":/\bedificio\b/.test(n)?"building":/\bpelicula\b/.test(n)?"film":/\bcuadro\b/.test(n)?"painting":null;
 const valid=(rows||[]).filter(r=>/^Q\d+$/.test(r?.id||"")&&r.label&&!/^Q\d+$/.test(r.label)&&/^-?\d{1,16}(?:-\d\d-\d\d)?$/.test(r.date||"")&&["author","architect","creator","director","composer","performer"].includes(r.role)&&(!kind||r.kind===kind)&&(!/\bcomposicion\b/.test(n)||r.role==="composer"));
 const order=r=>{const m=r.date.match(/^(-?\d+)(?:-(\d\d)-(\d\d))?$/);return Number(m[1])*10000+Number(m[2]||0)*100+Number(m[3]||0)};
 valid.sort((a,b)=>order(a)-order(b));
 if(!valid.length)return [];
 const y=valid[0].date.match(/^-?\d+/)[0];return valid.filter(r=>r.date.match(/^-?\d+/)[0]===y).slice(0,4);
}
root.VitruviaSemanticAnswers={plan,valueList,selectEvidence,concise,safeLink,lexicalPlan,lexicalRecord,lookupLexical,matchEtymology,sharedLexicalRecord,earliestDatedWork};
if(typeof document==="undefined")return;
let active=null,seq=0,lastId="",panel=null,renderKey="";
const L=(es,en,fr)=>({en,fr})[document.documentElement.lang]||es;
function el(tag,txt){const n=document.createElement(tag);if(txt)n.textContent=txt;return n}
function show(title,body,url,source,more=[]){
 if(!panel)return;
 const key=JSON.stringify([title,body,url,source,more.map(x=>x.row.link)]);if(key===renderKey)return;renderKey=key;
 panel.replaceChildren(el("h3",title));
 const text=String(body||"");const parts=text.length>420?text.match(/.{1,420}?(?:[.!?](?=\s|$)|$)|.{1,420}(?:\s|$)/g):null;
 if(parts&&parts.join("").replace(/\s/g,"")===text.replace(/\s/g,"")){for(const p of parts.map(x=>x.trim()).filter(Boolean))panel.append(el("p",p))}else panel.append(el("p",text));
 const links=el("div");links.className="vr-answer-sources";
 const add=(href,label)=>{if(!safeLink(href))return;const a=el("a",label);a.href=href;if(/^https?:\/\//i.test(href)){a.target="_blank";a.rel="noopener noreferrer"}links.append(a)};
 if(url)add(url,source||L("Fuente","Source","Source"));
 for(const item of more){const r=item.row;if(r.link!==url)add(r.link,(r.source||r.author||L("Fuente","Source","Source"))+" · "+r.title)}
 if(links.childNodes.length)panel.append(links);
}
function begin(detail){
 const token=++seq;lastId="";renderKey="";
 const q=String(detail?.query||"").trim();
 const existing=q?root.VitruviaQuestionIntent?.plan(q):null;
 const handled=!detail?.lexical&&(existing?.kind==="reading"||!!existing?.occupation||!!existing?.reviewed);
 active=q&&!handled?{...(detail.semanticQuestion||{kind:"topic",subject:existing?.topic||q}),query:q,token}:null;
 const host=document.getElementById("vr-answer-slot");if(!host)return;
 panel=document.getElementById("vr-semantic-answer");if(!panel){panel=el("section");panel.id="vr-semantic-answer";panel.setAttribute("aria-live","polite");host.prepend(panel)}
 document.body.classList.toggle("vr-unified-answer",!!active);
 panel.hidden=!active;if(active)show(L("Respuesta de Vitruvia","Vitruvia answer","Réponse de Vitruvia"),L("Buscando información relacionada…","Finding relevant information…","Recherche d’informations pertinentes…"));
}
function receive(snapshot){
 const a=active;if(!a||snapshot?.query!==a.query)return;
 const rows=snapshot.rows||[];
 if(a.kind==="missing-context"){
  show(L("Necesito identificar el referente","Which person or subject?","De quel sujet s’agit-il ?"),L("¿De quién o de qué hablás? Indicá el nombre para poder responder sin confundirlo con otro tema.","Please name the subject so I can answer about the right topic.","Indiquez le sujet pour éviter toute confusion."));
  return;
 }
 if(a.kind==="classical-research"){
  if(rows.length){
   panel.replaceChildren(el("h3",L("Investigación comparativa","Comparative research","Recherche comparative")));
   for(const r of rows){const section=el("div");section.className="vr-research-answer-section";section.append(el("h4",r.title),el("p",r.excerpt));if(safeLink(r.link)){const link=el("a",r.source);link.href=r.link;section.append(link)}panel.append(section)}
   lastId=rows[0].link;
  }else if(snapshot.complete)show(L("Investigación no concluyente","Inconclusive research","Recherche non concluante"),L("No se recuperaron suficientes testimonios en el tiempo disponible.","Not enough evidence was retrieved in the time available.","Les témoignages récupérés sont insuffisants."));
  return;
 }
 if(a.kind==="lexical"){
  const r=rows.find(x=>x.lexicalEvidence);
  if(r){show(L("Significado documentado","Documented meaning","Sens documenté"),r.excerpt,r.link,r.source);lastId=r.link}
  else if(snapshot.complete){const link="vitruvia-lexicon.html?q="+encodeURIComponent(a.subject);show(L("Consulta léxica","Lexical query","Recherche lexicale"),L("No encontré una entrada local para este término. Consulta el Lexicon para ampliar la búsqueda.","No local entry was found. Consult the Lexicon for further research.","Aucune entrée locale trouvée. Consultez le Lexicon."),link,"Lexicon")}
  return;
 }
 const evidence=selectEvidence(rows,a.subject,a.kind);
 const identity=rows.find(r=>(r.preferredWiki||r.preferredAuthority)&&/^Q\d+$/.test(r.wikidataId||""));
 if(a.kind==="definition"||a.kind==="topic"){
  // A resolved authority has already passed the subject resolver, including spelling variants.
  const complex=a.kind==="topic"&&/^(?:por que|como|why|how|pourquoi|comment|cual es la diferencia|que diferencias|diferencias|compara|compare|que relacion|what is the difference)\b/.test(norm(a.question||a.query));
  const hit=identity&&safeLink(identity.link)&&excerptOf(identity).length>=25?{row:identity,strong:!complex}:evidence[0];
  if(hit){const r=hit.row;show(hit.strong&&!complex?L("Respuesta de Vitruvia","Vitruvia answer","Réponse de Vitruvia"):L("Información relacionada · respuesta parcial","Related information · partial answer","Informations liées · réponse partielle"),concise(r),r.link,r.source||r.author||r.title,evidence.slice(0,3));lastId=r.wikidataId||r.link;return}
  if(snapshot.complete&&!lastId)show(L("Sin evidencia suficiente","Insufficient evidence","Preuves insuffisantes"),L("No encontré una respuesta verificable para esta consulta. Puedes revisar los resultados disponibles o reformular la pregunta.","No verified answer found. Review available results or rephrase the question.","Aucune réponse vérifiable. Consultez les résultats ou reformulez la question."));return
 }
 if(!identity){if(snapshot.complete&&!lastId)show(L("Evidencia insuficiente","Insufficient evidence","Preuves insuffisantes"),L("No se recuperó una identidad verificable. Consulta las fuentes que siguen.","No verified identity was retrieved. See the sources below.","Aucune identité vérifiable retrouvée."));return}
 if(lastId===identity.wikidataId)return;lastId=identity.wikidataId;
 const token=a.token,requestedId=identity.wikidataId,label=identity.entityCanonical||identity.title,source="https://www.wikidata.org/wiki/"+identity.wikidataId;
 if(document.getElementById("search-privacy")?.getAttribute("aria-pressed")==="true"){show(L("Consulta privada","Private search","Recherche privée"),L("No se realiza una consulta adicional de datos.","No additional fact lookup.","Aucune recherche factuelle supplémentaire."));return}
 if(a.kind==="firstWork"){
  show(L("Buscando obras fechadas","Finding dated works","Recherche d’œuvres datées"),label);
  let timer;
  Promise.race([Promise.resolve(root.VitruviaUnderstand?.works(requestedId,document.documentElement.lang)),new Promise(resolve=>{timer=setTimeout(()=>resolve([]),12500)})]).then(items=>{
   if(token!==seq||!active||lastId!==requestedId)return;
   const found=earliestDatedWork(items,a.question);
   if(found.length){const first=found[0],year=first.date.match(/^-?\d+/)[0];const date=year.startsWith("-")?year.slice(1)+L(" a. C."," BCE"," av. J.-C."):year;
    show(L("Obra más temprana entre las registradas","Earliest work among retrieved records","Œuvre la plus ancienne parmi les notices retrouvées"),label+": "+found.map(x=>x.label).join(" · ")+" ("+date+"). "+L("Es la más temprana entre las obras fechadas recuperadas; no prueba que haya sido su primera obra.","This is the earliest among retrieved dated works, not proof of their first work.","Il s’agit de la plus ancienne œuvre datée retrouvée, non d’une première œuvre attestée."),"https://www.wikidata.org/wiki/"+first.id,"Wikidata · "+first.label,found.slice(1).map(x=>({row:{link:"https://www.wikidata.org/wiki/"+x.id,title:x.label,source:"Wikidata"}})));
   }else show(L("Cronología no verificada","Chronology not verified","Chronologie non vérifiée"),L("No pude recuperar obras fechadas suficientes para establecer cuál fue la primera.","Insufficient dated works were retrieved to establish the first.","Les œuvres datées retrouvées ne suffisent pas à établir la première."),source,"Wikidata");
  }).catch(()=>{if(token===seq&&lastId===requestedId)show(L("Fuente no disponible","Source unavailable","Source indisponible"),L("No se pudo consultar la cronología.","Chronology unavailable.","Chronologie indisponible."),source,"Wikidata")}).finally(()=>clearTimeout(timer));
  return;
 }
 Promise.resolve(root.VitruviaUnderstand?.facts(identity.wikidataId,document.documentElement.lang)).then(f=>{
 if(token!==seq||!active||lastId!==requestedId)return;const values=valueList(a.kind,f);
 if(values.length)show(a.kind==="works"?L("Obras destacadas registradas (no exhaustivo)","Recorded notable works (not exhaustive)","Œuvres notables (non exhaustif)"):L("Dato documentado","Documented fact","Fait documenté"),label+": "+values.join(" · "),source,"Wikidata · "+identity.wikidataId);
 else show(L("Evidencia insuficiente","Insufficient evidence","Preuves insuffisantes"),L("La ficha de autoridad no aporta un dato verificable.","No verified value in the authority record.","Aucune valeur vérifiable dans la notice."),source,"Wikidata");
 }).catch(()=>{if(token===seq&&lastId===requestedId)show(L("Fuente no disponible","Source unavailable","Source indisponible"),L("Los demás resultados siguen disponibles.","Other results remain available.","Les autres résultats restent disponibles."),source,"Wikidata")});
}
root.addEventListener("vitruvia:search",e=>begin(e.detail));root.addEventListener("vitruvia:results",e=>receive(e.detail));root.addEventListener("vitruvia:clear",()=>begin(null));
})(window);