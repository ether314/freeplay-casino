#!/usr/bin/env python3
# Writes the web copies of the win-screen ornaments (art lane, 2026-12-14): the transparent renders from tools/assets/slot-ornaments.py become
# assets/slotscenes/orn-<key>-660.webp (twelve worlds; css/slotwin.css lays one over each win word).
#
#   python3 tools/assets/slot-ornaments-finish.py <raw dir>
import os
import sys

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', '..', 'assets', 'slotscenes')
KEYS = 'vegas neon royal saloon cosmos deepsea emerald blossom forge gem vault girls'.split()


def main():
    raw = sys.argv[1] if len(sys.argv) > 1 else 'slot-ornaments-raw'
    os.makedirs(OUT, exist_ok=True)
    total = 0
    for key in KEYS:
        src = os.path.join(raw, key + '.png')
        if not os.path.exists(src):
            print('missing', key)
            continue
        im = Image.open(src).convert('RGBA')
        dst = os.path.join(OUT, f'orn-{key}-660.webp')
        im.save(dst, 'WEBP', quality=86, method=6, alpha_quality=92)
        n = os.path.getsize(dst)
        total += n
        print(f'orn-{key}-660.webp {im.size} {n // 1024} KB')
    print('total', total // 1024, 'KB')


if __name__ == '__main__':
    main()
