#!/usr/bin/env python3
"""Genera el spec horizontal de La batalla de Puebla (1920x1080, centrado
como la vertical) a partir del spec vertical.

Uso: python3 daily/build_horizontal_spec_puebla.py
Escribe daily/specs/batalla-puebla-horizontal.json y src/dailySpecHorizontal.ts.
"""
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
PROJECT = os.path.dirname(HERE)


def fail(msg):
    print(f"ERROR: {msg}", file=sys.stderr)
    sys.exit(1)


def main():
    spec = json.load(open(os.path.join(HERE, "specs", "batalla-puebla.json")))
    spec["slug"] = "batalla-puebla-horizontal"
    spec["title"] = "La batalla de Puebla: 5 de mayo de 1862 (horizontal)"

    # ---- Gancho: mismo texto, top 70 en 1080 de alto ----
    spec["hookText"]["top"] = 70
    spec["hookText"]["size"] = 64

    # ---- Memes: recentrar en vertical (1080 de alto) ----
    for m in spec["memes"]:
        h = m["height"]  # ya es para 900 px de ancho (igual que la vertical)
        m["top"] = max(40, round((1080 - h) / 2))

    # ---- Validar que no se solapen dos ayudas visuales ni dos memes ----
    def check_overlap(items, label):
        items = sorted(items, key=lambda w: w["from"])
        for i in range(len(items) - 1):
            if items[i]["to"] > items[i + 1]["from"]:
                fail(f"SOLAPE de {label}: {items[i]} con {items[i + 1]}")

    check_overlap(spec["aids"], "ayudas")
    check_overlap(spec["memes"], "memes")
    # Memes y ayudas tampoco deben coincidir (una cosa a la vez)
    for m in spec["memes"]:
        for a in spec["aids"]:
            if a["kind"] == "chip":
                continue  # los textos sí pueden ir con otras cosas
            if m["from"] < a["to"] and a["from"] < m["to"]:
                fail(f"SOLAPE meme/ayuda: {m['src']} ({m['from']}-{m['to']}) "
                     f"con ayuda {a.get('src', a.get('title'))} ({a['from']}-{a['to']})")
    print(f"sin solapes: {len(spec['aids'])} ayudas, {len(spec['memes'])} memes")

    # ---- Escribir spec final ----
    out_json = os.path.join(HERE, "specs", "batalla-puebla-horizontal.json")
    with open(out_json, "w") as f:
        json.dump(spec, f, indent=2, ensure_ascii=False)
    ts = ("// ARCHIVO GENERADO por daily/build_horizontal_spec_puebla.py — no editar a mano.\n"
          "// Spec horizontal del video 'batalla-puebla-horizontal' (1920x1080).\n"
          "import type {DailySpec} from './DailyVideo';\n\n"
          f"export const DAILY_SPEC_HORIZONTAL: DailySpec = {json.dumps(spec, ensure_ascii=False, indent=2)};\n")
    with open(os.path.join(PROJECT, "src", "dailySpecHorizontal.ts"), "w") as f:
        f.write(ts)
    print(f"spec horizontal: {out_json} (totalFrames={spec['totalFrames']})")


if __name__ == "__main__":
    main()
