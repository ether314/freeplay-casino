#!/usr/bin/env python3
"""diamond-95.webp, lossless, from the diamond's PNG master (art lane, queue 430 item 14).

On a 1280 by 720 window at 1x the reel draws the diamond at 95 device pixels. The 96 copy drawn there is resampled by about 1 percent, and the
sparkle edges move by up to half a pixel: it reads 35.3 dB against the master cut to 95 px, under the 39 dB bar. A lossless 95 px copy, cut from
the master in the same pass, reads 67.3 dB at that box (the same method, so there is no second resample). At 88 px the 95 copy reads 39.1 dB and the
96 copy 39.5 dB, so the one-pixel step does not cost the boxes around it. js/games/slots.js adds this copy to the diamond's srcset, ahead of the 96 copy.

The method is the house one: premultiplied Lanczos resample, then WebP lossless (method 6), as symbol-160-224.py. The copy is written only when it reads
41 dB or better at 95 px, and never over an existing file.

Run from the repo root (Pillow, as the other lane scripts):
    python3 tools/assets/diamond-95-lossless.py
"""
import io
import math
import os

from PIL import Image

GROUND = (30, 20, 40)  # the reel's dark ground behind the pictures
TARGET = 41.0
BOX = 95
SRC = os.path.join("assets", "symbols-3d", "diamond.png")
OUT = os.path.join("assets", "symbols-3d", "webp", "diamond-95.webp")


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
