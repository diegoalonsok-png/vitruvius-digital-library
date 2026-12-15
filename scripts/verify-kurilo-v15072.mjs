// Gate de publicación V15.072: ejecutar desde la raíz del repositorio.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const read=p=>fs.readFileSync(p);
const json=p=>JSON.parse(read(p));
const digest=(p,algorithm='sha256')=>createHash(algorithm).update(read(p)).digest('hex');
const files={'documents/kurilo-theory-en.docx':'f49106399b4578421738d1da377649d55d188134601a82a8101fb7b531890806','documents/kurilo-theory-en.pdf':'8059a8fae235a9297b5648a83b1dc8c0d517a353ea79577647196d0ffb505eb5'};
for (const [p,h] of Object.entries(files)) assert.equal(digest(p),h,p+' no corresponde a V15.072');
const base='data/structured/';
const ids=['recensio-es','recensio-fr','theory-en'];
const editions=ids.map(id=>json(base+id+'.json'));
const [es,fr,en]=editions;
const canonical=new Set(es.passages.map(p=>p.locus));
assert.equal(canonical.size,731);
for(let i=0;i<editions.length;i++){
 const e=editions[i];
 assert.equal(e.edition,ids[i]);
 assert.equal(e.language,['es','fr','en'][i]);
 assert.equal(e.passages.length,731);
 assert.equal(new Set(e.passages.map(p=>p.locus)).size,731);
 assert.deepEqual([...new Set(e.passages.map(p=>p.book))].sort((a,b)=>a-b),[1,2,3,4,5,6,7,8,9,10]);
 for(const p of e.passages){
  assert.ok(canonical.has(p.locus)&&p.latin?.trim()&&p.translation?.trim(),e.edition+' '+p.locus);
  assert.equal(p.language,e.language);
 }
}
assert.equal(es.version,'V514');assert.equal(fr.version,'V554');assert.equal(en.version,'V15.072');
for(const p of en.passages)for(const k of ['latin','translation'])assert.ok(Number.isInteger(p.pdf_pages?.[k])&&p.pdf_pages[k]>=1&&p.pdf_pages[k]<=1271,p.locus+' '+k);
assert.equal(en.source.sha256,files['documents/kurilo-theory-en.docx']);
assert.equal(en.source.pdf_sha256,files['documents/kurilo-theory-en.pdf']);
const pages=json('data/text/theory-en.json');assert.equal(pages.length,1271);pages.forEach((p,i)=>assert.equal(p.page,i+1));
const revised=json(base+'theory-en-revision-final.json');assert.equal(revised.version,'V15.072');assert.deepEqual(revised.passages,en.passages);
const catalog=json('data/catalog.json').editions.find(e=>e.id==='theory-en');
assert.equal(catalog.version,'V15.072');assert.equal(catalog.pages,1271);assert.equal(catalog.indexed_passages,731);
assert.equal(catalog.structured_index,base+'theory-en.json');
const manifest=json(base+'manifest.json').editions.find(e=>e.id==='theory-en');assert.equal(manifest.version,'V15.072');assert.equal(manifest.passages,731);
const integrity=json('data/academic-integrity.json');assert.equal(integrity.sourceFingerprint,createHash('sha256').update(JSON.stringify(editions),'utf8').digest('hex'));
const entries=integrity.editions.find(e=>e.id==='theory-en');assert.equal(entries.blocks,731);assert.equal(entries.loci,731);assert.deepEqual(entries.grouped,[]);
assert.ok(read('sitemap.xml').toString().includes('v297-revision-vi'), 'Añadir la URL revisada al sitemap');
console.log('PASS: V15.072, 731 loci por idioma, 1271 páginas y fuentes originales verificadas. No certifica despliegue ni rastreo de Google.');
