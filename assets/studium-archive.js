(() => {
"use strict";
const $=id=>document.getElementById(id);
const fields=["hypothesis","source","original","translation","evidence","interpretation"];
const bibFields=["author","title","editor","year","publisher","place","locus","url"];
const key="vdl-studium-collection-v1";
const readFields=()=>Object.fromEntries(fields.map(k=>[k,$(k).value]));
const readBib=()=>Object.fromEntries(bibFields.map(k=>[k,$("bib-"+k).value.trim()]));
const status=(id,msg)=>$(id).textContent=msg;
const node=(tag,t)=>{const e=document.createElement(tag);if(t!==undefined)e.textContent=t;return e;};
const button=(t,fn)=>{const e=node("button",t);e.type="button";e.addEventListener("click",fn);return e;};
const validRecord=r=>r&&typeof r.id==="string"&&typeof r.collection==="string"&&r.note&&fields.every(k=>typeof r.note[k]==="string")&&r.bib&&bibFields.every(k=>typeof r.bib[k]==="string");
function load(){const a=JSON.parse(localStorage.getItem(key)||"[]");if(!Array.isArray(a)||!a.every(validRecord))throw Error("Invalid local records");return a;}
function update(a){localStorage.setItem(key,JSON.stringify(a));}
function render(){
 const out=$("collection-list");out.replaceChildren();
 try{const a=load(),q=$("collection-filter").value.toLowerCase();for(const r of a.filter(r=>[r.collection,r.note.hypothesis,r.bib.title,r.bib.author].some(v=>v.toLowerCase().includes(q)))){
 const card=node("article");card.append(node("h3",r.collection||"Unsorted"),node("p",r.note.hypothesis||r.bib.title||"Untitled note"),button("Open note",()=>{for(const k of fields)$(k).value=r.note[k];for(const k of bibFields)$("bib-"+k).value=r.bib[k];$("collection-name").value=r.collection;status("collection-status","Note opened. Saving creates a new snapshot.");})," ",button("Remove local snapshot",()=>{if(!confirm("Remove this local snapshot?"))return;try{update(load().filter(x=>x.id!==r.id));render();}catch{status("collection-status","Local storage unavailable.");}}));out.append(card);}
 status("collection-status",a.length+" locally saved snapshots.");
 }catch{status("collection-status","Local storage unavailable or invalid. Export a file instead; existing records were not overwritten.");}
}
$("collection-save").addEventListener("click",()=>{try{const note=readFields(),bib=readBib();if(![...Object.values(note),...Object.values(bib)].some(v=>v.trim())){status("collection-status","Enter a research note or bibliographic record first.");return;}const a=load();a.push({id:crypto.randomUUID?crypto.randomUUID():Date.now()+"-"+Math.random(),collection:$("collection-name").value.trim(),note,bib});update(a);render();}catch{status("collection-status","Unable to save locally. Export instead.");}});
$("collection-filter").addEventListener("input",render);render();
const safeUrl=s=>{try{const u=new URL(s);return ["https:","http:"].includes(u.protocol)?u.href:"";}catch{return "";}};
function citation(b){return [b.author,b.title,b.editor,[b.place,b.publisher].filter(Boolean).join(": "),b.year,b.locus,safeUrl(b.url)].filter(Boolean).join(". ")+(Object.values(b).some(Boolean)?".":"");}
$("citation-build").addEventListener("click",()=>{const b=readBib();if(!b.title){status("citation-output","Enter the work title first.");return;}status("citation-output",citation(b));});
const xml=s=>String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&apos;"})[c]);
const csv=s=>'"'+String(s).replace(/^[\s]*[=+\-@]/,m=>"'"+m).replace(/"/g,'""')+'"';
const single=s=>String(s).replace(/[\r\n]+/g," ").trim();
const tex=s=>single(s).replace(/[\\{}%$&#_^~]/g,c=>({"\\":"\\textbackslash{}","{":"\\{","}":"\\}","%":"\\%","$":"\\$","&":"\\&","#":"\\#","_":"\\_","^":"\\textasciicircum{}","~":"\\textasciitilde{}"})[c]);
function download(name,type,content){const u=URL.createObjectURL(new Blob([content],{type:type+";charset=utf-8"}));const a=node("a");a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1000);}
function exportData(format){
 const b=readBib(),n=readFields(),url=safeUrl(b.url);
 if(!b.title&&format!=="tei"&&format!=="csv"){status("citation-status","Enter the work title first.");return;}
 if(![...Object.values(b),...Object.values(n)].some(v=>v.trim())){status("citation-status","Enter research data before exporting.");return;}
 if(format==="csv"){const k=[...bibFields,...fields];download("studium.csv","text/csv","\uFEFF"+k.map(csv).join(",")+"\r\n"+k.map(x=>csv(b[x]??n[x]??"")).join(",")+"\r\n");}
 else if(format==="ris"){const pairs=[["TY","BOOK"],["AU",b.author],["TI",b.title],["ED",b.editor],["PY",b.year],["PB",b.publisher],["CY",b.place],["N1",b.locus],["UR",url],["ER",""]];download("studium.ris","application/x-research-info-systems",pairs.filter(([k,v])=>v||k==="ER").map(([k,v])=>k+"  - "+single(v)).join("\r\n")+"\r\n");}
 else if(format==="bib"){const pairs=[["author",b.author],["title",b.title],["year",b.year],["publisher",b.publisher],["address",b.place],["note",[b.editor,b.locus].filter(Boolean).join("; ")],["url",url]];download("studium.bib","text/plain","@book{studium_reference,\n"+pairs.filter(([,v])=>v).map(([k,v])=>"  "+k+" = {"+tex(v)+"}").join(",\n")+"\n}\n");}
 else if(format==="tei"){const title=b.title||"Studium research note";const source=citation(b)||n.source||"Researcher-supplied source not specified.";const sections=fields.map(k=>'<div type="'+k+'"><head>'+xml(k)+'</head><p>'+xml(n[k])+'</p></div>').join("");download("studium.tei.xml","application/xml",'<?xml version="1.0" encoding="UTF-8"?>\n<TEI xmlns="http://www.tei-c.org/ns/1.0"><teiHeader><fileDesc><titleStmt><title>'+xml(title)+'</title></titleStmt><publicationStmt><p>Private research note; not a critical edition.</p></publicationStmt><sourceDesc><p>'+xml(source)+'</p></sourceDesc></fileDesc></teiHeader><text><body>'+sections+'</body></text></TEI>\n');}
 status("citation-status","Export requested. Check browser downloads. Researcher-supplied metadata is not verified.");
}
document.querySelectorAll("[data-studium-export]").forEach(e=>e.addEventListener("click",()=>exportData(e.dataset.studiumExport)));
function bibliography(){
 const q=$("collection-filter").value.toLowerCase();
 return [...new Set(load().filter(r=>r.bib.title&&[r.collection,r.note.hypothesis,r.bib.title,r.bib.author].some(v=>v.toLowerCase().includes(q))).map(r=>citation(r.bib)))].sort((a,b)=>a.localeCompare(b)).join("\n\n");
}
$("collection-bibliography").addEventListener("click",()=>{try{$("collection-bibliography-text").value=bibliography();status("collection-status",$("collection-bibliography-text").value?"Bibliography generated from matching local snapshots.":"No matching bibliographic records.");}catch{status("collection-status","Local records unavailable.");}});
$("collection-bibliography-export").addEventListener("click",()=>{try{const b=bibliography();if(!b){status("collection-status","No matching bibliographic records.");return;}download("studium-bibliography.txt","text/plain",b+"\n");status("collection-status","Bibliography export requested.");}catch{status("collection-status","Local records unavailable.");}});
$("dispute-note").addEventListener("click",()=>{const a=$("dispute-a").value.trim(),b=$("dispute-b").value.trim();if(!a||!b){status("dispute-status","Enter both positions and their sources.");return;}const target=$("evidence");target.value+=(target.value?"\n\n":"")+"Disputationes — researcher-supplied positions\nA: "+a+"\nB: "+b;status("dispute-status","Both positions appended to evidence. Record your own assessment separately.");});
})();