#!/usr/bin/env python3
"""Constructor de videos diarios estilo Dankev (composición genérica DailyVideo).

Uso:
  make_video.py --slug jalisco-vs-nl --spec daily/specs/jalisco-vs-nl.json [--guion voices/jalisco-vs-nl/guion.txt] [--upload] [--no-render]

Lo que hace, en orden:
  1. Si se pasa --guion: genera la narración con la voz Dankev (Fish Audio,
     modelo s2.1-pro-free) y la nivela a -16 LUFS con ffmpeg loudnorm.
  2. Calcula totalFrames desde la duración real de la narración
     (21 f de arranque + narración + 30 f de cola).
  3. Mide cada meme con ffprobe y rellena loopFrames (duración REAL del
     clip en fotogramas) y height (900 px de ancho) si faltan.
     REGLA CRÍTICA: el Loop debe durar exactamente lo que dura el clip;
     si no, el meme se congela en su último fotograma.
  4. Valida el spec: países en world-atlas, estados en mexico-estados.json,
     banderas (las descarga de flagcdn si faltan), archivos y poses.
  5. Escribe el spec final (JSON + src/dailySpec.ts generado).
  6. tsc --noEmit, stills de verificación y render a 1080 (CRF 18).
  7. Verifica con ffprobe (1080x1920, h264 + AAC, duración).
  8. Con --upload: sube a Drive "Videos temporales".

Sale con código 1 y mensaje claro si algo falla (para que el agente del
cron lo arregle o lo reporte sin adivinar).
"""
import argparse
import json
import math
import os
import re
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
PROJECT = os.path.dirname(HERE)
PUBLIC = os.path.join(PROJECT, "public")
SPECS_DIR = os.path.join(HERE, "specs")
FISH = os.path.expanduser("~/workspace/custom-connectors/custom.fish-audio/bin/fish_audio.py")
DANKEV_VOICE = "98c9d463762e4d71821ace6cd84c343a"
DRIVE_TEMP = "15e-H8C52Ovw-QRLRLSmObWy7Wk7LKAiy"
GWS = "/opt/hatch/bin/hatch_gws_cli"
POSES = {"sorprendida", "senalando", "riendo", "asombrada", "guino", "pulgar", "saludo",
         # poses temáticas del Che (2026-12-04; el componente las carga por
         # nombre desde public/assets/mapi/<pose>.png)
         "che-boina", "che-uniforme", "che-libro", "che-mapa",
         # poses temáticas del Muro de Berlín (2026-12-05)
         "muro-martillo", "muro-fiesta", "muro-mirando", "muro-libro",
         # poses temáticas de la Gran Muralla (2026-12-06)
         "muralla-sombrero", "muralla-ladrillo", "muralla-cansada", "muralla-camara",
         # poses temáticas de Messi (2026-12-07)
         "messi-balon", "messi-barca", "messi-servilleta", "messi-trofeo",
         # poses temáticas del Titanic (2026-12-08)
         "titanic-capitan", "titanic-violin", "titanic-salvavidas", "titanic-frio",
         # poses temáticas de la Luna (2026-12-09)
         "luna-astronauta", "luna-telescopio", "luna-mirando", "luna-eclipse",
         # poses temáticas de Shakira (2026-12-10)
         "shakira-microfono", "shakira-caderas", "shakira-carnaval", "shakira-trofeo",
         # poses temáticas del Ajolote (2026-12-11)
         "ajolote-branquias", "ajolote-buceo", "ajolote-cientifico", "ajolote-trajinera",
         # poses temáticas de la Imprenta (2026-12-12)
         "imprenta-tipos", "imprenta-prensa", "imprenta-biblia", "imprenta-tinta"}


def fail(msg):
    print(f"ERROR: {msg}", file=sys.stderr)
    sys.exit(1)


def run(cmd, cwd=None, check=True):
    print("+ " + " ".join(str(c) for c in cmd))
    r = subprocess.run(cmd, cwd=cwd, capture_output=True, text=True)
    if r.stdout.strip():
        print(r.stdout.strip()[-2000:])
    if check and r.returncode != 0:
        print(r.stderr.strip()[-2000:], file=sys.stderr)
        fail(f"falló: {' '.join(str(c) for c in cmd[:4])} (exit {r.returncode})")
    return r


def ffprobe_duration(path):
    r = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration",
         "-of", "csv=p=0", path], capture_output=True, text=True)
    if r.returncode != 0:
        fail(f"no puedo medir {path}: {r.stderr.strip()}")
    return float(r.stdout.strip())


def ffprobe_dims(path):
    r = subprocess.run(
        ["ffprobe", "-v", "error", "-select_streams", "v:0",
         "-show_entries", "stream=width,height", "-of", "csv=p=0", path],
        capture_output=True, text=True)
    if r.returncode != 0 or not r.stdout.strip():
        fail(f"no puedo medir dimensiones de {path}")
    w, h = r.stdout.strip().split(",")
    return int(w), int(h)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--slug", required=True)
    ap.add_argument("--spec", default=None)
    ap.add_argument("--guion", default=None, help="ruta al guion.txt (genera la narración)")
    ap.add_argument("--upload", action="store_true")
    ap.add_argument("--no-render", action="store_true")
    ap.add_argument("--no-stills", action="store_true")
    ap.add_argument("--scale", type=float, default=1.0,
                    help="escala de render: 1.0=1080, 1.3333333333333333=2K, 2=4K (el meme se ajusta a ~900 px físicos)")
    args = ap.parse_args()

    slug = args.slug
    spec_path = args.spec or os.path.join(SPECS_DIR, f"{slug}.json")
    asset_dir = os.path.join(PUBLIC, "assets", "daily", slug)
    os.makedirs(asset_dir, exist_ok=True)
    os.makedirs(SPECS_DIR, exist_ok=True)
    os.makedirs(os.path.join(PROJECT, "out"), exist_ok=True)

    with open(spec_path) as f:
        spec = json.load(f)
    spec["slug"] = slug
    scale = args.scale
    spec["memeWidth"] = round(900 / scale)  # el meme mide ~900 px FÍSICOS (900/escala)

    # ---- 1. Narración ----
    narr_rel = spec.get("narration") or f"assets/daily/{slug}/narracion.mp3"
    narr_abs = os.path.join(PUBLIC, narr_rel)
    if args.guion:
        with open(args.guion) as f:
            text = f.read().strip()
        if not text:
            fail(f"guion vacío: {args.guion}")
        raw = os.path.join(asset_dir, "narracion-raw.mp3")
        run(["python3", FISH, "tts", "--text", text, "--output", raw,
             "--reference-ids", DANKEV_VOICE, "--model", "s2.1-pro-free"])
        run(["ffmpeg", "-y", "-v", "error", "-i", raw,
             "-af", "loudnorm=I=-16:TP=-1.5:LRA=11:linear=true", narr_abs])
        print(f"narración nivelada: {narr_abs}")
    spec["narration"] = narr_rel
    if not os.path.exists(narr_abs):
        fail(f"no existe la narración {narr_abs} (pasa --guion o pon el archivo)")

    # ---- 2. totalFrames desde la narración real ----
    dur = ffprobe_duration(narr_abs)
    total = 21 + math.ceil(dur * 30) + 30
    if spec.get("totalFrames") and spec["totalFrames"] < 21 + math.ceil(dur * 30):
        fail(f"totalFrames del spec ({spec['totalFrames']}) es menor que la narración "
             f"({dur:.1f}s = {math.ceil(dur * 30)} f + 21 de arranque)")
    spec["totalFrames"] = total
    print(f"narración: {dur:.2f}s -> totalFrames={total} ({total / 30:.1f}s)")

    # ---- 3. Memes: loopFrames y altura reales (regla crítica) ----
    for m in spec.get("memes", []):
        src = os.path.join(PUBLIC, m["src"])
        if not os.path.exists(src):
            fail(f"meme no existe: {src}")
        if not m.get("loopFrames"):
            d = ffprobe_duration(src)
            m["loopFrames"] = max(1, round(d * 30))
            print(f"meme {m['src']}: {d:.2f}s -> loopFrames={m['loopFrames']}")
        # Altura según el ancho del meme a esta escala (siempre se recalcula:
        # un spec hecho a 1080 no sirve tal cual a 2K).
        w, h = ffprobe_dims(src)
        m["height"] = round(spec["memeWidth"] * h / w)
        if m["to"] - m["from"] < m["loopFrames"]:
            print(f"AVISO: ventana del meme {m['src']} ({m['to'] - m['from']} f) menor que "
                  f"su duración ({m['loopFrames']} f): se cortará al final de la ventana")

    # ---- 4. Validación ----
    countries = json.load(open(os.path.join(
        PROJECT, "node_modules", "world-atlas", "countries-50m.json")))
    country_names = {g["properties"]["name"]
                     for g in countries["objects"]["countries"]["geometries"]}
    states = json.load(open(os.path.join(
        PROJECT, "src", "assets", "mexico-estados.json")))
    state_names = {f["properties"]["name"] for f in states["features"]}

    def check_country(name):
        if name not in country_names:
            fail(f"país '{name}' no está en world-atlas. Nombres válidos en inglés, "
                 f"p. ej. Mexico, Japan, South Korea, United States of America")

    def check_state(name):
        if name not in state_names:
            fail(f"estado '{name}' no está en mexico-estados.json (solo estados de México)")

    for st in spec.get("camera", []):
        t = st["target"]
        if t["kind"] == "country":
            check_country(t["name"])
        elif t["kind"] == "state":
            check_state(t["name"])
        elif t["kind"] == "point":
            check_country(t["country"])
    for fl in spec.get("flags", []):
        check_country(fl["name"])
        flag_path = os.path.join(PUBLIC, "flags", f"{fl['code']}.png")
        if not os.path.exists(flag_path):
            print(f"bandera {fl['code']} no existe, descargando de flagcdn...")
            run(["node", "scripts/descargar-banderas.mjs", fl["code"]], cwd=PROJECT)
            if not os.path.exists(flag_path):
                fail(f"no se pudo descargar la bandera {fl['code']} (revisa el código ISO)")
    for hl in spec.get("highlights", []):
        (check_state if hl["kind"] == "state" else check_country)(hl["name"])
    for a in spec.get("aids", []):
        for key in ("src", "photo", "video"):
            if key in a:
                p = os.path.join(PUBLIC, a[key])
                if not os.path.exists(p):
                    fail(f"ayuda no existe: {p}")
    for p in spec.get("poses", []):
        if p["pose"] not in POSES:
            fail(f"pose '{p['pose']}' no existe. Válidas: {sorted(POSES)}")
    if not spec.get("camera") or spec["camera"][0]["frame"] != 0:
        fail("camera debe empezar con una parada en frame 0 (globo abierto)")
    frames = [c["frame"] for c in spec["camera"]]
    if frames != sorted(frames):
        fail("las paradas de cámara deben ir en orden de fotograma")
    # Todos los fotogramas del spec deben caber en totalFrames
    for c in spec["camera"]:
        if c["frame"] > total:
            fail(f"parada de cámara en frame {c['frame']} fuera de totalFrames={total} "
                 f"(la narración salió más corta de lo previsto: ajusta el spec)")
    for coll in ("aids", "memes", "poses"):
        for w in spec.get(coll, []):
            if w["to"] > total:
                fail(f"{coll} con to={w['to']} fuera de totalFrames={total} "
                     f"(ajusta el spec a la duración real de la narración)")

    # ---- 5. Escribir spec final ----
    with open(spec_path, "w") as f:
        json.dump(spec, f, indent=2, ensure_ascii=False)
    ts = ("// ARCHIVO GENERADO por daily/make_video.py — no editar a mano.\n"
          f"// Spec del video '{slug}'.\n"
          "import type {DailySpec} from './DailyVideo';\n\n"
          f"export const DAILY_SPEC: DailySpec = {json.dumps(spec, ensure_ascii=False, indent=2)};\n")
    with open(os.path.join(PROJECT, "src", "dailySpec.ts"), "w") as f:
        f.write(ts)
    print(f"spec final: {spec_path}")

    # ---- 6. tsc + stills + render ----
    run(["npx", "tsc", "--noEmit"], cwd=PROJECT)
    out_mp4 = os.path.join(PROJECT, "out", f"{slug}.mp4")
    if not args.no_stills:
        still_frames = [60]
        if spec.get("aids"):
            still_frames.append(spec["aids"][0]["from"] + 15)
        if spec.get("memes"):
            still_frames.append(spec["memes"][0]["from"] + 45)
        still_frames.append(total - 30)
        seen = set()
        for i, fr in enumerate(still_frames):
            fr = max(0, min(total - 1, fr))
            if fr in seen:
                continue
            seen.add(fr)
            run(["npx", "remotion", "still", "DailyVideo",
                 os.path.join(PROJECT, "out", f"{slug}-still-{i}.jpg"),
                 f"--frame={fr}", "--image-format=jpeg", "--quality=80"], cwd=PROJECT)
    if not args.no_render:
        run(["npx", "remotion", "render", "DailyVideo", out_mp4,
             "--codec=h264", "--crf=18", f"--scale={scale}"], cwd=PROJECT)
        # ---- 7. Verificación ----
        r = subprocess.run(
            ["ffprobe", "-v", "error", "-show_entries",
             "stream=width,height,codec_name", "-show_entries", "format=duration",
             "-of", "default=nw=1", out_mp4], capture_output=True, text=True)
        print(r.stdout)
        m = dict(re.findall(r"(\w+)=(\S+)", r.stdout))
        exp_w, exp_h = round(1080 * scale), round(1920 * scale)
        if m.get("width") != str(exp_w) or m.get("height") != str(exp_h):
            fail(f"video no es {exp_w}x{exp_h}: {m.get('width')}x{m.get('height')}")
        if "h264" not in r.stdout or "aac" not in r.stdout:
            fail("video no es h264 + AAC")
        got = float(m.get("duration", 0))
        if abs(got - total / 30) > 1.5:
            fail(f"duración {got:.1f}s no coincide con totalFrames {total} ({total / 30:.1f}s)")
        print(f"VERIFICADO: {out_mp4} {exp_w}x{exp_h} h264+AAC {got:.1f}s")

    # ---- 8. Subida a Drive ----
    drive_id = None
    if args.upload and not args.no_render:
        r = run([GWS, "drive", "files", "create", "--json",
                 json.dumps({"name": f"{slug}.mp4", "parents": [DRIVE_TEMP]}),
                 "--upload", out_mp4], cwd=PROJECT)
        mm = re.search(r'"id"\s*:\s*"([^"]+)"', r.stdout)
        drive_id = mm.group(1) if mm else None
        print(f"subido a Drive 'Videos temporales': {slug}.mp4 id={drive_id}")

    print(json.dumps({
        "slug": slug, "mp4": out_mp4, "duration_s": round(total / 30, 2),
        "totalFrames": total, "drive_id": drive_id,
        "stills": [os.path.join(PROJECT, "out", f"{slug}-still-{i}.jpg")
                   for i in range(4)],
    }, indent=2))


if __name__ == "__main__":
    main()
