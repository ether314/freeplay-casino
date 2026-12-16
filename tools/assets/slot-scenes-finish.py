#!/usr/bin/env python3
# Writes the web copies of the nine slot scenes (art lane, 2026-12-14): the raw renders from tools/assets/slot-scenes.py become
# assets/slotscenes/<key>-1000.webp (the stage backdrop and, darkened, the win screen's).
#
#   python3 tools/assets/slot-scenes-finish.py <raw dir>
#
# A light touch only: a very small blur takes the last render noise out (the sample count is the budget, there is no denoiser in this Blender),
# a gentle unsharp mask brings the edges back, and the result is saved as lossy WebP. Nothing is painted over the renders.
import os
import sys

from PIL import Image, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', '..', 'assets', 'slotscenes')
KEYS = 'vegas neon royal saloon cosmos deepsea emerald blossom forge'.split()
# the lava's cracks and the neon's lines are fine detail on black: they cost the most at one quality, so they get a lower one
QUALITY = {'forge': 60, 'neon': 70, 'vegas': 72}


def main():
    raw = sys.argv[1] if len(sys.argv) > 1 else 'slot-scenes-raw'
    os.makedirs(OUT, exist_ok=True)
    total = 0
    for key in KEYS:
        src = os.path.join(raw, key + '.png')
        if not os.path.exists(src):
            print('missing', key)
            continue
        im = Image.open(src).convert('RGB')
        im = im.filter(ImageFilter.GaussianBlur(0.7)).filter(ImageFilter.UnsharpMask(radius=1.4, percent=70, threshold=2))
        dst = os.path.join(OUT, f'{key}-1000.webp')
        im.save(dst, 'WEBP', quality=QUALITY.get(key, 80), method=6)
        n = os.path.getsize(dst)
        total += n
        print(f'{key}-1000.webp {im.size} {n // 1024} KB')
    print('total', total // 1024, 'KB')


if __name__ == '__main__':
    main()
