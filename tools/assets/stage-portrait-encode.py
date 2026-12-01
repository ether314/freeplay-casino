#!/usr/bin/env python3
"""The Gem Rush portrait stage backdrop, encoded from its PNG at quality 89 (art lane, round 221, item OP).

The phones draw the stage at 984 to 1140 device px (3x, 360 to 412 CSS px wide), and the 780 px copy is 0.68 to 0.79 times that, so it needs
the PSNR bar. `stage-recode.py` (round 78, item T78-B) re-encoded the copy from itself at quality 88 to save 19 KB, which measured 38.7 dB
against the PNG render at 984 and 1140 px (under the 39 dB bar). Encoding from the PNG avoids the second encode: quality 89 holds 39.7 dB
at both sizes for 72.2 KB, against 60.6 KB now (quality 92 holds 40.6 dB for 99 KB, quality 95 41.4 dB for 141 KB).

This writes `stage-gem-portrait.webp` from `stage-gem-portrait.png` (the lane's source), WebP at quality 89 (method 6), and writes the file only
when it holds 39 dB at 984 and 1140 device px against the PNG scaled the same way, over the Gem Rush stage's dark ground, and weighs no more
than 73 KB. It prints each size's PSNR and the bytes.

Usage: python3 tools/assets/stage-portrait-encode.py     (run from the repo root; needs Pillow with WebP support)
"""
import io
import math
import os

from PIL import Image

MACHINE = os.path.join("assets", "machine")
PNG = os.path.join(MACHINE, "stage-gem-portrait.png")
OUT = os.path.join(MACHINE, "stage-gem-portrait.webp")
QUALITY = 89
DRAWN = (984, 1140)  # the portrait stage's device widths on the 360 and 412 phones at 3x (round 220, OK and ON)
BAR = 39.0
MAX_BYTES = 73 * 1024
GROUND = (30, 20, 40)  # the Gem Rush stage's dark ground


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
    source = Image.open(PNG).convert("RGBA")
    buf = io.BytesIO()
    source.save(buf, "WEBP", quality=QUALITY, method=6)
    copy = Image.open(io.BytesIO(buf.getvalue())).convert("RGBA")
    ps = [psnr(over_ground(scaled(copy, d)), over_ground(scaled(source, d))) for d in DRAWN]
    size = len(buf.getvalue())
    ok = all(p >= BAR for p in ps) and size <= MAX_BYTES
    detail = ", ".join(f"{p:.2f} dB at {d} px" for p, d in zip(ps, DRAWN))
    if ok:
        with open(OUT, "wb") as f:
            f.write(buf.getvalue())
    print(f"{'wrote' if ok else 'NOT KEPT'} {OUT} ({size} bytes, quality {QUALITY}): {detail} {'ok' if ok else 'UNDER'}")
    return 0 if ok else 1


if __name__ == "__main__":
    raise SystemExit(main())
