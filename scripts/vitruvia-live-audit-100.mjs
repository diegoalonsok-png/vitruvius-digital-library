// Browser audit of the deployed site. No mocked search responses.
import { chromium } from 'playwright';
import fs from 'node:fs/promises';
const base=process.env.VITRUVIA_URL||'https://vitruvius-digital-library.org/vitruvia';
const chains=[
[['¿Qué significa symmetria en Vitruvio?','symmetria'],['Muéstrame el pasaje latino','symmetria'],['¿Qué significa para Alberti?','alberti'],['Compáralo con decor','decor']],
[['¿Qué significa logos?','logos|λόγος'],['¿Qué significa para Heráclito?','heracl'],['Compáralo con nous','nous|νοῦς'],['Dame las fuentes de ambos','logos|nous|λόγος']],
[['Compara firmitas y utilitas','firmitas|utilitas'],['¿Qué tienen en común?','firmitas|utilitas'],['El segundo','utilitas'],['Muéstrame el pasaje original','utilitas']],
[['¿Quién escribió De architectura?','vitruv'],['Leer De architectura','architectura'],['¿Qué es la eurythmia?','eurythmia|euritmia'],['Dame ejemplos de eurythmia en Vitruvio','eurythmia|euritmia']],
[['¿Quién fue Cicerón?','cicer'],['¿Y sus libros?','cicer|officiis'],['¿Cuándo murió?','cicer|43'],['Dame las fuentes','cicer']],
[['¿Cuál fue el lugar de nacimiento de Homero?','homer|homero|smyrna|esmirna'],['Leer la Ilíada','iliad|ilíada'],['Compara la Ilíada y la Odisea','iliad|odise|odys'],['El segundo','odise|odys']],
[['¿Quién diseñó la Villa Savoye?','corbusier|savoye'],['Le Corbusier','corbusier'],['¿Y sus plantas arquitectónicas?','corbusier|savoye'],['¿Y sus obras?','corbusier']],
[['Compara el orden dórico y jónico','doric|dóric|jónic|ionic'],['¿En qué se diferencian?','doric|dóric|jónic|ionic'],['El primero','doric|dóric'],['Dame las fuentes','doric|dóric']],
[['¿Qué es la gnosis?','gnos'],['¿Qué significa para Valentín?','valent'],['Compáralo con el platonismo','platon'],['Dame las fuentes de ambos','gnos|platon']],
[['¿Quién fue Plotino?','plotin'],['¿Y sus obras?','plotin|ennead|enéada'],['¿Qué es el Uno en Plotino?','plotin|uno|one'],['Compara Plotino y Porfirio','plotin|porfir|porphy']],
[['Pink Floyd','pink floyd'],['List their albums','pink floyd|dark side|wall'],['¿Y sus canciones?','pink floyd|song'],['¿Y sus fuentes?','pink floyd']],
[['Bach','bach'],['¿Y sus obras?','bach|goldberg'],['Compara Bach y Händel','bach|handel|händel'],['El segundo','handel|händel']],
[['Claude Monet','monet'],['¿Y sus cuadros?','monet|lilies|nenúfar'],['Compara Monet y Manet','monet|manet'],['¿Qué tienen en común?','monet|manet']],
[['¿Quién fue Akenatón?','akhenat|akenat|ajenat|amenhotep'],['¿Y sus templos?','aten|atón|akhenat|akenat'],['Gran himno a Atón','aten|atón'],['Compara Atón y Amón','aten|atón|amon|amón']],
[['¿Quién fue Julio César?','caesar|césar|cesar'],['¿Y sus batallas?','caesar|césar|cesar|alesia'],['Leer Guerra de las Galias','gallic|galias'],['Compara César y Augusto','caesar|césar|cesar|august']],
[['mundus','mundus'],['λόγος','λόγος|logos'],['ψυχή','ψυχή|psyche|alma|soul'],['ratio','ratio']],
[['Qui a écrit l’Iliade ?','homer|homère|iliad'],['Quand est né Platon ?','platon|plato'],['Où est né Aristote ?','aristot|stagir'],['Qui a conçu la Villa Savoye ?','corbusier|savoye']],
[['What year was Cicero born?','cicer|106'],['Who is the author of Republic?','plato|republic'],['Who was the architect of Villa Rotonda?','palladio|rotonda'],['In which city was Virgil born?','virgil|mantua|mantova']],
[['Harley MS 2767','harley|2767'],['¿Y sus folios?','harley|2767'],['Codex H','harley|codex|2767'],['Vitruvio 1.2.4','1.2.4|symmetria']],
[['¿Cómo construían los acueductos romanos?','aqueduct|acueduct|roman'],['Frontino De aquaeductu','frontin|aquaeduct'],['Leer De aquaeductu','frontin|aquaeduct'],['Compara Frontino y Vitruvio','frontin|vitruv']],
[['¿Por qué cayó el Imperio romano?','roman|roma'],['Compara Augusto y Constantino','august|constantin'],['El segundo','constantin'],['¿Y su cronología?','constantin']],
[['¿Qué relación existe entre logos y mythos?','logos|mythos|mito'],['Dame las fuentes de ambos','logos|mythos|mito'],['¿En qué se diferencian?','logos|mythos|mito'],['El primero','logos']],
[['¿Quién fue Euclides?','euclid'],['¿Y sus obras?','euclid|element'],['Leer los Elementos','element'],['Compara geometría y aritmética','geometr|arithm|aritm']],
[['Quiero leer el Quijote de la Mancha','quijot'],['¿Quién escribió Don Quijote?','cervantes'],['Miguel de Cervantes','cervantes'],['¿Y sus obras?','cervantes']],
[['¿Qué diferencia hay entre un templo y una basílica romana?','templ|basil'],['¿Cómo funcionaba el teatro romano?','theat|teatr'],['¿Qué significa decor?','decor'],['Dame ejemplos de decor en Vitruvio','decor']]
];
if(chains.flat().length!==100)throw Error('Expected 100 cases');
const browser=await chromium.launch({headless:true});const results=[];
async function audit(chain,index){
 const context=await browser.newContext({locale:'en-US'});const page=await context.newPage();const errors=[];
 page.on('pageerror',e=>errors.push(e.message));let opened=false;
 try{
  await page.goto(base,{waitUntil:'domcontentloaded',timeout:45000});
  await page.locator('#query').waitFor({state:'visible',timeout:15000});opened=true;
 }catch(e){for(let j=0;j<chain.length;j++)results.push({id:index*4+j+1,query:chain[j][0],status:'not-executed',error:String(e).slice(0,400)});}
 if(opened)for(let j=0;j<chain.length;j++){
  const [query,pattern]=chain[j],id=index*4+j+1,t=Date.now();let error=null,first=null,complete=false,submitted=false;
  errors.length=0;
  try{
   await page.evaluate(()=>{window.__auditEvents=[];window.__auditBaseline=window.VitruviaSearchSnapshot?.searchId;window.__auditStarts=[];if(!window.__auditListener){window.__auditListener=true;window.addEventListener('vitruvia:search',e=>window.__auditStarts.push({query:e.detail?.query,originalQuery:e.detail?.originalQuery}));window.addEventListener('vitruvia:results',e=>{window.__auditEvents.push({at:performance.now(),query:e.detail?.query,searchId:e.detail?.searchId,count:e.detail?.rows?.length||0,complete:!!e.detail?.complete})})}});
   await page.locator('#query').fill(query);await page.locator('#search-form').evaluate(f=>f.requestSubmit());submitted=true;
   try{await page.waitForFunction(()=>window.__auditStarts?.length>0&&(window.__auditEvents?.some(e=>e.searchId!==window.__auditBaseline&&e.count>0)||document.querySelector('#vr-question-answer:not([hidden])')?.dataset.query===window.__auditStarts.at(-1).query&&!!document.querySelector('#vr-question-answer:not([hidden]) a[href]')),{},{timeout:20000});first=Date.now()-t}catch{}
   try{await page.waitForFunction(()=>window.__auditStarts?.length>0&&(window.__auditEvents?.some(e=>e.searchId!==window.__auditBaseline&&e.complete)||document.querySelector('#vr-question-answer:not([hidden])')?.dataset.query===window.__auditStarts.at(-1).query&&!!document.querySelector('#vr-question-answer:not([hidden]) a[href]')&&document.querySelector('#result-list')?.getAttribute('aria-busy')==='false'),{},{timeout:25000});complete=true}catch{}
  }catch(e){error=String(e).slice(0,400)}
  let data={};try{data=await page.evaluate(()=>{const s=window.VitruviaSearchSnapshot||{},status=document.querySelector('#result-state'),panel=document.querySelector('#vr-question-answer:not([hidden])'),article=document.querySelector('#article-body'),list=document.querySelector('#result-list');return {resolved:s.query||'',rows:(s.rows||[]).slice(0,12).map(r=>({title:r.title,excerpt:String(r.excerpt||'').slice(0,500),link:r.link,source:r.source,locus:r.locus})),body:[panel?.innerText,article?.innerText,list?.innerText].filter(Boolean).join('\n').slice(0,6000),links:[...(panel?.querySelectorAll('a[href]')||[]),...(list?.querySelectorAll('a[href]')||[])].slice(0,20).map(a=>({title:a.textContent,href:a.href})),events:window.__auditEvents||[],starts:window.__auditStarts||[],baseline:window.__auditBaseline,readingReady:!!panel&&panel.dataset.query===window.__auditStarts?.at(-1)?.query&&!!panel.querySelector('a[href]')&&document.body.classList.contains('vr-direct-reading'),engine:{...status?.dataset},statusText:status?.innerText||'',version:[...document.scripts].map(s=>s.src).find(s=>s.includes('vitruvia-search.js'))||''}})}catch(e){error=error||String(e)}
  const fresh=data.starts?.length>0&&(data.events?.some(e=>e.searchId!==data.baseline)||data.readingReady);const relevant=new RegExp(pattern,'iu').test([...(data.rows||[]).map(r=>r.title+' '+r.excerpt),data.body||''].join(' '));const status=!submitted?'not-executed':!fresh?'no-result-event':!relevant?'relevance-check-failed':!complete?'partial':'candidate-pass';
  results.push({id,query,pattern,status,firstMs:first,elapsedMs:Date.now()-t,complete,submitted,relevanceCheck:relevant,error,pageErrors:[...errors],...data});
  console.log(JSON.stringify({id,status,firstMs:first,elapsedMs:Date.now()-t,query}));
 }
 await context.close();
}
try{for(let i=0;i<chains.length;i+=2){await Promise.all(chains.slice(i,i+2).map((c,j)=>audit(c,i+j)));await fs.writeFile('vitruvia-live-results.json',JSON.stringify(results.sort((a,b)=>a.id-b.id),null,2));}}finally{await browser.close()}
const counts={};for(const r of results)counts[r.status]=(counts[r.status]||0)+1;const report={planned:100,recorded:results.length,counts,warning:'candidate-pass is keyword relevance plus completion, not semantic correctness. Review captured evidence manually.'};await fs.writeFile('vitruvia-live-summary.json',JSON.stringify(report,null,2));console.log(report);
