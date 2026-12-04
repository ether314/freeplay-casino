#!/usr/bin/env python3
"""The Gem Rush big-win banner's crest copies, against their origins at the widths they are drawn at (art lane, round 192, item EQ).

The banner's crest (`.bw.gem-tier .bw-inner::after`, css/scene.css) is drawn at 422 device px on a 3x phone, 340 at 2x and 170 at 1x
(tools/playtest/bigwin-crest.cjs). The gold origin is assets/machine/crest-gem.png (384 px); the Boost origin is that render with the copper
shift of tools/assets/gemrush-boost-pieces.py (-18 degrees, the gold band). A copy is measured at each width against its origin, scaled the
same way and composited over the dark ground. The bar is 39 dB. The screens take 384 px at 3x, on 2x desktops and on a 3x landscape phone, 320 px on 2x phones up to 360 px wide, and 224 px at 1x (media rules in css/scene.css). This
prints every copy's PSNR at the three widths and exits 1 when a copy a screen takes is under the bar.

Usage: python3 tools/assets/bigwin-crest-psnr.py     (run from the repo root; needs Pillow and numpy)
"""
import math
import sys

import numpy as np
from PIL import Image

GROUND = (30, 20, 40)
BAR = 39.0
WIDTHS = {"3x phone": 422, "2x desktop": 340, "1x desktop": 170, "1x phone": 140, "2x phone": 259, "3x landscape": 510, "2.625 phone (412 by 915)": 390, "3x small phone (360 by 800)": 388}  # the last two: queue 417 item 3
TAKES = {"3x phone": "384", "2x desktop": "384", "1x desktop": "224", "1x phone": "224", "2x phone": "320", "3x landscape": "384", "2.625 phone (412 by 915)": "384", "3x small phone (360 by 800)": "384"}
GOLD_LO, GOLD_HI, MIN_SAT, ALPHA_MIN = 15.0, 70.0, 0.25, 200
BOOST_SHIFT = -18.0


def hsv_float(im):
    arr = np.asarray(im.convert("RGB").convert("HSV"), dtype=np.float32)
    return arr[..., 0] * 360.0 / 255.0, arr[..., 1] / 255.0, arr[..., 2] / 255.0


def warm(im, shift):
    alpha = np.asarray(im.getchannel("A"))
    h0, s0, v0 = hsv_float(im)
    mask = (alpha > ALPHA_MIN) & (s0 > MIN_SAT) & (h0 >= GOLD_LO) & (h0 <= GOLD_HI)
    h1 = np.where(mask, (h0 + shift) % 360.0, h0)
    hsv = np.clip(np.round(np.stack([h1 * 255.0 / 360.0, s0 * 255.0, v0 * 255.0], axis=-1)), 0, 255).astype(np.uint8)
    out = Image.fromarray(hsv, "HSV").convert("RGBA")
    out.putalpha(im.getchannel("A"))
    return out


def scaled(im, w):
    h = max(1, round(w * im.height / im.width))
    return im.convert("RGBa").resize((w, h), Image.LANCZOS).convert("RGBA")


def over(im):
    bg = Image.new("RGBA", im.size, GROUND + (255,))
    return Image.alpha_composite(bg, im).convert("RGB")


def psnr(a, b):
    da, db = a.tobytes(), b.tobytes()
    mse = sum((x - y) ** 2 for x, y in zip(da, db)) / len(da)
    return float("inf") if mse == 0 else 10 * math.log10(255 * 255 / mse)


def main():
    gold = Image.open("assets/machine/crest-gem.png").convert("RGBA")
    boost = warm(gold, BOOST_SHIFT)
    failed = False
    for name, origin, prefix in (("gold", gold, "crest-gem"), ("boost", boost, "crest-gem-boost")):
        for size in ("384", "320", "224"):
            copy = Image.open(f"assets/machine/{prefix}{'' if size == '384' else '-' + size}.webp").convert("RGBA")
            values = {w: psnr(over(scaled(origin, px)), over(scaled(copy, px))) for w, px in WIDTHS.items()}
            row = ", ".join(f"{w} {values[w]:.1f} dB" for w in WIDTHS)
            takes = [w for w in WIDTHS if TAKES[w] == size]
            bad = [w for w in takes if values[w] < BAR]
            failed = failed or bool(bad)
            print(f"{name} {size} px copy: {row}  {'takes at ' + ', '.join(takes) if takes else 'not taken'}"
                  f"{'  UNDER the bar at ' + ', '.join(bad) if bad else ''}")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
