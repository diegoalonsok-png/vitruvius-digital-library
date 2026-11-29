/* Small session-only conversational context. No paid API, no persistent history. */
(function(root){"use strict";
const norm=s=>String(s||"").normalize("NFD").replace(/\p{M}/gu,"").toLowerCase().replace(/[¿?¡!.,;:]+/g," ").replace(/\s+/g," ").trim();
function expand(question,subject,privateMode=false){
 const q=String(question||"").trim(),n=norm(q).replace(/^y /,"");if(!subject||privateMode||!q)return q;
 if(/^(?:cuando nacio|en que ano nacio|cuando fue su nacimiento)$/.test(n))return "¿Cuándo nació "+subject+"?";
 if(/^(?:cuando murio|cuando fallecio|en que ano murio|en que ano fallecio)$/.test(n))return "¿Cuándo murió "+subject+"?";
 if(/^donde nacio$/.test(n))return "¿Dónde nació "+subject+"?";
 if(/^(?:(?:cuales|que) (?:son|fueron) sus (?:obras|libros|composiciones)(?: mas (?:importantes|conocidas|destacadas))?|que (?:obras|libros) escribio|sus obras)$/.test(n))return "¿Qué obras realizó "+subject+"?";
 if(/^(?:when was (?:he|she) born|when did (?:he|she) die|where was (?:he|she) born)$/.test(n))return n.includes("die")?"When did "+subject+" die?":n.startsWith("where")?"Where was "+subject+" born?":"When was "+subject+" born?";
 return q;
}
root.VitruviaDialogueUI={expand};
if(typeof document==="undefined")return;
const $=id=>document.getElementById(id),form=$("vr-followup-form"),input=$("vr-followup-input"),bubble=$("vr-query-bubble"),strip=$("vr-answer-images");
if(!form||!input||!bubble||!strip)return;
let subject="",current="",imageKey="",pendingFollowup=null;
const history=$("vr-conversation-history"),bar=$("vr-conversation-bar"),tools=$("vr-show-tools"),original=$("vr-original-search"),docs=$("vr-documentary-details");
const lang=()=>document.documentElement.lang;
const L=(es,en,fr)=>lang()==="en"?en:lang()==="fr"?fr:es;
function clearHistory(){history?.replaceChildren();if(history)history.hidden=true}
function archiveTurn(){
 if(!history||privacy()||!current)return;
 const visible=[$("vr-semantic-answer"),$("vr-question-answer")].find(n=>n&&!n.hidden&&n.getClientRects().length);
 if(!visible)return;
 const paragraphs=[...visible.querySelectorAll("p")].map(p=>p.textContent.trim()).filter(Boolean);
 const links=[...visible.querySelectorAll("a[href]")].filter(a=>/^https?:\/\//i.test(a.href)).slice(0,3);
 if(!paragraphs.length||!links.length)return;
 const turn=document.createElement("article");turn.className="vr-past-turn";
 const q=document.createElement("div");q.className="vr-past-question";q.textContent=bubble.textContent;
 const a=document.createElement("p");a.className="vr-past-answer";a.textContent=paragraphs.join("\n\n");
 const refs=document.createElement("div");refs.className="vr-past-links";
 for(const link of links){const copy=document.createElement("a");copy.href=link.href;copy.textContent=link.textContent;copy.target="_blank";copy.rel="noopener noreferrer";refs.append(copy)}
 turn.append(q,a,refs);history.append(turn);while(history.children.length>12)history.firstElementChild.remove();history.hidden=false;
}
function setTools(open){document.body.classList.toggle("vr-tools-visible",open);if(original)original.open=open;tools?.setAttribute("aria-expanded",String(open))}
tools?.addEventListener("click",()=>setTools(!document.body.classList.contains("vr-tools-visible")));
$("vr-new-conversation")?.addEventListener("click",()=>{$("clear-all")?.click();$("query")?.focus()});
document.addEventListener("click",e=>{if(e.target.closest?.('a[href="#results"],#search-images-button,[data-mode="site"],[data-mode="concept"]')&&docs)docs.open=true});
if(docs)docs.open=true;
const privacy=()=>$("search-privacy")?.getAttribute("aria-pressed")==="true";
function reset(){subject="";current="";imageKey="";pendingFollowup=null;clearHistory();bubble.hidden=true;form.hidden=true;strip.hidden=true;strip.replaceChildren();input.value="";if(bar)bar.hidden=true;if(original)original.open=true;if(docs)docs.open=true;document.body.classList.remove("vr-tools-visible")}
root.addEventListener("vitruvia:search",e=>{
 const next=String(e.detail?.query||"");
 if(!pendingFollowup&&next!==current)clearHistory();
 const display=pendingFollowup||e.detail?.originalQuery||e.detail?.semanticQuestion?.question||next;pendingFollowup=null;
 current=next;subject="";imageKey="";strip.hidden=true;strip.replaceChildren();bubble.textContent=display;bubble.hidden=!current;form.hidden=!current;if(bar)bar.hidden=!current;
 if(current){setTools(false);if(docs)docs.open=!!document.body.classList.contains("vr-direct-reading")||!!document.querySelector('.tab[data-mode="site"][aria-pressed="true"],.tab[data-mode="concept"][aria-pressed="true"]')}
});
root.addEventListener("vitruvia:results",e=>{
 const snap=e.detail;if(!current||snap?.query!==current)return;
 const rows=snap.rows||[],identity=rows.find(x=>(x.preferredWiki||x.preferredAuthority)&&/^Q\d+$/.test(x.wikidataId||""));
 if(identity&&!privacy())subject=identity.entityCanonical||identity.title||"";
 const relevant=root.VitruviaSemanticAnswers?.selectEvidence(rows,identity?.entityCanonical||current)||[];
 const candidates=[identity,...relevant.filter(x=>x.strong).map(x=>x.row)].filter(Boolean);
 const images=candidates.filter(x=>/^https:\/\/(?:upload\.wikimedia\.org\/|commons\.wikimedia\.org\/wiki\/Special:FilePath\/)/i.test(x.image||"")&&/^https:\/\//i.test(x.imageRights||x.link||"")&&(!identity||x===identity||x.wikidataId===identity.wikidataId)).filter((x,i,a)=>a.findIndex(y=>y.image===x.image)===i).slice(0,3);
 const key=images.map(x=>x.image).join("|");if(key===imageKey)return;imageKey=key;strip.replaceChildren();strip.hidden=!images.length;
 for(const row of images){const a=document.createElement("a"),im=document.createElement("img");a.href=row.imageRights||row.link;a.target="_blank";a.rel="noopener noreferrer";im.src=row.image;im.alt=row.title||"";im.loading="lazy";im.decoding="async";im.addEventListener("error",()=>{a.remove();if(!strip.children.length)strip.hidden=true},{once:true});a.append(im);strip.append(a)}
});
form.addEventListener("submit",e=>{e.preventDefault();const q=input.value.trim(),main=$("query"),search=$("search-form");if(!q||!main||!search)return;archiveTurn();pendingFollowup=q;main.value=expand(q,subject,privacy());input.value="";search.requestSubmit();});
input.addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey&&!e.isComposing){e.preventDefault();form.requestSubmit()}});
$("search-privacy")?.addEventListener("click",()=>{subject="";clearHistory()});
root.addEventListener("vitruvia:clear",reset);
function language(){const l=document.documentElement.lang;if(tools)tools.textContent=L("Todo · ajustes","All · settings","Tout · réglages");if($("vr-new-conversation"))$("vr-new-conversation").textContent=L("＋ Nueva conversación","＋ New conversation","＋ Nouvelle conversation");if(docs)docs.querySelector("summary").textContent=L("Mostrar documentación y resultados","Show documentation and results","Afficher la documentation et les résultats");if(original)original.querySelector("summary").textContent=L("Buscador y opciones","Search and options","Recherche et options");input.placeholder=l==="en"?"Ask a question":l==="fr"?"Posez une question":"Haz una pregunta";input.setAttribute("aria-label",input.placeholder);form.querySelector("button").setAttribute("aria-label",l==="en"?"Send question":l==="fr"?"Envoyer la question":"Enviar pregunta")}
document.addEventListener("vitruvius:language-changed",language);language();
})(window);