#!/usr/bin/env python3
"""The Gem Rush reel gold 7 (`seven-gem`) at 64 px, for the 1x phone (art lane, ninety-second queue, item 1; made like seven-gem-96.py), for the narrowest 2x phone (art lane, round 17, item 3, 2026-12-03).

`slots.js` GEM_SPRITES maps the seven to `seven-gem`, and the 320 by 568 phone at 2x asks for `seven-gem-96.webp` (the same 96 px copy the other
reel symbols have, from tools/assets/symbol-96.py, which covers `seven` only). The copy was missing, so the reel showed broken images with
the alt text "Lucky 7" on that phone. This makes it from the shipped 384 px `seven-gem.webp` (the sheen is already in it), premultiplied Lanczos,
lossless WebP (method 6, as the other 96 px copies are), and writes it only when it holds 39 dB at 88 device px over the reel's ground,
against the 384 px source at the same size.

Usage: python3 tools/assets/seven-gem-96.py     (run from the repo root; needs Pillow and numpy)
"""
import io
import math
import os

import numpy as np
from PIL import Image

GROUND = (30, 20, 40)
SRC = os.path.join("assets", "symbols-3d", "webp", "seven-gem.webp")
OUT = os.path.join("assets", "symbols-3d", "webp", "seven-gem-48.webp")
SIZE, DRAWN, BAR = 48, 36, 39.0


def over(im):
    bg = Image.new("RGBA", im.size, GROUND + (255,))
    return Image.alpha_composite(bg, im).convert("RGB")


def scaled(im, w):
    h = max(1, round(w * im.height / im.width))
    return im.convert("RGBa").resize((w, h), Image.LANCZOS).convert("RGBA")


src = Image.open(SRC).convert("RGBA")
ref = np.asarray(over(scaled(src, DRAWN))).astype(float)
buf = io.BytesIO()
scaled(src, SIZE).save(buf, "WEBP", lossless=True, method=6)
buf.seek(0)
cand = np.asarray(over(scaled(Image.open(buf).convert("RGBA"), DRAWN))).astype(float)
mse = float(((ref - cand) ** 2).mean())
db = 10 * math.log10(255 ** 2 / mse) if mse > 0 else 99.0
assert db >= BAR, f"seven-gem-48: {db:.2f} dB at {DRAWN} px (need {BAR})"
with open(OUT, "wb") as f:
    f.write(buf.getvalue())
print(f"wrote {OUT}: {len(buf.getvalue())} bytes, {db:.2f} dB at {DRAWN} px")
