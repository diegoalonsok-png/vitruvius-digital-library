#!/usr/bin/env node
// Read-only catalogue equivalence audit. Shared CTS codes are evidence,
// not permission to merge records, editions, translations, or reader URLs.
import {readFileSync} from "node:fs";
const read=p=>JSON.parse(readFileSync(new URL("../"+p,import.meta.url),"utf8"));
const works=[...read("data/bibliotheca-graeca-latina-I-bce-I-ce.json").works,...read("data/bibliotheca-expansion-publicada-2026-11-16.json").works];
const mapping=read("data/bibliotheca-perseus.json").links;
const registry=read("data/classics-corpus/search-registry.json").entries;
const ids=new Map(works.map(w=>[w.id,w]));
const codes=new Map();
function add(id,code,evidence){
 if(!ids.has(id)||! /^[a-z0-9_-]+\.[a-z0-9_-]+$/i.test(code))return;
 const k=code.toLowerCase();
 if(!codes.has(k))codes.set(k,new Map());
 const m=codes.get(k);
 if(!m.has(id))m.set(id,new Set());
 m.get(id).add(evidence);
}
function urn(id,value,evidence){
 const m=/urn:cts:(?:latinLit|greekLit):([a-z0-9_-]+\.[a-z0-9_-]+)(?:\.|\/|$)/i.exec(value||"");
 if(m)add(id,m[1],evidence);
}
for(const w of works){
 for(const x of w.indexedEdition?.sources||[])urn(w.id,x.editionUrn,"TEI metadata");
 for(const x of w.aliases||[])urn(w.id,x,"alias");
 urn(w.id,w.links?.scaife,"Scaife link");
 for(const x of mapping[w.id]||[])add(w.id,x.obra,"bibliographic candidate");
 const m=/\/data\/([a-z0-9_-]+)\/([a-z0-9_-]+)(?:\/|$)/i.exec(w.sourceUrl||"");
 if(m)add(w.id,m[1]+"."+m[2],"source path");
}
for(const e of registry)urn(e.workId,e.sourceUrn,"registry edition URN");
const groups=[...codes].filter(([,v])=>v.size>1).sort(([a],[b])=>a.localeCompare(b)).map(([code,v])=>({
 code,status:"candidate-not-merged",records:[...v].map(([id,ev])=>({
 id,title:ids.get(id).title,author:ids.get(id).author,evidence:[...ev],
 editions:registry.filter(e=>e.workId===id).map(e=>({language:e.language,path:e.path,reader:e.reader,sourceUrn:e.sourceUrn||null}))
 }))
}));
console.log(JSON.stringify({schema:"vdl-cts-equivalence-audit-v1",catalogueRecords:works.length,recordsWithCode:new Set([...codes.values()].flatMap(m=>[...m.keys()])).size,candidateGroups:groups.length,groups},null,2));
