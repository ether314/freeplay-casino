#!/usr/bin/env python3
"""The Gem Rush WIN counter's coin heap at 3x phone density (art lane, round one hundred and sixty-two, item XA).

The heap is a background on the WIN cell, at 38 percent (large), 30 (medium) and 20 (small) of the cell's width. On a 390 px phone the
cell is 146 CSS px wide, so the heap is drawn at 166, 131 and 88 device px at 3x. The copies in use at 2x (140, 112 and 72 px) are
0.82 to 0.85 times that size and are drawn soft at 3x (34 to 36 dB against the source). At 1x the same copies are about 3 times the
drawn size (48, 38 and 25 px) and measure 44 to 48 dB, sharp, so they stay: only their bytes are the cost, a few kilobytes.

This writes a 3x copy of each tier, for the gold, Boost and teal heaps, at exactly the drawn width (166, 131 and 88 px) and LOSSLESS.
Lossy WebP at quality 92 and 100 measured 38.2 to 38.9 dB at the drawn size, short of the 39 dB bar; lossless is exact against the
Lanczos reference (its PSNR is infinite), and it costs a few kilobytes more (about 11 KB for the large heap, 6 KB for the medium, 3 KB
for the small). The copies are named by their width, and the 3x candidate is added to the heap's image-set in css/scene.css.

--check measures each copy against its source at the drawn size: the source and the copy are each scaled to that width with the same
Lanczos filter, composited on the WIN cell's dark centre, and their PSNR is taken (the bar is 39 dB). The copies in use are measured
too, so the change is on the record. It exits 1 when a new copy is under the bar.

Usage: python3 tools/assets/gemrush-pile-sizes.py [--check]     (run from the repo root; needs Pillow with WebP support)
"""
import math
import os
import sys

from PIL import Image

MACHINE = os.path.join("assets", "machine")
BAR = 39.0
GROUND = (20, 12, 8)  # the WIN cell's dark centre, behind the heap

# the sources: the 512 px pictures the copies are made from, per variant (gold's are the base names) and tier
SOURCES = {
    "": {"large": "coin-pile.png", "medium": "coin-pile-m.png", "small": "coin-pile-s.png"},
    "boost": {"large": "coin-pile-boost.webp", "medium": "coin-pile-m-boost.webp", "small": "coin-pile-s-boost.webp"},
    "teal": {"medium": "coin-pile-m-teal.webp", "small": "coin-pile-s-teal.webp"},
}
BASE = {"large": "coin-pile", "medium": "coin-pile-m", "small": "coin-pile-s"}
# the drawn width in device px: the heap is 38, 30 and 20 percent of the cell (125 CSS px at 1x desktops, 146 at 3x phones)
DRAWN = {"large": {"1x": 48, "3x": 166}, "medium": {"1x": 38, "3x": 131}, "small": {"1x": 25, "3x": 88}}
# the copies in use at 2x and below (the 1x and 2x candidates)
IN_USE = {"large": 140, "medium": 112, "small": 72}


def name(tier, variant, size):
    return BASE[tier] + (f"-{variant}" if variant else "") + f"-{size}.webp"


def premultiplied_scale(im, width, resample):
    height = max(1, round(width * im.height / im.width))
    return im.convert("RGBa").resize((width, height), resample).convert("RGBA")


def over_ground(im):
    bg = Image.new("RGBA", im.size, GROUND + (255,))
    return Image.alpha_composite(bg, im).convert("RGB")


def psnr(a, b):
    da, db = a.tobytes(), b.tobytes()
    mse = sum((x - y) ** 2 for x, y in zip(da, db)) / len(da)
    return float("inf") if mse == 0 else 10 * math.log10(255 * 255 / mse)


def write_copies():
    for variant, tiers in SOURCES.items():
        for tier, src in tiers.items():
            im = Image.open(os.path.join(MACHINE, src)).convert("RGBA")
            width = DRAWN[tier]["3x"]
            out = os.path.join(MACHINE, name(tier, variant, width))
            premultiplied_scale(im, width, Image.LANCZOS).save(out, "WEBP", lossless=True, method=6)
            print(f"wrote {out} ({width} px, lossless, from {src})")


def measure(source_file, drawn, copy_file):
    source = Image.open(source_file).convert("RGBA")
    ref = over_ground(premultiplied_scale(source, drawn, Image.LANCZOS))
    copy = over_ground(premultiplied_scale(Image.open(copy_file).convert("RGBA"), drawn, Image.LANCZOS))
    return psnr(ref, copy)


def check():
    failed = []
    for variant, tiers in SOURCES.items():
        label = variant or "gold"
        for tier, src in tiers.items():
            source_file = os.path.join(MACHINE, src)
            # the copy in use, at 1x and at 3x (it has no 3x candidate today, so 3x draws it up)
            old_file = os.path.join(MACHINE, name(tier, variant, IN_USE[tier]))
            new_file = os.path.join(MACHINE, name(tier, variant, DRAWN[tier]["3x"]))
            for density in ("1x", "3x"):
                drawn = DRAWN[tier][density]
                p_old = measure(source_file, drawn, old_file)
                line = f"{label:6} {tier:6} {density}: drawn {drawn:3} px | in use {IN_USE[tier]} px ({IN_USE[tier] / drawn:.2f} times) {p_old:6.2f} dB"
                if density == "3x":
                    p_new = measure(source_file, drawn, new_file)
                    ok = p_new >= BAR
                    if not ok:
                        failed.append(f"{label} {tier}")
                    line += f" | new {DRAWN[tier]['3x']} px (1.00 times) {p_new:6.2f} dB {'ok' if ok else 'UNDER'}"
                print(line)
    if failed:
        print("under the 39 dB bar: " + ", ".join(failed))
        return 1
    print("every new 3x copy is at or over 39 dB against its source at the drawn size")
    return 0


if __name__ == "__main__":
    if "--check" in sys.argv[1:]:
        sys.exit(check())
    write_copies()
