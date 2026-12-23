#!/usr/bin/env python3
"""Vitruvia · motor PyTorch de autoajuste del orden por importancia (supervisado).

Aprende, con PyTorch, los pesos que assets/vitruvia-entity-order.js usa para
ordenar las acepciones de un nombre (Wikidata): un puntuador lineal sobre los
mismos rasgos del navegador, entrenado con pérdida de lista (softmax sobre los
candidatos de cada consulta, con la entidad esperada como objetivo) y una
penalización que lo mantiene cerca de los pesos vigentes.

Mejora sola, con tres controles que nunca se saltan:
  1. aprende sólo de la parte de ENTRENAMIENTO de data/eval/vitruvia-entidades-ambiguas.json
     (y de los casos nuevos que se le sumen, siempre con la entidad verificada);
  2. se descarta si empeora la parte RESERVADA;
  3. se descarta si algún nombre del banco de 50 (data/eval/vitruvia-banco-50.json)
     deja de quedar primero. El flujo semanal sólo propone el cambio en un PR; publicarlo
     requiere que pase la batería completa de 50 casos y la aprobación del responsable.

No aprende de las búsquedas de los visitantes: el sitio no las registra ni las envía
a ningún servidor (privacidad). Los votos de relevancia del navegador siguen siendo
locales. No borra ni reemplaza ningún motor existente (train-vitruvia-entity-order.py,
services/vitruvia-torch, vitruvia-torch-rank.js).

Uso:
  python scripts/vitruvia-torch-autoajuste.py --features entity-features.json \
     --bank50 bank50-features.json --out propuesta.json [--write-js parche.js]
"""
from __future__ import annotations
import argparse, json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
JS = ROOT / "assets/vitruvia-entity-order.js"
KEYS = ["exact", "prefix", "surname", "sitelinks", "generic", "commercial", "person", "work"]


def current_weights() -> dict:
    m = re.search(r"const WEIGHTS=\{([^}]*)\}", JS.read_text(encoding="utf-8"))
    w = {k: float(v) for k, v in re.findall(r"(\w+):(-?[\d.]+)", m.group(1))}
    return {k: w.get(k, 0.0) for k in KEYS}


def tensors(cases, torch):
    out = []
    for c in cases:
        cands = c.get("candidates") or []
        ids = [x["id"] for x in cands]
        if c["gold"] not in ids:
            continue
        X = torch.tensor([[float(x["features"].get(k, 0)) for k in KEYS] for x in cands])
        out.append((X, ids.index(c["gold"]), c))
    return out


def top1(data, w, torch):
    vec = torch.tensor([w[k] for k in KEYS])
    return sum(int(torch.argmax(X @ vec).item() == g) for X, g, _ in data), len(data)


def project(w):
    """Restricciones de sentido común (las mismas que el reajuste por coordenadas)."""
    w["sitelinks"] = max(0.0, w["sitelinks"])
    w["generic"] = min(0.0, w["generic"])
    w["commercial"] = min(0.0, w["commercial"])
    w["exact"] = max(w["exact"], w["prefix"], w["surname"])
    return w


def main() -> int:
    import torch
    ap = argparse.ArgumentParser()
    ap.add_argument("--features", type=Path, required=True)
    ap.add_argument("--bank50", type=Path, help="rasgos de los 25 nombres del banco de 50")
    ap.add_argument("--out", type=Path, required=True)
    ap.add_argument("--write-js", type=Path, help="copia del módulo con los pesos propuestos (fuera de assets/)")
    ap.add_argument("--epochs", type=int, default=600)
    ap.add_argument("--l2", type=float, default=2e-4)
    ap.add_argument("--seed", type=int, default=20261223)
    args = ap.parse_args()
    torch.manual_seed(args.seed)
    cases = json.loads(args.features.read_text(encoding="utf-8"))["cases"]
    train = tensors([c for c in cases if c["split"] == "train"], torch)
    hold = tensors([c for c in cases if c["split"] == "holdout"], torch)
    gate = tensors(json.loads(args.bank50.read_text(encoding="utf-8"))["cases"], torch) if args.bank50 else []
    w0 = current_weights()
    scale = torch.tensor([max(1.0, abs(w0[k])) for k in KEYS])
    p = torch.nn.Parameter(torch.tensor([w0[k] for k in KEYS]) / scale)
    anchor = p.detach().clone()
    opt = torch.optim.Adam([p], lr=0.02)
    for _ in range(args.epochs):
        opt.zero_grad()
        vec = p * scale
        loss = sum(torch.nn.functional.cross_entropy((X @ vec / 20).unsqueeze(0), torch.tensor([g])) for X, g, _ in train) / max(1, len(train))
        loss = loss + args.l2 * ((p - anchor) ** 2).sum() * 100
        loss.backward()
        opt.step()
    w1 = project({k: round(float(v), 2) for k, v in zip(KEYS, (p * scale).detach())})
    t0, t1 = top1(train, w0, torch), top1(train, w1, torch)
    h0, h1 = top1(hold, w0, torch), top1(hold, w1, torch)
    g0, g1 = top1(gate, w0, torch), top1(gate, w1, torch)
    accepted = (w1 != w0 and t1[0] >= t0[0] and h1[0] >= h0[0] and (not gate or g1[0] == g1[1])
                and (t1[0] > t0[0] or h1[0] > h0[0] or g1[0] > g0[0]))
    proposal = {"engine": "PyTorch " + torch.__version__ + " · puntuador lineal, pérdida de lista", "accepted": accepted,
                "weights": w1 if accepted else w0, "current": w0,
                "train": [t0, t1], "holdout": [h0, h1], "bank50Names": [g0, g1]}
    args.out.write_text(json.dumps(proposal, ensure_ascii=False, indent=1), encoding="utf-8")
    if accepted and args.write_js:
        src = JS.read_text(encoding="utf-8")
        new = "const WEIGHTS={" + ",".join(f"{k}:{w1[k]:g}" for k in KEYS) + "};"
        args.write_js.write_text(re.sub(r"const WEIGHTS=\{[^}]*\};", new, src, count=1), encoding="utf-8")
    print("### Motor PyTorch · autoajuste del orden por importancia\n")
    print("| Parte | Pesos vigentes | Pesos aprendidos |\n| --- | --- | --- |")
    print(f"| Entrenamiento | {t0[0]}/{t0[1]} | {t1[0]}/{t1[1]} |")
    print(f"| Reservada | {h0[0]}/{h0[1]} | {h1[0]}/{h1[1]} |")
    if gate:
        print(f"| Nombres del banco de 50 | {g0[0]}/{g0[1]} | {g1[0]}/{g1[1]} |")
    print()
    print(("Propuesta aceptada por los controles (se ofrece en un PR; no se publica sola): `" + json.dumps(w1) + "`") if accepted
          else "Sin propuesta: los pesos aprendidos no mejoran sin empeorar algún control.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
