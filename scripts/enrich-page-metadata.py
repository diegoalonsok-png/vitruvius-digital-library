#!/usr/bin/env python3
"""Metadatos académicos y accesibilidad básica en todas las páginas públicas.

Sólo AGREGA lo que falta en cada página; nunca borra ni reescribe lo existente:
  · Highwire Press (citation_*), que leen Zotero, Mendeley y Google Académico;
  · Dublin Core (DC.*), con la relación al DOI del proyecto;
  · Open Graph (og:*), para la vista previa al compartir;
  · JSON-LD schema.org WebPage, con autor (ORCID), editorial, fechas y DOI del sitio;
  · enlace canónico, cuando falta;
  · enlace «Saltar al contenido principal» (WCAG 2.2, criterio 2.4.1) cuando la página no lo tiene.

Las fechas salen del historial de git (primer y último commit de cada archivo); por eso el script
necesita un clon con historia (`git fetch --filter=blob:none --depth=4000 origin main`).
Quedan fuera las páginas con noindex, la verificación de Google y los archivos estabilizados que
protege .github/workflows/candado-correcciones.yml (requieren aprobación del responsable).

Uso: python3 scripts/enrich-page-metadata.py [--check]
"""
import glob, html, json, re, subprocess, sys
from collections import defaultdict

SITE = "https://vitruvius-digital-library.org/"
DOI = "https://doi.org/10.5281/zenodo.23868911"
ORCID = "https://orcid.org/0009-0004-3527-1588"
MARK = "<!-- vdl-meta-academica -->"
PROTECTED = {l.strip() for l in re.findall(r"^\s{12}([\w./-]+\.(?:html|js|json))\s*$",
             open(".github/workflows/candado-correcciones.yml", encoding="utf-8").read(), re.M)}
SKIP = {"google3c5cb2d9ef8db916.html"}
# Páginas cuyo control exige un único <script> (scripts/test-vitruvia-ia.mjs): sin JSON-LD añadido.
ONE_SCRIPT = {"vitruvia-ia.html"}
CHECK = "--check" in sys.argv


def git_dates():
    out = subprocess.run(["git", "log", "--format=@%cs", "--name-only", "--", "*.html"],
                         capture_output=True, text=True, check=True).stdout
    first, last, cur = {}, {}, None
    for line in out.splitlines():
        if line.startswith("@"):
            cur = line[1:]
        elif line.strip() and "/" not in line:
            last.setdefault(line, cur)   # git log va del más reciente al más antiguo
            first[line] = cur
    return first, last


def attr(s, pattern):
    m = re.search(pattern, s, re.S | re.I)
    return html.unescape(m.group(1)).strip() if m else ""


def esc(v):
    return html.escape(v, quote=True)


def main():
    first, last = git_dates()
    changed, report = [], defaultdict(int)
    for f in sorted(glob.glob("*.html")):
        if f in PROTECTED or f in SKIP:
            continue
        s = open(f, encoding="utf-8").read()
        if "</head>" not in s:
            continue
        head = s[: s.index("</head>")]
        if re.search(r'<meta[^>]+name="robots"[^>]+noindex', head, re.I) or MARK in head:
            continue
        title = re.sub(r"\s*\|\s*Vitruvius Digital Library\s*$", "", attr(head, r"<title>(.*?)</title>"))
        if not title:
            continue
        desc = attr(head, r'<meta\s+name="description"\s+content="([^"]*)"')
        lang = attr(s, r'<html[^>]*\blang="([^"]+)"') or "es"
        slug = f[:-5]
        canon = attr(head, r'<link[^>]+rel="canonical"[^>]+href="([^"]+)"') or (SITE + slug)
        d0 = first.get(f) or "2026-11-01"
        d1 = last.get(f) or d0
        add = []
        if 'rel="canonical"' not in head:
            add.append(f'<link rel="canonical" href="{esc(canon)}">'); report["canonical"] += 1
        if "citation_title" not in head:
            add += [f'<meta name="citation_title" content="{esc(title)}">',
                    '<meta name="citation_author" content="Kurilo, Diego">',
                    f'<meta name="citation_publication_date" content="{d0.replace("-", "/")}">',
                    f'<meta name="citation_online_date" content="{d1.replace("-", "/")}">',
                    '<meta name="citation_publisher" content="Sophia Lux Ediciones Académicas">',
                    '<meta name="citation_journal_title" content="Vitruvius Digital Library">',
                    f'<meta name="citation_language" content="{esc(lang)}">',
                    f'<meta name="citation_public_url" content="{esc(canon)}">']
            report["citation"] += 1
        if "DC.title" not in head:
            add += [f'<meta name="DC.title" content="{esc(title)}">',
                    '<meta name="DC.creator" content="Kurilo, Diego">',
                    '<meta name="DC.publisher" content="Vitruvius Digital Library · Sophia Lux Ediciones Académicas">',
                    f'<meta name="DC.date" content="{d0}">',
                    f'<meta name="DC.date.modified" content="{d1}">',
                    f'<meta name="DC.language" content="{esc(lang)}">',
                    f'<meta name="DC.identifier" content="{esc(canon)}">',
                    f'<meta name="DC.relation.isPartOf" content="{DOI}">',
                    '<meta name="DC.rights" content="Textos antiguos y materiales de terceros con su licencia propia; véase LICENSES.md">']
            if desc:
                add.append(f'<meta name="DC.description" content="{esc(desc)}">')
            report["dublin_core"] += 1
        if "og:title" not in head:
            add += ['<meta property="og:type" content="website">',
                    '<meta property="og:site_name" content="Vitruvius Digital Library">',
                    f'<meta property="og:title" content="{esc(title)}">',
                    f'<meta property="og:url" content="{esc(canon)}">',
                    f'<meta property="og:locale" content="{esc(lang.replace("-", "_"))}">']
            if desc:
                add.append(f'<meta property="og:description" content="{esc(desc)}">')
            report["open_graph"] += 1
        if "application/ld+json" not in s and f not in ONE_SCRIPT:
            ld = {"@context": "https://schema.org", "@type": "WebPage", "@id": canon + "#pagina", "url": canon,
                  "name": title, "inLanguage": lang, "datePublished": d0, "dateModified": d1,
                  "isAccessibleForFree": True,
                  "author": {"@type": "Person", "name": "Diego A. Kurilo", "identifier": ORCID},
                  "publisher": {"@type": "Organization", "name": "Sophia Lux Ediciones Académicas"},
                  "isPartOf": {"@type": "WebSite", "name": "Vitruvius Digital Library", "url": SITE, "identifier": DOI}}
            if desc:
                ld["description"] = desc
            add.append('<script type="application/ld+json">' + json.dumps(ld, ensure_ascii=False).replace("</", "<\\/") + "</script>")
            report["json_ld"] += 1
        new = s
        # Enlace para saltar al contenido: sólo si la página tiene <main> y ningún enlace de salto.
        if "<main" in s and not re.search(r'<a[^>]+href="#[^"]+"[^>]*>\s*(?:Saltar|Ir al contenido|Skip|Aller au contenu|Vai al contenuto)|class="[^"]*skip|skip-link', s, re.I):
            m = re.search(r"<main\b([^>]*)>", new)
            mid = attr(m.group(0), r'\bid="([^"]+)"')
            if not mid:
                mid = "contenido" if 'id="contenido"' not in new else "vdl-principal"
                new = new[: m.start()] + f'<main id="{mid}"' + m.group(1) + ">" + new[m.end():]
            b = re.search(r"<body\b[^>]*>", new)
            if b:
                # Clase library-skip-link: assets/theme.js no inyecta un segundo enlace si ya existe uno.
                skip = (f'<a class="vdl-skip library-skip-link" href="#{mid}" lang="es">Saltar al contenido principal</a>')
                new = new[: b.end()] + skip + new[b.end():]
                add.append('<style>.vdl-skip{position:absolute;left:-9999px;top:6px;z-index:9999;padding:9px 13px;background:#fff;color:#111;font:600 14px/1.2 system-ui,sans-serif;border-radius:4px}.vdl-skip:focus{left:12px;outline:3px solid #ffdf75}</style>')
                report["saltar_al_contenido"] += 1
        if not add:
            continue
        block = "\n" + MARK + "\n" + "\n".join(add) + "\n"
        i = new.index("</head>")
        new = new[:i] + block + new[i:]
        changed.append(f)
        if not CHECK:
            open(f, "w", encoding="utf-8").write(new)
    print(f"{len(changed)} páginas enriquecidas", dict(report))
    return changed


if __name__ == "__main__":
    main()
