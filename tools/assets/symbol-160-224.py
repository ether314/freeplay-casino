#!/usr/bin/env python3
"""The reel symbols' 160 and 224 px copies (art lane, queue 428 item 11).

The six sharp symbols (ruby, topaz, amethyst, emerald, crown, bars) and the diamond draw at 145 to 224 device px on some slots boxes: 1280 by 720
at 2x draws them at 191 px, 1920 by 1080 at 1.25x at 183 px. Their 192 px copies read under 39 dB at 191 px (1.01 times), and the 224 copy reads
44.9 to 49.8 dB there (1.17 times). So their srcset drops 192 and takes 160 for boxes 145 to 160 and 224 for 161 to 224 (js/games/slots.js).

Each new copy is lossless WebP (method 6) from its PNG render (assets/symbols-3d/<name>.png), premultiplied Lanczos, as symbol-96.py does. A copy
is written only when it reads 41 dB or better against its master at every box it serves (both ends of its range), with the copy-to-box ratio
between 0.9 and 1.5 at each. The target is 41 dB (the lane's bar for a drawn picture), not the 39 dB the 96 px set used.

A copy that already exists is never overwritten, because another page may draw it (the lobby uses diamond-224). It is measured as it stands and
reported as "kept (existing)" when it passes, or "NOT KEPT" when it does not.

Usage: python3 tools/assets/symbol-160-224.py [name ...]     (run from the repo root; needs Pillow; default: the six sharp symbols and diamond)
"""
import io
import math
import os
import sys

from PIL import Image

GROUND = (30, 20, 40)  # the reel's dark ground behind the pictures
TARGET = 41.0
# copy width -> the device widths it serves (both ends of its range; the ratio of copy to box must be 0.9 to 1.5 at each)
SERVES = {160: (145, 160), 224: (161, 191, 224)}
NAMES = sys.argv[1:] or ["ruby", "topaz", "amethyst", "emerald", "crown", "bars", "diamond"]
R = os.path.join("assets", "symbols-3d") + os.sep
M = os.path.join("assets", "symbols-3d", "webp") + os.sep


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


def main():
    failed = []
    for name in NAMES:
        src = Image.open(R + name + ".png").convert("RGBA")
        for width, boxes in SERVES.items():
            out = M + f"{name}-{width}.webp"
            existed = os.path.exists(out)
            if existed:
                with open(out, "rb") as f:
                    data = f.read()
            else:
                buf = io.BytesIO()
                scaled(src, width).save(buf, "WEBP", lossless=True, method=6)
                data = buf.getvalue()
            copy = Image.open(io.BytesIO(data)).convert("RGBA")
            readings = []
            for box in boxes:
                p = psnr(over(scaled(copy, box)), over(scaled(src, box)))
                readings.append((box, p, width / box))
            ok = all(p >= TARGET and 0.9 <= ratio <= 1.5 for _, p, ratio in readings)
            if ok and not existed:
                with open(out, "wb") as f:
                    f.write(data)
            if not ok:
                failed.append(out)
            status = "NOT KEPT" if not ok else ("kept (existing)" if existed else "wrote")
            detail = ", ".join(f"{p:.2f} dB at {box} px ({ratio:.2f} times)" for box, p, ratio in readings)
            print(f"{status} {out} ({len(data)} B): {detail}")
    return 1 if failed else 0


if __name__ == "__main__":
    raise SystemExit(main())
