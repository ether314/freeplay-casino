#!/usr/bin/env python3
"""The Hold and Win coin face at 256 px for tablets at 2x (art lane, round 185, item IL).

A tablet at 2x draws the coin about 213 device px wide (768 by 1024 at 2x). The 2x candidate of the coin's image-set is the 192 px copy,
which is 0.90 times that: it passes the ratio but measures 38.3 dB at the drawn size, under the 39 dB bar. This writes
hw-coin-face-256.webp from the 384 px face (hw-coin-face.webp), WebP at quality 84 (method 6), Lanczos, premultiplied. The coin draws 125 to
250 device px on the tablets this copy serves (481 to 1024 CSS px wide at 2x, measured on a forced board, round 217, item MK). Below 1.5 times
the bar applies, from 171 px up to 250 px: quality 84 holds 41.0, 40.3 and 39.4 dB at 171, 213 and 250 px, for 9.1 KB (the 384 face is
12.7 KB). Quality 90 held 42.1 dB at 213 px for 11.4 KB; quality 82 holds only 39.06 dB at 250 px and quality 80 falls to 38.8 dB at 240 px,
so 84 is the lowest with a margin. css/app.css uses it for tablet widths at 2x (min-width 481px, max-width 1024px).

Usage: python3 tools/assets/hw-coin-face-256.py     (run from the repo root; needs Pillow with WebP support)
"""
import math
import os

from PIL import Image

MACHINE = os.path.join("assets", "machine")
SOURCE = os.path.join(MACHINE, "hw-coin-face.webp")
OUT = os.path.join(MACHINE, "hw-coin-face-256.webp")
QUALITY = 84
DRAWN = (171, 213, 250)  # device px where the bar applies: the coin's ratio is 1.5 to 1.02 times the copy from 171 to 250 px (above 1.5 is bytes only)
GROUND = (30, 20, 40)  # the Hold and Win cell's dark ground
BAR = 39.0


def scaled(im, width):
    height = max(1, round(width * im.height / im.width))
    return im.convert("RGBa").resize((width, height), Image.LANCZOS).convert("RGBA")


def over_ground(im):
    bg = Image.new("RGBA", im.size, GROUND + (255,))
    return Image.alpha_composite(bg, im).convert("RGB")


def psnr(a, b):
    da, db = a.tobytes(), b.tobytes()
    mse = sum((x - y) ** 2 for x, y in zip(da, db)) / len(da)
    return float("inf") if mse == 0 else 10 * math.log10(255 * 255 / mse)


def main():
    source = Image.open(SOURCE).convert("RGBA")
    scaled(source, 256).save(OUT, "WEBP", quality=QUALITY, method=6)
    copy = Image.open(OUT).convert("RGBA")
    ps = [psnr(over_ground(scaled(source, d)), over_ground(scaled(copy, d))) for d in DRAWN]
    ok = all(p >= BAR for p in ps)
    detail = ", ".join(f"{p:.2f} dB at {d} px" for p, d in zip(ps, DRAWN))
    print(f"wrote {OUT} ({os.path.getsize(OUT)} bytes): {detail} {'ok' if ok else 'UNDER'}")
    return 0 if ok else 1


if __name__ == "__main__":
    raise SystemExit(main())
