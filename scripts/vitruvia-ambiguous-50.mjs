// Read-only black-box comparison. No query rewriting, answer editing, or mocked responses.
import { chromium } from 'playwright-core';
import fs from 'node:fs/promises';
const questions=[
 ["homonym","What is Mercury and why is it important?"],
 ["homonym","What did Newton discover about light?"],
 ["homonym","Tell me about the Republic and its origins."],
 ["homonym","What is the meaning of canon?"],
 ["homonym","Why is Java important?"],
 ["classical","What does anima mean in ancient texts?"],
 ["classical","Explain the difference between ratio and reason."],
 ["classical","What is the relationship between pneuma and spirit?"],
 ["classical","How did the meaning of natura change?"],
 ["classical","What does κόσμος mean and who used it?"],
 ["architecture","What is an order and how does it work?"],
 ["architecture","Who invented the modern arch?"],
 ["architecture","What is the difference between a basilica and a cathedral?"],
 ["architecture","Why is the Pantheon so influential?"],
 ["architecture","How does proportion relate to beauty?"],
 ["philosophy","Did the ancients believe in the One?"],
 ["philosophy","What is the difference between form and idea?"],
 ["philosophy","Who first proposed the concept of the soul?"],
 ["philosophy","Is the world real according to Plato?"],
 ["philosophy","What does freedom mean in Stoicism?"],
 ["history","Why did Rome fall?"],
 ["history","Who founded Alexandria and why?"],
 ["history","Was Constantine the first Christian ruler?"],
 ["history","What was the first library?"],
 ["history","Who built the pyramids and when?"],
 ["science","How does a wave travel without moving matter?"],
 ["science","What is the difference between mass and weight?"],
 ["science","Is the universe infinite?"],
 ["science","What causes a structure to fail?"],
 ["science","Does entropy always increase?"],
 ["literature","What is the original text of the Odyssey?"],
 ["literature","Who wrote the Gospel of Thomas?"],
 ["literature","What is the oldest surviving version of the Bible?"],
 ["literature","What is the meaning of the Divine Comedy?"],
 ["literature","Which edition of Vitruvius is the best?"],
 ["art","Who invented perspective?"],
 ["art","What is the meaning of the Last Supper?"],
 ["art","Why is the School of Athens important?"],
 ["art","What is the difference between classical and neoclassical art?"],
 ["art","Was Leonardo primarily an artist or a scientist?"],
 ["spanish","¿Qué significa orden y quién lo definió?"],
 ["spanish","¿Qué relación hay entre la luz y el conocimiento?"],
 ["spanish","¿Quién creó la primera ciudad ideal?"],
 ["spanish","¿Es el templo romano una copia del griego?"],
 ["spanish","¿Cuál es la mejor traducción de la palabra logos?"],
 ["french","Que signifie le mot raison dans les textes anciens ?"],
 ["french","Qui a inventé la bibliothèque ?"],
 ["french","Qu'est-ce que la forme en philosophie ?"],
 ["french","Quelle est la différence entre le temple et la maison ?"],
 ["french","Pourquoi l'architecture classique est-elle encore importante ?"]
];
if(questions.length!==50||new Set(questions.map(x=>x[1])).size!==50)throw Error("50 distinct cases required");
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',headless:true});
const urls={traditional:'https://vitruvius-digital-library.org/vitruvia',ia:process.env.VITRUVIA_IA_URL||'https://vitruvius-digital-library.org/vitruvia-torch.html',google:'https://www.google.com/search?udm=50&hl=en'};
const out=[],unavailable={};
const blockText=/unusual traffic|verify you are human|captcha|before you continue to google|sign in to continue/i;
async function run(provider,id,category,query){
 const record={id,provider,category,query,status:'not-executed',firstMs:null,completeMs:null,answer:null,quality:null};
 if(unavailable[provider])return {...record,status:'not-executed',reason:unavailable[provider]};
 const ctx=await browser.newContext({locale:'en-US',viewport:{width:1440,height:900}});
 const page=await ctx.newPage();let t=Date.now();
 try{
  if(provider==='google'){
   const res=await page.goto(urls.google+'&q='+encodeURIComponent(query),{waitUntil:'domcontentloaded',timeout:20000});record.http=res?.status();
   const body=await page.locator('body').innerText({timeout:5000});
   if(record.http>=400||blockText.test(body.slice(0,5000))||/\/sorry\//.test(page.url())){
    record.status='blocked';unavailable[provider]='Provider denied access; no retries or circumvention';return record;
   }
   // Capture actual visible text for review, not a guessed answer selector or inferred completion.
   // Google exposes no stable completion contract here; do not assign times from DOM load.
   await page.waitForTimeout(10000);
   const captured=await page.locator('body').innerText({timeout:5000});
   if(blockText.test(captured.slice(0,5000))){record.status='blocked';unavailable[provider]='Provider denied access; no retries or circumvention';return record;}
   record.answer=captured.slice(0,16000);record.status='capture-needs-review';record.captureMs=Date.now()-t;return record;
  }
  const res=await page.goto(urls[provider],{waitUntil:'domcontentloaded',timeout:20000});record.http=res?.status();record.pageLoadMs=Date.now()-t;
  const input=page.locator(provider==='ia'?'#question':'#query');
  if(record.http>=400||!(await input.count())){
   record.status='unavailable';if(provider==='ia')unavailable[provider]='Independent semantic page not reachable or expected input missing';return record;
  }
  if(provider==='ia'){
   let apiResponse=null,apiStart=null;
   page.on('response',r=>{if(r.url().includes('/api/vitruvia/ask'))apiResponse=r;});
   page.on('request',r=>{if(r.url().includes('/api/vitruvia/ask'))apiStart=Date.now()});
   await input.fill(query);t=Date.now();await input.press('Enter');
   try{await page.waitForFunction(()=>{const e=document.querySelector('#conversation .turn:last-child');return e&&!e.classList.contains('pending')},{},{timeout:35000});}catch{}
   record.answer=await page.locator('#conversation .turn:last-child').innerText({timeout:1000}).catch(()=>null);
   if(!apiResponse){record.status='no-api-response';return record}
   record.apiHttp=apiResponse.status();
   if(!apiResponse.ok()){record.status='service-unavailable';if([404,503].includes(record.apiHttp))unavailable[provider]='Semantic endpoint unavailable; stopped after first failed request';return record;}
   const data=await apiResponse.json().catch(()=>null);
   if(data?.engine!=='pytorch'){record.status='unverified-engine';unavailable[provider]='Response did not identify PyTorch service';return record;}
   record.api=data;record.completeMs=Date.now()-t;
   record.status=data.status==='retrieved'?'retrieved-review-required':data.status==='insufficient'?'insufficient':'unknown';
   // Only content, not progress text, is timed. Nonstreaming endpoint yields first evidence with completed result.
   if(data.status==='retrieved'&&data.sources?.length)record.firstMs=record.completeMs;
   return record;
  }
  await page.evaluate(()=>{window.__blindEvents=[];window.addEventListener('vitruvia:results',e=>{const s=e.detail||{};if(s.rows?.length)window.__blindEvents.push({count:s.rows.length,complete:!!s.complete,at:performance.now()})})});
  await input.fill(query);t=Date.now();await input.press('Enter');
  try{await page.waitForFunction(()=>window.__blindEvents?.length>0,{},{timeout:20000});record.firstMs=Date.now()-t}catch{}
  try{await page.waitForFunction(()=>window.VitruviaSearchSnapshot?.complete===true,{},{timeout:20000});record.completeMs=Date.now()-t}catch{}
  const data=await page.evaluate(()=>{const s=window.VitruviaSearchSnapshot||{};return {query:s.query||null,rows:(s.rows||[]).slice(0,12).map(r=>({title:r.title,excerpt:r.excerpt,link:r.link,locus:r.locus,source:r.source})),body:['#vr-question-answer','#article-body','#result-list'].map(x=>document.querySelector(x)?.innerText||'').join('\n').slice(0,16000),version:[...document.scripts].find(x=>x.src.includes('vitruvia-search.js'))?.src||null}});
  record.answer=data.body;record.evidence=data.rows;record.version=data.version;record.resolved=data.query;
  record.status=record.completeMs!==null?'completed-review-required':record.firstMs!==null?'partial-review-required':'no-result-event';return record;
 }catch(e){record.status='error';record.error=String(e).slice(0,400);return record}
 finally{record.elapsedMs=Date.now()-t;await ctx.close()}
}
try{
 for(let i=0;i<questions.length;i++){
  const [category,q]=questions[i];
  // Each provider sees the exact same string, in isolated fresh sessions, started together.
  const results=await Promise.all(['ia','google','traditional'].map(p=>run(p,i+1,category,q)));
  out.push(...results);
  for(const r of results)console.log(JSON.stringify({id:r.id,provider:r.provider,status:r.status,firstMs:r.firstMs,completeMs:r.completeMs,query:r.query,reason:r.reason}));
  await fs.writeFile('vitruvia-ambiguous-50-results.json',JSON.stringify(out,null,2));
 }
}finally{await browser.close()}
const summary={planned:50,counts:{},warning:'No automated academic scores. Raw output needs independent review. Traditional Vitruvia is a separate control, never a substitute for Vitruvia IA. Blocked/unavailable cases are not executed comparisons.'};
for(const r of out){const p=summary.counts[r.provider]||={};p[r.status]=(p[r.status]||0)+1}
await fs.writeFile('vitruvia-ambiguous-50-summary.json',JSON.stringify(summary,null,2));console.log(JSON.stringify(summary));
