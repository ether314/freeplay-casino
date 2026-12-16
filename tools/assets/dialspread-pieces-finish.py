#!/usr/bin/env python3
"""Join the rendered Dial Spread pictures into the two sheets the page loads (art lane, 2026-12-15, queue item 16).

    python3 tools/assets/dialspread-pieces-finish.py DIR

DIR holds the PNGs of tools/assets/dialspread-pieces.py: dial-{empty,rolling,settled}.png and key-{idle,span,lit}.png. Each family becomes one sheet of three pictures side
by side, so a state change in the game moves background-position and never waits on a new file: assets/dialspread/dials.webp (3 pictures of 152 by 184, the 76 by 92 px
dial at 2x) and keys.webp (3 pictures of 66 by 68, the 33 by 34 px key at 2x). css/dialspreadskin.css picks the picture with background-position 0%, 50% and 100%.
"""
import os
import sys

from PIL import Image

FAMILIES = [
    ('dials', ['dial-empty', 'dial-rolling', 'dial-settled'], (152, 184)),
    ('keys', ['key-idle', 'key-span', 'key-lit'], (66, 68)),
]


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    src = sys.argv[1]
    os.makedirs(os.path.join('assets', 'dialspread'), exist_ok=True)
    for name, parts, (w, h) in FAMILIES:
        sheet = Image.new('RGBA', (w * len(parts), h), (0, 0, 0, 0))
        for i, p in enumerate(parts):
            im = Image.open(os.path.join(src, p + '.png')).convert('RGBA').resize((w, h), Image.LANCZOS)
            sheet.paste(im, (i * w, 0))
        out = os.path.join('assets', 'dialspread', name + '.webp')
        sheet.save(out, 'WEBP', quality=80, alpha_quality=88, method=6)
        print(out, sheet.size, os.path.getsize(out), 'bytes')


if __name__ == '__main__':
    main()
