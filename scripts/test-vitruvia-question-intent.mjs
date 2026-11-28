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

const occupations=[
  [
    "Cuales son los arquitecos mas famosos del mundo",
    "Q42973"
  ],
  [
    "¿Cuáles son los arquitectos más famosos del mundo?",
    "Q42973"
  ],
  [
    "¿Quiénes son los pintores más famosos de la historia?",
    "Q1028181"
  ],
  [
    "Who are the most famous philosophers in the world?",
    "Q4964182"
  ],
  [
    "Quels sont les écrivains les plus célèbres du monde ?",
    "Q36180"
  ],
  [
    "¿Cuáles son los arquitectos argentinos más famosos del mundo?",
    null
  ],
  [
    "¿Cuáles son los mejores arquitectos del mundo?",
    null
  ],
  [
    "¿Quién fue el arquitecto más famoso del siglo XX?",
    null
  ],
  [
    "¿Cuáles son los arquitectos más famosos del mundo en 2026?",
    null
  ],
  [
    "¿Cuáles son los cocineros más famosos del mundo?",
    null
  ]
];
for(const [q,id] of occupations)assert.equal(p.globalOccupation(q)?.id??null,id,q);
assert.equal(p.plan(occupations[0][0]).topic,'arquitectos famosos');
assert.equal(p.occupationQuery({id:'Q0; injection'}),null);
const mock={results:{bindings:[{person:{value:'http://www.wikidata.org/entity/Q123'},personLabel:{value:'Example'},links:{value:'90'}},{person:{value:'https://evil.example/Q1'},personLabel:{value:'Bad'},links:{value:'100'}},{person:{value:'http://www.wikidata.org/entity/Q123'},personLabel:{value:'Duplicate'},links:{value:'10'}}]}};
assert.equal(p.parseOccupation(mock).length,1);
console.log(occupations.length+' additional occupation routing cases plus 3 guards');

const readingRequests=[
  [
    "Leer el Quijote",
    "el Quijote",
    "es"
  ],
  [
    "Quiero leer Don Quijote de la Mancha",
    "Don Quijote de la Mancha",
    "es"
  ],
  [
    "dejarme leer un libro libre de derechos como el quijote",
    "el quijote",
    "es"
  ],
  [
    "Leer la Divina Comedia en inglés",
    "la Divina Comedia",
    "en"
  ],
  [
    "Read Pride and Prejudice",
    "Pride and Prejudice",
    "en"
  ],
  [
    "Lire Les Misérables",
    "Les Misérables",
    "fr"
  ],
  [
    "¿Quién escribió el Quijote?",
    null
  ],
  [
    "leer sobre arquitectura moderna",
    null
  ],
  [
    "Mostrar plantas de arquictura moderna",
    null
  ],
  [
    "Leer el Quijote en francés",
    "el Quijote",
    "fr"
  ]
];
for(const [q,title,lang] of readingRequests){const r=p.readingIntent(q);assert.equal(r?.title??null,title,q);if(title)assert.equal(r.language,lang,q)}
assert.equal(p.registeredReading(p.readingIntent('Leer el Quijote'))[0].id,2000);
assert.equal(p.registeredReading(p.readingIntent('Leer el Quijote en francés')).length,0);
const readingMock={"results":[{"id":1,"title":"Pride and Prejudice","authors":[{"name":"Austen, Jane"}],"copyright":false,"languages":["en"],"formats":{"text/html":"https://www.gutenberg.org/files/1/1-h.htm"}},{"id":2,"title":"Pride and Prejudice","copyright":true,"languages":["en"],"formats":{"text/html":"https://www.gutenberg.org/ebooks/2"}},{"id":3,"title":"Unrelated","copyright":false,"languages":["en"],"formats":{"text/html":"https://www.gutenberg.org/ebooks/3"}},{"id":4,"title":"Pride and Prejudice","copyright":false,"languages":["en"],"formats":{"text/html":"https://evil.example/x"}}]};
assert.equal(p.publicReadingCandidates(readingMock,p.readingIntent('Read Pride and Prejudice')).length,1);
const drawingRequests=[["Mostrar plantas de arquictura moderna",true,"plan"],["Show me floor plans of modern architecture",true,"plan"],["Mostrar cortes de edificios",true,"section"],["planos y fachadas de Palladio",true,"plan"],["plantas medicinales",false],["Qué son las plantas de arquitectura",false],["Palladio",false],["mostrar plantas eléctricas",false]];
for(const [q,b,k] of drawingRequests){assert.equal(!!p.architecturalVisual(q),b,q);if(b)assert.ok(p.architecturalVisual(q).kinds.includes(k),q)}
