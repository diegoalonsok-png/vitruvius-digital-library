#!/usr/bin/env python3
"""Genera data/apparatus/conspectus-testimoniorum-recursos.json.

Une, para cada sigla del aparato comparativo, la ficha del inventario de
códices (data/vitruvia-codices.json), los folios en alta resolución que ya
están en R2 (data/r2/manifiesto-r2.json) y los manifiestos IIIF
institucionales ya citados en el sitio (bibliografia.json).

Solo lee manifiestos y enlaza: no descarga, no recodifica ni modifica imagen
alguna. Las rutas R2 se copian tal como figuran en el manifiesto.
"""
import json
import pathlib
import subprocess

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "data/apparatus/conspectus-testimoniorum-recursos.json"

APARATO = json.loads((ROOT / "data/apparatus/aparato-comparativo.json").read_text(encoding="utf-8"))
CODICES = {r["id"]: r for r in json.loads((ROOT / "data/vitruvia-codices.json").read_text(encoding="utf-8"))["records"]}
R2 = json.loads((ROOT / "data/r2/manifiesto-r2.json").read_text(encoding="utf-8"))
BIBLIO = (ROOT / "bibliografia.json").read_text(encoding="utf-8")
H_DIR = "images/CODEX_H_HARLEY_2767_ARCHIVO_MAESTRO_NO_BORRAR"
H_INDEX = json.loads((ROOT / H_DIR / "indice-folios.json").read_text(encoding="utf-8"))

SIGLA_A_FICHA = {"H": "harley-2767", "G": "gudianus-69", "E": "gudianus-132", "S": "selestat-17"}
# Catálogos y manifiestos institucionales que el sitio ya cita (no se agregan direcciones nuevas).
CATALOGO_HAB = {
    "G": "https://diglib.hab.de/?db=mss&list=ms&id=69-gud-lat",
    "E": "https://diglib.hab.de/?db=mss&list=ms&id=132-gud-lat",
}
MANIFIESTO_HAB = {
    "G": "https://diglib.hab.de/mss/69-gud-lat/manifest",
    "E": "https://diglib.hab.de/mss/132-gud-lat/manifest",
}
VISORES_EXTRA = {
    "G": [{"titulo": "Scriptorium Gudiani · lector experimental", "url": "scriptorium-gudiani.html"}],
    "E": [{"titulo": "Scriptorium Gudiani · lector experimental", "url": "scriptorium-gudiani.html"}],
    "S": [{"titulo": "Index codicum · filiaciones discutidas", "url": "index-codicum.html"}],
}


def commit():
    try:
        return subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=ROOT, text=True).strip()
    except Exception:
        return ""


def folios_r2(prefijo):
    items = [i for i in R2["items"] if i["ruta"].startswith(prefijo + "/") and i["ruta"].lower().endswith(".jpg")]
    return items


def recursos_h():
    items = folios_r2(H_DIR)
    por_archivo = {i["ruta"].rsplit("/", 1)[1]: i for i in items}
    imagenes = H_INDEX["imagenes"]
    primera = next((im for im in imagenes if im["etiquetaOriginal"] == "f.1r"), imagenes[0])
    r = por_archivo.get(primera["archivo"])
    return {
        "imagenes": len(items),
        "imagenesIndice": H_INDEX["totalImagenes"],
        "bytes": sum(i["bytes"] for i in items),
        "prefijo": R2["publico"].rstrip("/") + "/" + H_DIR + "/",
        "muestra": {
            "etiqueta": primera["etiquetaOriginal"],
            "url": R2["publico"].rstrip("/") + "/" + H_DIR + "/" + primera["archivo"],
            "sha256": (r or {}).get("sha256") or primera.get("sha256"),
        },
        "indice": H_DIR + "/indice-folios.json",
        "criterio": H_INDEX["criterioFoliacion"],
        "manifiestoInstitucional": H_INDEX["fuenteManifiesto"],
        "derechos": H_INDEX["derechosFuente"],
    }


def main():
    salida = {
        "schema": "vdl-conspectus-recursos-1",
        "descripcion": "Recursos documentales por sigla: signatura, datación, visores del sitio, folios en alta resolución en R2 (solo enlace) y registros institucionales.",
        "politicaImagenes": "Los folios se enlazan tal como fueron descargados y guardados en R2: sin redimensionar, recortar, recodificar ni reemplazar.",
        "fuentes": ["data/apparatus/aparato-comparativo.json", "data/vitruvia-codices.json", "data/r2/manifiesto-r2.json", H_DIR + "/indice-folios.json", "bibliografia.json"],
        "commit": commit(),
        "siglas": [],
    }
    for sigla, descripcion in APARATO.get("testimonios", {}).items():
        ficha = CODICES.get(SIGLA_A_FICHA.get(sigla, ""), {})
        visores = []
        if ficha.get("reader"):
            visores.append({"titulo": "Visor principal", "url": ficha["reader"]})
        for v in ficha.get("secondaryReaders", []):
            visores.append({"titulo": v["title"], "url": v["url"]})
        visores += VISORES_EXTRA.get(sigla, [])
        institucional = []
        if ficha.get("source"):
            institucional.append({"titulo": ficha.get("sourceLabel") or "Registro institucional", "url": ficha["source"]})
        if sigla in CATALOGO_HAB and not any("diglib.hab.de" in i["url"] for i in institucional):
            institucional.append({"titulo": "Herzog August Bibliothek · catálogo", "url": CATALOGO_HAB[sigla]})
        iiif = None
        if sigla == "H":
            iiif = H_INDEX["fuenteManifiesto"]
        elif sigla in MANIFIESTO_HAB and MANIFIESTO_HAB[sigla].replace("https://", "") in BIBLIO:
            iiif = MANIFIESTO_HAB[sigla]
        entrada = {
            "sigla": sigla,
            "descripcion": descripcion,
            "consenso": not bool(ficha),
            "titulo": ficha.get("title"),
            "custodia": ficha.get("library"),
            "datacion": ficha.get("date"),
            "visores": visores,
            "institucional": institucional,
            "iiif": iiif,
            "r2": recursos_h() if sigla == "H" else None,
        }
        salida["siglas"].append(entrada)
    OUT.write_text(json.dumps(salida, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"{OUT.relative_to(ROOT)}: {len(salida['siglas'])} siglas")


if __name__ == "__main__":
    main()
