#!/usr/bin/env python3
# Writes the web copies of Cluster Pop's tiles (art lane, 2026-12-14): the transparent renders from tools/assets/slot-tiles.py (186 px, three samples a
# pixel for a 62 px cell) become assets/slotscenes/tile-forge-<n>.webp; css/slotskin.css lays one behind each gem of its color.
#
#   python3 tools/assets/slot-tiles-finish.py <raw dir>
import os
import sys

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', '..', 'assets', 'slotscenes')


def main():
    raw = sys.argv[1] if len(sys.argv) > 1 else 'slot-tiles-raw'
    os.makedirs(OUT, exist_ok=True)
    total = 0
    for n in range(5):
        src = os.path.join(raw, f'tile-{n}.png')
        if not os.path.exists(src):
            print('missing', n)
            continue
        im = Image.open(src).convert('RGBA')
        dst = os.path.join(OUT, f'tile-forge-{n}.webp')
        im.save(dst, 'WEBP', quality=90, method=6, alpha_quality=95)
        size = os.path.getsize(dst)
        total += size
        print(f'tile-forge-{n}.webp {im.size} {size // 1024} KB')
    print('total', total // 1024, 'KB')


if __name__ == '__main__':
    main()
