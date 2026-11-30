#!/usr/bin/env python3
"""The Gem Rush lobby tile's crest at 3x (art lane, round one hundred and sixty-seven, item BP).

The lobby tile draws its crest at 24 percent of the tile art's width. On a 390 px phone at 3x that is 253 device px, but the 2x
copies (224 px, `crest-gem-224.webp` and `crest-gem-boost-224.webp`) are what 3x screens fetch, so the crest is upscaled by 1.13 and
measures 37.7 dB against its 384 px source at the drawn size: under the 39 dB bar.

This writes a 256 px copy of each crest (gold and Boost) as the 3x candidate, WebP at quality 95, from the 384 px sources. At quality
95 the gold copy measures 39.8 dB and the Boost copy 42.6 dB at 253 device px (lossless would be 46 dB at about 18 KB each; quality 95
keeps each at about 10 KB, and the gold copy clears the bar with 0.8 dB to spare). The sources are assets/machine/crest-gem.png and
crest-gem-boost.webp; the PSNR is printed so the figures can be checked.

Usage: python3 tools/assets/gemrush-crest-256.py     (run from the repo root; needs Pillow with WebP support)
"""
import math
import os

from PIL import Image

MACHINE = os.path.join("assets", "machine")
DRAWN = 253  # 24 percent of the 352 CSS px tile art at 390 px, times 3
BAR = 39.0
GROUND = (30, 20, 40)  # the tile's dark ground, behind the crest
COPIES = [
    ("crest-gem-256.webp", os.path.join(MACHINE, "crest-gem.png")),
    ("crest-gem-boost-256.webp", os.path.join(MACHINE, "crest-gem-boost.webp")),
]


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
    failed = []
    for name, src in COPIES:
        source = Image.open(src).convert("RGBA")
        out = os.path.join(MACHINE, name)
        scaled(source, 256).save(out, "WEBP", quality=95, method=6)
        copy = Image.open(out).convert("RGBA")
        p = psnr(over_ground(scaled(source, DRAWN)), over_ground(scaled(copy, DRAWN)))
        ok = p >= BAR
        if not ok:
            failed.append(name)
        print(f"wrote {out} ({os.path.getsize(out)} bytes): {p:.2f} dB at {DRAWN} device px {'ok' if ok else 'UNDER'}")
    return 1 if failed else 0


if __name__ == "__main__":
    raise SystemExit(main())
