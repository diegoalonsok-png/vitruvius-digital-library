// Sustituto determinista de @huggingface/transformers SOLO para pruebas locales:
// vector = bolsa de palabras dispersa en 384 dimensiones, normalizada (L2).
// No es un modelo semántico; sirve para comprobar el cableado, no la calidad.
export const env={};
const DIM=384;
const norm=s=>String(s||"").normalize("NFD").replace(/\p{M}/gu,"").toLowerCase().replace(/^(?:query|passage): /,"").replace(/[^\p{L}\p{N}]+/gu," ").trim();
function hash(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)>>>0}return h}
export function fakeVector(text){
 const v=new Float32Array(DIM);
 for(const w of norm(text).split(" ").filter(x=>x.length>2)){const h=hash(w);v[h%DIM]+=(h&1)?1:-1;v[(h>>>9)%DIM]+=.5}
 let n=0;for(const x of v)n+=x*x;n=Math.sqrt(n)||1;for(let i=0;i<DIM;i++)v[i]/=n;return v;
}
export async function pipeline(){
 const pipe=async(texts)=>{const list=Array.isArray(texts)?texts:[texts];const data=new Float32Array(list.length*DIM);
  list.forEach((t,i)=>data.set(fakeVector(t),i*DIM));pipe.calls+=list.length;return {data,dims:[list.length,DIM]}};
 pipe.calls=0;globalThis.__fakePipe=pipe;return pipe;
}
