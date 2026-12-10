#!/usr/bin/env python3
"""WebP copies of the vault backdrop (art lane, manager decision 2026-12-09), from the Blender renders of tools/assets/vault-backdrop.py:
  assets/bg-vault-1200.webp  from assets/vault/bg-vault-1200.png  (1200 by 800, the 1x felt)
  assets/bg-vault-2400.webp  from assets/vault/bg-vault-2400.png  (2400 by 1600, the 2x felt)
Quality 90 (method 6). Run from the repo root: python3 tools/assets/vault-backdrop-webp.py   (needs Pillow with WebP support)
"""
import os
import sys

from PIL import Image

PAIRS = [
    (os.path.join("assets", "vault", "bg-vault-1200.png"), os.path.join("assets", "bg-vault-1200.webp")),
    (os.path.join("assets", "vault", "bg-vault-2400.png"), os.path.join("assets", "bg-vault-2400.webp")),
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
