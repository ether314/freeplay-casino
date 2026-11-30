#!/usr/bin/env python3
"""The lobby's Gem Rush crest at 144 px, for a 2x lobby card 333 px wide or less (art lane, round 202, item IB).

The lobby's crest is 24 percent of its art card, which is the crest's size container (`css/scene.css`, `.art`). At 2x, a card 245 to 333 CSS px
wide draws the crest at 118 to 160 device px. The 224 px copy it fetched there reads 1.40 to 1.90 times (bytes only). A 144 px copy reads
1.22 times at 118 px and 0.90 at 160 px, so a 2x card in that range is in band, and the rule's 333 px cap keeps the 384-wide phone (a 169 px
crest) on its 224 px copy.

This writes `crest-gem-144.webp` (from crest-gem.png) and `crest-gem-boost-144.webp` (from crest-gem-boost.webp), by premultiplied Lanczos,
then WebP quality 95 (method 6), as the other crest copies are made. It prints each copy's PSNR at 118 device px against its source at that
size, over the lobby's dark ground, and writes a copy only when it reads 0.9 to 1.5 times at 118 and 160 px and holds 39 dB at 118 px.

Usage: python3 tools/assets/lobby-crest-144.py     (run from the repo root; needs Pillow with WebP support)
"""
import math
import os

from PIL import Image

MACHINE = os.path.join("assets", "machine")
LOW, HIGH = 118, 160  # the crest at 2x on a 245 px card and on a 333 px card (0.24 of the card, times 2)
SIZE = 144
BAR = 39.0
GROUND = (30, 20, 40)  # the lobby's dark ground, behind the crest
COPIES = [
    ("crest-gem-144.webp", os.path.join(MACHINE, "crest-gem.png")),
    ("crest-gem-boost-144.webp", os.path.join(MACHINE, "crest-gem-boost.webp")),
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
        scaled(source, SIZE).save(out, "WEBP", quality=95, method=6)
        copy = Image.open(out).convert("RGBA")
        p = psnr(over_ground(scaled(source, LOW)), over_ground(scaled(copy, LOW)))
        band = all(0.9 <= SIZE / w <= 1.5 for w in (LOW, HIGH))
        ok = band and p >= BAR
        if not ok:
            failed.append(name)
        print(f"{'wrote' if ok else 'NOT KEPT'} {out} ({os.path.getsize(out)} bytes): {p:.2f} dB at {LOW} device px, {SIZE / LOW:.2f} to {SIZE / HIGH:.2f} times {'ok' if ok else 'UNDER'}")
        if not ok:
            os.remove(out)
    return 1 if failed else 0


if __name__ == "__main__":
    raise SystemExit(main())
