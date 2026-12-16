import assert from "node:assert/strict";
import {collectPassages,makePrintHTML} from "../assets/found-paragraphs-pdf.mjs";
import {readFileSync} from "node:fs";
const latin="Item symmetria est ex ipsius operis membris conveniens consensus. ".repeat(85).trim();
const main=Array.from({length:150},(_,i)=>({edition:"recensio-es",locus:"1.2."+(i+1),latin,translation:"Texto completo & <fuente>.",match_type:"literal"}));
const supplement=[{...main[0]},{edition:"krohn-1912",locus:"1.2.1",latin},{edition:"rose-1899",locus:"1.2.1",latin,status:"alignment_needs_editorial_review"}];
const rows=collectPassages(main,supplement);
assert.equal(rows.length,152);
assert.equal(new Set(rows.map(r=>r.locus)).size,150);
assert.equal(rows.find(r=>r.edition==="recensio-es").latin,latin);
for(const lang of ["en","es","fr"]){
 const html=makePrintHTML({query:"symmetria <test>",rows,lang,base:"https://vitruvius-digital-library.org/index.html",warnings:["<coverage>"]});
 assert.equal((html.match(/<article>/g)||[]).length,152);
 assert(html.includes(latin));
 assert(html.includes("Texto completo &amp; &lt;fuente&gt;."));
 assert(html.includes("symmetria &lt;test&gt;"));
 assert(html.includes("&lt;coverage&gt;"));
 assert(html.includes("10.5281/zenodo.23884757"));
 assert(html.includes("krohn-1912.html?locus=1.2.1"));
 assert(html.includes("rose-1899.html?locus=1.2.1"));
 assert(html.includes("size:A4"));
}
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
assert(read("index.html").includes("assets/found-paragraphs-pdf.mjs"));
for(const id of ["print-results","csv-results","email-results","export-limit","more-results"])assert(read("assets/app.js").includes(id),"Existing export control removed: "+id);
console.log("PASS: full 152 edition-locus rows, no 100-result cap, original Latin, escaped content, three UI locales, source links and legacy controls.");
