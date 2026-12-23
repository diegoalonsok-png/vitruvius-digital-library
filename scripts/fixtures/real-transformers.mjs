// Puente de medición: transformers.js real (npm, ONNX en Node) con la misma API que el CDN.
// En Node no existe el backend «wasm» del navegador: se usa la CPU con el mismo modelo q8.
import * as real from "@huggingface/transformers";
export const env=real.env;
export async function pipeline(task,model,options={}){
 const {device,...rest}=options;
 return real.pipeline(task,model,{...rest,device:"cpu"});
}
