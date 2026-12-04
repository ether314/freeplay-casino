#!/usr/bin/env python3
"""The Gem Rush Boost SPIN pill's face at 144 px, lossless, for unzoomed 1x desktops (art lane, queue 430 item 1).

On a 1920 by 1080 window at 1x the Boost pill draws 138 by 74 device px. Its 128 px copy (spin-gem-boost-128.webp, already lossless) is
stretched to 1.08 times that and reads 40.8 dB. A 144 px copy is 1.04 times the box and reads 43.2 dB there; a 160 px copy reads 48.1 dB but is 1.16
times the box and 14 KB against 12 KB, so 144 is the smallest copy that clears 41 dB with a little margin.

It is made from the PNG source (assets/machine/spin-gem-boost.png, 560 by 300) with the method of tools/assets/spin-216.py: premultiplied Lanczos,
then lossless WebP (method 6). It is written only when it reads 41 dB or better at 138 px over the pill's dark ground, and never over an
existing file (the file is measured as it stands and reported as "kept (existing)").

css/scene.css uses the copy for the Boost pill under `max-resolution: 1.09dppx`, `min-width: 901px` and `min-height: 901px` (unzoomed desktops).

Usage: python3 tools/assets/spin-boost-144.py     (run from the repo root; needs Pillow with WebP support)
"""
import io
import math
import os

from PIL import Image

MACHINE = os.path.join("assets", "machine")
SOURCE = os.path.join(MACHINE, "spin-gem-boost.png")
OUT = os.path.join(MACHINE, "spin-gem-boost-144.webp")
WIDTH = 144
BOX = 138  # the device width of the Boost pill on a 1920 by 1080 window at 1x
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
