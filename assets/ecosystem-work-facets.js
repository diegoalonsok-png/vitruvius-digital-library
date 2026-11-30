(()=>{"use strict";
const fold=s=>String(s||"").normalize("NFD").replace(/\p{M}/gu,"").toLowerCase().replace(/[–—−]/g,"-").trim();
const genres=[
["architecture","Architecture & engineering",/arquitect|engineering|ingenier|agrimensur|mecanica|hidraulic|architecture/],
["philosophy","Philosophy & ethics",/filosof|philosoph|estoic|platon|sapiencial|moral|etic/],
["religion","Religion, mythology & exegesis",/religio|cristian|christian|exeges|mitolog|mitograf|theolog|teolog/],
["medicine","Medicine",/medicin|medicine|farmacolog/],
["science","Mathematics & natural sciences",/matemat|mathemat|astronom|historia natural|natural.science|zoolog|fisica|cosmolog|botanic/],
["history","History & biography",/histori(?!a natural)|history|biograf|cronica|annal|calendario/],
["poetry","Poetry & epic",/poesia|poetry|epica|epic|lirica|elegia|epigram|bucolic|panegir/],
["theatre","Theatre: tragedy & comedy",/traged|comedia|comedy|drama/],
["rhetoric","Rhetoric & education",/retoric|rhetoric|oratoria|educacion/],
["linguistics","Grammar & linguistics",/linguistic|gramatic|grammar|language|lexicograf/],
["geography","Geography & ethnography",/geograf|geograph|cartograf|etnograf/],
["agriculture","Agriculture",/agricultur|agronom/],
["music","Music",/musica|music|armonic/],
["law","Law & politics",/derecho|juridic|legal|politic/],
["military","Military studies",/militar|military|poli orc|poli[oó]rc/],
["prose","Narrative, satire & letters",/novela|narrativ|satir|epistolog|cartas|fabula|ficcion|dialogo/],
["scholarship","Scholarship & miscellany",/erudic|erudita|miscelan|scholarship/]];
const periods=[["archaic","Archaic · before 500 BCE",-Infinity,-501],["classical","Classical · 500–323 BCE",-500,-323],["hellenistic","Hellenistic / Republican · 322–31 BCE",-322,-31],["imperial","Roman imperial · 30 BCE–284 CE",-30,284],["late","Late antiquity · 285–700 CE",285,700],["later","Medieval and later · after 700 CE",701,Infinity]];
function genreKeys(w){const s=fold(w?.genre);if(!s||/pendiente|no consta|sin determinar/.test(s))return ["unknown"];const keys=genres.filter(x=>x[2].test(s)).map(x=>x[0]);return keys.length?keys:["other"];}
const roman=s=>{let n=0,last=0;for(const c of s.toUpperCase().split("").reverse()){const v={I:1,V:5,X:10,L:50,C:100,D:500,M:1000}[c];if(!v)return NaN;n+=v<last?-v:v;last=v;}return n;};
function dateRange(w){const s=fold(w?.dating);if(!s||/pendiente|edicion|facs[ií]mil|publicad|compilacion bizantina/.test(s))return null;if(/tradicion arcaica|epoca arcaica/.test(s))return [-800,-501];if(/compilacion tardoantigua/.test(s))return [285,700];if(/a\.\s*c\..*d\.\s*c\./.test(s))return null;
 const c=s.match(/(?:siglos?|s\.)\s*([ivxlcdm]+)(?:\s*-\s*([ivxlcdm]+))?\s*(a\.\s*c\.|d\.\s*c\.)/);
 if(c){const a=roman(c[1]),b=roman(c[2]||c[1]);if(!a||!b||a>30||b>30)return null;const lo=Math.min(a,b),hi=Math.max(a,b);return c[3][0]==="a"?[-100*hi,-100*(lo-1)-1]:[100*(lo-1)+1,100*hi];}
 const n=s.match(/(?:^|[\s(])(\d{1,4})(?:\s*-\s*(\d{1,4}))?\s*(a\.\s*c\.|d\.\s*c\.)/);if(n){const sign=n[3][0]==="a"?-1:1;const a=sign*Number(n[1]),b=sign*Number(n[2]||n[1]);return [Math.min(a,b),Math.max(a,b)];}return null;}
function periodKeys(w){const r=dateRange(w);return r?periods.filter(x=>r[0]<=x[3]&&r[1]>=x[2]).map(x=>x[0]):["unknown"];}
const aliases=new Map([["vitruvius-recensio-la","vitruvius"]]);
function metadata(map,id){return map.get(id)||map.get(aliases.get(id))||null;}
function match(hit,meta,filters){return (!filters.language||hit.language===filters.language)&&(!filters.genre||genreKeys(meta).includes(filters.genre))&&(!filters.period||periodKeys(meta).includes(filters.period));}
function options(){return {genres:genres.map(x=>x.slice(0,2)).concat([["other","Other documented genres"],["unknown","Genre not documented"]]),periods:periods.map(x=>x.slice(0,2)).concat([["unknown","Date not documented / unresolved"]])};}
globalThis.VitruviaEcosystemFacets={genreKeys,dateRange,periodKeys,metadata,match,options};
})();