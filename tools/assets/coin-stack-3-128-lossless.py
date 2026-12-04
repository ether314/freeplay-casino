#!/usr/bin/env python3
"""coin-stack-3-128.webp, lossless, from the three-coin master (art lane, queue 430 item 33).

The three-coin TOTAL BET stack is 30 by 30 CSS px in its cell. At density 3.0 to 3.99 on a landscape window 601 to 760 px wide it draws 90 to 120
device px. The 80 copy (the 2x copy, which the browser picks above density 2.49) is stretched 1.1 to 1.5 times across that range, and it reads
38.4 to 39.0 dB at 104 to 119 px (item 31's run). A 128 copy is 1.07 to 1.42 times the box across 90 to 120 px, so it is the next size up. It is lossless, as coin-stack-3-64 is (coin-stack-3-64-lossless.py), and is drawn only at density 3 to 3.99
on 601 to 760 px windows (css/scene.css, the stack-3 rule after the 2x rules).

The source is the three-coin master, coin-stack-3.webp (256 px), which is the reference the probe measures against. The recipe is the house one:
premultiplied Lanczos resample, then WebP lossless (method 6). The copy is written only if it does not exist.

Run from the repo root (Pillow, as the other lane scripts):
    python3 tools/assets/coin-stack-3-128-lossless.py
"""
import os

from PIL import Image

MACHINE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "assets", "machine")
dst = os.path.join(MACHINE, "coin-stack-3-128.webp")
if os.path.exists(dst):
    print("kept (existing)", os.path.normpath(dst))
else:
    src = Image.open(os.path.join(MACHINE, "coin-stack-3.webp")).convert("RGBa")
    out = src.resize((128, 128), Image.LANCZOS).convert("RGBA")
    out.save(dst, "WEBP", lossless=True, method=6)
    print("wrote", os.path.normpath(dst), out.size, os.path.getsize(dst), "bytes")
