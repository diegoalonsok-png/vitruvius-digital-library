// Redirige la URL del CDN de transformers.js al sustituto local de pruebas.
export async function resolve(specifier,context,next){
 if(specifier.startsWith("https://cdn.jsdelivr.net/npm/@huggingface/transformers"))
  return {url:new URL("./fake-transformers.mjs",import.meta.url).href,shortCircuit:true};
 return next(specifier,context);
}
