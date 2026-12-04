#!/usr/bin/env python3
"""stage-gem-1056-q98.webp, the stage backdrop for sideways windows 601 to 720 px wide at densities 1.25 to 1.49 (art lane, queue 430 item 20).

At 667 by 375 at 1.25x the stage element is 627 by 870 CSS px, and `cover` scales the 2:1 picture to the box height: 1088 device px tall and
1740 wide. The 800 copy is stretched 2.2 times and reads 34.5 dB against stage-gem.png (`machine-draws.cjs`). The lossless 1176 copy reads 48.3 dB,
but it is 818 KB, and `picture-sizes.cjs` flags it at 601 and 667 wide at 1.25x (1.5 times the element's width is 1059 px at 601). lossy q95 at
1056 reads 40.9 dB (under the 41 bar), and q98 reads 41.3 dB at every cover box from 601 to 720 px at 1.25x to 1.49x, at 99 KB.

The copy is cut from the PNG master with Lanczos and encoded as lossy WebP at quality 98 (method 6). It is written only if it does not exist.

Run from the repo root (Pillow, as the other lane scripts):
    python3 tools/assets/stage-gem-1056-q98.py
"""
import io
import os

from PIL import Image

SRC = os.path.join("assets", "machine", "stage-gem.png")
OUT = os.path.join("assets", "machine", "stage-gem-1056-q98.webp")
SIZE = (1056, 660)
QUALITY = 98


def main():
    if os.path.exists(OUT):
        print(f"kept (existing) {OUT}")
        return 0
    im = Image.open(SRC).convert("RGB").resize(SIZE, Image.LANCZOS)
    buf = io.BytesIO()
    im.save(buf, "WEBP", quality=QUALITY, method=6)
    with open(OUT, "wb") as f:
        f.write(buf.getvalue())
    print(f"wrote {OUT} ({len(buf.getvalue())} B, {SIZE[0]} by {SIZE[1]}, quality {QUALITY})")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
