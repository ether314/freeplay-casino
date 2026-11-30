#!/usr/bin/env python3
"""The Gem Rush flight coin's strip at 640 px, for 2x screens (art lane, round 193, item EV).

The coin flies at 40 CSS px (`.gr-coin`, css/motion.css), and its strip (coin-spin.webp, 1024 by 128, eight 128 px frames) is drawn at
8 times that width. On a 2x screen each frame is drawn at 80 device px, where the 1024 px strip is 1.6 times its frame. This writes
coin-spin-640.webp from the shipped strip at WebP quality 98 (method 6), and checks every frame at 80 device px against the shipped strip
(Lanczos, premultiplied, composited over the dark ground). The bar is 39 dB for the worst frame. A 320 px strip (40 px frames) was tried first:
its worst frame measured 35 dB even at quality 98, so 1x keeps the 1024 px strip. The script writes only when the bar is met.

Usage: python3 tools/assets/coin-spin-640.py     (run from the repo root; needs Pillow with WebP support)
"""
import io
import math
import os
import sys

from PIL import Image

MACHINE = os.path.join("assets", "machine")
SOURCE = os.path.join(MACHINE, "coin-spin.webp")
OUT = os.path.join(MACHINE, "coin-spin-640.webp")
WIDTH = 640
QUALITY = 98
FRAME_DEVICE = 80  # a frame is 40 CSS px at 2x
GROUND = (30, 20, 40)
BAR = 39.0


def scaled(im, w):
    h = max(1, round(w * im.height / im.width))
    return im.convert("RGBa").resize((w, h), Image.LANCZOS).convert("RGBA")


def over(im):
    bg = Image.new("RGBA", im.size, GROUND + (255,))
    return Image.alpha_composite(bg, im).convert("RGB")


def psnr(a, b):
    da, db = a.tobytes(), b.tobytes()
    mse = sum((x - y) ** 2 for x, y in zip(da, db)) / len(da)
    return float("inf") if mse == 0 else 10 * math.log10(255 * 255 / mse)


def frames(strip):
    fw = strip.size[0] // 8
    return [strip.crop((i * fw, 0, (i + 1) * fw, strip.size[1])) for i in range(8)]


def main():
    source = Image.open(SOURCE).convert("RGBA")
    buf = io.BytesIO()
    scaled(source, WIDTH).save(buf, "WEBP", quality=QUALITY, method=6)
    data = buf.getvalue()
    buf.seek(0)
    copy = Image.open(buf).convert("RGBA")
    values = [psnr(over(scaled(a, FRAME_DEVICE)), over(scaled(b, FRAME_DEVICE))) for a, b in zip(frames(source), frames(copy))]
    worst = min(values)
    print(f"coin-spin-640.webp: {len(data)} bytes, worst frame {worst:.1f} dB, mean {sum(values) / len(values):.1f} dB at {FRAME_DEVICE} device px "
          f"{'ok' if worst >= BAR else 'UNDER'}")
    if worst < BAR:
        print("not written: a frame is under the bar")
        return 1
    with open(OUT, "wb") as fh:
        fh.write(data)
    print("written")
    return 0


if __name__ == "__main__":
    sys.exit(main())
