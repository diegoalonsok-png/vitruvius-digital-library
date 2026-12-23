#!/usr/bin/env python3
"""Motor Python de mejora continua del orden por importancia de Vitruvia.

Lee los rasgos que mide scripts/dump-vitruvia-entity-features.mjs (Wikidata en
vivo) y busca, por ascenso coordenado, los pesos que ponen primero la entidad
esperada en la parte de ENTRENAMIENTO del banco. La parte RESERVADA sólo se usa
para comprobar: una propuesta que empeora lo reservado se descarta.

Nunca modifica el código: escribe una propuesta (--out) y un informe. Aplicar los
pesos en assets/vitruvia-entity-order.js requiere revisión humana y un PR.
"""
from __future__ import annotations
import argparse, json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def current_weights() -> dict:
    src = (ROOT / "assets/vitruvia-entity-order.js").read_text(encoding="utf-8")
    m = re.search(r"const WEIGHTS=\{([^}]*)\}", src)
    return {k: float(v) for k, v in re.findall(r"(\w+):(-?[\d.]+)", m.group(1))}


def score(case, w):
    best = max(case["candidates"], key=lambda c: sum(w.get(k, 0) * v for k, v in c["features"].items()))
    return best["id"] == case["gold"]


def valid(w):
    """Restricciones de sentido común: un nombre idéntico pesa al menos lo que un
    nombre más largo que empieza igual; la importancia nunca resta; los usos
    genéricos y los comercios nunca suman."""
    return (w.get("exact", 0) >= w.get("prefix", 0) and w.get("exact", 0) >= w.get("surname", 0)
            and w.get("sitelinks", 0) >= 0
            and w.get("generic", 0) <= 0 and w.get("commercial", 0) <= 0)


def accuracy(cases, w):
    return sum(score(c, w) for c in cases), len(cases)


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--features", type=Path, required=True)
    ap.add_argument("--out", type=Path, required=True)
    args = ap.parse_args()
    data = json.loads(args.features.read_text(encoding="utf-8"))
    cases = [c for c in data["cases"] if c["candidates"]]
    train = [c for c in cases if c["split"] == "train"]
    hold = [c for c in cases if c["split"] == "holdout"]
    w0 = current_weights()
    w = dict(w0)
    steps = [-200, -80, -40, -20, -10, -5, 5, 10, 20, 40, 80, 200]
    for _ in range(6):
        improved = False
        for k in list(w):
            base = accuracy(train, w)[0]
            for s in steps:
                trial = dict(w, **{k: w[k] + s})
                if valid(trial) and accuracy(train, trial)[0] > base:
                    w, base, improved = trial, accuracy(train, trial)[0], True
        if not improved:
            break
    t0, t1 = accuracy(train, w0), accuracy(train, w)
    h0, h1 = accuracy(hold, w0), accuracy(hold, w)
    accept = t1[0] >= t0[0] and h1[0] >= h0[0] and w != w0
    proposal = {"accepted": accept, "weights": w if accept else w0, "current": w0,
                "train": {"before": t0, "after": t1}, "holdout": {"before": h0, "after": h1}}
    args.out.write_text(json.dumps(proposal, ensure_ascii=False, indent=1), encoding="utf-8")
    print("### Motor Python · reajuste de pesos del orden por importancia\n")
    print(f"| Parte | Pesos vigentes | Pesos propuestos |\n| --- | --- | --- |")
    print(f"| Entrenamiento | {t0[0]}/{t0[1]} | {t1[0]}/{t1[1]} |")
    print(f"| Reservada | {h0[0]}/{h0[1]} | {h1[0]}/{h1[1]} |\n")
    if accept:
        print("Propuesta (no aplicada; requiere revisión y PR): `" + json.dumps(w, ensure_ascii=False) + "`")
    else:
        print("Sin propuesta: los pesos vigentes ya son los mejores sin empeorar la parte reservada.")
    fails = [c for c in cases if not score(c, proposal["weights"])]
    if fails:
        print("\nCasos que siguen fallando (para revisar el banco o sumar rasgos):\n")
        W = proposal["weights"]
        for c in fails:
            top = sorted(c["candidates"], key=lambda x: -sum(W.get(k, 0) * v for k, v in x["features"].items()))[:3]
            print(f"- {c['q']} (esperada {c['gold']}): " + "; ".join(f"{x['id']} {x.get('label','')} · {x.get('description','')[:50]} · {x.get('sitelinks',0)} sitelinks" for x in top))
    return 0


if __name__ == "__main__":
    sys.exit(main())
