#!/usr/bin/env python3
"""PSNR of win-picture copies against their masters, at the size each copy is drawn.

Usage: python3 tools/playtest/win-psnr.py <device_px> <file> [<file> ...]
  <file> is a copy's file name as the browser drew it, e.g. star-burst-288.webp, crown-halo-192.webp,
  or a sin's or a Pretty Girl's win copy, e.g. envy-win-256.webp (its master is assets/sins/3d/envy-win-384.webp).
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
SINS = os.path.join(ROOT, 'assets', 'sins', '3d')
GIRLS = os.path.join(ROOT, 'assets', 'girls', '3d')


def win_dir(stem):
    # a sin's or a Pretty Girl's win copy: whichever folder holds its 384 master
    return next((d for d in (SINS, GIRLS) if os.path.exists(os.path.join(d, stem + '-384.webp'))), None)
BG = (30, 20, 40, 255)
BAR = 39.0
# Accepted limits: copies under the bar that the art lane has decided to keep, each with its reason
# (the lane's notes in docs/lanes/art.md hold the measurement). A limit is printed, not failed.
ACCEPTED = {
    # (the Gem Rush 1x tile's accepted limit, 'tile-gem-rush-160.webp', is retired: the lobby takes the lossless 192 copy since queue 187)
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
    # a copy larger than the 384 webp master (diamond-512.webp) is measured against its own PNG master (diamond-512.png, the truth
    # it was made from); against the 384 it reads 38.5 dB at 407 px, where the truth gives 73.7 (art queue 406 item 5)
    m = re.match(r'^([a-z-]+)-(\d+)\.webp$', name)
    if m and int(m.group(2)) > 384:
        png = os.path.join(ROOT, 'assets', 'symbols-3d', f'{m.group(1)}-{m.group(2)}.png')
        if os.path.exists(png):
            return png
    base = re.sub(r'-\d+\.webp$', '.webp', name)
    sin = re.match(r'^([a-z]+-win)-\d+\.webp$', name)  # a sin's glow: its largest width is the master
    if sin and win_dir(sin.group(1)):
        return os.path.join(win_dir(sin.group(1)), sin.group(1) + '-384.webp')
    if os.path.exists(os.path.join(SYMBOLS, base)):
        return os.path.join(SYMBOLS, base)
    return find_asset(base) or os.path.join(SYMBOLS, base)


def copy_for(name):
    win = re.match(r'^([a-z]+-win)-\d+\.webp$', name)
    if win:
        return os.path.join(win_dir(win.group(1)) or SINS, name)
    if os.path.exists(os.path.join(SYMBOLS, name)):
        return os.path.join(SYMBOLS, name)
    return find_asset(name) or os.path.join(SYMBOLS, name)


def is_lossless(path):
    """True when the WebP file's codec is VP8L (lossless), read from its RIFF chunks (an ALPH-plus-VP8 file is lossy)."""
    import struct
    with open(path, 'rb') as f:
        data = f.read()
    i, tags = 12, []
    while i + 8 <= len(data):
        tag = data[i:i + 4].decode('latin-1')
        n = struct.unpack('<I', data[i + 4:i + 8])[0]
        tags.append(tag)
        i += 8 + n + (n & 1)
    return 'VP8L' in tags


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
        if not re.search(r'-\d+\.webp$', name):
            # a master (no size suffix) is the reference itself: 99 dB by construction, never a failure, when it is lossless
            # (its own truth). A lossy master is compared with itself by this tool, which is not a measure: say so, and skip it
            # (the lane measured the lossy masters against their truth in docs/lanes/art.md, e.g. the envy master at 40.7 dB at 293 px)
            if not is_lossless(master_for(name)):
                print(f'{name} at {size} px: master, LOSSY: not measured here (the tool has no truth for it; see docs/lanes/art.md)')
                continue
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
