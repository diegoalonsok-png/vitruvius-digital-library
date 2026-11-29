/* Local classical research: separate tasks, cite evidence, never infer doctrine from mere occurrences. */
(function(root){"use strict";
const fold=s=>String(s||"").normalize("NFD").replace(/\p{M}/gu,"").toLowerCase().replace(/ς/g,"σ").trim();
const clean=s=>String(s||"").replace(/^[¿¡\s]+|[?!.\s]+$/g,"").trim();
const relation=/^(?:(?:como|cómo)\s+)?(?:relacionar|relaciona|relacioname|compara|comparar|comparaci[oó]n|(?:qu[eé]|cu[aá]l es la) relaci[oó]n|(?:qu[eé]|cu[aá]l es la) diferencia|diferencias?|compare|relationship)\b/i;
const list=/^(?:lista(?:r|me)?|enumera(?:r|me)?|muestra(?:me)?|qu[eé]|cu[aá]les|qui[eé]nes|list|which)\s+(?:(?:los|las)\s+)?(?:pensadores|fil[oó]sofos|autores|escritores|poetas|thinkers|philosophers|authors)\s+(?:(?:cl[aá]sicos|antiguos|griegos|latinos|romanos|classical|ancient)\s+)?(?:que\s+)?(?:escribieron|hablaron|trataron|reflexionaron|escriben|mencionan|wrote|discussed)\s+(?:sobre|acerca de|de|about|on)\s+/i;
function term(raw){
 let s=clean(raw).replace(/^(?:entre|between|de|del)\s+/i,"").replace(/^(?:la|el|las|los|the)\s+/i,"").replace(/^(?:palabra|t[eé]rmino|concepto|word|term)\s+/i,"").trim();
 const language=/\b(?:grieg[oa]|greek)\b/i.test(s)?"grc":/\b(?:latin[oa]?|lat[ií]n)\b/i.test(s)?"la":/[\u0370-\u03ff\u1f00-\u1fff]/u.test(s)?"grc":null;
 s=s.replace(/^(?:grieg[oa]|latin[oa]?|lat[ií]n|greek)\s+/i,"").replace(/\s+(?:(?:en|in)\s+)?(?:grieg[oa]|latin[oa]?|lat[ií]n|greek)$/i,"").replace(/["“”«»']/g,"").trim();
 return /^[\p{L}\p{M}]+$/u.test(s)?{word:s,language}:null;
}
function plan(raw){
 const q=clean(raw);if(!q||q.length>180)return null;
 const parts=q.split(/\s+(?:y|adem[aá]s|and)\s+(?=(?:lista(?:r|me)?|enumera(?:r|me)?|muestra(?:me)?|qu[eé]|cu[aá]les|qui[eé]nes|list|which)\s+(?:(?:los|las)\s+)?(?:pensadores|fil[oó]sofos|autores|escritores|poetas|thinkers|philosophers|authors)\b)/i);
 const actions=[];
 for(const part of parts){
  if(list.test(part)){const t=term(part.replace(list,""));if(!t)return null;actions.push({kind:"authors",terms:[t]});continue}
  if(!relation.test(part))return null;
  const rest=part.replace(relation,"").replace(/^\s*(?:(?:existe|hay|es|entre|between|de|del|las palabras)\s+)*/i,"").trim();
  const pair=rest.split(/\s+(?:con|y|and|with|versus|vs\.?)\s+/i);if(pair.length!==2)return null;
  const ts=pair.map(term);if(ts.some(t=>!t)||!ts.some(t=>t.language))return null;
  actions.push({kind:"relation",terms:ts.map(t=>({...t,language:t.language||ts.find(x=>x.language).language}))});
 }
 return actions.length?{kind:"classical-research",subject:q,question:q,actions}:null;
}
const local=locus=>"lector-bilingue.html?edition=recensio-es&locus="+locus;
const row=(title,excerpt,link,source,extra={})=>({type:"topic",title,excerpt,link,source,lexicalEvidence:true,...extra});
const logos=["logos","λογοσ"],greekForms=["λόγος","λόγου","λόγον","λόγῳ","λόγοι","λόγων","λόγους"];
function reviewed(a){
 if(a.kind==="relation"){
 const keys=a.terms.map(t=>t.language+":"+(t.language==="grc"&&logos.includes(fold(t.word))?"logos":fold(t.word))).sort().join("|");
 if(keys==="la:decor|la:symmetria")return [
 row("Decor y symmetria","Vitruvio los distingue como principios complementarios: symmetria regula la correspondencia proporcional entre las partes y el conjunto; decor exige una apariencia adecuada a las convenciones y la naturaleza. Una obra puede ser proporcionada sin resultar apropiada a su contexto. Ambos figuran en De architectura I.2.1.",local("1.2.1"),"Vitruvio · I.2.1 · síntesis editorial"),
 row("Symmetria","Conmensurabilidad de las partes y la totalidad según una medida común.",local("1.2.4"),"Vitruvio · I.2.4"),
 row("Decor","Adecuación del aspecto de la obra conforme a prescripciones, costumbre o naturaleza.",local("1.2.5"),"Vitruvio · I.2.5–7")];
 if(keys==="grc:logos|la:logos")return [
 row("λόγος y sus equivalentes latinos","λόγος puede significar palabra, discurso, explicación, razón o relación. No tiene traducción latina única: ratio, oratio, sermo o verbum según el contexto. «Logos latino» puede ser una transliteración, no un equivalente universal.","https://www.unifr.ch/orthodoxia/assets/public/Lehre/FS2026%20-%20John%20Betz/Betz_zweisprachig.pdf","Estudio semántico · Universidad de Friburgo"),
 row("Verbum en Juan 1:1","La Vulgata traduce el λόγος del prólogo de Juan como Verbum.","https://www.biblegateway.com/passage/?search=John+1%3A1&version=VULGATE","Vulgata · Juan 1:1")];
 return [];
 }
 if(!logos.includes(fold(a.terms[0].word))||a.terms[0].language==="la")return [];
 return [
 row("Heráclito","Fragmentos B1, B2 y B50: el logos común y la inteligibilidad del mundo, cuya interpretación sigue siendo debatida.","https://plato.stanford.edu/entries/heraclitus/","Stanford Encyclopedia of Philosophy",{author:"Heráclito"}),
 row("Aristóteles","Política I, 1253a: el logos distingue el discurso humano capaz de expresar lo justo y lo injusto de la mera voz.","https://atlas.perseus.tufts.edu/library/passage/urn%3Acts%3AgreekLit%3Atlg0086.tlg035.perseus-eng2%3A1.1252a-1.1254a/","Perseus · Política I",{author:"Aristóteles"}),
 row("Tradición estoica","El logos se relaciona con la razón universal y el orden natural; deben distinguirse testimonios y escritos perdidos.","https://plato.stanford.edu/entries/stoicism/","Stanford Encyclopedia of Philosophy"),
 row("Filón de Alejandría","De opificio mundi: el logos está asociado al modelo inteligible de la creación.","https://plato.stanford.edu/entries/philo/","Stanford Encyclopedia of Philosophy",{author:"Filón de Alejandría"}),
 row("Evangelio según Juan","Prólogo 1:1–14: interpretación teológica del Logos; no es un tratado filosófico clásico.","https://www.biblegateway.com/passage/?search=John+1%3A1-14&version=VULGATE","Vulgata · Juan 1")];
}
function forms(t,data){
 const f=fold(t.word);if(t.language!=="la"&&logos.includes(f))return greekForms;
 const entry=(data?.entries||[]).find(e=>t.language==="grc"?e.greek&&fold(e.greek)===f:[e.lemma,...(e.forms||[])].some(w=>fold(w)===f));
 return entry?(t.language==="grc"?[entry.greek]:[entry.lemma,...(entry.forms||[])]):[t.word];
}
function groupPassages(rows,limit=8){
 const seen=new Set();return (rows||[]).filter(x=>x.author&&x.title&&x.link&&x.locus&&!x.ocr).filter(x=>{const k=fold(x.author);if(seen.has(k))return false;seen.add(k);return true}).slice(0,limit).map(x=>row(x.author+" · "+x.title+" "+x.locus,String(x.excerpt||x.originalText||"").slice(0,450),x.link,"Testimonio textual · "+(x.edition||x.source),{author:x.author,attestation:true}));
}
async function execute(p,locale,signal){
 const out=[];let data=null;
 try{data=await root.VitruviaData?.json("data/latin-lexicon.json",{signal,timeoutMs:1300})}catch{}
 for(const a of p.actions){
  if(signal?.aborted)break;
  const known=locale==="es"?reviewed(a):[];if(known.length){out.push(...known);continue}
  if(a.kind==="relation"){
   const values=await Promise.all(a.terms.map(t=>root.VitruviaSemanticAnswers.lookupLexical({subject:t.word,language:t.language},locale,signal).catch(()=>null)));
   const valid=values.filter(Boolean);
   if(valid.length)out.push(row(locale==="es"?"Comparación léxica parcial":"Partial lexical comparison",locale==="es"?"Las entradas documentan los términos por separado; no demuestran una relación histórica ni una equivalencia exacta.":"The entries document the terms separately, not a proven historical relation.",valid[0].link,valid[0].source,{partial:true}),...valid);
   else out.push(row("Lexicon",locale==="es"?"No se recuperaron ambas entradas.":"Both entries could not be retrieved.","vitruvia-lexicon.html?q="+encodeURIComponent(a.terms[0].word),"Lexicon",{partial:true}));
   continue;
  }
  const t=a.terms[0],language=t.language||(logos.includes(fold(t.word))?"grc":undefined);
  // Unspecified language searches the exact term, including translations, without guessing equivalences.
  const variants=forms({...t,language},data);let timer;
  try{
   const matches=await Promise.race([root.ClassicsCorpusSearch?.searchPassages(variants,{language:language||"",limit:80,maxPerEdition:3,previewEditions:8})||Promise.resolve([]),new Promise(resolve=>{timer=setTimeout(()=>resolve([]),3600)})]);
   if(signal?.aborted)break;
   const found=groupPassages(matches);
   if(found.length)out.push(row(locale==="es"?"Autores con testimonios localizados (muestra)":"Authors with textual attestations (sample)",locale==="es"?"Una ocurrencia no prueba que el autor desarrollara una doctrina sobre el término; requiere lectura contextual.":"Occurrences do not establish a doctrine; read the context.",found[0].link,"Bibliotheca · muestra textual",{partial:true}),...found);
   else out.push(row(locale==="es"?"Búsqueda de autores no concluyente":"Inconclusive author search",locale==="es"?"No se recuperaron testimonios en la muestra y el tiempo disponibles; no implica ausencia en el corpus.":"No attestations were retrieved in the available sample and time.","vitruvia-lexicon.html?q="+encodeURIComponent(t.word),"Lexicon",{partial:true}));
  }catch{}finally{clearTimeout(timer)}
 }
 return out;
}
root.VitruviaClassicalResearch={plan,reviewed,forms,groupPassages,execute};
})(window);