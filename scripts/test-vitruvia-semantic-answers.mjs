import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const window={};new Function("window",readFileSync("assets/vitruvia-semantic-answers.js","utf8"))(window);
const api=window.VitruviaSemanticAnswers;
for(const [q,k,subject] of [["¿Cuándo nació Frank Lloyd Wright?","birth","Frank Lloyd Wright"],["Fecha de nacimiento de Leonardo da Vinci","birth","Leonardo da Vinci"],["¿Cuándo falleció Bach?","death","Bach"],["¿Dónde nació Platón?","birthPlace","Platón"],["¿Quién diseñó la Villa Savoye?","architect","la Villa Savoye"],["¿Quién escribió El Quijote?","author","El Quijote"],["¿Qué obras escribió Platón?","works","Platón"],["¿Qué libros publicó Borges?","works","Borges"],["¿Qué es el santa santorum?","definition","el santa santorum"],["¿Quién fue Akhenatón?","definition","Akhenatón"],["Who designed Fallingwater?","architect","Fallingwater"],["When was Marie Curie born?","birth","Marie Curie"],["What books did Homer write?","works","Homer"],["Qui a écrit Le Prince?","author","Le Prince"],["¿Cuál es la capital de Egipto?","capital","Egipto"]]){const p=api.plan(q);assert.equal(p.kind,k);assert.equal(p.subject,subject)}
for(const q of ["Quiero leer El Quijote","locus 1.1.1","Leonardo da Vinci","¿Por qué es importante el Partenón?","¿Cuál es la diferencia entre Mies y Wright?","¿Quién fue Platón y por qué es famoso?"])assert.equal(api.plan(q),null);
assert.deepEqual(api.valueList("works",{works:[{label:"La República"},{label:"Q123"}]}),["La República"]);
console.log("PASS: 22 semantic routing and evidence assertions");
