#!/usr/bin/env python3
"""WebP copies of the dice backdrop (art lane, manager decision 2026-12-09), from the Blender renders of tools/assets/dice-backdrop.py:
  assets/bg-dice-1280.webp  from assets/dice/bg-dice-1280.png  (1280 by 800, the 1x screen)
  assets/bg-dice-2560.webp  from assets/dice/bg-dice-2560.png  (2560 by 1600, the 2x screen)
Quality 90 (method 6): the velvet's gradients and the gold glow take it well; each copy is printed with its byte size.
Run from the repo root:  python3 tools/assets/dice-backdrop-webp.py   (needs Pillow with WebP support)
"""
import os
import sys

from PIL import Image

PAIRS = [
    (os.path.join("assets", "dice", "bg-dice-1280.png"), os.path.join("assets", "bg-dice-1280.webp")),
    (os.path.join("assets", "dice", "bg-dice-2560.png"), os.path.join("assets", "bg-dice-2560.webp")),
]
QUALITY = 90


def main():
    for src, out in PAIRS:
        im = Image.open(src).convert("RGB")
        im.save(out, "WEBP", quality=QUALITY, method=6)
        print(f"{os.path.basename(out)}: {os.path.getsize(out)} bytes ({im.size[0]} by {im.size[1]})")
    return 0


if __name__ == "__main__":
    sys.exit(main())
