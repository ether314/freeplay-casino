#!/usr/bin/env python3
"""The lobby's symbol pictures on 1x screens, at the device sizes they are drawn at (art lane, round 189, item KO).

js/lobby.js sym3() draws each Gem Rush symbol from its `-144` copy on a 1x screen (the browser's choice for a 130 px `sizes`), and the lobby's
1x tiles draw them at 107 to 129 device px. The lane's bar is 39 dB at the drawn size, against the 384 px source (assets/symbols-3d/<name>.png),
over the lobby's dark ground. The four symbols under the bar at 144 px (crown, coin, ruby, emerald) take their `-192` copy at 1x, which is what
js/lobby.js SHARP_AT_1X does. This prints the PSNR of the copy each symbol takes at 1x, for the 144 px and the 192 px copies, and exits 1 when
the copy the lobby takes is under the bar at any of the sizes. Diamond and seven pass at 144 px and keep it.

Usage: python3 tools/assets/sym-1x-psnr.py     (run from the repo root; needs Pillow)
"""
import math
import sys

from PIL import Image

GROUND = (30, 20, 40)  # the lobby's dark ground behind the symbols
BAR = 39.0
DRAWN = (107, 116, 129)  # device px of the 1x lobby tiles' symbols
SHARP = {"crown", "coin", "ruby", "emerald"}  # the lobby takes the 192 px copy at 1x
SYMBOLS = ["crown", "coin", "ruby", "emerald", "diamond", "seven"]


def over(im):
    bg = Image.new("RGBA", im.size, GROUND + (255,))
    return Image.alpha_composite(bg, im).convert("RGB")


def scaled(im, w):
    h = max(1, round(w * im.height / im.width))
    return im.convert("RGBa").resize((w, h), Image.LANCZOS).convert("RGBA")


def psnr(a, b):
    da, db = a.tobytes(), b.tobytes()
    mse = sum((x - y) ** 2 for x, y in zip(da, db)) / len(da)
    return float("inf") if mse == 0 else 10 * math.log10(255 * 255 / mse)


def main():
    failed = False
    for name in SYMBOLS:
        src = Image.open(f"assets/symbols-3d/{name}.png").convert("RGBA")
        copy = "192" if name in SHARP else "144"
        cp = Image.open(f"assets/symbols-3d/webp/{name}-{copy}.webp").convert("RGBA")
        cp144 = Image.open(f"assets/symbols-3d/webp/{name}-144.webp").convert("RGBA")
        vals = [psnr(over(scaled(src, d)), over(scaled(cp, d))) for d in DRAWN]
        at144 = [psnr(over(scaled(src, d)), over(scaled(cp144, d))) for d in DRAWN]
        ok = min(vals) >= BAR
        failed = failed or not ok
        print(f"{name:8s} 1x takes the {copy} px copy: {min(vals):.1f} dB worst at {DRAWN[0]} to {DRAWN[-1]} device px "
              f"(144 px would be {min(at144):.1f} dB)  {'ok' if ok else 'UNDER'}")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
