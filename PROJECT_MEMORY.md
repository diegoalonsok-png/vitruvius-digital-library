# Memoria técnica compartida — Vitruvia AI
Fecha inicial: 2026-11-28. Registro de coordinación, no auditoría exhaustiva.

## Objetivo del responsable
Convertir Vitruvia en un motor de investigación semántica y generativa comparable a Google AI Mode (no a la aplicación Gemini), con respuestas reflexivas, contextualización, investigación paralela, referencias comprobables, autocorrección y mejora cotidiana. Priorizar gratuidad, acceso académico, velocidad y diseño existente. Inglés por defecto y preferencia global de idioma. Respetar íntegramente AGENTS.md y la política de R2.

## Estado de referencia
- En main se han localizado assets/vitruvia-ai.js (E5/BM25) y assets/vitruvia-local-generative.js (WebLLM/Qwen experimental). Revisar versiones vigentes antes de editar. La existencia del código no demuestra ejecución neuronal en producción.
- Se han realizado pruebas del resolutor de temas y del detector contextual; no equivalen a una evaluación independiente del modelo. Existen scripts/test-vitruvia-semantic-retrieval.mjs y scripts/test-vitruvia-conversation.mjs.
- Se mencionó desarrollo Python/PyTorch en otros chats, pero aún no se ha localizado una implementación verificable en main. Buscar ramas, PR y artefactos antes de duplicar. No afirmar entrenamiento diario de pesos sin evidencia.
- Evaluación horaria existente; meta académica previamente propuesta 9,75/10, sin calificación global validada.

## Próximas prioridades
1. Validar ejecución real de la IA en producción, cobertura de fuentes y calidad de respuestas reflexivas; medir latencias y contrastar citas.
2. Banco de preguntas inéditas, pruebas ciegas y comparaciones equivalentes con Google AI Mode y ChatGPT; registrar fallos y corregir sin sobreajuste.
3. Consolidar motor único de planificación, recuperación, síntesis, autocorrección y contexto; evaluar infraestructura abierta para inferencia/entrenamiento sin costes no autorizados.
4. Arquitectos de todas las épocas: biografía, obras cronológicas, plantas, cortes, vistas, perspectivas y tratados. Adaptar presentación a cada disciplina.
5. Conservar biblioteca, facsímiles, rutas, catálogos y reglas de almacenamiento R2; no alterar otros componentes sin motivo.

## Protocolo de continuidad entre chats (Mac, celular y automatizaciones)
- Leer este archivo, AGENTS.md si existe y el estado actual de main antes de iniciar. Comprobar commits recientes, PR abiertos y cambios concurrentes; no asumir que una conversación contiene el estado completo.
- No duplicar módulos o tareas. Si dos ramas modifican el mismo componente, reconciliar cambios y probar antes de fusionar; no sobrescribir trabajo ajeno.
- Separar diseño propuesto, código publicado en repositorio, pruebas unitarias, pruebas integrales y despliegue en producción.
- Actualizar este registro al concluir cada cambio significativo: fecha UTC, objetivo, archivos, commit/PR, pruebas y resultados reales, limitaciones y próximo paso. Mantener un historial compacto, sin datos personales, claves o conversaciones privadas.
- No atribuir una puntuación global a una prueba parcial ni declarar publicado lo no verificado. No realizar gastos no autorizados.

## Ciclo de confianza: Modelo → Comprobaciones → Memoria → Entorno de ejecución → Bucles → Trabajo en el que puedes confiar

- **Modelo:** identificar el modelo neuronal o motor real, su versión, capacidades y límites; no confundir reglas con entrenamiento.
- **Comprobaciones:** establecer línea base, casos inéditos reservados, métricas y controles de regresión antes de aceptar cambios.
- **Memoria:** conservar decisiones, resultados, errores, versiones y pendientes en registros técnicos versionados, sin datos privados.
- **Entorno de ejecución:** verificar recursos, permisos, dependencias y ejecución real en el entorno de prueba y, cuando esté autorizado, producción.
- **Bucles:** recuperar la memoria anterior, experimentar, corregir, medir y conservar únicamente mejoras verificadas; limitar iteraciones y recursos, descartar regresiones y evitar duplicaciones.
- **Trabajo en el que puedes confiar:** exigir evidencia reproducible, trazabilidad de commits, pruebas y estado de despliegue; declarar incertidumbres y bloqueos. No equiparar autoevaluación con validación independiente.

## 2026-11-28 — Regresión contextual
- Main: 79e06d7 (detector contextual), 45cb167 (104 casos de regresión). 24 preguntas nuevas: 11/24 antes, 24/24 después del ajuste; no son validación independiente. Se ejecutaron 100 casos del resolutor, 104 del detector y 9 comprobaciones sintéticas de recuperación (213/213 en total). Actualizada referencia de script a 20261128-context-v3. Pendiente verificar despliegue, WebGPU/Qwen en navegador y preguntas inéditas reservadas.

## 2026-11-28 — Consolidación de búsqueda
- Auditoría de main: 56 scripts externos iniciales y 39 módulos opcionales únicos. No se hallaron inclusiones iniciales duplicadas por URL base; sí responsabilidades solapadas y carga indiscriminada de 23 módulos research.
- Commit 328b917 y cambios asociados: preguntas de comparación y valoración cargan 3 módulos research-core en vez de 23; se evita activar automáticamente galerías (salvo petición visual), resolver un nombre único en entity-card y web-dossier para esas preguntas. Las consultas normales conservan el paquete completo. Sintaxis JS comprobada y 7 casos de ruta superados; pendiente comprobar tiempo, efectos en paneles y despliegue Cloudflare.
- Backend experimental Python/PyTorch: services/vitruvia-torch/app.py, requirements.txt y README.md. Código presente en main; pesos, servidor, ejecución neuronal real y conexión con barra pendientes. No duplicar servicios antes de verificar.
- Prioridad: inventariar responsabilidades, unificar recuperación y diagnóstico, medir red/CPU y evitar nuevos módulos paralelos; conservar funciones especializadas, obras y R2.

## 2026-11-28 — Órdenes directas: documentación gráfica y lectura
- Incidente: «Mostrar plantas de arquictura moderna» no iniciaba imágenes si no había resultados de texto. Cambios 2770342, f789d76, 7194179, 8e448bb: ruta architectural-visual, correcciones ortográficas acotadas, búsqueda Commons paralela y filtro documental por metadatos; 12 casos de intención + 5 filtros sintéticos superados. No equivale a verificar pertinencia de cada lámina ni la respuesta en producción.
- Lectura: 5474b66, 3e8c081, 6cd5ff6: órdenes leer/abrir/mostrar texto completo en ES/EN/FR, búsqueda por título, tarjeta de lectura anticipada, enlace directo verificado para Don Quijote en español (Gutenberg 2000), descubrimiento general mediante Gutendex con copyright=false, idioma, título y URL Gutenberg, alternativa Wikisource/catálogos. No se descargaron obras ni se modificó R2. La marca de dominio público de Gutendex corresponde a EE.UU.; no certifica todos los países. 10 casos de lectura, 3 comprobaciones de selección y 14 regresiones anteriores superadas; API remota y navegación del sitio pendientes de prueba real. No duplicar módulos; ampliar familias de órdenes sin respuesta fija por cada consulta. Cloudflare y PyTorch operativo pendientes de confirmación.

## 2026-11-28 — 500 órdenes y lectura directa
- 500 consultas sintéticas (100 por grupo: lectura, gráfica, comparación, explicación, convencional), baseline 360/500, ajustado 500/500 en la misma batería, no validación independiente ni de respuestas. Fixtures tests/vitruvia-500-commands.json y runner scripts/test-vitruvia-500-commands.mjs. Tras conectar el lector, regresión 500/500.
- Reutilización de classics-simple-parallel.html para Gutenberg 2000 (8d34b94, 67e4db7, 96cec20). Ruta work=gutenberg-2000&source=gutenberg; carga externa de texto en un panel, controles existentes, sin traducción automática, respaldo directo Gutenberg; no se adquirieron archivos ni se alteró R2. La segmentación es por fragmentos, no capítulos. Se probaron sintaxis y segmentación sintética, no la descarga íntegra desde navegador; la fuente directa respondió 503 en comprobación web y el espejo GitHub tiene registro de archivo pero no se pudo verificar su contenido completo. Pendientes lectura efectiva en navegador, Cloudflare y 500 respuestas reales (casos reservados adicionales, calidad y latencia).

## 2026-11-28 — Reconstrucción progresiva del núcleo de Vitruvia
El usuario observa que las consultas simples fallan (El Quijote propone restaurante). Priorizar una arquitectura de intención → identidad canónica → acción/recuperación → evaluación → presentación. Reutilizar módulos existentes; identificar responsabilidades duplicadas antes de retirar código; mantener biblioteca, R2, visores, diseño y funcionalidades. No desplegar una reescritura total sin pruebas de regresión y navegador. 52b703c, 5099ec6, 5556fe2, 48ba77c: filtro compartido de homónimos comerciales en resolución, autocompletado y resultados; alias explícito Don Quijote de la Mancha, preservando consultas comerciales explícitas; 14 pruebas sintéticas de filtro y sintaxis. No comprobado en producción. Biblioteca primero: f88b8ae, cca5d75, 500 regresiones de clasificación y 13 selecciones de edición contra registro real, no lectura efectiva. Auditar sugerencias, URL final, resultados y acción visible en navegador; si no hay acceso, declarar bloqueo. No confundir correcciones de regex con entrenamiento neuronal.

## 2026-11-30 — Independent academic ecosystem
- Owner approved independent fronts, without redesigning current site. Branch feature/academic-ecosystem-20261130: ecosystem.html, ecosystem-research.html (Studium notebook prototype, local TXT export), ecosystem-quality.html (shared corpus statistics and transparent roadmap). Existing pages for-researchers.html and auditoria-academica.html receive only scope-label corrections, no layout or code changes. 25/25 distinct local references in the three new pages exist in the branch; one H1 per page. Browser/theme/language/export/fetch runtime and deployment still pending. English default; ES/FR integration pending. No changes to books, R2, index files, homepage or shared styling. The current shared statistics file declares 1024 catalogue IDs and 367 classical lexical original works, but does not reconcile the expanded R2 descriptor. Do not compute a certified pending count until IDs match. Goal 9.85/10, not attained. Further scientific tools remain planned, not operational.

## 2026-11-30 — Ecosystem integration, immediate work
- Owner clarified the research ecosystem already exists; Ecosystem presents and integrates it rather than claiming to create it. 54e671f: recognise specialist Vitruvian corpus lexical search, Lexicon lexical/semantic/comparative functions, Vitruvia online discovery and Bibliotheca original reading/passages. be98ada: Studium GET search sends q/mode to existing Lexicon (palabra) or Vitruvia (all); links to existing corpus and catalogue. 8e5f1b6: show registered texts and expanded R2 descriptor separately; do not add overlapping counts. Static branch checks 8/8; not browser or live query tests. No production changes, no new automation, no R2 writes or books. Pending browser validation and review of draft PR #583.

## 2026-11-30 — Studium structured research notebook
- 19ad3e9 and f354457: separate research question, bibliographic source/locus, original passage, translation and translator/method, documentary evidence and interpretation. Local TXT and schema-versioned JSON export; no server persistence, no new storage, user-entered citations are not verified. Empty note guard and accessible status.
- Node syntax passed; local Chromium fixture exercised the exact JS blob 4831e71d42e39f7bc843b63baa9d39fb6a52a623 (local match: true), 4/4 checks: empty guard, JSON Unicode and six fields, TXT evidence/interpretation separation, no page JS errors. Markup ID wiring: true. Full site rendering, theme/language, real search queries and production remain untested; no network/DNS access in local runner. No new scheduled tasks or public site changes.

## 2026-11-30 — Scientific laboratories and Studium extensions
- Independent front ecosystem-laboratories.html: interactive source-attributed manuscript groups, sample vocabulary comparison, Etymologicum attestations and lexical graph, six architectural concepts with locus links, KWIC/frequency and adjacent counts, filterable chronology from existing manuscript register. No direct genealogy or historical influence inferred; full historical semantics and nonlexical graph coverage still pending.
- Studium: local note collections, bibliography and citations from researcher metadata, CSV/RIS/BibTeX/TEI-note export, contrast of two interpretations. 16/16 simulated DOM checks against actual repository data (115 lexical entries and 19 manuscripts), plus 4/4 collection bibliography/dispute checks. Last addition: direct catalogue metadata for unambiguous sigla; JS syntax validated. Full browser/site/deployment and TEI schema validation pending. No new books, R2 writes, paid services, automation, homepage or shared-style changes. Academic quality includes stable weighted evidence rubric, target 9.85 not a grade.

## 2026-11-30 — Owner decision: withdraw redundant Ecosystem
- Owner explicitly rejected the new redundant Ecosystem/Studium fronts. Remove only their 12 dedicated files introduced in PRs #583/#584. Do not restore or recreate these fronts or duplicate existing tools. Preserve Vitruvius, Vitruvia, Lexicon, Bibliotheca, their UI, shared assets and all corpus/index data. Preserve independent textual corrections and all unrelated changes. Improve existing tools internally only when authorized; no new books, paid services or new schedules.
