#!/usr/bin/env python3
"""Genera el spec horizontal de Jalisco vs NL (1920x1080, centrado como la
vertical) a partir del spec vertical, con los assets nuevos de Adrián
Marcelo / Samuel García y 4 memes extra.

Uso: python3 daily/build_horizontal_spec.py
Escribe daily/specs/jalisco-vs-nl-horizontal.json y src/dailySpecHorizontal.ts.
Si falta un asset nuevo, falla con mensaje claro (no inventa nada).
"""
import json
import math
import os
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
PROJECT = os.path.dirname(HERE)
PUBLIC = os.path.join(PROJECT, "public")
ASSETS = "assets/daily/jalisco-vs-nl"

# ---- Assets nuevos (los consigue el subagente de assets) ----
# Adrián: video si existe clip-adrian.mp4, si no foto adrian.jpg
# Samuel: video si existe clip-samuel.mp4, si no foto samuel.jpg
ADRIAN_VIDEO = "clip-adrian.mp4"
ADRIAN_PHOTO = "adrian.jpg"
SAMUEL_VIDEO = "clip-samuel.mp4"
SAMUEL_PHOTO = "samuel.jpg"
# Memes extra (nombres que usa el subagente de assets)
EXTRA_MEMES = [
    # (archivo, from, to)
    ("meme-reaccion.mp4", 460, 550),
    ("meme-aliados.mp4", 760, 850),
    ("meme-gente.mp4", 1400, 1490),
    ("meme-drama2.mp4", 1600, 1690),
]

MEME_W = 900  # memes centrados, 900 px de ancho (igual que la vertical)


def fail(msg):
    print(f"ERROR: {msg}", file=sys.stderr)
    sys.exit(1)


def ffprobe(path, entries):
    r = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", entries,
         "-of", "csv=p=0", path], capture_output=True, text=True)
    if r.returncode != 0 or not r.stdout.strip():
        fail(f"no puedo medir {path}: {r.stderr.strip()}")
    return r.stdout.strip()


def meme_info(rel):
    p = os.path.join(PUBLIC, rel)
    if not os.path.exists(p):
        fail(f"meme no existe: {p}")
    dur = float(ffprobe(p, "format=duration"))
    w, h = ffprobe(p, "stream=width,height").split(",")
    w, h = int(w), int(h)
    height = round(MEME_W * h / w)
    top = max(40, round((1080 - height) / 2))
    return {"loopFrames": max(1, round(dur * 30)), "height": height, "top": top,
            "dur": dur, "w": w, "h": h}


def main():
    spec = json.load(open(os.path.join(HERE, "specs", "jalisco-vs-nl.json")))
    spec["slug"] = "jalisco-vs-nl-horizontal"
    spec["title"] = "Guerra hipotética: Jalisco vs Nuevo León (horizontal, guion de la usuaria)"

    # ---- Gancho: mismo texto, top 70 en 1080 de alto ----
    spec["hookText"]["top"] = 70
    spec["hookText"]["size"] = 72

    # ---- Ayudas: Adrián y Samuel pasan de chip solo a foto/video ----
    def find_aid(title):
        for a in spec["aids"]:
            if a.get("title") == title or a.get("chip", {}).get("title") == title:
                return a
        fail(f"ayuda '{title}' no encontrada en el spec vertical")

    # Adrián Marcelo 2960-3050
    a = find_aid("Adrián Marcelo")
    adrian_v = os.path.join(PUBLIC, ASSETS, ADRIAN_VIDEO)
    adrian_p = os.path.join(PUBLIC, ASSETS, ADRIAN_PHOTO)
    if os.path.exists(adrian_v):
        a.clear()
        a.update({"kind": "video-box", "from": 2960, "to": 3050,
                  "src": f"{ASSETS}/{ADRIAN_VIDEO}",
                  "chip": {"title": "Adrián Marcelo",
                           "sub": "Te destruye con un comentario"}})
        print("Adrián: video-box con clip-adrian.mp4")
    elif os.path.exists(adrian_p):
        a.clear()
        a.update({"kind": "photo-full", "from": 2960, "to": 3050,
                  "src": f"{ASSETS}/{ADRIAN_PHOTO}",
                  "chip": {"title": "Adrián Marcelo",
                           "sub": "Te destruye con un comentario"}})
        print("Adrián: photo-full con adrian.jpg")
    else:
        fail("no hay ni clip-adrian.mp4 ni adrian.jpg")

    # Samuel García 3150-3240
    a = find_aid("Samuel García")
    samuel_v = os.path.join(PUBLIC, ASSETS, SAMUEL_VIDEO)
    samuel_p = os.path.join(PUBLIC, ASSETS, SAMUEL_PHOTO)
    if os.path.exists(samuel_v):
        a.clear()
        a.update({"kind": "video-box", "from": 3150, "to": 3240,
                  "src": f"{ASSETS}/{SAMUEL_VIDEO}",
                  "chip": {"title": "Samuel García",
                           "sub": "Nuevo anuncio de inversión"}})
        print("Samuel: video-box con clip-samuel.mp4")
    elif os.path.exists(samuel_p):
        a.clear()
        a.update({"kind": "photo-full", "from": 3150, "to": 3240,
                  "src": f"{ASSETS}/{SAMUEL_PHOTO}",
                  "chip": {"title": "Samuel García",
                           "sub": "Nuevo anuncio de inversión"}})
        print("Samuel: photo-full con samuel.jpg")
    else:
        fail("no hay ni clip-samuel.mp4 ni samuel.jpg")

    # ---- Memes: recentrar en vertical (1080 de alto) ----
    for m in spec["memes"]:
        h = m["height"]  # ya es para 900 px de ancho (igual que la vertical)
        m["top"] = max(40, round((1080 - h) / 2))
    # El meme del micrófono se mueve después de la foto/video de Adrián
    for m in spec["memes"]:
        if "meme-microfono" in m["src"]:
            m["from"], m["to"] = 3050, 3140
        if "meme-inversion" in m["src"]:
            m["from"], m["to"] = 3260, 3350
    # Memes extra
    for fname, frm, to in EXTRA_MEMES:
        info = meme_info(f"{ASSETS}/{fname}")
        spec["memes"].append({
            "from": frm, "to": to, "src": f"{ASSETS}/{fname}",
            "loopFrames": info["loopFrames"], "top": info["top"],
            "height": info["height"]})
        print(f"meme extra {fname}: {info['w']}x{info['h']} {info['dur']:.2f}s "
              f"-> loopFrames={info['loopFrames']} height={info['height']} top={info['top']}")
    spec["memes"].sort(key=lambda m: m["from"])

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
    out_json = os.path.join(HERE, "specs", "jalisco-vs-nl-horizontal.json")
    with open(out_json, "w") as f:
        json.dump(spec, f, indent=2, ensure_ascii=False)
    ts = ("// ARCHIVO GENERADO por daily/build_horizontal_spec.py — no editar a mano.\n"
          "// Spec horizontal del video 'jalisco-vs-nl-horizontal' (1920x1080).\n"
          "import type {DailySpec} from './DailyVideo';\n\n"
          f"export const DAILY_SPEC_HORIZONTAL: DailySpec = {json.dumps(spec, ensure_ascii=False, indent=2)};\n")
    with open(os.path.join(PROJECT, "src", "dailySpecHorizontal.ts"), "w") as f:
        f.write(ts)
    print(f"spec horizontal: {out_json} (totalFrames={spec['totalFrames']})")


if __name__ == "__main__":
    main()
