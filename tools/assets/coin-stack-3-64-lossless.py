#!/usr/bin/env python3
"""coin-stack-3-64.webp, lossless, from the three-coin master (art lane, queue 404 item 3).

The three-coin TOTAL BET stack draws at 60 device pixels on a phone at 2x (the 30 by 30 CSS box). Its 2x copy, coin-stack-3-80, reads
42.0 dB there, which passes with 3 dB to spare; a 64 px copy is nearer to 60 px. It is drawn for phones, tablets and sideways phones at
2x only (css/scene.css, the stack-3 rule under @media (max-resolution: 2.49dppx) and (max-width: 900px)), and the 360 px phone keeps its
56 copy. The copy is lossless, as coin-stack-64.webp is (coin-stack-64-lossless.py).

The source is the three-coin master, coin-stack-3.webp (256 px), which is the reference the probe measures against. The recipe is the
house one: premultiplied Lanczos resample, then WebP lossless (method 6).

Run from the repo root (Pillow, as the other lane scripts):
    python3 tools/assets/coin-stack-3-64-lossless.py
"""
import os

from PIL import Image

MACHINE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "assets", "machine")

src = Image.open(os.path.join(MACHINE, "coin-stack-3.webp")).convert("RGBa")
out = src.resize((64, 64), Image.LANCZOS).convert("RGBA")
dst = os.path.join(MACHINE, "coin-stack-3-64.webp")
out.save(dst, "WEBP", lossless=True, method=6)
print("wrote", os.path.normpath(dst), out.size, os.path.getsize(dst), "bytes")
