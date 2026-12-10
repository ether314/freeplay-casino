#!/usr/bin/env python3
"""Small copies of the Pack Rip pack pictures for the set rack's chips (art lane, queue 573 item 150).

js/games/packrip.js draws each set's pack as a chip in the rack beside the pack: 18 CSS px wide (a rack of more than ten sets holds nine chips and an "All" chip, so the rack's `data-n` is
10, and css/packrip.css gives `.pr-rack[data-n='10'] .pr-chipimg` 18 px). The chip took `pack-<tier>-200.webp` (200 by 313 px, 9 to 13 KB, a lossy copy that reads 47 dB at the 18 px box but
41 dB at 36 px and 37.7 dB at 54 px), so a 3x phone loaded nine of them (95 KB, more than half the page) to draw boxes of 54 by 84 device px.

This writes three copies of every pack picture, `pack-<tier>-<w>.webp`, for w in WIDTHS (24, 48 and 72 px wide), and the chip's `srcset` lists them with density descriptors
(`... 1x, ... 2x, ... 3x, <the 200 px copy> 4x`), so the browser takes the first at or above its density: 24 px at 1x, 48 px above 1x to 2x, 72 px above 2x to 3x, and the 200 px copy
above 3x (a 72 px copy read 35 dB at the 56 to 70 px boxes of a 3.5x phone, only 3 to 28 percent over the box, and a 96 px copy at 15 KB costs more than the 200 px one). A copy is read at every
device box it draws: 14 to 18 px, 20 to 36 px, 38 to 54 px.

Each copy is cut from the set's own full picture (`pack-<tier>.webp`, 560 by 875) with premultiplied Lanczos and saved with cwebp near-lossless (`-lossless -near_lossless N -m 6`) at the lowest N
from LEVELS at which it reads FLOOR dB or better at every box it draws: the copy and the full picture are both resized to the box, composited over the lobby's dark ground (30, 20, 40) and
compared with PSNR, the method of the lane's other generators. A copy that no level brings to FLOOR is written lossless. (Lossy copies of these small foil pictures read 28 to 33 dB even at
quality 100, and two copies of 64 and 128 px for all the chips read 34 to 40 dB even lossless: a copy 0 to 20 percent over its box reads low against a resample of the master, so each
density takes its own copy.) The sheet's 52 px tiles (`pr-pickimg`) keep the 200 px copy.

Usage (from the repo root; needs cwebp (apt: webp), Pillow with WebP support and numpy):
    python3 tools/assets/packrip-thumbs.py                 # prints the plan (each set and tier: level, bytes, lowest reading), writes nothing
    python3 tools/assets/packrip-thumbs.py --write         # writes the copies
    python3 tools/assets/packrip-thumbs.py --check         # re-reads every written copy from disk: exit 1 under FLOOR or a missing copy
"""
import glob
import io
import math
import os
import re
import subprocess
import sys
import tempfile

from concurrent.futures import ProcessPoolExecutor

import numpy as np
from PIL import Image

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
PACKS = os.path.join(ROOT, "assets", "packrip")
GROUND = (30, 20, 40, 255)
FLOOR = 42.0   # the lane's bar is 41.5; half a dB over it, as the backdrop ladders keep
LEVELS = (20, 40, 60, 80)   # cwebp -near_lossless, lowest first; none of them reading FLOOR means lossless
ASPECT = 875 / 560
CHIP = 18      # CSS px: .pr-rack[data-n='10'] .pr-chipimg
DESCRIPTORS = {24: 1, 48: 2, 72: 3}   # copy width: the density descriptor its `srcset` entry carries (js/games/packrip.js chipImg); above 3x the 200 px copy serves
WIDTHS = tuple(DESCRIPTORS)
DENSITIES = [0.75 + 0.125 * k for k in range(27)]   # 0.75 to 4.0, the densities a phone, a tablet or a laptop (zoomed in or out) has


def boxes(width):
    """The device widths of the chip at the densities this copy serves: the density descriptors at or above the page's density, the first one wins."""
    x = DESCRIPTORS[width]
    lower = max([v for v in DESCRIPTORS.values() if v < x], default=0)
    return sorted({round(CHIP * d) for d in DENSITIES if (lower < d <= x) or (x == 1 and d <= 1)})


def height(width):
    return round(width * ASPECT)


def box_height(b):
    return round(b * ASPECT)


def prem(im, size):
    return im.convert("RGBa").resize(size, Image.LANCZOS).convert("RGBA")


def over(im):
    bg = Image.new("RGBA", im.size, GROUND)
    return np.asarray(Image.alpha_composite(bg, im).convert("RGB")).astype(np.float64)


def psnr(a, b):
    mse = float(((a - b) ** 2).mean())
    return 99.0 if mse == 0 else 10 * math.log10(255 * 255 / mse)


def reading(full, copy, width):
    worst = 99.0
    for b in boxes(width):
        size = (b, box_height(b))
        worst = min(worst, psnr(over(prem(full, size)), over(prem(copy, size))))
    return worst


def encode(src, level):
    """cwebp near-lossless at `level`, or plain lossless for None."""
    with tempfile.TemporaryDirectory() as tmp:
        png, out = os.path.join(tmp, "in.png"), os.path.join(tmp, "out.webp")
        src.save(png)
        args = ["cwebp", "-quiet", "-lossless", "-m", "6"] + (["-near_lossless", str(level)] if level is not None else [])
        subprocess.run(args + [png, "-o", out], check=True)
        with open(out, "rb") as fh:
            return fh.read()


def sources():
    for full in sorted(glob.glob(os.path.join(PACKS, "*", "pack-*.webp"))):
        name = os.path.basename(full)
        if re.fullmatch(r"pack-[a-z]+\.webp", name):
            yield full


def target(full, width):
    return full.replace(".webp", f"-{width}.webp")


def plan(full, width):
    src_full = Image.open(full).convert("RGBA")
    src = prem(src_full, (width, height(width)))
    for level in list(LEVELS) + [None]:
        data = encode(src, level)
        r = reading(src_full, Image.open(io.BytesIO(data)).convert("RGBA"), width)
        if r >= FLOOR:
            return level, data, r
    return None, data, r


def check():
    bad = n = 0
    for full in sources():
        src_full = Image.open(full).convert("RGBA")
        for w in WIDTHS:
            p = target(full, w)
            if not os.path.exists(p):
                print(f"MISSING {os.path.relpath(p, ROOT)}")
                bad += 1
                continue
            r = reading(src_full, Image.open(p).convert("RGBA"), w)
            n += 1
            if r < FLOOR:
                print(f"LOW {os.path.relpath(p, ROOT)}: {r:.1f} dB")
                bad += 1
    print(f"RESULT packrip-thumbs: {n} copies re-measured, {bad} missing or under {FLOOR} dB")
    return 1 if bad else 0


def job(args):
    full, w = args
    level, data, r = plan(full, w)
    return full, w, level, data, r


def main():
    if "--check" in sys.argv:
        return check()
    write = "--write" in sys.argv
    work = [(full, w) for full in sources() for w in WIDTHS]
    with ProcessPoolExecutor(int(os.environ.get("JOBS", "4"))) as ex:
        results = list(ex.map(job, work))
    total = {w: 0 for w in WIDTHS}
    lowest = 99.0
    for full, w, level, data, r in results:
        total[w] += len(data)
        lowest = min(lowest, r)
        bx = boxes(w)
        print(f"{os.path.relpath(target(full, w), ROOT)}: {'lossless' if level is None else 'near-lossless ' + str(level)}, {len(data)} bytes, {r:.1f} dB at {len(bx)} boxes {bx[0]} to {bx[-1]} px")
        if write:
            with open(target(full, w), "wb") as fh:
                fh.write(data)
    print(f"RESULT packrip-thumbs: {'wrote' if write else 'would write'} {sum(total.values())} bytes ({', '.join(f'{w} px {t}' for w, t in total.items())}), lowest reading {lowest:.1f} dB")
    return 0


if __name__ == "__main__":
    sys.exit(main())
