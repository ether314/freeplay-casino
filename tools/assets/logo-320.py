#!/usr/bin/env python3
"""The Gem Rush logo's copy for 1x screens (art lane, round 199, item GX).

The logo (`.machine-gem-rush .logo`) draws at 134 device px on a 1x desktop and 172 on the 568 by 320 window at 1x. The 480 px copy it took
measured 46.0 and 43.9 dB there, far over the bar, and 21 KB. This writes logo-gem-rush-320.webp from the render (logo-gem-rush.png, 1024 by 256)
at WebP quality 92 (method 6), Lanczos, premultiplied, and measures it at both widths against the render scaled the same way, over the dark
ground. The 256 px copy measured 38.9 dB at 172 px and 288 px 39.9 dB; 320 px is 42.3 and 40.3 dB, for 11.9 KB. The file is written only when both
pass 39 dB. css/scene.css takes it as the logo's 1x candidate; the 2x candidate (480 px, 1.40 times at 343 px) is unchanged.

Usage: python3 tools/assets/logo-320.py     (run from the repo root; needs Pillow with WebP support)
"""
import io
import math
import os
import sys

from PIL import Image

MACHINE = os.path.join("assets", "machine")
SOURCE = os.path.join(MACHINE, "logo-gem-rush.png")
OUT = os.path.join(MACHINE, "logo-gem-rush-320.webp")
WIDTH = 320
QUALITY = 92
MEASURE = (134, 172)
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
    print(f"logo-gem-rush-320.webp: {len(data)} bytes, " + ", ".join(f"{d} px {v:.2f} dB" for d, v in zip(MEASURE, values))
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
