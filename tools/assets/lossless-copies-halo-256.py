#!/usr/bin/env python3
"""Lossless 256 px copies of five Gem Rush halos (art lane, queue 573 item 120). Each halo is drawn as the 384 master at 180 to 256 device px on a sideways phone at 3x
and on a 1x or 2x laptop, where the next copy down is the 128 and the next up is the lossless 288 (80,488 bytes for the crown, as big as the master). A 256 copy is the
master resampled to 256 with premultiplied Lanczos, then WebP lossless (method 6), the recipe of tools/assets/lossless-copies-304.py. Against the master resized to the
drawn box it reads 41.3 dB or better at every box from 100 to 252 px (only 254 px, 1.01 times, reads 40.9 to 41.3), and 48 to 54 KB against 65 to 80 KB for the master:
  crown-halo-256, amethyst-halo-256, emerald-halo-256, ruby-halo-256, topaz-halo-256 under assets/symbols-3d/webp/
The bars halo, the star burst, the diamond halo and the seven halo have no 256 copy: their masters are 42.6, 42.3, 19.4 and 14.8 KB, and a lossless 256 is as big or bigger.
A file is written only when its bytes differ from the shipped copy. Run from the repo root: python3 tools/assets/lossless-copies-halo-256.py. Needs Pillow with WebP support.
"""
import io
import os
import sys

from PIL import Image

HALOS = ["crown-halo", "amethyst-halo", "emerald-halo", "ruby-halo", "topaz-halo"]
DIR = os.path.join("assets", "symbols-3d", "webp")


def copy_bytes(master, size):
    im = Image.open(master).convert("RGBA")
    small = im.convert("RGBa").resize((size, size), Image.LANCZOS).convert("RGBA")
    buf = io.BytesIO()
    small.save(buf, "WEBP", lossless=True, method=6)
    return buf.getvalue()


def main():
    changed = 0
    for n in HALOS:
        path = os.path.join(DIR, f"{n}-256.webp")
        data = copy_bytes(os.path.join(DIR, f"{n}.webp"), 256)
        same = os.path.exists(path) and open(path, "rb").read() == data
        if not same:
            changed += 1
            with open(path, "wb") as f:
                f.write(data)
        print(f"{os.path.basename(path)}: {len(data)} bytes, {'identical' if same else 'written'}")
    print(f"{changed} of {len(HALOS)} changed")
    return 0


if __name__ == "__main__":
    sys.exit(main())
