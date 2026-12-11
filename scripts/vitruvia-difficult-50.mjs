// Read-only black-box comparison. No query rewriting, answer editing, or mocked responses.
import { chromium } from 'playwright-core';
import fs from 'node:fs/promises';
const questions=[
  [
    "filology",
    "Distinguish auctoritas, dignitas and potestas in Cicero and Augustus. Cite original Latin passages with exact locations, translate them, and explain their political meanings."
  ],
  [
    "filology",
    "Compare the terms οὐσία and ὑπόστασις in classical philosophy and late antiquity. Explain semantic shifts using documented passages, without conflating later theology with Aristotle."
  ],
  [
    "filology",
    "Explain how the Latin term fabrica differs from ratiocinatio in De architectura. Quote and translate the relevant passage, and relate it to modern architectural practice."
  ],
  [
    "filology",
    "Compare the meanings of pietas in Virgil's Aeneid and Cicero's De natura deorum. Identify specific passages and distinguish religious duty from family obligation."
  ],
  [
    "filology",
    "Compare the Greek terms τέχνη and ἐπιστήμη in Plato and Aristotle. Cite textual evidence and explain when the distinction is not straightforward."
  ],
  [
    "architecture",
    "Compare the design principles of the Parthenon and the Temple of Hephaestus. Explain proportional systems, materials and optical refinements, identifying which measurements are documented."
  ],
  [
    "architecture",
    "Explain how Palladio adapted Roman domestic architecture for the Villa Barbaro, distinguishing surviving ancient evidence, textual sources and Renaissance invention."
  ],
  [
    "architecture",
    "Compare the spatial organization of San Carlo alle Quattro Fontane and Sant'Andrea al Quirinale. Relate geometry to liturgy and cite architectural scholarship."
  ],
  [
    "architecture",
    "Explain the differences between Roman opus caementicium and modern reinforced concrete. Discuss structural behavior, material composition and historical evidence without assuming identical properties."
  ],
  [
    "architecture",
    "Compare the urban plans of Miletus and Priene with Roman colonial planning. Identify common features, chronological differences and uncertainties in attribution."
  ],
  [
    "philosophy",
    "Compare the concept of causation in Aristotle and David Hume. Explain their incompatible assumptions and cite specific passages in their works."
  ],
  [
    "philosophy",
    "Explain the relation between memory, time and eternity in Augustine's Confessions XI and Plotinus' Enneads III.7, with textual references and distinctions."
  ],
  [
    "philosophy",
    "Compare the Stoic concept of oikeiosis with Aristotle's account of friendship. Explain similarities and differences without treating them as equivalent theories."
  ],
  [
    "philosophy",
    "Compare Plato's account of justice in Republic IV with the account in Aristotle's Nicomachean Ethics V, citing exact passages and distinguishing distributive justice."
  ],
  [
    "philosophy",
    "Explain the difference between skeptical suspension of judgment in Sextus Empiricus and methodological doubt in Descartes, with original textual references."
  ],
  [
    "history",
    "Compare the administration of the provinces under Augustus and Diocletian. Provide a chronological account, distinguish primary sources from later interpretations, and identify institutional continuities."
  ],
  [
    "history",
    "Explain the consequences of the Peace of Westphalia for political sovereignty. Distinguish the treaty texts from the modern Westphalian-system interpretation."
  ],
  [
    "history",
    "Compare the roles of the Library of Alexandria and the scholarly institutions of Pergamon, separating ancient testimony from disputed modern estimates."
  ],
  [
    "history",
    "Explain the transition from the Roman Republic to the Principate using evidence from the Res Gestae and Cassius Dio. Identify disagreements between their accounts."
  ],
  [
    "history",
    "Compare the organization of the Achaemenid Royal Road with Roman imperial road networks, citing evidence and distinguishing function from later reconstruction."
  ],
  [
    "science",
    "Explain the difference between entropy in thermodynamics and information theory. Derive the relevant formulas, specify units, and explain the limits of the analogy."
  ],
  [
    "science",
    "Compare the consequences of special and general relativity for clock rates. Explain how both effects apply to satellite navigation without conflating the mechanisms."
  ],
  [
    "science",
    "Explain why a highly accurate statistical model can produce misleading causal conclusions. Compare confounding, selection bias and randomized experiments with examples."
  ],
  [
    "science",
    "Compare the radiocarbon and dendrochronological methods of dating archaeological timber. Explain calibration, uncertainty and the old-wood effect."
  ],
  [
    "science",
    "Explain the relation between quantum uncertainty and measurement error. Distinguish intrinsic statistical variance from instrumental precision and cite reliable scientific sources."
  ],
  [
    "engineering",
    "Compare Euler buckling and material yielding in steel columns. Explain how slenderness changes the governing mechanism and specify assumptions behind the equations."
  ],
  [
    "engineering",
    "Explain how a two-way concrete slab transfers loads compared with a one-way slab. Discuss boundary conditions, reinforcement directions and limitations of simplified calculations."
  ],
  [
    "engineering",
    "Compare the structural behavior of a suspension bridge and a cable-stayed bridge under wind. Explain load paths, dynamic instability and the need for site-specific verification."
  ],
  [
    "engineering",
    "Explain the difference between elastic torsion and warping torsion in open steel sections. Describe when simplified Saint-Venant torsion is inadequate."
  ],
  [
    "engineering",
    "Compare shallow and deep foundations on compressible soil. Explain settlement, bearing capacity and the investigations needed before selecting a system."
  ],
  [
    "literature",
    "Compare the narrative function of recognition in Sophocles' Oedipus Tyrannus and Homer's Odyssey. Cite passages and explain the different dramatic consequences."
  ],
  [
    "literature",
    "Analyze the relationship between the narrator and historical evidence in Don Quixote, including Cide Hamete Benengeli, with references to chapters."
  ],
  [
    "literature",
    "Compare the concept of exile in Ovid's Tristia and Dante's Divine Comedy. Distinguish biography, poetic construction and textual evidence."
  ],
  [
    "literature",
    "Explain how Proust and Bergson treat memory differently. Cite their works and avoid assuming direct influence where it cannot be established."
  ],
  [
    "literature",
    "Compare the role of fate in Virgil's Aeneid and Seneca's tragedies, with specific textual examples and an explanation of genre."
  ],
  [
    "religion",
    "Compare the concept of wisdom in Proverbs 8 and the Wisdom of Solomon, identifying historical context and differences without assuming identical authorship."
  ],
  [
    "religion",
    "Explain the distinction between Valentinian and Sethian traditions using named Nag Hammadi texts and modern scholarship, including uncertainty about classification."
  ],
  [
    "religion",
    "Compare the cosmology of Plato's Timaeus and the account of creation in Genesis 1. Separate parallels from evidence of historical transmission."
  ],
  [
    "religion",
    "Compare the Christology of the Gospel of John with that of the Letter to the Hebrews, citing passages and identifying interpretative differences."
  ],
  [
    "religion",
    "Explain the relationship between the Edict of Galerius and the agreements associated with Milan in 313. Distinguish original sources, dates and legal consequences."
  ],
  [
    "art",
    "Compare the use of light in Caravaggio's Calling of Saint Matthew and Rembrandt's Night Watch. Distinguish visual evidence, patronage and historical interpretation."
  ],
  [
    "art",
    "Explain how the iconography of the Four Seasons changes from Roman mosaics to Renaissance painting, citing named works and their documented locations."
  ],
  [
    "art",
    "Compare the concept of disegno in Vasari and the Venetian emphasis on colorito. Explain the limitations of this historical opposition with examples."
  ],
  [
    "art",
    "Analyze the relationship between geometry and symbolism in Dürer's Melencolia I. Distinguish observable details from competing scholarly interpretations."
  ],
  [
    "art",
    "Compare the architectural settings in paintings by Giotto and Masaccio. Explain changes in spatial representation with specific works and dates."
  ],
  [
    "multilingual",
    "Compará la noción de ciudadanía en Aristóteles y Cicerón. Citá pasajes originales, traducilos al castellano y explicá por qué sus contextos políticos no son equivalentes."
  ],
  [
    "multilingual",
    "Explicá cómo se distingue una variante textual auténtica de una errata tipográfica en una edición crítica latina. Mostrá un ejemplo documentado y describí el aparato crítico."
  ],
  [
    "multilingual",
    "Compará los tratados de Alberti y Serlio respecto de los órdenes arquitectónicos. Identificá libros, diferencias de método y fuentes antiguas."
  ],
  [
    "multilingual",
    "Comparez les notions de mimesis chez Platon et Aristote. Donnez les références précises, les passages grecs pertinents et leurs traductions françaises."
  ],
  [
    "multilingual",
    "Expliquez les différences entre une voûte en berceau, une voûte d'arêtes et une voûte d'ogives, en distinguant géométrie, transmission des charges et exemples historiques."
  ]
];
if(questions.length!==50||new Set(questions.map(x=>x[1])).size!==50)throw Error('50 distinct difficult cases required');
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',headless:true});
const urls={traditional:'https://vitruvius-digital-library.org/vitruvia',ia:process.env.VITRUVIA_IA_URL||'https://vitruvius-digital-library.org/vitruvia-torch.html',google:'https://www.google.com/search?udm=50&hl=en'};
const out=[],unavailable={};
// Respect the prior provider access denial. Only a legitimately accessible session may resume Google comparison.
if(process.env.ALLOW_GOOGLE_TEST!=='1')unavailable.google='Previous automated access denial; no repeat request without legitimate access';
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
  await page.evaluate(()=>{window.__blindEvents=[];window.addEventListener('vitruvia:results',e=>{const s=e.detail||{};if(s.rows?.length)window.__blindEvents.push({count:s.rows.length,complete:!!s.complete,searchId:s.searchId,query:s.query,at:performance.now()})})});
  await input.fill(query);t=Date.now();await input.press('Enter');
  try{await page.waitForFunction(()=>window.__blindEvents?.length>0,{},{timeout:20000});record.firstMs=Date.now()-t}catch{}
  try{await page.waitForFunction(()=>window.__blindEvents?.some(e=>e.complete===true),{},{timeout:20000});record.completeMs=Date.now()-t}catch{}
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
  await fs.writeFile('vitruvia-difficult-50-results.json',JSON.stringify(out,null,2));
 }
}finally{await browser.close()}
const summary={planned:50,counts:{},warning:'No automated academic scores. Raw output needs independent review. Traditional Vitruvia is a separate control, never a substitute for Vitruvia IA. Blocked/unavailable cases are not executed comparisons.'};
for(const r of out){const p=summary.counts[r.provider]||={};p[r.status]=(p[r.status]||0)+1}
await fs.writeFile('vitruvia-difficult-50-summary.json',JSON.stringify(summary,null,2));console.log(JSON.stringify(summary));
