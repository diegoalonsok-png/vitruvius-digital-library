/* Traducción automática del resto de la página cuando la interfaz no está en castellano.
 * Las etiquetas con diccionario propio ya se traducen solas; este módulo completa los textos que quedan en
 * castellano (paneles, resultados, fichas) con el traductor integrado del navegador (API Translator de Chrome,
 * en el propio equipo). No traduce latín ni griego, campos de formulario ni código; al volver al castellano
 * se restaura el texto original. Si el navegador no tiene traductor, deja una nota discreta.
 */
(()=>{
 'use strict';
 if(window.PageAutoTranslate)return;
 const root=document.documentElement;
 // Page-level "notranslate" protects source documents against external
 // browser page translation. It must NOT disable the site's own selector.
 // Skip original-source nodes individually rather than disabling the page.
 const originals=new WeakMap(),mine=new WeakSet(),cache=new Map();
 const SKIP='script,style,noscript,textarea,input,select,option,code,pre,svg,iframe,cite,blockquote,dfn,abbr,.catalog-list,.search-results,.reader-transcript,.scholarly-text,.passage-text,.parallel-passage,.parallel-translation-text,.cl-translation-output,.academic-inline-translation-output,#passages,#translation-text,#other-translations,[data-original-language],[data-content-language],[lang|="la"],[lang|="grc"],[lang|="el"],.cl-translation-output,.academic-inline-translation-output,#passages,.study,.biblio-table,[data-citation],[data-person],[data-author],[data-editor],[data-title],[itemscope],[contenteditable],:not(html)[translate=no],.notranslate,[lang="la"],[lang="grc"],[lang^="la-"],[lang="he"],[lang="arc"],.vtp-la,.latin,#ui-language';
 const ES=/\b(el|la|los|las|del|por|para|con|una|uno|como|más|pero|sus|este|esta|estos|desde|sobre|entre|también|según|hasta|donde|cuando|porque|sin|muy|edición|ediciones|libro|libros|página|páginas|fuente|fuentes|buscar|leer|consultar|traducción|obra|obras|siglo|destacado|biblioteca|documentación|carpeta|privacidad|borrar|sesión|búsqueda|dictar|explorar|universidades|investigación|fichas|secciones|lecturas|testimonios|imágenes|manuscrito|códice|códices|resultados|instalar|leer|ver|abrir|cerrar)\b/i;
 const ACC=/[áéíóúñ¿¡]/i;
 const looksSpanish=t=>{const s=t.trim();if(s.length<3||!/[a-záéíóúñ]/i.test(s))return false;const hits=(s.match(/\b(el|la|los|las|del|por|para|con|una|como|más|pero|sus|este|esta|desde|sobre|entre|también|según|sin|muy)\b/gi)||[]).length;return ES.test(s)&&(hits>=1||ACC.test(s)||s.split(/\s+/).length<=6)||(ACC.test(s)&&s.split(/\s+/).length<=4)};
 let translator=null,target='es',generation=0,loading=null,noted=false;
 const rendered=new WeakMap();
 async function getTranslator(lang){
  if(!self.Translator)return null;
  try{const av=await self.Translator.availability({sourceLanguage:'es',targetLanguage:lang});if(av==='unavailable')return null;return await self.Translator.create({sourceLanguage:'es',targetLanguage:lang})}catch{return null}
 }
 function textNodes(scope){
  const out=[];const w=document.createTreeWalker(scope,NodeFilter.SHOW_TEXT,{acceptNode:n=>{const p=n.parentElement;if(!p||p.closest(SKIP))return NodeFilter.FILTER_REJECT;if(mine.has(n))return NodeFilter.FILTER_REJECT;return looksSpanish(n.nodeValue)?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_SKIP}});
  let n;while((n=w.nextNode()))out.push(n);return out;
 }
 async function translateScope(scope){
  if(target==='es'||!translator)return;
  const epoch=generation,lang=target,engine=translator;
  for(const n of textNodes(scope)){
   if(epoch!==generation||lang!==target||engine!==translator)return;
   if(!n.isConnected||mine.has(n)||n.parentElement?.closest(SKIP))continue;
   const src=n.nodeValue;const key=lang+'|'+src;
   let out=cache.get(key);
   if(out==null){try{out=await engine.translate(src.trim());if(typeof out!=='string'||!out.trim())continue;if(cache.size>2000)cache.clear();cache.set(key,out)}catch{continue}}
   if(epoch!==generation||lang!==target||engine!==translator)return;
   // A fixed editorial translation or dynamic component may have updated the
   // node during the request. Never replace that newer content.
   if(!n.isConnected||n.nodeValue!==src||mine.has(n)||n.parentElement?.closest(SKIP))continue;
   if(!originals.has(n))originals.set(n,src);
   const value=src.replace(src.trim(),out);
   mine.add(n);rendered.set(n,value);n.nodeValue=value;
  }
 }
 function restore(){
  const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;
  while((n=w.nextNode())){if(originals.has(n)){if(n.nodeValue===rendered.get(n))n.nodeValue=originals.get(n);originals.delete(n);rendered.delete(n);mine.delete(n)}}
 }
 async function sync(){
  const lang=(root.lang||'es').slice(0,2);
  if(!['es','en','fr'].includes(lang))return;
  if(lang===target&&(lang==='es'||translator||loading))return;
  const epoch=++generation;
  target=lang;translator=null;loading=null;restore();
  if(lang==='es')return;
  const pending=getTranslator(lang);loading=pending;
  const engine=await pending;
  if(epoch!==generation||lang!==target){try{engine?.destroy?.()}catch{}return}
  loading=null;translator=engine;
  if(!translator){if(!noted){noted=true;const p=document.createElement('p');p.id='auto-translate-note';p.style.cssText='position:fixed;left:12px;bottom:64px;z-index:50;max-width:320px;font:12px/1.4 Arial,sans-serif;background:#222;color:#eee;padding:8px 10px;border-radius:8px;opacity:.92';p.textContent=lang==='fr'?'Une partie du contenu reste en espagnol : ce navigateur n’a pas de traducteur intégré. Chrome récent le traduit automatiquement.':'Some content remains in Spanish: this browser has no built-in translator. Recent versions of Chrome translate it automatically.';document.body.append(p);setTimeout(()=>p.remove(),9000)}return}
  translateScope(document.body);
 }
 let t=0;
 new MutationObserver(recs=>{
  if(recs.some(r=>r.type==='attributes'&&r.target===root))return void sync();
  if(target==='es'||!translator)return;
  clearTimeout(t);t=setTimeout(()=>{for(const r of recs)for(const n of r.addedNodes){if(n.nodeType===1)translateScope(n);else if(n.nodeType===3&&n.parentElement&&!mine.has(n))translateScope(n.parentElement)}},250);
 }).observe(document.documentElement,{attributes:true,attributeFilter:['lang'],subtree:true,childList:true,characterData:false});
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(sync,800),{once:true});else setTimeout(sync,800);
 window.PageAutoTranslate={sync,restore};
})();
