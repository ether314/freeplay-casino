#!/usr/bin/env python3
"""Two lossless copies the art lane ships (art lane, queue 1179):
  assets/symbols-3d/webp/crown-232.webp     from assets/symbols-3d/crown.png (384 px), 232 by 232
  assets/machine/tile-gem-rush-308.webp     from assets/machine/tile-gem-rush.png (576 px), 308 by 308
Each is the master resampled to its size with premultiplied Lanczos, then WebP lossless (method 6). A file is written only when its bytes
differ from the shipped copy; each size is printed. Run from the repo root: python3 tools/assets/lossless-copies-232-308.py
Needs Pillow with WebP support. The 234 strip copies are in tools/assets/symbol-234-lossless.py.
"""
import io
import os
import sys

from PIL import Image

COPIES = [
    (os.path.join("assets", "symbols-3d", "crown.png"), 232, os.path.join("assets", "symbols-3d", "webp", "crown-232.webp")),
    (os.path.join("assets", "machine", "tile-gem-rush.png"), 308, os.path.join("assets", "machine", "tile-gem-rush-308.webp")),
]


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
