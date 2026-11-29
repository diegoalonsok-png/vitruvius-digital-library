/* Lightweight semantic relevance model trained in PyTorch CPU on synthetic
 * preferences (2560 train / 640 holdout). Browser inference, no network,
 * no user query retention, no generative assertions. Not a live benchmark. */
(()=>{"use strict";
const W=[4.328818321228027,2.3920114040374756,2.9763221740722656,2.8436849117279053,1.3469353914260864,1.5159982442855835,-0.18259145319461823,1.3517612218856812,-0.33280646800994873,3.8672118186950684,-4.563866138458252],B=-6.193129539489746;
const norm=s=>String(s||"").normalize("NFD").replace(/\p{M}/gu,"").toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim();
const stop=new Set("de del la las los el un una que con por para como cual quien sobre donde es en a y o the of or and to in le des les sur du et what who was is read leer lire libros books livres works obras oeuvre oeuvres biografia biography bibliografia bibliography".split(" "));
const toks=s=>[...new Set(norm(s).split(" ").filter(x=>x.length>=2&&!stop.has(x)))];
const groups=[
"symmetria simetria symmetry symetrie συμμετρια","decor decoro propriety convenance","eurythmia euritmia eurythmy eurythmie","proportio proporcion proportion αναλογια","firmitas solidez durability solidite","utilitas utilidad utility utilite","venustas belleza beauty beaute","architectura arquitectura architecture architettura","domus casa house maison","templum aedes templo temple","columna columnae columna column colonne","urbs civitas ciudad city ville polis","aquaeductus aquaeductus acueducto aqueduct aqueduc","theatrum teatro theater theatre","logos λογος","philosophia filosofia philosophy philosophie","manuscrito manuscript codex codice manuscrit","vitruvio vitruvius vitruve","homer homero homere homerus","platon plato","aristoteles aristotle aristote","cicero ciceron","lucretius lucrecio lucrece","agustin augustine augustin augustinus","novela novel roman","musica music musique","pelicula film movie cinema","pintura painting peinture","escultura sculpture","astronomia astronomy astronomie","matematica mathematics mathematiques","medicina medicine","biologia biology biologie","ingenieria engineering ingenierie"
].map(x=>new Set(toks(x)));
const has=(s,t)=>(" "+s+" ").includes(" "+t+" ");
const coverage=(q,field)=>q.length?q.filter(t=>has(field,t)).length/q.length:0;
function prepare(query){const raw=norm(query),q=toks(query),concepts=groups.filter(g=>q.some(t=>g.has(t)));return{raw,q,concepts,reading:/\b(lee|leer|lectura|read|reading|lire|lecture|texto completo|full text|texte integral)\b/.test(raw)}}
function readable(row){return !!(row.localReader?.verified||row.localViewer||row.readable||row.links?.some(x=>/^(?:corpus|documents)\//.test(x.url||""))||/^(?:lector-bilingue|classics-text-reader)\.html(?:\?|$)/.test(row.link||""))}
function score(p,row){
 if(!p.q.length||!row?.title)return 0;
 const title=norm(row.title),author=norm(row.author),all=norm([row.title,row.author,row.entityCanonical,row.excerpt,row.latin,row.translation,...(row.aliases||[])].join(" ").slice(0,12000));
 const semantic=p.concepts.length?p.concepts.filter(g=>[...g].some(t=>has(all,t))).length/p.concepts.length:0;
 const rd=Number(readable(row)),ri=Number(p.reading);
 const f=[Number(title===p.raw),coverage(p.q,title),coverage(p.q,author),semantic,coverage(p.q,all),Number(has(all,p.q.join(" "))),rd,Number(!!(row.wikidataId&&(row.preferredWiki||row.preferredAuthority))),ri,rd*ri,Number(/\b(restaurant|restaurante|pizzeria|hotel)\b/.test(title)&&!(/\b(restaurant|restaurante|pizzeria|hotel)\b/.test(p.raw)))];
 const z=f.reduce((s,v,i)=>s+W[i]*v,B);
 return 1/(1+Math.exp(-z));
}
function boost(p,row){if(!p.q.length||!row?.title)return 0;return Math.round((score(p,row)-.5)*360)}
window.VitruviaTorchRank={prepare,score,boost,readable,version:"torch-linear-semantic-v1"};
})();
