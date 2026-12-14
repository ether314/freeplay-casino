#!/usr/bin/env python3
# Writes the web copies of the reel-cell plates (art lane, 2026-12-14): the transparent renders from tools/assets/slot-plates.py (288 px, three samples
# a pixel for a 96 px cell) become assets/slotscenes/plate-<key>.webp, and the lit ones (slot-plates.py --win) plate-<key>-win.webp. css/slotskin.css lays one
# behind each reel cell of its world, and swaps in the lit one for a cell that paid.
#
#   python3 tools/assets/slot-plates-finish.py <raw dir>
import os
import sys

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', '..', 'assets', 'slotscenes')
KEYS = 'vegas neon royal saloon cosmos deepsea emerald blossom'.split()


def main():
    raw = sys.argv[1] if len(sys.argv) > 1 else 'slot-plates-raw'
    os.makedirs(OUT, exist_ok=True)
    total = 0
    for key in KEYS:
        for suffix in ('', '-win'):
            src = os.path.join(raw, key + suffix + '.png')
            if not os.path.exists(src):
                if not suffix:
                    print('missing', key)
                continue
            im = Image.open(src).convert('RGBA')
            dst = os.path.join(OUT, f'plate-{key}{suffix}.webp')
            im.save(dst, 'WEBP', quality=90, method=6, alpha_quality=95)
            n = os.path.getsize(dst)
            total += n
            print(f'plate-{key}{suffix}.webp {im.size} {n // 1024} KB')
    print('total', total // 1024, 'KB')


if __name__ == '__main__':
    main()
