/* Semantic questions: verified subject + facts, without paid inference. */
(function(root){"use strict";
const clean=s=>String(s||"").trim().replace(/^[¿¡\s]+|[?!.;\s]+$/g,"").trim();
const fold=s=>clean(s).normalize("NFD").replace(/\p{M}/gu,"").toLowerCase();
const patterns=[
 ["birth",/^(?:cu[aá]ndo naci[oó]|fecha de nacimiento de)\s+(.+)$/i,/^when was (.+?) born$/i,/^quand est n[eé]e?\s+(.+)$/i],
 ["death",/^(?:cu[aá]ndo (?:muri[oó]|falleci[oó])|fecha de (?:muerte|fallecimiento) de)\s+(.+)$/i,/^when did (.+?) die$/i],
 ["birthPlace",/^d[oó]nde naci[oó]\s+(.+)$/i,/^where was (.+?) born$/i],
 ["architect",/^qui[eé]n (?:dise[nñ][oó]|proyect[oó]|fue el arquitecto de)\s+(.+)$/i,/^who designed (.+)$/i,/^qui a con[cç]u (.+)$/i],
 ["author",/^qui[eé]n (?:escribi[oó]|es el autor de|fue el autor de)\s+(.+)$/i,/^who wrote (.+)$/i,/^qui a [eé]crit (.+)$/i],
 ["capital",/^cu[aá]l es la capital de\s+(.+)$/i,/^what is the capital of (.+)$/i],
 ["works",/^(?:qu[eé]|cu[aá]les?)\s+(?:obras|libros|novelas|tratados|composiciones)\s+(?:escribi[oó]|compuso|cre[oó]|public[oó]|realiz[oó])\s+(.+)$/i,/^what (?:books|works) did (.+?) (?:write|compose|create)$/i],
 ["definition",/^(?:qui[eé]n (?:fue|es)|qu[eé] (?:es|era|fue|significa))\s+(.+)$/i,/^(?:who|what) (?:is|was) (.+)$/i,/^(?:qui [eé]tait|qu['’]est-ce que)\s+(.+)$/i]
];
function plan(raw){
 const q=clean(raw);if(!q||q.length>180)return null;
 for(const [kind,...rules] of patterns)for(const re of rules){const m=q.match(re);if(!m)continue;
 const subject=clean(m[1]);if(subject.length<2||/\b(?:y por que|o por que|y como|and why|and how)\b/.test(fold(subject)))return null;
 return {kind,subject,question:q};}return null;
}
function valueList(kind,f){
 if(!f)return [];
 if(kind==="birth"||kind==="death"){const v=f[kind]?.iso||f[kind]?.year;return v?[v]:[]}
 if(kind==="birthPlace")return f.birthPlace?.label&&!/^Q\d+$/.test(f.birthPlace.label)?[f.birthPlace.label]:[];
 return (Array.isArray(f[kind])?f[kind]:[]).map(x=>x?.label).filter(x=>x&&!/^Q\d+$/.test(x));
}
root.VitruviaSemanticAnswers={plan,valueList};
if(typeof document==="undefined")return;
let active=null,seq=0,lastId="",panel=null;
const L=(es,en,fr)=>({en,fr})[document.documentElement.lang]||es;
function el(tag,txt){const n=document.createElement(tag);if(txt)n.textContent=txt;return n}
function show(title,body,url,source){
 if(!panel)return;panel.replaceChildren(el("h3",title),el("p",body));
 if(url){const a=el("a",source);a.href=url;a.target="_blank";a.rel="noopener noreferrer";panel.append(a)}
}
function begin(detail){
 const token=++seq;lastId="";active=detail?.semanticQuestion?{...detail.semanticQuestion,query:detail.query,token}:null;
 const host=document.getElementById("results");if(!host)return;
 if(!panel){panel=el("section");panel.id="vr-semantic-answer";panel.setAttribute("aria-live","polite");host.prepend(panel)}
 panel.hidden=!active;if(active)show(L("Respuesta documentada","Documented answer","Réponse documentée"),L("Buscando evidencia para responder…","Finding evidence…","Recherche de preuves…"));
}
function receive(snapshot){
 const a=active;if(!a||snapshot?.query!==a.query)return;
 const rows=snapshot.rows||[],identity=rows.find(r=>(r.preferredWiki||r.preferredAuthority)&&/^Q\d+$/.test(r.wikidataId||""));
 if(a.kind==="definition"){
  const hit=identity||rows.find(r=>r.documentedConcept&&r.link);
  const excerpt=String(hit?.fullExtract||hit?.excerpt||"").trim();
  if(hit&&excerpt&&hit.link){const text=excerpt.split(/\n/).find(x=>x.trim().length>35)||excerpt;show(L("Respuesta documentada","Documented answer","Réponse documentée"),text.length>700?text.slice(0,700).replace(/\s+\S*$/,"")+"…":text,hit.link,hit.source||hit.author||"Fuente");lastId=hit.wikidataId||hit.link;return}
 }
 if(!identity||a.kind==="definition"){if(snapshot.complete&&!lastId)show(L("Evidencia insuficiente","Insufficient evidence","Preuves insuffisantes"),L("No se recuperó evidencia verificable para responder. Consultá las fuentes que siguen.","No verified evidence was retrieved. See the sources below.","Aucune preuve vérifiable retrouvée. Consultez les sources ci-dessous."));return}
 if(lastId===identity.wikidataId)return;lastId=identity.wikidataId;
 const token=a.token,label=identity.entityCanonical||identity.title,source="https://www.wikidata.org/wiki/"+identity.wikidataId;
 if(document.getElementById("search-privacy")?.getAttribute("aria-pressed")==="true"){show(L("Consulta privada","Private search","Recherche privée"),L("No se realiza una consulta adicional de datos.","No additional fact lookup.","Aucune recherche factuelle supplémentaire."));return}
 Promise.resolve(root.VitruviaUnderstand?.facts(identity.wikidataId,document.documentElement.lang)).then(f=>{
 if(token!==seq||!active)return;const values=valueList(a.kind,f);
 if(values.length)show(a.kind==="works"?L("Obras destacadas registradas (no exhaustivo)","Recorded notable works (not exhaustive)","Œuvres notables (non exhaustif)"):L("Dato documentado","Documented fact","Fait documenté"),label+": "+values.join(" · "),source,"Wikidata · "+identity.wikidataId);
 else show(L("Evidencia insuficiente","Insufficient evidence","Preuves insuffisantes"),L("La ficha de autoridad no aporta un dato verificable.","No verified value in the authority record.","Aucune valeur vérifiable dans la notice."),source,"Wikidata");
 }).catch(()=>{if(token===seq)show(L("Fuente no disponible","Source unavailable","Source indisponible"),L("Los demás resultados siguen disponibles.","Other results remain available.","Les autres résultats restent disponibles."),source,"Wikidata")});
}
root.addEventListener("vitruvia:search",e=>begin(e.detail));root.addEventListener("vitruvia:results",e=>receive(e.detail));root.addEventListener("vitruvia:clear",()=>begin(null));
})(window);