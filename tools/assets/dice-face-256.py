#!/usr/bin/env python3
"""The play dice's faces at 256 px for 2x phones (art lane, round 184, item HK).

The play screens draw each rolled face (js/dice-faces.js, assets/dice/face-N.webp) in a `.ck-die` box about 220 device px wide on a 320 by
568 phone at 2x. The 384 px copies are 1.75 times that, and a dice page loads all six: about 46 KB. This writes face-N-256.webp for N = 1
to 6, from the PNG sources (face-N.png), at 256 px, WebP quality 85 (method 6). Measured at 220 device px against the PNG source scaled
the same way, over the dice's dark ground: the worst face is 42.5 dB (the bar is 39 dB), and the six files total 31 KB (quality 90: 37 KB,
quality 80: 28 KB but 41.3 dB). The 3x phones keep the 384 px copies (330 device px, 1.16 times them).

Usage: python3 tools/assets/dice-face-256.py     (run from the repo root; needs Pillow with WebP support)
"""
import math
import os

from PIL import Image

DICE = os.path.join("assets", "dice")
PX = 256
QUALITY = 85
DRAWN = 220  # device px on a 320 by 568 phone at 2x
GROUND = (30, 20, 40)  # the play screen's dark ground behind a die
BAR = 39.0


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
    total = 0
    for n in range(1, 7):
        source = Image.open(os.path.join(DICE, f"face-{n}.png")).convert("RGBA")
        out = os.path.join(DICE, f"face-{n}-{PX}.webp")
        scaled(source, PX).save(out, "WEBP", quality=QUALITY, method=6)
        copy = Image.open(out).convert("RGBA")
        p = psnr(over(scaled(source, DRAWN)), over(scaled(copy, DRAWN)))
        total += os.path.getsize(out)
        if p < BAR:
            failed.append(f"face-{n}")
        print(f"wrote {out} ({os.path.getsize(out)} bytes): {p:.2f} dB at {DRAWN} device px {'ok' if p >= BAR else 'UNDER'}")
    print(f"six faces at {PX} px: {total} bytes")
    return 1 if failed else 0


if __name__ == "__main__":
    raise SystemExit(main())
