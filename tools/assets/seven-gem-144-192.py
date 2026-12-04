#!/usr/bin/env python3
"""The seven gem's 144 and 192 px copies, re-encoded lossless (art lane, queue 430 item 8).

The seven gem has no PNG master: its copies are cut from its 384 px master (assets/symbols-3d/webp/seven-gem.webp), premultiplied Lanczos,
as the other gem symbols are. The 144 and 192 copies were lossy, and read 40.3 and 40.6 dB at the boxes they draw on the 1.25x desktop
(128 device px) and the 2x phone-tablet (191 device px). Lossless copies from the same master read 45.0 and 44.9 dB there, and read as
well or better at every other box the copies draw at (114 to 206 px), so each file is replaced.

Each new copy is written only when it reads 41 dB or better at its target box and reads at least as well as the copy it replaces at each
box it serves (the boxes listed below). The copies are lossless WebP, method 6.

Usage: python3 tools/assets/seven-gem-144-192.py     (run from the repo root; needs Pillow with WebP support)
"""
import io
import math
import os
import sys

from PIL import Image

GROUND = (30, 20, 40)  # the reel's dark ground behind the pictures
TARGET = 41.0
DIR = os.path.join("assets", "symbols-3d", "webp")
MASTER = os.path.join(DIR, "seven-gem.webp")
# copy width -> (target box, every box the copy draws at)
COPIES = {144: (128, (114, 125, 128, 139, 144)), 192: (191, (139, 146, 160, 176, 191, 192, 206))}


def over(im):
    return Image.alpha_composite(Image.new("RGBA", im.size, GROUND + (255,)), im).convert("RGB")


def scaled(im, w):
    h = max(1, round(w * im.height / im.width))
    return im.convert("RGBa").resize((w, h), Image.LANCZOS).convert("RGBA")


def psnr(a, b):
    da, db = a.tobytes(), b.tobytes()
    mse = sum((x - y) ** 2 for x, y in zip(da, db)) / len(da)
    return float("inf") if mse == 0 else 10 * math.log10(255 * 255 / mse)


def reading(data, src, box):
    copy = Image.open(io.BytesIO(data)).convert("RGBA")
    return psnr(over(scaled(copy, box)), over(scaled(src, box)))


def main():
    src = Image.open(MASTER).convert("RGBA")
    failed = []
    for width, (target, boxes) in COPIES.items():
        out = os.path.join(DIR, f"seven-gem-{width}.webp")
        buf = io.BytesIO()
        scaled(src, width).save(buf, "WEBP", lossless=True, method=6)
        new = buf.getvalue()
        with open(out, "rb") as f:
            old = f.read()
        new_r = {b: reading(new, src, b) for b in boxes}
        old_r = {b: reading(old, src, b) for b in boxes}
        ok = new_r[target] >= TARGET and all(new_r[b] >= old_r[b] for b in boxes)
        detail = ", ".join(f"{b}: {old_r[b]:.2f} to {new_r[b]:.2f}" for b in boxes)
        if ok:
            with open(out, "wb") as f:
                f.write(new)
            print(f"wrote {out} ({len(old)} to {len(new)} B): {detail}")
        else:
            failed.append(out)
            print(f"NOT KEPT {out}: {detail}")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
