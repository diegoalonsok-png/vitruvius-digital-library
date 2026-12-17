#!/usr/bin/env node
/* Cross-site academic transparency contract; does not touch any source text. */
import assert from "node:assert/strict";
import {readFileSync,existsSync} from "node:fs";

const read=path=>readFileSync(path,"utf8");
const pages=["index.html","vitruvia.html","vitruvia-lexicon.html",
 "bibliotheca-graeca-latina.html","classics-text-reader.html",
 "classics-parallel-reader.html","auditoria-academica.html"];
const methods=["metodologia-filologica.html","auditoria-academica.html","auditoria-textos-clasicos.html"];
for(const file of [...pages,...methods])assert(existsSync(file),file+" not present");
for(const file of pages){
 const html=read(file);
 assert.match(html,/<title>[^<]+<\/title>/i,file+" missing title");
 assert(!/<a\s+[^>]*href="javascript:/i.test(html),file+" unsafe href");
 assert(/metodologia-filologica\.html|metodologia-catalogo-clasico\.html|auditoria-textos-clasicos\.html/.test(html),
  file+" lacks academic method access");
 assert(/auditoria-academica(\.html)?\b/.test(html),file+" lacks audit access");
}
const manifest=JSON.parse(read("data/classics-corpus/indexation-roadmap-222.json"));
const registry=JSON.parse(read("data/classics-corpus/search-registry.json"));
assert.equal(manifest.items.length,manifest.targetWorks);
const counts=manifest.counts||{};
assert.equal(counts.originalsIndexed+counts.originalsMissing,manifest.targetWorks,
 "La cobertura local debe sumar las fichas catalogadas");
assert.equal(counts.effectiveOriginalsIndexed+counts.effectiveOriginalsMissing,manifest.targetWorks,
 "La cobertura con índices externos debe sumar el catálogo");
// Los originales locales, registrados en R2 y externos pueden solaparse.
// Validar la unión por ID, nunca sumar categorías de procedencia.
assert.equal(manifest.items.filter(x=>x.originalIndexed).length,counts.originalsIndexed,
 "Los originales locales deben concordar con las fichas");
assert.equal(manifest.items.filter(x=>x.effectiveOriginalIndexed).length,counts.effectiveOriginalsIndexed,
 "La cobertura efectiva debe contar IDs únicos, incluidos R2 y externos");
assert.equal(new Set(manifest.items.filter(x=>x.effectiveOriginalIndexed).map(x=>x.id)).size,counts.effectiveOriginalsIndexed,
 "No se pueden inflar los originales con registros remotos duplicados");
assert.equal(new Set(manifest.items.map(x=>x.id)).size,manifest.targetWorks);
assert.equal(registry.entries.length,registry.count);
for(const path of ["assets/bibliotheca-simple.js","assets/bibliotheca-corpus-search.js"]){
 const src=read(path);
 assert.match(src,/const bibliothecaLanguagePolicy=e=>\["la","grc","en","es","fr"\]\.includes\(e\.language\)/,
  path+" todavía oculta ediciones traducidas ya catalogadas");
}
assert.equal(new Set(registry.entries.map(x=>x.workId)).size,registry.works);
// The historical roadmap is a scoped coverage matrix, not the entire library.
const master=JSON.parse(read("data/bibliotheca-graeca-latina-I-bce-I-ce.json")).works;
const supplement=JSON.parse(read("data/bibliotheca-expansion-publicada-2026-11-16.json")).works;
const catalogIds=new Set([...master,...supplement].map(w=>w.id));
assert.equal(catalogIds.size,master.length+supplement.length,"Duplicate catalogue IDs across collections");
assert(manifest.items.every(w=>catalogIds.has(w.id)),"Historical matrix contains uncatalogued IDs");
const auxiliary=new Map([
 ["krohn-1912-indexed","data/critical-editions/krohn-1912-tei-loci.json"],
 ["rose-1899-indexed","data/critical-editions/rose-1899-transcribed-loci.json"]
]);
const versionKeys=new Set();
for(const item of registry.entries){
 const key=JSON.stringify([item.workId,item.language,item.path]);
 assert(!versionKeys.has(key),"Duplicate indexed edition: "+key);
 versionKeys.add(key);
 assert(catalogIds.has(item.workId)||(item.format==="critical-indexed-latin"&&auxiliary.get(item.workId)===item.path),item.workId+" registry entry not in federated catalog");
 if(item.path&&!/^https?:/.test(item.path)){
  assert(existsSync(item.path),item.path+" missing source file");
 }
}
for(const path of ["data/classics-alignment/manifest.json","data/classics-corpus/translation-availability-222.json"]){
 assert(existsSync(path),path+" missing");
}
const alignment=JSON.parse(read("data/classics-alignment/manifest.json"));
assert.equal(alignment.count,alignment.pairs.length);
for(const pair of alignment.pairs){
 assert(pair.sharedLoci<=Math.min(pair.originalPassages,pair.translationPassages),
  pair.workId+" implausible claimed locus count");
 assert(pair.status!=="verified-semantic-alignment",
  "Unreviewed semantic collation claimed: "+pair.workId);
}
console.log(JSON.stringify({status:"pass",pages:pages.length,works:manifest.targetWorks,registryVersions:registry.count,effectiveIndexed:counts.effectiveOriginalsIndexed,alignmentPairs:alignment.count}));
