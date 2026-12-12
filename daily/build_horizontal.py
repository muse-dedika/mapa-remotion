#!/usr/bin/env python3
"""Genera el spec horizontal (1920x1080, centrado como la vertical) a partir
del spec vertical de un video, para la composición JaliscoHorizontal.

Uso: python3 daily/build_horizontal.py --slug <slug>

- Copia el spec vertical, cambia slug a <slug>-horizontal.
- hookText: top 70, size 72 (1080 de alto).
- Memes: recentra top = max(40, (1080 - height) / 2) para 900 px de ancho.
  Si un meme coincide en el tiempo con un chip de texto, va DEBAJO del chip
  (chip top 40, meme top 250): el meme se pinta después y taparía el texto.
- Valida que no se solapen dos ayudas visuales ni dos memes, ni meme/ayuda,
  ni meme/chip en Y (los chips de texto sí pueden ir con otras cosas).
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

    # Poses: la horizontal usa hx/hy/hscale (posición/tamaño propios en
    # 1920x1080) si vienen en el spec vertical; si no, se quitan x/y/scale
    # para que la composición use sus valores por defecto (20,540, 520 px).
    for p in spec.get("poses", []):
        if "hx" in p:
            p["x"] = p["hx"]
            p["y"] = p.get("hy", 540)
            p["scale"] = p.get("hscale", 1)
        else:
            p.pop("x", None)
            p.pop("y", None)
            p.pop("scale", None)
        p.pop("hx", None)
        p.pop("hy", None)
        p.pop("hscale", None)

    # Cámara: hdx/hdy (desplazamiento del centro solo para la horizontal)
    # se traducen a dx/dy; si no vienen, vale el dx/dy compartido.
    for st in spec.get("camera", []):
        t = st.get("target", {})
        if "hdx" in t:
            t["dx"] = t["hdx"]
            t["dy"] = t.get("hdy", 0)
        t.pop("hdx", None)
        t.pop("hdy", None)
    # Ayudas: hsrc (fuente propia para horizontal) sustituye a src; p. ej.
    # una foto recortada en vertical (che-balsa-v.jpg) que en horizontal
    # necesita la versión apaisada original (che-balsa.jpg).
    for a in spec.get("aids", []):
        if "hsrc" in a:
            a["src"] = a["hsrc"]
        a.pop("hsrc", None)
    # Chips de texto: en horizontal van arriba (top 40) para dejar sitio
    # al meme que los acompaña (el meme se coloca debajo del chip, no
    # centrado: si no, el meme tapa el texto, como pasó en el outro v1).
    CHIP_H = 210  # alto estimado del chip (título 64 + sub 30 + paddings)
    for a in spec.get("aids", []):
        if a.get("kind") == "chip":
            a["top"] = 40
    # el ancho con el que se calculó en el spec vertical, y se recentra.
    meme_w = round(900 / args.scale)
    src_w = spec.get("memeWidth", 900)
    spec["memeWidth"] = meme_w
    for m in spec.get("memes", []):
        m["height"] = round(m["height"] * meme_w / src_w)
        m["top"] = max(40, round((1080 - m["height"]) / 2))
        # Si el meme coincide en el tiempo con un chip de texto, va DEBAJO
        # del chip (el meme se pinta después y lo taparía).
        for a in spec.get("aids", []):
            if a.get("kind") == "chip" and m["from"] < a["to"] and a["from"] < m["to"]:
                m["top"] = a["top"] + CHIP_H
    spec["memes"] = sorted(spec.get("memes", []), key=lambda m: m["from"])

    # ---- Validar que no se solapen dos ayudas visuales ni dos memes ----
    def check_overlap(items, label):
        items = sorted([w for w in items if w.get("kind") != "chip"],
                       key=lambda w: w["from"])
        for i in range(len(items) - 1):
            if items[i]["to"] > items[i + 1]["from"]:
                fail(f"SOLAPE de {label}: {items[i]} con {items[i + 1]}")

    check_overlap(spec.get("aids", []), "ayudas")
    check_overlap(spec.get("memes", []), "memes")
    for m in spec.get("memes", []):
        for a in spec.get("aids", []):
            if a["kind"] == "chip":
                # El chip es texto: el meme no debe taparlo en Y aunque
                # coincidan en el tiempo (el meme se pinta después).
                if m["from"] < a["to"] and a["from"] < m["to"]:
                    if m["top"] < a["top"] + CHIP_H and a["top"] < m["top"] + m["height"]:
                        fail(f"SOLAPE meme/chip: {m['src']} (top {m['top']}) "
                             f"con chip '{a.get('title')}' (top {a['top']})")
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
