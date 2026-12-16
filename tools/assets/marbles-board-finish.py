#!/usr/bin/env python3
"""Grade the Marble Race board render and write the two canvas backdrops (art lane, 2026-12-15, queue item 10).

    python3 tools/assets/marbles-board-finish.py RAW.png

RAW.png is the output of tools/assets/marbles-board.py (opaque, 2:3, 1440 by 2160). It is given a soft vignette and a cone of light from above (the old backdrop's idea, kept), it is written as assets/bg-marbles-1440.webp (for 1.5x and up) and assets/bg-marbles-720.webp (1x),
the two files js/games/marbles.js paints into its 360 by 540 canvas with a cover fit. Nothing else loads them: the lobby tile and the page scene use the ladder copies
(bg-marbles-wide-*, bg-marbles-phone-*), made from assets/marbles/bg-marbles-1440.png by tools/assets/backdrop-ladders.py, which this does not touch.
"""
import os
import sys

from PIL import Image, ImageChops, ImageDraw, ImageEnhance, ImageFilter


def vignette(size, strength):
    w, h = size
    mask = Image.new("L", (w // 4, h // 4), 0)
    d = ImageDraw.Draw(mask)
    d.ellipse([-w // 10, -h // 12, w // 4 + w // 10, h // 4 + h // 12], fill=255)
    mask = mask.filter(ImageFilter.GaussianBlur(w // 10)).resize(size, Image.LANCZOS)
    return mask.point(lambda v: int(255 - (255 - v) * strength))


def finish(raw, width):
    im = raw.convert("RGB").resize((width, width * 3 // 2), Image.LANCZOS)
    im = ImageEnhance.Contrast(im).enhance(1.06)
    im = ImageEnhance.Color(im).enhance(1.08)
    v = vignette(im.size, 0.6)
    dark = Image.new("RGB", im.size, (3, 1, 12))
    im = Image.composite(im, dark, v)
    # a cone of pale light falling from above the run, as the old backdrop had
    cone = Image.new("L", im.size, 0)
    d = ImageDraw.Draw(cone)
    w, h = im.size
    d.polygon([(w * 0.18, 0), (w * 0.82, 0), (w * 0.98, h * 0.62), (w * 0.02, h * 0.62)], fill=60)
    cone = cone.filter(ImageFilter.GaussianBlur(w * 0.09))
    tint = Image.new("RGB", im.size, (120, 110, 200))
    glow = Image.composite(tint, Image.new("RGB", im.size, (0, 0, 0)), cone)
    return ImageChops.add(im, glow)


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    raw = Image.open(sys.argv[1])
    for width, name in ((720, "bg-marbles-720.webp"), (1440, "bg-marbles-1440.webp")):
        out = os.path.join("assets", name)
        # the render has no denoiser (this Blender build has none), so a faint grain is left; a light blur and quality 72 keep the file small without softening the edges that matter
        finish(raw.filter(ImageFilter.GaussianBlur(0.7)), width).save(out, "WEBP", quality=72, method=6)
        print(out, os.path.getsize(out), "bytes")


if __name__ == "__main__":
    main()
