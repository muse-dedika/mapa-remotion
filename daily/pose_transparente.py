#!/usr/bin/env python3
"""Quita el fondo negro sólido de una pose de Mapi (flood-fill desde los
bordes, igual que las 7 poses existentes) y la deja en PNG 1600x1600
transparente, lista para Remotion.

Uso:
  python3 pose_transparente.py <entrada.webp> <salida.png> [--thresh 15]

El flood-fill solo toca el negro conectado con el borde, así que las
partes oscuras del personaje (boina negra, botas) no se transparentan.
"""
import argparse
import sys

import numpy as np
from PIL import Image, ImageDraw


def make_transparent(src, dst, thresh=15, size=1600, margin=20):
    im = Image.open(src).convert("RGB")
    w, h = im.size
    mark = im.copy()
    draw = ImageDraw.Draw(mark)
    seeds = [(0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1),
             (w // 2, 0), (w // 2, h - 1), (0, h // 2), (w - 1, h // 2)]
    for seed in seeds:
        try:
            ImageDraw.floodfill(mark, seed, (255, 0, 0), thresh=thresh)
        except Exception:
            pass
    arr = np.array(mark)
    is_bg = (arr[:, :, 0] == 255) & (arr[:, :, 1] == 0) & (arr[:, :, 2] == 0)
    alpha = np.where(is_bg, 0, 255).astype("uint8")
    rgba = im.convert("RGBA")
    rgba.putalpha(Image.fromarray(alpha))
    bbox = rgba.getbbox()
    if bbox:
        rgba = rgba.crop(bbox)
    # Escala para que el lado mayor quepa en size - 2*margin y centra.
    tw, th = rgba.size
    scale = min((size - 2 * margin) / tw, (size - 2 * margin) / th)
    nw, nh = max(1, int(tw * scale)), max(1, int(th * scale))
    rgba = rgba.resize((nw, nh), Image.LANCZOS)
    canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    canvas.paste(rgba, ((size - nw) // 2, (size - nh) // 2), rgba)
    canvas.save(dst)
    return dst


def main():
    p = argparse.ArgumentParser(description="Pose de Mapi a PNG transparente")
    p.add_argument("src")
    p.add_argument("dst")
    p.add_argument("--thresh", type=int, default=15)
    args = p.parse_args()
    out = make_transparent(args.src, args.dst, thresh=args.thresh)
    print("saved", out)


if __name__ == "__main__":
    main()
