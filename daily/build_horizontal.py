#!/usr/bin/env python3
"""Genera el spec horizontal (1920x1080, centrado como la vertical) a partir
del spec vertical de un video, para la composición JaliscoHorizontal.

Uso: python3 daily/build_horizontal.py --slug <slug>

- Copia el spec vertical, cambia slug a <slug>-horizontal.
- hookText: top 70, size 72 (1080 de alto).
- Memes: recentra top = max(40, (1080 - height) / 2) para 900 px de ancho.
- Valida que no se solapen dos ayudas visuales ni dos memes, ni meme/ayuda
  (los chips de texto sí pueden ir con otras cosas).
- Escribe daily/specs/<slug>-horizontal.json y src/dailySpecHorizontal.ts.

NO tocar mientras corra otro render que use dailySpecHorizontal.ts.
"""
import argparse
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
PROJECT = os.path.dirname(HERE)


def fail(msg):
    print(f"ERROR: {msg}", file=sys.stderr)
    sys.exit(1)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--slug", required=True)
    ap.add_argument("--scale", type=float, default=1.0,
                    help="escala de render: 1.0=1080, 1.3333333333333333=2K, 2=4K (el meme se ajusta a ~900 px físicos)")
    args = ap.parse_args()
    slug = args.slug

    spec_path = os.path.join(HERE, "specs", f"{slug}.json")
    if not os.path.exists(spec_path):
        fail(f"no existe el spec vertical: {spec_path}")
    spec = json.load(open(spec_path))
    spec["slug"] = f"{slug}-horizontal"
    spec["title"] = (spec.get("title", slug) + " (horizontal)").replace(
        " (horizontal) (horizontal)", " (horizontal)")

    # Gancho: mismo texto, top 70 en 1080 de alto
    if spec.get("hookText"):
        spec["hookText"]["top"] = 70
        spec["hookText"]["size"] = 72

    # Memes: ancho ~900 px FÍSICOS (900/escala); la altura se reescala desde
    # el ancho con el que se calculó en el spec vertical, y se recentra.
    meme_w = round(900 / args.scale)
    src_w = spec.get("memeWidth", 900)
    spec["memeWidth"] = meme_w
    for m in spec.get("memes", []):
        m["height"] = round(m["height"] * meme_w / src_w)
        m["top"] = max(40, round((1080 - m["height"]) / 2))
    spec["memes"] = sorted(spec.get("memes", []), key=lambda m: m["from"])

    # ---- Validar que no se solapen dos ayudas visuales ni dos memes ----
    def check_overlap(items, label):
        items = sorted(items, key=lambda w: w["from"])
        for i in range(len(items) - 1):
            if items[i]["to"] > items[i + 1]["from"]:
                fail(f"SOLAPE de {label}: {items[i]} con {items[i + 1]}")

    check_overlap(spec.get("aids", []), "ayudas")
    check_overlap(spec.get("memes", []), "memes")
    for m in spec.get("memes", []):
        for a in spec.get("aids", []):
            if a["kind"] == "chip":
                continue  # los textos sí pueden ir con otras cosas
            if m["from"] < a["to"] and a["from"] < m["to"]:
                fail(f"SOLAPE meme/ayuda: {m['src']} ({m['from']}-{m['to']}) "
                     f"con ayuda {a.get('src', a.get('title'))} ({a['from']}-{a['to']})")
    print(f"sin solapes: {len(spec.get('aids', []))} ayudas, "
          f"{len(spec.get('memes', []))} memes")

    out_json = os.path.join(HERE, "specs", f"{slug}-horizontal.json")
    with open(out_json, "w") as f:
        json.dump(spec, f, indent=2, ensure_ascii=False)
    ts = ("// ARCHIVO GENERADO por daily/build_horizontal.py — no editar a mano.\n"
          f"// Spec horizontal del video '{slug}-horizontal' (1920x1080).\n"
          "import type {DailySpec} from './DailyVideo';\n\n"
          f"export const DAILY_SPEC_HORIZONTAL: DailySpec = "
          f"{json.dumps(spec, ensure_ascii=False, indent=2)};\n")
    with open(os.path.join(PROJECT, "src", "dailySpecHorizontal.ts"), "w") as f:
        f.write(ts)
    print(f"spec horizontal: {out_json} (totalFrames={spec['totalFrames']})")


if __name__ == "__main__":
    main()
