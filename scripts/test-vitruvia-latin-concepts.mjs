import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const window={};new Function("window",readFileSync("assets/vitruvia-entity-resolver.js","utf8"))(window);
const api=window.VitruviaEntityResolver;
for(const q of ["El santa santorum","Sancta Sanctorum","Sancta-sanctorum","Sanctasanctórum","Sanctum sanctorum","Santo de los Santos","Holy of Holies","¿Qué significa el santa santorum?"]){assert.equal(api.canonicalConcept(q),"Sanctasanctórum");assert.equal(api.documentedConceptRows(q).length,2);}
for(const q of ["Santa Teresa","Sancta Sanctorum Roma","Santa María","El Quijote","Santo Tomás de Aquino"])assert.equal(api.canonicalConcept(q),null);
assert.equal(api.documentedConceptRows("El santa santorum")[0].documentedConcept,true);
console.log("PASS: Latin concept and disambiguation checks");
