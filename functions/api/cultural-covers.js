const reply=(items,status=200)=>new Response(JSON.stringify({items}),{status,headers:{"Content-Type":"application/json","Cache-Control":"no-store, private","Referrer-Policy":"no-referrer","X-Content-Type-Options":"nosniff"}});
const ua="Vitruvia/1.0 (https://vitruvius-digital-library.org/vitruvia)";
const norm=s=>String(s||"").normalize("NFD").replace(/\p{M}/gu,"").toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim();
const match=(a,b)=>{const x=norm(a),y=norm(b);return x&&(" "+y+" ").includes(" "+x+" ")};
async function get(url,ms=2200){const c=new AbortController(),t=setTimeout(()=>c.abort(),ms);try{const r=await fetch(url,{redirect:"manual",signal:c.signal,headers:{"Accept":"application/json","User-Agent":ua}});if(!r.ok)throw Error("unavailable");const reader=r.body.getReader(),decoder=new TextDecoder();let bytes=0,text="";for(;;){const {done,value}=await reader.read();if(done)break;if((bytes+=value.byteLength)>1000000){await reader.cancel();throw Error("response too large")}text+=decoder.decode(value,{stream:true})}return JSON.parse(text+decoder.decode())}finally{clearTimeout(t)}}
async function books(q,authorOnly){
 const url=new URL("https://openlibrary.org/search.json");url.search=new URLSearchParams({[authorOnly?"author":"q"]:q,limit:"30",fields:"key,title,author_name,cover_i,first_publish_year"});
 const d=await get(url);
 return (d.docs||[]).filter(x=>/^\/works\/OL\d+W$/.test(x.key||"")&&Number.isSafeInteger(x.cover_i)&&x.cover_i>0&&((!authorOnly&&match(q,x.title))||(x.author_name||[]).some(a=>norm(a)===norm(q)))).slice(0,16).map(x=>({category:"book",author:(x.author_name||[]).join(", "),year:x.first_publish_year,title:String(x.title).slice(0,200),url:"https://openlibrary.org"+x.key,image:"https://covers.openlibrary.org/b/id/"+x.cover_i+"-M.jpg?default=false",source:"Open Library"}));
}
async function albums(q){
 const url=new URL("https://itunes.apple.com/search");url.search=new URLSearchParams({term:q,entity:"album",media:"music",country:"US",limit:"60"});
 const d=await get(url,3500),seen=new Set(),key=s=>norm(s).replace(/^the /,"");
 return (d.results||[]).filter(x=>x.collectionType==="Album"&&x.collectionId&&x.artworkUrl100&&x.collectionViewUrl&&key(x.artistName)===key(q)&&!seen.has(norm(x.collectionName))&&seen.add(norm(x.collectionName))).map(x=>({category:"album",title:String(x.collectionName).slice(0,200),artist:x.artistName,collectionId:x.collectionId,releaseDate:x.releaseDate,url:x.collectionViewUrl,image:x.artworkUrl100.replace(/100x100bb/,"300x300bb"),source:"Apple Music"})).sort((a,b)=>String(a.releaseDate||"9999").localeCompare(String(b.releaseDate||"9999"))).slice(0,30);
}
function appleURL(raw,media=false){
 try{const u=new URL(raw);if(u.protocol!=="https:"||u.username||u.password)return null;
 return (media?/(^|\.)(?:mzstatic\.com|itunes\.apple\.com)$/:/(^|\.)apple\.com$/).test(u.hostname)?u.href:null}catch{return null}
}
async function songs(q,id){
 const target=new URL(id?"https://itunes.apple.com/lookup":"https://itunes.apple.com/search");
 target.search=new URLSearchParams(id?{id,entity:"song",country:"US",limit:"200"}:{term:q,entity:"song",media:"music",country:"US",limit:"50"});
 const d=await get(target,3500),seen=new Set(),key=s=>norm(s).replace(/^the /,"");
 const found=(Array.isArray(d.results)?d.results:[]).filter(x=>x.wrapperType==="track"&&x.kind==="song"&&x.trackName&&x.artistName&&(id?String(x.collectionId)===id:key(x.artistName)===key(q)));
 if(id)found.sort((a,b)=>(a.discNumber||1)-(b.discNumber||1)||(a.trackNumber||0)-(b.trackNumber||0));
 return found.filter(x=>{const k=id?String(x.trackId):norm(x.trackName);if(!k||seen.has(k))return false;seen.add(k);return true}).slice(0,id?100:24).map(x=>({category:"track",title:String(x.trackName).slice(0,220),artist:String(x.artistName).slice(0,180),album:String(x.collectionName||"").slice(0,220),url:appleURL(x.trackViewUrl),preview:appleURL(x.previewUrl,true),source:"Apple Music",trackNumber:x.trackNumber||null,discNumber:x.discNumber||null}));
}
export async function onRequestPost({request}){
 const origin=request.headers.get("Origin");if(origin!==new URL(request.url).origin&&!(origin==="null"&&request.headers.get("Sec-Fetch-Site")==="same-origin"))return reply([],403);
 if(!request.headers.get("Content-Type")?.startsWith("application/json"))return reply([],415);
 let body;try{const reader=request.body.getReader(),decoder=new TextDecoder();let bytes=0,raw="";for(;;){const {done,value}=await reader.read();if(done)break;if((bytes+=value.byteLength)>2048){await reader.cancel();return reply([],413)}raw+=decoder.decode(value,{stream:true})}body=JSON.parse(raw+decoder.decode())}catch{return reply([],400)}
 const q=typeof body?.q==="string"?body.q.trim():"";const id=String(body?.collectionId||"");
 if(body?.action==="tracks"){if(id&&!/^\d{1,16}$/.test(id)||!id&&(!q||q.length>180))return reply([],400);try{return reply(await songs(q,id))}catch{return reply([],502)}}
 if(!q||q.length>180)return reply([],400);
 const jobs=await Promise.allSettled(body.music===true?[albums(q)]:[books(q,body.author===true)]);
 return reply(jobs.flatMap(x=>x.status==="fulfilled"?x.value:[]));
}