#!/usr/bin/env python3
"""The Gem Rush big-win banner's crest at 192 px, for the 1x screens (art lane, round 202, item ID).

The banner's crest is `clamp(110px, 36vw, 170px)` (`css/scene.css`), so a 1x screen draws it at 110 to 170 device px. The 256 px copy it
fetched there reads 1.51 times at 170 px and more at smaller sizes (bytes only). A 192 px copy reads 1.13 times at 170 px and 1.75 at 110 px,
so every 1x screen is in band or over-size, and no window rule is needed.

This writes `crest-gem-192.webp` (from crest-gem.png) and `crest-gem-boost-192.webp` (from crest-gem-boost.webp), by premultiplied Lanczos,
then WebP quality 95 (method 6), as the other crest copies are made. It prints each copy's PSNR at 170 device px against its source at that
size, over the banner's dark ground, and writes a copy only when it holds 39 dB there.

Usage: python3 tools/assets/gemrush-crest-192.py     (run from the repo root; needs Pillow with WebP support)
"""
import math
import os

from PIL import Image

MACHINE = os.path.join("assets", "machine")
DRAWN = 170  # the banner crest's widest 1x width (clamp(110px, 36vw, 170px))
BAR = 39.0
GROUND = (30, 20, 40)  # the banner's dark ground, behind the crest
COPIES = [
    ("crest-gem-192.webp", os.path.join(MACHINE, "crest-gem.png")),
    ("crest-gem-boost-192.webp", os.path.join(MACHINE, "crest-gem-boost.webp")),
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
        scaled(source, 192).save(out, "WEBP", quality=95, method=6)
        copy = Image.open(out).convert("RGBA")
        p = psnr(over_ground(scaled(source, DRAWN)), over_ground(scaled(copy, DRAWN)))
        ok = p >= BAR
        if not ok:
            failed.append(name)
        print(f"{'wrote' if ok else 'NOT KEPT'} {out} ({os.path.getsize(out)} bytes): {p:.2f} dB at {DRAWN} device px, {192 / DRAWN:.2f} times {'ok' if ok else 'UNDER'}")
    return 1 if failed else 0


if __name__ == "__main__":
    raise SystemExit(main())
