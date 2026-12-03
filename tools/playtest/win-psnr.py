#!/usr/bin/env python3
"""PSNR of win-picture copies against their masters, at the size each copy is drawn.

Usage: python3 tools/playtest/win-psnr.py <device_px> <file> [<file> ...]
  <file> is a copy's file name as the browser drew it, e.g. star-burst-288.webp, crown-halo-192.webp,
  or a sin's win copy, e.g. envy-win-288.webp (its master is assets/sins/win/envy-win.webp).
The method is the one the art lane uses (docs/lanes/art.md): copy and master, both premultiplied (RGBa),
Lanczos-resized to the drawn device size, composited over (30, 20, 40), compared as RGB.
Prints one line per file. Exits 1 if any copy is under 39 dB (the bar); a master against itself is 99 dB.
"""
import math
import os
import re
import sys

import numpy as np
from PIL import Image

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
SYMBOLS = os.path.join(ROOT, 'assets', 'symbols-3d', 'webp')
SINS = os.path.join(ROOT, 'assets', 'sins', 'win')
BG = (30, 20, 40, 255)
BAR = 39.0
# Accepted limits: copies under the bar that the art lane has decided to keep, each with its reason
# (the lane's notes in docs/lanes/art.md hold the measurement). A limit is printed, not failed.
ACCEPTED = {
    'tile-gem-rush-160.webp': 'KU (2026-11-30): the Gem Rush tile is a lossy encode, accepted by the art lane; drawn at 154 px it reads about 32 dB (the 384 copy reads 43.3 dB at the same size)',
}


def load(path, size):
    im = Image.open(path).convert('RGBa').resize((size, size), Image.LANCZOS).convert('RGBA')
    bg = Image.new('RGBA', (size, size), BG)
    return np.asarray(Image.alpha_composite(bg, im).convert('RGB')).astype(float)


def psnr(a, b):
    mse = np.mean((a - b) ** 2)
    return 99.0 if mse == 0 else 10 * math.log10(255 * 255 / mse)


_FOUND = {}


def find_asset(name):
    # a file the usual folders do not hold (the lobby's dice, the tile crests) is searched for under assets/
    if name not in _FOUND:
        _FOUND[name] = None
        for dirpath, _, files in os.walk(os.path.join(ROOT, 'assets')):
            if name in files:
                _FOUND[name] = os.path.join(dirpath, name)
                break
    return _FOUND[name]


def master_for(name):
    base = re.sub(r'-(64|96|128|144|160|192|256|288|384|576)\.webp$', '.webp', name)
    if re.match(r'^[a-z]+-win\.webp$', base) and os.path.exists(os.path.join(SINS, base)):
        return os.path.join(SINS, base)
    if os.path.exists(os.path.join(SYMBOLS, base)):
        return os.path.join(SYMBOLS, base)
    return find_asset(base) or os.path.join(SYMBOLS, base)


def copy_for(name):
    if re.match(r'^[a-z]+-win-\d+\.webp$', name):
        return os.path.join(SINS, name)
    if os.path.exists(os.path.join(SYMBOLS, name)):
        return os.path.join(SYMBOLS, name)
    return find_asset(name) or os.path.join(SYMBOLS, name)


def main(argv):
    if len(argv) < 2:
        print(__doc__)
        return 2
    size = int(argv[0])
    failed = False
    for name in argv[1:]:
        if name.endswith('.svg'):
            print(f'{name} at {size} px: an SVG, not a webp copy (skipped)')
            continue
        if not re.search(r'-(64|96|128|144|160|192|256|288|384|576)\.webp$', name):
            # a master (no size suffix) is the reference itself: 99 dB by construction, never a failure
            print(f'{name} at {size} px: master (99 dB by construction)')
            continue
        copy = copy_for(name)
        master = master_for(name)
        if not os.path.exists(copy) or not os.path.exists(master):
            print(f'{name} at {size} px: missing file (copy {copy}, master {master})')
            failed = True
            continue
        value = psnr(load(copy, size), load(master, size))
        if value < BAR and name in ACCEPTED:
            print(f'{name} at {size} px: {value:.1f} dB (ACCEPTED LIMIT: {ACCEPTED[name]})')
            continue
        flag = '' if value >= BAR else '  UNDER THE BAR'
        failed = failed or value < BAR
        print(f'{name} at {size} px: {value:.1f} dB (vs {os.path.basename(master)}){flag}')
    return 1 if failed else 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
