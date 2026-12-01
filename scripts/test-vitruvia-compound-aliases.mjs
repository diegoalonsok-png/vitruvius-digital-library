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
