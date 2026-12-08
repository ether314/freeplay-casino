"""Five-coin TOTAL BET stack copies at 110, 116 and 120 px, lossless (art lane, queue 573 item 78).

On a 601 to 900 px wide window at 3.89x to 3.99x the five-coin stack's box is 29.7414 CSS px times the density: 116 to 119 device px. The copy
there was coin-stack-96 (the nearest below), and it reads 40.7 to 40.9 dB against the master, under the 41 dB target. These copies are cut from the
PNG master (assets/machine/coin-stack.png, 256 by 256) in one pass with the house method (premultiplied Lanczos, then WebP lossless, method 6), so
each is the nearest size to its box. tools/assets/tablet-face-bands.py picks among the copies on disk, smallest first, so these are used only where
they read 41.5 dB or better at their box.

Run from the repo root (needs Pillow):
    python3 tools/assets/coin-stack-tablet-copies.py
"""
import os
from PIL import Image

SRC = os.path.join('assets', 'machine', 'coin-stack.png')
OUT_DIR = os.path.join('assets', 'machine')
WIDTHS = (110, 116, 120)

master = Image.open(SRC).convert('RGBa')
for w in WIDTHS:
    out = os.path.join(OUT_DIR, f'coin-stack-{w}.webp')
    im = master.resize((w, w), Image.LANCZOS).convert('RGBA')
    im.save(out, 'WEBP', lossless=True, method=6)
    print(f'wrote {out} ({w} by {w}, {os.path.getsize(out)} bytes)')
