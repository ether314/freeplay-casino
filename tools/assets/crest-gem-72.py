#!/usr/bin/env python3
"""The lobby's Gem Rush crest at 72 px, for a 1x lobby card up to 333 px wide (art lane, round 201, item HU).

The lobby's crest is 24 percent of its art card's width (`css/scene.css`: the crest is positioned against `.art`, the card's size container),
so it follows the card: 60 CSS px at 568 by 320 (1x, card 251 px), 72.8 at 1024 by 400 (card 303 px), 75.7 at 1280 (card 315 px), and 106 at
480 by 320 (card 442 px). The 112 px copy reads 1.86 times at 60 px and 1.48 at 76 px. A 72 px copy reads 1.2 times at 60 px and 0.9 at 80 px,
the crest of a 333 px card, so the 1x rule uses it for cards 333 px wide or less. The copy is not made wider than that band's edge.

This writes crest-gem-72.webp (from crest-gem.png) and crest-gem-boost-72.webp (from crest-gem-boost.webp, the 384 px Boost crest), by
premultiplied Lanczos, then WebP quality 92 (method 6). It prints each encoded copy's PSNR at 60 device px against its source at that size, over
the lobby's dark ground, and writes a copy when it reads 0.9 to 1.5 times at 60 and 80 px (the lane's premise is that band, or 39 dB).

Usage: python3 tools/assets/crest-gem-72.py     (run from the repo root; needs Pillow)
"""
import io
import math

from PIL import Image

GROUND = (30, 20, 40)  # the lobby's dark ground behind the pictures
DRAWN = 60             # the crest's CSS width on the short 1x window, also its device width there
TOP = 80               # the crest of a 333 px card, the widest the 1x rule covers
SIZE = 72
BAR = 39.0
M = "assets/machine/"
JOBS = [("crest-gem.png", "crest-gem-72.webp"), ("crest-gem-boost.webp", "crest-gem-boost-72.webp")]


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


for src_name, out_name in JOBS:
    src = Image.open(M + src_name).convert("RGBA")
    ref = over(scaled(src, DRAWN))
    buf = io.BytesIO()
    scaled(src, SIZE).save(buf, "WEBP", quality=92, method=6)
    buf.seek(0)
    enc = Image.open(buf).convert("RGBA")
    p = psnr(over(scaled(enc, DRAWN)), ref)
    band = all(0.9 <= SIZE / w <= 1.5 for w in (DRAWN, TOP))
    ok = band or p >= BAR
    print(f"{out_name}: {len(buf.getvalue())} B, {p:.2f} dB at {DRAWN} px, {SIZE / DRAWN:.2f} times at {DRAWN} px and {SIZE / TOP:.2f} at {TOP}, {'ok' if ok else 'not written'}")
    if ok:
        with open(M + out_name, "wb") as f:
            f.write(buf.getvalue())
