#!/usr/bin/env python3
# Gumdrop Falls: the lobby tile's scene and its small logo, cut from the game's own shipped pictures (assets/gumdropfalls), so the
# tile shows the candy land the game is played in. No render is needed: the sources are backdrop-1920.webp and logo-1120.webp, which
# tools/assets/gumdropfalls-scene.py and gumdropfalls-finish.py make.
#
# Usage: python3 tools/assets/gumdropfalls-tile.py
# Writes tile-scene-716.webp and tile-scene-358.webp (the lollipop trees and the hills, 1.9 to 1, the shape of a tile's picture)
# and logo-320.webp (the tile shows the logo about 160 px wide; logo-560.webp is its 2x).
import os
from PIL import Image, ImageEnhance

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.normpath(os.path.join(HERE, '..', '..', 'assets', 'gumdropfalls'))
# the part of the 1920 by 1080 backdrop the tile shows: left, top, right, bottom
CROP = (120, 330, 1488, 1050)


def main():
    scene = Image.open(os.path.join(OUT, 'backdrop-1920.webp')).convert('RGB').crop(CROP)
    # a touch more color: the tile is small and sits among dark tiles
    scene = ImageEnhance.Color(scene).enhance(1.12)
    for w in (716, 358):
        h = round(w * scene.height / scene.width)
        path = os.path.join(OUT, f'tile-scene-{w}.webp')
        scene.resize((w, h), Image.LANCZOS).save(path, 'WEBP', quality=82, method=6)
        print(os.path.basename(path), (w, h), os.path.getsize(path), 'bytes')
    logo = Image.open(os.path.join(OUT, 'logo-1120.webp')).convert('RGBA')
    small = logo.convert('RGBa').resize((320, round(320 * logo.height / logo.width)), Image.LANCZOS).convert('RGBA')
    path = os.path.join(OUT, 'logo-320.webp')
    small.save(path, 'WEBP', quality=90, method=6, alpha_quality=100)
    print(os.path.basename(path), small.size, os.path.getsize(path), 'bytes')


if __name__ == '__main__':
    main()
