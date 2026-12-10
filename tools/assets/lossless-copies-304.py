#!/usr/bin/env python3
"""Two lossless copies the art lane ships (art lane, queue 573 item 102):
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

COPIES = [(os.path.join("assets", "symbols-3d", f"{n}.png"), 304, os.path.join("assets", "symbols-3d", "webp", f"{n}-304.webp")) for n in ("crown", "diamond")]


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
