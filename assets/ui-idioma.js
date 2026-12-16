/* Idioma de interfaz en todo el sitio.
   1. Las etiquetas con diccionario propio (global-language.js, i18n.js y los de
      cada página) se traducen como siempre.
   2. Lo que quede en castellano lo completa page-autotranslate.js con el
      traductor integrado del navegador (Chrome, en el propio equipo); latín,
      griego, citas y siglas no se tocan y al volver a ES se restaura el original.
   3. Si la página no tiene selector de idioma ni de tema, se monta la pastilla
      de Lexicon (secondary-reader-controls.js), la misma en todas partes. */
(()=>{
"use strict";
if(window.VitruviusUIIdioma)return;window.VitruviusUIIdioma=true;
const base=(()=>{const s=document.currentScript||document.querySelector('script[src*="ui-idioma.js"]');try{return new URL(".",s.src).href}catch{return "assets/"}})();
const cargar=(archivo,marca)=>{if(document.querySelector('script[src*="'+marca+'"]'))return;const s=document.createElement("script");s.src=base+archivo;s.defer=true;document.head.append(s)};
const KEY="vitruvius-ui-lang";
const valid=l=>["en","es","fr"].includes(l);
const readLanguage=()=>{try{const saved=localStorage.getItem(KEY);return valid(saved)?saved:"en"}catch{return "en"}};
// ui-lang is deliberately separate from lang, which many readers use for source texts.
try{const requested=new URL(location.href).searchParams.get("ui-lang");if(valid(requested))localStorage.setItem(KEY,requested)}catch{}
let lang=readLanguage();
// Interface choices are not reading languages, corpus filters, or translation targets.
const contentSelector='[data-content-language],#lang,#language,#text-language,#reader-top-text-lang,#edition-version,#translation-language,#source-language,#target-language,.cl-translation-tools select,.script-triple-pane select';
const uiSelector='[data-ui-language],.header-languages select,.site-global-language select,#language-toggle,#classic-ui-language,#atlas-language-select,#secondary-language,#ui-language,#reader-ui-language';
function isInterfaceSelector(s){
 if(!s?.matches||s.matches(contentSelector)||s.closest('[data-content-language],.cl-translation-tools,.academic-inline-translation-output'))return false;
 const values=[...s.options].map(o=>o.value.toLowerCase()).filter(Boolean);
 if(!['en','es','fr'].every(l=>values.includes(l)))return false;
 if(s.matches(uiSelector))return true;
 // Legacy controls must explicitly identify the interface and offer only UI locales.
 return values.every(valid)&&/(?:interface|interfaz|interface utilisateur|ui[-_ ]?lang|idioma[-_ ]?ui)/i.test(s.id+' '+(s.getAttribute('aria-label')||''));
}
function iniciar(){
 // Un selector propio de la página (aunque sus opciones se llenen después) evita
 // montar una segunda pastilla: se comprueba tras la carga, por opciones o por nombre.
 const tieneSelector=()=>[...document.querySelectorAll("select")].some(isInterfaceSelector);
 const decidir=()=>{
  const raw=(location.pathname.split("/").pop()||"index.html").toLowerCase();
  const page=raw.endsWith(".html")?raw:raw+".html";
  // Primary applications already have their own language and theme controls.
  const primary=new Set(["index.html","vitruvia.html","vitruvia-lexicon.html","bibliotheca-graeca-latina.html","indices-locorum.html"]);
  if(primary.has(page))return;
  if(!tieneSelector()&&!document.getElementById("vitruvius-secondary-toolbar"))cargar("secondary-reader-controls.js?v=20261112-pastilla","secondary-reader-controls.js");
 };
 if(document.readyState==="complete")setTimeout(decidir,600);else window.addEventListener("load",()=>setTimeout(decidir,600),{once:true});
 cargar("site-language-coverage.js?v=20261216-fixed-glossary-v4","site-language-coverage.js");
 cargar("page-autotranslate.js?v=20261216-race-guard-v5","page-autotranslate.js");
 // Cualquier selector de idioma del sitio deja el idioma en <html lang>, que es lo que sigue el traductor.
 document.addEventListener("vitruvius:language-changed",e=>{const l=e.detail?.language;if(["es","en","fr"].includes(l)){lang=l;document.documentElement.lang=l;try{localStorage.setItem(KEY,l)}catch{}}});
 // Selectores propios de una página (atlas, iconografía…): avisan al resto del sitio.
 document.addEventListener("change",e=>{
  const s=e.target;if(!(s instanceof HTMLSelectElement)||!isInterfaceSelector(s))return;
  const l=s.value.toLowerCase().slice(0,2);
  if(["es","en","fr"].includes(l)&&lang!==l)document.dispatchEvent(new CustomEvent("vitruvius:language-changed",{detail:{language:l,origin:"ui-idioma"}}));
  // The fallback owns its translator; do not create duplicate engines here.
  if(l!=="es")window.PageAutoTranslate?.sync?.();
 },true);
 /* Una sola pastilla: si está la de Lexicon (idioma + color), los selectores de
    idioma propios de la página se ocultan pero siguen funcionando: la pastilla
    los mueve a la vez, y su traductor propio hace el trabajo de siempre. */
 const ajenos=()=>[...document.querySelectorAll("select")].filter(s=>s.id!=="secondary-language"&&!s.closest("#vitruvius-secondary-toolbar")&&isInterfaceSelector(s));
 const unificar=()=>{
  if(!document.getElementById("vitruvius-secondary-toolbar"))return;
  for(const s of ajenos()){
   // Never hide a parent that can contain theme controls, buttons or text.
   if(!s.hidden){s.hidden=true;s.dataset.idiomaUnificado="1"}
  }
 };
 new MutationObserver(unificar).observe(document.body,{childList:true,subtree:true});
 setTimeout(unificar,300);
 document.addEventListener("vitruvius:language-changed",e=>{
  const l=e.detail?.language;if(!["es","en","fr"].includes(l))return;
  for(const s of ajenos())if(s.value!==l&&[...s.options].some(o=>o.value===l)){s.value=l;s.dispatchEvent(new Event("change",{bubbles:true}))}
 });
 document.addEventListener("ov-locale-changed",e=>{const l=e.detail?.lang;if(valid(l)&&lang!==l)document.dispatchEvent(new CustomEvent("vitruvius:language-changed",{detail:{language:l,origin:"ov-locale"}}))});
 // The interface locale is global and persistent, regardless of which reader is open.
 // Reapply it after navigation and when another tab changes the preference.
 const synchronize=(next,origin)=>{
  if(!["es","en","fr"].includes(next))return;
  lang=next;
  if(document.documentElement.lang!==next)document.documentElement.lang=next;
  document.querySelectorAll('select').forEach(s=>{
   if(!isInterfaceSelector(s)||![...s.options].some(o=>o.value===next)||s.value===next)return;
   s.value=next;
   s.dispatchEvent(new Event("change",{bubbles:true}));
  });
  document.dispatchEvent(new CustomEvent("vitruvius:language-changed",{detail:{language:next,origin}}));
 };
 window.addEventListener("storage",e=>{if(e.key===KEY&&["es","en","fr"].includes(e.newValue))synchronize(e.newValue,"storage")});
 window.addEventListener("pageshow",()=>{let saved=lang;try{saved=localStorage.getItem(KEY)||lang}catch{};if(["es","en","fr"].includes(saved))synchronize(saved,"navigation")});
 synchronize(readLanguage(),"initial");
 setTimeout(()=>synchronize(readLanguage(),"initial-controls"),1200);
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",iniciar,{once:true});else iniciar();
})();
