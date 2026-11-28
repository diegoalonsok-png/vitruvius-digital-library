import fs from 'node:fs';
import assert from 'node:assert/strict';
const window={};new Function('window',fs.readFileSync(new URL('../assets/vitruvia-question-intent.js',import.meta.url),'utf8'))(window);
const p=window.VitruviaQuestionIntent;
const cases=[
  [
    "cual es el arquitecto mas famoso del siglo xx",
    "evaluation",
    true
  ],
  [
    "¿Quién fue el arquitecto más influyente del siglo XX?",
    "evaluation",
    true
  ],
  [
    "Who was the most famous architect of the twentieth century?",
    "evaluation",
    true
  ],
  [
    "Quel est l’architecte le plus célèbre du XXe siècle ?",
    "evaluation",
    true
  ],
  [
    "¿Cuál es el arquitecto más famoso del siglo XXI?",
    "evaluation",
    false
  ],
  [
    "¿Cuál es el arquitecto argentino más famoso del siglo XX?",
    "evaluation",
    false
  ],
  [
    "¿Quién fue el pintor más famoso del siglo XIX?",
    "evaluation",
    false
  ],
  [
    "¿Por qué Akhenatón abandonó Tebas?",
    "explanation",
    false
  ],
  [
    "¿Qué diferencias existen entre Platón y Aristóteles?",
    "comparison",
    false
  ],
  [
    "¿Quién fue Le Corbusier?",
    null,
    false
  ],
  [
    "Palladio",
    null,
    false
  ],
  [
    "¿Qué es la proporción áurea?",
    null,
    false
  ],
  [
    "Which is the best architect of the twentieth century?",
    "evaluation",
    true
  ],
  [
    "¿Quién fue el arquitecto más famoso del siglo XX en Japón?",
    "evaluation",
    false
  ]
];
for(const [q,kind,reviewed] of cases){assert.equal(p.plan(q)?.kind??null,kind,q);assert.equal(!!p.reviewedAnswer(q,'en'),reviewed,q)}
assert.match(p.reviewedAnswer(cases[0][0],'en').text,/No existe una medida universal/);
console.log(cases.length+' question-intent cases passed');
