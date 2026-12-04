#!/usr/bin/env python3
"""PSNR of symbol copies against their PNG truth, at the size each copy is drawn (art queue 416).

win-psnr.py compares a copy with its 384 webp master. The master is lossy, so a copy can read lower than
it truly is (crown-192 read 40.0 against the master and 39.9 against the truth; die-5-128 read 40.8 and 39.5).
This tool compares each copy with the PNG beside its master, found by name anywhere under assets/:
  crown-224.webp -> crown.png, die-5-192.webp -> die-5.png, coin-288.webp -> coin.png.
A copy with no PNG truth falls back to its webp master, and the line says so.

Usage: truth-psnr.py PX copy.webp [copy.webp ...]     (PX is the device pixel size the copies are drawn at)
Prints one line per copy. Exits 1 if any copy is under 39 dB (the bar), the same as win-psnr.py.
Under 41 dB (the target) is flagged in the line, not a failure. Imports the helpers of win-psnr.py (same folder).
"""
import importlib.util
import os
import re
import sys

import numpy as np
from PIL import Image


HERE = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location('win_psnr', os.path.join(HERE, 'win-psnr.py'))
wp = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(wp)

BAR = 39.0
TARGET = 41.0


def load_box(path, w, h):
    """A picture drawn in a w by h box, over the game's background, as win-psnr.py's load does for a square."""
    im = Image.open(path).convert('RGBa').resize((w, h), Image.LANCZOS).convert('RGBA')
    bg = Image.new('RGBA', (w, h), wp.BG)
    return np.asarray(Image.alpha_composite(bg, im).convert('RGB')).astype(float)


def truth_for(name):
    """The PNG truth for a copy, or None. A copy larger than the 384 master has its own PNG (diamond-512.png, the truth
    it was made from); otherwise the PNG of its stem (crown-224.webp -> crown.png)."""
    m = re.match(r'^(.*)-(\d+)\.webp$', name)
    if m:
        own = wp.find_asset(f'{m.group(1)}-{m.group(2)}.png')
        if own:
            return own
    if not re.search(r'-\d+\.webp$', name) or re.match(r'^die-\d\.webp$', name):
        return wp.find_asset(name[:-len('.webp')] + '.png')     # a master: crown.webp -> crown.png, die-5.webp -> die-5.png
    stem = re.sub(r'-\d+\.webp$', '', name)
    return wp.find_asset(stem + '.png')


def measure(px, name):
    copy = wp.copy_for(name)
    truth = truth_for(name)
    label = os.path.relpath(truth, wp.ROOT) if truth else None
    if truth is None:
        truth = wp.master_for(name)
        label = os.path.basename(truth) + ' (no PNG truth: webp master used)'
    if not os.path.exists(copy) or not os.path.exists(truth):
        return None, f'missing file (copy {copy}, truth {truth})'
    # the copy's own aspect: a square copy is px by px, a logo (4 to 1) is px wide and px over 4 tall
    with Image.open(copy) as im:
        cw, ch = im.size
    h = max(1, round(px * ch / cw))
    value = wp.psnr(load_box(copy, px, h), load_box(truth, px, h))
    return value, label


def main(argv):
    if len(argv) < 2:
        print(__doc__)
        return 2
    px = int(argv[0])
    failed = False
    for name in argv[1:]:
        if name.endswith('.svg'):
            print(f'{name} at {px} px: an SVG, not a webp copy (skipped)')
            continue
        if not name.endswith('.webp'):
            print(f'{name} at {px} px: not a webp copy name')
            failed = True
            continue
        # a master has no size suffix; a die's master is die-N.webp (its face number is not a size)
        # a master is measured against its PNG truth too (the 384 webp is lossy); with no PNG it is the reference itself
        if not re.search(r'-\d+\.webp$', name) or re.match(r'^die-\d\.webp$', name):
            if wp.find_asset(name[:-5] + '.png') is None:
                print(f'{name} at {px} px: master (99 dB by construction; no PNG truth)')
                continue
        value, label = measure(px, name)
        if value is None:
            print(f'{name} at {px} px: {label}')
            failed = True
            continue
        flag = ''
        if value < BAR:
            flag = '  UNDER THE BAR'
            failed = True
        elif value < TARGET:
            flag = '  under the 41 dB target'
        print(f'{name} at {px} px: {value:.1f} dB (vs {label}){flag}')
    return 1 if failed else 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
