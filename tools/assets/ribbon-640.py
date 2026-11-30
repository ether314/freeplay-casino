#!/usr/bin/env python3
"""The big-win ribbon at 640 px for 2x phones (art lane, round 184, item HJ).

The banner's ribbon (css/app.css, `.bw-inner::before`) is drawn about 621 device px wide on a phone at 2x, and the 2x candidate is
ribbon-1280.webp (9 KB), 2.06 times that. This writes ribbon-640.webp from the source picture (ribbon.png), WebP at quality 95, Lanczos,
premultiplied (as the other lane copies). Measured at 621 device px: 41.0 dB against the source at that size (the bar is 39 dB), and the
1280 copy in use measures 46.1 dB. The file is 4.2 KB, so a 2x phone saves about 5 KB per big win. The 3x phones keep the 1280 copy (1.37
times their ribbon). Lossless would be 34 KB and is not needed.

Usage: python3 tools/assets/ribbon-640.py     (run from the repo root; needs Pillow with WebP support)
"""
import math
import os
import sys

from PIL import Image

MACHINE = os.path.join("assets", "machine")
SOURCE = os.path.join(MACHINE, "ribbon.png")
OUT = os.path.join(MACHINE, "ribbon-640.webp")
DRAWN = 621  # device px of the ribbon on a 2x phone
BAR = 39.0


def scaled(im, width):
    height = max(1, round(width * im.height / im.width))
    return im.convert("RGBa").resize((width, height), Image.LANCZOS).convert("RGBA")


GROUND = (30, 20, 40)  # the dark ground the banner sits over, as the other copies are measured


def over(im):
    bg = Image.new("RGBA", im.size, GROUND + (255,))
    return Image.alpha_composite(bg, im).convert("RGB")


def psnr(a, b):
    da, db = a.tobytes(), b.tobytes()
    mse = sum((x - y) ** 2 for x, y in zip(da, db)) / len(da)
    return float("inf") if mse == 0 else 10 * math.log10(255 * 255 / mse)


def main():
    # --psnr FILE PX: one reading, "PSNR <dB>": the ribbon copy FILE (in assets/machine/) at PX device px, against the 2240 px copy at that size
    if "--psnr" in sys.argv:
        name = sys.argv[sys.argv.index("--psnr") + 1]
        px = int(sys.argv[sys.argv.index("--psnr") + 2])
        reference = Image.open(os.path.join(MACHINE, "ribbon-2240.webp")).convert("RGBA")
        copy = Image.open(os.path.join(MACHINE, name)).convert("RGBA")
        print(f"PSNR {psnr(over(scaled(reference, px)), over(scaled(copy, px))):.2f}")
        return 0
    source = Image.open(SOURCE).convert("RGBA")
    scaled(source, 640).save(OUT, "WEBP", quality=95, method=6)
    copy = Image.open(OUT).convert("RGBA")
    p = psnr(over(scaled(source, DRAWN)), over(scaled(copy, DRAWN)))
    print(f"wrote {OUT} ({os.path.getsize(OUT)} bytes): {p:.2f} dB at {DRAWN} device px {'ok' if p >= BAR else 'UNDER'}")
    return 0 if p >= BAR else 1


if __name__ == "__main__":
    raise SystemExit(main())
