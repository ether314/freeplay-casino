#!/usr/bin/env python3
"""The Gem Rush SPIN pill's base face at 216 px, lossless, for tall 1.1 to 1.49 density desktops (art lane, queue 429 item 1).

On a 1920 by 1080 window at 1.25x the base pill draws 173 by 92 device px (the pill is 138 CSS px wide there). Its 128 px copy drew at 1.35
times and read 35.6 dB. The 192 px copy (spin-gem-192.webp, quality 95) reads 37.9 to 38.0 dB at that box, so it is not enough either. A
lossless 216 px copy reads 50.0 to 50.1 dB at 173 px (1.25 times), and at 152 px (the 1.1 density edge) it is 1.42 times, inside the 1.5 limit.

It is made from the PNG source (assets/machine/spin-gem.png, 560 by 300) with the method of tools/assets/symbol-160-224.py: premultiplied Lanczos,
then lossless WebP (method 6). It is written only when it reads 41 dB or better at 173 px over the pill's dark ground, and never over an
existing file (the file is measured as it stands and reported as "kept (existing)").

css/scene.css uses the copy under `min-resolution: 1.1dppx` and `max-resolution: 1.49dppx` with `min-width: 901px` and `min-height: 901px`.

Usage: python3 tools/assets/spin-216.py     (run from the repo root; needs Pillow with WebP support)
"""
import io
import math
import os

from PIL import Image

MACHINE = os.path.join("assets", "machine")
SOURCE = os.path.join(MACHINE, "spin-gem.png")
OUT = os.path.join(MACHINE, "spin-gem-216.webp")
WIDTH = 216
BOX = 173  # the device width of the pill on a 1920 by 1080 window at 1.25x
GROUND = (30, 20, 40)  # the lobby's dark ground behind the pill's face
TARGET = 41.0


def scaled(im, w):
    h = max(1, round(w * im.height / im.width))
    return im.convert("RGBa").resize((w, h), Image.LANCZOS).convert("RGBA")


def over(im):
    return Image.alpha_composite(Image.new("RGBA", im.size, GROUND + (255,)), im).convert("RGB")


def psnr(a, b):
    da, db = a.tobytes(), b.tobytes()
    mse = sum((x - y) ** 2 for x, y in zip(da, db)) / len(da)
    return float("inf") if mse == 0 else 10 * math.log10(255 * 255 / mse)


def main():
    src = Image.open(SOURCE).convert("RGBA")
    existed = os.path.exists(OUT)
    if existed:
        with open(OUT, "rb") as f:
            data = f.read()
    else:
        buf = io.BytesIO()
        scaled(src, WIDTH).save(buf, "WEBP", lossless=True, method=6)
        data = buf.getvalue()
    copy = Image.open(io.BytesIO(data)).convert("RGBA")
    p = psnr(over(scaled(copy, BOX)), over(scaled(src, BOX)))
    ok = p >= TARGET
    if ok and not existed:
        with open(OUT, "wb") as f:
            f.write(data)
    status = "NOT KEPT" if not ok else ("kept (existing)" if existed else "wrote")
    print(f"{status} {OUT} ({len(data)} B): {p:.2f} dB at {BOX} px ({WIDTH / BOX:.2f} times)")
    return 0 if ok else 1


if __name__ == "__main__":
    raise SystemExit(main())
