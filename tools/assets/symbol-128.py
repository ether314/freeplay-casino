#!/usr/bin/env python3
"""The lobby's sharp 3D symbols at 128 px, for the 1x screens (art lane, round 201, item HV).

On every 1x lobby screen from 320 to 1920 CSS px wide, the sharp symbols (coin, crown, ruby, emerald) draw at 95 to 116 device px, and the
192 px copies they fetch there read 1.66 to 1.80 times, bytes only. A 128 px copy reads 1.10 to 1.35 times across that range, which is the
band the lane takes without a PSNR figure.

The copies must be lossless. A lossy WebP encode, even at quality 100, costs about 10 dB on these renders (the coin's 128 px copy measured
34 dB at 116 px lossy and 43 dB lossless, against the PNG). The 192 px copies are lossless too (coin-192 measures 51 dB at 116 px, 18.7 KB).

This writes `<name>-128.webp` for each symbol from its PNG render (assets/symbols-3d/<name>.png, the lane's source for symbols), premultiplied
Lanczos, then lossless WebP (method 6). It measures each encoded copy's PSNR at the largest drawn width (125 px) against the PNG at that size, over the
lobby's dark ground, and writes a copy only when it reads 0.9 to 1.5 times at 90 and 125 px and holds 39 dB at 125 px.
The reel's topaz and amethyst copies were made this way (round 205, item ZU: `symbol-128.py topaz amethyst`).

Usage: python3 tools/assets/symbol-128.py     (run from the repo root; needs Pillow)
"""
import io
import math
import sys

from PIL import Image

GROUND = (30, 20, 40)  # the lobby's dark ground behind the pictures
LOW, HIGH = 90, 125    # the smallest and largest drawn widths a 128 px copy serves: the lobby's 1x symbols (95 to 116) and the reel's (90 to 125)
SIZE = 128
BAR = 39.0
R = "assets/symbols-3d/"
M = "assets/symbols-3d/webp/"
NAMES = sys.argv[1:] or ["coin", "crown", "ruby", "emerald"]  # e.g. `symbol-128.py topaz amethyst` for the reel's copies (round 205, item ZU)


def over(im):
    bg = Image.new("RGBA", im.size, GROUND + (255,))
    return Image.alpha_composite(bg, im).convert("RGB")


def scaled(im, w):
    h = max(1, round(w * im.height / im.width))
    return im.convert("RGBa").resize((w, h), Image.LANCZOS).convert("RGBA")


def psnr(a, b):
    da, db = a.tobytes(), b.tobytes()
    mse = sum((x - y) ** 2 for x, y in zip(da, db)) / len(da)
    return float("inf") if mse == 0 else 10 * math.log10(255 * 255 / mse)


for name in NAMES:
    src = Image.open(R + name + ".png").convert("RGBA")
    ref = over(scaled(src, HIGH))
    buf = io.BytesIO()
    scaled(src, SIZE).save(buf, "WEBP", lossless=True, method=6)
    buf.seek(0)
    enc = Image.open(buf).convert("RGBA")
    p = psnr(over(scaled(enc, HIGH)), ref)
    band = all(0.9 <= SIZE / w <= 1.5 for w in (LOW, HIGH))
    ok = band and p >= BAR
    out = f"{name}-128.webp"
    print(f"{out}: {len(buf.getvalue())} B, {SIZE / LOW:.2f} to {SIZE / HIGH:.2f} times, {p:.2f} dB at {HIGH} px, {'ok' if ok else 'not written'}")
    if ok:
        with open(M + out, "wb") as f:
            f.write(buf.getvalue())
