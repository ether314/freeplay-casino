#!/usr/bin/env python3
"""Crop the rendered Coin Towers coin to its pixels and write the small picture the page loads (art lane, 2026-12-15, queue item 20).

    python3 tools/assets/cointower-coin-finish.py DIR

DIR holds coin.png from tools/assets/cointower-coin.py. The result is assets/cointowers/coin.webp, 120 by 45: the 40 by 15 px box of a coin in a pile (css/cointowers.css),
at three times. css/cointowersskin.css stretches it over the box (`background-size: 100% 100%`), so a column that is a little narrower on a small phone only makes the
coin's face a little less wide.
"""
import os
import sys

from PIL import Image


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    im = Image.open(os.path.join(sys.argv[1], 'coin.png')).convert('RGBA')
    im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox())
    im = im.resize((120, 45), Image.LANCZOS)
    os.makedirs(os.path.join('assets', 'cointowers'), exist_ok=True)
    out = os.path.join('assets', 'cointowers', 'coin.webp')
    im.save(out, 'WEBP', quality=84, alpha_quality=90, method=6)
    print(out, im.size, os.path.getsize(out), 'bytes')


if __name__ == '__main__':
    main()
