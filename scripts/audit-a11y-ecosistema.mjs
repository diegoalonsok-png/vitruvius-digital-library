#!/usr/bin/env node
/* Auditoría WCAG 2.1 AA (axe-core) del ecosistema: Vitruvia (buscador), Lexicon y el sitio de códices.
   Sirve el repositorio en local (AUDIT_BASE) y abre cada página en Chromium. Solo informa: no modifica
   archivos del sitio. Con A11Y_STRICT=1 falla si aparece una infracción grave o crítica. */
import {chromium} from "playwright";
import {createRequire} from "node:module";
import {writeFileSync,mkdirSync} from "node:fs";
const require=createRequire(import.meta.url);
const AXE=require.resolve("axe-core/axe.min.js");
const BASE=process.env.AUDIT_BASE||"http://127.0.0.1:8766/";
const PAGES={
 "Vitruvia · buscador":["vitruvia.html","vitruvia.html?q=acueductos%20romanos"],
 "Lexicon":["vitruvia-lexicon.html","vitruvia-lexicon.html?q=symmetria&mode=palabra","lexicon-vitruvianum.html","dictionarium-architecturae-vitruvianae.html"],
 "Códices":["codex-h-folios-local.html?folio=f.%201r","codex-h-doble-folio.html","concordancia-folios.html","harleianus.html","index-codicum.html","conspectus-testimoniorum.html","codices-historicos.html","scriptorium-gudiani.html"],
 "Biblioteca":["index.html","catalogus-federatus.html","lector-cts-federado.html?c=perseus-lat&urn=urn:cts:latinLit:phi1056.phi001"]
};
const browser=await chromium.launch({headless:true,...(process.env.CHROME?{executablePath:process.env.CHROME}:{})});
const ctx=await browser.newContext({viewport:{width:1280,height:900},locale:"es-AR"});
const report={fecha:new Date().toISOString(),norma:"WCAG 2.1 A/AA (axe-core "+require("axe-core/package.json").version+")",paginas:[]};
let graves=0;
for(const [parte,urls] of Object.entries(PAGES))for(const u of urls){
 const page=await ctx.newPage();const entry={parte,url:u,infracciones:[]};
 try{
  await page.goto(BASE+u,{waitUntil:"load",timeout:45000});await page.waitForTimeout(3000);
  await page.addScriptTag({path:AXE});
  const r=await page.evaluate(async()=>await window.axe.run(document,{runOnly:{type:"tag",values:["wcag2a","wcag2aa","wcag21a","wcag21aa"]},resultTypes:["violations"]}));
  for(const v of r.violations){entry.infracciones.push({regla:v.id,impacto:v.impact,ayuda:v.help,nodos:v.nodes.length,ejemplos:v.nodes.slice(0,4).map(n=>({selector:n.target.join(" "),html:n.html.slice(0,180),resumen:(n.failureSummary||"").slice(0,260)}))});if(v.impact==="serious"||v.impact==="critical")graves+=v.nodes.length}
 }catch(e){entry.error=String(e).slice(0,300)}
 report.paginas.push(entry);await page.close();
 console.log(`\n## ${parte} · ${u}`+(entry.error?` · ERROR ${entry.error}`:` · ${entry.infracciones.length} reglas`));
 for(const v of entry.infracciones){console.log(`- [${v.impacto}] ${v.regla} (${v.nodos}) ${v.ayuda}`);for(const x of v.ejemplos)console.log(`    ${x.selector} :: ${x.html.replace(/\s+/g," ")}`+(v.regla==="color-contrast"?`\n      ${x.resumen.replace(/\s+/g," ")}`:""))}
}
await browser.close();
mkdirSync("reports",{recursive:true});writeFileSync("reports/a11y-ecosistema.json",JSON.stringify(report,null,1));
console.log(`\nNodos con infracción grave o crítica: ${graves}`);
process.exit(process.env.A11Y_STRICT==="1"&&graves?1:0);
