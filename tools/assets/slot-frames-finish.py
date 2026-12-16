#!/usr/bin/env python3
# Writes the web copies of the nine slot frames (art lane, 2026-12-14): the transparent renders from tools/assets/slot-frames.py are shrunk to 360 px
# (the renderer works at 6 samples a pixel across, so the edges are smooth) and saved as assets/slotscenes/frame-<key>.webp. Each is a nine-slice
# picture: css/slotskin.css draws it with `border-image` (slice 120 of 360, so corners of 40 css px and a 40 px tile of edge between them).
#
#   python3 tools/assets/slot-frames-finish.py <raw dir>
import os
import sys

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', '..', 'assets', 'slotscenes')
KEYS = 'vegas vegas-b neon royal saloon cosmos deepsea emerald blossom forge'.split()
SIZE = 360


def main():
    raw = sys.argv[1] if len(sys.argv) > 1 else 'slot-frames-raw'
    os.makedirs(OUT, exist_ok=True)
    total = 0
    for key in KEYS:
        src = os.path.join(raw, key + '.png')
        if not os.path.exists(src):
            print('missing', key)
            continue
        im = Image.open(src).convert('RGBa')           # premultiplied, so the edge does not pick up a dark fringe when shrunk
        im = im.resize((SIZE, SIZE), Image.LANCZOS).convert('RGBA')
        dst = os.path.join(OUT, f'frame-{key}.webp')
        im.save(dst, 'WEBP', quality=88, method=6, alpha_quality=95)
        n = os.path.getsize(dst)
        total += n
        print(f'frame-{key}.webp {im.size} {n // 1024} KB')
    print('total', total // 1024, 'KB')


if __name__ == '__main__':
    main()
