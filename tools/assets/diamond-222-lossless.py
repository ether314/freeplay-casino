#!/usr/bin/env python3
"""diamond-222.webp, lossless, from the diamond's PNG master (art lane, queue 430 item 24).

On a 760 by 375 window at a density of 1.79 the reel draws the diamond at 222 device pixels (124 CSS px, 0.163 of the window's width). The 224 copy
drawn there is resampled by 1 percent, and the sparkle edges move by up to half a pixel: it reads 38.6 dB against the master cut to 222 px, under the
39 dB bar. The 224 copy is already lossless (VP8L), so the encoding is not the cause; the same resample is what item 14 found at 95 px. A lossless 222 copy,
cut from the master in the same pass, reads at 222 px with no second resample. js/games/slots.js adds this copy to the diamond's srcset, and gives the
sideways windows at densities 1.5 and up a `sizes` value of 0.163 of the window's width, so the browser picks the 222 copy on the 760 px window at 1.79.

The method is the house one: premultiplied Lanczos resample, then WebP lossless (method 6), as diamond-95-lossless.py. The copy is written only when it reads
41 dB or better at 222 px, and never over an existing file.

Run from the repo root (Pillow, as the other lane scripts):
    python3 tools/assets/diamond-222-lossless.py
"""
import io
import math
import os

from PIL import Image

GROUND = (30, 20, 40)  # the reel's dark ground behind the pictures
TARGET = 41.0
BOX = 222
SRC = os.path.join("assets", "symbols-3d", "diamond.png")
OUT = os.path.join("assets", "symbols-3d", "webp", "diamond-222.webp")


def over(im):
    return Image.alpha_composite(Image.new("RGBA", im.size, GROUND + (255,)), im).convert("RGB")


def scaled(im, w):
    h = max(1, round(w * im.height / im.width))
    return im.convert("RGBa").resize((w, h), Image.LANCZOS).convert("RGBA")


def psnr(a, b):
    da, db = a.tobytes(), b.tobytes()
    mse = sum((x - y) ** 2 for x, y in zip(da, db)) / len(da)
    return float("inf") if mse == 0 else 10 * math.log10(255 * 255 / mse)


def main():
    src = Image.open(SRC).convert("RGBA")
    buf = io.BytesIO()
    scaled(src, BOX).save(buf, "WEBP", lossless=True, method=6)
    data = buf.getvalue()
    copy = Image.open(io.BytesIO(data)).convert("RGBA")
    p = psnr(over(scaled(copy, BOX)), over(scaled(src, BOX)))
    ok = p >= TARGET
    if ok and os.path.exists(OUT):
        print(f"kept (existing) {OUT}: {p:.2f} dB at {BOX} px")
        return 0
    if ok:
        with open(OUT, "wb") as f:
            f.write(data)
    status = "wrote" if ok else "NOT KEPT"
    print(f"{status} {OUT} ({len(data)} B): {p:.2f} dB at {BOX} px (1.00 times)")
    return 0 if ok else 1


if __name__ == "__main__":
    raise SystemExit(main())
