import fs from 'node:fs';
import assert from 'node:assert/strict';
const s=fs.readFileSync(new URL('../assets/vitruvia-local-generative.js',import.meta.url),'utf8');
const f=new Function(s.slice(s.indexOf('function isFollowup'),s.indexOf('let previousQuestion'))+';return isFollowup')();
const cases=[
  [
    "¿Y sus obras?",
    true
  ],
  [
    "¿Y sus libros?",
    true
  ],
  [
    "¿Cuándo nació?",
    true
  ],
  [
    "¿Dónde murió?",
    true
  ],
  [
    "¿Qué escribió?",
    true
  ],
  [
    "¿Cuál fue su obra principal?",
    true
  ],
  [
    "¿Y qué construyó?",
    true
  ],
  [
    "¿Y en qué año?",
    true
  ],
  [
    "¿Qué relación tiene con él?",
    true
  ],
  [
    "¿Y los planos?",
    true
  ],
  [
    "¿Y las plantas?",
    true
  ],
  [
    "¿Y su influencia?",
    true
  ],
  [
    "and his books",
    true
  ],
  [
    "and her paintings",
    true
  ],
  [
    "what about their albums?",
    true
  ],
  [
    "When was he born?",
    true
  ],
  [
    "Where did she die?",
    true
  ],
  [
    "What did he write?",
    true
  ],
  [
    "And what about the plans?",
    true
  ],
  [
    "How did it influence architecture?",
    true
  ],
  [
    "ses œuvres",
    true
  ],
  [
    "et ses livres",
    true
  ],
  [
    "Quand est-il né ?",
    true
  ],
  [
    "Où est-elle morte ?",
    true
  ],
  [
    "Qu'a-t-il écrit ?",
    true
  ],
  [
    "¿Qué edad tenía al morir?",
    true
  ],
  [
    "¿Quién fue su maestro?",
    true
  ],
  [
    "¿Y sus discípulos?",
    true
  ],
  [
    "¿Y la bibliografía?",
    true
  ],
  [
    "¿Y las fuentes?",
    true
  ],
  [
    "¿Dónde estudió?",
    true
  ],
  [
    "¿Cuáles son sus teorías?",
    true
  ],
  [
    "Who was his teacher?",
    true
  ],
  [
    "What is his most famous work?",
    true
  ],
  [
    "And its history?",
    true
  ],
  [
    "Their discography",
    true
  ],
  [
    "Her films",
    true
  ],
  [
    "What did they discover?",
    true
  ],
  [
    "Ses disciples",
    true
  ],
  [
    "Son architecture",
    true
  ],
  [
    "Qui était son maître ?",
    true
  ],
  [
    "Où a-t-il étudié ?",
    true
  ],
  [
    "Palladio",
    false
  ],
  [
    "Le Corbusier",
    false
  ],
  [
    "Claude Monet",
    false
  ],
  [
    "Pink Floyd",
    false
  ],
  [
    "La República de Platón",
    false
  ],
  [
    "What is quantum mechanics?",
    false
  ],
  [
    "When did World War II end?",
    false
  ],
  [
    "Where is Pompeii?",
    false
  ],
  [
    "Historia de Roma",
    false
  ],
  [
    "¿Qué es la proporción áurea?",
    false
  ],
  [
    "¿Dónde está el Partenón?",
    false
  ],
  [
    "¿Cuándo nació Einstein?",
    false
  ],
  [
    "¿Qué escribió Borges?",
    false
  ],
  [
    "Sus scrofa",
    false
  ],
  [
    "Son Goku",
    false
  ],
  [
    "Su Shi",
    false
  ],
  [
    "Her Majesty",
    false
  ],
  [
    "Its a Wonderful Life",
    false
  ],
  [
    "Sa Pa",
    false
  ],
  [
    "Son House",
    false
  ],
  [
    "Saint Augustine",
    false
  ],
  [
    "Qu'est-ce que le stoïcisme ?",
    false
  ],
  [
    "Quand est né Picasso ?",
    false
  ],
  [
    "La musique de Bach",
    false
  ],
  [
    "What about Newton?",
    false
  ],
  [
    "¿Cuál es la fecha de nacimiento de Mozart?",
    false
  ],
  [
    "¿Qué escribió Dante?",
    false
  ],
  [
    "¿Quién diseñó el Panteón?",
    false
  ],
  [
    "How does photosynthesis work?",
    false
  ],
  [
    "Where was Newton born?",
    false
  ],
  [
    "His Dark Materials",
    false
  ],
  [
    "And what is relativity?",
    false
  ],
  [
    "Quand est né Descartes ?",
    false
  ],
  [
    "Son et lumière",
    false
  ],
  [
    "Sa Majesté",
    false
  ],
  [
    "Les Misérables",
    false
  ],
  [
    "La arquitectura romana",
    false
  ],
  [
    "¿Y qué es un agujero negro?",
    false
  ],
  [
    "¿Qué aportó a la ciencia?",
    true
  ],
  [
    "¿Y su fecha de muerte?",
    true
  ],
  [
    "¿Y la obra de Gaudí?",
    false
  ],
  [
    "¿Y las obras de Miguel Ángel?",
    false
  ],
  [
    "¿Dónde vivió?",
    true
  ],
  [
    "¿Cómo murió?",
    true
  ],
  [
    "¿Quién lo sucedió?",
    true
  ],
  [
    "¿Qué descubrimientos hizo?",
    true
  ],
  [
    "¿Y su relación con Roma?",
    true
  ],
  [
    "¿Y el origen del universo?",
    false
  ],
  [
    "¿Y la historia de Japón?",
    false
  ],
  [
    "How was she educated?",
    true
  ],
  [
    "What were his influences?",
    true
  ],
  [
    "How old was he?",
    true
  ],
  [
    "What is the history of Rome?",
    false
  ],
  [
    "And his books on optics?",
    true
  ],
  [
    "And the books of Newton?",
    false
  ],
  [
    "His works of art",
    true
  ],
  [
    "Ses œuvres de jeunesse",
    true
  ],
  [
    "Où vivait-il ?",
    true
  ],
  [
    "Comment est-il mort ?",
    true
  ],
  [
    "Quel était son métier ?",
    true
  ],
  [
    "Et les œuvres de Monet ?",
    false
  ],
  [
    "Son architecture moderne",
    true
  ]
];
let pass=0;for(const [q,w] of cases){if(f(q)===w)pass++;else console.error('FAIL',q,w)}
console.log(pass+'/'+cases.length+' context regression cases');assert.equal(pass,cases.length);
