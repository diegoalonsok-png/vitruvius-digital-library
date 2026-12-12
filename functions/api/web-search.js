// Optional shared D1 binding. Never substitutes fabricated results for unavailable data.
const reply=(data,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store, private","X-Content-Type-Options":"nosniff"}});
export async function onRequestPost({request,env}){
 const origin=request.headers.get("Origin");
 if(origin!==new URL(request.url).origin&&!(origin==="null"&&request.headers.get("Sec-Fetch-Site")==="same-origin"))return reply({error:"origin"},403);
 if(!env.SEARCH_DB)return reply({error:"shared index not bound"},503);
 let body;try{const raw=await request.text();if(raw.length>4096)return reply({error:"request too large"},413);body=JSON.parse(raw)}catch{return reply({error:"invalid JSON"},400)}
 const q=typeof body?.q==="string"?body.q.trim():"";
 if(!q||q.length>400)return reply({error:"invalid query"},400);
 const terms=[...new Set(q.normalize("NFD").replace(/\p{M}/gu,"").toLowerCase().match(/[\p{L}\p{N}]+/gu)||[])].slice(0,12);
 if(!terms.length)return reply({results:[]});
 try{
 const d=await env.SEARCH_DB.prepare("SELECT url,title,content FROM search_documents_fts WHERE search_documents_fts MATCH ? ORDER BY bm25(search_documents_fts,0,5,1) LIMIT 40").bind(terms.map(t=>'"'+t+'"').join(" OR ")).all();
 const results=(d.results||[]).filter(x=>{try{const u=new URL(x.url);return ["http:","https:"].includes(u.protocol)&&!u.username&&!u.password&&!/(^|\.)(wikipedia\.org|wikimedia\.org|wikidata\.org)$/.test(u.hostname)}catch{return false}});
 return reply({results,scope:"own-index"});
 }catch{return reply({error:"shared index unavailable"},503)}
}
