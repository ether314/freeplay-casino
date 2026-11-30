#!/usr/bin/env python3
"""The Hold and Win coin's face at 144 px, for 1x windows under 500 px high (art lane, round 198, item GV).

A sideways phone at 1x (844 by 390) draws the coin 118 device px wide, and the 128 px face the 1x candidate takes measured 38.9 dB there (under
the 39 dB bar). The short 568 by 320 window at 1x draws it at 76 px, where the same face measures 41.3 dB. This writes hw-coin-face-144.webp from
the 384 px face (hw-coin-face.webp, the page's master) at WebP quality 92 (method 6), Lanczos, premultiplied, and measures it at 118 and 76 device px
against the master scaled the same way, over the Hold and Win cell's dark ground. It writes the file only when both pass 39 dB (fresh: 40.1 dB at
118 px and 42.2 dB at 76 px, 6.0 KB against 4.8 KB for the 128 px face). css/app.css uses it at 1x under 500 px high; the 1x desktop keeps 128 px.

Usage: python3 tools/assets/hw-coin-face-144.py     (run from the repo root; needs Pillow with WebP support)
"""
import io
import math
import os
import sys

from PIL import Image

MACHINE = os.path.join("assets", "machine")
SOURCE = os.path.join(MACHINE, "hw-coin-face.webp")
OUT = os.path.join(MACHINE, "hw-coin-face-144.webp")
WIDTH = 144
QUALITY = 92
MEASURE = (118, 76)
GROUND = (30, 20, 40)
BAR = 39.0


def scaled(im, w):
    h = max(1, round(w * im.height / im.width))
    return im.convert("RGBa").resize((w, h), Image.LANCZOS).convert("RGBA")


def over(im):
    bg = Image.new("RGBA", im.size, GROUND + (255,))
    return Image.alpha_composite(bg, im).convert("RGB")


def psnr(a, b):
    da, db = a.tobytes(), b.tobytes()
    mse = sum((x - y) ** 2 for x, y in zip(da, db)) / len(da)
    return float("inf") if mse == 0 else 10 * math.log10(255 * 255 / mse)


def main():
    source = Image.open(SOURCE).convert("RGBA")
    buf = io.BytesIO()
    scaled(source, WIDTH).save(buf, "WEBP", quality=QUALITY, method=6)
    data = buf.getvalue()
    buf.seek(0)
    copy = Image.open(buf).convert("RGBA")
    values = [psnr(over(scaled(source, d)), over(scaled(copy, d))) for d in MEASURE]
    ok = min(values) >= BAR
    print(f"hw-coin-face-144.webp: {len(data)} bytes, " + ", ".join(f"{d} px {v:.2f} dB" for d, v in zip(MEASURE, values))
          + f" {'ok' if ok else 'UNDER'}")
    if not ok:
        print("not written: under the bar")
        return 1
    with open(OUT, "wb") as fh:
        fh.write(data)
    print("written")
    return 0


if __name__ == "__main__":
    sys.exit(main())
