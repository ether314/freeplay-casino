#!/usr/bin/env python3
"""Pegs board backdrop copies cut to the board's own box (art lane, queue 149 item 2).

js/games/pachinko.js paints its backdrop into a 360 by 540 logical canvas with cover fit, so only the centre
667 by 1000 of the 1200 by 1000 master (and of the 2400 by 2000 master) is ever shown. These copies are that same
centre crop resized to the box: assets/bg-pegs-board-360.webp (1x) and assets/bg-pegs-board-720.webp (2x), so
the overdraw is 1.0 at both. Run from the repo root: python3 tools/assets/pegs-board-copies.py
"""
import os
import sys

from PIL import Image

BOARD_W, BOARD_H = 360, 540
JOBS = [
    (os.path.join("assets", "pegs", "bg-pegs-1200.png"), 360, os.path.join("assets", "bg-pegs-board-360.webp")),
    (os.path.join("assets", "pegs", "bg-pegs-2400.png"), 720, os.path.join("assets", "bg-pegs-board-720.webp")),
]


def cover_crop(im, w, h):
    """The part of im that a cover fit into w by h shows: a centred crop with the box's aspect."""
    sw, sh = im.size
    scale = max(w / sw, h / sh)
    cw, ch = w / scale, h / scale
    left, top = (sw - cw) / 2, (sh - ch) / 2
    return im.crop((round(left), round(top), round(left + cw), round(top + ch)))


def main():
    # SUPERSEDED 2026-12-15 (art lane, queue item 9): the board backdrop is now a render of its own, made by tools/assets/pachinko-board.py and
    # pachinko-board-finish.py. This script would overwrite those two files with the old centre crop, so it refuses to run.
    sys.exit("pegs-board-copies.py is superseded by tools/assets/pachinko-board.py and pachinko-board-finish.py: running it would overwrite the rendered board")
    for src, scale_w, out in JOBS:
        im = Image.open(src).convert("RGB")
        scale_h = scale_w * BOARD_H // BOARD_W
        crop = cover_crop(im, BOARD_W, BOARD_H)
        board = crop.resize((scale_w, scale_h), Image.LANCZOS)
        board.save(out, "WEBP", quality=90, method=6)
        print(f"{os.path.basename(out)}: {os.path.getsize(out)} bytes ({board.size[0]} by {board.size[1]}) from {src}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
