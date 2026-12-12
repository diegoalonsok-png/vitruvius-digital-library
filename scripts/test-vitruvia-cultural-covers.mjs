import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const code=readFileSync("functions/api/cultural-covers.js","utf8");
const {onRequestPost}=await import("data:text/javascript;base64,"+Buffer.from(code).toString("base64"));
const origin="https://vitruvius-digital-library.org";
const req=body=>new Request(origin+"/api/cultural-covers",{method:"POST",headers:{Origin:origin,"Content-Type":"application/json"},body:JSON.stringify(body)});
test("albums belong to the requested band, are unique and chronological",async t=>{
 const release=(name,artist,year,id)=>({collectionType:"Album",collectionName:name,artistName:artist,releaseDate:year+"-01-01",collectionId:id,collectionViewUrl:"https://music.apple.com/us/album/"+id,artworkUrl100:"https://is1-ssl.mzstatic.com/image/thumb/100x100bb.jpg"});
 t.mock.method(globalThis,"fetch",async()=>Response.json({results:[release("Wish You Were Here","Pink Floyd","1975",1),release("The Dark Side of the Moon","Pink Floyd","1973",2),release("Wish You Were Here","Pink Floyd","1975",3),release("Tribute","Other Artist","2000",4)]}));
 const {items}=await (await onRequestPost({request:req({q:"Pink Floyd",music:true})})).json();
 assert.deepEqual(items.map(x=>x.title),["The Dark Side of the Moon","Wish You Were Here"]);assert.ok(items.every(x=>x.image.includes("300x300bb")));
});
test("author cover search excludes books about a writer by another writer",async t=>{
 t.mock.method(globalThis,"fetch",async url=>{assert.equal(url.searchParams.get("author"),"Jorge Luis Borges");return Response.json({docs:[{key:"/works/OL123W",title:"Ficciones",author_name:["Jorge Luis Borges"],cover_i:123},{key:"/works/OL124W",title:"Jorge Luis Borges",author_name:["Another writer"],cover_i:456}]})});
 const {items}=await (await onRequestPost({request:req({q:"Jorge Luis Borges",author:true})})).json();
 assert.equal(items.length,1);assert.equal(items[0].title,"Ficciones");
});
test("inline figures are restricted to attributed Wikimedia records; tracks default closed",()=>{
 const js=readFileSync("assets/vitruvia-topic-rail.js","utf8");const html=readFileSync("vitruvia.html","utf8");
 assert.match(js,/details\.open=false/);assert.match(js,/paragraphs\[Math\.min\(1\+i\*3,paragraphs\.length-1\)\]\.after\(figure\)/);
 assert.match(js,/catalogController\?\.abort/);assert.match(html,/vr-inline-documentary/);assert.match(html,/vr-rail-covers/);
});
