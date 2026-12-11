import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
const requests=[];
const window={};
const fakeFetch=async url=>{
  requests.push(new URL(url));
  return {ok:true,json:async()=>({query:{pages:{"1":{
    title:"Leonardo da Vinci",pageid:1,extract:"Pintor e inventor del Renacimiento.",
    pageprops:{wikibase_item:"Q762"}
  }}}})};
};
vm.runInNewContext(readFileSync(new URL("../assets/vitruvia-entity-resolver.js",import.meta.url),"utf8"),
  {window,fetch:fakeFetch,URLSearchParams,AbortController,setTimeout,clearTimeout});
const api=window.VitruviaEntityResolver;
const cases=[
 ["Leonardo da Vinci","Leonardo da Vinci"],["leonardo davinci","Leonardo da Vinci"],
 ["da vinci","Leonardo da Vinci"],["davinci","Leonardo da Vinci"],
 ["LEONARDO DAVINCI","Leonardo da Vinci"],["¿Quién fue da Vinci?","Leonardo da Vinci"],
 ["pinturas de da vinci","Leonardo da Vinci"],["lecorbusier","Le Corbusier"],
 ["Vinci","Vinci"],["Leonardo","Leonardo"],["Da Vinci Code","Da Vinci Code"],
 ["Luis XIV","Luis XIV"],["Luis XVI","Luis XVI"]
];
for(const [query,want] of cases)assert.equal(api.subject(query),want,query);
for(const query of ["Leonardo da Vinci","leonardo davinci","da vinci","davinci"]){
  const before=requests.length;
  const row=await api.resolveFast(query);
  assert.equal(row?.canonical,"Leonardo da Vinci");
  assert.equal(requests.length-before,1);
  assert.equal(requests.at(-1).searchParams.get("titles"),"Leonardo da Vinci");
}
console.log("17 cases passed; mock network, not live search accuracy.");

/* Isolated deterministic MediaWiki fixtures: not live semantic accuracy. */
const resolverCode=readFileSync(new URL("../assets/vitruvia-entity-resolver.js",import.meta.url),"utf8");
const page=(title,id,extra={})=>({title,pageid:id,extract:"Documented fixture for "+title,pageprops:{},...extra});
function fixture({initial=[],suggestions=[],resolved=[],redirects=[],failAt=0}={}){
 const calls=[],w={};
 vm.runInNewContext(resolverCode,{window:w,URLSearchParams,AbortController,setTimeout,clearTimeout,
  fetch:async url=>{
   const u=new URL(url);calls.push(u);
   if(calls.length===failAt)throw Error("simulated network failure");
   const data=u.searchParams.get("list")==="search"?{search:suggestions.map(title=>({title}))}:
     calls.length===1?{pages:Object.fromEntries(initial.map((p,i)=>[i,p]))}:
     {pages:Object.fromEntries(resolved.map((p,i)=>[i,p])),redirects};
   return {ok:true,json:async()=>({query:data})};
  }});
 return {api:w.VitruviaEntityResolver,calls};
}
const scenarios=[
 {name:"exact title",query:"Aristoteles",initial:[page("Aristóteles",1)],want:"Aristóteles",max:1},
 {name:"exact title with Greek",query:"λόγος",initial:[page("λόγος",2)],want:"λόγος",max:1},
 {name:"one typo",query:"Aristotels",suggestions:["Aristoteles"],resolved:[page("Aristóteles",1)],want:"Aristóteles",max:3},
 {name:"ambiguous equal edits",query:"Alfarx",suggestions:["Alfaro","Alfara"],resolved:[page("Alfaro",1),page("Alfara",2)],want:null,max:3},
 {name:"equal aliases to different canonical entities",query:"Alfarx",suggestions:["Alfaro","Alfara"],resolved:[page("Author A",1),page("Author B longer",2)],redirects:[{from:"Alfaro",to:"Author A"},{from:"Alfara",to:"Author B longer"}],want:null,max:3},
 {name:"two aliases same identity",query:"Alfarx",suggestions:["Alfaro","Alfara"],resolved:[page("Author A",1)],redirects:[{from:"Alfaro",to:"Author A"},{from:"Alfara",to:"Author A"}],want:"Author A",max:3},
 {name:"different Roman numeral",query:"Luis XIV",suggestions:["Luis XVI"],resolved:[page("Luis XVI",2)],want:null,max:2},
 {name:"different year",query:"Novela 1985",suggestions:["Novela 1984"],resolved:[page("Novela 1984",2)],want:null,max:2},
 {name:"unrelated candidate",query:"Vitruvio",suggestions:["Arquitectura romana"],want:null,max:2},
 {name:"disambiguation page",query:"Augusto",initial:[page("Augusto",1,{pageprops:{disambiguation:""}})],want:null,max:2},
 {name:"commercial namesake",query:"Augusto",initial:[page("Augusto",1,{extract:"Restaurante de comida regional."})],want:null,max:2},
 {name:"empty extract",query:"Vitruvio",initial:[page("Vitruvio",1,{extract:""})],want:null,max:2},
 {name:"network failure",query:"Vitruvio",failAt:2,want:null,max:2},
 {name:"no network for oversized query",query:"a".repeat(131),want:null,max:0},
];
for(const c of scenarios){
 const t=fixture(c);
 const row=await t.api.resolveFast(c.query);
 assert.equal(row?.canonical??null,c.want,c.name);
 assert.ok(t.calls.length<=c.max,c.name+" request budget");
}
const cached=fixture({initial:[page("Vitruvio",1)]});
const [one,two]=await Promise.all([cached.api.resolveFast("Vitruvio"),cached.api.resolveFast("Vitruvio")]);
assert.equal(one?.canonical,"Vitruvio");
assert.equal(two?.canonical,"Vitruvio");
assert.equal(cached.calls.length,1,"concurrent identical queries share a request");
await cached.api.resolveFast("Vitruvio");
assert.equal(cached.calls.length,1,"warm cache avoids duplicate request");
console.log("14 additional fixture scenarios plus concurrent and warm-cache checks passed; no live requests or PyTorch inference.");
