#!/usr/bin/env python3
"""The base Gem Rush logo's copies (queue 320 item 2, art lane, 2026-12-03).

Writes assets/machine/logo-gem-rush-{112,224,336,896}.webp from assets/machine/logo-gem-rush.png (the shipped master, 1024 by 256).
The copies are LOSSLESS. The lossy copies they replace read 34.1, 36.2 and 36.7 dB at the sizes they are drawn at (90, 179 and
269 device px), under the 39 dB bar, and the 896 read 38.4 dB at its native size. Lossless reads 40.7, 44.1, 46.6 dB and 99 dB.
css/scene.css picks the copy by density (`.machine-gem-rush .logo`). The master itself is not written here.
Usage (from the repo root): python3 tools/assets/logo-base-copies.py
"""
import os
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
MACHINE = os.path.normpath(os.path.join(HERE, '..', '..', 'assets', 'machine'))
SOURCE = os.path.join(MACHINE, 'logo-gem-rush.png')

src = Image.open(SOURCE).convert('RGBA')
for w in (112, 224, 336, 896):
    h = round(w * 256 / 1024)
    out = os.path.join(MACHINE, f'logo-gem-rush-{w}.webp')
    src.convert('RGBa').resize((w, h), Image.LANCZOS).convert('RGBA').save(out, 'WEBP', lossless=True, method=6)
    print('wrote', out, os.path.getsize(out), 'bytes')
