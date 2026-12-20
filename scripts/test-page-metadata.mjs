#!/usr/bin/env node
/* Control de metadatos académicos y del enlace «Saltar al contenido» en las páginas públicas.
   Cada página indexable (sin noindex, salvo los archivos estabilizados del candado) debe tener:
   citation_title, DC.title, og:title, canonical, JSON-LD válido y, si tiene <main>, un enlace de salto
   cuyo destino exista. Generado y mantenido por scripts/enrich-page-metadata.py. */
import {readFileSync,readdirSync} from "node:fs";
const locked=new Set([...readFileSync(".github/workflows/candado-correcciones.yml","utf8").matchAll(/^\s{12}([\w./-]+\.html)\s*$/gm)].map(m=>m[1]));
let fail=0,pages=0;const bad=(f,m)=>{fail++;console.error("✗ "+f+": "+m)};
for(const f of readdirSync(".").filter(x=>x.endsWith(".html")).sort()){
 if(locked.has(f)||f==="google3c5cb2d9ef8db916.html")continue;
 const oneScript=f==="vitruvia-ia.html"; // su control exige un único <script>
 const s=readFileSync(f,"utf8");const i=s.indexOf("</head>");if(i<0)continue;const h=s.slice(0,i);
 if(/<meta[^>]+name="robots"[^>]+noindex/i.test(h)||!/<title>/.test(h))continue;
 pages++;
 for(const [k,re] of [["citation_title",/name="citation_title"/],["DC.title",/name="DC\.title"/],["og:title",/property="og:title"/],["canonical",/rel="canonical"/],["JSON-LD",/application\/ld\+json/]])if(!(k==="JSON-LD"&&oneScript)&&!re.test(k==="JSON-LD"?s:h))bad(f,"falta "+k);
 const mark=h.indexOf("<!-- vdl-meta-academica -->");
 if(mark>=0)for(const m of h.slice(mark).matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)){try{const d=JSON.parse(m[1]);if(!d.author?.identifier?.includes("orcid.org"))bad(f,"JSON-LD sin ORCID")}catch(e){bad(f,"JSON-LD no válido: "+e.message)}}
 const sk=s.match(/<a class="vdl-skip library-skip-link" href="#([^"]+)"/);
 if(/<a class="vdl-skip" href=/.test(s))bad(f,"enlace de salto sin la clase que evita el duplicado de theme.js");
 if(sk&&!new RegExp('id="'+sk[1]+'"').test(s))bad(f,"el enlace de salto apunta a un id inexistente: "+sk[1]);
}
console.log(`${pages} páginas indexables revisadas · ${fail} problemas`);process.exit(fail?1:0);
