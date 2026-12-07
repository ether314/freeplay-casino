#!/usr/bin/env python3
"""spin-sheen-48.webp, lossless, from the SPIN sheen's PNG master (art lane, queue 430 item 13).

On a window 901 px and wider and 501 to 800 px tall at 1x the stage zooms to 0.7, and the SPIN sheen draws 41 by 83 device px at 1280 by 800. The
64 copy (64 by 20) is stretched to that box and is 1.57 times its width there, which `picture-sizes.cjs` flags once it applies the zoom to backgrounds.
The 48 by 98 copy is 1.17 times the box (the same size as the boost sheen's 48 copy, spin-sheen-boost-48.webp) and reads 43.2 dB at 41 by 83 px. It
is lossless, and is drawn only in that window (css/scene.css, the sheen rule after the boost 48 rule).

The source is the sheen's PNG master (512 by 160). The recipe is the house one: premultiplied Lanczos resample, then WebP lossless (method 6). The copy
is written only if it does not exist.

Run from the repo root (Pillow, as the other lane scripts):
    python3 tools/assets/spin-sheen-48-lossless.py
"""
import os

from PIL import Image

MACHINE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "assets", "machine")
dst = os.path.join(MACHINE, "spin-sheen-48.webp")
if os.path.exists(dst):
    print("kept (existing)", os.path.normpath(dst))
else:
    src = Image.open(os.path.join(MACHINE, "spin-sheen.png")).convert("RGBa")
    out = src.resize((48, 98), Image.LANCZOS).convert("RGBA")
    out.save(dst, "WEBP", lossless=True, method=6)
    print("wrote", os.path.normpath(dst), out.size, os.path.getsize(dst), "bytes")
