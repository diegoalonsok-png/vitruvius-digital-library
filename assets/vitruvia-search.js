/* VITRUVIA: búsqueda documental + enciclopedias públicas, sin claves privadas.
   Los resultados nunca se inventan. El modo conceptual es expansión terminológica,
   NO un modelo generativo de lenguaje. */
(()=>{"use strict";
const $=id=>document.getElementById(id);
let cataloguePromise=null;
function ensureCatalogue(){return cataloguePromise ||= load()}
const S={mode:"all",lang:"en",theme:"dark",works:[],pages:[],witnesses:[],editions:[],passages:null,passagePromise:null,searchId:0,ready:false,privateMode:false,visibleResultCount:60,people:[],historical:[],academicRecords:[],currentAuthorities:[]};
const lex={
 arquitectura:"architectura architecture arquitectura architecturae edificios aedificia edificaciones construcción building architettura",
 historia:"historia history historique histoire historien history historical roman romain antiguo ancient antigüedad antiquity",
 arte:"art arte ars artist artista painting pintura sculpture escultura scultura",
 agua:"aqua aquae aquarum agua water eau hidráulica hydraulica aqueduct acueducto fontem fuentes",
 acueducto:"aquaeductus aquaeductus aqua agua water aqueducts aqueduc acueductos conducción",
 simetria:"symmetria symetria symmetry simetría simetria proporción proportio proportion symétrie modulus συμμετρία",
 templo:"templum temple templo temples sanctuary santuario aedes sagrado",
 columna:"columna columnae columns column colonne capital capitel capiteles",
 ciudad:"urbs civitas urbanismo urban plan città ciudad city cities ville polis",
 teatro:"theatrum theatre theater teatro acoustic acustica acústica",
 maquina:"machina machinae máquina maquinas machines mechanica mecanismo",
 muro:"murus paries paredes muro wall masonry opus caementicium",
 manuscrito:"codex codices códice codice manuscript manuscrito palaeography paleografía medieval carolingio folio folios harley",
 griego:"greek griego griega greco hellenic hellenikos greek ancient",
 latin:"latin latín latine latino latina lingua linguae",
 filosofía:"philosophia philosophy filosofía philosophie epicuro stoic ética ethics",
 vitruvio:"vitruvius vitruvio vitruve de architectura libri decem firmitas utilitas venustas",
 lucrecio:"lucretius lucrecio natura rerum naturae filosofía atomismo epicuro",
 ciceron:"cicero cicerón cicéron de officiis retórica roman",
 renacimiento:"renaissance rinascimento renacimiento cesariano barbaro giocondo arquitectura arquitectura",
 roma:"rome roma rome roman romano romana romanos ancient antiquity antica"
};
const stop=new Set("de del la las los el un una unos unas que con por para como cual quién quien sobre donde es en a y o e the of or and to in le des les sur de et on du ou aus und der die das".split(" "));
const norm=s=>String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^\p{L}\p{N}.]+/gu," ").replace(/\s+/g," ").trim();
const words=s=>norm(s).split(" ").filter(x=>x.length>=3&&!stop.has(x));
const brief=(s,n=255)=>{const v=String(s||"").replace(/\s+/g," ").trim();return v.length>n?v.slice(0,n).replace(/\s+\S*$/,"")+"…":v};
const node=(tag,cls,content)=>{const x=document.createElement(tag);if(cls)x.className=cls;if(content!==undefined)x.textContent=content;return x;};
const localUrl=/^(?:[a-z0-9/_-]+\.html(?:\?[^#]*)?(?:#[a-z0-9=&_-]+)?|documents\/[a-z0-9/_-]+\.pdf(?:#page=\d+)?)$/i;
function anchor(text,url){const a=node("a",null,text);if(!url)return null;const external=/^https:\/\//i.test(url);
 if(!external&&!localUrl.test(url))return null;a.href=url;if(external){a.target="_blank";a.rel="noopener noreferrer"}return a}
const I18N={
 es:{lead:"Vitruvia es un buscador universal con orientación académica. Puedes investigar cualquier persona, obra, lugar o tema; combina enciclopedias, fuentes institucionales, bibliografía, documentos e imágenes con procedencia identificable.",placeholder:"Pregunta sobre cualquier tema, obra, autor o concepto…",submit:"Buscar",modes:["◎ Todo","Biblioteca","Catálogos","Internet y academia","⌁ Conceptos"],explain:["Busca en la biblioteca, el índice propio y fuentes académicas verificables.","Consulta libros, manuscritos, pasajes en latín y traducciones de la Biblioteca Vitruviana.","Busca en catálogos abiertos y fuentes bibliográficas independientes.","Busca en catálogos, museos, Wikidata y registros académicos. Para la web general ofrecemos enlaces de búsqueda directa.","Relacioná términos, sinónimos y lenguas en los documentos internos; no se afirma utilizar IA generativa."],heading:"Resultados documentados",idle:"Consulta la biblioteca y las enciclopedias",waiting:"Consultando fuentes verificables…",none:"No se obtuvieron resultados comprobados; puedes usar las búsquedas institucionales directas.",book:"LIBRO DEL CATÁLOGO",edition:"EDICIÓN HISTÓRICA",preface:"PREFACIO · DE ARCHITECTURA",passage:"TEXTO · LOCUS",section:"DOCUMENTO DEL SITIO",wikipedia:"ENCICLOPEDIA · WIKIPEDIA",wikidata:"DATOS · WIKIDATA",openlibrary:"CATÁLOGO · OPEN LIBRARY",museum:"ARTE · THE MET",article:"ARTÍCULO CIENTÍFICO",googlebook:"LIBRO · GOOGLE BOOKS",read:"Leer en la biblioteca",document:"Abrir documento",source:"Consultar fuente",pdf:"Leer PDF",unpublished:"Ficha en preparación · lector no disponible",synthesis:"Síntesis de resultados documentados",detail:"Selección de fragmentos recuperados; verifica las afirmaciones en cada fuente. No es una respuesta generativa de IA.",external:"Búsquedas adicionales en fuentes reconocidas",searching:"La búsqueda continúa en fuentes externas…"},
 en:{lead:"Vitruvia is a universal search tool with an academic focus. Explore people, books, places and any topic through encyclopedias, institutional sources, scholarly records, documents and source-linked images.",placeholder:"Search any topic, author, book or concept…",submit:"Search",modes:["◎ All","Library","Catalogs","Web & research","⌁ Concepts"],explain:["Search this library, the independent index and verifiable scholarly sources.","Search books, manuscripts, Latin passages and translations in this library.","Search independent open catalogs and bibliographic sources.","Explore open catalogs, museum records, Wikidata and scholarly sources; use direct links for the wider web.","Explore related terms and languages in local documents; this is not generative AI."],heading:"Documented results",idle:"Explore library and encyclopedias",waiting:"Searching verifiable sources…",none:"No confirmed results; use the direct institutional searches.",book:"CATALOG BOOK",edition:"HISTORICAL EDITION",preface:"PREFACE · DE ARCHITECTURA",passage:"TEXT · LOCUS",section:"SITE DOCUMENT",wikipedia:"ENCYCLOPEDIA · WIKIPEDIA",wikidata:"DATA · WIKIDATA",openlibrary:"CATALOG · OPEN LIBRARY",museum:"ART · THE MET",article:"RESEARCH ARTICLE",googlebook:"BOOK · GOOGLE BOOKS",read:"Read in library",document:"Open document",source:"View original",pdf:"Read PDF",unpublished:"Catalog entry pending · no reader",synthesis:"Source-based synthesis",detail:"Selected excerpts from retrieved documents; verify claims at the source. Not generative AI.",external:"Additional reputable sources",searching:"External sources are still loading…"},
 fr:{lead:"Vitruvia est un moteur de recherche universel à vocation académique. Explorez les personnes, œuvres, lieux et sujets grâce aux encyclopédies, institutions, références scientifiques, documents et images sourcées.",placeholder:"Chercher n’importe quel sujet, auteur ou ouvrage…",submit:"Rechercher",modes:["◎ Tout","Bibliothèque","Catalogues","Web et recherche","⌁ Concepts"],explain:["Rechercher dans cette bibliothèque, l’index indépendant et les sources académiques vérifiables.","Explorer les livres, manuscrits, passages latins et traductions de la bibliothèque.","Consulter les catalogues ouverts et les sources bibliographiques indépendantes.","Explorer les catalogues ouverts, musées, Wikidata et références scientifiques ; liens directs pour le web général.","Relier les termes et synonymes des documents internes ; ce service n’est pas une IA générative."],heading:"Résultats documentés",idle:"Explorer les fonds",waiting:"Interrogation des sources vérifiables…",none:"Aucun résultat confirmé ; utiliser les recherches institutionnelles directes.",book:"LIVRE DU CATALOGUE",edition:"ÉDITION HISTORIQUE",preface:"PRÉFACE · DE ARCHITECTURA",passage:"TEXTE · LOCUS",section:"DOCUMENT DU SITE",wikipedia:"ENCYCLOPÉDIE · WIKIPÉDIA",wikidata:"DONNÉES · WIKIDATA",openlibrary:"CATALOGUE · OPEN LIBRARY",museum:"ART · THE MET",article:"ARTICLE SCIENTIFIQUE",googlebook:"LIVRE · GOOGLE BOOKS",read:"Lire dans la bibliothèque",document:"Ouvrir document",source:"Voir la source",pdf:"Lire PDF",unpublished:"Notice en attente · pas de lecteur",synthesis:"Synthèse sourcée",detail:"Extraits récupérés ; vérifier les sources. Ce n'est pas une IA générative.",external:"Autres références de qualité",searching:"Interrogation des sources externes en cours…"}
};
const UI_TEXT={"es":{"navLibrary":"Biblioteca Vitruviana","navAuthors":"Autores y libros","navCodices":"Códices","navMethod":"Método académico","otherAI":"CONSULTAR OTRAS IA","explore":"Explorar","universities":"UNIVERSIDADES","research":"INVESTIGACIÓN","academicHint":"Cada botón busca el término escrito arriba dentro del dominio académico seleccionado.","metricWorks":"fichas de obras","metricPages":"secciones documentadas","metricImages":"imágenes del Codex H","metricRead":"lecturas disponibles","headingIdle":"Consultar la biblioteca","print":"Imprimir / PDF","email":"Correo","copy":"Copiar enlace","sourcesMethod":"Fuentes y método","sidebarIntro":"Los resultados internos enlazan a documentos del repositorio y distinguen los títulos disponibles de las fichas pendientes. Los resultados externos se abren en sus instituciones de origen.","sideGraeco":"Biblioteca griega y latina ↗","sideReader":"Lector latino y traducciones ↗","sideCodex":"Galería Codex H ↗","sideBib":"Bibliografía académica ↗","sidePhilology":"Criterio filológico ↗","sidebarCaveat":"No se inventan traducciones. La búsqueda conceptual utiliza relaciones temáticas y recuperación textual; no es un chatbot generativo. El contenido de los PDF escaneados sin OCR sigue requiriendo lectura de facsímiles.","footerDesc":"Biblioteca digital abierta para las ciencias, las artes y las humanidades. Búsqueda documental con fuentes identificadas.","footerAuthors":"Autores y obras clásicas","footerCodices":"Índice de códices","footerBib":"Bibliografía","footerCite":"Cómo citar","footerLegal":"© 2026 Diego A. Kurilo · Todos los derechos reservados sobre los contenidos originales y el diseño editorial. Las fuentes externas conservan sus propias licencias.","footerMain":"Biblioteca principal"},"en":{"navLibrary":"Vitruvian Library","navAuthors":"Authors and books","navCodices":"Codices","navMethod":"Scholarly methodology","otherAI":"OTHER AI SERVICES","explore":"Explore","universities":"UNIVERSITIES","research":"RESEARCH","academicHint":"Each button searches the selected academic domain for your query.","metricWorks":"work records","metricPages":"documented sections","metricImages":"Codex H images","metricRead":"readable works","headingIdle":"Explore the library","print":"Print / PDF","email":"Email","copy":"Copy link","sourcesMethod":"Sources and method","sidebarIntro":"Local results link to repository documents, distinguishing available texts from pending records. External results open on the source institution's site.","sideGraeco":"Greek and Latin library ↗","sideReader":"Latin reader and translations ↗","sideCodex":"Codex H gallery ↗","sideBib":"Scholarly bibliography ↗","sidePhilology":"Philological criteria ↗","sidebarCaveat":"No translations are invented. Conceptual search uses related terms and text retrieval; it is not a generative chatbot. Scanned PDFs without OCR still require reading facsimiles.","footerDesc":"Open digital library for science, arts and humanities. Documentary research with identified sources.","footerAuthors":"Classical authors and works","footerCodices":"Codex index","footerBib":"Bibliography","footerCite":"How to cite","footerLegal":"© 2026 Diego A. Kurilo · All rights reserved for original content and editorial design. External sources retain their own licenses.","footerMain":"Main library"},"fr":{"navLibrary":"Bibliothèque vitruvienne","navAuthors":"Auteurs et livres","navCodices":"Codex","navMethod":"Méthode académique","otherAI":"AUTRES IA","explore":"Explorer","universities":"UNIVERSITÉS","research":"RECHERCHE","academicHint":"Chaque bouton recherche dans le domaine académique sélectionné.","metricWorks":"notices d’œuvres","metricPages":"sections documentées","metricImages":"images du Codex H","metricRead":"œuvres consultables","headingIdle":"Consulter la bibliothèque","print":"Imprimer / PDF","email":"Courriel","copy":"Copier le lien","sourcesMethod":"Sources et méthode","sidebarIntro":"Les résultats locaux renvoient aux documents du dépôt et distinguent les textes accessibles des notices en attente. Les résultats externes s’ouvrent sur le site de leur institution.","sideGraeco":"Bibliothèque grecque et latine ↗","sideReader":"Lecteur latin et traductions ↗","sideCodex":"Galerie Codex H ↗","sideBib":"Bibliographie académique ↗","sidePhilology":"Critères philologiques ↗","sidebarCaveat":"Aucune traduction n’est inventée. La recherche conceptuelle relie des termes et retrouve des textes ; ce n’est pas un agent génératif. Les PDF numérisés sans OCR nécessitent la lecture des fac-similés.","footerDesc":"Bibliothèque numérique ouverte pour les sciences, les arts et les humanités. Recherche documentaire avec sources identifiées.","footerAuthors":"Auteurs et œuvres classiques","footerCodices":"Index des codex","footerBib":"Bibliographie","footerCite":"Comment citer","footerLegal":"© 2026 Diego A. Kurilo · Tous droits réservés sur les contenus originaux et la conception éditoriale. Les sources externes conservent leurs licences.","footerMain":"Bibliothèque principale"}};
const RESULT_TEXT={"es":{"encyclopedia":"Enciclopedia, biografía y contexto","semantic":"IA semántica · fragmentos documentales","universities":"Universidades y centros de investigación","manuscripts":"Códices conservados · orden por antigüedad","apparatus":"Aparato crítico · ediciones de Diego Kurilo (V514 · V554 · V297)","fragments":"Papiros y fragmentos antiguos","editions":"Ediciones y traducciones · orden cronológico","scholars":"Investigadores y estudios fundamentales","library":"Obras y pasajes de la Biblioteca Vitruviana","external-texts":"Textos digitalizados · Wikisource","research":"Investigación, bibliografía y catálogos externos","matching":"coincidencias","visible":"visibles","sourceNote":"Los enlaces de búsqueda externa no son resultados verificados ni textos recuperados íntegramente."},"en":{"encyclopedia":"Encyclopedia, biography and context","semantic":"Semantic AI · documentary passages","universities":"Universities and research centers","manuscripts":"Surviving codices · earliest indexed first","apparatus":"Critical apparatus · Diego Kurilo editions (V514 · V554 · V297)","fragments":"Ancient papyri and fragments","editions":"Editions and translations · chronological","scholars":"Scholars and key studies","library":"Works and passages in the Vitruvian Library","external-texts":"Digitized texts · Wikisource","research":"Research, bibliography and external catalogues","matching":"matches","visible":"shown","sourceNote":"External search links are not verified results or fully retrieved texts."},"fr":{"encyclopedia":"Encyclopédie, biographies et contexte","semantic":"IA sémantique · extraits documentés","universities":"Universités et centres de recherche","manuscripts":"Codex conservés · par ancienneté","apparatus":"Apparat critique · éditions de Diego Kurilo (V514 · V554 · V297)","fragments":"Papyrus et fragments anciens","editions":"Éditions et traductions · chronologie","scholars":"Chercheurs et études fondamentales","library":"Œuvres et passages de la Bibliothèque vitruvienne","external-texts":"Textes numérisés · Wikisource","research":"Recherche, bibliographie et catalogues externes","matching":"résultats","visible":"affichés","sourceNote":"Les liens de recherche externe ne sont pas des résultats vérifiés ou des textes intégraux."}};
const WELCOME_I18N={
 es:{
  kicker:"UNA HERRAMIENTA DE INVESTIGACIÓN ABIERTA",
  headline:"Un punto de encuentro entre los textos antiguos y la investigación actual",
  intro:"Vitruvia es el instrumento de búsqueda de Vitruvius Digital Library, un proyecto editorial independiente dedicado a estudiar, consultar y relacionar textos clásicos, tratados de arquitectura, manuscritos históricos y bibliografía especializada.",
  purpose:"Nació para ir más allá de encontrar palabras: vincular autores y obras con sus testimonios manuscritos, sus ediciones históricas, los pasajes originales y las traducciones disponibles, siempre que se puedan identificar sus fuentes.",
  methodTitle:"¿Cómo consultar?",
  methodBody:"Busca un autor, una obra, una palabra latina o griega, un lugar, un manuscrito o una pregunta. Las referencias locales y los registros de instituciones externas se distinguen; un enlace de catálogo no implica que se haya leído el texto completo.",
  scope:"La búsqueda en IA es experimental y depende de los documentos realmente indexados. Los facsímiles sin texto reconocible no ofrecen todavía búsqueda íntegra.",
  readingTitle:"Textos originales y traducciones",
  readingText:"Lee y coteja pasajes del De architectura en latín y en las versiones editoriales disponibles, con referencias a libro y capítulo.",
  codexTitle:"Manuscritos y códices",
  codexText:"Explora testimonios conservados, signaturas y vínculos a bibliotecas custodias y visores digitales acreditados.",
  booksTitle:"Autores, obras y bibliografía",
  booksText:"Accede al repertorio de obras griegas y latinas, ediciones históricas y recursos de consulta vinculados.",
  tryTitle:"Empieza por una consulta:"
 },
 en:{
  kicker:"AN OPEN RESEARCH INSTRUMENT",
  headline:"Connecting ancient texts with contemporary scholarship",
  intro:"Vitruvia is the discovery tool of Vitruvius Digital Library, an independent editorial project dedicated to classical texts, architectural treatises, historical manuscripts and scholarly bibliography.",
  purpose:"Its purpose goes beyond keyword matching: connecting authors and works to manuscript witnesses, historical editions, original passages and available translations whenever their sources can be identified.",
  methodTitle:"How to search",
  methodBody:"Enter an author, work, Latin or Greek term, place, manuscript or question. Local records are distinguished from institutional catalogues; a catalogue link does not imply that the full text has been consulted.",
  scope:"AI-based searching is experimental and limited to documents actually indexed. Scanned facsimiles without recognized text cannot yet be searched in full.",
  readingTitle:"Original texts and translations",
  readingText:"Read and compare passages of De architectura in Latin and available editorial translations, with book and chapter references.",
  codexTitle:"Manuscripts and codices",
  codexText:"Explore manuscript witnesses, shelfmarks and links to holding libraries and documented digital viewers.",
  booksTitle:"Authors, works and bibliography",
  booksText:"Consult Greek and Latin works, historical editions and linked research resources.",
  tryTitle:"Start with a search:"
 },
 fr:{
  kicker:"UN INSTRUMENT DE RECHERCHE OUVERT",
  headline:"Relier les textes anciens à la recherche contemporaine",
  intro:"Vitruvia est l'outil de recherche de Vitruvius Digital Library, un projet éditorial indépendant consacré aux textes classiques, aux traités d'architecture, aux manuscrits anciens et à la bibliographie savante.",
  purpose:"Son objectif dépasse la recherche de mots : relier les auteurs et les œuvres aux témoins manuscrits, aux éditions historiques, aux passages originaux et aux traductions disponibles, lorsque leurs sources sont identifiables.",
  methodTitle:"Comment chercher",
  methodBody:"Saisissez un auteur, une œuvre, un terme latin ou grec, un lieu, un manuscrit ou une question. Les documents locaux et les catalogues institutionnels sont distingués ; une notice ne signifie pas que le texte intégral a été consulté.",
  scope:"La recherche par IA est expérimentale et limitée aux documents effectivement indexés. Les fac-similés numérisés sans texte reconnu ne sont pas encore intégralement consultables par recherche.",
  readingTitle:"Textes originaux et traductions",
  readingText:"Lire et comparer des passages du De architectura en latin et dans les traductions éditoriales disponibles, avec références aux livres et chapitres.",
  codexTitle:"Manuscrits et codex",
  codexText:"Explorer les témoins manuscrits, cotes et liens vers les bibliothèques de conservation et leurs visionneuses numériques.",
  booksTitle:"Auteurs, œuvres et bibliographie",
  booksText:"Consulter les œuvres grecques et latines, les éditions historiques et les ressources bibliographiques associées.",
  tryTitle:"Pour commencer :"
 }
};
const T=()=>I18N[S.lang]||I18N.es;
/* Expandir solo palabras completas: evita que una subcadena de "autor",
   "cartel" u otro nombre active relaciones semánticas ajenas. */
const lexTerms=Object.entries(lex).map(([key,terms])=>({key:norm(key),words:words(terms)}));
function related(q){
 const set=new Set(words(q)),queryTokens=new Set(norm(q).split(" ").filter(Boolean));
 for(const entry of lexTerms){
  if(queryTokens.has(entry.key)||entry.words.some(word=>queryTokens.has(word)))
   for(const word of entry.words)set.add(word);
 }
 return [...set].slice(0,48);
}
/* Word-aware ranking: "auto" must not match "autor"; phrase matches outrank loose terms. */
/* Memoria de raices por texto: una misma ficha se compara con varios terminos
   de la consulta, y recortar sus palabras una sola vez evita repetir trabajo. */
const stemMemo=new Map();
function stemsOf(text){
 let set=stemMemo.get(text);
 if(set)return set;
 const philology=window.VitruviaPhilology;
 set=new Set();
 if(philology)for(const word of text.split(" "))if(word.length>=5){const root=philology.stem(word);if(root&&root.length>=4)set.add(root)}
 stemMemo.set(text,set);
 if(stemMemo.size>3000)stemMemo.delete(stemMemo.keys().next().value);
 return set;
}
/* Coincidencia por palabra. Primero literal; si no la hay, se admite la misma
   familia flexiva, que es lo que hacia que «symmetriae» no encontrara
   «symmetria». Solo para palabras de cinco letras o mas: por debajo de eso el
   recorte confunde palabras distintas. */
function hasTerm(hay,term){
 const h=" "+norm(hay)+" ",t=" "+norm(term)+" ";
 if(!t.trim())return false;
 if(h.includes(t))return true;
 const philology=window.VitruviaPhilology;
 if(!philology)return false;
 const single=norm(term);
 if(single.length<5||single.includes(" "))return false;
 const root=philology.stem(single);
 return !!root&&root.length>=4&&stemsOf(norm(hay)).has(root);
}
/* Cached search plans avoid normalizing and expanding the same query for
   every author, edition and text row. The cache is bounded and query-local. */
const scorePlans=new Map();
function scorePlan(q,expand){
 const semanticMode=["all","ai","concept"].includes(S.mode);
 const key=(expand?"1:":"0:")+(semanticMode?"s:":"l:")+q;
 if(scorePlans.has(key))return scorePlans.get(key);
 const n=norm(q),unique=[...new Set(words(q))];
 const synonyms=expand?related(q).filter(w=>!unique.includes(w)):[];
 const semanticVariants=semanticMode?(window.VitruviaTorchRank?.variants(q)||[]):[];
 const plan={n,unique,synonyms,semanticVariants};
 scorePlans.set(key,plan);
 if(scorePlans.size>96)scorePlans.delete(scorePlans.keys().next().value);
 return plan;
}
function score(s,q,expand=false){
 const txt=norm(s),plan=scorePlan(q,expand);
 if(!plan.n||!txt)return 0;
 let r=hasTerm(txt,plan.n)?35:0,matched=0;
 for(const word of plan.unique)if(hasTerm(txt,word)){matched++;r+=word.length>=5?7:4;}
 if(plan.unique.length>1&&matched===plan.unique.length)r+=14;
 for(const word of plan.synonyms)if(hasTerm(txt,word))r+=1.25;
 // A verified lexical equivalent can recover a candidate in general search;
 // exact hits still outrank it, and site/lexical modes keep their literal rules.
 if(plan.semanticVariants.length&&plan.semanticVariants.some(v=>(" "+txt+" ").includes(" "+norm(v)+" ")))r+=5;
 return r;
}
const verified=w=>["lectura-local-completa","lectura-local-parcial"].includes(w.publicStatus)&&!!(w.localReader?.verified||w.pdf?.url||w.localHtml||w.localVersions?.length);
const libraryURL=(id,view,ms)=>"bibliotheca-graeca-latina.html?"+new URLSearchParams({work:id,...(view?{view}:{}),...(ms?{ms}:{})});
const workString=w=>[w.title,w.author,w.genre,w.dating,w.language,...(w.aliases||[])].join(" ");
/* Both collections are replaced when the catalogue loads. Build once per
   collection identity instead of scanning every witness for every book. */
const byWorkCache={witnessRef:null,witnesses:new Map(),editionRef:null,editions:new Map()};
function witnessesFor(id){
 if(byWorkCache.witnessRef!==S.witnesses){
  byWorkCache.witnessRef=S.witnesses;byWorkCache.witnesses=new Map();
  for(const ms of S.witnesses)for(const workId of ms.workIds||[]){
   if(!byWorkCache.witnesses.has(workId))byWorkCache.witnesses.set(workId,[]);
   byWorkCache.witnesses.get(workId).push(ms);
  }
 }
 return byWorkCache.witnesses.get(id)||[];
}
function editionsFor(id){
 if(byWorkCache.editionRef!==S.editions){
  byWorkCache.editionRef=S.editions;byWorkCache.editions=new Map();
  for(const ed of S.editions){
   if(!byWorkCache.editions.has(ed.workId))byWorkCache.editions.set(ed.workId,[]);
   byWorkCache.editions.get(ed.workId).push(ed);
  }
 }
 return byWorkCache.editions.get(id)||[];
}
// Earliest *catalogued* material witness, not an assertion about every
// surviving manuscript. Fall back to a dated printed edition only when no
// dated manuscript with a verifiable reader is present.
function earliestSourceFor(workId){
 const witnesses=witnessesFor(workId).filter(ms=>(ms.localViewer||ms.viewer||ms.record)&&
  (Number(ms.dateStart)||codexDateStart(ms.date))<9999)
  .sort((a,b)=>(Number(a.dateStart)||codexDateStart(a.date))-(Number(b.dateStart)||codexDateStart(b.date)));
 if(witnesses.length){
  const ms=witnesses[0];return {kind:"manuscript",label:"Testimonio manuscrito más antiguo catalogado · "+
   (ms.shelfmark||ms.title)+" · "+(ms.date||"fecha aproximada"),
   url:ms.localViewer||ms.viewer||ms.record};
 }
 const printed=editionsFor(workId).filter(ed=>ed.url&&Number.parseInt(ed.year,10)>1400)
  .sort((a,b)=>Number.parseInt(a.year,10)-Number.parseInt(b.year,10))[0];
 if(printed)return {kind:"edition",label:"Edición impresa más antigua catalogada · "+printed.year,
  url:printed.url};
 const work=S.works.find(w=>w.id===workId);
 if(work?.reading?.url&&/^https:\/\//.test(work.reading.url))
  return {kind:"reading",label:"Consultar texto identificado · edición y fecha en la fuente",url:work.reading.url};
 return null;
}
window.VitruviaOldestSource={forWork:earliestSourceFor};
/* Chronological manuscript ordering: known dates before undated witnesses.
   Century estimates remain estimates; no manuscript is labeled an autograph. */
function codexDateStart(date){
 const raw=norm(date||"");
 const match=raw.match(/(?:^|\s)(\d{3,4})\s*(?:[–-]\s*\d{3,4})?/);
 if(match)return Number(match[1]);
 const roman={"i":1,"ii":2,"iii":3,"iv":4,"v":5,"vi":6,"vii":7,"viii":8,"ix":9,"x":10,"xi":11,"xii":12,"xiii":13,"xiv":14,"xv":15,"xvi":16,"xvii":17,"xviii":18,"xix":19,"xx":20};
 const century=raw.match(/(?:siglos?|century|siecle|sec)\s+([ivx]+)/);
 if(century&&roman[century[1]])return (roman[century[1]]-1)*100;
 return 9999;
}
function matchingWorkIds(q){
 const query=norm(topicQuery(q));
 const queryWords=query.split(/\s+/).filter(x=>x.length>=4);
 const found=S.works.filter(w=>{
  const names=[w.title,w.author,...(w.aliases||[])].map(norm);
  return names.some(name=>name===query||name.includes(query)&&query.length>=5)||
   queryWords.length>0&&names.some(name=>queryWords.every(t=>name.split(" ").includes(t)));
 });
 return new Set(found.map(w=>w.id));
}
/* Earliest INDEXED witness with a documented reader for the searched work.
   Source dates refer to extant copies, never to the composition of the work.
   The selection works generically for every work subsequently catalogued. */
function primaryManuscriptFor(query){
 const ids=matchingWorkIds(query);
 if(!ids.size)return null;
 const witnesses=S.witnesses.filter(ms=>(ms.workIds||[]).some(id=>ids.has(id))&&
  (ms.localViewer||ms.viewer||ms.manifest));
 if(!witnesses.length)return null;
 return witnesses.slice().sort((a,b)=>
  codexDateStart(a.date)-codexDateStart(b.date)||
  Number(!!b.localViewer)-Number(!!a.localViewer)||
  String(a.shelfmark||"").localeCompare(String(b.shelfmark||"")))[0];
}
function promotePrimaryManuscript(query){
 const ms=primaryManuscriptFor(query);if(!ms)return;
 S.featureWeight=Number.POSITIVE_INFINITY; // No general Wikipedia result can replace this.
 $("featured-label").textContent=S.lang==="en"?"PRIMARY SOURCE · MANUSCRIPT":S.lang==="fr"?"SOURCE PRIMAIRE · MANUSCRIT":"FUENTE PRIMARIA · MANUSCRITO";
 $("featured-title").textContent=ms.title||ms.shelfmark;
 $("featured-description").textContent=[
  ms.shelfmark,ms.date,ms.library,
  ms.localFolioCount?ms.localFolioCount+" imágenes en la biblioteca":""
 ].filter(Boolean).join(" · ");
 $("featured-link").href=ms.localViewer||ms.viewer||ms.record;
 $("featured-link").textContent=ms.localViewer?
  (S.lang==="en"?"Read original folios ›":S.lang==="fr"?"Lire les folios originaux ›":"Leer folios originales ›"):
  (S.lang==="en"?"Open institutional viewer ›":"Abrir visor institucional ›");
 $("featured-credit").textContent=(ms.library||"")+(ms.record?" · Signatura documentada":"");
 highlightFeatured(ms.shelfmark||"");
}

function liveManuscripts(q){
 const out=[],workIds=matchingWorkIds(q);
 // Highlight the oldest INDEXED witness per work, never assert it is the oldest surviving manuscript.
 const earliest=new Map();
 for(const ms of S.witnesses){
  const date=codexDateStart(ms.date);
  for(const id of ms.workIds||[])if(!earliest.has(id)||date<earliest.get(id).date)earliest.set(id,{id:ms.id,date});
 }
 for(const ms of S.witnesses){
  const titles=(ms.workIds||[]).map(id=>S.works.find(w=>w.id===id)).filter(Boolean);
  const description=[ms.title,ms.shelfmark,ms.library,ms.date,ms.coverage,...(ms.id==="vitruvius-h"?["Codex H","Codex H Vitruvio","Codex H Vitruvius","Codex Harleianus","Harley 2767"]:[]),...titles.flatMap(w=>[w.title,w.author,...(w.aliases||[])])].join(" ");
  const belongs=(ms.workIds||[]).some(id=>workIds.has(id));
  const rating=score(description,q,false)+(belongs?80:0),nameRating=score(ms.title+" "+ms.shelfmark,q,false);
  if(rating<3)continue;
  const target=titles.find(w=>workIds.has(w.id))||titles[0];
  const exact=norm(ms.shelfmark)===norm(q)||norm(ms.title)===norm(q)||(ms.id==="vitruvius-h"&&/^(?:codex|codice|códice)\s+h(?:\s+(?:vitruvio|vitruvius))?$/i.test(q.trim()));
  const primary=belongs&&(ms.workIds||[]).some(id=>earliest.get(id)?.id===ms.id);
  out.push({type:"manuscript",timelineWorkMatch:belongs||exact,workIds:ms.workIds||[],title:ms.title+" · "+ms.shelfmark,author:ms.library,excerpt:ms.coverage,
   meta:"TESTIMONIO MANUSCRITO · "+(ms.date||"sin fecha documentada")+" · "+(ms.shelfmark||"sin signatura")+" · "+(ms.manifest?"IIIF":"visor institucional"),
   codexDate:ms.dateStart??codexDateStart(ms.date),codexShelfmark:ms.shelfmark,codexRepository:ms.library,
   primaryWitness:primary,primaryLabel:primary?"TESTIMONIO MÁS ANTIGUO INDEXADO · "+(target?.title||"obra documentada"):"",
   rating:Math.max(rating,nameRating)+(exact?350:nameRating>15?55:0),
   link:target?libraryURL(target.id,"manuscript",ms.id):ms.record,
   viewerUrl:ms.localViewer||ms.viewer||ms.record,
   localViewer:ms.localViewer||null,
   localFolioCount:ms.localFolioCount||null,
   localFolioStart:ms.localFolioStart||null,
   image:ms.id==="vitruvius-h"?"images/miniaturas/codex-h/H_009_f-1r.jpg":ms.thumbnail||null,
   imageRights:ms.record,imageCredit:ms.library,
   iiifManifest:ms.manifest||null,
   codexViewer:ms.localViewer||(ms.manifest?"visor-codex.html?"+new URLSearchParams({manifest:ms.manifest,title:ms.title,official:ms.viewer||ms.record,...(ms.startFolio?{folio:ms.startFolio}:{})}).toString():(ms.viewer||ms.record||null)),
   citationText:[ms.library,ms.shelfmark,ms.title,ms.date,ms.record].filter(Boolean).join(". "),
   links:[ms.localViewer?{label:"Leer folio a folio · biblioteca local",url:ms.localViewer}:null,
     {label:"Ficha codicológica institucional",url:ms.record},
     {label:"Visor oficial de la institución",url:ms.viewer}].filter(x=>x?.url),
   source:ms.localViewer?"Vitruvius Digital Library · fotos locales; British Library · custodia":"Bibliotheca Graeca et Latina"});
 }
 return out.sort((a,b)=>Number(!!b.primaryWitness)-Number(!!a.primaryWitness)||a.codexDate-b.codexDate||b.rating-a.rating).slice(0,30);
}


/* Vetted institutional records: same pipeline for ALL indexed works, no fake manuscript claims. */
function currentAuthorityFor(query){
 const q=norm(topicQuery(query));
 return S.currentAuthorities.find(a=>(a.queries||[]).some(t=>norm(t)===q))||null;
}
function academicRows(query){
 const ids=matchingWorkIds(String(query||"").replace(/^(la|el|the)\s+/i,""));
 if(!ids.size)return [];
 const records=S.academicRecords.filter(r=>(r.workIds||[]).some(id=>ids.has(id)));
 return records.map(r=>{
  const manuscript=r.kind==="codex",fragment=r.kind==="papyrus",edition=["edition","translation"].includes(r.kind);
  const extra=[r.date,r.shelfmark,r.language,r.source].filter(Boolean).join(" · ");
  const title=r.title;
  return {type:manuscript?"manuscript":fragment?"fragment":edition?"edition":r.kind,
   title,timelineWorkMatch:true,workIds:r.workIds||[],author:r.library||r.editor||r.source,excerpt:r.coverage||"",
   meta:extra,recordKind:r.kind,curatedAcademic:true,
   codexDate:Number.isFinite(r.dateStart)?r.dateStart:9999,
   codexShelfmark:r.shelfmark||"",codexRepository:r.library||"",
   primaryWitness:!!r.highlight,primaryLabel:r.highlight||"",
   editionYear:Number.isFinite(r.year)?r.year:9999,
   rating:r.highlight?4000:manuscript?1800:fragment?1500:r.kind==="university"?1250:r.kind==="scholar"?1200:1100,
   link:r.url,viewerUrl:manuscript?(r.viewer||r.url):null,
   links:[r.institutionUrl?{label:"Institución custodiante",url:r.institutionUrl}:null,
          r.viewer?{label:"Digitalización institucional",url:r.viewer}:null].filter(Boolean),
   source:r.source||"Institución académica",verifiedAsOf:"2026-11-04"};
 });
}
function authorityRows(query){
 const record=currentAuthorityFor(query);if(!record)return [];
 return [{type:"authority",title:record.title,author:record.source,
  excerpt:record.description+" · Comprobado en la fuente oficial el "+record.verifiedAsOf+".",
  meta:"AUTORIDAD VIGENTE · consulta ambigua resuelta por fuente oficial; otras figuras históricas se conservan.",
  rating:5000,link:record.url,source:record.source,curatedAcademic:true,
  links:[{label:"Biografía oficial",url:record.biography}]}];
}

function liveEditions(q){
 const out=[],workIds=matchingWorkIds(q);
 for(const ed of S.editions){
  const w=S.works.find(x=>x.id===ed.workId);if(!w)continue;
  const rating=score([ed.title,ed.editor,ed.year,ed.provider,w.author,w.title,...(w.aliases||[])].join(" "),q,false);
  if(rating<4)continue;
  const pdf=ed.url&&/^documents\/(?:classics\/)?[a-z0-9-]+\.pdf$/i.test(ed.url)?ed.url:null;
  out.push({type:"edition",timelineWorkMatch:workIds.has(ed.workId),workIds:[ed.workId],title:ed.title,author:ed.editor+" · "+ed.year,excerpt:ed.note,
   meta:(pdf?"PDF LOCAL · ":"EDICIÓN DOCUMENTADA · ")+(ed.langs||[]).join("/"),
   rating:rating+(pdf?4:0),link:ed.url||libraryURL(w.id,pdf?"pdf":""),pdf,source:ed.provider,
   historicalEdition:Number.parseInt(ed.year,10)<2000,editionYear:Number.parseInt(ed.year,10)||9999,
   links:ed.url?[{label:"Abrir edición o traducción documentada",url:ed.url}]:[]});
 }return out.sort((a,b)=>b.rating-a.rating).slice(0,12);
}
/* Bibliographic chronology from the site's actual historical-editions catalogue.
   Printed editions are not manuscripts; translations are not necessarily critical editions. */
function liveHistoricalEditions(q){
 const query=norm(topicQuery(q));
 const vitruvian=/\b(vitruvio|vitruvius|vitruve|vitruvii|de architectura|krohn|bude|budé|rose|giocondo|barbaro|cesariano)\b/i.test(query);
 if(!vitruvian)return [];
 const result=S.historical.map(entry=>{
  const year=Number.parseInt(entry.year,10)||9999;
  const isTranslation=/traduc|tradutt|traduit|translation|traducci/i.test([entry.subtitle,entry.description].join(" "));
  const kind=isTranslation?"Traducción histórica":"Edición histórica / texto crítico";
  const link=entry.read_url||entry.source_url||"";
  if(!/^https:\/\//.test(link))return null;
  return {type:"edition",historicalEdition:true,editionYear:year,
   title:entry.title,author:[entry.author,entry.year].filter(Boolean).join(" · "),
   excerpt:[entry.subtitle,entry.publisher].filter(Boolean).join(" · "),
   meta:kind+" · "+entry.year+" · "+(entry.publisher||"Catálogo histórico"),
   link,source:"Catálogo de ediciones históricas · Vitruvia",
   rating:24+(score([entry.title,entry.author,entry.subtitle].join(" "),q,false)||0),
   links:[{label:"Abrir edición histórica · institución",url:link}]};
 }).filter(Boolean);
 // Budé is documented bibliographically; no direct digitized volume is asserted.
 if(/\b(bude|budé|vitruvio|vitruvius|vitruve)\b/i.test(query)){
  result.push({type:"edition",historicalEdition:true,editionYear:9999,
   title:"Collection des Universités de France · Budé · De architectura",
   author:"Les Belles Lettres · colección Budé · varios volúmenes",
   excerpt:"Ediciones críticas y traducciones francesas publicadas por libros; verificar volumen, editor y año específico.",
   meta:"Colección académica · no consta visor digital local acreditado",
   link:"https://www.google.com/search?q="+encodeURIComponent("site:lesbelleslettres.com Vitruve De l'architecture Collection des Universités de France"),
   source:"Referencia bibliográfica · consultar catálogo editorial",rating:24,
   links:[{label:"Localizar volumen en la editorial",url:"https://www.google.com/search?q="+encodeURIComponent("site:lesbelleslettres.com Vitruve De l'architecture Collection des Universités de France")}]});
 }
 return result.sort((a,b)=>a.editionYear-b.editionYear||b.rating-a.rating);
}
const bookLinks={
 vitruvius:"lector-bilingue.html?edition=recensio-es",
 "cicero-officiis":"bibliotheca-graeca-latina.html?work=cicero-officiis",
 lucretius:"bibliotheca-graeca-latina.html?work=lucretius",
 "vitruvio-v514-pdf":"documents/edicion-v514.html",
 "vitruvio-v554-pdf":"documents/edicion-v554.html",
 "theory-v297-pdf":"documents/edicion-v297.html",
 "krohn-1912-pdf":"documents/krohn-1912.pdf"
};
const pdfs={"vitruvio-v514-pdf":"documents/kurilo-recensio-es.pdf","vitruvio-v554-pdf":"documents/kurilo-recensio-fr.pdf","theory-v297-pdf":"documents/kurilo-theory-en.pdf","krohn-1912-pdf":"documents/krohn-1912.pdf"};
function identifyHistoricalPerson(query){
 const value=norm(query).replace(/^(?:biografia|biography|biographie|vida y obra de|vida de|quien fue|quien era|who was|qui etait)\s+(?:de\s+)?/,"").trim();
 if(!value||value.length<3||value.length>80)return null;
 const matches=[];
 for(const person of S.people){
  const names=[person.name,...(person.aliases||[]),...(person.latin_forms||[])];
  if(person.id==="cicero")names.push("Cicerón","Cicero","Marco Tulio Cicerón","Marcus Tullius Cicero","Cicéron");
  if(names.some(name=>norm(name)===value)){matches.push(person)}
 }
 if(matches.length)return matches.sort((a,b)=>(a.name||"").length-(b.name||"").length)[0];
 const authors=S.works.map(w=>w.author).filter(Boolean);
 for(const author of authors){
  const short=author.replace(/\s*\([^)]*\).*/,"").replace(/^(.+?)\s*[·,].*$/,"$1").trim();
  if(norm(short)===value||(/^[a-zá-ú]{5,}$/i.test(query.trim())&&norm(short).split(" ").includes(value)))
   return {id:"author-"+value,name:short,aliases:[short],source:"Bibliotheca Graeca et Latina"};
 }
 return null;
}
function liveBooks(q,concept){return S.works.map(w=>{
 const rating=score(workString(w),q,concept);
 const witnesses=witnessesFor(w.id),editions=editionsFor(w.id),local=verified(w);
 const pdf=w.pdf?.url&&/^documents\/(?:classics\/)?[a-z0-9-]+\.pdf$/i.test(w.pdf.url)?w.pdf.url:null;
 const extras=[];
 if(witnesses.length)extras.push({label:"Ver códice(s)",url:libraryURL(w.id,"manuscript",witnesses[0].id)});
 const localWitness=witnesses.find(ms=>ms.localViewer);
 if(localWitness)extras.unshift({label:"Leer "+localWitness.shelfmark+" · "+localWitness.localFolioCount+" imágenes",url:localWitness.localViewer});
 if(w.id==="vitruvius")extras.unshift({label:"Leer latín y traducciones · lector de Vitruvio",url:"lector-bilingue.html"});
 if(w.localHtml&&/^(?:corpus|documents)\/[a-z0-9/_-]+\.html$/i.test(w.localHtml))
  extras.unshift({label:"Leer texto incorporado al sitio",url:w.localHtml});
 for(const v of (w.localVersions||[]).filter(v=>/^(?:corpus|documents)\/[a-z0-9/_-]+\.html$/i.test(v.path||"")).slice(0,3))
  extras.push({label:v.label||("Lectura en "+v.language),url:v.path});
 if(pdf)extras.push({label:w.pdf?.language==="grc"?"PDF · griego original":w.pdf?.language==="la"?"PDF · latín original":"Visor PDF",url:libraryURL(w.id,"pdf")});
 for(const v of (w.pdfEditions||[]).filter(v=>v.url!==pdf&&/^documents\/(?:classics\/)?[a-z0-9-]+\.pdf$/i.test(v.url||"")).slice(0,2)){
  const label=v.language==="en"?"Traducción inglesa · PDF":v.language==="es"?"Castellano · PDF":v.language==="la"?"Latín · PDF":"Griego · PDF";
  extras.push({label,url:libraryURL(w.id,"pdf")+"&pdf="+encodeURIComponent(v.url)});
 }
 if(w.reading?.url&&/^https:\/\//.test(w.reading.url))extras.push({label:"Fuente de lectura",url:w.reading.url});
 const status=w.publicStatus==="lectura-local-parcial"?"PDF parcial · obra no íntegra":
  pdf?(w.pdf?.language==="grc"?"Texto original en griego · PDF":w.pdf?.language==="la"?"Texto original en latín · PDF":"Edición histórica · PDF"):
  local?"Texto local acreditado":witnesses.length?"Códice identificado · institución de custodia":
  w.reading?.url?"Texto externo identificado":editions.length?"Edición vinculada · revisar acceso":"Ficha bibliográfica · edición pendiente";
 const originalReadings=[];
 const readPaths=new Set();
 const addOriginal=(url,kind,editionLabel)=>{
  if(!url||readPaths.has(url))return;
  // Only catalogue-verified local transcription/PDF or an explicit text source.
  if(!/^(?:corpus|documents)\/[a-z0-9_\/.-]+\.(?:html|pdf)(?:\?.*)?$/i.test(url)
      &&!/^bibliotheca-graeca-latina\.html\?work=[a-z0-9_-]+/i.test(url)
      &&!/^https:\/\/[a-z0-9.-]+\/.+/i.test(url))return;
  readPaths.add(url);originalReadings.push({url,kind,label:editionLabel||"",language:w.language});
 };
 for(const version of w.localVersions||[]){
  if(version.language!==w.language||version.kind==="translation"||version.kind==="adaptation")continue;
  addOriginal(version.path,"text",version.label);
 }
 if(w.localHtml)addOriginal(w.localHtml,"text","Transcripción original · lectura en Vitruvia");
 if(w.pdf?.url&&(w.pdf.role==="original"||w.pdf.language===w.language)){
  addOriginal(libraryURL(w.id,"pdf"),"pdf","Edición histórica · facsímil PDF");
 }
 if(!originalReadings.length&&w.localReader?.verified)addOriginal(libraryURL(w.id,"text"),"reader","Texto original · lector del sitio");
 // An indexed TEI/JSON edition is already readable even when the older
 // catalogue status still says that independent editorial collation is pending.
 const indexedOriginal=w.corpusFiles?.[w.language];
 if(!originalReadings.length&&indexedOriginal&&/^data\/classics-corpus\/[a-z0-9-]+\.json$/i.test(indexedOriginal))
  originalReadings.push({url:"classics-text-reader.html?"+new URLSearchParams({work:w.id,lang:w.language}),
   kind:"reader",label:"Texto original indexado por pasajes · cotejo editorial no certificado",language:w.language});
 // Preserve the independently verified external original alongside the local
 // indexed TEI transcription; the two represent distinct editorial editions.
 if(w.reading?.url)addOriginal(w.reading.url,"external","Edición original externa · comprobar edición y cobertura");
 if(w.id==="marcus-aurelius-meditations"){
  // Wikisource hosts Greek text; its base printed edition is not stated,
  // so this is never labeled a critically established or locally hosted version.
  addOriginal("https://el.wikisource.org/wiki/Τα_εις_εαυτόν/1","external","Griego antiguo · Wikisource · edición base no identificada");
 }
 return {type:"book",workId:w.id,originalReadings,originalLanguage:w.language,originalEditionStatus:w.publicStatus,catalogueReadings:[...(w.localVersions||[]).filter(v=>v.kind==="translation").map(v=>({title:v.label,url:v.path,note:w.bibliography?.editionCitation||w.localEdition?.source||"",kind:"translation",year:w.localEdition?.year,fulltext:true})),...editions.filter(e=>(e.langs||[]).some(l=>l!==w.language)).map(e=>({title:e.title,url:e.url,note:[e.editor,e.year,e.provider,e.note].filter(Boolean).join(" · "),kind:"translation",year:e.year,fulltext:e.type!=="academic-translation-catalogue"}))],title:w.title,author:w.author,aliases:w.aliases||[],excerpt:[w.genre,w.dating,status].filter(Boolean).join(" · "),
  meta:"BIBLIOTHECA GRAECA ET LATINA · "+(w.language==="grc"?"GRIEGO":"LATÍN"),
  baseRating:rating,rating:rating+(local?4:0)+(witnesses.length?3:0),link:libraryURL(w.id),pdf,
  links:extras,readable:local,source:"Bibliotheca Graeca et Latina",
  localReader:/^corpus\/[a-z0-9/_-]+\.html$/i.test(w.localHtml||"")?w.localHtml:null,
  citationText:w.bibliography?.editionCitation||"",
  localHosted:!!(w.localReader?.verified||w.localHtml||w.localVersions?.length||pdf||localWitness)};
 }).filter(x=>x.baseRating>2).sort((a,b)=>b.rating-a.rating).slice(0,90)} // la bonificación por texto local o códice no basta sin coincidencia real

function livePages(q,concept){return S.pages.map(p=>({type:"section",title:p.title,excerpt:p.description,meta:"Documento HTML · Biblioteca digital",rating:score(p.title+" "+p.description+" "+p.path,q,concept),link:p.path})).filter(x=>x.rating>2)}
/* Variantes del nombre tomadas del catalogo del sitio: las obras con alias son
   datos editados, no conjeturas ortograficas. Se construye una sola vez,
   cuando el catalogo ya esta cargado; antes devuelve null y la expansion
   trabaja solo con sus reglas. */
function onomastica(){
 if(S.onomasticaTable)return S.onomasticaTable;
 if(!S.works||!S.works.length)return null;
 const table=Object.create(null);
 const add=(key,value)=>{
  const k=norm(key);
  if(!k||!value)return;
  if(!table[k])table[k]=[];
  if(!table[k].includes(value))table[k].push(value);
 };
 for(const work of S.works){
  const names=[work.author,work.title,...(work.aliases||[])].filter(Boolean);
  for(const name of names)for(const other of names)if(name!==other)add(name,other);
 }
 S.onomasticaTable=table;
 return table;
}

async function fetchJSON(url,ms=9000,signal){if(window.VitruviaData){const local=new URL(url,location.href).origin===location.origin;return local?window.VitruviaData.json(url,{timeoutMs:ms}):window.VitruviaData.remoteJSON(url,{timeoutMs:ms,signal})}const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),ms);try{const r=await fetch(url,{signal:controller.signal,headers:{"Accept":"application/json"}});if(!r.ok)throw Error("HTTP "+r.status+" · "+new URL(url).host);const d=await r.json();if(d.error)throw Error(d.error.info||d.error.code);return d}finally{clearTimeout(timer)}}
/* Recuentos precalculados: se muestran de inmediato y quedan rotulados como
   instantánea. En cuanto llega el índice vivo, showCatalogueMetric los
   sustituye por la cifra verificada. Una instantánea nunca se presenta como
   recuento comprobado contra la fuente. */
function paintMetricSnapshot(){
 const node=document.getElementById("vitruvia-metrics-snapshot");
 if(!node)return;
 let snapshot=null;
 try{snapshot=JSON.parse(node.textContent||"{}")}catch{return}
 const metrics=snapshot&&snapshot.metrics;
 if(!metrics)return;
 for(const [id,value] of Object.entries(metrics)){
  const element=$(id);
  if(!element||!Number.isInteger(value))continue;
  element.textContent=value.toLocaleString("es-AR");
  element.dataset.verification="precalculado";
  element.title="Instantánea precalculada del "+(snapshot.generated||"")+"; el recuento del índice cargado la reemplaza al terminar la descarga.";
 }
 $("metrics")?.setAttribute("data-verification","precalculado");
}

/* A failed source is not a measured zero: preserve the distinction. */
function showCatalogueMetric(id,result,value){
 const element=$(id);if(!element)return;
 const verified=result?.status==="fulfilled"&&Number.isInteger(value);
 element.textContent=verified?value.toLocaleString("es-AR"):"N/D";
 element.dataset.verification=verified?"cargado":"sin-verificar";
 element.title=verified?"Recuento del índice cargado; alcance definido por su fuente.":"No fue posible verificar esta cifra: no significa cero.";
}
/* Dos etapas: recuperar documentos nucleares antes que repertorios auxiliares.
   El sitio nunca presenta un indice no recibido como inventario completo. */
async function load(){try{
 const urls=["data/bibliotheca-graeca-latina-I-bce-I-ce.json?v=20261104-nota-v1","data/witruvia-pages.json","data/bibliotheca-testimonia-verified.json?v=20261104-readings-v1","data/onomasticon-vitruvianum.json","data/catalog-completo.json","data/vitruvia-academic-authorities.json"];
 const core=await Promise.allSettled(urls.slice(0,3).map(u=>fetchJSON(u)));
 const books=core[0].status==="fulfilled"?core[0].value:{works:[]},pages=core[1].status==="fulfilled"?core[1].value:{pages:[]},testimonia=core[2].status==="fulfilled"?core[2].value:{records:[],editions:[]};
 S.works=(books.works||[]).filter(w=>w.id&&w.title);S.pages=pages.pages||[];
 S.witnesses=testimonia.records||[];S.editions=testimonia.editions||[];
 S.ready=true;S.supplementalReady=false;
 showCatalogueMetric("metric-works",core[0],S.works.length);
 showCatalogueMetric("metric-pages",core[1],S.pages.length);
 showCatalogueMetric("metric-read",core[0],S.works.filter(verified).length);
 showCatalogueMetric("metric-witnesses",core[2],S.witnesses.length);
 showCatalogueMetric("metric-editions",core[2],S.editions.length);
 $("metrics")?.setAttribute("data-verification",core.every(x=>x.status==="fulfilled")?"completo":"parcial");
 // Notify active searches that the first, authoritative catalogue stage is ready.
 window.dispatchEvent(new CustomEvent("vitruvia:catalogue-core",{detail:{complete:core.every(x=>x.status==="fulfilled")}}));
 if(!document.body.classList.contains("vitruvia-reading")){
  $("result-state").textContent=S.works.length+" obras · "+S.witnesses.length+" códices · "+S.editions.length+" ediciones y "+S.pages.length+" secciones documentales";
  const unavailable=core.flatMap((r,i)=>r.status==="rejected"?[urls[i]]:[]);
  if(unavailable.length)$("result-state").textContent+=" · "+unavailable.length+" índices no disponibles";
 }
 // Se aprovecha la misma descarga compartida; no se repite la busqueda externa.
 void Promise.allSettled(urls.slice(3).map(u=>fetchJSON(u))).then(rest=>{
  S.people=rest[0].status==="fulfilled"?(rest[0].value.entities||[]).filter(x=>x.kind==="person"):[];
  S.historical=rest[1].status==="fulfilled"&&Array.isArray(rest[1].value)?rest[1].value.filter(x=>x.category==="historical"):[];
  S.academicRecords=rest[2].status==="fulfilled"?(rest[2].value.records||[]):[];
  S.currentAuthorities=rest[2].status==="fulfilled"?(rest[2].value.currentAuthorities||[]):[];
  (typeof window!=="undefined"?window.VitruviaUnderstand:null)?.setVocabulary([
   ...S.works.flatMap(w=>[w.title,w.author,...(w.aliases||[])]),
   ...S.witnesses.map(w=>w.title),
   ...S.people.flatMap(p=>[p.name,p.label,...(p.aliases||[])]),
   "Vitruvio","Vitruvius","Palladio","Alberti","Serlio","Vignola","Cesariano","Giocondo","Barbaro","Sulpizio","Perrault","Piranesi","Leonardo","Miguel Ángel","Brunelleschi","Bramante","Le Corbusier","Gaudí","Wright","Mies","Gropius","Niemeyer","Fuller","Borromini","Bernini","Augusto","Julio César","Cicerón","Lucrecio","Virgilio","Homero","Platón","Aristóteles","Teofrasto","Epicteto","Plinio","Frontino","Arquímedes","Euclides","Ptolomeo","Herón","Ctesibio"
  ]);
  S.supplementalReady=true;
  if(typeof window!=="undefined")window.dispatchEvent(new CustomEvent("vitruvia:catalogue-supplemental",{detail:{
   unavailable:rest.flatMap((x,i)=>x.status==="rejected"?[urls[i+3]]:[])
  }}));
 }).catch(e=>console.warn("Índices auxiliares no disponibles:",e));
}catch(e){
 for(const id of ["metric-works","metric-pages","metric-read","metric-witnesses","metric-editions"])showCatalogueMetric(id,null,null);
 $("metrics")?.setAttribute("data-verification","no-disponible");
 $("result-state").textContent="Índice de la biblioteca no disponible: "+e.message;
 S.catalogueFailed=true;S.ready=true;
 window.dispatchEvent(new CustomEvent("vitruvia:catalogue-core",{detail:{complete:false,error:String(e.message||e)}}));
}}

const dataPaths=["data/structured/recensio-es.json","data/structured/recensio-fr.json","data/structured/theory-en.json"];
function passages(){if(S.passages)return Promise.resolve(S.passages);if(S.passagePromise)return S.passagePromise;
 S.passagePromise=Promise.allSettled(dataPaths.map(url=>fetchJSON(url))).then(results=>{
 const ok=results.filter(x=>x.status==="fulfilled");if(!ok.length)throw Error("Ningún corpus estructurado accesible");
 S.passages=ok.flatMap(x=>(x.value.passages||[]).map(p=>({locus:p.locus,latin:p.latin||"",translation:p.translation||"",edition:x.value.edition,lang:x.value.language,book:p.book})));
 return S.passages;
 }).catch(e=>{S.passagePromise=null;throw e});return S.passagePromise}
function livePassages(ps,q,concept){
 const rows=[];for(const p of ps){const a=score(p.latin,q,concept),b=score(p.translation,q,concept),l=score(p.locus,q,concept);
 const rating=Math.max(a,b,l);if(rating<4)continue;
 const text=(b>a?p.translation:p.latin)||p.translation;
 rows.push({type:"passage",title:"Vitruvio · De architectura · "+p.locus,author:p.lang.toUpperCase()+" · "+p.edition,
  excerpt:brief(text,335),meta:"Locus "+p.locus+" · latín + versión "+p.lang.toUpperCase(),
  latin:p.latin,translation:p.translation,translationLanguage:p.lang,edition:p.edition,locus:p.locus,
  rating,link:"lector-bilingue.html?edition="+encodeURIComponent(p.edition)+"&locus="+encodeURIComponent(p.locus)});
 }return rows.sort((a,b)=>b.rating-a.rating).slice(0,18)
}
const htmlText=s=>new DOMParser().parseFromString(String(s||""),"text/html").body.textContent||"";
function culturalWeight(title,description){const s=norm(title+" "+description);const all=["architecture","arquitectura","architect","history","historia","histoire","arte","artist","artistic","roman","romano","ancient","antiguo","greek","griego","archaeology","arqueologia","patrimonio","heritage","cultural","medieval","renaissance","renacimiento","manuscript","manuscrito","architecture"];return all.some(x=>s.includes(x))?7:0}
async function wiki(q,language){const providerSignal=S.searchController?.signal;const request=(url,ms)=>fetchJSON(url,ms,providerSignal);
 const lang=["es","en","fr"].includes(language)?language:"es";
 const p=new URLSearchParams({action:"query",list:"search",srsearch:q,srlimit:"10",srprop:"snippet|wordcount",format:"json",utf8:"1",origin:"*"});
 const d=await request("https://"+lang+".wikipedia.org/w/api.php?"+p);
 const found=(d.query?.search||[]).filter(w=>Number.isInteger(w.pageid)&&w.pageid>0);
 let pictures={};
 if(found.length){
  const picturesParams=new URLSearchParams({action:"query",prop:"pageimages",pageids:found.slice(0,6).map(x=>x.pageid).join("|"),piprop:"thumbnail|name",pithumbsize:"240",format:"json",origin:"*"});
  const photos=await request("https://"+lang+".wikipedia.org/w/api.php?"+picturesParams,2000).catch(()=>null);
  pictures=photos?.query?.pages||{};
 }
 return found.map((w,i)=>{
  const photo=pictures[w.pageid],name=photo?.pageimage;
  const image=photo?.thumbnail?.source;
  const picturePage=name?"https://"+lang+".wikipedia.org/wiki/File:"+encodeURIComponent(name.replace(/ /g,"_")):null;
  return {type:"wikipedia",title:w.title,author:"Wikipedia · "+lang.toUpperCase(),excerpt:brief(htmlText(w.snippet),260),meta:"Artículo enciclopédico · Wikimedia",rating:42-i*2+culturalWeight(w.title,w.snippet),link:"https://"+lang+".wikipedia.org/?curid="+w.pageid,source:"Wikipedia ("+lang.toUpperCase()+")",image,imageRights:picturePage,imageCredit:"Wikipedia / Wikimedia Commons · consultar autor y licencia",imageKind:"documentary",pageid:w.pageid,wikiLang:lang};
 })
}
async function wikidata(generalQuery){const providerSignal=S.searchController?.signal;const request=(url,ms)=>fetchJSON(url,ms,providerSignal);
 const p=new URLSearchParams({action:"wbsearchentities",search:generalQuery,language:S.lang,uselang:S.lang,type:"item",limit:"6",format:"json",origin:"*"});
 const d=await request("https://www.wikidata.org/w/api.php?"+p);
 return (d.search||[]).map((x,i)=>({type:"wikidata",title:x.label||x.id,excerpt:x.description||"Identificador de entidad · Wikidata",author:x.id,meta:"Datos enlazados · Wikimedia",rating:30-i+culturalWeight(x.label,x.description),link:"https://www.wikidata.org/wiki/"+x.id,source:"Wikidata"}))
}
async function openLibrary(generalQuery){const providerSignal=S.searchController?.signal;const request=(url,ms)=>fetchJSON(url,ms,providerSignal);if(window.VitruviaData)await window.VitruviaData.defer(()=>null,{signal:providerSignal,delay:180});
 const p=new URLSearchParams({q:generalQuery,limit:"25",fields:"key,title,author_name,first_publish_year,edition_count,has_fulltext,public_scan_b,cover_i,publisher"});
 const d=await request("https://openlibrary.org/search.json?"+p);
 return (d.docs||[]).filter(x=>/^\/works\/OL\d+W$/.test(x.key||"")).map((x,i)=>({type:"openlibrary",title:x.title||"Libro sin título",author:(x.author_name||[]).slice(0,2).join(", "),excerpt:"Primera publicación registrada: "+(x.first_publish_year||"sin datos")+" · "+(x.edition_count||0)+" ediciones catalogadas. Consultar disponibilidad de lectura en Open Library.",meta:"Catálogo externo · disponibilidad sujeta al proveedor",rating:27-i+culturalWeight(x.title,(x.author_name||[]).join(" ")),link:"https://openlibrary.org"+x.key,source:"Open Library",editionCount:Number(x.edition_count)||0,year:x.first_publish_year||null,publisher:(x.publisher||[])[0]||"",recordKind:"work",image:Number.isInteger(x.cover_i)?"https://covers.openlibrary.org/b/id/"+x.cover_i+"-L.jpg":null,imageRights:"https://openlibrary.org"+x.key,imageCredit:"Open Library · derechos de portada según ficha",imageKind:"book"}))
}
/* Google Books public volume metadata, not Google AI / Google Search results. */
async function googleBooks(generalQuery){const providerSignal=S.searchController?.signal;const request=(url,ms)=>fetchJSON(url,ms,providerSignal);if(window.VitruviaData)await window.VitruviaData.defer(()=>null,{signal:providerSignal,delay:180});
 const params=new URLSearchParams({q:generalQuery,maxResults:"8",printType:"books"});
 const d=await request("https://www.googleapis.com/books/v1/volumes?"+params,11000);
 return (d.items||[]).filter(item=>item.volumeInfo?.title&&item.volumeInfo?.infoLink).map((item,i)=>{
  const v=item.volumeInfo;const info=String(v.infoLink||"");
  if(!/^https:\/\//i.test(info))return null;
  return {type:"googlebook",title:v.title,author:(v.authors||[]).slice(0,3).join(", "),
   excerpt:brief(htmlText(v.description||""),340)||[v.publisher,v.publishedDate].filter(Boolean).join(" · "),
   meta:[v.publisher,v.publishedDate].filter(Boolean).join(" · ")||"Google Books · registro bibliográfico",
   rating:24-i+culturalWeight(v.title,v.subtitle||""),link:info,source:"Google Books",year:v.publishedDate||null,publisher:v.publisher||"",recordKind:"book",
   isbn:(v.industryIdentifiers||[]).find(x=>x.type==="ISBN_13")?.identifier||(v.industryIdentifiers||[]).find(x=>x.type==="ISBN_10")?.identifier||null};
 }).filter(Boolean)
}

async function museum(generalQuery){const providerSignal=S.searchController?.signal;const request=(url,ms)=>fetchJSON(url,ms,providerSignal);if(window.VitruviaData)await window.VitruviaData.defer(()=>null,{signal:providerSignal,delay:180});
 const params=new URLSearchParams({q:generalQuery,hasImages:"true"});
 const d=await request("https://collectionapi.metmuseum.org/public/collection/v1/search?"+params,12500);
 const ids=(d.objectIDs||[]).slice(0,3);
 const details=await Promise.allSettled(ids.map(id=>request("https://collectionapi.metmuseum.org/public/collection/v1/objects/"+id,9000)));
 return details.filter(x=>x.status==="fulfilled").map((x,i)=>{const o=x.value;return {type:"museum",title:o.title||"Objeto de museo",author:[o.artistDisplayName,o.objectDate].filter(Boolean).join(" · "),excerpt:[o.culture,o.period,o.medium,o.department].filter(Boolean).join(" · "),meta:"Colección del Metropolitan Museum of Art",rating:29-i+culturalWeight(o.title,o.department),link:o.objectURL||"https://www.metmuseum.org",source:"The Met",year:o.objectBeginDate||null,recordKind:"museum-object",image:o.primaryImageSmall||o.primaryImage||null,imageRights:o.objectURL||"https://www.metmuseum.org",imageCredit:"The Metropolitan Museum of Art · verificar licencia de la obra",imageKind:"artwork"}});
}

/* Distinción académica: resultados de revistas y ciencias no se presentan como texto íntegro salvo enlace de acceso. */
async function crossref(generalQuery){const providerSignal=S.searchController?.signal;const request=(url,ms)=>fetchJSON(url,ms,providerSignal);if(window.VitruviaData)await window.VitruviaData.defer(()=>null,{signal:providerSignal,delay:180});
 const params=new URLSearchParams({query:generalQuery,rows:"12",select:"DOI,title,author,published,issued,type,publisher,URL,container-title,volume,issue,page"});
 const d=await request("https://api.crossref.org/works?"+params,12000);
 const items=d.message?.items||[];
 return items.filter(x=>x.DOI&&Array.isArray(x.title)&&x.title[0]).map((x,i)=>{
  const date=(x.published?.["date-parts"]||x.issued?.["date-parts"]||[])[0]||[];
  const author=(x.author||[]).slice(0,2).map(y=>[y.given,y.family].filter(Boolean).join(" ")).join(", ");
  return {type:"article",title:x.title[0],author:author||x.publisher||"",excerpt:[x["container-title"]?.[0],date[0],x.type].filter(Boolean).join(" · ")+" · Registro bibliográfico con DOI: "+x.DOI,
   meta:"Crossref · DOI verificado en el registro · acceso al texto según editor",rating:26-i+culturalWeight(x.title[0],x["container-title"]?.[0]||""),
   link:"https://doi.org/"+encodeURIComponent(x.DOI),source:"Crossref",year:date[0]||null,publisher:x.publisher||"",journal:x["container-title"]?.[0]||"",volume:x.volume||"",issue:x.issue||"",pages:x.page||"",doi:x.DOI,recordKind:x.type||"journal-article"};
 })
}
/* OpenAlex: índice abierto de obras académicas (CORS abierto, sin clave). */
async function openAlex(generalQuery){const providerSignal=S.searchController?.signal;const request=(url,ms)=>fetchJSON(url,ms,providerSignal);if(window.VitruviaData)await window.VitruviaData.defer(()=>null,{signal:providerSignal,delay:180});
 const params=new URLSearchParams({search:generalQuery,"per-page":"10",select:"id,doi,title,publication_year,authorships,primary_location,type,open_access,cited_by_count"});
 const d=await request("https://api.openalex.org/works?"+params,12000);
 return (d.results||[]).filter(x=>x.title).map((x,i)=>{
  const author=(x.authorships||[]).slice(0,2).map(a=>a.author?.display_name).filter(Boolean).join(", ");
  const venue=x.primary_location?.source?.display_name||"";
  const oa=x.open_access?.is_oa?" · acceso abierto":"";
  return {type:"article",title:x.title,author,excerpt:[venue,x.publication_year,x.type].filter(Boolean).join(" · ")+(x.cited_by_count?" · citado "+x.cited_by_count+" veces":"")+oa,
   meta:"OpenAlex · índice académico abierto"+(x.doi?" · DOI":""),rating:24-i+culturalWeight(x.title,venue),
   link:x.doi||x.open_access?.oa_url||x.id,source:"OpenAlex",year:x.publication_year||null,cited:x.cited_by_count||0,journal:venue,doi:(x.doi||"").replace(/^https:\/\/doi.org\//,""),recordKind:x.type||"article"};
 });
}
/* Getty AAT: término normalizado del tesauro de arte y arquitectura (SPARQL público). */
async function gettyAat(generalQuery){const providerSignal=S.searchController?.signal;const request=(url,ms)=>fetchJSON(url,ms,providerSignal);if(window.VitruviaData)await window.VitruviaData.defer(()=>null,{signal:providerSignal,delay:180});
 const term=String(generalQuery||"").trim().replace(/["\\]/g,"");if(!term||term.split(/\s+/).length>4)return[];
 const sparql=`select ?s ?label ?scope where { ?s a skos:Concept; skos:inScheme aat: ; luc:term "${term}"; gvp:prefLabelGVP/xl:literalForm ?label . optional { ?s skos:scopeNote/rdf:value ?scope . filter(lang(?scope)="en") } } limit 5`;
 const d=await request("https://vocab.getty.edu/sparql.json?"+new URLSearchParams({query:sparql}),9000);
 return (d.results?.bindings||[]).map((b,i)=>({type:"topic",title:b.label?.value||term,author:"Getty Art & Architecture Thesaurus",
  excerpt:(b.scope?.value||"Término normalizado del tesauro AAT.").slice(0,320),meta:"GETTY AAT · VOCABULARIO CONTROLADO (ODC-By)",rating:40-i,
  link:b.s?.value||"https://www.getty.edu/research/tools/vocabularies/aat/",source:"Getty AAT"}));
}
async function europePmc(generalQuery){const providerSignal=S.searchController?.signal;const request=(url,ms)=>fetchJSON(url,ms,providerSignal);if(window.VitruviaData)await window.VitruviaData.defer(()=>null,{signal:providerSignal,delay:180});
 const params=new URLSearchParams({query:generalQuery,format:"json",pageSize:"6",resultType:"core"});
 const d=await request("https://www.ebi.ac.uk/europepmc/webservices/rest/search?"+params,12000);
 return (d.resultList?.result||[]).filter(x=>x.title&&(x.pmid||x.pmcid||x.doi)).map((x,i)=>{
  const journal=x.journalTitle||"",isOpen=x.isOpenAccess==="Y"||x.isOpenAccess===true;
  const link=x.pmcid?"https://europepmc.org/articles/"+encodeURIComponent(x.pmcid):
    x.pmid?"https://europepmc.org/article/MED/"+encodeURIComponent(x.pmid):
    "https://doi.org/"+encodeURIComponent(x.doi);
  return {type:"article",title:x.title,author:x.authorString||"",excerpt:[x.pubYear,journal,x.journalInfo?.journalIssueId].filter(Boolean).join(" · ")+". "+brief(x.abstractText||"",180),
   meta:"Europe PMC · "+(isOpen?"acceso abierto indicado por el proveedor":"comprobar acceso al artículo"),rating:28-i+culturalWeight(x.title,x.abstractText||""),
   link,source:"Europe PMC",year:x.pubYear||null,journal:x.journalTitle||"",doi:x.doi||"",recordKind:"journal-article"}
 })
}
/* Editorial featured column: matches the sourced textual entries; no image/book cover. */
const originalFeature={
 title:"Codex Harleianus",description:"Harley MS 2767. Testimonio carolingio de De architectura, conservado en la British Library.",
 link:"codex-h-folios-local.html?folio=f.1r",credit:"British Library · Harley MS 2767 · 341 fotografías en la biblioteca local",label:"DESTACADO · BIBLIOTECA VITRVVIVS"
};
function highlightFeatured(term){
 document.querySelectorAll(".featured-reading-item").forEach(a=>{
  const t=norm(term||""),v=norm(a.dataset.featureTerm||"");
  a.classList.toggle("is-current",!!t&&!!v&&(t.includes(v)||v.includes(t)));
 });
}
function restoreFeature(){
 S.featureWeight=-Infinity;
 $("featured-label").textContent=originalFeature.label;
 $("featured-title").textContent=originalFeature.title;
 $("featured-description").textContent=originalFeature.description;
 $("featured-link").textContent="Consultar el manuscrito ›";
 $("featured-link").href=originalFeature.link;
 $("featured-credit").textContent=originalFeature.credit;
 highlightFeatured("");
}
function allowedFeaturedImage(){return false}
/* Relevancia del «Destacado»: el artículo debe cubrir el tema de la consulta, no una sola palabra.
   Las palabras de tipo («libros de», «obras de», «banda de música», «book», «band»…) son pistas, no
   el tema; las palabras partidas por error («radio head») se comparan también unidas. */
const FEATURE_STOP=new Set("de del la las el los lo un una unos unas y e o u en a al con por para sobre que the of and or a an in on for to by with le les des du et au aux dans sur pour par une un der die das und von zu im mit den dem".split(" "));
const FEATURE_TYPE=new Set("libro libros obra obras book books work works livre livres oeuvre oeuvres buch bucher werk werke texto textos text texts escrito escritos tratado tratados banda bandas band bands grupo grupos group groups musica music musique musik musical cancion canciones song songs album albums disco discos pelicula peliculas film films movie movies serie series autor autores author authors biografia biography vida life historia history imagen imagenes image images foto fotos photo photos pintura pinturas painting cuadro edificio building ciudad city pueblo politico politica político política militar general libertador libertadora emperor emperador emperatriz santo santa saint military politician politicos politicos president presidente estadista statesman revolucionario revolutionary".split(" "));
function featureTokens(q){const all=norm(q).replace(/\./g," ").split(/\s+/).filter(t=>t&&!FEATURE_STOP.has(t));const core=all.filter(t=>!FEATURE_TYPE.has(t));return{core:core.length?core:all,typed:all.length!==core.length}}
function featureCoverage(core,title,excerpt){
 const T=norm(title),X=norm(excerpt),Tc=T.replace(/\s+/g,""),Xc=X.replace(/\s+/g,"");let cov=0,inTitle=0;const done=new Set();
 for(let i=0;i<core.length;i++){if(done.has(i))continue;const t=core[i],j=core[i+1];
  if(j&&Tc.includes(t+j)&&!T.split(" ").includes(t)){done.add(i);done.add(i+1);cov+=2;inTitle+=2;continue}
  // Tolerancia de género y número: «dorica» = «dórico», «libros» = «libro» (raíz común de 4+ letras).
  const stem=t.length>=5?t.slice(0,Math.max(4,t.length-2)):null;const has=(S_,W)=>t.length<3?W.includes(t):(S_.includes(t)||(stem&&W.some(w=>w.startsWith(stem)&&Math.abs(w.length-t.length)<=3)));
  const inT=has(T,T.split(" ")),inX=has(X,X.split(" "));
  if(inT||inX){cov++;if(inT)inTitle++}}
 return{ratio:core.length?cov/core.length:0,inTitle}
}
let featureCurrent="";
function considerFeatured(rows,query,fromFallback=false){
 const q=norm(query||"");if(!q)return;if(!fromFallback)featureCurrent=q;
 const {core}=featureTokens(query);const tokens=core.filter(t=>t.length>=3);
 // The best Wikidata-resolved identity must replace a text-search headline
 // in the featured slot, even if the latter arrived first.
 if(S.identifiedSubject?.wikidataId){
  const resolvedHit=(rows||[]).find(r=>r.preferredWiki&&r.wikidataId===S.identifiedSubject.wikidataId);
  if(resolvedHit){const authoritativeWeight=10000;if(authoritativeWeight>(S.featureWeight??-Infinity))applyFeatured(resolvedHit,authoritativeWeight,query,q);return;}
 }

 // En consultas con forma de nombre, los artículos que devuelve la búsqueda
 // textual de Wikipedia no bastan para acreditar la identidad. Solo la entidad
 // resuelta por Wikidata/Wikipedia (preferredWiki) puede ser la ficha destacada.
 const nameLike=core.length>=1&&core.length<=5&&
  !/\\b(que|como|cuando|donde|porque|why|what|how|where|historia de|history of)\\b/i.test(q);
 const picks=(rows||[]).filter(r=>r.link&&r.title&&
  !(nameLike&&r.type!=="manuscript"&&!(r.preferredWiki&&r.wikidataId))&&
  (!window.VitruviaContextGuard||window.VitruviaContextGuard.allows(r,query,S.identifiedSubject))).map(r=>{
  const title=norm(r.title),exact=title===q||title===core.join(" ")||title.replace(/\s+/g,"")===core.join("");
  const {ratio,inTitle}=featureCoverage(core,r.title,r.excerpt||"");
  // A book or article with the person's name before a subtitle is not the person.
  if(r.type==="wikipedia"&&!exact&&/\s:\s/.test(r.title))return {row:r,weight:-100,covered:false};
  // Wikipedia describes the subject; a same-titled Open Library book is NOT the subject.
  const originBoost=r.type==="wikipedia"?180:r.type==="manuscript"?90:r.type==="passage"?35:
    r.type==="openlibrary"?-180:r.type==="article"?-45:r.type==="museum"?-35:0;
  // Una institución, un monumento o una obra que lleva el nombre consultado
  // no debe desplazar al individuo acreditado cuando el usuario busca solo el nombre.
  // Las consultas explícitas ("Liceo Militar General San Martín") siguen ganando por título exacto.
  const titleTokens=title.split(" ").filter(Boolean);
  const genericNamedEntity=/\\b(liceo|escuela|colegio|universidad|instituto|hospital|aeropuerto|estacion|estadio|avenida|calle|plaza|museo|biblioteca|teatro|monumento|school|college|university|airport|museum|hospital|street|square)\\b/;
  const nameOnlyQuery=core.length>=2&&core.length<=4&&!FEATURE_TYPE.has(core[0]);
  const namedAfterPenalty=!exact&&nameOnlyQuery&&genericNamedEntity.test(title)?-180:0;
  const verifiedHumanBoost=r.entityKind==="person"&&r.wikidataId?450:0;
  const primary=primaryAcademicSubject(query);
  const academicPriority=primary&&[primary.title,primary.entityCanonical,...(primary.aliases||[])].filter(Boolean).map(norm).includes(title)?2500:0;
  const authorityBoost=r.preferredWiki&&r.wikidataId?300:0;
  const extraTitlePenalty=!exact&&nameOnlyQuery?Math.min(60,Math.max(0,titleTokens.length-core.length)*8):0;
  const weight=(exact?160:0)+60*ratio+(inTitle?40*Math.min(1,inTitle/Math.max(1,core.length)):0)+(title.includes(q)&&q.length>2?70:0)+originBoost+namedAfterPenalty+verifiedHumanBoost+authorityBoost+academicPriority-extraTitlePenalty;
  // Cobertura mínima: con varias palabras de tema, al menos tres cuartas partes deben estar en el
  // artículo y alguna en su título; con una sola, debe estar en el título.
  const covered=exact||(core.length<=1?inTitle>=1:(ratio>=0.75&&inTitle>=1));
  return {row:r,weight,covered}
 // El Destacado presenta una entidad (artículo enciclopédico, entidad de Wikidata, códice, pasaje o página del
 // sitio); los libros, artículos y objetos de museo tienen sus propias listas de resultados.
 }).filter(x=>x.covered&&x.weight>=95&&!FEATURE_NOT_ENTITY.has(x.row.type)).sort((a,b)=>b.weight-a.weight);
 if(!picks.length&&!nameLike)featureJoinedFallback(query,core);
 if(!picks.length||picks[0].weight<=(S.featureWeight??-Infinity))return;
 // Lo que no es Wikipedia espera un momento: si llega el artículo de la entidad, gana sin parpadeo.
 if(picks[0].row.type!=="wikipedia"&&picks[0].weight<300&&!fromFallback){const best=picks[0],key=featureCurrent;setTimeout(()=>{if(featureCurrent===key&&best.weight>(S.featureWeight??-Infinity))applyFeatured(best.row,best.weight,query,q)},2500);return}
 applyFeatured(picks[0].row,picks[0].weight,query,q);
}
const FEATURE_NOT_ENTITY=new Set(["openlibrary","googlebook","article","museum","crossref","openalex","book","journal"]);
function applyFeatured(row,weight,query,q){
 S.featureWeight=weight;
 $("featured-label").textContent=row.type==="wikipedia"?"DESTACADO · WIKIPEDIA":row.type==="manuscript"?"DESTACADO · MANUSCRITO":"DESTACADO · DOCUMENTACIÓN";
 $("featured-title").textContent=row.title;
 $("featured-description").textContent=brief(row.excerpt||row.meta||"",230);
 $("featured-link").href=row.link;
 $("featured-link").textContent=row.type==="wikipedia"?"Leer el artículo ›":"Consultar la fuente ›";
 $("featured-credit").textContent=[row.source||row.author,row.meta].filter(Boolean).join(" · ").slice(0,200);
 highlightFeatured(q);
 window.dispatchEvent(new CustomEvent("vitruvia:featured-result",{detail:{query,row}}));
}

/* Si nada cubre la consulta: (1) palabras que, unidas, forman un nombre («radio head» → Radiohead), consultadas
   por su forma unida y aceptadas solo con título idéntico; (2) la sugerencia ortográfica de Wikipedia
   («arquiedes» → Arquímedes), aceptada solo si el artículo sugerido cubre la palabra corregida. */
const featureJoinTried=new Set();
async function featureJoinedFallback(query,core){
 const key=norm(query);if(featureJoinTried.has(key))return;featureJoinTried.add(key);
 for(let i=0;i<core.length-1;i++){const joined=core[i]+core[i+1];if(core[i].length<3||core[i+1].length<3||joined.length>16)continue;
  try{const rows=await wiki(joined,S.lang);if(featureCurrent!==key)return;const hit=rows.find(r=>norm(r.title).replace(/\s+/g,"")===joined||norm(r.title).replace(/\s+/g,"").startsWith(joined+" ")||norm(r.title).split(" (")[0].replace(/\s+/g,"")===joined);
   if(hit){considerFeatured([hit],hit.title,true);return}}catch{}}
 if(featureCurrent!==key)return;
 // Sugerencia ortográfica de Wikipedia (CirrusSearch «Did you mean»).
 try{const lang=["es","en","fr"].includes(S.lang)?S.lang:"es";
  const d=await fetchJSON("https://"+lang+".wikipedia.org/w/api.php?"+new URLSearchParams({action:"query",list:"search",srsearch:query,srinfo:"suggestion",srlimit:"1",format:"json",origin:"*"}),6000);
  const sug=d?.query?.searchinfo?.suggestion;if(!sug||norm(sug)===key||featureCurrent!==key)return;
  const rows=await wiki(sug,lang);if(featureCurrent!==key)return;const sc=featureTokens(sug).core;
  const hit=rows.find(r=>{const c=featureCoverage(sc,r.title,r.excerpt||"");return c.inTitle>=1&&c.ratio>=0.75});
  if(hit){hit.meta=(hit.meta?hit.meta+" · ":"")+"Búsqueda corregida: «"+sug+"»";considerFeatured([hit],sug,true)}}catch{}
}
/* Iconografía de autoridad para casos históricos homónimos.
   No convertir una semejanza de nombre en identidad del personaje. */
async function curatedHistoricalImage(query){
 const q=norm(query);
 let target=null;
 if(/\b(pitagoras|pythagoras)\b/.test(q)&&!/\b(regio|rhegium|reggio)\b/.test(q)){
  target={name:"Pythagoras Bust Vatican Museum.jpg",title:"Pitágoras de Samos",
   description:"Busto tradicionalmente identificado con Pitágoras, conservado en los Museos Vaticanos. Representación posterior: no es un retrato contemporáneo del filósofo."};
 }else if(/\b(vitruvio|vitruvius|vitruve)\b/.test(q)&&!/\b(hombre|man|leonardo)\b/.test(q)){
  target={name:"Vitruvius, Florence, Plut. 30.10.jpg",title:"Vitruvio · manuscrito histórico",
   description:"Folio ilustrado de De architectura, Florencia, Biblioteca Medicea Laurenziana, Plut. 30.10. Testimonio histórico, no retrato contemporáneo de Vitruvio."};
 }
 if(!target)return {name:"Iconografía histórica",rows:[]};
 const p=new URLSearchParams({action:"query",prop:"imageinfo",titles:"File:"+target.name,iiprop:"url|extmetadata",iiurlwidth:"720",iilimit:"1",format:"json",origin:"*"});
 const d=await fetchJSON("https://commons.wikimedia.org/w/api.php?"+p,12000);
 const page=Object.values(d.query?.pages||{})[0],info=page?.imageinfo?.[0];
 const image=info?.thumburl||info?.url;
 if(!allowedFeaturedImage(image))throw Error("La fotografía patrimonial no está disponible");
 const pageLink=info.descriptionurl||"https://commons.wikimedia.org/wiki/File:"+encodeURIComponent(target.name.replace(/ /g,"_"));
 const license=htmlText(info.extmetadata?.LicenseShortName?.value||"licencia en ficha institucional");
 const record={type:"wikipedia",title:target.title,author:"Wikimedia Commons",excerpt:target.description,
  meta:"Iconografía histórica identificada por objeto e institución",
  rating:2200,link:pageLink,image,imageRights:pageLink,
  imageCredit:"Wikimedia Commons · "+license+" · consultar autor y ficha",imageKind:"documentary",source:"FONDO ICONOGRÁFICO"};
 return {name:"Iconografía histórica · autor y obra identificados",rows:[],featured:record};
}

function bindAcademia(){
 for(const b of document.querySelectorAll("button.academic-pill[data-domain]")){
  b.addEventListener("click",()=>{
   const raw=$("query").value.trim();
   const query=raw||"Vitruvius architecture history art";
   const domain=b.dataset.domain;
   if(!/^[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(domain))return;
   const url="https://www.google.com/search?"+new URLSearchParams({q:"site:"+domain+" "+query});
   const popup=window.open(url,"_blank","noopener,noreferrer");
   const hint=$("academic-hint");if(hint)hint.textContent="Consulta externa: "+query+" · "+domain+". Los resultados se abren en la universidad o repositorio elegido.";
  })
 }
}
function makeLink(label,url){const a=anchor(label,url);return a}
function matchVariants(q){
 const stop=new Set(["para","como","donde","cuando","sobre","entre","desde","hasta","with","from","where","what","which","the","and","los","las","del","una","unos","unas","que","por","con","dans","pour","les","des"]);
 const terms=String(q||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(w=>w.length>=3&&!stop.has(w));
 const expanded=new Set(terms);
 for(const w of terms){
  if(w.length>=7){const stem=w.replace(/(ciones|cion|mente|idades|idad|ismos|ismo|istas|ista|icos|icas|ico|ica|orum|arum|ibus|ium|iones|eans|ean|iens|ien|ales|ales|ales|es|os|as|us|um|is|ae|am|em|en|s)$/,"");if(stem.length>=5&&stem.length>=w.length-5)expanded.add(stem)}
  if(/^pitagor|^pythagor/.test(w)){expanded.add("pitagor");expanded.add("pythagor")}
 }
 return [...expanded].slice(0,18)
}
function markTerms(root,query){
 const words=matchVariants(query);
 if(!words.length)return;
 const normText=x=>String(x).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
 const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
 const nodes=[];while(walker.nextNode()){const n=walker.currentNode;if(n.parentElement?.closest("a,button,mark,script,style"))continue;if(n.textContent.trim())nodes.push(n)}
 for(const n of nodes){const original=n.textContent,normalized=normText(original);let hits=[];
 for(const term of words){let from=0,i;while((i=normalized.indexOf(term,from))!==-1){hits.push([i,i+term.length]);from=i+term.length;if(hits.length>100)break}}
 if(!hits.length)continue;hits.sort((x,y)=>x[0]-y[0]);const frag=document.createDocumentFragment();let end=0;
 for(const [start,stop] of hits){if(start<end)continue;if(start>end)frag.append(document.createTextNode(original.slice(end,start)));const m=document.createElement("mark");m.className="query-hit";m.textContent=original.slice(start,stop);frag.append(m);end=stop}
 if(end<original.length)frag.append(document.createTextNode(original.slice(end)));n.replaceWith(frag);
 }
}
function renderCard(d){
 const card=node("article","result-card"+(d.primaryWitness?" primary-codex-card":"")+(d.historicalEdition?" historical-edition-card":"")),head=node("div","result-head"),title=node("div");
 if(typeof d.image==="string"&&/^(?:https:\/\/|images\/)/.test(d.image)){
  const imageLink=makeLink("",d.imageRights||d.link);
  if(imageLink){
   imageLink.className="result-thumbnail";imageLink.title=d.imageCredit||d.title;
   const image=node("img");image.src=d.image;image.alt=d.title;image.loading="lazy";image.decoding="async";
   image.addEventListener("error",()=>imageLink.remove());imageLink.append(image);card.append(imageLink);
  }
 }
 if(d.primaryWitness){card.setAttribute("aria-label","Testimonio manuscrito destacado: "+d.title);title.append(node("span","primary-codex-label",d.primaryLabel||"Testimonio principal"))}
 const kindLabels={manuscript:"CÓDICE · TESTIMONIO MANUSCRITO",apparatus:"APARATO CRÍTICO · EDICIONES DE DIEGO KURILO",authority:"FUENTE OFICIAL · AUTORIDAD ACTUAL",fragment:"PAPIRO · TESTIMONIO FRAGMENTARIO",university:"UNIVERSIDAD · INVESTIGACIÓN",scholar:"INVESTIGADOR · ESTUDIOS ESPECIALIZADOS"};
 // Nivel de evidencia: qué clase de fuente es, para que el lector pondere el resultado.
 const documented=window.VitruviaEvidence?.classify(d);
 const evidenceLabel=window.VitruviaEvidence?.label(d,S.lang)||"fuente enlazada";
 title.append(node("span","kind",(T()[d.type]||kindLabels[d.type]||d.type.toUpperCase())+" · "+evidenceLabel.toUpperCase()),node("h3",null,d.title));head.append(title);card.append(head);
 const evidenceClass=academicEvidenceClass(d);
 card.dataset.academicEvidence=evidenceClass;
 if(evidenceClass==="research-record")card.append(node("div","meta-line",S.lang==="en"?"Bibliographic research record · peer review and full text not independently verified":S.lang==="fr"?"Notice bibliographique de recherche · évaluation par les pairs et texte intégral non vérifiés":"Registro bibliográfico de investigación · arbitraje y texto íntegro no verificados"));
 card.dataset.evidence=documented?.key||"source";
 card._vitruviaRecord=d;card.dataset.year=d.year||"";card.dataset.cited=d.cited||0;
 if(d.author)card.append(node("div","author",d.author));
 if(d.excerpt)card.append(node("p",null,d.excerpt));
 if(d.type==="passage"&&d.latin&&d.translation){
  const bilingual=node("div","passage-bilingual");
  const latin=node("p","passage-latin",d.latin.slice(0,700));
  const translation=node("p","passage-translation",d.translation.slice(0,700));
  latin.lang="la";translation.lang=d.translationLanguage||"es";
  const languageName=({es:"CASTELLANO",en:"ENGLISH",fr:"FRANÇAIS"})[d.translationLanguage]||"EDICIÓN";
  bilingual.append(node("div","passage-language","LATÍN"),latin,
    node("div","passage-language","TRADUCCIÓN EDITORIAL · "+languageName),translation);
  card.append(bilingual);
  // Display the real edition and language; the original and editorial
  // translation remain visible. Machine translation is only an optional aid.
  window.VitruviaInlineTranslation?.attach(latin,{
   sourceLanguage:"la",originalText:d.latin.slice(0,1200),
   referenceLanguage:d.translationLanguage,referenceText:d.translation,
   referenceLabel:"Traducción de la edición "+(d.edition||"documentada")+" · locus "+(d.locus||"")
  });
 }
 if(d.aiEvidence){card.classList.add("ai-evidence-card");card.append(node("div","ai-evidence-label",d.aiSemantic?"Reranking neuronal + texto documentado":"BM25 · recuperación textual calibrada"))}
 if(d.meta)card.append(node("div","meta-line",d.meta));
 if(window.VitruviaOpticalReader&&d.imageRights&&typeof d.image==="string"&&/^(?:https:\/\/|images\/)/.test(d.image)&&
   (d.type==="fragment"||d.recordKind==="papyrus"||d.type==="museum"&&/\b(?:papyrus|papiro|papyrusfragment|papiri)\b/i.test(d.title||""))){
  const reader=node("details","vitruvia-papyrus-optical");
  reader.append(node("summary",null,S.lang==="en"?"Examine documented image · optical reader":S.lang==="fr"?"Examiner l’image documentée · lecteur optique":"Examinar imagen documentada · lupa y contraste"));
  reader.addEventListener("toggle",()=>{
   if(!reader.open||reader.dataset.mounted)return;
   reader.dataset.mounted="1";
   const toolbar=node("div"),stage=node("div"),image=node("img");
   stage.style.cssText="max-height:65vh;min-height:180px;overflow:auto;border:1px solid #777";
   image.alt=d.title;image.style.display="block";image.src=d.image;
   const source=makeLink(S.lang==="en"?"Original source and image rights":S.lang==="fr"?"Source originale et droits de l’image":"Fuente original y derechos de imagen",d.imageRights);
   stage.append(image);reader.append(toolbar,stage);
   if(source)reader.append(source);
   reader.append(node("p","meta-line","Vista previa de la imagen disponible; la ampliación no aumenta su resolución original."));
   window.VitruviaOpticalReader.attach(stage,image,toolbar);
  });card.append(reader);
 }
 const acts=node("div","actions");
 if(d.type==="book"&&d.localReader&&window.VitruviaClassicsViewer){
  const open=node("button","classics-local-open",S.lang==="en"?"Read original text here":S.lang==="fr"?"Lire le texte original ici":"Leer texto original aquí");
  open.type="button";open.addEventListener("click",()=>window.VitruviaClassicsViewer.open(d.localReader,d.author+" · "+d.title));
  acts.append(open);
 }
 if(d.type==="manuscript"&&d.localViewer){
  const open=node("button","codex-local-open",S.lang==="en"?"Read codex here · "+d.localFolioCount+" images":S.lang==="fr"?"Lire le codex ici · "+d.localFolioCount+" images":"Leer códice aquí · "+d.localFolioCount+" imágenes");
  open.dataset.viewerUrl=d.localViewer;
  open.type="button";open.addEventListener("click",async()=>{
   open.disabled=true;open.setAttribute("aria-busy","true");
   try{if(!window.VitruviaLocalManuscripts)await window.VitruviaFeatures?.load("reader");open.dataset.readerState=window.VitruviaLocalManuscripts?.open(d.localViewer,d.title)?"open":"unavailable"}
   finally{open.disabled=false;open.removeAttribute("aria-busy")}
  });
  acts.append(open);
 }
 if(d.type==="manuscript"&&(d.codexViewer||d.viewerUrl)){
  const label=d.localViewer?(S.lang==="en"?"Open full folio reader":S.lang==="fr"?"Ouvrir le lecteur de folios":"Abrir lector completo folio a folio"):
   (d.archiveDiscovery&&!d.codexViewer?"Consultar ficha del manuscrito":"Ver códice");
  const viewer=makeLink(label,d.codexViewer||d.viewerUrl);
  if(viewer){viewer.classList.add("codex-viewer-button");if(d.primaryWitness)viewer.classList.add("primary-codex-viewer");acts.append(viewer)}
 }
 const parallel=window.VitruviaReaderLinks?.parallelUrl(d.link,location.href,d.language,d.sourcePath);
 if(parallel){const a=makeLink(S.lang==="en"?"Read original and translation":S.lang==="fr"?"Lire original et traduction":"Leer original y traducción",parallel);if(a)acts.append(a)}
 if(d.link){const a=makeLink(d.type==="book"&&!d.readable?(S.lang==="en"?"Open bibliographic record":S.lang==="fr"?"Consulter la notice bibliographique":"Consultar ficha bibliográfica"):d.type==="passage"||d.type==="book"||d.type==="manuscript"||d.type==="edition"?T().read:d.type==="section"?T().document:T().source,d.link);if(a)acts.append(a)}
 if(Array.isArray(d.links)){for(const extra of d.links.slice(0,3)){const a=makeLink(extra.label,extra.url);if(a)acts.append(a)}}
 // Los resultados de fuentes clásicas enlazan las tres vías de consulta.
 // Se conserva el locus en el vínculo original al lector, sin inventar alineación.
 if(d.kind==="classic-text"&&/^[a-z0-9-]+$/.test(String(d.workId||""))){
  let term=typeof d.matchedTerm==="string"?d.matchedTerm:"";
  if(!term){try{term=new URL(d.link,location.href).searchParams.get("q")||""}catch{}}
  term=term.trim();
  const bibliography="bibliotheca-graeca-latina.html?"+new URLSearchParams({
   work:d.workId,...(term?{q:term}:{})
  });
  const b=makeLink(S.lang==="en"?"Search in Bibliotheca":S.lang==="fr"?"Chercher dans Bibliotheca":"Buscar en Bibliotheca",bibliography);
  if(b)acts.append(b);
  if(term){
   const lexicon="vitruvia-lexicon.html?"+new URLSearchParams({q:term,mode:"palabra"});
   const l=makeLink(S.lang==="en"?"Study in Lexicon":S.lang==="fr"?"Étudier dans Lexicon":"Estudiar en Lexicon",lexicon);
   if(l)acts.append(l);
  }
 }
 if(d.type==="book"&&d.workId){
  const work=S.works.find(w=>w.id===d.workId);
  const originalLang=work?.language;
  const hasLocalOriginal=work&&["la","grc"].includes(originalLang)&&(
   /^data\/classics-corpus\/[a-z0-9-]+\.json$/i.test(work.corpusFiles?.[originalLang]||"")||
   /^(?:corpus|documents)\/[a-z0-9/_-]+\.html$/i.test(work.localHtml||"")||
   (work.localVersions||[]).some(v=>v.language===originalLang&&v.kind!=="translation"&&/^(?:corpus|documents)\/[a-z0-9/_-]+\.html$/i.test(v.path||"")));
  if(hasLocalOriginal){
   const parallelReader="classics-simple-parallel.html?"+new URLSearchParams({work:work.id,left:originalLang,right:"en"});
   const label=S.lang==="en"?"Read original and translation · Bibliotheca":S.lang==="fr"?"Lire original et traduction · Bibliotheca":"Leer original y traducción · Bibliotheca";
   const a=makeLink(S.lang==="en"?"Simplified bilingual reader":S.lang==="fr"?"Lecteur bilingue simplifié":"Visor simplificado bilingüe",parallelReader);if(a){a.classList.add("primary-codex-viewer");acts.prepend(a)}
   const academicReader="classics-text-reader.html?"+new URLSearchParams({work:work.id,lang:originalLang,to:"en"});
   const academic=makeLink(S.lang==="en"?"Academic reader":S.lang==="fr"?"Lecteur académique":"Visor académico",academicReader);if(academic){academic.classList.add("primary-codex-viewer");acts.prepend(academic)}
  }
  const corpus=work?.corpusFiles?.[work.language];
  if(corpus&&/^data\/classics-corpus\/[a-z0-9-]+\.json$/i.test(corpus)){
   const reader="classics-text-reader.html?"+new URLSearchParams({work:work.id,lang:work.language});
   const label=work.language==="grc"?"Leer texto griego indexado":work.language==="la"?"Leer texto latino indexado":"Leer texto original indexado";
   const a=makeLink(label,reader);if(a)acts.append(a);
  }
  const oldest=earliestSourceFor(d.workId);
  if(oldest){const a=makeLink(oldest.label,oldest.url);if(a)acts.append(a)}
 }
 if(d.type==="passage"){
  const word=$("query")?.value.trim()||"";
  if(/^[\p{L}\p{M}]{2,40}$/u.test(word)){
   const lex=makeLink(S.lang==="en"?"Analyze word in Lexicon":S.lang==="fr"?"Analyser dans Lexicon":"Analizar palabra en Lexicon","vitruvia-lexicon.html?"+new URLSearchParams({q:word,mode:"palabra"}));
   if(lex)acts.append(lex);
  }
  if(d.workId==="vitruvius"&&/^\d{1,2}\.(?:praef\.)?\d{1,3}(?:\.\d{1,3})?$/.test(String(d.locus||""))){
   const evidence=makeLink(S.lang==="en"?"Check folio correspondence":S.lang==="fr"?"Vérifier la correspondance des folios":"Verificar correspondencia con folio","concordancia-folios.html?locus="+encodeURIComponent(d.locus));
   if(evidence)acts.append(evidence);
  }
 }
 if(d.type==="book"&&!d.link)acts.append(node("span","disabled",T().unpublished));
 if(d.pdf){const a=makeLink(T().pdf,d.pdf);if(a)acts.append(a)}
 if(d.citationText&&navigator.clipboard?.writeText){
  const copy=node("button","citation-copy",S.lang==="en"?"Copy citation":S.lang==="fr"?"Copier la référence":"Copiar cita");
  copy.type="button";copy.addEventListener("click",()=>{
   navigator.clipboard.writeText(d.citationText).then(()=>{
    copy.textContent=S.lang==="en"?"Citation copied":S.lang==="fr"?"Référence copiée":"Cita copiada";
   }).catch(()=>{copy.textContent=S.lang==="en"?"Unable to copy":S.lang==="fr"?"Copie impossible":"No se pudo copiar"});
  });acts.append(copy);
 }
 // Nueva acción en el MISMO grupo visual de enlaces: no modifica CSS ni disposición.
 const scholar=window.VitruviaScholarlyExport;
 if(!d.citationText&&scholar?.canCite(d)){
  const b=node("button","citation-copy",S.lang==="en"?"Cite · Chicago 18":S.lang==="fr"?"Citer · Chicago 18":"Citar · Chicago 18");
  b.type="button";b.title="Cita construida con los metadatos disponibles; no acredita colación manuscrita";
  b.addEventListener("click",()=>{
   const value=scholar.citation(d);if(!value)return;
   const original=b.textContent;
   if(navigator.clipboard?.writeText)navigator.clipboard.writeText(value).then(()=>{
    b.textContent=S.lang==="en"?"Citation copied":S.lang==="fr"?"Référence copiée":"Cita copiada";
    setTimeout(()=>b.textContent=original,1500);
   }).catch(()=>window.prompt("Copiar referencia bibliográfica:",value));
   else window.prompt("Copiar referencia bibliográfica:",value);
  });acts.append(b);
 }
 // Feedback is explicit, local and scoped to this query and source version.
 const learning=window.VitruviaAI;
 if(d.aiEvidence&&d.aiQuery&&d.sourcePath&&d.locus&&learning?.feedback&&!S.privateMode){
  const group=node("details","ai-feedback");
  const labels=S.lang==="en"?["Improve relevance · local memory","Relevant","Not relevant","Undo rating","Clear local AI memory","Saved in this browser","Session only","Rating removed"]:
   S.lang==="fr"?["Améliorer la pertinence · mémoire locale","Pertinent","Non pertinent","Annuler","Effacer la mémoire IA locale","Enregistré dans ce navigateur","Session uniquement","Évaluation annulée"]:
   ["Mejorar relevancia · memoria local","Pertinente","No pertinente","Deshacer valoración","Borrar memoria local de IA","Guardado en este navegador","Solo durante esta sesión","Valoración retirada"];
  group.append(node("summary",null,labels[0]));
  const controls=node("div","actions"),status=node("span","meta-line");
  status.setAttribute("role","status");
  const buttons=[];
  const refresh=()=>{
   const current=learning.feedbackState(d.aiQuery,d);
   for(const [b,v] of buttons)b.setAttribute("aria-pressed",String(current===v));
  };
  for(const [v,label] of [[1,labels[1]],[-1,labels[2]],[0,labels[3]]]){
   const b=node("button",null,label);b.type="button";buttons.push([b,v]);
   b.addEventListener("click",()=>{
    if(S.privateMode)return;
    const result=learning.feedback(d.aiQuery,d,v);
    if(result.accepted){status.textContent=v?(result.persisted?labels[5]:labels[6]):labels[7];refresh()}
   });
   controls.append(b);
  }
  const reset=node("button",null,labels[4]);reset.type="button";
  reset.addEventListener("click",()=>{
   if(window.confirm(labels[4]+"?")){learning.clearMemory();status.textContent=labels[7];refresh()}
  });controls.append(reset);
  group.append(controls,status);refresh();card.append(group);
 }
 card.append(acts);return card
}
function synthesize(rows){const box=$("answer");box.replaceChildren();
 // Documentary synthesis must not treat authority metadata or encyclopedic snippets as primary evidence.
 const evidence=rows.filter(r=>r.link&&r.excerpt&&(
  (r.type==="passage"&&r.locus&&r.edition&&r.excerpt.trim())||
  (r.type==="museum"&&r.source)
 )).slice(0,3);
 if(!evidence.length){box.hidden=true;return}
 box.hidden=false;box.append(node("h3",null,T().synthesis));
 for(const r of evidence){const p=node("p");const l=makeLink(r.title,r.link);if(l)p.append(l,document.createTextNode(": "));p.append(document.createTextNode(brief(r.excerpt,220)));box.append(p)}
 box.append(node("p","detail",T().detail))
}
/* Linguistic query normalization for external retrieval. Internal authority data keeps the original query. */
function topicQuery(q){
 let out=String(q||"").trim();
 const introductions=[
  /^(?:por\s+favor[\s,]*)?(?:busca(?:me)?|buscar|encontra(?:me)?|encontrar|investiga(?:me)?|investigar|explica(?:me)?|explicar|quisiera\s+informaci[oó]n\s+sobre|informaci[oó]n\s+sobre|quiero\s+saber\s+sobre|que\s+sabes\s+sobre|qué\s+sabes\s+sobre|h[aá]blame\s+de)\s+/i,
  /^(?:please\s+)?(?:search\s+for|find|tell\s+me\s+about|information\s+about|explain)\s+/i,
  /^(?:rechercher|chercher|informations?\s+sur|parlez[- ]moi\s+de)\s+/i
 ];
 for(const re of introductions)out=out.replace(re,"");
 out=out.replace(/^[\s:;,.!?]+|[\s:;,.!?]+$/g,"").trim();
 return out.length>=2?out:String(q||"").trim();
}
/* Entity-focused ranking for EVERY query, independent of any list of famous names.
   Full title and all query tokens outrank incidental text matches. */
function queryTokens(value){return [...new Set(words(value).filter(w=>w.length>=3))]}
/* Historical subject anchors: reference records, not images or unverified AI identities.
 * Exact/surname queries receive the canonical humanist subject first.
 * Other homonyms remain discoverable below the primary result.
 */
/* Onomasticon identities are the academic default for exact historical names.
 * This works for every indexed person, not just a small hand-written list.
 */
function onomasticonSubjectRows(query){
 const person=identifyHistoricalPerson(query);
 if(!person||!person.name)return [];
 const excerpt=person.summary||person.description||"Figura documentada en el Onomasticon Vitruvianum.";
 const loci=(person.loci||[]).slice(0,8);
 const link=loci.length?"bibliotheca-graeca-latina.html?work=vitruvius":"data/onomasticon-vitruvianum.json";
 return [{
  type:"section",title:person.name,author:"Onomasticon Vitruvianum · "+(person.period||"fuente académica"),
  excerpt:excerpt+(loci.length?" · Loci de referencia: "+loci.join(", "):""),
  meta:"PERSONA HISTÓRICA IDENTIFICADA · fuentes y loci documentados",
  rating:16000,link,source:"Vitruvius Digital Library · Onomasticon",
  entityKind:"person",entityHistorical:true,entityCanonical:person.name,
  aliases:[person.name,...(person.aliases||[]),...(person.latin_forms||[])],
  curatedAcademic:true,links:loci.length?[{label:"Consultar loci del tratado",url:link}]:[]
 }];
}
/* Textos asociados: la tradición y la autoría comprobada son categorías distintas.
 * Vínculos a registros reales, no se finge un texto original del filósofo.
 */
/* Scholarly author search across the complete 222-work catalogue.
   Exact author identity -> all catalogued works; passages only from hosted editions.
   Unverified OCR is explicitly labelled and is never treated as a critical text. */
function matchingAuthorWorks(query){
 const q=norm(topicQuery(query));
 if(q.length<3)return[];
 const people=S.people||[],named=people.find(p=>[p.name,...(p.aliases||[]),...(p.latin_forms||[])].some(a=>norm(a)===q));
 const names=new Set([q]);
 if(named)for(const n of [named.name,...(named.aliases||[]),...(named.latin_forms||[])])names.add(norm(n));
 return S.works.filter(w=>{
  const author=norm(w.author||"");
  if(!author)return false;
  return [...names].some(n=>n.length>=3&&(author===n||author.startsWith(n+" ")||author.endsWith(" "+n)||
   (n.length>=5&&n.split(" ").length===1&&author.split(" ").includes(n))));
 });
}
function authorCatalogueRows(query){
 const works=matchingAuthorWorks(query);
 return works.slice(0,80).map((w,i)=>({
  type:"book",title:(w.author||"Autor")+" · "+w.title,author:"Bibliotheca Graeca et Latina · obra catalogada",
  excerpt:w.localHtml||w.localVersions?.length||w.localReader?.verified?
   "Edición alojada en la biblioteca; consultar fuente y estado editorial en la ficha.":
   "Ficha bibliográfica del catálogo: consultar disponibilidad y estado de transcripción.",
  meta:"CATÁLOGO ACADÉMICO · "+(w.publicStatus||"verificar disponibilidad"),rating:14500-i,
  curatedAcademic:true,workId:w.id,link:libraryURL(w.id),
  links:(w.localVersions||[]).filter(v=>/^(?:corpus|documents)\/[a-z0-9/_-]+\.html$/i.test(v.path||"")).slice(0,4).map(v=>({
   label:v.label||("Lectura · "+v.language),url:v.path
  })),
  source:"Bibliotheca Graeca et Latina · catálogo editorial"
 }));
}
let authorRegistryTask=null;
async function hostedAuthorPassages(query){
 const works=matchingAuthorWorks(query);
 if(!works.length)return[];
 const ids=new Set(works.map(w=>w.id));
 if(!authorRegistryTask)authorRegistryTask=(window.VitruviaData?.json?
  window.VitruviaData.json("data/classics-corpus/search-registry.json"):
  fetch("data/classics-corpus/search-registry.json").then(r=>{if(!r.ok)throw Error("HTTP "+r.status);return r.json()}))
  .catch(e=>{authorRegistryTask=null;throw e});
 const reg=await authorRegistryTask;
 const entries=(reg.entries||[]).filter(e=>ids.has(e.workId)&&
   ["json-passages","html-text","structured-bilingual"].includes(e.format)).slice(0,12);
 // Bounded concurrent fetches; no excerpt is displayed without reading its source.
 const batches=[];
 for(let i=0;i<entries.length;i+=4)batches.push(entries.slice(i,i+4));
 const rows=[];
 for(const batch of batches){
  const found=await Promise.all(batch.map(async e=>{
   try{
    const validPath=/^(?:data\/(?:classics-corpus|structured)\/[a-z0-9_-]+\.json|corpus\/[a-z0-9-]+\.html)$/i.test(e.path||"");
    if(!validPath)return null;
    const res=await fetch(e.path);if(!res.ok)return null;
    let passage=null,attribution=e.sourceDescription||"Ver ficha bibliográfica";
    if(e.format==="html-text"){
     const doc=new DOMParser().parseFromString(await res.text(),"text/html");
     const main=doc.querySelector("main")||doc.body;
     const p=[...main.querySelectorAll("p")].find(node=>!node.closest("nav,header,footer,.provenance,.apparatus")&&node.textContent.trim().length>=90);if(!p)return null;
     const section=p.previousElementSibling?.id||main.querySelector("[id]")?.id||"";
     passage={text:p.textContent||"",locus:section};
     attribution=doc.querySelector(".provenance")?.textContent?.trim().slice(0,180)||attribution;
    }else{
     const d=await res.json(),raw=(d.passages||[]).find(p=>p&&
      ((e.format==="structured-bilingual"?
       (e.language==="la"?p.latin:p.translation):p.text)||"").trim());
     if(!raw)return null;
     passage={text:e.format==="structured-bilingual"?(e.language==="la"?raw.latin:raw.translation):raw.text,
      locus:raw.locus||""};
     attribution=d.attribution||d.source||d.edition||attribution;
    }
    if(!passage?.text?.trim())return null;
    let href=e.reader||e.path;
    if(e.format==="html-text"&&passage.locus)href+="#"+encodeURIComponent(passage.locus);
    else if(e.format!=="html-text")href+=(href.includes("?")?"&":"?")+"locus="+encodeURIComponent(passage.locus);
    return {type:"passage",title:e.author+" · "+e.title+" · "+(e.language||"").toUpperCase()+
     (passage.locus?" · "+passage.locus:""),
     author:"Pasaje de apertura · "+(e.language||"").toUpperCase(),
     excerpt:passage.text.trim().replace(/\s+/g," ").slice(0,400)+"…",
     meta:"PASAJE REAL DE EDICIÓN ALOJADA · REVISAR FUENTE Y ALINEACIÓN",
     rating:14300,curatedAcademic:true,source:String(attribution).slice(0,180),link:href,
     workId:e.workId,language:e.language};
   }catch{return null}
  }));
  rows.push(...found.filter(Boolean));
 }
 return rows;
}
function associatedClassicalWorks(query){
 const person=identifyHistoricalPerson(query);
 // The hosted Walter Miller (1913) edition has all three books in Latin and English.
 // These are verified entry points into the actual files, not fabricated passages or inferred alignments.
 if(person?.id==="cicero"){
  const edition="Cicerón · De officiis · Walter Miller (1913)";
  const books=[
   ["I","Quamquam te, Marce fili, annum iam audientem Cratippum","book1"],
   ["II","Quem ad modum officia ducerentur ab honestate, Marce fili","book2"],
   ["III","P. Scipionem, M. fili, eum, qui primus Africanus appellatus est","book3"]
  ];
  const latin="corpus/cicero-de-officiis-la.html",english="corpus/cicero-de-officiis-en.html";
  return [{
   type:"edition",title:edition,author:"Marco Tulio Cicerón · edición bilingüe histórica",
   excerpt:"Tratado latino de 44 a. C. Los tres libros están disponibles para lectura íntegra en latín y traducción inglesa de Walter Miller (1913).",
   meta:"EDICIÓN DOCUMENTADA · TEXTO LATINO E INGLÉS ALOJADO",rating:14950,curatedAcademic:true,
   source:"Bibliotheca Graeca et Latina · Walter Miller, 1913",
   link:"bibliotheca-graeca-latina.html?work=cicero-officiis",
   links:[{label:"Latín completo",url:latin},{label:"Inglés completo",url:english},
    {label:"Visor bilingüe",url:"corpus/cicero-de-officiis-la-en.html"}]
  },...books.map(([book,excerpt,anchor],i)=>({
   type:"passage",title:"Cicerón · De officiis · Libro "+book+" · inicio",
   author:"Texto latino · Walter Miller (1913)",excerpt:excerpt+"…",
   meta:"PASAJE REAL · APERTURA DEL LIBRO "+book+" · EDICIÓN LATINA",rating:14890-i,curatedAcademic:true,
   source:"corpus/cicero-de-officiis-la.html#"+anchor,link:latin+"#"+anchor,
   links:[{label:"Leer pasaje latino",url:latin+"#"+anchor},
    {label:"Consultar libro en inglés",url:english+"#"+anchor}]
  }))];
 }
 if(person?.id!=="pythagoras")return [];
 return [{
  type:"edition",title:"Versos áureos de Pitágoras · Χρυσᾶ Ἔπη · Carmen Aureum",
  author:"Tradición pitagórica · griego antiguo",
  excerpt:"Poema de 71 hexámetros tradicionalmente atribuido a Pitágoras. Su autoría directa no está comprobada; pertenece a la transmisión de enseñanzas pitagóricas.",
  meta:"TEXTO ASOCIADO · ATRIBUCIÓN TRADICIONAL, NO AUTORÍA DEMOSTRADA",
  rating:14000,curatedAcademic:true,
  source:"Eton College Collections · edición griega y latina de 1523",
  link:"https://catalog.etoncollege.com/B13691",
  links:[
   {label:"Edición histórica griega y latina (1523)",url:"https://catalog.etoncollege.com/B13691"},
   {label:"Comentario de Hierocles (1709)",url:"https://catalog.etoncollege.com/B11798"}
  ]
 }];
}
// Accessible authority matching: allow realistic keyboard errors without treating
// unrelated businesses as historical people. Only documented authority aliases qualify.
function historicalAuthorityDistance(a,b,cap){
 if(Math.abs(a.length-b.length)>cap)return cap+1;
 let prior=Array.from({length:b.length+1},(_,i)=>i),prevPrior=null;
 for(let i=1;i<=a.length;i++){
  const row=[i];for(let j=1;j<=b.length;j++){
   let cost=a[i-1]===b[j-1]?0:1;
   let d=Math.min(prior[j]+1,row[j-1]+1,prior[j-1]+cost);
   if(prevPrior&&i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])d=Math.min(d,prevPrior[j-2]+1);
   row.push(d);
  }
  prevPrior=prior;prior=row;
 }
 return Math.min(cap+1,prior[b.length]);
}
function historicalAuthorityMatch(query,alias){
 const a=norm(query).split(" ").filter(Boolean),b=norm(alias).split(" ").filter(Boolean);
 if(!a.length||a.length!==b.length)return false;
 return a.every((token,i)=>{
  const target=b[i];if(token===target)return true;
  const allowed=Math.min(3,Math.floor(Math.max(token.length,target.length)/4));
  return token.length>=4&&historicalAuthorityDistance(token,target,allowed)<=allowed;
 });
}
function classicalSubjectRows(query){
 const q=norm(topicQuery(query));
 const subjects=[
  {queries:["san martin","jose de san martin","general san martin","general jose de san martin"],
   title:"José de San Martín",period:"1778–1850",
   description:"Militar y libertador rioplatense; figura central de las independencias de Argentina, Chile y Perú.",
   url:"https://es.wikipedia.org/wiki/Jos%C3%A9_de_San_Mart%C3%ADn"},
  {queries:["julio cesar","cayo julio cesar","julius caesar","gaius julius caesar"],
   title:"Cayo Julio César",period:"100–44 a. C.",
   description:"General, político y escritor romano de la República tardía; dictador, no emperador romano.",
   url:"https://es.wikipedia.org/wiki/Julio_C%C3%A9sar"},
  {queries:["ciceron","cicero","marco tulio ciceron","marcus tullius cicero","ciceron romano","ciceron orador"],
   title:"Marco Tulio Cicerón",period:"106–43 a. C.",
   description:"Orador, escritor, filósofo y político romano. Están disponibles sus tres libros de De officiis, en latín y traducción inglesa.",
   url:"https://es.wikipedia.org/wiki/Cicer%C3%B3n"}
 ];
 return subjects.filter(x=>x.queries.some(n=>historicalAuthorityMatch(q,n))).map(x=>({
  type:"section",title:x.title,author:"Referencia histórica · "+x.period,
  excerpt:x.description,meta:"PERSONA HISTÓRICA · DESAMBIGUACIÓN ACADÉMICA",
  rating:12000,link:x.url,source:"Wikipedia · ficha biográfica de referencia",
  entityKind:"person",entityCanonical:x.title,aliases:x.queries,curatedAcademic:true,
  links:[{label:"Consultar biografía y fuentes",url:x.url}]
 }));
}
/* Indexado de relevancia: una autoridad clasica catalogada precede
 * a homonimos externos; una coincidencia parcial no acredita identidad. */
function historicalIdentityConflict(query,identity){
 if(!identity||identity.kind!=="person")return false;
 const records=[...classicalSubjectRows(query),...onomasticonSubjectRows(query)];
 if(!records.length)return false;
 const names=[identity.canonical,identity.catalogName,identity.originalCanonical,...(identity.aliases||[])].filter(Boolean).map(norm);
 return !records.some(record=>{
  const accepted=[record.title,record.entityCanonical,...(record.aliases||[])].filter(Boolean).map(norm);
  return names.some(name=>accepted.includes(name));
 });
}
function primaryAcademicSubject(query){
 return classicalSubjectRows(query)[0]||onomasticonSubjectRows(query)[0]||null;
}
function rankedTitle(row,query){
 const q=norm(topicQuery(query)).replace(/^(?:biografia de|vida de|quien fue|quien es|who was|what is) /,"").trim();
 const title=norm(row.title||"");
 if(!q||!title)return -100;
 const terms=queryTokens(q),titleTerms=queryTokens(title);
 if(!terms.length)return 0;
 if(title===q)return 1600;
 const aliases=[...(row.aliases||[]),row.entityCanonical||""].map(norm).filter(Boolean);
 if(aliases.includes(q))return 1550;
 const exactCount=terms.filter(t=>titleTerms.includes(t)).length;
 const coverage=exactCount/terms.length;
 if(coverage===1){
  const extra=Math.max(0,titleTerms.length-terms.length);
  return 800-Math.min(450,extra*70);
 }
 if(coverage>=.75)return Math.round(180*coverage);
 if(coverage>=.5)return Math.round(65*coverage);
 return -220;
}
function entityEvidence(row,query){
 const q=norm(topicQuery(query));if(!q)return true;
 const title=norm(row.title||""),author=norm(row.author||""),description=norm(row.excerpt||"");
 const terms=queryTokens(q),titleTokens=queryTokens(title);
 if(!terms.length)return true;
 const allTitle=terms.every(t=>titleTokens.includes(t));
 const aliases=(row.aliases||[]).some(a=>norm(a)===q)||norm(row.entityCanonical||"")===q;
 // Long natural-language searches may also match an appropriate descriptive title.
 if(allTitle||aliases)return true;
 if(row.externalFulltext)return true; // The external full-text provider reports matches inside its indexed text.
 // Documentary corpus, catalogues and primary texts are assessed independently.
 if(["passage","book","edition","manuscript","preface","section"].includes(row.type))return true;
 const coverage=terms.filter(t=>titleTokens.includes(t)).length/terms.length;
 if(coverage<1)return false;
 return !!description||!!author;
}
/* Un nombre compuesto no debe recuperarse mediante una sola palabra genérica
 * de un pasaje: evita que Roma por sí sola responda a "Panteón de Roma".
 * La coincidencia textual real o la vinculación catalográfica explícita se conserva.
 * No aplica a consultas de un solo vocablo (domus, numerus, Nilo).
 */
function documentarySubjectEvidence(row,query){
 const terms=queryTokens(topicQuery(query));
 if(terms.length<2)return true;
 if(row.externalFulltext)return true;
 try{
  const ids=matchingWorkIds(topicQuery(query));
  if(row.workId&&ids.has(row.workId))return true;
 }catch{}
 // Actual passage evidence is in its indexed Latin or translation, not necessarily
 // in the short excerpt used by the card.
 const fields=[row.title,row.author,row.excerpt,row.meta,row.entityCanonical,...(row.aliases||[])];
 if(row.type==="passage")fields.push(row.latin,row.translation);
 const tokens=new Set(queryTokens(fields.filter(Boolean).join(" ")));
 return terms.every(term=>tokens.has(term));
}
/* Once a person is identified by Wikidata, a venue or a homonymous
 * business must not replace that person's biography. This rule is generic,
 * not a manual whitelist of prominent names.
 */
function verifiedPersonEvidence(row,query,identity){
 if(identity?.kind!=="person"||!/^Q[0-9]+$/.test(identity.wikidataId||""))return true;
 const title=norm(row.title||""),text=norm([row.title,row.author,row.excerpt,row.meta].join(" "));
 const isCommercial=/\b(?:pizzeria|pizzaria|pizza|restaurant|restaurante|resto|hotel|hostal|hostel|cafe|cafeteria|bar|shop|store|tienda|boutique|comercio|commercial business)\b/;
 if(isCommercial.test(title)&&!isCommercial.test(norm(query)))return false;
 const names=[identity.canonical,identity.catalogName,identity.originalCanonical,...(identity.aliases||[])]
  .map(norm).filter(name=>name.length>=4);
 const unique=[...new Set(names)];
 const direct=unique.some(name=>title===name||title.startsWith(name+" ")||(" "+text+" ").includes(" "+name+" "));
 if(row.preferredWiki||row.preferredAuthority)return row.wikidataId===identity.wikidataId;
 if(row.type==="wikidata"&&row.author===identity.wikidataId)return true;
 if(["wikipedia","wikidata"].includes(row.type))return direct;
 if(["openlibrary","googlebook","museum","article","archive-portal"].includes(row.type))return direct;
 return true;
}
function authorityWeight(row){
 if(row.type==="wikipedia")return 0;
 if(row.type==="wikidata")return 5;
 if(row.type==="passage"&&row.locus&&row.edition)return 45;
 if(row.type==="article"&&row.doi)return 25;
 if(row.type==="manuscript")return 35;
 return 0;
}
function documentaryRelevance(row,query){
 if(row.type!=="passage")return 0;
 const q=norm(topicQuery(query));
 if(q&&q===norm(row.locus||""))return 2400;
 const source=norm([row.latin,row.translation].join(" "));
 return q.length>=5&&source.includes(q)?1400:0;
}
function creatorWorkRelevance(row,identity){
 if(identity?.kind!=="person"||!["book","openlibrary","googlebook"].includes(row.type))return 0;
 const author=norm(row.author||"");if(!author)return 0;
 const names=[identity.canonical,identity.catalogName,identity.originalCanonical,...(identity.aliases||[])]
  .map(norm).filter(name=>name&&(name.split(" ").length>1||name===norm(identity.canonical)));
 return names.some(name=>author===name||(" "+author+" ").includes(" "+name+" "))?1900:0;
}
function titleMatch(row,query){return rankedTitle(row,query)+authorityWeight(row)+documentaryRelevance(row,query)+creatorWorkRelevance(row,S.identifiedSubject)}

/* Identity keys preserve distinct editions and loci; DOI identifies a bibliographic record across providers. */
function scholarlyRecordKey(r){
 let doi=String(r.doi||"").trim().replace(/^(?:https?:\/\/(?:dx\.)?doi\.org\/|doi:\s*)/i,"");
 try{doi=decodeURIComponent(doi)}catch{}
 if(r.type==="article"&&/^10\.\d{4,9}\/\S+$/i.test(doi))return "doi:"+doi.toLowerCase();
 const id=r.type==="passage"?[r.edition,r.locus,r.workId,r.link].filter(Boolean).join("|"):
  r.type==="historical-ocr"?[r.ocrPage,r.author,r.link].filter(Boolean).join("|"):
  r.type==="apparatus"?r.apparatusId||r.link||"":
  r.type==="edition"?[r.workId,r.edition,r.year,r.link,r.source].filter(Boolean).join("|"):
  r.type==="book"?r.workId||r.link||r.source||"":
  r.type==="wikipedia"?String(r.wikiLang||""):r.externalFulltext?String(r.author||""):"";
 return r.type+":"+norm(r.title)+":"+norm(id);
}
/* Vitruvia-only evidence gate. A matching name, an ISBN, a DOI or
 * encyclopedic identity never certifies peer review or a primary document.
 * Complementary results remain accessible, outside the academic list. */
function academicEvidenceClass(row){
 const t=String(row?.type||""),source=String(row?.source||""),href=String(row?.link||"");
 if(!href)return "context";
 if(["book","openlibrary","googlebook"].includes(t)&&window.VitruviaSourceModel?.bookAdmission(row)==="academic-publisher")return "catalogue";
 if(["wikipedia","wikidata","encyclopedia","openlibrary","googlebook","archive-portal"].includes(t))return "context";
 if(/wikipedia|wikimedia|wikidata|britannica/i.test(source))return "context";
 if(t==="article"){
  const provider=/^(Crossref|OpenAlex|Europe PMC)$/i.test(source);
  const kind=String(row.recordKind||"");
  return provider&&row.author&&row.journal&&/^(journal-article|article|review)$/i.test(kind)?"research-record":"context";
 }
 if(["passage","preface"].includes(t)&&row.locus&&row.edition&&(row.latin||row.translation||row.excerpt))return "document";
 if(t==="historical-ocr")return "context";
 if(["manuscript","fragment","apparatus","edition"].includes(t))return row.curatedAcademic||row.timelineWorkMatch||row.codexShelfmark||row.apparatusId?"document":"context";
 if(t==="book"&&window.VitruviaSourceModel?.bookAdmission(row)==="documented")return "catalogue";
 if(["museum","university","scholar","authority","topic"].includes(t)&&(row.curatedAcademic||source==="The Met"||source==="Getty AAT"))return "institution";
 if(t==="text-external"&&row.externalFulltext)return "context";
 return "context";
}
/* Rank only records that passed the provenance gate. A neural score
 * cannot promote an encyclopedia into academic evidence. Preserve the
 * existing documentary/source hierarchy; change relevance within it. */
async function refineAcademicResults(query,rows,signal,{budget=16}={}){
 const model=window.VitruviaAI;
 if(!model?.rank||signal.aborted)return null;
 const candidates=[],seen=new Set();
 for(const row of rows){
  const category=academicEvidenceClass(row);
  if(category==="context"||!row.title)continue;
  const id=scholarlyRecordKey(row);
  if(seen.has(id))continue;seen.add(id);
  const text=[row.title,row.author,row.latin,row.translation,row.excerpt].filter(Boolean).join(" · ");
  candidates.push({id,text,priority:(row.rating||0)+titleMatch(row,query)});
 }
 candidates.sort((a,b)=>b.priority-a.priority);
 if(!candidates.length)return null;
 const ranked=await model.rank(query,candidates.slice(0,budget),{limit:budget,candidates:budget});
 if(signal.aborted||ranked.mode!=="neural")return null;
 return new Map(ranked.rows.map((r,i)=>[r.doc.id,Math.max(0,budget-i)*12]));
}
// Bibliographic catalogue records by an identified author are useful even when
// the work is a novel rather than an academic monograph. This is not peer review.
function verifiedCreatorCatalogue(row,identity){
 if(identity?.kind!=="person"||!/^Q[0-9]+$/.test(identity.wikidataId||""))return false;
 if(row.type!=="openlibrary"||row.source!=="Open Library"||!/^https:\/\/openlibrary\.org\/works\/OL\d+W$/.test(row.link||""))return false;
 const names=[identity.canonical,identity.catalogName,identity.originalCanonical,...(identity.aliases||[])].map(norm).filter(n=>n.length>=4&&n.split(" ").length>1);
 return String(row.author||"").split(",").some(a=>names.includes(norm(a)));
}
function display(rows,query,phase){
 // No se eliminan resultados por umbrales de coincidencia en el título:
 // los textos, alias, autores y metadatos documentales también cuentan.
 const guard=window.VitruviaContextGuard;
 const contextualRows=guard?guard.filter(rows,query,S.identifiedSubject):rows;
 const historySuggestion=classicalSubjectRows(query).length>0;
 const userAsksBusiness=/\b(?:pizzeria|pizza|restaurante|restaurant|hotel|bar|cafe|cafeteria|tienda|comercio)\b/i.test(norm(query));
 const commercialTitle=/\b(?:pizzeria|pizzaria|pizza|restaurante|restaurant|hotel|hostal|hostel|cafeteria|cafe|bar|tienda|boutique)\b/i;
 const relevantRows=contextualRows.filter(row=>((window.VitruviaSourceModel?.acceptsBook(row)??!["googlebook","openlibrary"].includes(row?.type))||verifiedCreatorCatalogue(row,S.identifiedSubject))&&verifiedPersonEvidence(row,query,S.identifiedSubject)&&
  (window.VitruviaEntityResolver?.academicCandidate?.(query,row)??true)&&(!historySuggestion||userAsksBusiness||!commercialTitle.test(norm(row.title||""))));
 const torch=window.VitruviaTorchRank,torchQuery=torch?.prepare(query);
 const scored=relevantRows.filter(r=>r&&r.title&&(
  !["wikipedia","wikidata"].includes(r.type)||r.preferredWiki||r.preferredAuthority||
  queryTokens(query).length<2||entityEvidence(r,query)
 )&&(!["passage","book","edition","manuscript","preface","section"].includes(r.type)||
  documentarySubjectEvidence(r,query)||(S.questionTopics?.length&&r.type==="passage"&&r.curatedAcademic&&r.matchedQuery&&r.originalText&&S.questionTopics.some(t=>norm(t)===norm(r.matchedQuery)||(window.VitruviaTorchRank?.variants(t)||[]).some(v=>norm(v)===norm(r.matchedQuery))))||r.aiEvidence&&(r.aiSemantic||r.aiCalibrated)&&academicEvidenceClass(r)==="document"))
  // Compute expensive evidence scores once per row, rather than on every sort comparison.
  .map(row=>({row,rank:(row.rating||0)+titleMatch(row,query)+(S.mode==="ai"&&row.aiEvidence?2800:0)+(S.semanticRanks?.get(scholarlyRecordKey(row))||0)+(torchQuery?torch.boost(torchQuery,row):0)}))
  .sort((a,b)=>b.rank-a.rank).map(item=>item.row);
 const engineState=$("result-state");if(engineState){engineState.dataset.torchRank=typeof torch?.boost==="function"&&torchQuery&&scored.length?"ran:"+torch.version:torch?"loaded":"unavailable";engineState.dataset.torchCandidates=String(scored.length)}
 const deduped=[],seen=new Set();
 for(const r of scored){
  const k=scholarlyRecordKey(r);
  if(seen.has(k))continue;
  seen.add(k);deduped.push(r);
 }
 // Homónimos: si la consulta quedó identificada con una entidad (Wikidata), los artículos enciclopédicos
 // de otra acepción no se mezclan en la lista (siguen disponibles en «¿Buscabas otra acepción?»).
 try{const ce=window.VitruviaCurrentEntity,nq=norm(query);
  if(ce&&[ce.query,ce.corrected,ce.label].some(x=>x&&norm(x)===nq)){const lab=norm(ce.label);
   for(let i=deduped.length-1;i>=0;i--){const r=deduped[i];if(!["wikipedia","wikidata"].includes(r.type))continue;
    const t=norm(r.title||""),ex=norm(r.excerpt||"");if(t===lab||t.startsWith(lab+" ")||t.includes(lab)&&ex.includes(norm(ce.description||"").split(" ")[0]||"\u0000"))continue;
    if(!t.includes(lab)||/desambiguaci|disambiguation/.test(t+" "+ex))deduped.splice(i,1)}}}catch{}
 const liveList=$("result-list"),desired=[];const list={append:(...children)=>desired.push(...children)};
 const cards=S.cardCache||(S.cardCache=new Map());
 const cardFor=d=>{const key=S.lang+JSON.stringify(d);if(cards.has(key))return cards.get(key);const card=renderCard(d);markTerms(card,query);cards.set(key,card);if(cards.size>200)cards.delete(cards.keys().next().value);return card};
 const selectedManuscript=["all","site","concept","ai"].includes(S.mode)&&
  !(guard?.isModernIdentity(S.identifiedSubject)&&!guard.explicitAncientContext(query,S.identifiedSubject))?
  primaryManuscriptFor(query):null;
 if(selectedManuscript){
  const witness=liveManuscripts(query).find(r=>r.codexShelfmark===selectedManuscript.shelfmark&&
    r.codexRepository===selectedManuscript.library);
  if(witness){
   const section=node("h3","vitruvia-result-group",
    S.lang==="en"?"PRIMARY DOCUMENT · READ THE EARLIEST INDEXED MANUSCRIPT":
    S.lang==="fr"?"DOCUMENT PRIMAIRE · PREMIER MANUSCRIT RÉPERTORIÉ":
    "FUENTE PRINCIPAL · LEER EL TESTIMONIO MANUSCRITO MÁS ANTIGUO INDEXADO");
   section.setAttribute("data-result-group","primary-witness");
   list.append(section,cardFor({...witness,primaryWitness:true,
    primaryLabel:S.lang==="en"?"EARLIEST CATALOGUED WITNESS WITH VIEWER":
     S.lang==="fr"?"TÉMOIN LE PLUS ANCIEN RÉPERTORIÉ AVEC VISIONNEUSE":
     "TESTIMONIO MÁS ANTIGUO INDEXADO CON VISOR"}));
  }
 }
 // Orden académico estable, sin reiterar filas ni encabezados cuando llegan
 // respuestas de servicios externos en distinto orden.
 const strictAcademic=["all","ai"].includes(S.mode);
 const encyclopediaTypes=new Set(["wikipedia","wikidata","topic","authority"]);
 const libraryTypes=new Set(["passage","book","manuscript","edition","preface","section"]);
 const textExternalTypes=new Set(["text-external"]);
 const byGroup=r=>strictAcademic&&academicEvidenceClass(r)==="context"?"context":
  strictAcademic&&r.aiEvidence?"semantic":
  encyclopediaTypes.has(r.type)?"encyclopedia":
  r.type==="university"?"universities":
  r.type==="manuscript"?"manuscripts":
  r.type==="apparatus"?"apparatus":
  r.type==="historical-ocr"?"external-texts":
  r.type==="fragment"?"fragments":
  r.type==="scholar"?"scholars":
  r.type==="edition"?"editions":
  textExternalTypes.has(r.type)?"external-texts":
  libraryTypes.has(r.type)?"library":"research";
 // Shared scholarly-first source hierarchy; an explicitly selected Wikipedia mode
 // still gives encyclopedic hits priority. A Wikidata-verified identity can
 // be promoted separately without treating its summary as a primary source.
 const groupOrder=window.VitruviaAcademicOrder?.groups(S.mode)||[
  "library","apparatus","manuscripts","editions","fragments","universities",
  "scholars","external-texts","encyclopedia","research"];
 // Consulta sin intención codicológica (concepto, autor, lugar): los pasajes, obras y el
 // aparato preceden a los códices. Con signatura, sigla o folio, los códices van primero.
 const codexIntent=(()=>{try{const CQ=window.CodexQuery,cq=CQ&&CQ.parse(query);
  if(cq&&(cq.folios.length||cq.range||cq.image))return true;
  if(window.VitruviaResearchEngine?.classify(query)?.codex)return true;
  return /\b(?:ms|mss|cod|codd|vat|pal|harl(?:ey)?|gud|voss|plut|lat\.|gr\.|grec|latin)\b|\b\d{2,4}\s*[rv]?\b/i.test(query)&&deduped.some(r=>r.type==="manuscript"&&norm(r.title).includes(norm(query).split(/\s+/).find(t=>t.length>2)||"\u0000"))}catch{return false}})();
 // Con un locus explícito (Vitr. 3.1.1, III.1.1), el texto del pasaje precede a su aparato.
 const locusIntent=(()=>{try{return !!window.CodexQuery?.locus?.(query)}catch{return false}})();
 if(locusIntent){const a=groupOrder.indexOf("apparatus"),l=groupOrder.indexOf("library");if(a>=0&&l>a){groupOrder.splice(a,1);groupOrder.splice(groupOrder.indexOf("library")+1,0,"apparatus")}}
 if(!codexIntent){const i=groupOrder.indexOf("manuscripts");if(i>=0){groupOrder.splice(i,1);groupOrder.splice(groupOrder.indexOf("library")+1,0,"manuscripts")}}
 const grouped=new Map(groupOrder.map(g=>[g,[]]));
 for(const r of deduped){
  const group=byGroup(r);
  if(!grouped.has(group))grouped.set(group,[]);
  grouped.get(group).push(r);
 }
 // Para códices, primero el testimonio más antiguo INDEXADO; para ediciones,
 // año ascendente (no se confunde una edición impresa con un manuscrito).
 const msExact=r=>{const t=norm([r.title,r.codexShelfmark].join(" ")),q=norm(query);return q.length>2&&(t.includes(q)||norm(r.codexShelfmark||"")===q)?1:0};
 grouped.get("manuscripts")?.sort((a,b)=>
  msExact(b)-msExact(a)||
  Number(!!b.primaryWitness)-Number(!!a.primaryWitness)||
  (a.codexDate??9999)-(b.codexDate??9999)||b.rating-a.rating);
 grouped.get("editions")?.sort((a,b)=>
  (a.editionYear??9999)-(b.editionYear??9999)||b.rating-a.rating);
 // «Todo»: dos bloques fijos. Primero lo que está en la Biblioteca Vitruviana
 // (enlace interno o visor local), después la web académica; cada grupo conserva
 // su orden propio dentro de su bloque.
 const blockOf=r=>{
  const href=String(r.link||"");
  // A passage hosted by another institution must never appear as "local"
  // merely because its type happens to be "passage".
  const external=/^https?:\/\//i.test(href)&&
    !/^https:\/\/vitruvius-digital-library\.org(?:\/|$)/i.test(href)&&
    !/^https:\/\/diegoalonsok-png\.github\.io\/vitruvius-digital-library(?:\/|$)/i.test(href);
  if(external&&!r.localViewer)return "web";
  return libraryTypes.has(r.type)&&r.type!=="manuscript"&&r.type!=="edition"?"site":
    (r.localViewer||(href&&!/^https?:\/\//i.test(href)))?"site":"web";
 };
 const resolved=S.identifiedSubject;
 // An identified historical or artistic figure is the answer to a name
 // lookup, even when the site has many unrelated local text matches.
 // Keep source-first order for actual classical, philological and codex intents.
 // A short personal-name query leads with the identified person, even when
 // local books by that author exist. Explicit textual and codex searches
 // continue to prioritize the primary manuscript/edition/passage.
 const textualIntent=/\b(?:manuscrit|codex|c[oó]dice|folio|locus|pasaje|passage|vers[ií]culo|lectio|aparato|apparatus|texto latino|original griego|latin text|greek text|traducci[oó]n|translation|sigla|collatio|recensi[oó]n)\b/i.test(query);
 const personFirst=resolved?.kind==="person"&&/^Q[0-9]+$/.test(resolved.wikidataId||"")&&
  !window.VitruviaLocalPriority?.plan(query,S.lexicon)?.focused&&
  !codexIntent&&!locusIntent&&!textualIntent;
 // Prioritize actually retrieved, citable Vitruvian passages (not merely
 // catalogue-title coincidences). Keep person/authority lookups separate.
 const localVitruvianPassage=deduped.some(r=>r.type==="passage"&&
  typeof r.link==="string"&&r.link.includes("lector-bilingue")&&
  (r.locus||r.edition));
 const siteFirst=["all","ai","site","concept"].includes(S.mode)&&!personFirst&&
  (localVitruvianPassage||codexIntent||locusIntent||textualIntent||
   window.VitruviaLocalPriority?.plan(query,S.lexicon)?.focused);
 const firstOrdered=siteFirst?
  [...[...grouped.values()].flat().filter(r=>blockOf(r)==="site"),...[...grouped.values()].flat().filter(r=>blockOf(r)==="web")]:
  S.mode==="ai"?[...grouped.values()].flat():deduped;
 let ordered=window.VitruviaLocalPriority?.promote(firstOrdered,query,S.lexicon)||firstOrdered;
 // An identity established by Wikidata must precede title coincidences in books,
 // songs, streets or businesses. The original rows remain available below.
 const authorityId=resolved?.wikidataId;
 if(/^Q[0-9]+$/.test(authorityId||"")){
  const index=ordered.findIndex(r=>(r.preferredWiki||r.preferredAuthority)&&r.wikidataId===authorityId&&["wikipedia","wikidata"].includes(r.type));
  if(index>0){ordered=[ordered[index],...ordered.slice(0,index),...ordered.slice(index+1)];}
 }
 const complementary=strictAcademic?ordered.filter(r=>academicEvidenceClass(r)==="context"):[];
 if(strictAcademic)ordered=ordered.filter(r=>academicEvidenceClass(r)!=="context");
 const titles={...(RESULT_TEXT[S.lang]||RESULT_TEXT.es),context:S.lang==="en"?"Complementary context · not scholarly evidence":S.lang==="fr"?"Contexte complémentaire · hors preuve scientifique":"Contexto complementario · no es evidencia académica"};
 if(!document.getElementById("vitruvia-facet-style")){const st=document.createElement("style");st.id="vitruvia-facet-style";
  st.textContent=".result-facets{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 14px}.result-facet{font:12px/1.3 system-ui,-apple-system,sans-serif;border:1px solid currentColor;border-radius:999px;background:transparent;color:inherit;opacity:.72;padding:5px 11px;cursor:pointer}.result-facet:hover{opacity:1}.result-facet.active{opacity:1;background:#1B2A4A;color:#fff;border-color:#1B2A4A}html[data-theme=dark] .result-facet.active{background:#C9A84C;color:#14120e;border-color:#C9A84C}";
  document.head.append(st)}
 // Facetas: filtrar la lista por tipo de fuente sin perder el orden académico.
 const facetGroups=[...grouped].filter(([g,a])=>a.length&&(!strictAcademic||g!=="context"));
 if(S.facet&&!facetGroups.some(([g])=>g===S.facet))S.facet="";
 if(facetGroups.length>1){
  const bar=node("div","result-facets");bar.setAttribute("role","toolbar");bar.setAttribute("aria-label",S.lang==="en"?"Filter by source type":S.lang==="fr"?"Filtrer par type de source":"Filtrar por tipo de fuente");
  const short=t=>String(t||"").split(" · ")[0];
  const mk=(g,label,n)=>{const b=node("button","result-facet"+(S.facet===g?" active":""),label+" · "+n);b.type="button";b.setAttribute("aria-pressed",String(S.facet===g));
   b.addEventListener("click",()=>{S.facet=g;display(rows,query,phase)});bar.append(b)};
  mk("",S.lang==="en"?"All":S.lang==="fr"?"Tout":"Todo",ordered.length);
  for(const [g,a] of facetGroups)mk(g,short(titles[g]||g),a.length);
  list.append(bar);
 }
 const shown=S.facet?ordered.filter(r=>byGroup(r)===S.facet):ordered;
 // Explain source-type precedence and the limits of automatic ranking.
 // A higher position does not certify a manuscript reading or peer review.
 if(shown.length){
  const note=node("p","vitruvia-order-method-note");
  note.style.cssText="font:12px/1.5 system-ui,sans-serif;opacity:.78;margin:10px 0 18px";
  note.append(document.createTextNode(S.lang==="en"?
   "Source order: documents and scholarship before encyclopedic summaries; ranking is not scholarly verification. ":
   S.lang==="fr"?"Ordre des sources : documents et recherches avant les résumés encyclopédiques ; classement sans certification philologique. ":
   "Orden de fuentes: documentos y estudios antes que síntesis enciclopédicas; la posición no certifica una lectura filológica. "));
  const method=makeLink(S.lang==="en"?"Evaluation method":S.lang==="fr"?"Méthode d'évaluation":"Método de evaluación","evaluacion-buscadores.html");
  if(method)note.append(method);
  list.append(note);
 }
 if(!shown.length)list.append(node("div","empty",strictAcademic?(S.lang==="en"?"No sufficiently documented academic records retrieved. Complementary references remain available below.":S.lang==="fr"?"Aucune notice académique suffisamment documentée. Le contexte complémentaire reste disponible ci-dessous.":"No se recuperaron registros académicos suficientemente documentados. Las referencias complementarias siguen disponibles abajo."):T().none));
 else {
  let lastGroup="",lastBlock="";
  for(const r of shown.slice(0,S.visibleResultCount)){
   // The source-first manuscript card has already been displayed above the
   // encyclopedia: do not duplicate the same shelfmark in the regular list.
   if(selectedManuscript&&r.type==="manuscript"&&
     r.codexShelfmark===selectedManuscript.shelfmark&&
     r.codexRepository===selectedManuscript.library)continue;
   if(siteFirst){
    const block=blockOf(r);
    if(block!==lastBlock){
     const label=block==="site"?
      (S.lang==="en"?"In the Vitruvian Library · Vitruvius and classical texts":S.lang==="fr"?"Dans la Bibliothèque vitruvienne · Vitruve et textes classiques":"En la Biblioteca Vitruviana · Vitruvio y textos clásicos"):
      (S.lang==="en"?"On the academic web":S.lang==="fr"?"Sur le web académique":"En la web académica");
     const h=node("h2","vitruvia-result-group",label);h.setAttribute("data-result-block",block);h.style.cssText="font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#C9A84C;border-bottom:1px solid #C9A84C;padding-bottom:8px;margin-top:28px";list.append(h);lastBlock=block;lastGroup="";
    }
   }
   if(S.mode==="all"||S.mode==="ai"){
    const group=byGroup(r);
    if(group!==lastGroup){
     const section=node("h3","vitruvia-result-group",titles[group]||"Resultados documentados");
     section.setAttribute("data-result-group",group);list.append(section);lastGroup=group;
    }
   }

   const card=cardFor(r);card.dataset.rank=String(ordered.indexOf(r));
   list.append(card)
  }
 }
 // Never open a codex, PDF or classical-text viewer as a side effect of search.
 // Viewer links and explicit user-click actions remain available in result cards.
 if(shown.length>S.visibleResultCount){
  const left=shown.length-S.visibleResultCount;
  const label=S.lang==="en"?"View "+Math.min(left,50)+" more results":S.lang==="fr"?"Voir "+Math.min(left,50)+" résultats supplémentaires":"Ver "+Math.min(left,50)+" resultados más";
  const more=node("button","show-more-results",label);more.type="button";
  more.addEventListener("click",()=>{S.visibleResultCount+=50;display(rows,query,phase)});
  list.append(more);
 }
 if(strictAcademic&&complementary.length){
  const details=node("details","vitruvia-complementary-results");
  details.style.cssText="margin:22px 0;border:1px solid var(--line);padding:12px;border-radius:8px";
  details.open=!!liveList.querySelector(".vitruvia-complementary-results[open]");
  details.append(node("summary",null,titles.context+" ("+complementary.length+")"));
  const note=node("p",null,S.lang==="en"?"Encyclopedias, general catalogues and unverified sources. Not used as academic evidence.":S.lang==="fr"?"Encyclopédies, catalogues généraux et sources non vérifiées. Ne constituent pas des preuves scientifiques.":"Enciclopedias, catálogos generales y fuentes sin acreditación suficiente. No se presentan como evidencia académica.");
  details.append(note);
  for(const r of complementary.slice(0,30))details.append(cardFor(r));
  if(complementary.length>30)details.append(node("p",null,S.lang==="en"?"First 30 complementary records shown.":S.lang==="fr"?"30 premières notices complémentaires.":"Se muestran los primeros 30 registros complementarios."));
  list.append(details);
 }
 if(window.VitruviaData)window.VitruviaData.reconcile(liveList,desired);else liveList.replaceChildren(...desired);
 if(window.VitruviaArticles){$("answer").hidden=true;const authority=currentAuthorityFor(query);window.VitruviaArticles.render(strictAcademic?[...ordered,...complementary.filter(r=>["wikipedia","wikidata"].includes(r.type))]:deduped,query,identifyHistoricalPerson(query)||(authority?{id:authority.id,name:authority.personName}:null),{progressive:true,final:!!S.searchComplete})}else synthesize(strictAcademic?ordered:deduped);
 $("results-heading").textContent=T().heading;
 if(deduped.length&&S.firstResultAt==null){S.firstResultAt=performance.now()-S.searchStarted;$("result-state").dataset.firstResultMs=String(Math.round(S.firstResultAt))}
 $("result-list").setAttribute("aria-busy",String(!S.searchComplete));
 if(S.searchComplete)$("result-state").dataset.completeMs=String(Math.round(performance.now()-S.searchStarted));
 $("result-state").textContent=ordered.length+" "+titles.matching+" · "+Math.min(S.visibleResultCount,shown.length)+" "+titles.visible+(strictAcademic&&complementary.length?" · "+complementary.length+" "+(S.lang==="en"?"complementary":S.lang==="fr"?"complémentaires":"complementarios"):"")+(phase?" · "+phase:"");
 const evidenceRows=S.questionTopics?.length?deduped.map(r=>({...r,evidenceClass:academicEvidenceClass(r)})):[];
 const snapshot={query,rows:deduped,academicRows:strictAcademic?ordered:deduped,phase,complete:!!S.searchComplete,searchId:S.searchId,evidenceGroups:window.VitruviaQuestionIntent?.evidenceGroups?.(evidenceRows,S.questionTopics,term=>window.VitruviaTorchRank?.variants(term)||[])||[]};
 window.VitruviaSearchSnapshot=snapshot;
 window.dispatchEvent(new CustomEvent("vitruvia:results",{detail:snapshot}));
}
function sourceLinks(query){const parent=$("source-links");parent.replaceChildren();
 if(!query)return;
 const links=[
 ["Encyclopaedia Britannica","https://www.google.com/search?"+new URLSearchParams({q:"site:britannica.com "+query})],
 ["Stanford Encyclopedia of Philosophy","https://www.google.com/search?"+new URLSearchParams({q:"site:plato.stanford.edu "+query})],
 ["World History Encyclopedia","https://www.google.com/search?"+new URLSearchParams({q:"site:worldhistory.org "+query})],
 ["Internet Archive","https://archive.org/search?"+new URLSearchParams({query})],
 ["Krohn · Rose · Cesariano · párrafos OCR","buscador-parrafos-vitruvio.html?"+new URLSearchParams({q:query})],
 ["Google · búsqueda web","https://www.google.com/search?"+new URLSearchParams({q:query})],
 ["Google · Modo IA","https://www.google.com/search?"+new URLSearchParams({q:query,udm:"50"})],
 ["Grok · consulta externa","https://grok.com/"],
 ["Google Books","https://books.google.com/books?"+new URLSearchParams({q:query})],
 ["Wikipedia en español","https://es.wikipedia.org/w/index.php?"+new URLSearchParams({search:query})],
 ["Wikipedia in English","https://en.wikipedia.org/w/index.php?"+new URLSearchParams({search:query})],
 ["Open Library","https://openlibrary.org/search?"+new URLSearchParams({q:query})],
 ["Zenon · DAI (arqueología y Antigüedad)","https://zenon.dainst.org/Search/Results?"+new URLSearchParams({lookfor:query,type:"AllFields"})],
 ["Persée","https://www.persee.fr/search?"+new URLSearchParams({ta:"article",q:query})],
 ["Dialnet","https://dialnet.unirioja.es/buscar/documentos?"+new URLSearchParams({querysDismax:query})],
 ["Pleiades · lugares antiguos","https://pleiades.stoa.org/search?"+new URLSearchParams({SearchableText:query})],
 ["Getty AAT · tesauro de arquitectura","https://www.getty.edu/vow/AATServlet?"+new URLSearchParams({english:"N",find:query,logic:"AND",page:"1",note:""})],
 ["OpenAlex","https://openalex.org/works?"+new URLSearchParams({search:query})],
 ["L'Année philologique (suscripción)","https://about.brepolis.net/aph-lannee-philologique/"]
 ];
 const h=node("h3",null,T().external);parent.append(h);
 for(const [label,url] of links){const a=makeLink(label+" ↗",url);if(a)parent.append(a)}
 const p=node("p",null,RESULT_TEXT[S.lang].sourceNote);parent.append(p)
}
/* Sourced identity row for progressive and final results. A Wikidata
 * sitelink alone must never be misrepresented as a Wikipedia extract.
 */
function authorityResult(identity){
 const wikidataOnly=!!identity.authorityOnly;
 const name=identity.canonical||identity.catalogName||"";
 const link=wikidataOnly&&/^Q\d+$/.test(identity.wikidataId||"")?
  "https://www.wikidata.org/wiki/"+identity.wikidataId:identity.url;
 const imageFile=identity.imageFiles?.[0];
 return {type:wikidataOnly?"wikidata":"wikipedia",title:name,
  author:wikidataOnly?"Wikidata · "+identity.wikidataId:"Wikipedia · "+(identity.language||"es").toUpperCase(),
  excerpt:identity.description||identity.authorityDescription||"",
  fullExtract:wikidataOnly?"":identity.extract||"",
  meta:wikidataOnly?"Identidad identificada mediante Wikidata · ficha de autoridad":
   "Entidad identificada mediante Wikipedia · "+(identity.language||"es").toUpperCase(),
  rating:identity.kind==="person"?5200:280,link,
  image:imageFile?"https://commons.wikimedia.org/wiki/Special:FilePath/"+encodeURIComponent(imageFile)+"?width=240":null,
  imageRights:imageFile?"https://commons.wikimedia.org/wiki/File:"+encodeURIComponent(imageFile):null,
  imageCredit:"Wikimedia Commons · consultar autoría y licencia",
  source:wikidataOnly?"Wikidata · datos enlazados":"Wikipedia ("+(identity.language||"es").toUpperCase()+")",
  pageid:wikidataOnly?null:identity.pageid,
  wikiLang:identity.language||"es",entityCanonical:name,entityKind:identity.kind,
  entityBirthYear:identity.birthYear,entityDeathYear:identity.deathYear,entityInceptionYear:identity.inceptionYear,
  entityPublicationYear:identity.publicationYear,
  entityDescription:identity.authorityDescription||identity.description,
  entityHistorical:identity.kind==="person"&&Number.isFinite(identity.birthYear)&&identity.birthYear<1900,
  wikidataId:identity.wikidataId||null,preferredWiki:!wikidataOnly,
  preferredAuthority:wikidataOnly,sourceLanguage:identity.language||"es"};
}

document.getElementById("expand-search-sources")?.addEventListener("click",async event=>{
 const button=event.currentTarget,q=$("query").value.trim();if(!q)return;
 button.disabled=true;button.setAttribute("aria-busy","true");
 try{
  await window.VitruviaFeatures?.load("research");
  if($("query").value.trim()!==q)return;
  S.expandedFor=q;await search();
 }catch{$("result-state").textContent="No se pudieron ampliar las fuentes. Vuelva a intentarlo.";button.disabled=false}
 finally{button.removeAttribute("aria-busy")}
});
/* Fast lexical lane. Exact indexed terms do not launch the generic external
 * fan-out. The full documentary search remains an explicit expansion. */
function renderFastLexicon(entry,query,id){
 const lang=S.lang==="fr"?"fr":S.lang==="es"?"es":"en";
 const L=(en,es,fr)=>lang==="en"?en:lang==="fr"?fr:es;
 const list=$("result-list"),state=$("result-state");
 document.body.classList.add("vitruvia-reading","vr-fast-local");document.body.classList.remove("vr-direct-reading");
 $("clear-search").hidden=false;$("answer").hidden=true;
 const expand=$("expand-search-sources");expand.hidden=false;expand.disabled=false;
 expand.textContent=L("Expand sources","Ampliar fuentes","Élargir les sources");
 $("source-links").replaceChildren();
 window.VitruviaArticles?.begin?.(query);
 $("results-heading").textContent=L("Lexical results","Resultados léxicos","Résultats lexicaux");
 list.replaceChildren();list.setAttribute("aria-busy","false");
 const isGreek=/[\u0370-\u03ff\u1f00-\u1fff]/u.test(query);
 const title=entry.headword||entry.lemma;
 const glossary=node("article","result-card vr-fast-lexical");
 glossary.append(node("h3",null,title),node("p","kind",isGreek?L("Greek equivalent · Latin entry","Equivalente griego · entrada latina","Équivalent grec · entrée latine"):L("Latin · Lexicon","Latín · Lexicon","Latin · Lexicon")));
 const gloss=entry[lang]||entry.es;
 glossary.append(node("p",null,(entry[lang]?"":L("Spanish gloss: ","","Glose espagnole : "))+gloss));
 if(entry.greek)glossary.append(node("p",null,L("Greek equivalent: ","Equivalente griego: ","Équivalent grec : ")+entry.greek));
 if(lang==="es"&&entry.note)glossary.append(node("p",null,entry.note));
 if(entry.preliminary)glossary.append(node("p","meta-line",L("Preliminary editorial gloss; consult the source.","Glosa editorial preliminar; consultar la fuente.","Glose éditoriale provisoire ; consulter la source.")));
 const lex=node("a",null,L("Open Lexicon · all indexed works","Abrir Lexicon · todas las obras indexadas","Ouvrir Lexicon · toutes les œuvres indexées"));
 lex.href="vitruvia-lexicon.html?q="+encodeURIComponent(isGreek?query:entry.lemma)+"&mode=palabra";glossary.append(lex);list.append(glossary);
 const edition=window.VitruviaFastLexicon.edition(lang);
 const rows=[{type:"topic",title:entry.lemma,excerpt:gloss,source:"Vitruvia · Lexicon",link:lex.href,lexicalEvidence:true,lexicalLanguage:"la",rating:10000}];
 if(entry.passages.length){
  list.append(node("h3",null,L("Vitruvius · De architectura — Latin and translation","Vitruvio · De architectura — latín y traducción","Vitruve · De architectura — latin et traduction")));
  list.append(node("p","meta-line",L("Matching loci in the indexed Latin text: ","Loci coincidentes en el texto latino indexado: ","Loci correspondants dans le texte latin indexé : ")+entry.count+" · "+L("preview excerpts","extractos de vista previa","extraits d’aperçu")));
  for(const p of entry.passages){
   const card=node("article","result-card vr-fast-passage"),a=node("a",null,"De architectura · "+p.locus);
   a.href="lector-bilingue.html?edition="+edition+"&locus="+encodeURIComponent(p.locus);
   const cols=node("div","vr-fast-parallel"),left=node("div"),right=node("div");
   left.append(node("strong",null,L("Latin · V297","Latín · V297","Latin · V297")),node("p",null,p.latin));
   const tr=p[lang],fallback=p.en||p.es;
   right.append(node("strong",null,tr?({en:"English · V297",es:"Castellano · V514",fr:"Français · V554"})[lang]:L("Available preview · English","Vista previa disponible · inglés","Aperçu disponible · anglais")));
   if(tr||fallback)right.append(node("p",null,tr||fallback));
   if(!tr){const full=node("a",null,L("Read the selected edition","Leer la edición seleccionada","Lire l’édition sélectionnée"));full.href=a.href;right.append(full)}
   cols.append(left,right);card.append(a,cols);list.append(card);
   rows.push({type:"passage",title:"De architectura · "+p.locus,author:"Vitruvius",locus:p.locus,edition:"theory-en",latin:p.latin,translation:p.en||"",translationLanguage:"en",excerpt:p.latin,source:"Kurilo V297 · excerpt",link:"lector-bilingue.html?edition=theory-en&locus="+encodeURIComponent(p.locus),rating:9000,curatedAcademic:true});
  }
 }
 S.searchComplete=true;S.semanticRanks=null;
 state.dataset.searchId=String(id);state.dataset.searchQuery=query;
 const ms=Math.round(performance.now()-S.searchStarted);S.firstResultAt=ms;
 state.dataset.firstResultMs=String(ms);state.dataset.completeMs=String(ms);state.dataset.bm25="fast-local-index";state.dataset.e5="not-required";state.dataset.torchRank="not-required";
 state.textContent=L("Local index · ready","Índice local · listo","Index local · prêt");state.title="";
 history.replaceState(null,"",S.privateMode?"vitruvia.html":"vitruvia.html?"+new URLSearchParams({q:query,mode:S.mode}));
 const snapshot={query,rows,academicRows:rows,complete:true,searchId:id,lexical:true,fastLocal:true};
 window.VitruviaSearchSnapshot=snapshot;
 window.dispatchEvent(new CustomEvent("vitruvia:search",{detail:{query,originalQuery:query,lexical:true,fastLocal:true}}));
 window.dispatchEvent(new CustomEvent("vitruvia:results",{detail:snapshot}));
}
// Web questions use a single cancellable request. Exact references, reading
// commands and deliberate library searches keep their documentary pipeline.
function useWeb(q){
 if(S.mode==="external")return true;
 if(!["all","ai"].includes(S.mode)||S.expandedFor===q||$("ai-method")?.value==="neural")return false;
 const s=q.normalize("NFD").replace(/\p{M}/gu,"").toLowerCase();
 if(/[\u0370-\u03ff\u1f00-\u1fff]/.test(q)||/^(?:[ivx]+|\d+)[.,:/]\d+/i.test(s))return false;
 if(/^(?:leer|abrir|read|open|lire|mostrar el texto|traducir|translate)\b/.test(s))return false;
 if(/\b(?:codex|codices?|codic[ei]s?|harley|harleianus|locus|loci|prefacio|prologo|praefatio|preface|capitulo|chapter|pasaje|passage|manuscri\w*|lemma|lema|lexicon|kwic|cotejo|aparato critico|etimologia|etymology|declinacion|krohn|cesariano|firmitas|utilitas|venustas|symmetria)\b/.test(s))return false;
 if(/\b(?:libro|book|livre|liber)\s+([ivx]+|\d+)\b/.test(s)||/\bde architectura\b.*\d/.test(s))return false;
 if(/^(?:de architectura|vitruvio|vitruvius|vitruve|marco vitruvio polion|marcus vitruvius pollio)$/.test(s))return false;
 return true;
}
function resetWeb(){
 document.body.classList.remove("vr-web");
 const box=$("web-answer");if(box){box.hidden=true;box.replaceChildren()}
}
async function quickWeb(query,original,id,signal){
 const L=(en,es,fr)=>S.lang==="es"?es:S.lang==="fr"?fr:en;
 const box=$("web-answer"),state=$("result-state");
 window.dispatchEvent(new Event("vitruvia:clear"));
 document.body.classList.add("vitruvia-reading","vr-web");document.body.classList.remove("vr-direct-reading");
 $("clear-search").hidden=false;$("clear-all").hidden=false;
 $("result-list").replaceChildren();$("result-list").setAttribute("aria-busy","false");
 $("search-suggestions").hidden=true;
 history.replaceState(null,"",S.privateMode?location.pathname:location.pathname+"?"+new URLSearchParams({q:original,mode:S.mode}));
 box.hidden=false;box.setAttribute("aria-busy","true");
 const caption=node("div","web-caption",L("Searching the web…","Buscando en Internet…","Recherche sur le Web…"));
 const expand=node("button","web-expand",L("Search the library and scholarly sources","Ampliar en la biblioteca y fuentes académicas","Consulter la bibliothèque et les sources savantes"));
 expand.type="button";expand.onclick=()=>{if(S.mode==="external")mode("all");S.expandedFor=$("query").value.trim();void search()};
 box.replaceChildren(caption,expand);
 state.dataset.searchId=String(id);state.dataset.searchQuery=query;
 delete state.dataset.firstResultMs;delete state.dataset.completeMs;
 window.VitruviaSearchSnapshot={query,rows:[],searchId:id,complete:false};
 const ctrl=new AbortController(),abort=()=>ctrl.abort(),timer=setTimeout(abort,5600);
 signal.addEventListener("abort",abort,{once:true});
 const valid=()=>id===S.searchId&&!signal.aborted;
 let rows=[];
 try{
  const res=await fetch("/api/web-search",{method:"POST",headers:{"Content-Type":"application/json"},signal:ctrl.signal,
   body:JSON.stringify({q:query,lang:S.lang}),credentials:"omit",referrerPolicy:"no-referrer",cache:"no-store"});
  if(!res.ok)throw Error("web search unavailable");
  const data=await res.json();if(!valid())return;
  rows=data.results.slice(0,24).flatMap(x=>{
   try{
    const u=new URL(x.url);
    if(!/^https?:$/.test(u.protocol)||u.username||u.password)return [];
    return [{type:"web",link:u.href,title:String(x.title),excerpt:String(x.content||""),source:u.hostname.replace(/^www\./,"")}];
   }catch{return []}
  });
  const link=(r,label)=>{const a=node("a",null,label);a.href=r.link;a.target="_blank";a.rel="noopener noreferrer";a.referrerPolicy="no-referrer";return a};
  const content=document.createDocumentFragment();
  const answer=node("div","web-summary");
  for(const a of (data.answer||[]).slice(0,2)){
   const i=rows.findIndex(r=>r.link===a.url&&a.text&&r.excerpt.includes(a.text));if(i<0)continue;
   const p=node("p",null,a.text+" ");p.append(link(rows[i],"["+(i+1)+"] "+rows[i].source));answer.append(p);
  }
  if(answer.childElementCount){
   answer.prepend(node("h2",null,L("Answer from sources","Respuesta de las fuentes","Réponse tirée des sources")));
   answer.append(node("small",null,L("Selected excerpts","Fragmentos seleccionados","Extraits sélectionnés")));content.append(answer);
  }
  const ms=Math.round(performance.now()-S.searchStarted),sites=new Set(rows.map(r=>r.source));
  caption.textContent=rows.length?(data.scope==="web"?"Web":L("Site index","Índice de sitios","Index des sites"))+" · "+rows.length+
   L(" results"," resultados"," résultats")+" · "+sites.size+L(" sites"," sitios"," sites")+" · "+(ms/1000).toFixed(2)+" s":
   L("No close matches. Try fewer words or broaden the search.","Sin resultados cercanos. Probá con menos palabras o ampliá la búsqueda.","Aucun résultat proche. Essayez moins de mots ou élargissez la recherche.");
  if(rows.length){state.dataset.firstResultMs=String(ms);S.firstResultAt=ms}
  for(const [i,r] of rows.entries()){
   const card=node("article","web-result");
   card.append(node("small",null,"["+(i+1)+"] "+r.source),link(r,r.title));
   if(r.excerpt)card.append(node("p",null,r.excerpt));content.append(card);
  }
  box.append(content);
 }catch{
  if(valid())caption.textContent=L("Web search is unavailable. Try the library below.","La web no respondió. Podés ampliar la búsqueda en la biblioteca.","Web indisponible. Consultez la bibliothèque.");
 }finally{
  clearTimeout(timer);signal.removeEventListener("abort",abort);
  if(valid()){
   box.setAttribute("aria-busy","false");state.dataset.completeMs=String(Math.round(performance.now()-S.searchStarted));
   state.textContent=caption.textContent;S.searchComplete=true;
   window.VitruviaSearchSnapshot={query,rows,searchId:id,complete:true,web:true};
  }
 }
}

let conversationState={subject:""};
function search(){
 const promise=searchImpl(),id=S.searchId;
 return promise.catch(error=>{
  if(id!==S.searchId||S.searchController?.signal.aborted)return;
  S.searchComplete=true;
  const state=$("result-state"),list=$("result-list");
  if(state)state.textContent=S.lang==="en"?"Some search sources failed. Please retry.":S.lang==="fr"?"Certaines sources ont échoué. Réessayez.":"Algunas fuentes no respondieron. Volvé a intentar.";
  if(list)list.setAttribute("aria-busy","false");
  console.warn("Vitruvia search failed",error);
 });
}
async function searchImpl(){
 let q=$("query").value.trim();S.searchController?.abort();S.searchController=new AbortController();const searchSignal=S.searchController.signal;const later=task=>window.VitruviaData?window.VitruviaData.defer(task,{signal:searchSignal,delay:45}):Promise.resolve().then(task);S.searchStarted=performance.now();S.firstResultAt=null;S.searchComplete=false;S.cardCache=new Map();S.identifiedSubject=null;const id=++S.searchId;S.visibleResultCount=60;S.facet="";if(!q)return;
 resetWeb();
 const originalQuery=q;
 const planner=window.VitruviaQuestionIntent;
 const turn=planner?.conversationTurn?.(q,conversationState,window.VitruviaUnderstand?.parseQuestion)||{query:q,subject:"",followup:false,requiresContext:false};
 const follow=turn.followup,needsSubject=turn.requiresContext;
 conversationState={subject:turn.subject,topics:turn.topics||[]};q=turn.query;
 S.questionTopics=[];
 const engineTrace=$("result-state");for(const key of ["bm25","e5","torchRank","torchCandidates","e5CompleteMs"])delete engineTrace.dataset[key];
 document.body.classList.remove("vr-fast-local");
 const fastEntry=["all","site","concept","ai"].includes(S.mode)&&S.expandedFor!==q&&window.VitruviaFastLexicon?.lookup(q);
 if(fastEntry){renderFastLexicon(fastEntry,q,id);return;}
 if(needsSubject||(!follow&&window.VitruviaDialogueUI?.contextIntent(q))){
  document.body.classList.add("vitruvia-reading");document.body.classList.remove("vr-direct-reading");
  $("clear-search").hidden=false;$("expand-search-sources").hidden=true;$("answer").hidden=true;$("source-links").replaceChildren();window.VitruviaArticles?.begin?.(q);
  const state=$("result-state"),list=$("result-list");list.replaceChildren();list.setAttribute("aria-busy","false");
  state.textContent=S.lang==="en"?"Please identify the subject of your follow-up.":S.lang==="fr"?"Précisez le sujet de votre question.":"Indique el autor, la obra o el concepto de su repregunta.";state.dataset.searchId=String(id);state.dataset.searchQuery=q;delete state.dataset.firstResultMs;state.dataset.completeMs=String(Math.round(performance.now()-S.searchStarted));S.searchComplete=true;
  history.replaceState(null,"",S.privateMode?"vitruvia.html":"vitruvia.html?"+new URLSearchParams({q,mode:S.mode}));
  const snapshot={query:q,rows:[],academicRows:[],complete:true,searchId:id};
  window.VitruviaSearchSnapshot=snapshot;
  window.dispatchEvent(new CustomEvent("vitruvia:search",{detail:{query:q,originalQuery,semanticQuestion:{kind:"missing-context",subject:q,question:q}}}));
  window.dispatchEvent(new CustomEvent("vitruvia:results",{detail:snapshot}));return;
 }
 if(useWeb(originalQuery))return quickWeb(follow?q:originalQuery,originalQuery,id,searchSignal);
 // Secondary documentary tools are only needed after an explicit academic request.
 window.VitruviaSearchSnapshot=null;
 void ensureCatalogue();
 if(window.VitruviaFeatures){
  $("result-state").textContent=T().waiting;
  await window.VitruviaFeatures.load("documentary").catch(()=>{});
  if(id!==S.searchId||searchSignal.aborted)return;
 }
 const compoundQuestion=window.VitruviaClassicalResearch?.plan(q);
 const lexicalQuestion=compoundQuestion||window.VitruviaSemanticAnswers?.lexicalPlan(q);
 let semanticQuestion=lexicalQuestion||(!window.VitruviaQuestionIntent?.plan(q)?window.VitruviaSemanticAnswers?.plan(q):null);
 if(lexicalQuestion){
  const term=lexicalQuestion.subject;
  document.body.classList.add("vitruvia-reading");document.body.classList.remove("vr-direct-reading");
  $("clear-search").hidden=false;$("expand-search-sources").hidden=true;$("answer").hidden=true;
  $("source-links").replaceChildren();window.VitruviaArticles?.begin?.(term);
  $("results-heading").textContent=S.lang==="en"?"Lexical sources":S.lang==="fr"?"Sources lexicales":"Fuentes léxicas";
  const state=$("result-state"),list=$("result-list");
  state.dataset.searchId=String(id);state.dataset.searchQuery=originalQuery;delete state.dataset.firstResultMs;delete state.dataset.completeMs;
  state.textContent="Consultando el léxico local…";list.replaceChildren();list.setAttribute("aria-busy","true");
  history.replaceState(null,"",S.privateMode?"vitruvia.html":"vitruvia.html?"+new URLSearchParams({q:originalQuery,mode:S.mode}));
  window.VitruviaSearchSnapshot={query:term,rows:[],complete:false,searchId:id,lexical:true};
  window.dispatchEvent(new CustomEvent("vitruvia:search",{detail:{query:term,semanticQuestion,originalQuery,lexical:true}}));
  let rows=[],timer;try{
   const job=compoundQuestion?window.VitruviaClassicalResearch.execute(compoundQuestion,S.lang,searchSignal):window.VitruviaSemanticAnswers.lookupLexical(lexicalQuestion,S.lang,searchSignal).then(row=>row?[row]:[]);
   rows=await Promise.race([job,new Promise(resolve=>{timer=setTimeout(()=>resolve([]),compoundQuestion?6500:3000)})]);
  }catch{}finally{clearTimeout(timer)}
  if(id!==S.searchId||searchSignal.aborted)return;
  S.searchComplete=true;const ms=Math.round(performance.now()-S.searchStarted);
  if(rows.length){for(const row of rows){const article=node("article","result-card"),title=node("h3",null,row.title),p=node("p",null,row.excerpt),a=node("a",null,row.source);a.href=row.link;article.append(title,p,a);list.append(article)}S.firstResultAt=ms;state.dataset.firstResultMs=String(ms)}
  else {const a=node("a",null,"Lexicon");a.href="vitruvia-lexicon.html?q="+encodeURIComponent(term);list.append(a)}
  list.setAttribute("aria-busy","false");state.dataset.completeMs=String(ms);state.textContent=rows.length?"Consulta documental finalizada":"Sin evidencia recuperada en esta consulta";
  const snapshot={query:term,rows,academicRows:rows,complete:true,searchId:id,lexical:true};
  window.VitruviaSearchSnapshot=snapshot;window.dispatchEvent(new CustomEvent("vitruvia:results",{detail:snapshot}));
  if(rows.length||lexicalQuestion.language!=="auto"||compoundQuestion)return;
  semanticQuestion={kind:"definition",subject:term,question:originalQuery};
  S.searchComplete=false;
 }
 if(semanticQuestion)q=semanticQuestion.subject;
 const localConceptRows=window.VitruviaEntityResolver?.documentedConceptRows?.(q,S.lang)||[];
 // Preserve the literal query and seed a documented literary identity independently of remote APIs.
 const literaryQuery=window.VitruviaEntityResolver?.canonicalLiteraryTitle?.(originalQuery);
 if(literaryQuery==="1984 (novela)"){
  localConceptRows.unshift({type:"topic",title:"Nineteen Eighty-Four (1984) — George Orwell",entityCanonical:"Nineteen Eighty-Four",aliases:["1984","1984 book","1984 novel","1984 novela","George Orwell"],author:"George Orwell",source:"The Orwell Foundation",link:"https://www.orwellfoundation.com/the-orwell-foundation/orwell/books-by-orwell/nineteen-eighty-four/",rating:15000,curatedAcademic:true,year:1949,meta:"1949 · Secker & Warburg",excerpt:S.lang==="es"?"Novela distópica publicada en 1949 sobre el poder totalitario, la vigilancia y la manipulación del lenguaje.":S.lang==="fr"?"Roman dystopique publié en 1949 sur le totalitarisme, la surveillance et la manipulation du langage.":"Dystopian novel published in 1949 about totalitarian power, surveillance and manipulation of language."});
  q="1984 book George Orwell";
  semanticQuestion=null;
 }
 q=window.VitruviaEntityResolver?.canonicalConcept?.(q)||q;
 S.semanticRanks=null;
 let questionPlan=window.VitruviaQuestionIntent?.plan(q)||null;
 S.questionTopics=questionPlan?.kind==="comparison"&&questionPlan.queries?.length===2?questionPlan.queries.slice(0,2):questionPlan?.kind==="definition"?[questionPlan.topic]:[];
 const queryTopics=S.questionTopics.slice();
 const comparisonTerms=questionPlan?.kind==="comparison"?queryTopics:[];
 const aiStatus=$("ai-status");if(aiStatus){aiStatus.hidden=true;aiStatus.textContent="";}
 // Reading is an explicit action. Do not send the command to 17 bibliographic providers.
 document.body.classList.toggle("vr-direct-reading",questionPlan?.kind==="reading");
 if(questionPlan?.kind==="reading"){
  document.body.classList.add("vitruvia-reading");
  $("clear-search").hidden=false;
  $("expand-search-sources").hidden=true;
  $("result-list").replaceChildren();
  $("result-list").setAttribute("aria-busy","false");
  $("source-links").replaceChildren();
  $("answer").hidden=true;
  window.VitruviaArticles?.begin?.(q);
  $("results-heading").textContent=S.lang==="en"?"Read the work":S.lang==="fr"?"Lire l’œuvre":"Leer la obra";
  $("result-state").textContent="";
  S.searchComplete=true;
  window.VitruviaSearchSnapshot={query:q,rows:[],complete:true,searchId:id};
  history.replaceState(null,"",S.privateMode?"vitruvia.html":"vitruvia.html?"+new URLSearchParams({q,mode:S.mode}));
  window.dispatchEvent(new CustomEvent("vitruvia:search",{detail:{query:q,originalQuery}}));
  window.VitruviaQuestionIntent?.showReading?.(q);
  return;
 }
 /* Comprension de la consulta antes de preguntar a ninguna fuente: grafia,
    flexion, escritura cruzada, onomastica y citas. Si el modulo no estuviera
    disponible, el buscador sigue funcionando como antes. */
 S.expansion=window.VitruviaPhilology?window.VitruviaPhilology.expand(q,{onomastica:onomastica()}):null;
 // Ordinary searches include books, primary texts and cultural works again.
 // Load their tools in parallel with the first identity; do not restart the query.
 const expanded=S.expandedFor===q||["all","external","ai","concept"].includes(S.mode);
 const broadQuestion=window.VitruviaQuestionIntent?.isBroadQuestion(q)===true;
 const aiCoreReady=["all","ai"].includes(S.mode)?window.VitruviaFeatures?.load("research-core").catch(()=>{}):null;
 const researchReady=expanded?window.VitruviaFeatures?.load(broadQuestion?"research-core":"research").catch(()=>{}):null;
 const expandedButton=$("expand-search-sources");
 if(expandedButton){expandedButton.hidden=expanded;expandedButton.disabled=false;}
 // Mostrar la ficha inicial sin esperar bibliotecas extensas ni APIs secundarias.
 document.body.classList.add("vitruvia-reading");
 window.VitruviaSearchSnapshot={query:q,rows:[]};
 window.dispatchEvent(new CustomEvent("vitruvia:search",{detail:{query:q,semanticQuestion,originalQuery,conversation:follow?{subject:turn.subject||turn.topics?.join(" / "),resolved:turn.query}:null}}));
 const contextualRetrieval=follow?q:window.VitruviaConversation?.retrievalQuery(q)||q;
 if(contextualRetrieval!==q)questionPlan={...questionPlan,kind:"followup",topic:contextualRetrieval,queries:[]};
 $("clear-search").hidden=false;
 restoreFeature();
 $("results-heading").textContent=T().heading;
 $("result-state").title="";
 // Reset once at query start; early authority results must retain their timing.
 const timingState=$("result-state");
 timingState.dataset.searchId=String(id);
 timingState.dataset.searchQuery=q;
 delete timingState.dataset.firstResultMs;delete timingState.dataset.completeMs;
 timingState.dataset.bm25="pending";timingState.dataset.e5="not-requested";timingState.dataset.torchRank=window.VitruviaTorchRank?.version||"unavailable";
 $("result-state").textContent="Identificando el tema y preparando fuentes académicas…";
 $("result-list").setAttribute("aria-busy","true");
 $("result-list").replaceChildren(node("div","empty","Cargando ficha y testimonios documentados…"));
 $("answer").hidden=true;
 window.VitruviaArticles?.begin?.(q);
 history.replaceState(null,"",S.privateMode?"vitruvia.html":"vitruvia.html?"+new URLSearchParams({q:originalQuery,mode:S.mode,...(["all","ai"].includes(S.mode)&&$("ai-method").value==="neural"?{engine:"e5"}:{})}));
 // Start authority lookup immediately, in parallel with loading the large
 // static catalogue; the main results are still rendered in the usual place.
 const earlyIdentity=!questionPlan&&!/[\u0370-\u03ff\u1f00-\u1fff]/.test(q)&&
  ["all","wiki","external","ai"].includes(S.mode)&&window.VitruviaEntityResolver?
  (expanded?window.VitruviaEntityResolver.resolve(q,S.lang):window.VitruviaEntityResolver.resolveFast(q,S.lang)).catch(()=>null):null;
 // Give the academically documented historical subject priority over fuzzy matches.
 const academicPrimary=questionPlan?null:primaryAcademicSubject(q)||localConceptRows[0];
 if(academicPrimary)applyFeatured(academicPrimary,9500,q,q);
 if(localConceptRows.length)display(localConceptRows,q,"Referencia patrimonial documentada · ampliando fuentes");
 // The catalogue remains necessary for reading its actual manuscripts.
 let previewIdentity=null;
 if(earlyIdentity){
  earlyIdentity.then(identity=>{
   if(!identity||id!==S.searchId||searchSignal.aborted||historicalIdentityConflict(q,identity))return;
   previewIdentity=identity;
   S.identifiedSubject=identity;
   const row=authorityResult(identity);
   // La identidad documentada se dibuja primero. La fotografía se verifica por
   // origen y derechos en el módulo iconográfico, nunca por semejanza textual.
   applyFeatured(row,identity.wikidataId?10000:700,q,q);
   if(!window.VitruviaSearchSnapshot?.rows?.length)display([row],q,
    S.lang==="en"?"Verified identity · loading documentary indexes":
    S.lang==="fr"?"Identité documentée · chargement des index":
    "Identidad documentada · ampliando fuentes");
  }).catch(()=>{});
 }
 // Initial search does not wait for the large catalogue.
 // Primary holdings merge after vitruvia:catalogue-core, without restarting external providers.
 if(researchReady){
  let featureTimer;try{await Promise.race([researchReady,new Promise(resolve=>{featureTimer=setTimeout(resolve,1200)})])}finally{clearTimeout(featureTimer)}
  if(id!==S.searchId||searchSignal.aborted)return;
  S.cardCache.clear(); // Source classifications are now available to early cards.
 }
 // Voz griega con equivalente latino documentado en el léxico (εὐρυθμία → eurythmia): se busca también la forma latina.
 if(/[\u0370-\u03ff\u1f00-\u1fff]/.test(q)&&q.split(/\s+/).length<=3){try{S.lexiconPromise=S.lexiconPromise||((window.VitruviaData?window.VitruviaData.json("data/latin-lexicon.json"):fetch("data/latin-lexicon.json").then(r=>r.json())).then(d=>d.entries||[]).catch(e=>{S.lexiconPromise=null;throw e}));S.lexicon=S.lexicon||await S.lexiconPromise;if(searchSignal.aborted||id!==S.searchId)return;
  const fg=x=>String(x||"").normalize("NFD").replace(/\p{M}/gu,"").toLowerCase().replace(/ς/g,"σ");const hit=S.lexicon.find(e=>e.greek&&fg(e.greek)===fg(q));if(hit&&!q.includes(hit.lemma))q=q+" "+hit.lemma}catch{}}
 const authority=questionPlan?null:currentAuthorityFor(q);
 const person=questionPlan?null:(identifyHistoricalPerson(q)||(authority?{id:authority.id,name:authority.personName}:null));
 const generalQuery=questionPlan?.topic||(authority?authority.personName:(window.VitruviaEntityResolver?.subject(topicQuery(q))||topicQuery(q)));
 // Conservar la primera imagen/ficha mientras se integran las fuentes.
 promotePrimaryManuscript(q);
 const mode=S.mode,concept=mode==="concept",internal=["all","site","concept","ai"].includes(mode);
 const engine=window.VitruviaResearchEngine;
 const intent=engine?.classify(q);
 // Una signatura, un manuscrito identificado o un locus exacto se resuelven
 // antes que las coincidencias externas de vocabulario general.
 const focused=!!(intent?.harley||intent?.vitruvian||intent?.locus||intent?.preface);
 // An explicit De architectura locus is a documentary address, not a
 // generic Internet keyword ("locus" also means genetic locus). Keep
 // original corpus/edition retrieval, skip unrelated web providers.
 const exactLocusRequest=internal&&!!intent?.locus&&/^(?:(?:locus|loci|loc\.?)\s*:?\s*)?(?:10|[1-9]|x|ix|viii|vii|vi|iv|iii|ii|i)[.:/][1-9]\d?[.:/][1-9]\d{0,2}$/i.test(q);
 const wikiEnabled=(["all","wiki","external","ai"].includes(mode)||!!person)&&!exactLocusRequest;
 const academicEnabled=["all","external","ai"].includes(mode)&&!exactLocusRequest;
 $("results-heading").textContent=T().heading;$("result-state").textContent=T().waiting;
  $("result-list").setAttribute("aria-busy","true");
 if(!previewIdentity&&!localConceptRows.length)$("result-list").replaceChildren(node("div","empty",T().waiting));$("answer").hidden=true;
 sourceLinks(generalQuery);
 let rows=[...localConceptRows,...onomasticonSubjectRows(q),...authorCatalogueRows(q),...associatedClassicalWorks(q),...classicalSubjectRows(q),
  ...(previewIdentity?[authorityResult(previewIdentity)]:[])];
 if(rows.length)display(rows,q,T().searching);
 // Los repertorios auxiliares actualizan la misma búsqueda sin disparar
 // una segunda ronda de llamadas a Wikipedia, Google Books o Crossref.
 let supplementApplied=false,coreApplied=false,remoteFinished=false;
 function integrateSupplement(){
  if(supplementApplied||id!==S.searchId||searchSignal.aborted)return;
  supplementApplied=true;
  rows.push(...onomasticonSubjectRows(q),...authorCatalogueRows(q),
   ...(internal?[...academicRows(q),...liveBooks(q,concept)]:[]));
  display(rows,q,S.searchComplete?"Catálogo ampliado · fuentes completadas":"Catálogo ampliado · buscando otras fuentes");
 }
 if(S.supplementalReady)integrateSupplement();
 else{
  window.addEventListener("vitruvia:catalogue-supplemental",integrateSupplement,{once:true});
  searchSignal.addEventListener("abort",()=>window.removeEventListener("vitruvia:catalogue-supplemental",integrateSupplement),{once:true});
 }
 // Second stage: merge the first validated catalogue after it has loaded.
 function integrateCore(){
  if(coreApplied||!S.ready||id!==S.searchId||searchSignal.aborted)return;
  coreApplied=true;
  if(internal){
   rows.push(...(focused?[...liveManuscripts(q),...liveHistoricalEditions(q),...liveEditions(q)]:
    [...academicRows(q),...liveBooks(q,concept),...liveManuscripts(q),...liveHistoricalEditions(q),...liveEditions(q),...livePages(q,concept)]));
   if(intent?.preface){
    const book=intent.preface.book;
    const roman=["","I","II","III","IV","V","VI","VII","VIII","IX","X"];
    rows.push({type:"preface",prefacePlaceholder:true,book,prefaceBook:book,
     title:book?"De architectura · Prefacio del Libro "+roman[book]:"De architectura · Prefacios de los diez libros",
     author:"Marco Vitruvio Polión · Biblioteca Vitruviana",
     excerpt:"Consultando el índice filológico de los prefacios…",
     meta:"Texto latino y traducciones editoriales V514 / V554 / V297",
     rating:7000,link:"lector-bilingue.html?edition=recensio-es&locus="+(book||1)+".praef.1"});
   }
  }
  if(remoteFinished)S.searchComplete=true;
  if(rows.length)display(rows,q,remoteFinished?"Catálogo integrado · búsqueda finalizada":"Catálogo local integrado · ampliando fuentes");
 }
 if(S.ready)integrateCore();
 else{
  window.addEventListener("vitruvia:catalogue-core",integrateCore,{once:true});
  searchSignal.addEventListener("abort",()=>window.removeEventListener("vitruvia:catalogue-core",integrateCore),{once:true});
  if(S.ready)integrateCore();
 }
 // Official current-figure disambiguation works in every search mode, including Wikipedia.
 const official=authorityRows(q);
 if(official.length){rows.push(...official);display(rows,q,T().searching)}
 const pending=[];
 if(expanded&&internal&&matchingAuthorWorks(q).length)pending.push(
  hostedAuthorPassages(q).then(rows=>({name:"Pasajes documentados de obras del autor",rows}))
   .catch(e=>({name:"Lecturas de autor no disponibles",rows:[],warnings:[e.message]}))
 );
 // Search historical OCR only for named Vitruvian sources and concepts; do not penalize unrelated web queries.
 const historicalIntent=/\b(?:krohn|rose|cesariano|vitruvio|vitruvius|vitruve|architectura|symmetria|firmitas|utilitas|venustas|ratiocinatio|harley)\b/i.test(q);
 if(historicalIntent&&(expanded||/\b(krohn|rose|cesariano)\b/i.test(q))&&window.VitruviaHistoricalParagraphs&&["all","site","external","concept","ai"].includes(mode)){
  const historicalTerm=q.replace(/\b(?:krohn|rose|cesariano|vitruvio|vitruvius|vitruve|1912|1899|1521|edici[oó]n|edici[oó]nes|de architectura)\b/gi," ").trim();
  if(historicalTerm.length>=3)pending.push(later(()=>window.VitruviaHistoricalParagraphs.search(historicalTerm,{mode:concept?"conceptual":"literal",limit:9})).then(data=>({
   name:"Párrafos históricos OCR · Krohn, Rose y Cesariano",
   rows:data.results.map(p=>({type:"historical-ocr",title:window.VitruviaHistoricalParagraphs.SOURCES[p.edition].title+" · página digital "+p.page,
    author:"OCR histórico · bloque "+p.block,excerpt:brief(p.text,350),meta:"OCR sin verificar · bloque heurístico · página digital "+p.page,
    rating:100+Math.round(p.score*4),link:p.url,source:"Vitruvius · OCR histórico",ocrEvidence:"unverified",ocrPage:p.page})),
   warnings:data.complete?[]:["Algunas fuentes OCR no estaban disponibles"]
  })).catch(e=>({name:"OCR histórico no disponible",rows:[],warnings:[String(e.message||e)]})));
 }
 if(expanded&&["all","external","ai"].includes(mode)&&window.VitruviaExternalTexts){
  pending.push(window.VitruviaExternalTexts.search(generalQuery).then(result=>({
   name:"Búsqueda dentro de textos · Wikisource "+result.sources.join("/"),
   rows:result.rows||[],warnings:result.errors||[]
  })).catch(e=>({name:"Textos externos no disponibles",rows:[],warnings:[String(e.message||e)]})));
 }
 if(expanded&&["all","external","ai"].includes(mode)&&window.VitruviaArchives){
  pending.push(window.VitruviaArchives.search(generalQuery).then(value=>{
   const linked=value.rows||[];
   const portals=!linked.length&&value.reason!=="entity-not-exactly-resolved"&&value.reason!=="authority-not-found"
    ?(value.portals||[]).slice(0,3).map(p=>({
       type:"archive-portal",title:p.title+" · "+generalQuery,
       author:"Catálogo institucional externo",excerpt:"Búsqueda de manuscritos y códices en archivo externo; no se presenta como hallazgo documental verificado.",
       meta:"Consulta externa · confirmar en la institución",link:p.url,source:"Bibliotecas patrimoniales",rating:26
      })):[];
   return {name:"Manuscritos en catálogos de autoridad · "+value.reason,
    rows:[...linked,...portals],warnings:value.warning?[value.warning]:[]};
  }).catch(e=>({name:"Catálogos de manuscritos no disponibles",rows:[],warnings:[String(e.message||e)]})));
 }
 if(["all","ai"].includes(mode)){
  const method=mode==="ai"&&$("ai-method")?.value==="neural"?"neural":"bm25";
  const aiJob=async()=>{
   if(!window.VitruviaAI){let timer;try{await Promise.race([aiCoreReady||Promise.resolve(),new Promise(resolve=>{timer=setTimeout(resolve,8000)})])}finally{clearTimeout(timer)}}
   if(searchSignal.aborted)return {mode:"cancelled",rows:[]};
   if(!window.VitruviaAI?.search)throw Error("BM25/E5 module unavailable");
   const v=await window.VitruviaAI.search(q,{method,targetedOnly:mode==="all",learning:!S.privateMode});
   if(id===S.searchId&&!searchSignal.aborted){timingState.dataset.bm25=v.mode==="not-targeted"?"not-targeted":v.mode==="empty"?"empty":"ran";if(method==="neural")timingState.dataset.e5=v.mode==="neural"?"ran":"fallback"}
   return v;
  };
  pending.push(aiJob().then(v=>({
   name:v.mode==="not-targeted"?"":v.mode==="neural"?"E5 + BM25 · orden neuronal experimental":v.method==="bm25"?"BM25 · recuperación académica calibrada":v.mode==="bm25-fallback"?"BM25 · E5 no disponible":"Búsqueda de documentos",
   rows:v.rows||[],warnings:v.warning?[v.warning]:[]
  })).catch(e=>{if(id===S.searchId&&!searchSignal.aborted)timingState.dataset.bm25="unavailable";return {name:"Modo IA · índice no disponible",rows:[],warnings:[String(e.message||e)]}}));
 }
 // Resolve the subject independently of matching catalog titles.
 // Wikipedia titles and redirects supply canonical names for external retrieval.
 if(!questionPlan&&window.VitruviaEntityResolver&&wikiEnabled){
  pending.push((earlyIdentity||window.VitruviaEntityResolver.resolve(q,S.lang)).then(identity=>{
   if(!identity||historicalIdentityConflict(q,identity))return {name:"Identidad externa no coincidente con el registro histórico",rows:[]};
   return {name:"Autoridad enciclopédica · "+identity.canonical,
    rows:[authorityResult(identity)],identity};
  }).catch(e=>({name:"Resolución de entidad no disponible",rows:[],warnings:[e.message]})));
 }
 if(expanded&&internal&&window.VitruviaAgentic){
  const corpusTask=()=>window.VitruviaAgentic.search(generalQuery);
  const vital=window.VitruviaLocalPriority?.plan(q,S.lexicon)?.focused;
  pending.push((vital?Promise.resolve().then(corpusTask):later(corpusTask)).then(value=>({
   name:"Corpus completo y bibliografía del sitio · "+value.stats.chunks+" pasajes indexados",
   rows:value.rows||[]
  })).catch(e=>({name:"Índice académico no disponible",rows:[],warnings:[e.message]})));
 }
 if(internal){
  pending.push((window.VitruviaData?window.VitruviaData.json("data/latin-lexicon.json"):fetch("data/latin-lexicon.json").then(r=>r.ok?r.json():{entries:[]})).then(d=>{
   const f=x=>norm(String(x||"")).replace(/j/g,"i").replace(/v/g,"u"),q=f(generalQuery).trim();
   S.lexicon=d.entries||[];
   const e=(d.entries||[]).find(x=>[x.lemma,...(x.forms||[]),...(x.aliases||[]),x.greek].filter(Boolean).some(y=>f(y)===q));
   return {name:"Ficha de término",rows:e?[{type:"section",title:"Ficha del término «"+e.lemma+"» en Vitruvio",author:[e.es,e.fr,e.en].filter(Boolean).join(" · "),
    excerpt:"Ficha del léxico enlazada a las ediciones estructuradas del tratado. La presencia de un término en las ediciones no acredita por sí sola su ubicación en un folio manuscrito.",
    meta:"FICHA DE TÉRMINO · BIBLIOTECA VITRUVIANA",rating:3200,link:"termino.html?t="+encodeURIComponent(e.lemma),source:"Biblioteca Vitruviana"}]:[]}}).catch(()=>({name:"Léxico no disponible",rows:[]})));
 }
 if(expanded&&internal){
  pending.push((window.VitruviaData?window.VitruviaData.json("data/laminas-historicas.json?v=20261105-v1"):fetch("data/laminas-historicas.json?v=20261105-v1").then(r=>r.ok?r.json():{entries:[]})).then(d=>{
   const f=x=>norm(String(x||"")),q=f(generalQuery),toks=q.split(/\s+/).filter(t=>t.length>3),loc=intent?.locus||null;
   const rows=(d.entries||[]).map(e=>{const hay=f([e.title,e.author,e.work,e.edition,e.plate,e.folio,e.witness,e.relation].join(" "));
    let r=0;if(loc&&e.locus&&(e.locus===loc||e.locus.startsWith(loc.split(".").slice(0,2).join(".")+".")))r+=120;for(const t of toks)if(hay.includes(t))r+=30;
    return {e,r}}).filter(x=>x.r>=30*Math.max(1,Math.ceil(toks.length/2))||x.r>=120).sort((a,b)=>b.r-a.r).slice(0,6).map(({e,r})=>({type:"section",
     title:e.title+" · "+[e.folio,e.plate].filter(Boolean).join(" · "),author:[e.author,e.work].filter(Boolean).join(", "),
     excerpt:[e.edition,e.witness,e.relation].filter(Boolean).join(" · "),meta:"LÁMINA HISTÓRICA · "+(e.rights||""),rating:60+r,
     link:"iconografia-vitruviana.html#lamina-"+e.id,source:"Atlas iconográfico · láminas"}));
   return {name:"Láminas históricas",rows}}).catch(()=>({name:"Láminas no disponibles",rows:[]})));
 }
 if(internal&&window.ClassicsCorpusSearch?.searchPassages&&window.ClassicsCorpusSearch?.sampleWorkPassages){
  pending.push(later(async()=>{
   // All indexed Bibliotheca sources supplement Vitruvia's own book catalogue.
   // Avoid converting an author's name into a nonexistent literal quotation.
   const normalized=String(q||"").normalize("NFD").replace(/\p{M}/gu,"").toLowerCase().trim();
   const authorIds=normalized==="julio cesar"||normalized==="julius caesar"||normalized==="cesar"?
    ["caesar-gallico","caesar-civili"]:matchingAuthorWorks(q).map(w=>w.id);
   const languageNames={grc:"Griego",la:"Latín",es:"Castellano",en:"Inglés",fr:"Francés"};
   let verified=[];
   const mapVerified=verified=>verified.map((p,index)=>({
    type:"passage",kind:"classic-passage",curatedAcademic:true,exactTextMatch:!authorIds.length&&(!p.term||norm(p.term)===norm(q)),
    semanticVariant:!authorIds.length&&p.term&&norm(p.term)!==norm(q)?p.term:null,matchedQuery:!authorIds.length?p.term:null,matchedTerms:!authorIds.length?p.matchedTerms||[p.term].filter(Boolean):[],
    workId:p.workId,locus:p.locus,edition:p.edition||p.source,sourcePath:p.source,language:p.language,originalText:p.originalText,
    title:p.author+" · "+p.title+" · "+(p.locus||"pasaje"),
    author:(languageNames[p.language]||p.language)+(p.edition?" · "+p.edition:""),
    excerpt:p.excerpt,
    meta:"BIBLIOTHECA · "+(authorIds.length?"PASAJE DE OBRA DEL AUTOR":"COINCIDENCIA TEXTUAL")+" · LOCUS "+p.locus+
     (!authorIds.length&&p.term&&norm(p.term)!==norm(q)?" · "+(S.lang==="en"?"Matched form: ":S.lang==="fr"?"Forme trouvée : ":"Forma encontrada: ")+p.term:""),
    rating:12000-index,link:p.link,
    source:"Bibliotheca Graeca et Latina · "+(p.attribution||"edición indexada")
   }));
   let previewPublished=false;
   const publishPreview=progress=>{
    if(previewPublished||id!==S.searchId||searchSignal.aborted||!progress.rows?.length)return;
    previewPublished=true;const preview=mapVerified(progress.rows.slice(0,12)).map(r=>({...r,corpusPreview:true}));rows.push(...preview);
    display(rows,q,S.lang==="en"?"First documented passages · searching remaining editions":S.lang==="fr"?"Premiers passages documentés · recherche des autres éditions":"Primeros pasajes documentados · ampliando ediciones");
   };
   const identity=person||((previewIdentity?.kind==="person")?{name:previewIdentity.canonical||generalQuery,aliases:previewIdentity.aliases||[]}:null);
   const nero=/^(?:emperador )?(?:neron|nero)(?: romano)?$/.test(normalized);
   const mentionNames=[...new Set((nero?[q,"Nerón","Nero","Neronis","Neronem","Nerone","Neroni","Νέρων","Νέρωνος","Νέρωνα","Νέρωνι"]:[identity?.name,...(identity?.latin_forms||[]),identity?.greek_name,...(identity?.aliases||[])].filter(x=>typeof x==="string"&&norm(x).length>=4&&!/^(?:cesar|caesar|augustus|augusto|imperator|emperor|king|rey)$/i.test(norm(x)))).filter(Boolean))].slice(0,12);
   const isPerson=!!(identity||nero);
   const publish=(progress,complete=false)=>{
    if(id!==S.searchId||searchSignal.aborted||!isPerson)return;
    window.dispatchEvent(new CustomEvent("vitruvia:person-passages",{detail:{query:q,names:mentionNames,rows:(progress.rows||[]).filter(x=>!x.ocr).slice(0,600),checked:progress.checked,total:progress.total,failed:progress.failed,complete}}));
   };
   if(isPerson&&mentionNames.length){
    // The author's own works are not evidence that the author's name occurs in them.
    // Search name forms across the same registered full-text index, independently.
    const mentions=await window.ClassicsCorpusSearch.searchPassages(mentionNames,{
     limit:600,maxPerEdition:40,signal:searchSignal,onProgress:progress=>publish(progress)
    });
    const diagnostics=window.ClassicsCorpusSearch.diagnostics?.()||{};
    publish({rows:mentions,checked:diagnostics.targeted,total:diagnostics.targeted,failed:diagnostics.failed},true);
    if(!authorIds.length)verified=mentions.slice(0,180);
   }
   if(authorIds.length){
    // Author requests return actual passages from that author's catalogued works,
    // labelled as samples, not false matches for the person's name in the text.
    verified=await window.ClassicsCorpusSearch.sampleWorkPassages(authorIds,{
     limit:36,maxPerEdition:2
    });
   }else if(!isPerson||!mentionNames.length){
    const baseTerms=queryTopics.length?queryTopics:[q];
    const spellingGroups=baseTerms.map(term=>[term,...(norm(term)==="logos"?["λόγος"]:[]),...(["all","ai","concept"].includes(mode)?window.VitruviaTorchRank?.variants(term)||[]:[])].slice(0,5));
    const spellings=[...new Set(spellingGroups.flat())].slice(0,12);
    verified=await window.ClassicsCorpusSearch.searchPassages(spellings,{
     limit:180,maxPerEdition:7,includeOCR:false,balanceGroups:comparisonTerms.length?spellingGroups:null,signal:searchSignal,progressLimit:12,onProgress:publishPreview
    });
   }
   if(previewPublished&&id===S.searchId&&!searchSignal.aborted){for(let i=rows.length-1;i>=0;i--)if(rows[i].corpusPreview)rows.splice(i,1)}
   return mapVerified(verified);
  }).then(rows=>({name:"Pasajes de Bibliotheca · originales y traducciones",rows}))
   .catch(e=>({name:"Pasajes de Bibliotheca no disponibles",rows:[],warnings:[String(e.message||e)]})));
 }
 if((expanded||/\b(aparato|apparatus|variante|lectio)\b/i.test(q))&&internal&&window.KuriloApparatus){
  const ap=window.KuriloApparatus,apLimit=/\b(aparato|apparatus|apparat|ecd[oó]tic|nota cr[ií]tica|variante|lectio|krohn|rose)\b/i.test(generalQuery)?14:6;
  pending.push(later(()=>ap.search(generalQuery,{lang:S.lang,limit:apLimit,locus:intent?.locus||null})).then(hits=>({name:"Aparato crítico · ediciones Kurilo",
   rows:(()=>{/* Un bloque por página impresa: los demás de la misma página se cuentan, no se repiten. */
    const seen=new Map(),out=[];for(const e of hits){const k=e.page?e.edition+"#"+e.page:e.id;if(seen.has(k)){seen.get(k).more++;continue}const r=ap.toRow(e,generalQuery,S.lang);r.more=0;seen.set(k,r);out.push(r)}
    for(const r of out)if(r.more){r.title=r.title.replace(/ \(\d+\)$/,"");r.meta+=" · "+(S.lang==="en"?r.more+" more block(s) on this page":S.lang==="fr"?r.more+" autre(s) bloc(s) sur cette page":r.more+(r.more===1?" bloque más en la misma página":" bloques más en la misma página"))}
    return out})()})).catch(e=>({name:"Aparato crítico no disponible",rows:[],warnings:[String(e.message||e)]})));
 }
 if(internal){
  if(engine)pending.push(engine.query(q,{concept,language:S.lang,primaryOnly:!expanded}).then(value=>({name:intent?.preface?"Prefacios y prólogos de Vitruvio":"Loci, léxico y códices",rows:value.rows||[],warnings:value.warnings||[]})).catch(e=>({name:"Índice documental no disponible",rows:[],warnings:[e.message]})));
  else pending.push(passages().then(ps=>({name:"Corpus de Vitruvio",rows:livePassages(ps,q,concept)})).catch(e=>({name:"Corpus no disponible: "+e.message,rows:[]})));
 }
 // Independent scholarly retrieval: do not use Wikipedia as a search engine.
 if((academicEnabled||wikiEnabled)&&!exactLocusRequest){
  const candidate=person?person.name:generalQuery;
  if(!academicEnabled)for(const [name,provider] of [["Crossref",crossref],["Open Library",openLibrary]]){
   pending.push(provider(candidate).then(rows=>({name,rows})).catch(e=>({name:name+" unavailable",rows:[],warnings:[String(e.message||e)]})));
  }
  if(questionPlan?.queries?.length)for(const term of questionPlan.queries.slice(0,3)){
   pending.push(crossref(term).then(rows=>({name:"Comparative evidence · "+term,rows:rows.slice(0,3)})).catch(()=>({name:"Comparative evidence unavailable",rows:[]})));
  }

 }

 if(expanded&&academicEnabled){
  // Pick sources by subject: an art name should not wait on biomedical APIs.
  const route=window.VitruviaWebRouting?.plan(q,S.identifiedSubject)||{providers:["wikidata","crossref","openAlex","openLibrary"]};
  const providers={
   wikidata:()=>wikidata(q),openLibrary:()=>openLibrary(q),googleBooks:()=>googleBooks(q),
   museum:()=>museum(q),crossref:()=>crossref(q),openAlex:()=>openAlex(q),
   gettyAat:()=>gettyAat(generalQuery),europePmc:()=>europePmc(q)
  };
  const names={wikidata:"Wikidata",openLibrary:"Open Library",googleBooks:"Google Books",museum:"The Met",
   crossref:"Crossref",openAlex:"OpenAlex",gettyAat:"Getty AAT",europePmc:"Europe PMC"};
  if(comparisonTerms.length)for(const term of comparisonTerms){pending.push(crossref(term).then(rows=>({name:"Crossref · "+term,rows:rows.slice(0,4)})).catch(()=>({name:"Crossref · "+term+" unavailable",rows:[]})));}
  const started=new Set(route.providers);
  for(const provider of route.providers){
   if(!providers[provider])continue;
   pending.push(providers[provider]().then(rows=>({name:names[provider],rows}))
    .catch(e=>({name:names[provider]+" sin respuesta: "+e.message,rows:[],warnings:[String(e.message||e)]})));
  }
  // La profesión documentada puede conocerse después de mostrar la ficha
  // inicial. Ampliar las fuentes especializadas entonces, sin volver a consultar
  // los proveedores ya iniciados ni inventar la ocupación de la persona.
  if(earlyIdentity&&window.VitruviaWebRouting){
   pending.push(earlyIdentity.then(async identity=>{
    if(!identity||searchSignal.aborted)return {name:"Sin ampliación temática",rows:[]};
    const relevant=window.VitruviaWebRouting.plan(q,identity).providers
     .filter(provider=>providers[provider]&&!started.has(provider));
    const replies=await Promise.allSettled(relevant.map(provider=>providers[provider]()));
    if(searchSignal.aborted)return {name:"Consulta cancelada",rows:[]};
    return {name:"Fuentes especializadas por entidad",rows:replies.flatMap(reply=>
     reply.status==="fulfilled"?reply.value:[]),
     warnings:replies.flatMap((reply,i)=>reply.status==="rejected"?[names[relevant[i]]+": "+String(reply.reason?.message||reply.reason)]:[])};
   }).catch(e=>({name:"Fuentes especializadas no disponibles",rows:[],warnings:[String(e.message||e)]})));
  }
 }
 if(!pending.length){remoteFinished=true;S.searchComplete=!!S.ready;display(rows,q,"Índice interno");return}
 let completed=0,updateTimer=null;
 const sourceWarnings=[];
 await Promise.all(pending.map(p=>p.then(value=>{
  if(id!==S.searchId)return;
  const incoming=value.rows||[];
  if(value.identity&&!historicalIdentityConflict(q,value.identity)){
   S.identifiedSubject=value.identity;
   if(window.VitruviaContextGuard?.isModernIdentity(value.identity)&&
      !window.VitruviaContextGuard.explicitAncientContext(q,value.identity))restoreFeature();
  }
  if(intent?.preface&&incoming.some(r=>r.type==="preface"))rows=rows.filter(r=>!r.prefacePlaceholder);
  rows.push(...incoming);
  // If an exact quotation identifies an indexed work, retrieve its actual
  // catalogued manuscripts automatically, even when the author/title was not typed.
  const workIds=[...new Set(incoming.filter(r=>r.type==="passage"&&r.exactTextMatch&&r.workId).map(r=>r.workId))].slice(0,3);
  for(const workId of workIds){
   const identified=S.works.find(w=>w.id===workId);if(!identified)continue;
   rows.push(...liveManuscripts(identified.title));
   const work=liveBooks(identified.title,false).find(w=>norm(w.title)===norm(identified.title));
   if(work)rows.push(work);
  }
  if(!intent?.preface){if(value.featured)considerFeatured([value.featured],q);else considerFeatured(incoming,q)}
  completed++;
  if(!updateTimer)updateTimer=setTimeout(()=>{
   updateTimer=null;
   if(id===S.searchId)display(rows,q,completed+"/"+pending.length+" fuentes procesadas");
  },100);
  if(value.warnings?.length)sourceWarnings.push(value.name+": "+value.warnings.join("; "));
  else if(/sin respuesta|no disponible/.test(value.name))sourceWarnings.push(value.name);
 })));
 clearTimeout(updateTimer);
 if(id===S.searchId){
  remoteFinished=true;S.searchComplete=!!S.ready;
  const failed=sourceWarnings.length;
  const phase=S.lang==="en"?`Search complete · ${completed-failed}/${pending.length} sources responded${failed?" · some sources unavailable":""}`:
   S.lang==="fr"?`Recherche terminée · ${completed-failed}/${pending.length} sources disponibles${failed?" · certaines sources indisponibles":""}`:
   `Búsqueda finalizada · ${completed-failed}/${pending.length} fuentes respondieron${failed?" · algunas fuentes no disponibles":""}`;
  display(rows,q,phase);
  $("result-state").title=sourceWarnings.join("; ");
  // Deliver lexical results first. E5 is an asynchronous refinement of vetted
  // candidates, never a prerequisite for a first result. No automatic download
  // in private mode or on data-saving connections. Exact fast lexical and
  // reading routes are handled above.
  const explicitE5=$("ai-method")?.value==="neural";

  if(["all","ai"].includes(mode)&&explicitE5&&mode!=="ai"&&!searchSignal.aborted){
   timingState.dataset.e5="pending";
   void (async()=>{
    try{
     const refined=await refineAcademicResults(follow?turn.query:contextualRetrieval!==q?contextualRetrieval:originalQuery,window.VitruviaSearchSnapshot?.academicRows||rows,searchSignal,{budget:32});
     if(id!==S.searchId||searchSignal.aborted)return;
     timingState.dataset.e5=refined?.size?"ran":"fallback";
     timingState.dataset.e5CompleteMs=String(Math.round(performance.now()-S.searchStarted));
     if(refined?.size){const textCompleteMs=timingState.dataset.completeMs;S.semanticRanks=refined;display(rows,q,phase);if(textCompleteMs)timingState.dataset.completeMs=textCompleteMs;timingState.title=sourceWarnings.join("; ")}
    }catch{if(id===S.searchId&&!searchSignal.aborted)timingState.dataset.e5="fallback"}
   })();
  }
 }
}
function language(lang){S.lang=I18N[lang]?lang:"es";document.documentElement.lang=S.lang;
 const t=T();$("lead").textContent=t.lead;$("query").placeholder=t.placeholder;$("submit").textContent=t.submit;
 document.querySelectorAll("button.tab").forEach((b,i)=>{if(t.modes[i])b.textContent=t.modes[i]});
 $("mode-note").textContent=S.mode==="ai"
  ?(S.lang==="en"?"Choose BM25 or experimental E5 reranking. Named works use available full passages; general searches sample compatible registered texts.":S.lang==="fr"?"Choisir BM25 ou le reclassement E5 expérimental. Les œuvres identifiées utilisent les passages disponibles ; les recherches générales échantillonnent les textes compatibles.":"Seleccione BM25 o la reordenación experimental E5. Las obras identificadas utilizan los pasajes disponibles; las búsquedas generales muestrean los textos registrados compatibles.")
  :(t.explain[["all","site","wiki","external","concept"].indexOf(S.mode)]||t.explain[0]);
 const methodTexts={es:["Motor de búsqueda","BM25 · académico, sin descarga","E5 · neuronal, descarga opcional"],en:["Search method","BM25 · academic, no download","E5 · neural, optional download"],fr:["Méthode de recherche","BM25 · académique, sans téléchargement","E5 · neuronal, téléchargement facultatif"]};
 const methodLabels=methodTexts[S.lang]||methodTexts.es;
 $("ai-method-label").textContent=methodLabels[0];
 $("ai-method").options[0].textContent=methodLabels[1];
 $("ai-method").options[1].textContent=methodLabels[2];
 $("ai-help").textContent=({es:"En Todos, la recuperación académica se añade automáticamente a consultas dirigidas. En IA semántica se amplía la búsqueda. E5 multilingüe es opcional y experimental (descarga inicial estimada ≈120 MB, modelo q8). El motor consulta textos compatibles del registro de Bibliotheca; cada consulta informa su cobertura.",en:"In All, academic retrieval is added to targeted queries. Semantic AI extends the search. Multilingual E5 is optional and experimental (first estimated download ≈120 MB, q8 model). The engine uses compatible Bibliotheca registry texts; each search reports coverage.",fr:"En mode Tous, la recherche académique complète les requêtes ciblées. IA sémantique élargit la recherche. E5 multilingue est facultatif et expérimental (premier téléchargement estimé ≈120 Mo, modèle q8). Le moteur consulte les textes compatibles du registre Bibliotheca et indique la couverture de chaque recherche."})[S.lang];
 const ui=UI_TEXT[S.lang]||UI_TEXT.es;
 document.querySelectorAll("[data-i18n]").forEach(el=>{
  const value=ui[el.dataset.i18n];if(value)el.textContent=value;
 });
 const welcome=WELCOME_I18N[S.lang]||WELCOME_I18N.es;
 document.querySelectorAll("[data-landing-key]").forEach(element=>{
  const value=welcome[element.dataset.landingKey];if(value)element.textContent=value;
 });
 if(!document.body.classList.contains("vitruvia-reading"))$("results-heading").textContent=t.idle;
 $("ui-language").value=S.lang;
 if(typeof renderPrivacy==="function")renderPrivacy();
 try{localStorage.setItem("vitruvius-ui-lang",S.lang)}catch{}
 // Keep language, tooltips and downstream reading panels synchronized.
 theme(S.theme);
 document.dispatchEvent(new CustomEvent("vitruvius:language-changed",{detail:{language:S.lang,origin:"vitruvia"}}));
}
function mode(m){S.expandedFor="";S.mode=["all","site","wiki","external","concept","ai"].includes(m)?m:"all";
 document.body.classList.toggle("vitruvia-ai-active",["all","ai"].includes(S.mode));
 {const status=document.getElementById("ai-status");if(status)status.hidden=true;}
 document.querySelectorAll("button.tab").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.mode===S.mode)));
 $("mode-note").textContent=S.mode==="ai"?
 (S.lang==="en"?"BM25 is the default in AI mode; E5 reranking requires a separate opt-in (first download ≈120 MB). Neural ranking is not philological verification.":S.lang==="fr"?"BM25 est le mode par défaut; reclassement E5 sur demande (premier téléchargement ≈120 Mo). Le classement n’est pas une vérification philologique.":"BM25 es el modo predeterminado; E5 requiere selección expresa (primera descarga ≈120 MB). La clasificación neuronal no equivale a cotejo filológico."):
 (T().explain[["all","site","wiki","external","concept"].indexOf(S.mode)]||T().explain[0]);
}
function theme(th){S.theme=th;document.documentElement.dataset.theme=th;
 const control=$("theme");
 control.replaceChildren();
 const icon=document.createElementNS("http://www.w3.org/2000/svg","svg");
 icon.setAttribute("viewBox","0 0 24 24");icon.setAttribute("width","19");icon.setAttribute("height","19");icon.setAttribute("aria-hidden","true");
 icon.setAttribute("fill","none");icon.setAttribute("stroke","currentColor");icon.setAttribute("stroke-width","1.65");
 icon.setAttribute("stroke-linecap","round");icon.setAttribute("stroke-linejoin","round");
 const path=document.createElementNS("http://www.w3.org/2000/svg","path");
 path.setAttribute("d",th==="dark"?"M12 3a9 9 0 1 0 9 9A7 7 0 0 1 12 3Z":"M12 3v2m0 14v2M3 12h2m14 0h2M5.6 5.6l1.4 1.4m10 10 1.4 1.4m0-12.8L17 7m-10 10-1.4 1.4M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z");
 icon.append(path);control.append(icon);
 const descriptions={
  es:th==="dark"?["Activar modo claro","Modo claro"]:["Activar modo oscuro","Modo oscuro"],
  en:th==="dark"?["Switch to light mode","Light mode"]:["Switch to dark mode","Dark mode"],
  fr:th==="dark"?["Activer le mode clair","Mode clair"]:["Activer le mode sombre","Mode sombre"]
 };
 const [name,title]=descriptions[S.lang]||descriptions.es;
 control.setAttribute("aria-label",name);
 control.setAttribute("title",title);
 control.setAttribute("aria-pressed",String(th==="dark"));
 try{localStorage.setItem("vitruvia-theme",th)}catch{}
}

/* Autocompletado local auténtico, con coincidencia de títulos y alias académicos.
   No solicita credenciales ni simula búsquedas remotas. */
function setupAutocomplete(){
 const input=$("query"),menu=$("search-suggestions");if(!input||!menu)return;
 let index=-1,options=[],remote={entities:[],completions:[]},remoteFor="",timer=0,serial=0,previewId="";
 const U=()=>window.VitruviaUnderstand;
 const canonical=[
  ["Don Quijote de la Mancha · Miguel de Cervantes","Don Quijote de la Mancha",["quijote","el quijote","don quijote de la mancha"],"Novela · Cervantes"],
  ["Codex H · Harley MS 2767","Codex H",["harleianus","harlesianus","harley","codex h","2767","harl"] , "Manuscrito"],
  ["Codex H · doble hoja","Codex H doble folio",["codex h","harleianus","doble hoja","doble folio"],"Lector"],
  ["Códices de Vitruvio","códices de Vitruvio",["vitruvius","vitruvio","codice","codex","manuscrito","testigos"],"Catálogo"],
  ["Daniele Barbaro · edición 1567","Barbaro 1567",["barbaro","barbaro 1567","codex barbaro"],"Edición"],
  ["Cesare Cesariano · edición 1521","Cesariano 1521",["cesariano","cesarino","1521"],"Edición"],
  ["Fra Giocondo · edición 1511","Giocondo 1511",["giocondo","jocundus","1511"],"Edición"],
  ["Sulpizio · edición príncipe 1486","Sulpizio 1486",["sulpizio","sulpicio","1486"],"Edición"],
  ["Lucrecio · De rerum natura","Lucrecio",["lucrecio","lucretius","rerum natura"],"Libro"],
  ["Cicerón · De officiis","Cicerón De officiis",["ciceron","cicero","officiis"],"Libro"],
  ["Pitágoras · filósofo y matemático","Pitágoras",["pitagoras","pitágoras","pythagoras"],"Filósofo · Matemático"],
  ["Vitruvio · De architectura","Vitruvio",["vitruvio","vitruvius","de architectura"],"Tratado"]
 ];
 const hide=()=>{menu.hidden=true;menu.classList.remove("has-preview");input.setAttribute("aria-expanded","false");input.removeAttribute("aria-activedescendant");index=-1;options=[]};
 const choose=v=>{input.value=v;hide();search()};
 // Coincidencias del sitio, con tolerancia a errores de tipeo (distancia de edición sobre palabras).
 function local(q){
  const suggestions=[],seen=new Set(),fuzzy=[];
  const add=(label,value,subtitle,rank)=>{
   const key=norm(value);
   if(!key||seen.has(key))return;
   seen.add(key);suggestions.push({label,value,subtitle,rank});
  };
  // Primera pasada: títulos, autores, alias y signaturas con coincidencia literal.
  // La distancia de edición solo se calcula si faltan resultados precisos.
  for(const [label,value,aliases,type] of canonical){
   const labelKey=norm(label),norms=aliases.map(norm);
   if(norms.some(a=>a&&(a.includes(q)||q.includes(a)))||labelKey.includes(q))
    add(label,value,type,labelKey.startsWith(q)?120:75);
   else fuzzy.push({text:norms.join(" "),label,value,subtitle:type,rank:40});
  }
  for(const w of S.works){
   const title=w.title||"",author=w.author||"",aliases=w.aliases||[];
   const titleKey=norm(title),joined=norm([title,author,...aliases].join(" "));
   const subtitle=author+" · "+(verified(w)?"lectura local":"ficha de obra");
   if(joined.includes(q)){
    const alias=aliases.find(a=>norm(a).includes(q));
    add(title,alias&&!titleKey.includes(q)?alias:title,subtitle,
     65+(titleKey===q?42:titleKey.startsWith(q)?18:0)+(alias?8:0));
   }else fuzzy.push({text:joined,label:title,value:title,subtitle,rank:30});
  }
  for(const ms of S.witnesses)if(norm([ms.title,ms.shelfmark,ms.library].join(" ")).includes(q))
   add(ms.title+" · "+ms.shelfmark,ms.shelfmark,ms.library+" · manuscrito",100+(norm(ms.shelfmark).startsWith(q)?22:0));
  for(const ed of S.editions)if(norm([ed.title,ed.editor,ed.year].join(" ")).includes(q))
   add(ed.title,ed.title,ed.year+" · "+(ed.langs||[]).join("/"),50);
  for(const p of S.pages){const title=p.title||"";if(norm(title+" "+p.description).includes(q))
   add(title,title,"Biblioteca digital",35+(norm(title).startsWith(q)?10:0))}
  if(suggestions.length<5&&q.length>=4&&typeof U()?.dist==="function"){
   const helper=U(),distance=(a,b)=>helper.dist(a,b),max=q.length>=7?2:1;
   for(const item of fuzzy){
    if(item.text.split(" ").some(w=>w.length>=4&&distance(w.slice(0,q.length+1),q)<=max))
     add(item.label,item.value,item.subtitle,item.rank);
   }
  }
  return suggestions.sort((a,b)=>b.rank-a.rank||a.label.localeCompare(b.label)).slice(0,5);
 }
 const T3=(es,en,fr)=>S.lang==="en"?en:S.lang==="fr"?fr:es;
 function option(cls,children,onPick,entity){
  const btn=node("button","search-suggestion "+cls);btn.type="button";btn.id="search-suggestion-"+options.length;btn.setAttribute("role","option");btn.setAttribute("aria-selected","false");
  btn.append(...children);btn.addEventListener("pointerdown",e=>e.preventDefault());btn.addEventListener("click",onPick);
  if(entity){btn.dataset.entity=entity.id;btn.addEventListener("pointerenter",()=>preview(entity))}
  options.push(btn);return btn;
 }
 function build(){
  const raw=input.value.trim(),q=norm(raw);index=-1;options=[];menu.replaceChildren();
  if(q.length<2){hide();return}
  const list=node("div","search-suggestions-list");
  const rem=remoteFor===raw?remote:{entities:[],completions:[]};
  // Consult the already loaded, source-attributed ancient onomasticon first.
  // Homonyms returned by Wikidata follow the historical catalogue identity.
  const historical=window.VitruviaHistoricalNames?.find(q,S.people)||[];
  const matchedHistorical=new Set();
  for(const person of historical.slice(0,3)){
   matchedHistorical.add(norm(person.name));
   const translation=window.VitruviaHistoricalNames?.labels(person);
   const subtitle=[person.period,translation?.latin?"Lat. "+translation.latin:"",translation?.greek?"Gr. "+translation.greek:""].filter(Boolean).join(" · ");
   const hit=option("is-entity is-historical",[node("span","sg-main",person.name),node("small","sg-historical-names",subtitle)],()=>choose(person.name));
   hit.dataset.historical=person.id;
   hit.addEventListener("pointerenter",()=>previewHistorical(person));list.append(hit);
  }
  const academicGuard=window.VitruviaEntityResolver?.academicCandidate||(()=>true);
  const remoteEntities=[...rem.entities].filter(e=>academicGuard(raw,e)&&!matchedHistorical.has(norm(e.label)));
  for(const e of remoteEntities){
   const row=option("is-entity",[node("span","sg-main",e.label),node("small",null,e.description)],()=>choose(e.label),e);
   list.append(row);
  }
  for(const c of rem.completions){if(!academicGuard(raw,{title:c}))continue;
   const strong=node("span","sg-main");const low=c.toLowerCase(),pre=raw.toLowerCase();
   if(low.startsWith(pre)){strong.append(c.slice(0,raw.length));strong.append(node("b",null,c.slice(raw.length)))}else strong.append(node("b",null,c));
   list.append(option("is-completion",[node("span","sg-icon","⌕"),strong],()=>choose(c)));
  }
  const loc=local(q).filter(x=>academicGuard(raw,{title:x.label}));
  if(loc.length){list.append(node("div","search-suggestions-title",T3("En la biblioteca · libros, códices y ediciones","In the library · works, manuscripts and editions","Dans la bibliothèque · œuvres, manuscrits et éditions")));
   for(const hit of loc)list.append(option("is-local",[node("span","sg-main",hit.label),node("small",null,hit.subtitle)],()=>choose(hit.value)))}
  if(!options.length&&remoteFor!==raw){list.append(node("div","search-suggestions-title",T3("Buscando sugerencias…","Looking for suggestions…","Recherche de suggestions…")))}
  else if(!options.length){hide();return}
  const pv=node("aside","search-preview");pv.setAttribute("aria-live","polite");
  menu.append(list,pv);
  // El desplegable se abre justo debajo del campo de búsqueda, como en los buscadores generales.
  const form=$("search-form");if(form&&menu.offsetParent!==null||form){menu.style.top=(form.offsetTop+form.offsetHeight+6)+"px"}
  menu.hidden=false;input.setAttribute("aria-expanded","true");
  if(historical[0])previewHistorical(historical[0]);
  else if(remoteEntities[0])preview(remoteEntities[0]);else menu.classList.remove("has-preview");
 }
 // Ancient name forms from the site's onomasticon are historical references,
 // not alleged readings from codex folios.
 function previewHistorical(person){
  const pv=menu.querySelector(".search-preview");if(!pv)return;
  previewId="historical:"+person.id;menu.classList.add("has-preview");
  const labels=window.VitruviaHistoricalNames?.labels(person)||{};
  pv.replaceChildren(node("h3",null,person.name));
  const forms=node("p","sp-ancient-names");
  if(labels.latin)forms.append(node("span",null,"Latín: "+labels.latin));
  if(labels.greek)forms.append(node("span",null,"Griego: "+labels.greek));
  if(forms.childNodes.length)pv.append(forms);
  if(person.period)pv.append(node("p","sp-dates",person.period));
  if(person.summary)pv.append(node("p","sp-extract",person.summary));
  const action=node("button","sp-more",T3("Ver más ›","See more ›","Voir plus ›"));action.type="button";
  action.addEventListener("pointerdown",ev=>ev.preventDefault());action.addEventListener("click",()=>choose(person.name));pv.append(action);
  if(person.source&&/^https:\/\//.test(person.source)){
   const source=node("a","sp-source",person.sourceLabel||T3("Fuente biográfica","Biographical source","Source biographique"));
   source.href=person.source;source.target="_blank";source.rel="noopener noreferrer";pv.append(source);
  }
 }
 // Ficha de vista previa (columna derecha del desplegable): descripción, fechas y resumen enciclopédico.
 async function preview(e){
  const pv=menu.querySelector(".search-preview");if(!pv||!U())return;previewId=e.id;menu.classList.add("has-preview");
  pv.replaceChildren(node("h3",null,e.label),node("p","sp-desc",e.description||""));
  window.VitruviaMathematics?.render(pv,e.label);
  const f=await U().facts(e.id,S.lang).catch(()=>null);if(previewId!==e.id||!f)return;
  const yrs=[f.birth?.year,f.death?.year].filter(Boolean).join(" – ");
  const where=[f.birthPlace?.label,f.deathPlace?.label].filter(Boolean).join(" · ");
  if(yrs||where)pv.append(node("p","sp-dates",[yrs,where].filter(Boolean).join(" · ")));
  const tags=[...f.occupations.slice(0,2),...f.movements.slice(0,2),...f.genres.slice(0,2)].map(x=>x.label);
  if(tags.length)pv.append(node("p","sp-tags",tags.join(" · ")));
  if(f.wiki){const sm=await U().summary(f.wiki,f.wikiLang).catch(()=>null);if(previewId!==e.id)return;
   const imgURL=sm?.thumbnail?.source;
   if(typeof imgURL==="string"&&/^https:\/\//.test(imgURL)){
    const img=node("img","sp-portrait");img.src=imgURL;img.alt=e.label;img.loading="lazy";img.decoding="async";img.style.cssText="width:100%;height:155px;object-fit:contain;border-radius:6px;margin:5px 0";
    pv.append(img);
    const row=[...menu.querySelectorAll(".search-suggestion.is-entity")].find(x=>x.dataset.entity===e.id);
    if(row&&!row.querySelector("img")){const thumb=node("img","sg-thumbnail");thumb.src=imgURL;thumb.alt="";thumb.loading="lazy";thumb.decoding="async";thumb.style.cssText="width:40px;height:40px;object-fit:cover;flex-shrink:0;border-radius:4px";row.prepend(thumb)}
   }
   if(sm?.extract)pv.append(node("p","sp-extract",sm.extract.length>300?sm.extract.slice(0,300).replace(/\s\S*$/,"")+"…":sm.extract))}
  const more=node("button","sp-more",T3("Ver más ›","See more ›","Voir plus ›"));more.type="button";
  more.addEventListener("pointerdown",ev=>ev.preventDefault());more.addEventListener("click",()=>choose(e.label));pv.append(more);
  pv.append(node("p","sp-source",T3("Fuente: Wikidata y Wikipedia","Source: Wikidata and Wikipedia","Source : Wikidata et Wikipédia")));
 }
 async function fetchRemote(){
  const raw=input.value.trim(),me=++serial;if(raw.length<2||!U()||S.privateMode||useWeb(raw))return;
  const r=await U().suggest(raw,S.lang).catch(()=>null);if(me!==serial||input.value.trim()!==raw)return;
  remote=r||{entities:[],completions:[]};remoteFor=raw;if(document.activeElement===input)build();
 }
 const paint=()=>{options.forEach((b,i)=>b.setAttribute("aria-selected",String(i===index)));if(index>=0){input.setAttribute("aria-activedescendant",options[index].id);options[index].scrollIntoView({block:"nearest"});
  const selected=options[index],historic=selected.dataset.historical;
  if(historic){const person=S.people.find(x=>x.id===historic);if(person)previewHistorical(person)}
  const id=selected.dataset.entity;if(id){const e=remote.entities.find(x=>x.id===id);if(e)preview(e)}}else input.removeAttribute("aria-activedescendant")};
 input.addEventListener("input",()=>{
  S.expandedFor="";clearTimeout(timer);
  if(useWeb(input.value)){serial++;hide();return}
  build();if(!S.privateMode)timer=setTimeout(fetchRemote,350);
 });
 input.addEventListener("focus",()=>{if(input.value.trim().length>=2&&!useWeb(input.value)){build();if(!S.privateMode&&remoteFor!==input.value.trim())fetchRemote()}});
 input.addEventListener("keydown",e=>{
  if(menu.hidden)return;
  if(e.key==="ArrowDown"||e.key==="ArrowUp"){if(!options.length)return;e.preventDefault();index=(index+(e.key==="ArrowDown"?1:-1)+options.length)%options.length;paint()}
  else if(e.key==="Escape"){e.preventDefault();hide()}
  else if(e.key==="Enter"&&index>=0){e.preventDefault();options[index].click()}
 });
 document.addEventListener("pointerdown",e=>{if(!menu.contains(e.target)&&e.target!==input)hide()});
 $("search-form").addEventListener("submit",()=>{clearTimeout(timer);serial++;hide()});
}
setupAutocomplete();

/* Clear the query, cancel old requests and restore the landing page. */
const clearControl=$("clear-search"),clearAll=$("clear-all"),searchInput=$("query"),privacy=$("search-privacy");
function updateClearControl(){
 const empty=!searchInput.value.trim();
 clearControl.hidden=empty;clearAll.hidden=empty;
}
function clearSearch(options){
 resetWeb();
 conversationState={subject:""};S.questionTopics=[];
 document.body.classList.remove("vr-fast-local");
 S.expandedFor="";
 const preserveUrl=options?.preserveUrl===true;
 S.searchController?.abort();
 ++S.searchId;searchInput.value="";updateClearControl();
 window.VitruviaSearchSnapshot=null;
 const menu=$("search-suggestions");menu.hidden=true;menu.replaceChildren();
 searchInput.setAttribute("aria-expanded","false");searchInput.removeAttribute("aria-activedescendant");
 document.body.classList.remove("vitruvia-reading","vr-direct-reading");
 window.dispatchEvent(new Event("vitruvia:clear"));
 if(!preserveUrl)history.replaceState(null,"","vitruvia.html");
 $("result-list").replaceChildren(node("div","empty",T().idle));
 $("result-list").setAttribute("aria-busy","false");
 $("results-heading").textContent=T().idle;
 $("result-state").textContent="";
 $("source-links").replaceChildren();
 $("answer").hidden=true;
 if(window.VitruviaArticles)window.VitruviaArticles.render([],"");
 restoreFeature();if(!preserveUrl)searchInput.focus();
}
function renderPrivacy(){
 privacy.setAttribute("aria-pressed",String(S.privateMode));
 privacy.textContent=(S.lang==="en"?"◇ Private query: ":S.lang==="fr"?"◇ Recherche privée : ":"◇ Consulta privada: ")+(S.privateMode?(S.lang==="en"?"on":S.lang==="fr"?"activée":"activada"):(S.lang==="en"?"off":S.lang==="fr"?"désactivée":"desactivada"));
 privacy.title=S.lang==="en"?"Does not retain the query in the address bar. External providers still receive the search terms. Not end-to-end encryption.":S.lang==="fr"?"La requête n’est pas conservée dans l’URL. Les services externes reçoivent toujours les termes ; pas de chiffrement de bout en bout.":"No guarda la búsqueda en la URL. Las fuentes externas siguen recibiendo los términos; no es cifrado de extremo a extremo.";
}
searchInput.addEventListener("input",updateClearControl);
searchInput.addEventListener("keydown",ev=>{if(ev.key==="Escape"&&!ev.defaultPrevented&&searchInput.value.trim()){ev.preventDefault();clearSearch()}});
clearControl.addEventListener("click",clearSearch);
clearAll.addEventListener("click",clearSearch);
privacy.addEventListener("click",()=>{
 S.privateMode=!S.privateMode;
 try{localStorage.setItem("vitruvia-private-url",S.privateMode?"1":"0")}catch{}
 const q=searchInput.value.trim();
 history.replaceState(null,"",S.privateMode?"vitruvia.html":q?"vitruvia.html?"+new URLSearchParams({q,mode:S.mode,...(["all","ai"].includes(S.mode)&&$("ai-method").value==="neural"?{engine:"e5"}:{})}):"vitruvia.html");
 renderPrivacy();
});
updateClearControl();renderPrivacy();

bindAcademia();
$("search-form").addEventListener("submit",e=>{e.preventDefault();search()});
$("ai-method").addEventListener("change",()=>{if(["all","ai"].includes(S.mode)&&$("query").value.trim())search()});
$("ui-language").addEventListener("change",e=>{language(e.target.value);if($("query").value.trim())search()});
$("theme").addEventListener("click",()=>theme(S.theme==="dark"?"light":"dark"));
document.querySelectorAll("button.tab").forEach(b=>b.addEventListener("click",()=>{mode(b.dataset.mode);if($("query").value.trim())search()}));
document.querySelectorAll("button[data-q]").forEach(b=>b.addEventListener("click",()=>{$("query").value=b.dataset.q;search();document.querySelector("#results").scrollIntoView({behavior:"smooth",block:"start"})}));
try{const saved=localStorage.getItem("vitruvius-ui-lang");if(I18N[saved])S.lang=saved;const savedTheme=localStorage.getItem("vitruvia-theme");if(savedTheme==="light")S.theme="light";S.privateMode=localStorage.getItem("vitruvia-private-url")==="1"}catch{}
theme(S.theme);
const params=new URLSearchParams(location.search);mode(params.get("mode")||"all");$("ai-method").value=params.get("engine")==="e5"?"neural":"bm25";language(S.lang);
// Show a linked search immediately; never overwrite what the reader typed
// during asynchronous loading of the local catalogues.
const initialQuery=params.get("q")||"";
if(initialQuery)$("query").value=initialQuery;
const bootSearchId=S.searchId;
paintMetricSnapshot();
// General web searches do not need the full bibliographic catalogues.
if(initialQuery&&S.searchId===bootSearchId&&$("query").value.trim()===initialQuery)void search();
window.addEventListener("popstate",()=>{
 const p=new URLSearchParams(location.search);
 mode(p.get("mode")||"all");
 $("ai-method").value=p.get("engine")==="e5"?"neural":"bm25";
 const q=p.get("q")||"";
 $("query").value=q;
 if(q)void search();
 else clearSearch({preserveUrl:true});
});
})();

