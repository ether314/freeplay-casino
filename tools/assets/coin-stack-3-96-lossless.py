#!/usr/bin/env python3
"""coin-stack-3-96.webp, lossless, from the three-coin master (art lane, queue 430 item 36).

The three-coin TOTAL BET stack is 30 by 30 CSS px in its cell. At density 2.5 to 2.99 on a sideways window 601 to 760 px wide and up to 500 px tall it
draws 74 to 89 device px as `machine-draws.cjs` reads it (30 CSS px at density 2.5 to 2.99; the stage is not zoomed on these windows). The 80 copy,
which image-set picks at density 2.5 and up, reads 41.1 dB at 74 px, 41.0 at 77, 41.4 at 80, 40.6 at 83 and 40.0 at 89 (queue 430 item 36's baseline),
so it sits under the 41 target across the band. A 96 copy is 1.08 to 1.30 times the box across 74 to 89 px, so it is the next size up, and it is
lossless, as coin-stack-3-128 is. Measured after routing: 50.7 to 53.5 dB at 74 to 89 px (53.5 at 74, 53.0 at 77, 52.1 at 80 and 83, 50.7 at 89). It is drawn only at density 2.5 to
2.99 on 601 to 760 px sideways windows (css/scene.css, the stack-3 rule after the item 33 rule).

The source is the three-coin master, coin-stack-3.webp (256 px), which is the reference the probe measures against. The recipe is the house one:
premultiplied Lanczos resample, then WebP lossless (method 6). The copy is written only if it does not exist.

Run from the repo root (Pillow, as the other lane scripts):
    python3 tools/assets/coin-stack-3-96-lossless.py
"""
import os

from PIL import Image

MACHINE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "assets", "machine")
dst = os.path.join(MACHINE, "coin-stack-3-96.webp")
if os.path.exists(dst):
    print("kept (existing)", os.path.normpath(dst))
else:
    src = Image.open(os.path.join(MACHINE, "coin-stack-3.webp")).convert("RGBa")
    out = src.resize((96, 96), Image.LANCZOS).convert("RGBA")
    out.save(dst, "WEBP", lossless=True, method=6)
    print("wrote", os.path.normpath(dst), out.size, os.path.getsize(dst), "bytes")
