/* Additive concordance export: full indexed passages, never DOM snippets. */
const escape=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const meta={
 "recensio-es":["Diego A. Kurilo · V514 (2026) · Latin–Spanish","10.5281/zenodo.23884757","es"],
 "recensio-fr":["Diego A. Kurilo · V554 (2026) · Latin–French","10.5281/zenodo.23885110","fr"],
 "theory-en":["Diego A. Kurilo · V297 (2026) · Latin–English","10.5281/zenodo.23885404","en"],
 "krohn-1912":["Fritz Krohn, ed. · Leipzig: Teubner, 1912","","la","https://github.com/PerseusDL/canonical-latinLit/blob/master/data/phi1056/phi001/phi1056.phi001.perseus-lat2.xml","Perseus TEI · CC BY-SA 4.0"],
 "rose-1899":["Valentin Rose, ed. · Leipzig: Teubner, 1899","","la","https://www.gutenberg.org/ebooks/51812","Project Gutenberg 51812"]
};
const labels={
 es:["Párrafos encontrados · PDF","Concordancia de párrafos encontrados","Consulta","Párrafos por edición","Loci distintos","Fecha de consulta","Texto latino","Traducción de la edición","Coincidencia textual del buscador principal","Coincidencia ampliada o pasaje paralelo: no necesariamente literal","Índice complementario: expansión léxica o referencia por locus","Transcripción histórica digital; cotejar con el facsímil.","Anclaje candidato; verificar el locus.","Imprimir / guardar PDF","Guarda el PDF en tu equipo para compartirlo o adjuntarlo a un correo.","Fuente","Avisos de cobertura","No se pudo abrir la vista de impresión. Permite las ventanas emergentes.","Sin texto completo disponible","La exportación reúne los resultados de los índices disponibles, no certifica una colación manuscrita. Los textos conservan su atribución y régimen de derechos."],
 en:["Found passages · PDF","Concordance of found passages","Query","Passages by edition","Distinct loci","Access date","Latin text","Translation from this edition","Main search textual match","Expanded match or parallel passage: not necessarily literal","Supplementary index: lexical expansion or locus reference","Digital historical transcription; check against the facsimile.","Candidate alignment; verify the locus.","Print / save PDF","Save the PDF to your device to share it or attach it to an email.","Source","Coverage warnings","Allow pop-ups to open the print view.","Full text unavailable","The export includes results from available indexes; it does not certify manuscript collation. Texts retain their attribution and rights."],
 fr:["Passages trouvés · PDF","Concordance des passages trouvés","Recherche","Passages par édition","Loci distincts","Date de consultation","Texte latin","Traduction de cette édition","Correspondance textuelle de la recherche principale","Correspondance élargie ou passage parallèle : pas nécessairement littéral","Index complémentaire : expansion lexicale ou référence par locus","Transcription historique numérique ; vérifier le fac-similé.","Ancrage candidat ; vérifier le locus.","Imprimer / enregistrer le PDF","Enregistrez le PDF pour le partager ou le joindre à un courriel.","Source","Avertissements de couverture","Autorisez les fenêtres contextuelles pour ouvrir l’impression.","Texte intégral indisponible","L’export réunit les résultats des index disponibles ; il ne certifie pas une collation manuscrite. Les textes conservent leur attribution et leurs droits."]
};
export function collectPassages(main=[],supplement=[]){
 const out=new Map();
 for(const [rows,kind] of [[main,"main"],[supplement,"supplement"]]){
  for(const r of rows){
   if(!meta[r.edition]||!r.locus)continue;
   const key=r.edition+"|"+r.locus;
   const exact=kind==="main"&&!r.partial_match&&(!r.match_type||r.match_type==="literal");
   const p=out.get(key)||{edition:r.edition,locus:r.locus,latin:"",translation:"",exact:false,main:false,supplement:false,forms:new Set(),status:""};
   p.latin=p.latin||r.latin||"";
   p.translation=p.translation||r.translation||"";
   p.main=p.main||kind==="main";p.supplement=p.supplement||kind==="supplement";p.exact=p.exact||exact;
   if(r.form)p.forms.add(r.form);
   if(r.status)p.status=r.status;
   out.set(key,p);
  }
 }
 const order=l=>l.split(".").map(x=>x==="praef"?0:Number(x)||0);
 return [...out.values()].sort((a,b)=>{const x=order(a.locus),y=order(b.locus);return x[0]-y[0]||x[1]-y[1]||x[2]-y[2]||Object.keys(meta).indexOf(a.edition)-Object.keys(meta).indexOf(b.edition)});
}
export function makePrintHTML({query,rows,lang="en",base,warnings=[]}){
 const t=labels[lang]||labels.en;
 const url=(path,params)=>{const u=new URL(path,base);for(const [k,v] of Object.entries(params))u.searchParams.set(k,v);return u.href};
 const articles=rows.map((p,i)=>{
  const [title,doi,language,source,provenance]=meta[p.edition];
  const historical=language==="la";
  const reader=url(historical?p.edition+".html":"lector-bilingue.html",historical?{locus:p.locus}:{edition:p.edition,locus:p.locus});
  const ref=p.exact?t[8]:p.main?t[9]:t[10];
  const note=historical?"<p class='note'>"+escape(t[11])+(p.status==="alignment_needs_editorial_review"?" "+escape(t[12]):"")+"</p>":"";
  return "<article><h2>"+(i+1)+" · Vitr., De arch. "+escape(p.locus)+"</h2><p class='meta'>"+escape(title)+" · "+escape(ref)+(p.forms.size?" · "+escape([...p.forms].join(", ")):"")+"</p><h3>"+escape(t[6])+"</h3><p lang='la' class='passage'>"+escape(p.latin||t[18])+"</p>"+(p.translation?"<h3>"+escape(t[7])+"</h3><p lang='"+language+"' class='passage'>"+escape(p.translation)+"</p>":"")+note+"<p class='source'>"+escape(t[15])+": <a href='"+escape(reader)+"'>"+escape(reader)+"</a>"+(doi?" · DOI <a href='https://doi.org/"+doi+"'>"+doi+"</a>":"")+(source?" · <a href='"+escape(source)+"'>"+escape(provenance)+"</a>":"")+"</p></article>";
 }).join("");
 return "<!doctype html><html lang='"+escape(lang)+"'><head><meta charset='utf-8'><title>Vitruvius — "+escape(query)+" — "+escape(t[1])+"</title><style>@page{size:A4;margin:18mm}body{font:12pt/1.55 Georgia,serif;color:#171717;max-width:850px;margin:32px auto;padding:0 18px}h1{font-size:24pt;line-height:1.2}h2{font-size:15pt;margin-bottom:4px;break-after:avoid}h3{font:600 10pt system-ui;break-after:avoid;margin:10px 0 4px}.meta,.source,.note,.tools,footer{font:10pt/1.5 system-ui;overflow-wrap:anywhere}article{border-top:1px solid #999;padding:12px 0}.passage{white-space:pre-wrap;overflow-wrap:anywhere;orphans:3;widows:3;margin:5px 0 12px}a{color:inherit}.tools{padding:12px;background:#eee}button{padding:10px;cursor:pointer}footer{border-top:1px solid #aaa;padding-top:10px}@media print{body{margin:0;padding:0;max-width:none}.tools{display:none}}</style></head><body><h1>Vitruvius Digital Library</h1><h2>"+escape(t[1])+"</h2><p>"+escape(t[2])+": <strong>"+escape(query)+"</strong><br>"+escape(t[3])+": "+rows.length+" · "+escape(t[4])+": "+new Set(rows.map(p=>p.locus)).size+"<br>"+escape(t[5])+": "+escape(new Intl.DateTimeFormat(lang,{dateStyle:"long"}).format(new Date()))+"</p><div class='tools'><button id='print-pdf'>"+escape(t[13])+"</button><p>"+escape(t[14])+"</p></div>"+(warnings.length?"<p class='note'>"+escape(t[16])+": "+escape(warnings.join(" · "))+"</p>":"")+articles+"<footer>"+escape(t[19])+" · Diego A. Kurilo · DOI <a href='https://doi.org/10.5281/zenodo.23868911'>10.5281/zenodo.23868911</a></footer></body></html>";
}
function init(){
 const status=document.getElementById("search-status"),input=document.getElementById("query");if(!status||!input||document.getElementById("found-paragraphs-pdf"))return;
 const button=document.createElement("button");button.id="found-paragraphs-pdf";button.type="button";button.className="button outline";button.setAttribute("translate","no");button.setAttribute("data-no-ui-i18n","");button.hidden=true;
 status.after(button);
 const snapshots={main:null,supplement:null,...window.__vdlPassageExportSnapshots};
 const locale=()=>labels[document.documentElement.lang]?document.documentElement.lang:"en";
 const selected=()=>({query:input.value.trim(),scope:document.getElementById("scope")?.value||"all"});
 function active(){const s=selected();return Object.values(snapshots).filter(x=>x&&x.query===s.query&&x.scope===s.scope)}
 function rows(){const a=active();return collectPassages(a.find(x=>x.source==="main")?.rows,a.find(x=>x.source==="supplement")?.rows)}
 function paint(){button.textContent=labels[locale()][0];button.hidden=!rows().length;button.disabled=active().some(x=>x.pending)}
 document.addEventListener("vdl:passage-export",e=>{const d=e.detail;if(!d||!Object.hasOwn(snapshots,d.source))return;snapshots[d.source]=d;paint()});
 input.addEventListener("input",paint);document.getElementById("scope")?.addEventListener("change",paint);
 document.addEventListener("vitruvius:language-changed",paint);
 new MutationObserver(paint).observe(document.documentElement,{attributes:true,attributeFilter:["lang"]});
 button.addEventListener("click",()=>{
  const all=rows(),a=active();if(!all.length||a.some(x=>x.pending))return;
  const lang=locale(),popup=window.open("","_blank");if(!popup){window.alert(labels[lang][17]);return}
  popup.document.open();popup.document.write(makePrintHTML({query:selected().query,rows:all,lang,base:location.href,warnings:a.flatMap(x=>x.warnings||[])}));popup.document.close();
  popup.document.getElementById("print-pdf").addEventListener("click",()=>popup.print());popup.focus();
 });
 paint();
}
if(typeof document!=="undefined"){if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init()}
