import { chromium } from 'playwright-core';
import fs from 'node:fs/promises';
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',headless:true});
const questions=[
 ['lexical','symmetria','symmetria|symmetry|proportion'],
 ['factual','Who designed the Villa Savoye?','corbusier'],
 ['complex','What is the relationship between logos and nous in Greek philosophy?','logos|nous|λόγος|νοῦς']
];
const providers=[
 {name:'Vitruvia',kind:'documentary',url:q=>'https://vitruvius-digital-library.org/vitruvia?q='+encodeURIComponent(q)+'&mode=all',selector:'#result-list .result-card, #vr-question-answer:not([hidden]) a[href], #article-body a[href]',complete:'vitruvia'},
 {name:'Google Search',kind:'links',url:q=>'https://www.google.com/search?hl=en&q='+encodeURIComponent(q),selector:'#search a h3, #rso a h3'},
 {name:'Google AI Mode',kind:'ai',url:q=>'https://www.google.com/search?hl=en&udm=50&q='+encodeURIComponent(q),selector:'[data-container-id], [data-attrid="AIOverview"], [role="main"]'},
 {name:'Perplexity',kind:'ai',url:q=>'https://www.perplexity.ai/search?q='+encodeURIComponent(q),selector:'main .prose, main [class*="prose"], main [data-testid*="answer"]'},
 {name:'Google Scholar',kind:'links',url:q=>'https://scholar.google.com/scholar?hl=en&q='+encodeURIComponent(q),selector:'.gs_r .gs_rt'}
];
const out=[];
async function measure(provider){
 const context=await browser.newContext({locale:'en-US',viewport:{width:1440,height:900}});const page=await context.newPage();
 for(let i=0;i<questions.length;i++){
  const [category,q,pattern]=questions[i],start=Date.now(),record={provider:provider.name,category,query:q,session:i===0?'cold':'warm',firstMs:null,completeMs:null,status:'not-measured'};
  try{
   const response=await page.goto(provider.url(q),{waitUntil:'domcontentloaded',timeout:25000});
   record.http=response?.status();record.domMs=Date.now()-start;
   if(record.http>=400)throw Error('HTTP '+record.http);
   const blocked=await page.evaluate(()=>/unusual traffic|verify you are human|captcha|before you continue to google|sign in to continue/i.test(document.body?.innerText?.slice(0,3000)||''));
   if(blocked){record.status='blocked';continue}
   // A topic-bearing visible result, not mere navigation or a loading spinner.
   try{await page.waitForFunction(({selector,pattern,q})=>{
     const reg=new RegExp(pattern,'iu');
     return [...document.querySelectorAll(selector)].some(e=>{const t=e.innerText||e.textContent||'';return e.getBoundingClientRect().width>0&&e.getBoundingClientRect().height>0&&t.trim()!==q&&reg.test(t)&&t.trim().length>8});
   },{selector:provider.selector,pattern,q},{timeout:25000});record.firstMs=Date.now()-start;record.status='first-result'}catch{}
   if(provider.complete==='vitruvia'){
    try{await page.waitForFunction(()=>window.VitruviaSearchSnapshot?.complete===true,{},{timeout:20000});record.completeMs=Date.now()-start;record.status=record.firstMs!==null?'completed':'completed-without-visible-match'}catch{}
    record.engine=await page.locator('#result-state').evaluate(e=>({...e.dataset})).catch(()=>({}));
   }else if(provider.kind==='links'&&record.firstMs!==null){record.status='links-visible';}
   // AI providers do not share a reliable completion signal. Never equate DOM ready or text stabilization with completed answer.
   record.excerpt=await page.locator(provider.selector).first().innerText({timeout:1000}).catch(()=>'');record.excerpt=record.excerpt.slice(0,500);
   record.url=page.url();
  }catch(e){record.status='error';record.error=String(e).slice(0,300)}
  finally{out.push(record);console.log(JSON.stringify(record))}
 }
 await context.close();
}
try{for(const p of providers)await measure(p)}finally{await browser.close();await fs.writeFile('vitruvia-speed-comparison.json',JSON.stringify(out,null,2))}
