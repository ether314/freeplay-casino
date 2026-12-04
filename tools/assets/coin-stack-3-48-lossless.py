#!/usr/bin/env python3
"""coin-stack-3-48.webp, lossless, from the three-coin master (art lane, queue 405 item 1).

The three-coin TOTAL BET stack draws at 44 device pixels on a 360 px phone at 2x. The 56 copy the 360 px rule drew reads 40.1 dB there,
which passes with 1.1 dB to spare; a 48 px copy is nearer to 44 px. It is drawn only by the 360 px rule in css/scene.css, for the
1.5 to 2.49 device pixel band. The copy is lossless, as the other small coin copies are.

The source is the three-coin master, coin-stack-3.webp (256 px), which is the reference the probe measures against. The recipe is the
house one: premultiplied Lanczos resample, then WebP lossless (method 6).

Run from the repo root (Pillow, as the other lane scripts):
    python3 tools/assets/coin-stack-3-48-lossless.py
"""
import os

from PIL import Image

MACHINE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "assets", "machine")

src = Image.open(os.path.join(MACHINE, "coin-stack-3.webp")).convert("RGBa")
out = src.resize((48, 48), Image.LANCZOS).convert("RGBA")
dst = os.path.join(MACHINE, "coin-stack-3-48.webp")
out.save(dst, "WEBP", lossless=True, method=6)
print("wrote", os.path.normpath(dst), out.size, os.path.getsize(dst), "bytes")
