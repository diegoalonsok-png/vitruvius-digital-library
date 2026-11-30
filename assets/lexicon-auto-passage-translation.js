/* Lexicon only: automatic reading translation, never an editorial witness. */
(()=>{
"use strict";
const names={en:"English",es:"Castellano",fr:"Français"};
const pending=[];let active=0;
const MAX_ACTIVE=2;
function priority(job){
 if(!job.host?.isConnected)return -Infinity;
 const r=job.host.getBoundingClientRect();
 const distance=Math.max(0,r.top-window.innerHeight,-r.bottom);
 return (job.manual?1000000:0)-distance;
}
function pump(){
 while(active<MAX_ACTIVE&&pending.length){
  pending.sort((a,b)=>priority(b)-priority(a));
  const job=pending.shift();
  if(!job.host?.isConnected){job.reject(Error("Passage removed"));continue}
  active++;
  Promise.resolve().then(job.run).then(job.resolve,job.reject).finally(()=>{active--;pump()});
 }
}
function schedule(run,host,manual){return new Promise((resolve,reject)=>{pending.push({run,host,manual,resolve,reject});pump()})}
// One provider-sized excerpt, centered on the attested match, not the entire locus.
function compact(value,hitStart=0,hitEnd=hitStart){
 const raw=String(value||"");const bytes=s=>new TextEncoder().encode(s).length;
 const startHit=Math.max(0,Math.min(raw.length,hitStart||0));
 const endHit=Math.max(startHit,Math.min(raw.length,hitEnd||startHit));
 let start=Math.max(0,startHit-85),end=Math.min(raw.length,Math.max(endHit+100,startHit+100));
 if(start>0){const m=raw.slice(start,startHit).match(/\s+/u);start=m?start+m.index+m[0].length:startHit}
 if(end<raw.length){const tail=raw.slice(endHit,end);const matches=[...tail.matchAll(/\s+/gu)];end=matches.length?endHit+matches.at(-1).index:endHit}
 while((bytes(raw.slice(start,end))>400||end-start>240)&& (start<startHit||end>endHit)){
  if(end-endHit>startHit-start){const m=[...raw.slice(endHit,end).matchAll(/\s+/gu)].at(-1);end=m?endHit+m.index:endHit}
  else{const m=raw.slice(start,startHit).match(/\s+/u);start=m?start+m.index+m[0].length:startHit}
 }
 return {text:raw.slice(start,end).trim(),start,end,before:start>0,after:end<raw.length};
}

const cache=new Map();
const storageKey="vdl-lexicon-preview-cache-v2",TTL=30*24*60*60*1000,MAX_STORED=180;
let stored;
function localCache(){
 if(!stored){try{const rows=JSON.parse(localStorage.getItem(storageKey)||"[]");stored=new Map(Array.isArray(rows)?rows.filter(x=>Array.isArray(x)&&x.length===2&&typeof x[0]==="string"&&Date.now()-x[1]?.at<TTL&&typeof x[1]?.value?.text==="string"&&x[1].value.text.length<=2500&&!x[1].value.partial):[])}catch{stored=new Map()}}
 return stored;
}
function rememberTranslation(key,value){
 if(value.partial||!value.text||value.text.length>2500)return;
 const rows=localCache();rows.delete(key);rows.set(key,{at:Date.now(),value:{text:value.text,provider:String(value.provider||"Automatic translation"),partial:false}});
 while(rows.size>MAX_STORED)rows.delete(rows.keys().next().value);
 try{localStorage.setItem(storageKey,JSON.stringify([...rows]))}catch{}
}
function translate(text,source,target,host,manual){
 const key=JSON.stringify([source,target,text]);
 const saved=localCache().get(key);
 if(saved&&Date.now()-saved.at<TTL)return Promise.resolve({...saved.value,cached:true});
 if(cache.has(key))return cache.get(key);
 const task=schedule(()=>{
  const api=window.VitruviaInlineTranslation;
  if(!api?.translatePreview)throw Error("Fast translation service unavailable");
  // Selected loci can exceed the short preview provider limit.
  // Use the existing bounded full-passage engine instead of rejecting them.
  const long=new TextEncoder().encode(text).length>400;
  if(long&&api.translate)return api.translate(text,source,target);
  return api.translatePreview(text,source,target).catch(error=>{
   if(!api.translate)throw error;
   return api.translate(text,source,target);
  });
 },host,manual);
 cache.set(key,task);
 task.then(value=>rememberTranslation(key,value),()=>cache.delete(key));
 if(cache.size>250)cache.delete(cache.keys().next().value);
 return task;
}
// Candidate equivalents from the local Conceptus lexicon (not verified word alignment).
const concepts=[{"la":["architectura"],"grc":["ἀρχιτεκτονική","ἀρχιτεκτονία"],"modern":{"en":["architecture","architectural design"],"es":["arquitectura","arte de construir"],"fr":["architecture"]}},{"la":["regula","norma"],"grc":["κανών"],"modern":{"en":["rule","ruler","measuring rule"],"es":["regla","regla de medir","norma"],"fr":["règle","règle à mesurer"]}},{"la":["domus","aedes"],"grc":["οἶκος","δόμος"],"modern":{"en":["house","home","dwelling"],"es":["casa","hogar","vivienda","morada"],"fr":["maison","demeure","foyer"]}},{"la":["templum","aedes","fanum"],"grc":["ναός","ἱερόν"],"modern":{"en":["temple","sanctuary"],"es":["templo","santuario"],"fr":["temple","sanctuaire"]}},{"la":["urbs","civitas","oppidum"],"grc":["πόλις","ἄστυ"],"modern":{"en":["city","town"],"es":["ciudad","urbe"],"fr":["ville","cité"]}},{"la":["murus","moenia","paries"],"grc":["τεῖχος"],"modern":{"en":["wall"],"es":["muro","muralla","pared"],"fr":["mur","muraille"]}},{"la":["porta","ianua","foris"],"grc":["πύλη","θύρα"],"modern":{"en":["door","gate"],"es":["puerta","portal"],"fr":["porte"]}},{"la":["columna"],"grc":["κίων","στῦλος"],"modern":{"en":["column","pillar"],"es":["columna","pilar"],"fr":["colonne","pilier"]}},{"la":["fundamentum"],"grc":["θεμέλιος"],"modern":{"en":["foundation"],"es":["cimiento","fundamento","base"],"fr":["fondation"]}},{"la":["lex"],"grc":["νόμος"],"modern":{"en":["law"],"es":["ley","norma"],"fr":["loi"]}},{"la":["ius","iustitia"],"grc":["δίκη","δικαιοσύνη"],"modern":{"en":["justice","right","law"],"es":["justicia","derecho","justo"],"fr":["justice","droit"]}},{"la":["veritas"],"grc":["ἀλήθεια"],"modern":{"en":["truth"],"es":["verdad"],"fr":["vérité"]}},{"la":["verbum","sermo"],"grc":["λόγος","ῥῆμα"],"modern":{"en":["word","speech"],"es":["palabra","verbo","discurso"],"fr":["mot","parole","verbe"]}},{"la":["sapientia"],"grc":["σοφία"],"modern":{"en":["wisdom","wise"],"es":["sabiduría","sabio","saber"],"fr":["sagesse","sage"]}},{"la":["deus","numen"],"grc":["θεός"],"modern":{"en":["god","deity"],"es":["dios","divinidad","deidad"],"fr":["dieu","divinité"]}},{"la":["rex","regnum"],"grc":["βασιλεύς"],"modern":{"en":["king","kingdom"],"es":["rey","monarca","reino"],"fr":["roi","royaume"]}},{"la":["homo","vir"],"grc":["ἄνθρωπος","ἀνήρ"],"modern":{"en":["man","human","person"],"es":["hombre","ser humano","persona","humano"],"fr":["homme","humain"]}},{"la":["anima","animus"],"grc":["ψυχή"],"modern":{"en":["soul"],"es":["alma","ánima","vida interior"],"fr":["âme"]}},{"la":["spiritus","anima","ventus"],"grc":["πνεῦμα","ἄνεμος"],"modern":{"en":["spirit","wind","breath"],"es":["espíritu","viento","soplo","aliento"],"fr":["esprit","vent","souffle"]}},{"la":["cor","mens","animus"],"grc":["καρδία","νοῦς"],"modern":{"en":["heart","mind"],"es":["corazón","mente","pensamiento"],"fr":["cœur","esprit","pensée"]}},{"la":["nomen"],"grc":["ὄνομα"],"modern":{"en":["name"],"es":["nombre"],"fr":["nom"]}},{"la":["vita"],"grc":["ζωή","βίος"],"modern":{"en":["life","live"],"es":["vida","vivir"],"fr":["vie","vivre"]}},{"la":["mors"],"grc":["θάνατος"],"modern":{"en":["death","die"],"es":["muerte","morir"],"fr":["mort","mourir"]}},{"la":["lux","lumen"],"grc":["φῶς"],"modern":{"en":["light"],"es":["luz","claridad"],"fr":["lumière"]}},{"la":["sol"],"grc":["ἥλιος"],"modern":{"en":["sun"],"es":["sol"],"fr":["soleil"]}},{"la":["luna"],"grc":["σελήνη"],"modern":{"en":["moon"],"es":["luna"],"fr":["lune"]}},{"la":["caelum"],"grc":["οὐρανός"],"modern":{"en":["sky","heaven"],"es":["cielo","firmamento"],"fr":["ciel"]}},{"la":["terra","humus"],"grc":["γῆ","χθών"],"modern":{"en":["earth","land","ground"],"es":["tierra","suelo","país"],"fr":["terre","sol"]}},{"la":["aqua"],"grc":["ὕδωρ"],"modern":{"en":["water"],"es":["agua"],"fr":["eau"]}},{"la":["ignis"],"grc":["πῦρ"],"modern":{"en":["fire"],"es":["fuego"],"fr":["feu"]}},{"la":["tempus","aetas"],"grc":["χρόνος","καιρός"],"modern":{"en":["time","moment","season"],"es":["tiempo","momento","época"],"fr":["temps","moment"]}},{"la":["mensura","modulus","proportio","symmetria"],"grc":["μέτρον","συμμετρία","ἀναλογία"],"modern":{"en":["measure","proportion"],"es":["medida","medir","proporción"],"fr":["mesure","proportion"]}},{"la":["numerus"],"grc":["ἀριθμός"],"modern":{"en":["number","count"],"es":["número","contar"],"fr":["nombre","compter"]}},{"la":["liber","volumen"],"grc":["βίβλος","βιβλίον"],"modern":{"en":["book","scroll"],"es":["libro","escrito","rollo"],"fr":["livre","rouleau"]}},{"la":["littera"],"grc":["γράμμα"],"modern":{"en":["writing","letter","script"],"es":["escritura","letra","escribir"],"fr":["écriture","lettre"]}},{"la":["ars"],"grc":["τέχνη"],"modern":{"en":["art","craft","skill","technique"],"es":["arte","técnica","oficio","artesano"],"fr":["art","technique","métier"]}},{"la":["architectus"],"grc":["ἀρχιτέκτων","τέκτων"],"modern":{"en":["architect","builder"],"es":["arquitecto","constructor"],"fr":["architecte","bâtisseur"]}},{"la":["ordo","ordinatio"],"grc":["τάξις","κόσμος"],"modern":{"en":["order","arrangement"],"es":["orden","disposición"],"fr":["ordre","disposition"]}},{"la":["mundus"],"grc":["κόσμος"],"modern":{"en":["world","universe","cosmos"],"es":["mundo","universo","cosmos"],"fr":["monde","univers"]}},{"la":["venustas","pulchritudo"],"grc":["κάλλος","χάρις"],"modern":{"en":["beauty","grace"],"es":["belleza","hermosura","gracia"],"fr":["beauté","grâce"]}},{"la":["fides"],"grc":["πίστις"],"modern":{"en":["faith","trust"],"es":["fe","confianza","fidelidad"],"fr":["foi","confiance"]}},{"la":["pax"],"grc":["εἰρήνη"],"modern":{"en":["peace"],"es":["paz"],"fr":["paix"]}},{"la":["bellum"],"grc":["πόλεμος"],"modern":{"en":["war","battle"],"es":["guerra","batalla"],"fr":["guerre","bataille"]}},{"la":["pater"],"grc":["πατήρ"],"modern":{"en":["father"],"es":["padre"],"fr":["père"]}},{"la":["mater"],"grc":["μήτηρ"],"modern":{"en":["mother"],"es":["madre"],"fr":["mère"]}},{"la":["lapis","saxum"],"grc":["λίθος"],"modern":{"en":["stone","rock"],"es":["piedra","roca"],"fr":["pierre","roche"]}},{"la":["lignum","materia","arbor"],"grc":["ξύλον","ὕλη"],"modern":{"en":["wood","tree","timber"],"es":["madera","árbol","leño"],"fr":["bois","arbre"]}},{"la":["pes"],"grc":["πούς"],"modern":{"en":["foot"],"es":["pie"],"fr":["pied"]}},{"la":["cubitum","ulna"],"grc":["πῆχυς"],"modern":{"en":["cubit","elbow"],"es":["codo","antebrazo"],"fr":["coudée","coude"]}},{"la":["aquaeductus","canalis","fistula"],"grc":["ὀχετός"],"modern":{"en":["aqueduct","channel","pipe"],"es":["acueducto","canal","tubería"],"fr":["aqueduc","canal"]}},{"la":["faber","structor","caementarius","lapicida","aedificator"],"grc":["τέκτων","οἰκοδόμος","λιθοξόος","λατόμος"],"modern":{"en":["mason","bricklayer","builder","stonemason","masonry"],"es":["albañil","constructor","obrero de la construcción","cantero","mampostero"],"fr":["maçon","bâtisseur","tailleur de pierre"]}},{"la":["aedifico","struo","exstruo","construo","condo"],"grc":["οἰκοδομέω","κτίζω","δέμω"],"modern":{"en":["build","construct","erect"],"es":["construir","edificar","levantar"],"fr":["construire","bâtir","édifier"]}},{"la":["later","tegula"],"grc":["πλίνθος","κέραμος"],"modern":{"en":["brick","mudbrick"],"es":["ladrillo","adobe"],"fr":["brique"]}},{"la":["calx","materia","harena","pulvis puteolanus","opus caementicium"],"grc":["τίτανος","κονία","ἄσβεστος"],"modern":{"en":["lime","mortar","concrete"],"es":["cal","mortero","argamasa","hormigón"],"fr":["chaux","mortier","béton"]}},{"la":["arcus","fornix","camara","testudo","tholus"],"grc":["ἁψίς","θόλος","καμάρα"],"modern":{"en":["arch","vault","dome"],"es":["arco","bóveda","cúpula"],"fr":["arc","voûte","coupole"]}},{"la":["aquaeductus","ductus","fistula","specus","rivus","castellum"],"grc":["ὀχετός","ὑδραγωγός","σωλήν"],"modern":{"en":["aqueduct","water conduit","pipe","channel"],"es":["acueducto","canal","conducción de agua","tubería"],"fr":["aqueduc","conduite","canal"]}},{"la":["theatrum","scaena","orchestra","cavea","pulpitum"],"grc":["θέατρον","σκηνή","ὀρχήστρα","κοῖλον"],"modern":{"en":["theatre","theater","stage"],"es":["teatro","escena","orquesta"],"fr":["théâtre","scène"]}},{"la":["proportio","symmetria","commodulatio","modulus","ratio"],"grc":["ἀναλογία","συμμετρία","ἁρμονία","ἐμβάτης"],"modern":{"en":["proportion","symmetry","harmony","module"],"es":["proporción","simetría","armonía","módulo"],"fr":["proportion","symétrie","harmonie","module"]}},{"la":["capitulum","spira","scapus","epistylium","zophorus","corona","trabs"],"grc":["κιονόκρανον","σπεῖρα","ἐπιστύλιον","ζωφόρος","γεῖσον"],"modern":{"en":["capital","base","shaft","entablature","architrave","frieze","cornice"],"es":["capitel","basa","fuste","entablamento","arquitrabe","friso","cornisa"],"fr":["chapiteau","base","fût","entablement","architrave","frise","corniche"]}},{"la":["geometria","linea","angulus","circinus","circulus","triangulum","quadratum","norma"],"grc":["γεωμετρία","γραμμή","γωνία","κύκλος","τρίγωνον","τετράγωνον"],"modern":{"en":["geometry","line","angle","circle","triangle","square"],"es":["geometría","línea","ángulo","círculo","triángulo","cuadrado"],"fr":["géométrie","ligne","angle","cercle","triangle","carré"]}},{"la":["machina","machinatio","organum","vectis","trochlea","ergata"],"grc":["μηχανή","ὄργανον","μοχλός","τροχιλία"],"modern":{"en":["machine","crane","mechanism","lever","pulley"],"es":["máquina","grúa","mecanismo","palanca","polea"],"fr":["machine","grue","mécanisme","levier","poulie"]}},{"la":["marmor","saxum","lapis","lapicidina","silex","tofus"],"grc":["μάρμαρος","λίθος","λατομία","πέτρα"],"modern":{"en":["marble","ashlar","quarry","stone block"],"es":["mármol","sillar","cantera","roca"],"fr":["marbre","pierre de taille","carrière"]}},{"la":["pictura","color","pigmentum","tectorium","minium"],"grc":["γραφή","ζωγραφία","χρῶμα","φάρμακον"],"modern":{"en":["painting","colour","pigment","fresco"],"es":["pintura","color","pigmento","fresco"],"fr":["peinture","couleur","pigment","fresque"]}},{"la":["metallum","aurum","argentum","aes","ferrum","plumbum"],"grc":["μέταλλον","χρυσός","ἄργυρος","χαλκός","σίδηρος","μόλυβδος"],"modern":{"en":["metal","gold","silver","bronze","iron","lead"],"es":["metal","oro","plata","bronce","hierro","plomo"],"fr":["métal","or","argent","bronze","fer","plomb"]}},{"la":["agricultura","ager","villa","fundus","cultura","rus"],"grc":["γεωργία","ἀγρός","γῆ"],"modern":{"en":["agriculture","farm","field","farming","husbandry"],"es":["agricultura","campo","granja","cultivo","labranza"],"fr":["agriculture","ferme","champ","culture"]}},{"la":["scientia","disciplina","doctrina","ratiocinatio","fabrica"],"grc":["ἐπιστήμη","θεωρία","τέχνη","πρᾶξις"],"modern":{"en":["science","knowledge","discipline","theory","practice"],"es":["ciencia","conocimiento","disciplina","teoría","práctica"],"fr":["science","connaissance","discipline","théorie","pratique"]}},{"la":["manuscriptum","codex","liber"],"grc":["χειρόγραφον","χειρόγραφος","βιβλίον"],"modern":{"en":["manuscript","handwritten text"],"es":["manuscrito","manuscritos","texto manuscrito"],"fr":["manuscrit"]}},{"la":["codex","caudex"],"grc":["κώδιξ","βιβλίον"],"modern":{"en":["codex","manuscript book"],"es":["códice","codice","libro manuscrito"],"fr":["codex","livre manuscrit"]}},{"la":["interpretatio","vertere","transferre"],"grc":["ἑρμηνεία","μετάφρασις","μεταφράζειν"],"modern":{"en":["translation","translate","rendering"],"es":["traducción","traduccion","traducir","versión traducida"],"fr":["traduction","traduire"]}},{"la":["commentarius","commentarium","interpretatio","explanatio"],"grc":["ὑπόμνημα","ἐξήγησις","ἑρμηνεία"],"modern":{"en":["commentary","exegesis","interpretation"],"es":["comentario","comentarios","exégesis","exegesis"],"fr":["commentaire","exégèse"]}},{"la":["poema","carmen","versus","poesis"],"grc":["ποίησις","ποίημα","ἔπος","στίχος"],"modern":{"en":["poetry","poem","verse"],"es":["poesía","poesia","poema","verso"],"fr":["poésie","poème","vers"]}},{"la":["musica","cantus","melodia"],"grc":["μουσική","μέλος","ᾠδή"],"modern":{"en":["music","song","melody"],"es":["música","musica","canto","melodía"],"fr":["musique","chant","mélodie"]}},{"la":["statua","signum","sculptura"],"grc":["ἄγαλμα","ἀνδριάς","γλυπτική"],"modern":{"en":["sculpture","statue","carving"],"es":["escultura","estatua","talla"],"fr":["sculpture","statue"]}},{"la":["philosophia","philosophus","sapientia"],"grc":["φιλοσοφία","φιλόσοφος","σοφία"],"modern":{"en":["philosophy","philosopher"],"es":["filosofía","filosofia","filósofo","pensamiento filosófico"],"fr":["philosophie","philosophe"]}}];
const norm=s=>String(s||"").normalize("NFD").replace(/\p{M}/gu,"").toLowerCase().replace(/ς/g,"σ").trim();
const tokens=s=>[...String(s||"").matchAll(/[\p{L}\p{M}]+/gu)];
function candidates(term,source,target,extra=[]){
 const keys=(Array.isArray(term)?term:[term]).map(norm).filter(Boolean);if(!keys.length)return [];
 const key=keys[0];
 const matches=concepts.filter(x=>(x[source]||[]).some(v=>keys.includes(norm(v))));
 const words=[...matches.flatMap(x=>x.modern[target]||[]),...extra];
 if(source==="la"&&["domus","domum","domo","domui","domuum","domibus","domos"].includes(key))
  words.push(...({es:["casa","hogar","vivienda","morada"],en:["house","home","dwelling"],fr:["maison","demeure","foyer"]}[target]||[]));
 if(source==="grc"&&["λογος","λογον","λογου","λογω","λογοι","λογων","λογους","λογοις"].map(norm).includes(key))
  words.push(...({es:["palabra","discurso","razón","verbo","relato"],en:["word","speech","reason","account","discourse"],fr:["mot","parole","raison","discours","verbe"]}[target]||[]));
 if(source==="la"&&keys.some(k=>/^domestic(?:us|a|um|i|ae|o|am|is|os|as|orum|arum|e)$/.test(k)))
  words.push(...({en:["domestic","household","family","private"],es:["doméstico","doméstica","familiar","de la casa","del hogar"],fr:["domestique","familial","familiale","du foyer","de la maison"]}[target]||[]));
 const forms=new Set();
 for(const word of words){
  const w=norm(word);if(!w)continue;forms.add(w);
  if(!w.includes(" ")){
   if(target==="en"){forms.add(w+"s");if(/(?:s|x|ch|sh)$/.test(w))forms.add(w+"es");if(/[^aeiou]y$/.test(w))forms.add(w.slice(0,-1)+"ies")}
   if(target==="es"){forms.add(w+(/[aeiou]$/.test(w)?"s":"es"));if(w.endsWith("z"))forms.add(w.slice(0,-1)+"ces")}
   if(target==="fr"){forms.add(w+"s");if(w.endsWith("eau"))forms.add(w+"x")}
  }
 }
 return [...forms];
}
function highlight(node,value,term,source,target,extra=[]){
 const raw=String(value||"");const words=tokens(raw),terms=candidates(term,source,target,extra).map(s=>s.split(/\s+/)).sort((a,b)=>b.length-a.length);
 let cursor=0,count=0;node.replaceChildren();
 for(let i=0;i<words.length;i++){
  const found=terms.find(parts=>parts.every((p,j)=>words[i+j]&&norm(words[i+j][0])===p&&(j===0||/^\s+$/u.test(raw.slice(words[i+j-1].index+words[i+j-1][0].length,words[i+j].index)))));
  if(!found)continue;
  const start=words[i].index,last=words[i+found.length-1],end=last.index+last[0].length;
  node.append(document.createTextNode(raw.slice(cursor,start)));
  const mark=document.createElement("mark");mark.className="lx-translation-highlight";mark.textContent=raw.slice(start,end);
  mark.style.cssText="background:#f4d66b!important;color:#191919!important;padding:0 .12em;border-radius:2px;font:inherit;text-decoration:none";
  mark.title="Possible lexical equivalent; not verified word alignment";node.append(mark);
  cursor=end;count++;i+=found.length-1;
 }
 node.append(document.createTextNode(raw.slice(cursor)));return count;
}
// Resolve the actually marked form through the local dictionary. Root guesses are not alignment.
async function dictionaryCandidates(term,source,target,work){
 const api=window.ClassicalLexicon;if(!api?.lookup)return {lemmas:[],glosses:[]};
 const forms=(Array.isArray(term)?term:[term]).filter(x=>typeof x==="string"&&x.trim()).slice(0,4);
 const results=await Promise.allSettled(forms.map(word=>api.lookup(word,{lang:source,work,online:false})));
 const lemmas=[],glosses=[];
 for(const result of results){
  if(result.status!=="fulfilled")continue;
  const data=result.value;if(!data||!["form","resident-corpus","curated-local","editorial","lemma"].includes(data.via))continue;
  for(const entry of (data.entries||[]).slice(0,6)){
   const lemma=String(entry.lemma||"").split(/[,\s]+/)[0];if(lemma)lemmas.push(lemma);
   if(target==="fr")continue;
   const gloss=String(target==="es"?entry.es||"":entry.gloss||"");
   for(const part of gloss.split(/[;,/]/u)){
    const phrase=part.trim().replace(/^(?:to |a |an |the |un |una |el |la )/i,"");
    if(/^[\p{L}\p{M}]+(?: [\p{L}\p{M}]+){0,3}$/u.test(phrase)&&phrase.length>2)glosses.push(phrase);
   }
  }
 }
 return {lemmas,glosses};
}
async function improveHighlight(node,value,term,source,target,work,isCurrent=()=>true){
 if(!isCurrent())return 0;
 const initial=highlight(node,value,term,source,target);if(initial)return initial;
 const found=await dictionaryCandidates(term,source,target,work);
 if(!isCurrent())return 0;
 return highlight(node,value,[...(Array.isArray(term)?term:[term]),...found.lemmas],source,target,found.glosses);
}
function mount(host,{text,source,term,work,immediate=false,targetLanguage="en"}){
 if(!host||!["la","grc"].includes(source)||!String(text||"").trim())return;
 const original=String(text).trim();
 const el=(tag,content)=>{const node=document.createElement(tag);if(content)node.textContent=content;return node};
 const block=el("section");block.className="lx-auto-passage";
 block.style.cssText="margin:8px 0;padding:6px 0;border-top:1px solid #7775;font:16px/1.5 system-ui,sans-serif";
 const label=el("label","Automatic translation · ");
 const select=el("select");
 select.setAttribute("aria-label","Automatic translation language");
 for(const [value,name] of Object.entries(names)){const option=el("option",name);option.value=value;select.append(option)}
 select.value=Object.hasOwn(names,targetLanguage)?targetLanguage:"en";label.append(select);
 const output=el("p","Translation loading…");output.setAttribute("role","status");output.style.whiteSpace="pre-wrap";
 const note=el("small","Machine translation, not a critical edition. Public source text may be sent to external translation services. Ancient Greek accuracy is limited.");
 note.style.cssText="display:block;opacity:.8;font-size:12px";
 const retry=el("button","Retry");retry.type="button";retry.hidden=true;retry.className="lx-library-button";
 block.append(label,output,note,retry);host.append(block);
 let version=0,started=false;
 async function run(manual=false){
  started=true;const token=++version,target=select.value;
  output.lang=target;output.textContent={en:"Translating…",es:"Traduciendo…",fr:"Traduction…"}[target];retry.hidden=true;
  try{
   const result=await translate(original,source,target,block,manual);
   if(token!==version||!block.isConnected)return;
   const marked=highlight(output,result.text,term,source,target);
   const ui=document.getElementById("lx-ui")?.value||document.documentElement.lang||"en";
   const msg=(en,es,fr)=>ui==="es"?es:ui==="fr"?fr:en;
   const provider=String(result.provider||"");
   const localizedProvider=provider==="Traducción automática externa alternativa"?msg("Alternative external machine translation","Traducción automática externa alternativa","Traduction automatique externe alternative"):provider;
   note.textContent=[localizedProvider,result.cached?msg("Saved translation · local cache","Traducción guardada · caché local","Traduction enregistrée · cache local"):"",msg("Machine translation; not a critical edition.","Traducción automática; no es una edición crítica.","Traduction automatique ; pas une édition critique."),result.partial?msg("Partial translation.","Traducción parcial.","Traduction partielle."):"",source==="grc"?msg("Ancient Greek may be treated as modern Greek by the provider.","El proveedor puede tratar el griego antiguo como griego moderno.","Le fournisseur peut traiter le grec ancien comme du grec moderne."):""].filter(Boolean).join(" · ");
   if(!marked)void improveHighlight(output,result.text,term,source,target,work,()=>token===version&&block.isConnected).then(count=>{
    if(!count&&token===version&&block.isConnected)note.textContent+=" · "+({en:"No reliable translated equivalent identified.",es:"No se identificó un equivalente traducido fiable.",fr:"Aucun équivalent traduit fiable identifié."}[target]);
   }).catch(()=>{});
  }catch(error){
   if(token!==version||!block.isConnected)return;
   output.textContent={en:"Automatic translation unavailable.",es:"Traducción automática no disponible.",fr:"Traduction automatique indisponible."}[target];retry.hidden=false;
  }
 }
 retry.onclick=()=>void run(true);
 select.onchange=()=>void run(true);
 if(immediate){queueMicrotask(()=>{if(block.isConnected&&!started)void run()});}
 else if("IntersectionObserver" in window){
  const observer=new IntersectionObserver(entries=>{
   if(entries.some(e=>e.isIntersecting)){observer.disconnect();if(!started)void run()}
  },{rootMargin:"32px"});
  observer.observe(host);
 }else{queueMicrotask(()=>{if(block.isConnected&&!started)void run()});}
}
window.LexiconAutoPassageTranslation=Object.freeze({mount,compact,highlight,candidates,improveHighlight});
})();