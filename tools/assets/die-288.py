#!/usr/bin/env python3
"""The lobby's dice at 288 px, for the 3x screens (art lane, round 203, item ZL).

On the 3x lobby phones the dice draw at 258 to 327 device px (360 by 640 and 390 by 844), and the 384 px copy they fetched there reads
1.17 to 1.49 times, bytes only (8.4 KB a die). A 288 px copy reads 0.88 to 1.12 times, so the 327 px reading needs PSNR. Lossy WebP at
quality 85 keeps 39 dB at both sizes (41.9 dB at 258 px and 41.0 dB at 327 px for die 2) and weighs about 6.4 KB, against 8.4 KB for the
384 px file. Quality 92 weighs about the same as the 384 px file (8.1 KB), so no saving; quality 80 falls to 39.9 dB at 327 px.

This writes `die-<N>-288.webp` for each die from its PNG render (assets/dice/die-<N>.png, the lane's source for dice), by premultiplied
Lanczos, then WebP quality 85 (method 6). It writes a copy only when it holds 39 dB at both 258 and 327 device px, over the lobby's ground.

Usage: python3 tools/assets/die-288.py     (run from the repo root; needs Pillow with WebP support)
"""
import math
import os

from PIL import Image

DIR = os.path.join("assets", "dice")
DRAWN = (258, 327)  # the dice's smallest and largest drawn widths on the 3x lobby phones
SIZE = 288
QUALITY = 85
BAR = 39.0
GROUND = (30, 20, 40)  # the lobby's dark ground, behind the dice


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
    for n in range(1, 7):
        src_path = os.path.join(DIR, f"die-{n}.png")
        if not os.path.exists(src_path):
            continue
        source = Image.open(src_path).convert("RGBA")
        out = os.path.join(DIR, f"die-{n}-288.webp")
        scaled(source, SIZE).save(out, "WEBP", quality=QUALITY, method=6)
        copy = Image.open(out).convert("RGBA")
        ps = [psnr(over_ground(scaled(copy, d)), over_ground(scaled(source, d))) for d in DRAWN]
        ok = all(p >= BAR for p in ps)
        if not ok:
            failed.append(out)
            os.remove(out)
        print(f"{'wrote' if ok else 'NOT KEPT'} {out}: {ps[0]:.2f} dB at {DRAWN[0]} px, {ps[1]:.2f} dB at {DRAWN[1]} px, {'ok' if ok else 'UNDER'}")
    return 1 if failed else 0


if __name__ == "__main__":
    raise SystemExit(main())
