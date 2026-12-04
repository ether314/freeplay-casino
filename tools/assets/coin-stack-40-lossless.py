#!/usr/bin/env python3
"""coin-stack-40.webp, lossless, from the PNG master (art lane, queue 401 item 3).

The bet cell draws this copy at 30 device pixels at 1x (the 30 by 30 CSS box), and the lossy 40 copy read 36.9 dB there
against the master. The lossy encode of a small coin loses its rim highlights, and a 40 px WebP has no room for them. Lossless
reads 48.3 dB at 2.6 KB (the lossy copy was 1.5 KB). The 2x copy, coin-stack-80, is unchanged.

The recipe is the house one: premultiplied Lanczos resample, then WebP lossless (method 6). The other coin-stack copies come from
machine-webp.py and gemrush-stack-tiers.py, and are not touched here.

Run from the repo root (Pillow, as the other lane scripts):
    python3 tools/assets/coin-stack-40-lossless.py
"""
import os

from PIL import Image

MACHINE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "assets", "machine")

src = Image.open(os.path.join(MACHINE, "coin-stack.png")).convert("RGBa")
out = src.resize((40, 40), Image.LANCZOS).convert("RGBA")
dst = os.path.join(MACHINE, "coin-stack-40.webp")
out.save(dst, "WEBP", lossless=True, method=6)
print("wrote", os.path.normpath(dst), out.size, os.path.getsize(dst), "bytes")
