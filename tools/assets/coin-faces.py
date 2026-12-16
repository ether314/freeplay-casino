#!/usr/bin/env python3
"""The in-game coin faces: straight-on renders of the Blender coin, graded and saved as WebP (art lane).

Step 1, render (about a minute):
  blender -b -P tools/assets/casino-coin.py -- --out DIR --size 384 --samples 64 --kind all --pose face --sky 4.5 --rough 0.8 --key 260
  (face-gold.png has the engraved H, face-steel.png the engraved T; both upright, the camera straight on, no ground shadow.)
Step 2, grade and save:
  python3 -I tools/assets/coin-faces.py --src DIR
  writes assets/coins/face-gold.webp and assets/coins/face-steel.webp, which css/coinskin.css puts on every game's .coin-face.

The render comes out dull next to the site's gold, so the grade lifts it (gamma, brightness, saturation, a little contrast) and adds a soft
sheen from the upper left inside the disc, the way the lobby covers are lit. The numbers were chosen by eye against a flat gold disc.
"""
import argparse
import os

from PIL import Image, ImageChops, ImageDraw, ImageEnhance, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'assets', 'coins')

# kind -> (brightness, saturation, gamma, sheen strength, sheen tint)
GRADE = {
    'gold': (1.32, 1.45, 0.90, 34, (255, 236, 170)),
    'steel': (1.30, 1.35, 0.90, 34, (215, 245, 250)),
}


def grade(im, kind):
    bright, color, gam, sh, tint = GRADE[kind]
    im = im.convert('RGBA')
    r, g, b, a = im.split()
    rgb = Image.merge('RGB', (r, g, b))
    rgb = rgb.point([min(255, int(255 * ((i / 255) ** gam))) for i in range(256)] * 3)
    rgb = ImageEnhance.Brightness(rgb).enhance(bright)
    rgb = ImageEnhance.Color(rgb).enhance(color)
    rgb = ImageEnhance.Contrast(rgb).enhance(1.12)
    k = im.width / 256.0  # the sheen was tuned on a 256 px render
    sheen = Image.new('L', im.size, 0)
    ImageDraw.Draw(sheen).ellipse((20 * k, 10 * k, 170 * k, 150 * k), fill=sh)
    sheen = ImageChops.multiply(sheen.filter(ImageFilter.GaussianBlur(40 * k)), a)
    rgb = Image.composite(Image.new('RGB', im.size, tint), rgb, sheen)
    return Image.merge('RGBA', (*rgb.split(), a))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--src', required=True, help='directory with face-gold.png and face-steel.png from casino-coin.py --pose face')
    ap.add_argument('--size', type=int, default=0, help='resize to this many pixels (0 keeps the render size)')
    args = ap.parse_args()
    os.makedirs(OUT, exist_ok=True)
    for kind in ('gold', 'steel'):
        im = Image.open(os.path.join(args.src, f'face-{kind}.png'))
        im = grade(im, kind)
        if args.size and args.size != im.width:
            im = im.resize((args.size, args.size), Image.LANCZOS)
        path = os.path.join(OUT, f'face-{kind}.webp')
        im.save(path, 'WEBP', quality=88, method=6)
        print(path, im.size, os.path.getsize(path), 'bytes')


if __name__ == '__main__':
    main()
