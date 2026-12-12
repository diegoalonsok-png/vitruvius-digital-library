import {findSites} from "../../lib/web-search.mjs";

const reply=(data,status=200)=>Response.json(data,{status,headers:{
 "Cache-Control":"no-store, private","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer"
}});

export async function onRequestPost({request,env}){
 const origin=request.headers.get("Origin");
 if(origin!==new URL(request.url).origin&&!(origin==="null"&&request.headers.get("Sec-Fetch-Site")==="same-origin"))return reply({error:"origin"},403);
 if(!request.headers.get("Content-Type")?.startsWith("application/json"))return reply({error:"content type"},415);
 let body;
 try{
  const reader=request.body.getReader(),decoder=new TextDecoder();
  let bytes=0,raw="";
  for(;;){
   const {done,value}=await reader.read();if(done)break;
   if((bytes+=value.byteLength)>4096){await reader.cancel();return reply({error:"request too large"},413)}
   raw+=decoder.decode(value,{stream:true});
  }
  body=JSON.parse(raw+decoder.decode());
 }catch{return reply({error:"invalid request"},400)}
 const q=typeof body?.q==="string"?body.q.trim():"";
 if(!q||q.length>400)return reply({error:"invalid query"},400);
 const data=await findSites(env,q,["en","fr","es"].includes(body.lang)?body.lang:"en");
 return reply(data,data.unavailable?502:200);
}
