#!/usr/bin/env python3
"""Game stage backdrop copies cut to each stage's own box (art lane, queue 149 item 5).

Each `.mg .mg-stage` backdrop is painted with cover fit into a box 528 css px wide on the desktop (1280 by 800 at 1x) and
326 css px wide on a 390 px phone (2x). Only the centre of the master is ever shown, so each stage gets two copies cut
from that same centre crop: a 1x copy at the desktop box (528 wide) and a 2x copy 760 wide with the phone's aspect
(1.17 overdraw on a 390 phone at 2x and 1.48 on a 320 phone at 2x; the desktop at 2x is soft, under the cap).
Output: assets/bg-<stage>-box-528.webp and assets/bg-<stage>-box-760.webp. Run from the repo root:
python3 tools/assets/stage-box-copies.py
"""
import os
import sys

from PIL import Image

DESK_W = 528
PHONE_W = 326
WIDE_2X = 760

# name: (master, desktop box height, phone box height)
STAGES = {
    "catch": (os.path.join("assets", "catch", "bg-catch-2400.png"), 416, 416),
    "draw": (os.path.join("assets", "draw", "bg-draw-2400.png"), 360, 360),
    "stack": (os.path.join("assets", "stack", "bg-stack-2400.png"), 384, 384),
    "whack": (os.path.join("assets", "whack", "bg-whack-2400.png"), 396, 360),
    "dig": (os.path.join("assets", "mines", "bg-mines-1600.png"), 392, 362),
}


def cover_crop(im, w, h):
    """The part of im that a cover fit into w by h shows: a centred crop with the box's aspect."""
    sw, sh = im.size
    scale = max(w / sw, h / sh)
    cw, ch = w / scale, h / scale
    left, top = (sw - cw) / 2, (sh - ch) / 2
    return im.crop((round(left), round(top), round(left + cw), round(top + ch)))


def main():
    for name, (master, desk_h, phone_h) in STAGES.items():
        im = Image.open(master).convert("RGB")
        desk = cover_crop(im, DESK_W, desk_h).resize((DESK_W, desk_h), Image.LANCZOS)
        wide_h = round(WIDE_2X * phone_h / PHONE_W)
        wide = cover_crop(im, PHONE_W, phone_h).resize((WIDE_2X, wide_h), Image.LANCZOS)
        for img, suffix in ((desk, "528"), (wide, "760")):
            out = os.path.join("assets", f"bg-{name}-box-{suffix}.webp")
            img.save(out, "WEBP", quality=90, method=6)
            print(f"{os.path.basename(out)}: {os.path.getsize(out)} bytes ({img.size[0]} by {img.size[1]}) from {master}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
