#!/usr/bin/env python3
"""The Chuck-a-Luck face dice at 128 px, for the 1x desktop (art lane, round 208, item IH).

On the 1x desktop the face dice draw at about 110 device px (95 to 110 across the windows measured), and the 192 px copies they fetch read
1.75 times there, bytes only (3.75 KB a die). A 128 px copy reads 1.16 times at 110 px and 1.35 at 95, so it stays in band. Its PSNR at 110 px is
40.4 dB at quality 95 for face 1 (39.4 dB for face 3, 39.0 dB for face 4, which is then not kept; lossless would be 45.5 dB at 6.1 KB).
The copy is written only when it
holds 39 dB at both 95 and 110 device px, against its PNG render (assets/dice/face-<N>.png), over the lobby's ground.

Usage: python3 tools/assets/face-128.py     (run from the repo root; needs Pillow with WebP support)
"""
import io
import math
import os

from PIL import Image

DIR = os.path.join("assets", "dice")
DRAWN = (95, 110)  # the face dice's smallest and largest drawn widths on the 1x desktop
SIZE = 128
QUALITY = 95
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
        src_path = os.path.join(DIR, f"face-{n}.png")
        if not os.path.exists(src_path):
            continue
        source = Image.open(src_path).convert("RGBA")
        buf = io.BytesIO()
        scaled(source, SIZE).save(buf, "WEBP", quality=QUALITY, method=6)
        buf.seek(0)
        copy = Image.open(buf).convert("RGBA")
        ps = [psnr(over_ground(scaled(copy, d)), over_ground(scaled(source, d))) for d in DRAWN]
        ok = all(p >= BAR for p in ps) and all(0.9 <= SIZE / d <= 1.5 for d in DRAWN)
        out = os.path.join(DIR, f"face-{n}-128.webp")
        if ok:
            with open(out, "wb") as f:
                f.write(buf.getvalue())
        else:
            failed.append(out)
        print(f"{'wrote' if ok else 'NOT KEPT'} {out} ({len(buf.getvalue())} B): {ps[0]:.2f} dB at {DRAWN[0]} px, {ps[1]:.2f} dB at {DRAWN[1]} px, {SIZE / DRAWN[1]:.2f} to {SIZE / DRAWN[0]:.2f} times")
    return 1 if failed else 0


if __name__ == "__main__":
    raise SystemExit(main())
