#!/usr/bin/env python3
"""Mines grid backdrop copies cut to the grid's own square box (art lane, queue 149 item 4).

css/scene.css paints `.mn-screen .mn-grid` with cover fit into a square box: 330 css px on desktop, 264 on a 390 px
phone, 232 on the short-screen rule in css/app.css. The master is square, so the copies are the master resized to the
box itself: assets/bg-mines-grid-330.webp (1x) and assets/bg-mines-grid-660.webp (2x, which also covers the 264 css
phone grid at 2x with 1.25 overdraw). The parked Mines lobby tile is not touched. Run from the repo root:
python3 tools/assets/mines-grid-copies.py
"""
import os
import sys

from PIL import Image

MASTER = os.path.join("assets", "mines", "bg-mines-1600.png")
JOBS = [
    (330, os.path.join("assets", "bg-mines-grid-330.webp")),
    (660, os.path.join("assets", "bg-mines-grid-660.webp")),
]


def main():
    im = Image.open(MASTER).convert("RGB")
    for side, out in JOBS:
        grid = im.resize((side, side), Image.LANCZOS)
        grid.save(out, "WEBP", quality=90, method=6)
        print(f"{os.path.basename(out)}: {os.path.getsize(out)} bytes ({side} by {side}) from {MASTER}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
