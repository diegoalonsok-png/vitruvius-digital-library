import fs from 'node:fs';
const window={};new Function('window',fs.readFileSync(new URL('../assets/vitruvia-question-intent.js',import.meta.url),'utf8'))(window);
const {cases}=JSON.parse(fs.readFileSync(new URL('../tests/vitruvia-500-commands.json',import.meta.url),'utf8'));
let pass=0;for(const c of cases){const actual=window.VitruviaQuestionIntent.plan(c.query)?.kind??null;if(actual===c.expected)pass++;else console.log(JSON.stringify({...c,actual}));}
console.log('Intent only: '+pass+'/'+cases.length);if(pass!==cases.length)process.exitCode=1;
