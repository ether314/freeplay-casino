#!/usr/bin/env python3
"""Game stage backdrop copies cut to each stage's own box (art lane, queue 149 item 5, reworked in queue 150 item 2).

Each `.mg .mg-stage` backdrop is painted with cover fit into a box 528 css px wide on the desktop (1280 by 800 at 1x) and
326 css px wide on a 390 px phone (2x). Only the centre of the master is ever shown, so each stage gets two copies cut from
that same centre crop, encoded with `cwebp -sharp_yuv` (quality 90 for the desk copy, 95 for the 2x copy):
  - a 1x copy at its desk width, which is the box (528) for Catch and Quick Draw, and 1.25 times the box (660) for Stack,
    Whack and Gem Dig, because at the box itself those three read 40.2 to 41.0 dB against their own reference (below the
    42.0 floor), and a copy 1.25 times the box, resized back to the box, reads 42.4 to 44.3 dB;
  - a 2x copy 760 wide with the phone's aspect (1.17 overdraw on a 390 phone at 2x, 1.48 on a 320 phone at 2x).
Output: assets/bg-<stage>-box-<width>.webp. Run from the repo root: python3 tools/assets/stage-box-copies.py (needs cwebp).
"""
import os
import subprocess
import sys
import tempfile

from PIL import Image

PHONE_W = 326
WIDE_2X = 760

# name: (master, desk box width, desk copy width, desktop box height, phone box height)
STAGES = {
    "catch": (os.path.join("assets", "catch", "bg-catch-2400.png"), 528, 528, 416, 416),
    "draw": (os.path.join("assets", "draw", "bg-draw-2400.png"), 528, 528, 360, 360),
    "stack": (os.path.join("assets", "stack", "bg-stack-2400.png"), 528, 660, 384, 384),
    "whack": (os.path.join("assets", "whack", "bg-whack-2400.png"), 528, 660, 396, 360),
    "dig": (os.path.join("assets", "mines", "bg-mines-1600.png"), 528, 660, 392, 362),
}


def cover_crop(im, w, h):
    """The part of im that a cover fit into w by h shows: a centred crop with the box's aspect."""
    sw, sh = im.size
    scale = max(w / sw, h / sh)
    cw, ch = w / scale, h / scale
    left, top = (sw - cw) / 2, (sh - ch) / 2
    return im.crop((round(left), round(top), round(left + cw), round(top + ch)))


def encode_sharp(img, out, quality=90):
    """cwebp -sharp_yuv, the encoder the dB figures in docs/lanes/art.md were measured with."""
    with tempfile.TemporaryDirectory() as d:
        src = os.path.join(d, "in.png")
        img.save(src, "PNG")
        subprocess.run(["cwebp", "-quiet", "-q", str(quality), "-m", "6", "-sharp_yuv", src, "-o", out], check=True)


def main():
    for name, (master, desk_box, desk_w, desk_h, phone_h) in STAGES.items():
        im = Image.open(master).convert("RGB")
        desk = cover_crop(im, desk_box, desk_h).resize((desk_w, round(desk_h * desk_w / desk_box)), Image.LANCZOS)
        wide_h = round(WIDE_2X * phone_h / PHONE_W)
        wide = cover_crop(im, PHONE_W, phone_h).resize((WIDE_2X, wide_h), Image.LANCZOS)
        for img, width in ((desk, desk_w), (wide, WIDE_2X)):
            out = os.path.join("assets", f"bg-{name}-box-{width}.webp")
            # the 2x copy is encoded at 95: the whack 2x copy reads 41.98 dB at 90 and 44.38 at 95. The catch cave is soft-focus
            # rock: 42.1 dB at 90 (47 KB), and 95 would nearly double it
            encode_sharp(img, out, 95 if width == WIDE_2X and name != "catch" else 90)
            print(f"{os.path.basename(out)}: {os.path.getsize(out)} bytes ({img.size[0]} by {img.size[1]}) from {master}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
