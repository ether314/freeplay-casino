#!/usr/bin/env python3
"""Cut the three rendered Stack Tower slabs into the files the page loads (art lane, 2026-12-15, queue item 30).

    python3 tools/assets/stack-slab-finish.py DIR

DIR holds slab-pink.png, slab-cyan.png and slab-gold.png of tools/assets/stack-slab.py: one long slab each. Each becomes assets/stack/slab-<kind>.webp, 64 by 52 px (a 26 px
high slab at 2x): a 24 px end cap, a 16 px piece of the middle and a 24 px end cap. css/stackskin.css lays it on a slab as a border-image, 12 CSS px caps and the middle
stretched, so a slab of any width keeps round ends and an even stripe.
"""
import os
import sys

from PIL import Image

CAP, MID, H = 24, 16, 52


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    os.makedirs(os.path.join('assets', 'stack'), exist_ok=True)
    for kind in ('pink', 'cyan', 'gold'):
        im = Image.open(os.path.join(sys.argv[1], 'slab-%s.png' % kind)).convert('RGBA')
        im = im.crop(im.getbbox()).resize((312, H), Image.LANCZOS)
        out = Image.new('RGBA', (CAP + MID + CAP, H), (0, 0, 0, 0))
        out.paste(im.crop((0, 0, CAP, H)), (0, 0))
        mid_x = (312 - MID) // 2
        out.paste(im.crop((mid_x, 0, mid_x + MID, H)), (CAP, 0))
        out.paste(im.crop((312 - CAP, 0, 312, H)), (CAP + MID, 0))
        path = os.path.join('assets', 'stack', 'slab-%s.webp' % kind)
        out.save(path, 'WEBP', quality=86, alpha_quality=90, method=6)
        print(path, out.size, os.path.getsize(path), 'bytes')


if __name__ == '__main__':
    main()
