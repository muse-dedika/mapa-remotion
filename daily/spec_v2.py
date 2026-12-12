#!/usr/bin/env python3
"""Transforma specs/che-nacio.json (v1) en el esqueleto de la v2:
- cámara: dx/dy por parada (zona limpia detrás de Mapi), zooms de punto
  2.5 -> 2.0 (Perú 2.2 -> 1.8), outro reencuadrado al Atlántico sur.
- flags: +bo desde 3660 (Bolivia con bandera tras el highlight dorado).
- poses: x/y/scale (vertical) y hx/hy/hscale (horizontal) variados.
- ayudas: video-box -> video-full (las ayudas cubren todo el mapa, sin
  franjas); el solape del outro se corrige (foto 4400-4490, chip 4490-4562).
Las ayudas de archivo del Che se sustituyen después, cuando lleguen.
"""
import json

P = "specs/che-nacio.json"
spec = json.load(open(P))

# ---- Cámara: dx/dy en fracción de R0 (+dx centro a la derecha, +dy abajo) ----
# Paradas (frame: target) con su ajuste inicial; se afina con los stills.
CAM = {
    0: {},  # globo: limpio tal cual
    105: {"dx": -0.22, "dy": -0.22},   # Argentina país: Chile fuera por la izquierda, Uruguay arriba-derecha con hueco
    180: {"dx": -0.15, "dy": 0.0},     # Rosario punto
    700: {"dx": -0.15, "dy": 0.0},
    760: {"dx": -0.15, "dy": 0.0},     # Córdoba punto
    1100: {"dx": -0.15, "dy": 0.0},
    1160: {"dx": -0.15, "dy": 0.0},    # Buenos Aires punto
    1480: {"dx": -0.15, "dy": 0.0},
    1540: {"dx": 0.0, "dy": 0.0},      # Perú punto (SO = Pacífico, limpio)
    1900: {"dx": 0.0, "dy": 0.0},
    1960: {"dx": 0.0, "dy": 0.0},      # Guatemala punto (SO = Pacífico)
    2260: {"dx": 0.0, "dy": 0.0},
    2320: {"dx": -0.10, "dy": -0.20},  # México punto (empujar la zona hacia el Pacífico)
    2600: {"dx": -0.10, "dy": -0.20},
    2660: {"dx": -0.10, "dy": 0.0},    # Cuba país
    2840: {"dx": -0.10, "dy": 0.0},
    2900: {"dx": 0.0, "dy": 0.0},      # Sierra Maestra punto (SO = Caribe)
    3050: {"dx": 0.0, "dy": 0.0},
    3110: {"dx": 0.0, "dy": 0.0},      # Santa Clara punto
    3300: {"dx": 0.0, "dy": 0.0},
    3360: {"dx": 0.0, "dy": 0.0},      # La Habana punto (SO = Golfo de México)
    3600: {"dx": 0.0, "dy": 0.0},
    3660: {"dx": -0.20, "dy": 0.10},   # Bolivia país (zona al sur: Bolivia dorada + Argentina bandera)
    3780: {"dx": -0.20, "dy": 0.10},
    3840: {"dx": -0.15, "dy": 0.10},   # La Higuera punto
    4250: {"dx": -0.15, "dy": 0.10},
}
for st in spec["camera"]:
    t = st["target"]
    adj = CAM.get(st["frame"], {})
    t.update(adj)
    # Bajar los zooms de punto: 2.5 -> 2.0, Perú 2.2 -> 1.8 (menos estiramiento)
    if t.get("kind") == "point" and "zoom" in t:
        if t["zoom"] == 2.5:
            t["zoom"] = 2.0
        elif t["zoom"] == 2.2:
            t["zoom"] = 1.8

# Outro: en vez de Argentina país zoom 1.4, punto en el Atlántico sur
# (al sureste de Argentina): Argentina con su bandera queda arriba-izquierda
# y detrás de Mapi (suroeste del centro) queda océano limpio.
for st in spec["camera"]:
    if st["frame"] in (4310, 4560):
        st["target"] = {"kind": "point", "country": "Argentina",
                        "lon": -48, "lat": -42, "zoom": 1.2}

# ---- Flags: Bolivia con bandera desde su segmento ----
spec["flags"].append({"code": "bo", "from": 3660, "name": "Bolivia"})
spec["flags"] = sorted(spec["flags"], key=lambda f: f["from"])

# ---- Poses: posición y tamaño POR POSE (vertical 1080x1920 y horizontal) ----
# Vertical: x 0-280, y 1130-1330, escala 0.8-1.1 (base 680 px, abajo-izquierda).
# Horizontal: hx 0-200, hy 480-600, hscale 0.8-1.1 (base 520 px).
POSES = [
    ("che-boina",     0,    700,  20, 1220, 1.00,  20, 540, 1.00),
    ("che-libro",     700,  1160, 140, 1130, 0.85, 100, 490, 0.85),
    ("che-mapa",      1160, 1540, 260, 1290, 0.90, 200, 580, 0.90),
    ("che-uniforme",  1540, 2320, 0,   1160, 1.10, 0,   500, 1.10),
    ("che-boina",     2320, 2660, 220, 1240, 0.85, 160, 530, 0.85),
    ("che-uniforme",  2660, 3360, 40,  1310, 0.95, 30,  590, 0.95),
    ("che-boina",     3360, 3660, 180, 1140, 1.00, 130, 480, 1.00),
    ("che-uniforme",  3660, 4310, 280, 1270, 0.80, 200, 560, 0.80),
    ("che-boina",     4310, 4592, 100, 1200, 1.05, 70,  520, 1.05),
]
spec["poses"] = [
    {"from": f, "to": t, "pose": p, "x": x, "y": y, "scale": s,
     "hx": hx, "hy": hy, "hscale": hs}
    for (p, f, t, x, y, s, hx, hy, hs) in POSES
]

# ---- Ayudas: video-box -> video-full (cubren todo el mapa, sin franjas) ----
for a in spec["aids"]:
    if a.get("kind") == "video-box":
        a["kind"] = "video-full"
        a.pop("top", None)

# ---- Outro: un solo texto a la vez ----
# La foto de Rosario (4400-4490) con su chip, y el chip de cierre DESPUÉS
# (4490-4562, con el meme de cierre, que es texto + meme y sí puede ir junto).
for a in spec["aids"]:
    if a.get("kind") == "chip":
        a["from"] = 4490
        a["to"] = 4562

json.dump(spec, open(P, "w"), indent=2, ensure_ascii=False)
print("spec v2 esqueleto escrito:", P)
print("cámara:", len(spec["camera"]), "paradas; poses:", len(spec["poses"]),
      "; ayudas:", len(spec["aids"]), "; flags:", spec["flags"])
