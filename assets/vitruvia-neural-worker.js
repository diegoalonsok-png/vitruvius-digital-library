// Independent generative model. No legacy search, Wikipedia, BM25 or E5.
const MODEL="onnx-community/Qwen2.5-0.5B-Instruct";
const SYSTEM="Responde en el idioma de la pregunta, con claridad y precisión. Si es un nombre o término aislado, identifica y explica el tema. No inventes citas, bibliografía, enlaces ni hechos. Reconoce lo que no sabes. No tienes acceso a Internet. Distingue hechos de tradiciones o interpretaciones.";
let engine=null,busy=false;
self.onmessage=async({data})=>{
 const {id,query}=data;if(busy||typeof query!=="string"||!query.trim())return;
 busy=true;const send=(type,text)=>self.postMessage({id,type,text});
 try{
  const {pipeline,TextStreamer,env}=await import("https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1");
  env.allowLocalModels=false;env.useBrowserCache=true;
  if(!engine){
   const progress=p=>{if(p.status==="progress"){const n=Number(p.progress);if(Number.isFinite(n))send("status","Descargando modelo neuronal · "+Math.round(n)+"% del archivo "+(p.file||""));}else if(p.status==="initiate")send("status","Preparando archivos del modelo…");};
   send("status","Cargando modelo Qwen2.5 · primera descarga grande…");
   engine=await pipeline("text-generation",MODEL,{device:"wasm",dtype:"q4",progress_callback:progress});
  }
  send("status","Generando respuesta…");
  const messages=[{role:"system",content:SYSTEM},{role:"user",content:query}];
  const streamer=new TextStreamer(engine.tokenizer,{skip_prompt:true,skip_special_tokens:true,callback_function:text=>send("chunk",text)});
  const result=await engine(messages,{max_new_tokens:256,do_sample:false,repetition_penalty:1.08,streamer});
  const output=result?.[0]?.generated_text;
  const text=Array.isArray(output)?output.filter(x=>x.role==="assistant").at(-1)?.content:output;
  send("done",typeof text==="string"?text:"");
 }catch(e){engine=null;send("error",String(e?.message||e));}finally{busy=false;}
};
