#!/usr/bin/env python3
"""A symbol's lossless copy for the lobby's tiles (art lane, queue 350 item 1; queue 353 item 1 for the crown).

Usage: python3 tools/assets/diamond-136.py [NAME SIZE DRAWN...]    (run from the repo root; needs Pillow)
With no arguments it writes the diamond's 136 px copy for 1x screens, as it was shipped. `crown 256 189 190 200 214 248` writes the crown's
256 px copy for 2x phones, measured at the device widths the crown draws there (queue 353 item 1: 49.3 dB at 189 px, 41.5 dB at 248).

On a 1x lobby screen the diamond draws at 100 to 130 device px, where its 288 px copy was 2.2 to 2.9 times that (tools/assets/sprite-ratio.cjs).
This writes `diamond-136.webp` from the 384 px PNG (assets/symbols-3d/diamond.png): premultiplied Lanczos, then lossless WebP (method 6), the same
way tools/assets/symbol-128.py writes its copies. It measures the copy's PSNR against the PNG at each drawn size over the lobby's dark ground, and
writes the copy only when every size reads 0.9 to 1.5 times and holds 39 dB. Results on 2026-12-03: 46.9 dB at 100 px, 45.3 at 107, 43.5 at 116,
39.8 at 128, 39.3 at 130.

js/lobby.js offers the copy to `(max-resolution: 1dppx)` screens only, as the source of a `picture`. A srcset candidate would also serve 1.25x:
a 107 px tile draws 134 px there, and this copy reads 37.5 dB at 134 px (ratio 1.01), so 134 px is not in the list and is not a size the copy serves.

"""
import io
import math
import os

from PIL import Image

GROUND = (30, 20, 40)  # the lobby's dark ground behind the pictures
import sys

ARGS = sys.argv[1:]
NAME = ARGS[0] if ARGS else "diamond"
SIZE = int(ARGS[1]) if len(ARGS) > 1 else 136
BAR = 39.0
# the device widths the copy is drawn at: a 1x lobby tile draws 95 to 130 (the tile's animation at rest), so the diamond's default is that range
DRAWN = [int(v) for v in ARGS[2:]] or [100, 107, 116, 128, 130]
SRC = os.environ.get("SRC") or f"assets/symbols-3d/{NAME}.png"  # SRC names another master (queue 368: the 512 px render, diamond-512.png)
OUT = f"assets/symbols-3d/webp/{NAME}-{SIZE}.webp"


def over(im):
    return Image.alpha_composite(Image.new("RGBA", im.size, GROUND + (255,)), im).convert("RGB")


def scaled(im, w):
    h = max(1, round(w * im.height / im.width))
    return im.convert("RGBa").resize((w, h), Image.LANCZOS).convert("RGBA")


def psnr(a, b):
    da, db = a.tobytes(), b.tobytes()
    mse = sum((x - y) ** 2 for x, y in zip(da, db)) / len(da)
    return float("inf") if mse == 0 else 10 * math.log10(255 * 255 / mse)


src = Image.open(SRC).convert("RGBA")
buf = io.BytesIO()
scaled(src, SIZE).save(buf, "WEBP", lossless=True, method=6)
buf.seek(0)
enc = Image.open(buf).convert("RGBA")
ok = True
for w in DRAWN:
    p = psnr(over(scaled(enc, w)), over(scaled(src, w)))
    ratio = SIZE / w
    good = 0.9 <= ratio <= 1.5 and p >= BAR
    ok = ok and good
    print(f"{NAME}-{SIZE} at {w} px: ratio {ratio:.2f}, {p:.2f} dB, {'ok' if good else 'FAIL'}")
print(f"{len(buf.getvalue())} B; {'all sizes pass' if ok else 'NOT written'}")
if not ok:
    raise SystemExit(1)
if os.path.exists(OUT):
    print(f"{OUT} exists; not rewritten")
else:
    with open(OUT, "wb") as f:
        f.write(buf.getvalue())
    print("wrote", OUT)
