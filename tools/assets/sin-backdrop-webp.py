#!/usr/bin/env python3
"""WebP copies of the seven sin backdrops (art lane, manager decision 2026-12-09), from the Blender renders of
tools/assets/sin-backdrop.py: for each of pride, greed, wrath, envy, sloth, gluttony and lust, the 1x file
assets/bg-sin-<name>-1200.webp (from assets/sin-backdrops/bg-sin-<name>-1200.png) and the 2x file
assets/bg-sin-<name>-2400.webp (from assets/sin-backdrops/bg-sin-<name>-2400.png). Quality 90 (method 6).
Run from the repo root: python3 tools/assets/sin-backdrop-webp.py   (needs Pillow with WebP support)
"""
import os
import sys

from PIL import Image

NAMES = ["pride", "greed", "wrath", "envy", "sloth", "gluttony", "lust"]
QUALITY = 90


def main():
    for name in NAMES:
        for size in (1200, 2400):
            src = os.path.join("assets", "sin-backdrops", f"bg-sin-{name}-{size}.png")
            out = os.path.join("assets", f"bg-sin-{name}-{size}.webp")
            im = Image.open(src).convert("RGB")
            im.save(out, "WEBP", quality=QUALITY, method=6)
            print(f"{os.path.basename(out)}: {os.path.getsize(out)} bytes ({im.size[0]} by {im.size[1]})")
    return 0


if __name__ == "__main__":
    sys.exit(main())
