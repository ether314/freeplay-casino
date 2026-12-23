#!/usr/bin/env python3
"""The in-game coin faces: the struck coins of tools/assets/game-pieces.py, saved as WebP (art lane).

Step 1, render (about two minutes):
  blender -b -P tools/assets/game-pieces.py -- --out DIR --only coin-face-gold,coin-face-silver --samples 128
Step 2, save:
  python3 -I tools/assets/coin-faces.py --src DIR
  writes assets/coins/face-gold.webp (heads, "H") and assets/coins/face-steel.webp (tails, "T"; the name is kept, the coin is silver), which
  css/coinskin.css puts on every game's coins.
"""
import argparse
import os

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'assets', 'coins')
NAMES = {'face-gold': 'coin-face-gold', 'face-steel': 'coin-face-silver'}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--src', required=True, help='directory with coin-face-gold.png and coin-face-silver.png from game-pieces.py')
    args = ap.parse_args()
    os.makedirs(OUT, exist_ok=True)
    for name, piece in NAMES.items():
        im = Image.open(os.path.join(args.src, f'{piece}.png')).convert('RGBA').resize((384, 384), Image.LANCZOS)
        path = os.path.join(OUT, f'{name}.webp')
        im.save(path, 'WEBP', quality=86, method=6)
        print(path, os.path.getsize(path), 'bytes')


if __name__ == '__main__':
    main()
