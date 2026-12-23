import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
const source=readFileSync("assets/vitruvia-direct-sources.js","utf8");
function setup(){
 const listeners=new Map(),elements=new Map(),calls=[];
 const create=tag=>({tag,children:[],listeners:{},attrs:{},hidden:false,textContent:"",append(...nodes){this.children.push(...nodes)},replaceChildren(...nodes){this.children=nodes},setAttribute(k,v){this.attrs[k]=v},getAttribute(k){return this.attrs[k]},addEventListener(k,f){this.listeners[k]=f}});
 const get=id=>{if(!elements.has(id))elements.set(id,create(id));return elements.get(id)};
 const mode={dataset:{mode:"all"}};
 const document={documentElement:{lang:"es"},getElementById:get,createElement:create,querySelector:()=>mode};
 const window={addEventListener(k,f){listeners.set(k,f)}};
 const fetch=async(url,options)=>{calls.push({url,options});return {ok:true,json:async()=>({results:[{url:"https://es.wikipedia.org/wiki/Leonardo_da_Vinci",title:"Leonardo da Vinci",content:"Artículo",source:"Wikipedia"},{url:"javascript:alert(1)",title:"unsafe"}]})}};
 vm.runInNewContext(source,{document,window,fetch,URL,AbortController,setTimeout,clearTimeout});
 const submit=async q=>{get("query").value=q;get("search-form").listeners.submit();await new Promise(r=>setTimeout(r,10))};
 return {get,mode,calls,submit,listeners};
}
test("ordinary query retrieves results without awaiting academic modules",async()=>{
 const s=setup();await s.submit("Leonardo da Vinci");
 assert.equal(s.calls.length,1);assert.equal(s.calls[0].url,"/api/web-search");
 assert.equal(JSON.parse(s.calls[0].options.body).q,"Leonardo da Vinci");
 const panel=s.get("vitruvia-direct-sources");assert.equal(panel.hidden,false);
 assert.equal(panel.children[2].children.length,1);
 assert.equal(panel.children[2].children[0].children[1].href,"https://es.wikipedia.org/wiki/Leonardo_da_Vinci");
 s.listeners.get("vitruvia:search")({detail:{originalQuery:"Leonardo da Vinci"}});
 assert.equal(s.calls.length,1);
});
test("private and precise documentary queries do not send a web request",async()=>{
 const s=setup();s.get("search-privacy").attrs["aria-pressed"]="true";await s.submit("Leonardo da Vinci");
 assert.equal(s.calls.length,0);s.get("search-privacy").attrs["aria-pressed"]="false";await s.submit("III.1.2");
 assert.equal(s.calls.length,0);assert.equal(s.get("vitruvia-direct-sources").hidden,true);
});
test("new searches and clearing cancel older requests",async()=>{
 const s=setup();await s.submit("Leonardo da Vinci");const first=s.calls[0].options.signal;
 await s.submit("Andrea Palladio");assert.equal(first.aborted,true);
 s.listeners.get("vitruvia:clear")();assert.equal(s.calls[1].options.signal.aborted,true);
 assert.equal(s.get("vitruvia-direct-sources").hidden,true);
});
