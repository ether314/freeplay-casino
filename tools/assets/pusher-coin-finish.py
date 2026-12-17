#!/usr/bin/env python3
"""Write the rendered top-down coin as the file Coin Pusher loads (art lane, 2026-12-15, queue item 31).

    python3 tools/assets/pusher-coin-finish.py DIR

DIR holds coin-top.png of `blender -b -P tools/assets/cointower-coin.py -- --out DIR --elev 90 --square 1 --name coin-top`: the Coin Towers coin seen from straight above. It becomes
assets/coinpusher/coin.webp, cropped to the coin and made 96 px square (a 30 px coin at 3x); js/games/coinpusher.js draws it, turned to each coin's angle.
"""
import os
import sys

from PIL import Image


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    os.makedirs(os.path.join('assets', 'coinpusher'), exist_ok=True)
    im = Image.open(os.path.join(sys.argv[1], 'coin-top.png')).convert('RGBA')
    im = im.crop(im.getbbox())
    side = max(im.size)
    sq = Image.new('RGBA', (side, side), (0, 0, 0, 0))
    sq.paste(im, ((side - im.width) // 2, (side - im.height) // 2))
    sq = sq.resize((96, 96), Image.LANCZOS)
    out = os.path.join('assets', 'coinpusher', 'coin.webp')
    sq.save(out, 'WEBP', quality=88, alpha_quality=95, method=6)
    print(out, sq.size, os.path.getsize(out), 'bytes')


if __name__ == '__main__':
    main()
