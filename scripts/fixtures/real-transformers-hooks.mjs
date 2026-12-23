// Redirige la URL del CDN de transformers.js al puente de medición con el paquete npm real.
export async function resolve(specifier,context,next){
 if(specifier.startsWith("https://cdn.jsdelivr.net/npm/@huggingface/transformers"))
  return {url:new URL("./real-transformers.mjs",import.meta.url).href,shortCircuit:true};
 return next(specifier,context);
}
