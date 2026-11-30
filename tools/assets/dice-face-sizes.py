#!/usr/bin/env python3
"""The play dice's faces at 192 px, for a dice box on a 3x phone (art lane, round 185, item IJ).

The Chuck-a-Luck dice boxes (`.ck-dice .ck-die`) are 60 CSS px on a phone and 110 on a desktop or tablet (css/app.css, css/chuckaluck.css).
At 2x a phone box is 120 device px, at 3x 180, and a desktop box at 2x is 220 and at 1x 110. js/dice-faces.js picks the copy by the box's own
device width: 192 px up to 200 device px (a phone at 3x), 256 px up to 260 (face-N-256.webp, tools/assets/dice-face-256.py: every 2x box and
the 1x desktop box), and 384 px above. A 128 px copy was not usable: at quality 92 it measures 38.4 dB at 110 to 120 device px, and lossless it is
42 KB for six (bigger than the 256 set).
This writes face-N-192.webp for N = 1 to 6, from the PNG sources, at WebP quality 90 (method 6): 40.8 dB at 180 device px (bar 39), 26 KB for
the six (quality 85 is 22 KB and 39.6 dB, too close to the bar). The worst face is printed.

Usage: python3 tools/assets/dice-face-sizes.py     (run from the repo root; needs Pillow with WebP support)
"""
import math
import os

from PIL import Image

DICE = os.path.join("assets", "dice")
QUALITY = 90
GROUND = (30, 20, 40)  # the play screen's dark ground behind a die
BAR = 39.0
# (copy px, the device widths of the boxes it serves)
PLAN = [(192, (180,))]


def scaled(im, width):
    height = max(1, round(width * im.height / im.width))
    return im.convert("RGBa").resize((width, height), Image.LANCZOS).convert("RGBA")


def over(im):
    bg = Image.new("RGBA", im.size, GROUND + (255,))
    return Image.alpha_composite(bg, im).convert("RGB")


def psnr(a, b):
    da, db = a.tobytes(), b.tobytes()
    mse = sum((x - y) ** 2 for x, y in zip(da, db)) / len(da)
    return float("inf") if mse == 0 else 10 * math.log10(255 * 255 / mse)


def main():
    failed = []
    for px, boxes in PLAN:
        for n in range(1, 7):
            source = Image.open(os.path.join(DICE, f"face-{n}.png")).convert("RGBA")
            out = os.path.join(DICE, f"face-{n}-{px}.webp")
            scaled(source, px).save(out, "WEBP", quality=QUALITY, method=6)
            copy = Image.open(out).convert("RGBA")
            for box in boxes:
                p = psnr(over(scaled(source, box)), over(scaled(copy, box)))
                if p < BAR:
                    failed.append(f"face-{n}-{px} at {box}")
                print(f"wrote {out} ({os.path.getsize(out)} bytes): {p:.2f} dB at {box} device px {'ok' if p >= BAR else 'UNDER'}")
    if failed:
        print("under the bar: " + ", ".join(failed))
    return 1 if failed else 0


if __name__ == "__main__":
    raise SystemExit(main())
