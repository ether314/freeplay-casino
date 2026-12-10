#!/usr/bin/env python3
"""WebP copies of the breaker backdrop (art lane, manager decision 2026-12-09), from the Blender renders of tools/assets/breaker-backdrop.py:
  assets/bg-breaker-720.webp  from assets/breaker/bg-breaker-720.png  (720 by 1080, the 1x felt)
  assets/bg-breaker-1440.webp  from assets/breaker/bg-breaker-1440.png  (1440 by 2160, the 2x felt)
Quality 90 (method 6). Run from the repo root: python3 tools/assets/breaker-backdrop-webp.py   (needs Pillow with WebP support)
"""
import os
import sys

from PIL import Image

PAIRS = [
    (os.path.join("assets", "breaker", "bg-breaker-720.png"), os.path.join("assets", "bg-breaker-720.webp")),
    (os.path.join("assets", "breaker", "bg-breaker-1440.png"), os.path.join("assets", "bg-breaker-1440.webp")),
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
