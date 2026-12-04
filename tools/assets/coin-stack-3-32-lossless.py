#!/usr/bin/env python3
"""coin-stack-3-32.webp, lossless, from the three-coin master (art lane, queue 430 item 6).

The three-coin TOTAL BET stack draws at 30 device pixels at 1x on a 1920 by 1080 window (contain, 1.33 times): the 40 px copy reads
40.25 dB there, under the lane's 41 dB target. A 32 px copy is 1.07 times that box, and reads 43.15 dB at 30 px against the master.
It is drawn at 1x by the bet cell's base and 900 px rules in css/scene.css, in place of the 40 px copy.

The source is the three-coin master, coin-stack-3.webp (256 px), which is the reference the probe measures against. The recipe is the
house one: premultiplied Lanczos resample, then WebP lossless (method 6), as coin-stack-3-48-lossless.py.

Run from the repo root (Pillow, as the other lane scripts):
    python3 tools/assets/coin-stack-3-32-lossless.py
"""
import os

from PIL import Image

MACHINE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "assets", "machine")

src = Image.open(os.path.join(MACHINE, "coin-stack-3.webp")).convert("RGBa")
out = src.resize((32, 32), Image.LANCZOS).convert("RGBA")
dst = os.path.join(MACHINE, "coin-stack-3-32.webp")
out.save(dst, "WEBP", lossless=True, method=6)
print("wrote", os.path.normpath(dst), out.size, os.path.getsize(dst), "bytes")
