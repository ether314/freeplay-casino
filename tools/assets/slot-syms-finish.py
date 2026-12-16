#!/usr/bin/env python3
# Writes the web copies of the small slots' symbols (art lane, 2026-12-14): the transparent renders from tools/assets/slot-syms.py (480 px) become
# assets/slotscenes/sym-<world>-<symbol>.webp at 240 px (the cell shows a symbol at 72% of 96 px, so 69 css px, and 207 px on a 3x screen).
# The shrink runs on premultiplied pixels so the edge of a symbol takes no dark or light fringe from its transparent surround.
#
#   python3 tools/assets/slot-syms-finish.py <raw dir>
import os
import sys

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', '..', 'assets', 'slotscenes')
SIZE = 240


def main():
    raw = sys.argv[1] if len(sys.argv) > 1 else 'slot-syms-raw'
    os.makedirs(OUT, exist_ok=True)
    total = count = 0
    for name in sorted(os.listdir(raw)):
        if not name.endswith('.png'):
            continue
        im = Image.open(os.path.join(raw, name)).convert('RGBA')
        im = im.convert('RGBa').resize((SIZE, SIZE), Image.LANCZOS).convert('RGBA')
        dst = os.path.join(OUT, 'sym-' + name[:-4] + '.webp')
        im.save(dst, 'WEBP', quality=88, method=6, alpha_quality=95)
        total += os.path.getsize(dst)
        count += 1
    print(f'{count} symbols, {total // 1024} KB')


if __name__ == '__main__':
    main()
