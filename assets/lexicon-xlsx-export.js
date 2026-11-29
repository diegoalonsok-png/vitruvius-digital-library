/* Minimal offline XLSX writer: inline strings, numeric counts and uncompressed ZIP. */
(()=>{
"use strict";
const enc=new TextEncoder();
const xml=s=>String(s??"").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g,"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&apos;"}[c]));
function crc32(bytes){let c=0xffffffff;for(const b of bytes){c^=b;for(let k=0;k<8;k++)c=(c>>>1)^((c&1)?0xedb88320:0)}return(c^0xffffffff)>>>0}
function zip(files){
 const chunks=[],central=[];let offset=0,dirSize=0;
 for(const [name,content] of Object.entries(files)){
  const n=enc.encode(name),data=enc.encode(content),crc=crc32(data);
  const head=new Uint8Array(30),v=new DataView(head.buffer);v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint16(6,0x800,true);v.setUint16(12,33,true);v.setUint32(14,crc,true);v.setUint32(18,data.length,true);v.setUint32(22,data.length,true);v.setUint16(26,n.length,true);
  const dir=new Uint8Array(46),d=new DataView(dir.buffer);d.setUint32(0,0x02014b50,true);d.setUint16(4,20,true);d.setUint16(6,20,true);d.setUint16(8,0x800,true);d.setUint16(14,33,true);d.setUint32(16,crc,true);d.setUint32(20,data.length,true);d.setUint32(24,data.length,true);d.setUint16(28,n.length,true);d.setUint32(42,offset,true);
  chunks.push(head,n,data);central.push(dir,n);dirSize+=dir.length+n.length;offset+=head.length+n.length+data.length;
 }
 const end=new Uint8Array(22),v=new DataView(end.buffer),count=Object.keys(files).length;v.setUint32(0,0x06054b50,true);v.setUint16(8,count,true);v.setUint16(10,count,true);v.setUint32(12,dirSize,true);v.setUint32(16,offset,true);
 return new Blob([...chunks,...central,end],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"});
}
const ns="http://schemas.openxmlformats.org/spreadsheetml/2006/main",rel="http://schemas.openxmlformats.org/officeDocument/2006/relationships",pkg="http://schemas.openxmlformats.org/package/2006/relationships",decl='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
function build(rows){
 if(rows.length>1048576)throw Error("Demasiadas filas para Excel; usar CSV.");
 const col=i=>{let s="";for(i++;i;i=Math.floor((i-1)/26))s=String.fromCharCode(65+(i-1)%26)+s;return s};
 const body=rows.map((row,i)=>'<row r="'+(i+1)+'">'+row.map((val,j)=>{const ref=col(j)+(i+1);if(typeof val==="number"&&Number.isFinite(val))return '<c r="'+ref+'"><v>'+val+'</v></c>';if(String(val??"").length>32767)throw Error("Un texto excede el límite de Excel; usar CSV.");return '<c r="'+ref+'" t="inlineStr"><is><t xml:space="preserve">'+xml(val)+'</t></is></c>'}).join("")+'</row>').join("");
 return zip({
 "[Content_Types].xml":decl+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>',
 "_rels/.rels":decl+'<Relationships xmlns="'+pkg+'"><Relationship Id="rId1" Type="'+rel+'/officeDocument" Target="xl/workbook.xml"/></Relationships>',
 "xl/workbook.xml":decl+'<workbook xmlns="'+ns+'" xmlns:r="'+rel+'"><sheets><sheet name="Concordancia" sheetId="1" r:id="rId1"/></sheets></workbook>',
 "xl/_rels/workbook.xml.rels":decl+'<Relationships xmlns="'+pkg+'"><Relationship Id="rId1" Type="'+rel+'/worksheet" Target="worksheets/sheet1.xml"/></Relationships>',
 "xl/worksheets/sheet1.xml":decl+'<worksheet xmlns="'+ns+'"><cols><col min="1" max="1" width="28" customWidth="1"/><col min="2" max="2" width="48" customWidth="1"/><col min="3" max="12" width="24" customWidth="1"/></cols><sheetData>'+body+'</sheetData></worksheet>'
 });
}
function download(rows,name){const url=URL.createObjectURL(build(rows)),a=document.createElement("a");a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),3000)}
window.VitruviaXlsx=Object.freeze({build,download});
})();
