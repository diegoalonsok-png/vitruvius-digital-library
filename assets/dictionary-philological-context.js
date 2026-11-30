/* Shared dictionary commentary: reuse existing Lexicon references; no automatic critical claims. */
(()=>{
"use strict";
const url=new URL("../data/lexicon/",document.currentScript.src);
let texts,history;
const norm=s=>String(s||"").normalize("NFD").replace(/\p{M}/gu,"").toLowerCase().replace(/ς/g,"σ").trim();
const load=name=>fetch(new URL(name,url)).then(r=>{if(!r.ok)throw Error(r.status);return r.json()});
const el=(tag,text)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;return e};
const a=(label,href)=>{const e=el("a",label);e.href=href;e.target="_blank";e.rel="noopener noreferrer";return e};
const labels={
es:{heading:"Contexto filológico y filosófico",original:"Texto original",translation:"Traducción editorial",ecd:"Ecdótica",herm:"Hermenéutica",exeg:"Exégesis",source:"Consultar texto fuente",note:"Extracto contrastado con la fuente enlazada. No se ha realizado un cotejo de manuscritos; no se afirman variantes críticas.",history:"Tradición filosófica",summary:"Síntesis interpretativas; no citas textuales.",none:"No hay comentario específico documentado para este lema. Consultá sus ocurrencias y los instrumentos filológicos.",corpus:"Pasajes y traducciones en Lexicon",collation:"Taller ecdótico",notebook:"Cuaderno exegético"},
en:{heading:"Philological and philosophical context",original:"Original text",translation:"Editorial translation",ecd:"Textual criticism",herm:"Hermeneutics",exeg:"Exegesis",source:"Read source text",note:"Excerpt checked against the linked text. Manuscripts have not been collated; no critical variants are asserted.",history:"Philosophical tradition",summary:"Interpretive summaries, not direct quotations.",none:"No documented commentary for this headword yet. Consult its occurrences and the philological tools.",corpus:"Passages and translations in Lexicon",collation:"Textual criticism workshop",notebook:"Exegetical notebook"},
fr:{heading:"Contexte philologique et philosophique",original:"Texte original",translation:"Traduction éditoriale",ecd:"Ecdotique",herm:"Herméneutique",exeg:"Exégèse",source:"Consulter le texte source",note:"Extrait vérifié dans le texte lié. Aucun manuscrit n’a été collationné ; aucune variante critique n’est affirmée.",history:"Tradition philosophique",summary:"Synthèses interprétatives, non citations littérales.",none:"Aucun commentaire documenté pour ce lemme. Consultez les occurrences et les instruments philologiques.",corpus:"Passages et traductions dans Lexicon",collation:"Atelier ecdotique",notebook:"Cahier exégétique"}
};
window.VitruviaDictionaryContext={async render(container,word,lang,locale){
 const l=labels[locale]?locale:"en",t=labels[l],k=norm(word);
 const section=el("section");section.style.cssText="border-top:1px solid #7776;padding-top:12px;margin-top:14px";container.append(section);
 section.append(el("h3",t.heading));
 const nav=el("p"),base="vitruvia-lexicon.html";
 nav.append(a(t.corpus,base+"?mode=palabra&lang="+encodeURIComponent(lang)+"&q="+encodeURIComponent(word))," · ",a(t.collation,base+"#collatio")," · ",a(t.notebook,base+"#exegesis"));section.append(nav);
 if(!texts)texts=load("dictionary-passage-context.json?v=1").catch(()=>{texts=null;return null});
 if(!history)history=load("philosophical-context.json?v=20261130-passages-v1").catch(()=>{history=null;return null});
 const [d,h]=await Promise.all([texts,history]);if(!section.isConnected)return;
 const entry=d?.entries?.find(e=>e.aliases?.some(x=>norm(x)===k)),historical=h?.entries?.find(e=>e.aliases?.some(x=>norm(x)===k));
 const value=v=>v?.[l]||v?.en||v?.es||"";
 function paragraph(parent,label,text){const p=el("p");p.append(el("strong",label+" · "),text);parent.append(p)}
 if(!entry&&!historical){section.append(el("p",t.none));return}
 for(const p of entry?.passages||[]){
  const article=el("article");article.style.cssText="border:1px solid #7775;border-radius:10px;padding:14px;margin:12px 0";
  article.append(el("h4",value(p.author)+" · "+p.reference));
  const original=el("p",p.original);original.lang="grc";original.style.cssText="font:22px/1.65 Georgia,serif";
  article.append(el("small",t.original),original);
  paragraph(article,t.translation,value(p.translation));
  paragraph(article,t.ecd,t.note);
  paragraph(article,t.herm,value(p.hermeneutics));
  paragraph(article,t.exeg,value(p.exegesis));
  article.append(a(t.source,p.url));section.append(article);
 }
 const covered=new Set((entry?.passages||[]).map(p=>norm(p.original).replace(/[^\p{L}]/gu,"")));
 for(const p of historical?.passages||[]){
  const normalized=norm(p.greek).replace(/[^\p{L}]/gu,"");
  if(covered.has(normalized)||[...covered].some(x=>x.length>20&&normalized.length>20&&(x.includes(normalized)||normalized.includes(x))))continue;
  // A differing reading is not labelled a manuscript variant without witness evidence.
  if((entry?.passages||[]).some(x=>x.reference.includes("DK 21 B23")&&String(p.reference).includes("DK 21 B23")))continue;
  const article=el("article");article.style.cssText="border:1px solid #7775;border-radius:10px;padding:14px;margin:12px 0";
  article.append(el("h4",p.author+" · "+p.reference));
  const original=el("p",p.greek);original.lang="grc";original.style.cssText="font:22px/1.65 Georgia,serif";
  article.append(el("small",t.original),original);
  paragraph(article,t.translation,p.translations?.[l]||p.translations?.en||"");
  paragraph(article,t.ecd,({es:"Extracto del repertorio editorial. Consultar la fuente; cotejo de testimonios pendiente.",en:"Excerpt from the editorial repertory. Consult the source; witness collation pending.",fr:"Extrait du répertoire éditorial. Consulter la source ; collation des témoins à faire."})[l]);
  paragraph(article,t.herm,l==="es"?p.comment:p.commentEn||p.comment);
  paragraph(article,t.exeg,({es:"Análisis particular del pasaje pendiente; consultar el cuaderno exegético.",en:"Detailed passage analysis pending; consult the exegetical notebook.",fr:"Analyse détaillée du passage à compléter ; consulter le cahier exégétique."})[l]);
  if(p.url)article.append(a(t.source,p.url));section.append(article);
 }
 if(historical){const view=l==="es"?historical:historical.en||historical;
  section.append(el("h4",t.history),el("p",view.summary),el("small",t.summary));
  for(const r of historical.readings||[]){const v=l==="es"?r:r.en||r;const p=el("p");p.append(el("strong",v.author+" · "),v.meaning," — ",r.url?a(v.reference,r.url):v.reference);section.append(p)}
 }
}};
})();
