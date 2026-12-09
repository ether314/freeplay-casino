#!/usr/bin/env python3
"""The five 234 px strip copies of the Gem Rush symbols (amethyst, crown, topaz, emerald, ruby), written from their 384 px PNG masters
(art lane, queue 1176). Each copy is the master resampled to 234 by 234 px, premultiplied Lanczos, then WebP lossless (method 6).

The file is written only when its bytes differ from the shipped copy; each file's byte size is printed, so the result can be checked
against docs/lanes/art.md (queue 1088's list). Run from the repo root:  python3 tools/assets/symbol-234-lossless.py
Needs Pillow with WebP support.
"""
import io
import os
import sys

from PIL import Image

SYMBOLS = ["amethyst", "crown", "topaz", "emerald", "ruby"]
SIZE = 234
ROOT = os.path.join("assets", "symbols-3d")
OUT = os.path.join(ROOT, "webp")


def copy_bytes(name):
    master = Image.open(os.path.join(ROOT, f"{name}.png")).convert("RGBA")
    small = master.convert("RGBa").resize((SIZE, SIZE), Image.LANCZOS).convert("RGBA")
    buf = io.BytesIO()
    small.save(buf, "WEBP", lossless=True, method=6)
    return buf.getvalue()


def main():
    changed = 0
    for name in SYMBOLS:
        data = copy_bytes(name)
        path = os.path.join(OUT, f"{name}-{SIZE}.webp")
        same = os.path.exists(path) and open(path, "rb").read() == data
        if not same:
            changed += 1
            with open(path, "wb") as f:
                f.write(data)
        print(f"{name}-{SIZE}.webp: {len(data)} bytes, {'identical' if same else 'written'}")
    print(f"{changed} of {len(SYMBOLS)} changed")
    return 0


if __name__ == "__main__":
    sys.exit(main())
