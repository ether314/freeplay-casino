#!/usr/bin/env python3
"""The blackjack card copy at 272 px wide, assets/machine/blackjack-card-272-q95.webp (art lane, queue 1181), written from the 440 by 584
source assets/machine/blackjack-card.png: premultiplied Lanczos to 272 by 358, WebP at quality 95 (method 6). It is lossy and weighs
23,892 bytes; it is written only when its bytes differ from the shipped copy. Run from the repo root:
  python3 tools/assets/blackjack-card-272-q95.py
Needs Pillow with WebP support.
"""
import io
import os
import sys

from PIL import Image

SOURCE = os.path.join("assets", "machine", "blackjack-card.png")
OUT = os.path.join("assets", "machine", "blackjack-card-272-q95.webp")
SIZE = (272, 358)
QUALITY = 95


def main():
    im = Image.open(SOURCE).convert("RGBA")
    small = im.convert("RGBa").resize(SIZE, Image.LANCZOS).convert("RGBA")
    buf = io.BytesIO()
    small.save(buf, "WEBP", quality=QUALITY, method=6)
    data = buf.getvalue()
    same = os.path.exists(OUT) and open(OUT, "rb").read() == data
    if not same:
        with open(OUT, "wb") as f:
            f.write(data)
    print(f"{os.path.basename(OUT)}: {len(data)} bytes, {'identical' if same else 'written'}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
