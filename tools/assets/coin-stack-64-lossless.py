#!/usr/bin/env python3
"""coin-stack-64.webp, lossless, from the PNG master (art lane, queue 403 item 4).

The five-coin bet cell draws its stack at 60 device pixels on a phone at 2x (the 30 by 30 CSS box), and the 80 copy the 2x candidate
takes reads 39.0 dB there, at the bar with no margin. A 64 px copy is nearer to 60 px than the 80 is, so it is drawn for phones at 2x
only (css/scene.css, @media (max-resolution: 2.49dppx) and (max-width: 600px)). The lossy encode of a small coin loses its rim
highlights, so this copy is lossless, as coin-stack-40.webp is (coin-stack-40-lossless.py).

The recipe is the house one: premultiplied Lanczos resample, then WebP lossless (method 6). The 80 and 128 copies, the 40 copy and the
desktop and tablet 2x copies are not touched here.

Run from the repo root (Pillow, as the other lane scripts):
    python3 tools/assets/coin-stack-64-lossless.py
"""
import os

from PIL import Image

MACHINE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "assets", "machine")

src = Image.open(os.path.join(MACHINE, "coin-stack.png")).convert("RGBa")
out = src.resize((64, 64), Image.LANCZOS).convert("RGBA")
dst = os.path.join(MACHINE, "coin-stack-64.webp")
out.save(dst, "WEBP", lossless=True, method=6)
print("wrote", os.path.normpath(dst), out.size, os.path.getsize(dst), "bytes")
