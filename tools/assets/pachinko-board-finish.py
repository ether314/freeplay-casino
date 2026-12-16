#!/usr/bin/env python3
"""Grade the Pachinko board render and write the two backdrop copies (art lane, 2026-12-15, queue item 9).

    python3 tools/assets/pachinko-board-finish.py RAW.png

RAW.png is the output of tools/assets/pachinko-board.py (opaque, 2:3). It is shrunk to the board's own box, 360 by 540 for 1x and 720 by 1080 for 2x,
which is what js/games/pachinko.js paints with its cover fit (so the overdraw is 1.0), given a soft vignette and a pool of light under the top rail, and
written as assets/bg-pegs-board-360.webp and assets/bg-pegs-board-720.webp, the two files the game already loads.
"""
import os
import re
import sys

from PIL import Image, ImageChops, ImageDraw, ImageEnhance, ImageFilter


def layout():
    """The pin layout, read from the render script so that the two cannot disagree: [(x, y), ...] in the board's 360 by 540 logical pixels."""
    src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "pachinko-board.py")).read()
    c = {n: float(re.search(r"^" + n + r"\s*=\s*([0-9.]+)", src, re.M).group(1)) for n in ("W", "BINS", "ROWS", "ROW_GAP", "TOP_PIN_Y")}
    bw = c["W"] / c["BINS"]
    pins = []
    for r in range(int(c["ROWS"])):
        y = c["TOP_PIN_Y"] + r * c["ROW_GAP"]
        xs = [(k + 0.5) * bw for k in range(int(c["BINS"]))] if r % 2 else [(k + 1) * bw for k in range(int(c["BINS"]) - 1)]
        pins += [(x, y) for x in xs]
    return pins


def pin_shadows(im):
    """A soft dark smudge toward the lower right of every pin, on top of the shadow the render casts (it dies away in the dark lower half of the board)."""
    k = im.width / 360.0
    mask = Image.new("L", im.size, 255)
    d = ImageDraw.Draw(mask)
    for x, y in layout():
        cx, cy = (x + 2.6) * k, (y + 3.6) * k
        r = 6.4 * k
        d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=118)
    mask = mask.filter(ImageFilter.GaussianBlur(2.6 * k))
    return ImageChops.multiply(im, Image.merge("RGB", (mask, mask, mask)))


def vignette(size, strength):
    w, h = size
    mask = Image.new("L", (w // 4, h // 4), 0)
    d = ImageDraw.Draw(mask)
    d.ellipse([-w // 10, -h // 12, w // 4 + w // 10, h // 4 + h // 12], fill=255)
    mask = mask.filter(ImageFilter.GaussianBlur(w // 10)).resize(size, Image.LANCZOS)
    # 255 in the middle, darker toward the corners; strength is how dark the corners get (0 to 1)
    return mask.point(lambda v: int(255 - (255 - v) * strength))


def finish(raw, width):
    im = raw.convert("RGB").resize((width, width * 3 // 2), Image.LANCZOS)
    im = ImageEnhance.Contrast(im).enhance(1.08)
    im = ImageEnhance.Color(im).enhance(1.12)
    v = vignette(im.size, 0.62)
    dark = Image.new("RGB", im.size, (2, 3, 14))
    im = Image.composite(im, dark, v)
    # a pool of light high on the board, where the balls are dropped from
    glow = Image.new("RGB", im.size, (0, 0, 0))
    gd = ImageDraw.Draw(glow)
    w, h = im.size
    gd.ellipse([w * 0.12, -h * 0.10, w * 0.88, h * 0.34], fill=(34, 40, 78))
    glow = glow.filter(ImageFilter.GaussianBlur(w * 0.12))
    return pin_shadows(ImageChops.add(im, glow))


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    raw = Image.open(sys.argv[1])
    for width in (360, 720):
        out = os.path.join("assets", f"bg-pegs-board-{width}.webp")
        finish(raw, width).save(out, "WEBP", quality=80, method=6)
        print(out, os.path.getsize(out), "bytes")


if __name__ == "__main__":
    main()
