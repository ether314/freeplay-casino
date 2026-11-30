#!/usr/bin/env python3
"""The 904 px SPIN faces for 3x phones, rebuilt from their origin render (art lane, round 192, item EN).

spin-gem-904.webp and spin-gem-boost-904.webp are drawn at about 902 device px on 3x phones (css/scene.css, the 2.5 device pixel rule). Both were
made from spin-gem-960.png, and the Boost face is that render with the copper hue shift of tools/assets/gemrush-boost-pieces.py (-18 degrees on
the gold band, alpha unchanged). Round 184 (spin-904-recode.py) re-encoded the files that already existed, a second generation of loss, and
measured the result against the file it replaced: so the Boost face now measures 38.6 dB against its origin and the base 39.0 dB, each at
902 device px, under or at the 39 dB bar.

This rebuilds both from the origin at WebP quality 92 (method 6), Lanczos, premultiplied, and measures each against its origin scaled to 902 px,
over the SPIN's dark ground. Fresh from the origin: the base face 40.5 dB and the Boost face 40.0 dB, for about 4.7 and 5.6 KB more than the
files they replace. It writes both files only when both pass the 39 dB bar, and exits 1 otherwise.

Usage: python3 tools/assets/spin-904-origin.py     (run from the repo root; needs Pillow and numpy)
"""
import io
import math
import os
import sys

import numpy as np
from PIL import Image

MACHINE = os.path.join("assets", "machine")
ORIGIN = os.path.join(MACHINE, "spin-gem-960.png")
WIDTH = 904
MEASURE = 902  # device px the 3x phone draws the face at
QUALITY = 92
GROUND = (30, 20, 40)  # the lobby's dark ground behind the face
BAR = 39.0
# the copper shift of tools/assets/gemrush-boost-pieces.py (its constants, unchanged)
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


def encode(origin, name):
    buf = io.BytesIO()
    scaled(origin, WIDTH).save(buf, "WEBP", quality=QUALITY, method=6)
    data = buf.getvalue()
    buf.seek(0)
    copy = Image.open(buf).convert("RGBA")
    ref = over(scaled(origin, MEASURE))
    value = psnr(ref, over(scaled(copy, MEASURE)))
    return data, value


def main():
    origin = Image.open(ORIGIN).convert("RGBA")
    jobs = [("spin-gem-904.webp", origin), ("spin-gem-boost-904.webp", warm(origin, BOOST_SHIFT))]
    results = []
    for name, src in jobs:
        data, value = encode(src, name)
        results.append((name, data, value))
        print(f"{name}: {len(data)} bytes, {value:.2f} dB at {MEASURE} device px against its origin "
              f"{'ok' if value >= BAR else 'UNDER'}")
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
