#!/usr/bin/env node
/** Mide en vivo (Wikidata, API pública y gratuita) el orden por importancia de
 *  assets/vitruvia-entity-order.js con data/eval/vitruvia-entidades-ambiguas.json
 *  y guarda los rasgos de cada candidato para scripts/train-vitruvia-entity-order.py.
 *  Run: node scripts/dump-vitruvia-entity-features.mjs --out /tmp/entity-features.json
 */
import {readFileSync,writeFileSync} from "node:fs";
import vm from "node:vm";
const outPath=process.argv[process.argv.indexOf("--out")+1]||"/tmp/entity-features.json";
const UA="VitruviusDigitalLibrary-CI/1.0 (https://vitruvius-digital-library.org)";
const politeFetch=(url,opts={})=>fetch(url,{...opts,headers:{...(opts.headers||{}),"user-agent":UA,"api-user-agent":UA}});
const window={addEventListener(){}};
vm.runInNewContext(readFileSync(new URL("../assets/vitruvia-entity-order.js",import.meta.url),"utf8"),{window,URLSearchParams,AbortController,setTimeout,clearTimeout,console,fetch:politeFetch});
const O=window.VitruviaEntityOrder;
const bankPath=process.argv.includes("--bank")?process.argv[process.argv.indexOf("--bank")+1]:new URL("../data/eval/vitruvia-entidades-ambiguas.json",import.meta.url);
const bank=JSON.parse(readFileSync(bankPath,"utf8"));
// El banco de 50 trae los nombres en «names»; se miden todos como control (split «gate»).
if(!bank.cases&&Array.isArray(bank.names))bank.cases=bank.names.map(c=>({...c,split:"gate"}));
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const cases=[];let ok={train:[0,0],holdout:[0,0],gate:[0,0]};
for(const c of bank.cases){
 const p=new URLSearchParams({action:"wbsearchentities",search:c.q,language:c.lang,uselang:c.lang,type:"item",limit:"10",format:"json",origin:"*"});
 let search=[];for(let t=0;t<3&&!search.length;t++){try{search=(await (await politeFetch("https://www.wikidata.org/w/api.php?"+p)).json()).search||[]}catch{await sleep(1500)}}
 const cands=search.map(x=>({id:x.id,label:x.label||"",description:x.description||""}));
 if(!cands.some(x=>x.id===c.gold))cands.push({id:c.gold,label:c.q,description:"",injected:true});
 const infos=await O.entities(cands.map(x=>x.id));
 const rows=cands.map((x,i)=>({...x,sitelinks:infos[i]?.sitelinks||0,features:O.features(c.q,x,infos[i]),importance:O.importance(c.q,x,infos[i])})).sort((a,b)=>b.importance-a.importance);
 const hit=rows[0]?.id===c.gold;ok[c.split][0]+=hit;ok[c.split][1]++;
 cases.push({...c,top:rows[0]?.id,topLabel:rows[0]?(rows[0].label+" · "+rows[0].description):"",hit,goldInSearch:!cands.find(x=>x.id===c.gold)?.injected,candidates:rows});
 await sleep(250);
}
writeFileSync(outPath,JSON.stringify({weights:O.weights,cases},null,1));
const pct=([a,n])=>a+"/"+n;
console.log("### Vitruvia · orden por importancia (Wikidata en vivo)\n");
console.log("Pesos vigentes: aciertos en primer lugar · entrenamiento "+pct(ok.train)+" · reservado "+pct(ok.holdout)+(ok.gate[1]?" · banco de 50 "+pct(ok.gate):"")+"\n");
console.log("| Consulta | Esperada | Primera | ¿Acierto? |\n| --- | --- | --- | --- |");
for(const c of cases)console.log("| "+c.q+" | "+c.gold+" | "+c.top+" "+c.topLabel.replace(/\|/g,"/")+" | "+(c.hit?"✓":"✗")+(c.goldInSearch?"":" (no aparece en la búsqueda de Wikidata)")+" |");
