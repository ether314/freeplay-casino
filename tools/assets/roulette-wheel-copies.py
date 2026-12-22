#!/usr/bin/env python3
"""The Roulette lobby tile's smaller wheel copies, cut from assets/machine/roulette-wheel.png (tools/assets/roulette-model.py).

The tile is a 180 CSS px box (`.mini-wheel.mini-wheel-3d` in css/scene.css): 192 px serves 1x, 256 px 1.08 to 1.49x, 384 px 1.5 to 2.99x.
and the 576 px copy 3x and up; that one is also recorded in tools/assets/near-lossless.json, so near-lossless-copies.py --check gates it.

Each copy takes the smallest cwebp near-lossless level whose reading at every box it is drawn at reaches TARGET (42.0 dB, the lane's bar;
reading = copy against master, both resized to the drawn box with premultiplied Lanczos over the lobby's dark ground). Where a lossless copy
itself cannot reach it (the browser's own resize costs more than the encoding: 192 px drawn at 180, 384 px stretched to 394), the level must
stay within 1 dB of the lossless reading instead. These replace roulette-wheel-{192,256,384-lossless,576}.py, which wrote the flat wheel of 2026-11-24 lossless.

Usage: python3 tools/assets/roulette-wheel-copies.py     (from the repo root; needs cwebp, Pillow and numpy)
"""
import json
import math
import os
import shutil
import subprocess
import tempfile

import numpy as np
from PIL import Image

MACHINE = os.path.join("assets", "machine")
MASTER = os.path.join(MACHINE, "roulette-wheel.png")
# (file, width, the device-pixel boxes it is drawn at: docs/lanes/art-copies.md)
COPIES = [
    ("roulette-wheel-192.webp", 192, (180, 189)),
    ("roulette-wheel-256.webp", 256, (198, 225, 234)),
    ("roulette-wheel-384.webp", 384, (270, 360, 394)),
    ("roulette-wheel.webp", 576, (540, 562, 576, 585, 608, 630, 652, 675, 698, 720)),
]
STATE = os.path.join("tools", "assets", "near-lossless.json")
GROUND = (30, 20, 40, 255)
TARGET = 42.0


def resample(im, size):
    return im.convert("RGBa").resize((size, size), Image.LANCZOS).convert("RGBA")


def over_ground(im):
    bg = Image.new("RGBA", im.size, GROUND)
    return np.asarray(Image.alpha_composite(bg, im).convert("RGB")).astype(float)


def psnr(a, b):
    mse = np.mean((a - b) ** 2)
    return 99.0 if mse == 0 else 10 * math.log10(255 * 255 / mse)


def main():
    master = Image.open(MASTER).convert("RGBA")
    tmp = tempfile.mkdtemp(prefix="wheel-copies-")
    for name, width, boxes in COPIES:
        src = os.path.join(tmp, "src.png")
        resample(master, width).save(src)
        out = os.path.join(tmp, "out.webp")

        def encode(args):
            subprocess.run(["cwebp", "-quiet", *args, "-m", "6", src, "-o", out], check=True)
            copy = Image.open(out).convert("RGBA")
            return [psnr(over_ground(resample(master, b)), over_ground(resample(copy, b))) for b in boxes]

        floor = [min(TARGET, r - 1.0) for r in encode(["-lossless"])]
        for label, args, level in [(f"near-lossless {n}", ["-near_lossless", str(n)], n) for n in (20, 40, 60, 80)] + [("lossless", ["-lossless"], 100)]:
            readings = encode(args)
            if all(r >= f for r, f in zip(readings, floor)):
                break
        size = os.path.getsize(out)
        shutil.copy(out, os.path.join(MACHINE, name))
        print(f"{name}: {size} bytes, {label}; " + ", ".join(f"{r:.1f} dB at {b}" for r, b in zip(readings, boxes)))
        if name == "roulette-wheel.webp":
            with open(STATE) as fh:
                state = json.load(fh)
            state[name].update(bytes=size, level=level, reading=round(min(readings), 1))
            with open(STATE, "w") as fh:
                json.dump(state, fh, indent=1, sort_keys=True)
                fh.write("\n")


if __name__ == "__main__":
    main()
