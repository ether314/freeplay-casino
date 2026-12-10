#!/usr/bin/env python3
"""Lossless reel symbol copies the art lane ships (art lane, queue 573 items 102 and 115). Item 102:
  assets/symbols-3d/webp/crown-304.webp    from assets/symbols-3d/crown.png (384 px), 304 by 304
  assets/symbols-3d/webp/diamond-304.webp  from assets/symbols-3d/diamond.png (384 px), 304 by 304
They sit between the 288 copy and the 384 master for a reel box of 286 to 300 device px (a 3x phone held sideways), where the 384 master was the
only copy that read 41 dB, at 68,694 and 47,318 bytes. Each is the master resampled to its size with premultiplied Lanczos, then WebP lossless
(method 6), the recipe of tools/assets/lossless-copies-232-308.py. A file is written only when its bytes differ from the shipped copy.
Run from the repo root: python3 tools/assets/lossless-copies-304.py. Needs Pillow with WebP support.
"""
import io
import os
import sys

from PIL import Image

# queue 573 item 102: the 304 copies of the crown and the diamond; item 115: the rungs between the 288 copy and the 384 master for the other reel symbols (the crown 336, the diamond 320,
# the four gems and the bars 320; the 352 rung was cut and dropped: it saved 4 to 9 KB, under the 10 KB bar), where a tablet or a 2x laptop draws the master at 1.3 to 1.5 times its box
SIZES = {"crown": (304, 336), "diamond": (304, 320), "amethyst": (320,), "emerald": (320,), "topaz": (320,), "ruby": (320,), "bars": (320,)}
COPIES = [(os.path.join("assets", "symbols-3d", f"{n}.png"), w, os.path.join("assets", "symbols-3d", "webp", f"{n}-{w}.webp")) for n, ws in SIZES.items() for w in ws]


def copy_bytes(master, size):
    im = Image.open(master).convert("RGBA")
    small = im.convert("RGBa").resize((size, size), Image.LANCZOS).convert("RGBA")
    buf = io.BytesIO()
    small.save(buf, "WEBP", lossless=True, method=6)
    return buf.getvalue()


def main():
    changed = 0
    for master, size, path in COPIES:
        data = copy_bytes(master, size)
        same = os.path.exists(path) and open(path, "rb").read() == data
        if not same:
            changed += 1
            with open(path, "wb") as f:
                f.write(data)
        print(f"{os.path.basename(path)}: {len(data)} bytes, {'identical' if same else 'written'}")
    print(f"{changed} of {len(COPIES)} changed")
    return 0


if __name__ == "__main__":
    sys.exit(main())
