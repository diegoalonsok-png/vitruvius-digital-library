import {normalize,roman} from './search-core.mjs';
import {appendScholarlyWorkbench} from './concordance-academic.mjs';
const $=x=>document.querySelector(x),idx=new Map();let passages=[],total=0,filtered=[],visible=0,indirect=false,latinTotal=0,greekTotal=0,specialTotal=0,specialKinds=new Set();const bookWords=new Map();
const greekLatin={ 'γεωμετρια':['geometria','geometriae','geometriam','geometricus','geometrica','geometricam','geometrici','geometricis','geometricorum','geometri'], 'γεωμετρικη':['geometria','geometric'], 'συμμετρια':['symmetria','symmetriae','symmetriam','symmetriarum'], 'αρχιτεκτονικη':['architectura','architecturae','architecturam','architecti','architectus'], 'ευρυθμια':['eurythmia','eurythmiae','eurythmiam']};
const greekAliases={ 'γεωμετρια':'γεωμετρία','γεωμετρικη':'γεωμετρική','συμμετρια':'συμμετρία','αρχιτεκτονικη':'ἀρχιτεκτονική','ευρυθμια':'εὐρυθμία'};

const key=x=>normalize(x).replace(/ς/g,'σ');
const rx=/[\p{L}\p{M}]+/gu,lat=/^\p{Script=Latin}+$/u,gr=/^[\p{Script=Greek}\p{M}]+$/u;
const meanings={loci:'Forma flexionada de locus; lugar, sitio o posición.',locus:'Lugar, emplazamiento o posición.',symmetria:'Conmensurabilidad y proporción de las partes.',machina:'Máquina o instrumento mecánico.',architectura:'Arquitectura como disciplina y práctica.',ordinatio:'Ordenación modular o disposición.'};
const el=(tag,text,parent)=>{const x=document.createElement(tag);if(text!==null)x.textContent=text;if(parent)parent.append(x);return x;};
function build(data){passages=data.passages||[];for(const p of passages){const source=String(p.latin||'');for(const char of source.match(/[^\p{L}\p{M}\p{N}\p{Z}\p{P}\p{Cc}]/gu)||[]){specialTotal++;specialKinds.add(char);}for(const m of source.matchAll(rx)){const raw=m[0];if(!/\p{L}/u.test(raw))continue;if(!lat.test(raw)&&!gr.test(raw))continue;total++;bookWords.set(Number(p.book),(bookWords.get(Number(p.book))||0)+1);if(lat.test(raw))latinTotal++;else if(gr.test(raw))greekTotal++;const k=key(raw);if(!idx.has(k))idx.set(k,{key:k,forms:new Map(),sites:new Map(),script:gr.test(raw)?'greek':'latin'});const e=idx.get(k);e.forms.set(raw,(e.forms.get(raw)||0)+1);if(!e.sites.has(p.locus))e.sites.set(p.locus,{p,count:0});e.sites.get(p.locus).count++;}}}

// Sugerencias ortográficas: nunca se mezclan con la concordancia literal.
function distance(a,b,max=3){if(Math.abs(a.length-b.length)>max)return max+1;let prev=Array.from({length:b.length+1},(_,i)=>i);for(let i=1;i<=a.length;i++){const cur=[i];let low=cur[0];for(let j=1;j<=b.length;j++){cur[j]=Math.min(prev[j]+1,cur[j-1]+1,prev[j-1]+(a[i-1]===b[j-1]?0:1));low=Math.min(low,cur[j]);}if(low>max)return max+1;prev=cur;}return prev[b.length];}
function suggestions(q,script,book){const max=q.length<5?1:q.length<9?2:3;const available=[...idx.values()].filter(e=>(script==='all'||e.script===script)&&(!book||[...e.sites.values()].some(x=>x.p.book==book))).map(e=>({term:e.key,score:distance(q,e.key,max),frequency:[...e.forms.values()].reduce((a,b)=>a+b,0)}));if(script!=='latin')for(const term of Object.keys(greekLatin))available.push({term,score:distance(q,term,max),frequency:0});return available.filter(x=>x.score<=max&&x.term!==q).sort((a,b)=>a.score-b.score||b.frequency-a.frequency||a.term.localeCompare(b.term)).slice(0,6);}
function showSuggestions(q,script,book){let panel=$('#spelling-suggestions');if(!panel){panel=document.createElement('div');panel.id='spelling-suggestions';panel.setAttribute('aria-live','polite');$('#summary').after(panel);}panel.replaceChildren();if(!q||indirect)return;const choices=suggestions(q,script,book);if(!choices.length)return;el('strong',filtered.length?'Otras formas parecidas: ':'Quizás buscabas: ',panel);choices.forEach((choice,i)=>{const button=el('button',choice.term,panel);button.type='button';button.style.cssText='margin:5px;padding:6px 10px;border:1px solid #bca878;background:#fff;cursor:pointer;color:#182d3e';button.addEventListener('click',()=>{$('#q').value=choice.term;refresh();$('#q').focus();});});}

function showStatistics(q,book,script){let line=$('#corpus-statistics');if(!line){line=document.createElement('p');line.id='corpus-statistics';line.style.cssText='border-top:1px solid #b8aea0;border-bottom:1px solid #b8aea0;padding:8px 2px;margin:12px 0;font-size:13px;line-height:1.7;color:#293c4b';$('#summary').after(line);}const fmt=n=>n.toLocaleString('es-AR');let message='Corpus V514 · Latín: '+fmt(latinTotal)+' palabras · Griego: '+fmt(greekTotal)+' palabras · Signos especiales: '+fmt(specialTotal)+' ('+fmt(specialKinds.size)+' distintos)';if(q){const exact=filtered.filter(x=>!x.approximate&&!x.e.equivalence).reduce((n,x)=>n+x.count,0);const comparable=filtered.filter(x=>!x.approximate&&!x.e.equivalence);const denominator=[...idx.values()].filter(e=>(script==='all'||e.script===script)&&(!book||[...e.sites.values()].some(v=>v.p.book==book))).length;if(indirect)message+=' · «'+$('#q').value.trim()+'»: equivalencias latinas (no ocurrencias griegas literales)';else if(comparable.length)message+=' · «'+$('#q').value.trim()+'»: '+fmt(exact)+' apariciones · '+fmt(comparable.length)+' formas coincidentes de '+fmt(denominator)+' formas indexadas';else message+=' · «'+$('#q').value.trim()+'»: 0 coincidencias literales';}line.textContent=message;line.title='Palabras: secuencias de letras registradas en el texto latino V514. Signos especiales: caracteres Unicode que no son letras, números, espacios ni puntuación común.';}
function refresh(){const q=key($('#q').value.trim()),book=$('#book').value,script=$('#script').value;filtered=[...idx.values()].map(e=>({e,sites:[...e.sites.values()].filter(s=>!book||s.p.book==book)})).filter(x=>x.sites.length&&(!q||x.e.key.includes(q))&&(script==='all'||script===x.e.script));indirect=false;
if(q&&script!=='latin'&&!filtered.length&&greekLatin[q]){
 const forms=new Set(greekLatin[q].map(key));
 const sites=new Map(),spellings=new Map();let count=0;
 for(const p of passages){if(book&&p.book!=book)continue;let n=0;for(const m of String(p.latin||'').matchAll(rx)){if(!forms.has(key(m[0])))continue;n++;spellings.set(m[0],(spellings.get(m[0])||0)+1);}if(n){sites.set(p.locus,{p,count:n});count+=n;}}
 if(count){filtered=[{e:{key:q,forms:spellings,sites,script:'greek',equivalence:greekAliases[q]},sites:[...sites.values()],count}];indirect=true;}
}
if(q&&!filtered.length&&!indirect&&q.length>=4){
 const best=suggestions(q,script,book).filter(x=>x.score<=2).slice(0,4);
 const matched=best.map(c=>idx.get(c.term)).filter(Boolean);
 filtered=matched.map(e=>({e,sites:[...e.sites.values()].filter(x=>!book||x.p.book==book),approximate:true})).filter(x=>x.sites.length);
}
for(const item of filtered)item.count=item.sites.reduce((n,s)=>n+s.count,0);filtered.sort($('#order').value==='freq'?(a,b)=>b.count-a.count||a.e.key.localeCompare(b.e.key):(a,b)=>a.e.key.localeCompare(b.e.key));visible=0;$('#words').replaceChildren();showMore();$('#summary').textContent=total.toLocaleString('es-AR')+' palabras gráficas · '+idx.size.toLocaleString('es-AR')+' formas distintas · '+passages.length+' pasajes · '+filtered.length+' formas con el filtro actual.';if(filtered.length)detail(filtered[0]);else $('#detail').textContent='No se documenta esa forma en el texto indexado. La búsqueda de equivalencias griego-latín se ofrece para términos seleccionados y no reemplaza las concordancias literales.';if(indirect)$('#summary').textContent+=' Coincidencias por equivalencia griego–latín (no apariciones literales griegas).';if(filtered.some(x=>x.approximate))$('#summary').textContent+=' Sugerencias aproximadas por error de escritura; selecciona una forma para su concordancia exacta.';showSuggestions(q,script,book);showStatistics(q,book,script);}
function showMore(){const area=$('#words');for(const item of filtered.slice(visible,visible+120)){const button=el('button',null,area);const form=[...item.e.forms].sort((a,b)=>b[1]-a[1])[0][0];el('span',form,button);el('span',String(item.count),button);button.addEventListener('click',()=>{if(item.approximate){$('#q').value=item.e.key;refresh();}else detail(item);});}visible=Math.min(visible+120,filtered.length);$('#more').hidden=visible>=filtered.length;}
function detail(item){const e=item.e,root=$('#detail');root.replaceChildren();root.dataset.entryKey=e.key;const forms=[...e.forms].map(([k,n])=>k+' ('+n+')').join(' · ');el('h3',e.equivalence||[...e.forms.keys()][0],root);if(e.equivalence)el('p','Equivalencia griego–latín: se muestran formas latinas realmente documentadas; el término griego solicitado no se cuenta como una aparición literal.',root);el('p',item.count+' apariciones en '+item.sites.length+' loci.',root);el('p','Grafías originales: '+forms,root);el('p',meanings[e.key]?'Glosa orientativa: '+meanings[e.key]:'Definición: véase el diccionario a continuación (lema, glosa y enlaces).',root);const dict=el('a','Consultar Logeion ↗',root);dict.href='https://logeion.uchicago.edu/'+encodeURIComponent(e.equivalence||[...e.forms.keys()][0]);dict.target='_blank';dict.rel='noopener noreferrer';enrich(item,root);dispersion(item.e,root);for(const site of item.sites){const p=site.p,box=el('div',null,root);box.className='passage';const a=el('a','Vitr., De arch. '+roman(p.book)+'.'+p.chapter+'.'+p.section+' — '+site.count+' apariciones',box);a.href='lector-bilingue.html?edition=recensio-es&locus='+encodeURIComponent(p.locus)+'&q='+encodeURIComponent([...e.forms.keys()][0]);const para=el('p',null,box);para.lang='la';for(const part of String(p.latin||'').split(/([\p{L}\p{M}]+)/u)){if(key(part)===e.key||Boolean(e.equivalence&&[...e.forms.keys()].some(f=>key(f)===key(part)))){const mark=el('mark',part,para);mark.style.setProperty('background-color','#ffe15a','important');mark.style.setProperty('color','#162a40','important');mark.style.setProperty('font-weight','700');mark.style.setProperty('padding','0 2px');}else para.append(document.createTextNode(part));}}}
const initialQuery=new URLSearchParams(location.search).get('q');if(initialQuery)$('#q').value=initialQuery;
for(const id of ['q','book','script','order'])$('#'+id).addEventListener(id==='q'?'input':'change',refresh);
$('#more').addEventListener('click',showMore);
fetch('data/structured/recensio-es.json').then(r=>{if(!r.ok)throw Error('No se pudo cargar el corpus');return r.json()}).then(data=>{build(data);refresh();$('#status').textContent='Índice preparado a partir de V514.';}).catch(e=>$('#status').textContent='Error: '+e.message);
/* Diccionario (Lewis & Short / LSJ), otras formas del mismo lema y exportación CSV de la concordancia. */
let latGloss=null;const lg=()=>latGloss||(latGloss=fetch('data/classics-lexicon/vitruvius-la.json').then(r=>r.ok?r.json():null).catch(()=>null));
const fold=x=>String(x||'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/v/g,'u').replace(/j/g,'i');
const occurrenceCount=e=>[...e.sites.values()].reduce((n,x)=>n+x.count,0);
function lexiconLink(word,mode='etimologia'){
 return 'vitruvia-lexicon.html?q='+encodeURIComponent(word)+'&mode='+encodeURIComponent(mode);
}
function relatedPassages(host,entry){
 for(const site of entry.sites.values()){
  const p=site.p,box=el('div',null,host);box.className='passage';
  const form=[...entry.forms.keys()][0];
  const a=el('a','De architectura '+roman(p.book)+'.'+p.chapter+'.'+p.section+' — '+site.count+' apariciones',box);
  a.href='lector-bilingue.html?edition=recensio-es&locus='+encodeURIComponent(p.locus)+'&q='+encodeURIComponent(form);
  const para=el('p',null,box),wanted=new Set([...entry.forms.keys()].map(key));para.lang='la';
  for(const part of String(p.latin||'').split(/([\\p{L}\\p{M}]+)/u)){
   if(wanted.has(key(part)))el('mark',part,para);
   else para.append(document.createTextNode(part));
  }
 }
}
function addSharing(tools,item,word){
 const url=new URL(location.href);url.searchParams.set('q',word);
 const title='Lexicon Vitruvianum — '+word+' ('+item.count+' apariciones)';
 const message=title+'\\n'+url.href;
 const add=(label,fn)=>{const b=el('button',label,tools);b.type='button';b.addEventListener('click',fn)};
 add('Imprimir / guardar PDF',()=>window.print());
 add('Enviar por correo',()=>{window.location.href='mailto:?subject='+encodeURIComponent(title)+'&body='+encodeURIComponent(message)});
 add('WhatsApp',()=>window.open('https://wa.me/?text='+encodeURIComponent(message),'_blank','noopener,noreferrer'));
 const a=el('a','Estudiar en Vitruvia Lexicon ↗',tools);a.href=lexiconLink(word);a.className='lexicon-study-link';
}
function enrich(item,root){
 const e=item.e,first=e.equivalence||[...e.forms.keys()][0];
 const tools=el('div',null,root);tools.className='lexicon-tools';
 addSharing(tools,item,first);
 queueMicrotask(()=>{if(root.isConnected&&root.dataset.entryKey===e.key)appendScholarlyWorkbench(item,root)});
 const csv=el('button','Descargar concordancia (CSV)',tools);csv.type='button';
 csv.addEventListener('click',()=>{const q=v=>'"'+String(v).replace(/"/g,'""')+'"';const rows=[['forma','locus','apariciones','pasaje latino','fuente']];
  for(const site of item.sites)rows.push([first,site.p.locus,site.count,site.p.latin,'Vitruvio, De architectura, texto latino V514 (D. Kurilo)']);
  const blob=new Blob(['\ufeff'+rows.map(r=>r.map(q).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='lexicon-'+fold(first).replace(/[^\p{L}\p{N}]+/gu,'-')+'.csv';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),2000)});
 const panel=el('div',null,root);panel.className='lexicon-dictionary';
 if(window.ClassicalLexicon)window.ClassicalLexicon.renderPanel(panel,first,{lang:e.script==='greek'?'grc':'la',work:'vitruvius'});
 if(e.script!=='greek')lg().then(d=>{
  if(!d||!root.isConnected||root.dataset.entryKey!==e.key)return;
  const lem=d.forms[fold(first)];if(!lem?.length)return;
  const family=[...idx.values()].filter(x=>x.script==='latin'&&(d.forms[fold([...x.forms.keys()][0])]||[]).some(l=>lem.includes(l)));
  if(!family.length)return;
  family.sort((a,b)=>occurrenceCount(b)-occurrenceCount(a)||a.key.localeCompare(b.key));
  const lemma=(d.lemmas[lem[0]]?.h||lem[0]).split(' ')[0];
  const p=el('p',null,root);p.className='lexicon-family';p.append('Otras formas del mismo lema ('+lemma+'): ');
  family.filter(x=>x!==e).forEach((x,i)=>{
   if(i)p.append(' · ');
   const word=[...x.forms.keys()][0],b=el('button',word+' ('+occurrenceCount(x)+')',p);
   b.type='button';b.addEventListener('click',()=>{$('#q').value=x.key;refresh()});
  });
  tools.after(p);
  const section=el('section',null,root);section.className='lexicon-related-concordance';
  el('h4','Todas las concordancias del lema '+lemma,section);
  el('p','Cada variante muestra sus apariciones literales en V514. Abre una variante para desplegar todos los pasajes; los enlaces llevan al lector bilingüe.',section);
  for(const x of family){
   const details=el('details',null,section),word=[...x.forms.keys()][0];
   el('summary',word+' — '+occurrenceCount(x)+' apariciones en '+x.sites.size+' loci',details);
   const link=el('a','Estudiar «'+word+'» en Vitruvia Lexicon ↗',details);
   link.href=lexiconLink(word);
   details.addEventListener('toggle',()=>{if(details.open&&!details.dataset.loaded){details.dataset.loaded='1';relatedPassages(details,x)}});
  }
 });
}

/* Distribución del término en los diez libros: frecuencia absoluta, frecuencia normalizada por 10 000 palabras
   de cada libro y coeficiente de dispersión D de Juilland (1 = repartido de modo uniforme; 0 = concentrado en un libro).
   Se calcula sobre todos los loci del término en V514, con independencia del filtro por libro. */
function dispersion(e,root){
 const books=[...bookWords.keys()].filter(b=>b>=1&&b<=10).sort((a,b)=>a-b);if(books.length<2)return;
 const counts=new Map(books.map(b=>[b,0]));for(const v of e.sites.values()){const b=Number(v.p.book);if(counts.has(b))counts.set(b,counts.get(b)+v.count)}
 const norm=books.map(b=>bookWords.get(b)?counts.get(b)/bookWords.get(b)*10000:0);
 const mean=norm.reduce((a,b)=>a+b,0)/norm.length;const sd=Math.sqrt(norm.reduce((a,x)=>a+(x-mean)**2,0)/norm.length);
 const D=mean>0?Math.max(0,1-(sd/mean)/Math.sqrt(norm.length-1)):0;const max=Math.max(...norm,1e-9);
 const fmt=(n,d=1)=>n.toLocaleString('es-AR',{minimumFractionDigits:d,maximumFractionDigits:d});
 const box=el('section',null,root);box.className='lx-dispersion';box.setAttribute('aria-labelledby','lx-disp-h');
 const h=el('h4','Distribución en los diez libros',box);h.id='lx-disp-h';
 const t=el('table',null,box);const cap=el('caption','Apariciones por libro de V514 y frecuencia por 10 000 palabras de cada libro',t);
 const hr=el('tr',null,el('thead',null,t));for(const x of ['Libro','Apariciones','Por 10 000','Proporción'])el('th',x,hr).scope='col';
 const tb=el('tbody',null,t);books.forEach((b,i)=>{const r=el('tr',null,tb);el('th',roman(b),r).scope='row';el('td',String(counts.get(b)),r);el('td',fmt(norm[i],2),r);
  const c=el('td',null,r);const bar=el('span',null,c);bar.className='lx-bar';bar.style.width=Math.round(norm[i]/max*100)+'%';bar.setAttribute('aria-hidden','true')});
 el('p','Dispersión D de Juilland: '+fmt(D,2)+' (1 = uso repartido por igual entre los libros; 0 = concentrado en uno). Las cifras describen la edición V514, no los manuscritos.',box).className='lx-disp-note';
}
