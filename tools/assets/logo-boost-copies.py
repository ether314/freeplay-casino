#!/usr/bin/env python3
"""The Boost plaque's Gem Rush logo copies (queue 320, art lane, 2026-12-03).

Writes assets/machine/logo-gem-rush-boost-{112,224,336,896}.webp from assets/machine/logo-gem-rush-boost.png (1024 by 256, the
picture tools/assets/gemrush-logo.py renders with 'GEM RUSH BOOST'). The copies are LOSSLESS: the lossy copies measured 35.0 to 37.3
dB at their drawn sizes (90, 179 and 269 device px), under the 39 dB bar, and the lossless ones read 40.4, 45.1 and 47.0 dB, for
3.9, 11.9 and 22.5 KB. css/scene.css picks the copy by density (`.stage.machine-gem-rush.boost .logo`).
Usage (from the repo root): python3 tools/assets/logo-boost-copies.py
"""
import os
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
MACHINE = os.path.normpath(os.path.join(HERE, '..', '..', 'assets', 'machine'))
SOURCE = os.path.join(MACHINE, 'logo-gem-rush-boost.png')

src = Image.open(SOURCE).convert('RGBA')
for w in (112, 224, 336, 896):
    h = round(w * 256 / 1024)
    out = os.path.join(MACHINE, f'logo-gem-rush-boost-{w}.webp')
    src.convert('RGBa').resize((w, h), Image.LANCZOS).convert('RGBA').save(out, 'WEBP', lossless=True, method=6)
    print('wrote', out, os.path.getsize(out), 'bytes')
