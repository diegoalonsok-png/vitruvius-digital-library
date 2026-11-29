/* Linear baseline + 105-parameter PyTorch CPU MLP. Pairwise training on 5600 synthetic preferences, 1400 holdout. Browser inference, no query retention. Synthetic validation is not a live benchmark. */
(()=>{"use strict";
const W=[3.591265916824341,0.766498327255249,2.7830448150634766,6.826137065887451,1.8336180448532104,1.4881283044815063,-0.21374540030956268,3.9281675815582275,-0.17113633453845978,0.2774456739425659,-3.707343816757202],B=-5.950647830963135;
const M={"w1":[[0.45417,-1.72549,1.82017,1.36738,0.17774,0.82262,0.38292,0.71835,-0.13673,0.54498,-0.53122],[-0.50854,0.59268,-0.96162,-1.43666,-0.88787,-0.77658,-0.5183,-0.65485,0.45569,-0.2116,0.53884],[0.68385,-0.81626,1.51644,2.756,2.18002,1.32891,0.1661,0.78529,0.336,0.27695,-0.53751],[-0.56261,0.8153,-1.09876,-0.76333,0.1072,-0.68856,-0.40722,-0.35534,0.38018,-0.33867,0.50685],[-0.65083,0.81905,-0.9044,-1.19617,-0.5678,-0.42276,-0.17037,-0.26725,0.32449,-0.45761,0.62434],[0.27952,-0.42274,0.88762,1.22176,0.60577,0.6876,0.314,0.30991,-0.29658,0.26533,-0.56593],[-0.61152,0.3097,-0.92835,-1.60161,-0.8128,-0.34643,-0.07064,-0.22802,-0.16015,-0.1632,0.39771],[-0.4841,0.70379,-0.98434,-1.24077,-0.71465,-0.51253,-0.12332,-0.44951,0.15277,-0.44387,0.36365]],"b1":[-1.68993,1.2668,-2.69752,0.91511,1.12725,-1.13947,1.48374,1.29274],"w2":[1.45382,-1.20561,2.61846,-1.12139,-1.4696,1.11945,-1.27167,-1.22201],"b2":-0.1106};
const norm=s=>String(s||"").normalize("NFD").replace(/\p{M}/gu,"").toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim();
const stop=new Set("de del la las los el un una que con por para como cual quien sobre donde es en a y o the of or and to in le des les sur du et what who was is read leer lire libros books livres works obras oeuvre oeuvres biografia biography bibliografia bibliography".split(" "));
const toks=s=>[...new Set(norm(s).split(" ").filter(x=>x.length>=2&&!stop.has(x)))];
const groups=[
"symmetria simetria symmetry symetrie συμμετρια","decor decoro propriety convenance","eurythmia euritmia eurythmy eurythmie","proportio proporcion proportion αναλογια","firmitas solidez durability solidite","utilitas utilidad utility utilite","venustas belleza beauty beaute","architectura arquitectura architecture architettura","domus casa house maison","templum aedes templo temple","columna columnae columna column colonne","urbs civitas ciudad city ville polis","aquaeductus aquaeductus acueducto aqueduct aqueduc","theatrum teatro theater theatre","logos λογος","philosophia filosofia philosophy philosophie","manuscrito manuscript codex codice manuscrit","vitruvio vitruvius vitruve","homer homero homere homerus","platon plato","aristoteles aristotle aristote","cicero ciceron","lucretius lucrecio lucrece","agustin augustine augustin augustinus","akhenaton akhenaten akenaton ajenaton","tutankamon tutankhamun tutankhamon","constantino constantine constantin","novela novel roman","musica music musique","pelicula film movie cinema","pintura painting peinture","escultura sculpture","astronomia astronomy astronomie","matematica mathematics mathematiques","medicina medicine","biologia biology biologie","ingenieria engineering ingenierie"
,"ordinatio ordenacion ordering ordonnancement","dispositio disposicion arrangement disposition","capitulum capitel capital chapiteau","atrium atrio","basilica basilique","porticus portico portique","murus muro wall mur","fenestra ventana window fenetre","tectum tejado roof toiture","forum foro","machina maquina machine","hydraulica hidraulica hydraulics hydraulique","aqua agua water eau","geometria geometry geometrie","arithmetica aritmetica arithmetic arithmetique","mechanica mecanica mechanics mecanique","ethica etica ethics ethique","rhetorica retorica rhetoric rhetorique","dialectica dialectica dialectic dialectique","atomismus atomismo atomism atomisme","anima alma soul ame ψυχη","nous νους intellectus intelecto","aletheia αληθεια veritas verdad truth verite","physis φυσις natura naturaleza nature","cosmos kosmos κοσμος mundus mundo","paideia παιδεια educacion education","polis πολις","stoicismo stoicism stoicisme","epicureismo epicureanism epicurisme","gnosis γνωσις","epigrafia epigraphy epigraphie","papiro papyrus","numismatica numismatics numismatique","arqueologia archaeology archeologie","paleografia paleography paleographie","historiografia historiography historiographie","cartografia cartography cartographie","urbanismo urbanism urbanisme","escenografia scenography scenographie","fotografia photography photographie","cinematografia cinematography cinematographie","disco album","sinfonia symphony symphonie","concierto concerto concert","partitura score partition","poesia poetry poesie","biografia biography biographie","bibliografia bibliography bibliographie","traduccion translation traduction","astronautica astronautics astronautique","ecologia ecology ecologie","geologia geology geologie","quimica chemistry chimie","fisica physics physique","botanica botany botanique","zoologia zoology zoologie","economia economics economie","sociologia sociology sociologie"].map(x=>[...new Set(toks(x))]).filter(g=>g.length>1);
groups.push(["julio cesar","julius caesar","jules cesar"],["marco aurelio","marcus aurelius","marc aurele"],["tomas de aquino","thomas aquinas","thomas d aquin"],["de architectura","on architecture","los diez libros de arquitectura"],["de rerum natura","on the nature of things","de la naturaleza de las cosas"],["divina comedia","divine comedy","divine comedie"],["viejo testamento","old testament","ancien testament"],["nuevo testamento","new testament","nouveau testament"]);
const has=(s,t)=>(" "+s+" ").includes(" "+t+" ");
const coverage=(q,field)=>q.length?q.filter(t=>has(field,t)).length/q.length:0;
function prepare(query){const raw=norm(query),q=toks(query),concepts=groups.filter(g=>g.some(t=>has(raw,t)));return{raw,q,concepts,reading:/\b(lee|leer|lectura|read|reading|lire|lecture|texto completo|full text|texte integral)\b/.test(raw)}}
function readable(row){return !!(row.localReader?.verified||row.localViewer||row.readable||row.links?.some(x=>/^(?:corpus|documents)\//.test(x.url||""))||/^(?:lector-bilingue|classics-text-reader)\.html(?:\?|$)/.test(row.link||""))}
function score(p,row){
 if(!p.q.length||!row?.title)return 0;
 const title=norm(row.title),author=norm(row.author),all=norm([row.title,row.author,row.entityCanonical,row.excerpt,row.latin,row.translation,...(row.aliases||[])].join(" ").slice(0,12000));
 const semantic=p.concepts.length?p.concepts.filter(g=>[...g].some(t=>has(all,t))).length/p.concepts.length:0;
 const authorSemantic=p.concepts.length?p.concepts.filter(g=>[...g].some(t=>has(author,t))).length/p.concepts.length:0;
 const rd=Number(readable(row)),ri=Number(p.reading);
 const f=[Number(title===p.raw),coverage(p.q,title),Math.max(coverage(p.q,author),authorSemantic),semantic,coverage(p.q,all),Number(has(all,p.q.join(" "))),rd,Number(!!(row.wikidataId&&(row.preferredWiki||row.preferredAuthority))),ri,rd*ri,Number(/\b(restaurant|restaurante|pizzeria|hotel)\b/.test(title)&&!(/\b(restaurant|restaurante|pizzeria|hotel)\b/.test(p.raw)))];
 const z=f.reduce((s,v,i)=>s+W[i]*v,B);
 const hidden=M.w1.map((w,i)=>Math.tanh(w.reduce((v,k,j)=>v+k*f[j],M.b1[i])));
 const neural=hidden.reduce((v,k,i)=>v+k*M.w2[i],M.b2);
 const sigmoid=x=>1/(1+Math.exp(-x));
 return .8*sigmoid(z)+.2*sigmoid(neural);
}
function boost(p,row){if(!p.q.length||!row?.title)return 0;return Math.round((score(p,row)-.5)*360)}
const safeGroups=["symmetria simetria symmetry symetrie συμμετρια","decor decoro propriety convenance","eurythmia euritmia eurythmy eurythmie","proportio proporcion proportion","firmitas solidez durability solidite","utilitas utilidad utility utilite","venustas belleza beauty beaute","domus casa house maison","templum templo temple","columna columnae columna column colonne","aquaeductus aquaeductus acueducto aqueduct aqueduc","theatrum teatro theater theatre","murus muro wall mur","fenestra ventana window fenetre","logos λογος","geometria geometry geometrie","papiro papyrus","arqueologia archaeology archeologie","paleografia paleography paleographie","astronomia astronomy astronomie","biologia biology biologie","quimica chemistry chimie","fisica physics physique"].map(x=>x.split(" "));
function variants(query){const q=norm(query);if(!q||q.includes(" "))return[];return [...new Set(safeGroups.filter(g=>g.includes(q)).flat().filter(t=>t!==q))].slice(0,4)}
window.VitruviaTorchRank={prepare,score,boost,readable,variants,version:"torch-mlp-hybrid-v2",parameters:105};
const host=document.getElementById("vr-direct-classics-links");if(!host)return;
let current="",lastRows=[],lastSignature="";
const labels={en:["Read the work","Read De architectura · Latin and translation","Read original text","Browse work in Bibliotheca"],es:["Leer la obra","Leer De architectura · latín y traducción","Leer texto original","Consultar obra en Bibliotheca"],fr:["Lire l’œuvre","Lire De architectura · latin et traduction","Lire le texte original","Consulter l’œuvre dans Bibliotheca"]};
function renderLinks(){
 const lang=document.documentElement.lang||"en",L=labels[lang]||labels.en;
 const subject=norm(window.VitruviaEntityResolver?.subject(current)||current).replace(/^(?:quiero leer|leer|read|lire|je veux lire|i want to read) /,"");
 const out=[],seen=new Set();
 const add=(title,href)=>{if(!href||seen.has(href)||!/^(?:lector-bilingue\.html|classics-text-reader\.html|bibliotheca-graeca-latina\.html|corpus\/|documents\/)[^\s]*$/i.test(href))return;seen.add(href);out.push({title,href})};
 if(/^(?:vitruvio|vitruvius|vitruve|marco vitruvio polion|marcus vitruvius pollio|de architectura|los diez libros de arquitectura|the ten books on architecture)$/.test(subject)){
  add(L[1],"lector-bilingue.html?edition="+({es:"recensio-es",en:"theory-en",fr:"recensio-fr"}[lang]||"theory-en"));
 }
 for(const row of lastRows){
  if(row.type!=="book"||!row.workId||!row.curatedAcademic&&row.source!=="Bibliotheca Graeca et Latina")continue;
  const names=[row.title,row.author,...(row.aliases||[])].map(norm);
  if(!names.some(n=>n===subject||n.startsWith(subject+" ")&&subject.length>=5))continue;
  for(const reading of row.originalReadings||[])add(L[2]+" · "+row.title,reading.url);
  for(const v of row.links||[])if(/^(?:corpus\/|lector-bilingue\.html|classics-text-reader\.html)/.test(v.url||""))add(v.label||L[2],v.url);
 }
 const items=out.slice(0,6),sig=JSON.stringify([lang,items]);if(sig===lastSignature)return;lastSignature=sig;host.replaceChildren();host.hidden=!items.length;
 if(!items.length)return;const h=document.createElement("strong");h.textContent=L[0];host.append(h);
 for(const item of items){const a=document.createElement("a");a.href=item.href;a.textContent=item.title;host.append(a)}
}
window.addEventListener("vitruvia:search",e=>{current=e.detail?.query||"";lastRows=[];renderLinks()});
window.addEventListener("vitruvia:results",e=>{if(e.detail?.query!==current)return;lastRows=e.detail?.rows||[];renderLinks()});
window.addEventListener("vitruvia:clear",()=>{current="";lastRows=[];renderLinks()});
new MutationObserver(renderLinks).observe(document.documentElement,{attributes:true,attributeFilter:["lang"]});

})();
