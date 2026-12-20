#!/usr/bin/env node
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {Script} from "node:vm";

const read=path=>readFileSync(path,"utf8");
const parallel=read("classics-parallel-reader.html");
const reader=read("classics-text-reader.html");
const js=read("assets/classics-text-reader.js");
const scripts=[...parallel.matchAll(/<script(\s[^>]*)?>([\s\S]*?)<\/script>/g)].filter(x=>!/type\s*=\s*["']?application\/(ld\+)?json/i.test(x[1]||"")).map(x=>x[2]).filter(Boolean);
assert.equal(scripts.length,1,"Debe haber un controlador único para el lector enfrentado");
new Script(scripts[0],{filename:"classics-parallel-reader.html:inline.js"});
new Script(js,{filename:"assets/classics-text-reader.js"});
// The legacy address is a redirect; execute it rather than requiring retired iframes.
const location={href:"https://vitruvius-digital-library.org/classics-parallel-reader.html?work=homer-iliad&left=grc&right=en&locus=1.1&q=λόγος&literal=1&edition=data%2Fclassics-corpus%2Fhomer-iliad-grc.json#passages",hash:"#passages",replace(value){this.destination=value}};
location.search=new URL(location.href).search;
scripts.length && new Script(scripts[0]).runInNewContext({URL,URLSearchParams,location});
const dest=new URL(location.destination);
assert.equal(dest.pathname,"/classics-text-reader.html");
for(const [key,value] of Object.entries({work:"homer-iliad",lang:"grc",to:"en",locus:"1.1",q:"λόγος",literal:"1",edition:"data/classics-corpus/homer-iliad-grc.json"}))assert.equal(dest.searchParams.get(key),value,key);
assert.equal(dest.hash,"#passages");
const inline=read("assets/classics-inline-parallel.js");
new Script(inline,{filename:"assets/classics-inline-parallel.js"});
assert.match(reader,/assets\/classics-inline-parallel\.js/);
assert.match(inline,/cl-source-column/);
assert.match(inline,/cl-translation-column/);
assert.match(inline,/structured-bilingual/);
assert.match(inline,/presentIndexed/);
const simple=read("classics-simple-parallel.html");
for(const id of ["original-lang","translation-lang","go-locus","book-search-input","book-search-mode","book-search-scope","book-search-results"])assert.ok(simple.includes('id="'+id+'"'),id);
assert.match(simple,/function searchMatches\(/);
assert.match(simple,/function findLocusIndex\(/);
assert.match(simple,/equivalencia filológica no certificada/);
assert.match(js,/vitruvia-parallel-find/);
assert.match(js,/vitruvia-parallel-search-result/);
assert.match(reader,/cl-parallel-hit/);
assert.match(reader,/id="parallel-link"/);
const registry=JSON.parse(read("data/classics-corpus/search-registry.json"));
const editionRows=registry.entries.filter(e=>["json-passages","structured-bilingual"].includes(e.format));
const langs=new Map();
for(const e of editionRows)if(["la","grc","es","en","fr"].includes(e.language)){
 if(!langs.has(e.workId))langs.set(e.workId,new Set());
 langs.get(e.workId).add(e.language);
}
const expect={
 "apuleius-metamorphoses":["la","en","es"],
 "seneca-de-brevitate":["la","es","fr","en"],
 "vitruvius":["la","es","fr","en"],
 "theophrastus-characters":["grc","en"]
};
for(const [id,wanted] of Object.entries(expect)){
 const found=langs.get(id);
 assert(found,id+" sin versiones");
 for(const lang of wanted)assert(found.has(lang),id+" sin "+lang);
}
const comparable=[...langs].filter(([,languages])=>languages.size>=2).length;
assert(comparable>=16,"Cobertura insuficiente para el lector enfrentado");
assert.match(inline,/root.append\(original,separator,translation\)/);
console.log(JSON.stringify({ok:true,worksWithAtLeastTwoEditions:comparable,checked:Object.keys(expect)}));
