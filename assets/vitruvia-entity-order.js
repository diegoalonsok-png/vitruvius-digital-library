/* Vitruvia · orden por entidad e importancia (capa aditiva, fuentes gratuitas).
 *
 * Cuando la consulta quedó identificada con una entidad de Wikidata (p. ej.
 * «Miguel Ángel» → Q5592, Michelangelo Buonarroti), los resultados se ordenan
 * de forma coherente con esa identidad, sin quitar ninguno:
 *   1. primero los que nombran a la entidad por cualquiera de sus nombres
 *      documentados en Wikidata (Michelangelo, Buonarroti, Michel-Ange…);
 *   2. después los neutrales;
 *   3. al final los homónimos: el nombre buscado seguido de otro nombre propio
 *      que no pertenece a la entidad («Miguel Ángel Asturias»).
 * Dentro de cada grupo se conserva el orden que ya calculaba el buscador.
 *
 * importance(): notabilidad de un candidato de Wikidata medida por la cantidad
 * de Wikipedias y proyectos que tienen artículo sobre él (sitelinks). Es un
 * criterio público, verificable y gratuito; no es un juicio de valor académico.
 * Los pesos de assets/vitruvia-entity-order.js se reajustan con
 * scripts/train-vitruvia-entity-order.py sobre data/eval/vitruvia-entidades-ambiguas.json
 * (con una parte reservada para comprobar), y sólo se cambian tras revisión.
 */
(()=>{"use strict";
const WD="https://www.wikidata.org/w/api.php?";
// Pesos del orden de candidatos: importance = Σ peso × rasgo. Se reajustan con
// scripts/train-vitruvia-entity-order.py (parte de entrenamiento y parte reservada)
// y sólo se cambian aquí después de revisión humana.
// 23 dic 2026: exact 80 → 30, propuesto por el motor Python con el banco de 36
// nombres (entrenamiento 20/27 → 27/27; reservada 6/9 → 8/9). Rasgo «surname» nuevo, en 0
// hasta que el reajuste lo mida.
const WEIGHTS={exact:30,prefix:22,surname:0,sitelinks:14,generic:-60,commercial:-200,person:0,work:0};
const SITELINKS_LOG_CAP=8; // ≈ 255 sitelinks
const fold=s=>String(s||"").normalize("NFD").replace(/\p{M}/gu,"").toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").replace(/\s+/g," ").trim();
const GENERIC=/desambiguaci|disambiguation|homonymie|wikimedia|nombre de pila|given name|prenom|family name|apellido|nom de famille|cognome|nome proprio|male given name|female given name/;
const COMMERCIAL=/\b(?:restaurant(?:e|s|es)?|pizzeria|cafeteria|coffee shop|hotel|hostel|hostal|tienda|boutique|nightclub|discoteca|shopping mall|centro comercial|fast food|empresa|company|brand|marca)\b/;
const cache=new Map();
async function getJSON(params,ms=4000){
 const ctrl=typeof AbortController==="function"?new AbortController():null;const t=ctrl?setTimeout(()=>ctrl.abort(),ms):null;
 try{const r=await fetch(WD+new URLSearchParams({...params,format:"json",origin:"*"}),{signal:ctrl?.signal,headers:{accept:"application/json"}});if(!r.ok)throw Error("HTTP "+r.status);return await r.json()}
 finally{if(t)clearTimeout(t)}
}
// Datos públicos de Wikidata: nombres (etiquetas y alias) y número de sitelinks.
async function entities(ids){
 const want=[...new Set(ids)].filter(id=>/^Q\d+$/.test(id)&&!cache.has(id));
 for(let i=0;i<want.length;i+=20){
  const part=want.slice(i,i+20);
  const p=getJSON({action:"wbgetentities",ids:part.join("|"),props:"labels|aliases|descriptions|sitelinks",languages:"es|en|fr|it|de|la|pt"}).then(d=>{
   const out=new Map();
   for(const id of part){const e=d.entities?.[id];if(!e||e.missing!==undefined){out.set(id,null);continue}
    const names=new Set();
    for(const l of Object.values(e.labels||{}))names.add(l.value);
    for(const list of Object.values(e.aliases||{}))for(const a of list)names.add(a.value);
    out.set(id,{id,names:[...names],descriptions:Object.fromEntries(Object.entries(e.descriptions||{}).map(([k,v])=>[k,v.value])),sitelinks:Object.keys(e.sitelinks||{}).length});
   }
   return out;
  }).catch(()=>new Map(part.map(id=>[id,null])));
  for(const id of part)cache.set(id,p.then(m=>m.get(id)||null));
 }
 return Promise.all(ids.map(id=>cache.get(id)||Promise.resolve(null)));
}
// Rasgos de un candidato {id,label,description} para la consulta. El rasgo de
// importancia es log2(1+sitelinks), con tope, para que la fama no anule el nombre.
const PERSON=/\b(?:pintor|escultor|arquitect|escritor|poeta|filosof|matematic|fisic|astronom|compositor|music|emperador|rey|reina|faraon|politic|cientific|painter|sculptor|architect|writer|poet|philosoph|mathematic|physicist|composer|emperor|king|queen|pharaoh|scientist|peintre|ecrivain|philosophe|compositeur)/;
const WORK=/\b(?:novela|obra|tratado|poema|pintura|escultura|edificio|novel|treatise|poem|painting|sculpture|building|roman|traite)\b/;
function features(query,candidate,info){
 const q=fold(query),label=fold(candidate.label),d=fold(candidate.description||info?.descriptions?.es||info?.descriptions?.en||"");
 const names=(info?.names||[]).map(fold);
 const exact=label===q||names.includes(q);
 return {
  exact:exact?1:0,
  prefix:!exact&&label.startsWith(q+" ")?1:0,
  // El nombre buscado es el apellido o la última parte del nombre («Goya» → Francisco de Goya).
  surname:!exact&&(label.endsWith(" "+q)||names.some(n=>n.endsWith(" "+q)))?1:0,
  sitelinks:Math.min(SITELINKS_LOG_CAP,Math.log2(1+(info?.sitelinks||0))),
  generic:GENERIC.test(d)?1:0,
  commercial:COMMERCIAL.test(d)&&!COMMERCIAL.test(q)?1:0,
  person:PERSON.test(d)?1:0,
  work:WORK.test(d)?1:0
 };
}
function importance(query,candidate,info,weights=WEIGHTS){
 const f=features(query,candidate,info);let s=0;
 for(const k of Object.keys(f))s+=(weights[k]||0)*f[k];
 return s;
}
// Ordena candidatos de Wikidata por importancia para la consulta (mayor a menor).
async function rankCandidates(query,candidates){
 const list=(candidates||[]).filter(c=>c&&/^Q\d+$/.test(c.id));
 const infos=await entities(list.map(c=>c.id));
 return list.map((c,i)=>({...c,sitelinks:infos[i]?.sitelinks||0,importance:importance(query,c,infos[i])}))
  .sort((a,b)=>b.importance-a.importance);
}
// ---- Orden de resultados por coherencia con la entidad identificada ----------
let current=null; // {qid, query, names:Set(fold), tokens:Set}
async function learn(entity){
 if(!entity?.qid){current=null;return}
 const [info]=await entities([entity.qid]);
 const names=new Set([entity.label,...(info?.names||[])].map(fold).filter(n=>n.length>=3));
 const tokens=new Set([...names].flatMap(n=>n.split(" ")).filter(t=>t.length>=3));
 current={qid:entity.qid,query:fold(entity.query||entity.label),corrected:fold(entity.corrected||""),label:fold(entity.label),names,tokens};
}
window.addEventListener?.("vitruvia:entity",e=>{void learn(e.detail)});
const NAME_WORD=/^[\p{Lu}][\p{L}'’-]+$/u;
// Clasifica una fila: 1 nombra a la entidad, 0 neutral, -1 homónimo.
function relation(row,query){
 if(!current)return 0;
 const fields=[row?.title,row?.author].map(x=>String(x||""));
 const all=fold(fields.join(" ")+" "+String(row?.excerpt||"").slice(0,600));
 const q=fold(query);
 for(const n of current.names){if(n!==q&&n.length>=5&&(" "+all+" ").includes(" "+n+" "))return 1}
 // Un apellido o nombre distintivo de la entidad («Buonarroti») también la nombra.
 const qSet=new Set(q.split(" "));
 for(const t of current.tokens){if(t.length>=6&&!qSet.has(t)&&(" "+all+" ").includes(" "+t+" "))return 1}
 // Homónimo: el nombre buscado seguido, sin puntuación, de otro nombre propio ajeno a la entidad.
 const qWords=q.split(" ");
 for(const field of fields){
  const words=field.split(/\s+/);
  const f=words.map(fold);
  for(let i=0;i+qWords.length<=f.length;i++){
   if(qWords.some((w,j)=>f[i+j]!==w))continue;
   const last=words[i+qWords.length-1]||"",next=words[i+qWords.length];
   if(!next||/[,.;:·()\[\]«»"“”]$/.test(last))continue;
   const n=fold(next);
   if(NAME_WORD.test(next.replace(/[,.;:]$/,""))&&n.length>=3&&!current.tokens.has(n))return -1;
  }
 }
 return 0;
}
// Reordena sin quitar: entidad → neutrales → homónimos, estable dentro de cada grupo.
function order(rows,query){
 if(!current||!Array.isArray(rows)||rows.length<2)return null;
 const q=fold(query);
 if(![current.query,current.corrected,current.label].includes(q)&&!current.names.has(q))return null;
 const groups={1:[],0:[],"-1":[]};
 for(const r of rows)groups[relation(r,query)].push(r);
 if(!groups[1].length&&!groups[-1].length)return null;
 return [...groups[1],...groups[0],...groups[-1]];
}
window.VitruviaEntityOrder={order,relation,rankCandidates,importance,features,entities,learn,weights:WEIGHTS,version:"1.0.0-entity-coherence"};
})();
