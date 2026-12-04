#!/usr/bin/env python3
"""coin-stack-3-24.webp, lossless, from the three-coin master (art lane, queue 430 item 13).

On a window 901 px and wider and 501 to 800 px tall at 1x the stage zooms to 0.7, and the three-coin TOTAL BET stack, 30 CSS px in its cell, draws
21 device px. The 32 copy is 1.52 times that box, which `picture-sizes.cjs` flags once it applies the zoom to backgrounds (queue 430 item 13). A 24 copy
is 1.14 times the box, and reads 45.3 dB against the master at 21 px. It is lossless, as coin-stack-3-64 is, and is drawn only in that window
(css/scene.css, the stack-3 rule after the 1.5 to 2.49 rules).

The source is the three-coin master, coin-stack-3.webp (256 px), which is the reference the probe measures against. The recipe is the house one:
premultiplied Lanczos resample, then WebP lossless (method 6). The copy is written only if it does not exist.

Run from the repo root (Pillow, as the other lane scripts):
    python3 tools/assets/coin-stack-3-24-lossless.py
"""
import os

from PIL import Image

MACHINE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "assets", "machine")
dst = os.path.join(MACHINE, "coin-stack-3-24.webp")
if os.path.exists(dst):
    print("kept (existing)", os.path.normpath(dst))
else:
    src = Image.open(os.path.join(MACHINE, "coin-stack-3.webp")).convert("RGBa")
    out = src.resize((24, 24), Image.LANCZOS).convert("RGBA")
    out.save(dst, "WEBP", lossless=True, method=6)
    print("wrote", os.path.normpath(dst), out.size, os.path.getsize(dst), "bytes")
