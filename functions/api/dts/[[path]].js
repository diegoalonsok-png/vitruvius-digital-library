// Vitruvius Digital Library · Distributed Text Services (DTS) 1.0 API
// Specification: https://dtsapi.org/specifications/
//
// Read-only. Serves the passages already published in data/structured/*.json
// (V514, V554, V297), addressed by CTS URN and canonical citation (book.chapter.section).
// It does not copy, move or modify any text: every response is built from those files.

const CONTEXT = "https://dtsapi.org/context/v1.0.json";
const WORK = "urn:cts:latinLit:phi1056.phi001";
const BASE = "/api/dts";

const EDITIONS = {
  v514: { file: "/data/structured/recensio-es.json", version: "V514", doi: "10.5281/zenodo.23884757",
          title: "Vitruvio. De architectura. Nueva recensio académica bilingüe", tLang: "es", tCode: "spa", tName: "castellano" },
  v554: { file: "/data/structured/recensio-fr.json", version: "V554", doi: "10.5281/zenodo.23885110",
          title: "Vitruve. De architectura. Nouvelle recensio académique bilingue", tLang: "fr", tCode: "fre", tName: "français" },
  v297: { file: "/data/structured/theory-en.json", version: "V297", doi: "10.5281/zenodo.23885404",
          title: "The Architect of Theory: Vitruvius and the Intellectual World of Roman Antiquity", tLang: "en", tCode: "eng", tName: "English" },
};

// One DTS Resource per edition and language layer.
const RESOURCES = {};
for (const [key, e] of Object.entries(EDITIONS)) {
  RESOURCES[`${WORK}.vdl-${key}-lat`] = { key, layer: "latin", lang: "la",
    title: `Vitruvius, De architectura · Latin text of ${e.version}` };
  RESOURCES[`${WORK}.vdl-${key}-${e.tCode}`] = { key, layer: "translation", lang: e.tLang,
    title: `Vitruvius, De architectura · ${e.tName} translation (${e.version})` };
}

const CITE_TREE = [{ "@type": "CitationTree", citeStructure: [{ "@type": "CiteStructure", citeType: "book",
  citeStructure: [{ "@type": "CiteStructure", citeType: "chapter",
    citeStructure: [{ "@type": "CiteStructure", citeType: "section" }] }] }] }];

const HEADERS = { "Access-Control-Allow-Origin": "*", "Cache-Control": "public, max-age=3600",
  "X-Content-Type-Options": "nosniff" };
const json = (data, status = 200) => new Response(JSON.stringify(data, null, 1), { status,
  headers: { ...HEADERS, "Content-Type": "application/ld+json; charset=utf-8" } });
const error = (status, title, description) => json({ "@context": CONTEXT, "@type": "Error",
  statusCode: status, title, description }, status);
const xmlEsc = s => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const cache = new Map();
async function loadEdition(env, request, key) {
  if (cache.has(key)) return cache.get(key);
  const res = await env.ASSETS.fetch(new URL(EDITIONS[key].file, request.url));
  if (!res.ok) throw new Error(`edition ${key} unavailable`);
  const data = await res.json();
  const units = data.passages.map(p => ({ id: String(p.locus), book: String(p.book), chapter: String(p.chapter),
    section: String(p.section), latin: p.latin || "", translation: p.translation || "" }));
  cache.set(key, units);
  return units;
}

// Citable units of the three-level tree, in document order.
function tree(units) {
  const out = [], seen = new Set();
  for (const u of units) {
    const b = u.book, c = `${u.book}.${u.chapter}`;
    if (!seen.has(b)) { seen.add(b); out.push({ identifier: b, "@type": "CitableUnit", level: 1, parent: null, citeType: "book" }); }
    if (!seen.has(c)) { seen.add(c); out.push({ identifier: c, "@type": "CitableUnit", level: 2, parent: b, citeType: "chapter" }); }
    if (!seen.has(u.id)) { seen.add(u.id); out.push({ identifier: u.id, "@type": "CitableUnit", level: 3, parent: c, citeType: "section" }); }
  }
  return out;
}

const within = (unitId, ref) => unitId === ref || unitId.startsWith(ref + ".");

function resourceDescription(id, origin) {
  const r = RESOURCES[id], e = EDITIONS[r.key];
  return { "@id": id, "@type": "Resource", title: r.title,
    description: `${e.title}, ${e.version}. Edited by Diego A. Kurilo (Editorial Sophia Lux, 2026). ${r.layer === "latin" ? "Latin text as established in this edition." : "Translation published in this edition."}`,
    totalParents: 1, totalChildren: 0,
    dublinCore: { title: r.title, creator: ["Vitruvius", "Kurilo, Diego A. (ed.)"], publisher: "Editorial Sophia Lux",
      language: [r.lang], date: "2026", identifier: [`https://doi.org/${e.doi}`, id],
      rights: "Rights as stated in the edition and its DOI record. See https://vitruvius-digital-library.org/LICENSES.md",
      source: `${origin}${e.file}` },
    collection: `${BASE}/collection?id={id}`.replace("{id}", encodeURIComponent(id)),
    navigation: `${BASE}/navigation?resource=${encodeURIComponent(id)}{&ref,start,end,tree,down}`,
    document: `${BASE}/document?resource=${encodeURIComponent(id)}{&ref,start,end,tree,mediaType}`,
    citationTrees: CITE_TREE, mediaTypes: ["application/tei+xml", "text/plain", "application/json"] };
}

function entryPoint() {
  return json({ "@context": CONTEXT, "@id": BASE, "@type": "EntryPoint", dtsVersion: "1.0",
    collection: `${BASE}/collection{?id,page,nav}`,
    navigation: `${BASE}/navigation{?resource,ref,start,end,down,tree,page}`,
    document: `${BASE}/document{?resource,ref,start,end,tree,mediaType}` });
}

function collection(url) {
  const id = url.searchParams.get("id") || WORK, origin = url.origin;
  if (RESOURCES[id]) return json({ "@context": CONTEXT, dtsVersion: "1.0", ...resourceDescription(id, origin) });
  if (id !== WORK) return error(404, "Not Found", `Unknown collection or resource: ${id}`);
  const member = Object.keys(RESOURCES).map(r => resourceDescription(r, origin));
  return json({ "@context": CONTEXT, dtsVersion: "1.0", "@id": WORK, "@type": "Collection",
    title: "Vitruvius, De architectura (Vitruvius Digital Library)",
    description: "Critical Latin text and translations of the three editions by Diego A. Kurilo (V514 Spanish, V554 French, V297 English), addressable by CTS URN and canonical citation.",
    dublinCore: { creator: ["Vitruvius"], language: ["la", "es", "fr", "en"], publisher: "Editorial Sophia Lux" },
    totalParents: 0, totalChildren: member.length, member,
    collection: `${BASE}/collection{?id,page,nav}` });
}

function pickUnits(all, url) {
  const ref = url.searchParams.get("ref"), start = url.searchParams.get("start"), end = url.searchParams.get("end");
  if (ref && (start || end)) return { err: error(400, "Bad Request", "Use either ref or start/end, not both.") };
  if ((start && !end) || (end && !start)) return { err: error(400, "Bad Request", "start and end must be used together.") };
  if (ref) {
    const sel = all.filter(u => within(u.id, ref));
    if (!sel.length) return { err: error(404, "Not Found", `No citable unit ${ref}.`) };
    return { sel, ref };
  }
  if (start) {
    const a = all.findIndex(u => within(u.id, start));
    let b = -1; all.forEach((u, i) => { if (within(u.id, end)) b = i; });
    if (a < 0 || b < 0 || b < a) return { err: error(404, "Not Found", `Invalid range ${start}–${end}.`) };
    return { sel: all.slice(a, b + 1), start, end };
  }
  return { sel: all };
}

async function navigation(url, env, request) {
  const id = url.searchParams.get("resource");
  if (!id || !RESOURCES[id]) return error(id ? 404 : 400, id ? "Not Found" : "Bad Request", "Parameter resource must be one of the resource URNs listed in the collection.");
  const units = await loadEdition(env, request, RESOURCES[id].key);
  const nodes = tree(units);
  const ref = url.searchParams.get("ref"), start = url.searchParams.get("start"), end = url.searchParams.get("end");
  const downRaw = url.searchParams.get("down");
  let down = downRaw === null ? (ref || start ? 0 : 1) : Number(downRaw);
  if (!Number.isInteger(down) || down < -1) return error(400, "Bad Request", "down must be an integer ≥ -1.");
  const body = { "@context": CONTEXT, dtsVersion: "1.0", "@type": "Navigation", "@id": url.pathname + url.search,
    resource: resourceDescription(id, url.origin) };
  let base = nodes, level0 = 0;
  if (ref) {
    const node = nodes.find(n => n.identifier === ref);
    if (!node) return error(404, "Not Found", `No citable unit ${ref}.`);
    body.ref = node; level0 = node.level; base = nodes.filter(n => n.identifier !== ref && within(n.identifier, ref));
  } else if (start || end) {
    if (!start || !end) return error(400, "Bad Request", "start and end must be used together.");
    const s = nodes.find(n => n.identifier === start), e = nodes.find(n => n.identifier === end);
    if (!s || !e) return error(404, "Not Found", `Invalid range ${start}–${end}.`);
    body.start = s; body.end = e; level0 = Math.min(s.level, e.level);
    const a = nodes.indexOf(s); let b = nodes.indexOf(e);
    while (b + 1 < nodes.length && within(nodes[b + 1].identifier, end)) b++;
    base = nodes.slice(a, b + 1);
  }
  if (down === -1) body.member = base;
  else if (down > 0) body.member = base.filter(n => n.level > level0 && n.level <= level0 + down);
  else if (start) body.member = base.filter(n => n.level === level0);
  return json(body);
}

function teiDocument(id, units, sel, opts) {
  const r = RESOURCES[id], e = EDITIONS[r.key];
  const text = u => r.layer === "latin" ? u.latin : u.translation;
  const books = [];
  for (const u of sel) {
    let b = books.at(-1); if (!b || b.n !== u.book) books.push(b = { n: u.book, chapters: [] });
    let c = b.chapters.at(-1); if (!c || c.n !== u.chapter) b.chapters.push(c = { n: u.chapter, sections: [] });
    c.sections.push(u);
  }
  const body = books.map(b => `<div type="textpart" subtype="book" n="${xmlEsc(b.n)}">` +
    b.chapters.map(c => `<div type="textpart" subtype="chapter" n="${xmlEsc(c.n)}">` +
      c.sections.map(u => `<div type="textpart" subtype="section" n="${xmlEsc(u.section)}"><ab xml:lang="${r.lang}">${xmlEsc(text(u).trim())}</ab></div>`).join("") +
    "</div>").join("") + "</div>").join("\n");
  const header = `<teiHeader><fileDesc><titleStmt><title>${xmlEsc(r.title)}</title><author>Vitruvius</author><editor ref="https://orcid.org/0009-0004-3527-1588">Diego A. Kurilo</editor></titleStmt>` +
    `<publicationStmt><publisher>Editorial Sophia Lux · Vitruvius Digital Library</publisher><idno type="DOI">${e.doi}</idno><idno type="CTS-URN">${xmlEsc(id)}</idno><availability><p>Rights as stated in the edition and its DOI record.</p></availability></publicationStmt>` +
    `<sourceDesc><bibl>${xmlEsc(e.title)}, ${e.version}, 2026. https://doi.org/${e.doi}</bibl></sourceDesc></fileDesc>` +
    `<encodingDesc><refsDecl n="CTS"><citeStructure unit="book" match="//body/div[@subtype='book']" use="@n"><citeStructure unit="chapter" match="div[@subtype='chapter']" use="@n" delim="."><citeStructure unit="section" match="div[@subtype='section']" use="@n" delim="."/></citeStructure></citeStructure></refsDecl></encodingDesc></teiHeader>`;
  const whole = !opts.ref && !opts.start;
  const inner = `<div type="edition" xml:lang="${r.lang}" n="${xmlEsc(id)}">\n${body}\n</div>`;
  return `<?xml version="1.0" encoding="UTF-8"?>\n<TEI xmlns="http://www.tei-c.org/ns/1.0"${whole ? "" : ' xmlns:dts="https://w3id.org/api/dts#"'}>${header}<text><body>` +
    (whole ? inner : `<dts:wrapper>${inner}</dts:wrapper>`) + "</body></text></TEI>\n";
}

async function documentEndpoint(url, env, request) {
  const id = url.searchParams.get("resource");
  if (!id || !RESOURCES[id]) return error(id ? 404 : 400, id ? "Not Found" : "Bad Request", "Parameter resource must be one of the resource URNs listed in the collection.");
  const units = await loadEdition(env, request, RESOURCES[id].key);
  const picked = pickUnits(units, url);
  if (picked.err) return picked.err;
  const mediaType = url.searchParams.get("mediaType") || "application/tei+xml";
  const r = RESOURCES[id];
  const linkHdr = { ...HEADERS, Link: `<${BASE}/collection?id=${encodeURIComponent(id)}>; rel="collection"` };
  if (mediaType === "application/tei+xml")
    return new Response(teiDocument(id, units, picked.sel, picked), { headers: { ...linkHdr, "Content-Type": "application/tei+xml; charset=utf-8" } });
  if (mediaType === "text/plain")
    return new Response(picked.sel.map(u => `${u.id}\t${(r.layer === "latin" ? u.latin : u.translation).trim()}`).join("\n") + "\n",
      { headers: { ...linkHdr, "Content-Type": "text/plain; charset=utf-8" } });
  if (mediaType === "application/json")
    return new Response(JSON.stringify({ resource: id, passages: picked.sel.map(u => ({ ref: u.id, urn: `${id}:${u.id}`,
      text: (r.layer === "latin" ? u.latin : u.translation).trim() })) }, null, 1),
      { headers: { ...linkHdr, "Content-Type": "application/json; charset=utf-8" } });
  return error(406, "Not Acceptable", "mediaType must be application/tei+xml, text/plain or application/json.");
}

export async function onRequest({ request, env, params }) {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: { ...HEADERS, "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS" } });
  if (request.method !== "GET" && request.method !== "HEAD") return error(405, "Method Not Allowed", "Read-only API: use GET.");
  const url = new URL(request.url);
  const path = (Array.isArray(params.path) ? params.path : [params.path].filter(Boolean)).join("/");
  try {
    if (path === "") return entryPoint();
    if (path === "collection") return collection(url);
    if (path === "navigation") return await navigation(url, env, request);
    if (path === "document") return await documentEndpoint(url, env, request);
    return error(404, "Not Found", "Endpoints: /api/dts, /api/dts/collection, /api/dts/navigation, /api/dts/document.");
  } catch (e) {
    return error(503, "Service Unavailable", String(e.message || e));
  }
}
