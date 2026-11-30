#!/usr/bin/env python3
"""The SPIN faces at 384 px, for 2x tablets (art lane, round 192, item EP).

On a 2x tablet portrait (768 by 1024 CSS px) the Gem Rush SPIN button draws about 277 device px wide, and it used the 256 px face
(spin-gem.webp, spin-gem-boost.webp). Against the origin the 256 px faces measure 37.2 dB (base) and 36.5 dB (Boost) at that size, under the
39 dB bar. This writes spin-gem-384.webp and spin-gem-boost-384.webp from their origins (spin-gem.png at 560 px, and the same render with the
copper shift of tools/assets/gemrush-boost-pieces.py, -18 degrees), at WebP quality 92 (method 6), and prints each one's PSNR at 276 device px
against its origin over the SPIN's dark ground. It writes both only when both pass 39 dB. A 2x desktop (1024 or 1280 CSS px wide) keeps the
256 px face: it draws at about 194 device px there and passes (40.2 dB base, 39.0 dB Boost). css/scene.css uses the 384 px faces for the
2x screens between 481 and 900 CSS px wide only.

Usage: python3 tools/assets/spin-384.py     (run from the repo root; needs Pillow and numpy)
"""
import io
import math
import os
import sys

import numpy as np
from PIL import Image

MACHINE = os.path.join("assets", "machine")
ORIGIN = os.path.join(MACHINE, "spin-gem.png")
WIDTH = 384
MEASURE = 276  # device px a 2x tablet portrait draws the face at
QUALITY = 92
GROUND = (30, 20, 40)
BAR = 39.0
GOLD_LO, GOLD_HI = 15.0, 70.0
MIN_SAT = 0.25
ALPHA_MIN = 200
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


def encode(origin):
    buf = io.BytesIO()
    scaled(origin, WIDTH).save(buf, "WEBP", quality=QUALITY, method=6)
    data = buf.getvalue()
    buf.seek(0)
    copy = Image.open(buf).convert("RGBA")
    return data, psnr(over(scaled(origin, MEASURE)), over(scaled(copy, MEASURE)))


def main():
    gold = Image.open(ORIGIN).convert("RGBA")
    jobs = [("spin-gem-384.webp", gold), ("spin-gem-boost-384.webp", warm(gold, BOOST_SHIFT))]
    results = []
    for name, src in jobs:
        data, value = encode(src)
        results.append((name, data, value))
        print(f"{name}: {len(data)} bytes, {value:.2f} dB at {MEASURE} device px against its origin {'ok' if value >= BAR else 'UNDER'}")
    if any(v < BAR for _, _, v in results):
        print("not written: a face is under the bar")
        return 1
    for name, data, _ in results:
        with open(os.path.join(MACHINE, name), "wb") as fh:
            fh.write(data)
    print("written")
    return 0


if __name__ == "__main__":
    sys.exit(main())
