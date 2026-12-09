#!/usr/bin/env python3
"""Checks every machine copy against its master, at the copy's own size (art lane, queue 427 item 4).

machine-draws.cjs measures the copies a page draws, at the boxes it draws them in. This checks the files: each webp copy in
assets/machine/ and assets/symbols-3d/webp/ is compared with its PNG master, at the copy's own size. The master is resampled to that size
with the probe's method (RGBa Lanczos, both composited over (30, 20, 40)), and the PSNR is printed with the copy's bytes.

A copy pairs with the master whose name is the copy's name without a size suffix: `tile-gem-rush-240.webp` with `tile-gem-rush.png`,
`spin-gem-boost-304-q100.webp` with `spin-gem-boost.png`. The suffix must be the copy's width, so `coin-stack-1.webp` (a variant, not a
256 px size) has no master of its own and is not measured. A master smaller than the copy is not measured either: an upscaled master
measures the upscale, not the copy. Those copies are judged at their drawn box by machine-draws.

The check fails (exit 1) only on a copy under 39 dB that is not in KNOWN. KNOWN lists the copies already under the bar when the check was
written (2026-12-04), each with its reason and the queue item that fixes or settles it, so a new regression fails and a known one is
tracked. A copy under 41 dB but over 39 prints UNDER TARGET and does not fail. ACCEPTED pairs are known differences that are not defects.

Usage: python3 tools/playtest/master-check.py     (run from the repo root; needs Pillow with WebP support and numpy; a few seconds)
"""
import math
import os
import re
import sys

import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
GROUND = (30, 20, 40, 255)
TARGET = 41.0
BAR = 39.0
ASPECT_TOLERANCE = 0.01

# (copy directory, master directory)
PAIRS = [("assets/machine", "assets/machine"), ("assets/symbols-3d/webp", "assets/symbols-3d")]

# a copy derived from a shipped webp rather than its PNG: the shipped stage render carries the contact shadows, so the PNG differs
REFERENCE = {
    "assets/machine/stage-gem-800.webp": "assets/machine/stage-gem.webp",
    "assets/machine/stage-gem-portrait-600.webp": "assets/machine/stage-gem-portrait.webp",
}

# known differences that are not defects; a pair listed here reports its figure and does not fail
ACCEPTED = {
    "assets/machine/stage-gem.webp": "the shipped stage render carries the contact-shadow pass (tools/assets/gemrush-contact.py), which the PNG does not",
    "assets/machine/stage-gem-portrait.webp": "the shipped portrait stage carries the contact-shadow pass, which the PNG does not",
    "assets/machine/coin-pile.webp": "queue 428 item 1: an unused 512 base copy (no route loads it); the generator's quality 95 gives about 39.8 dB, and a lossless copy would add about 37 KB that nothing draws (tools/assets/coin-pile-base.py)",
    "assets/machine/window-bezel.webp": "queue 428 item 9: now only the fallback for densities outside the bands in css/scene.css (below 1 and above 4); its own 480 px size reads 38.2 dB, and at 1x to 4x zoom 1 it draws at 123 to 494 device px (tools/playtest/bezel-boxes.py: 50.5, 44.1, 41.0 and 39.8 dB)",
    "assets/machine/spin-gem.webp": "queue 428 item 6: the base SPIN face at 1280 by 720 at 2x: 40.6 dB at its drawn 180 device px (machine-draws, slots); under 39 dB only at its own size",
    "assets/machine/spin-gem-192.webp": "queue 428 item 6: the 1x tablet SPIN face: 39.9 dB at its drawn 138 device px (768 by 1024 at 1x); 38.2 dB at its own size",
    "assets/machine/spin-gem-216-q100.webp": "queue 428 item 6: the 1.5x SPIN face for 741 to 900 px high: 40.8 dB at 145 device px (1280 by 800) and 40.0 at 166 (1440 by 900); 38.7 dB at its own size",
    "assets/machine/spin-gem-320.webp": "queue 428 item 6: the 2x SPIN face for 821 to 900 px high: 41.0 dB at its drawn 221 device px (1440 by 900); 38.9 dB at its own size",
    "assets/machine/spin-gem-384.webp": "queue 428 item 6: the 1x phone SPIN face: 43.5 dB at its drawn 301 device px (390 by 844 at 1x); 38.9 dB at its own size",
    "assets/machine/spin-gem-boost-384.webp": "queue 428 item 6: the 1x phone Boost SPIN face: 43.1 dB at its drawn 301 device px (390 by 844 at 1x); 38.7 dB at its own size",
    "assets/machine/spin-gem-boost-560.webp": "queue 428 item 6: the 2x phone and sideways Boost SPIN face: 42.1 dB at its drawn 601 device px (390 by 844 at 2x); 38.7 dB at its own size",
}

# copies under 39 dB when the check was written; each is tracked to the queue item that fixes or settles it (queue 428 in the art notes)
KNOWN = {
    "assets/machine/spin-gem-boost.webp": "queue 428 item 6: the fallback at line 381 of css/scene.css, for the non-standard densities 1.49 to 1.5 and 2.49 to 2.5 that no rule covers: 38.6 dB at 207 device px (1920 by 1080 at 1.495 dppx) and 34.9 dB at 345 px (2.495); the standard 1.5 and 2.5 densities have their own rules, so the gap is recorded, not fixed",
}

SIZE_SUFFIX = re.compile(r"^-(\d+)(-q\d+)?$")


def resample(im, size):
    return im.convert("RGBa").resize(size, Image.LANCZOS).convert("RGBA")


def over_ground(im):
    bg = Image.new("RGBA", im.size, GROUND)
    return np.asarray(Image.alpha_composite(bg, im).convert("RGB")).astype(float)


def psnr(a, b):
    mse = np.mean((a - b) ** 2)
    return 99.0 if mse == 0 else 10 * math.log10(255 * 255 / mse)


def master_for(copy_stem, copy_width, master_dir):
    """The PNG whose name, with a size suffix equal to the copy's width, is the copy's name; None if there is none."""
    best = None
    for name in os.listdir(os.path.join(ROOT, master_dir)):
        if not name.endswith(".png"):
            continue
        stem = name[:-4]
        if copy_stem == stem:
            return os.path.join(master_dir, name)
        if copy_stem.startswith(stem):
            m = SIZE_SUFFIX.match(copy_stem[len(stem):])
            if m and int(m.group(1)) == copy_width and (best is None or len(stem) > len(best[0])):
                best = (stem, os.path.join(master_dir, name))
    return best[1] if best else None


def main():
    rows = []
    for copy_dir, master_dir in PAIRS:
        for name in sorted(os.listdir(os.path.join(ROOT, copy_dir))):
            if not name.endswith(".webp"):
                continue
            rel = os.path.join(copy_dir, name).replace(os.sep, "/")
            copy = Image.open(os.path.join(ROOT, rel)).convert("RGBA")
            master_rel = master_for(name[:-5], copy.width, master_dir)
            if master_rel is None:
                rows.append((rel, None, copy, None, "no PNG master of its own: not measured"))
                continue
            ref_rel = REFERENCE.get(rel, master_rel)
            ref = Image.open(os.path.join(ROOT, ref_rel)).convert("RGBA")
            if ref.width < copy.width:
                rows.append((rel, ref_rel, copy, None, "master is smaller than the copy: not measured here (machine-draws measures it at its drawn box)"))
                continue
            ref_aspect = ref.width / ref.height
            if abs(copy.width / copy.height - ref_aspect) > ASPECT_TOLERANCE * ref_aspect:
                rows.append((rel, ref_rel, copy, None, "aspect differs from its master: not measured"))
                continue
            value = psnr(over_ground(resample(ref, copy.size)), over_ground(copy))
            if rel in ACCEPTED:
                status = f"ACCEPTED: {ACCEPTED[rel]}"
            elif value < BAR:
                status = "KNOWN: " + KNOWN[rel] if rel in KNOWN else "FAIL: UNDER THE BAR, NOT KNOWN"
            elif value < TARGET:
                status = "UNDER TARGET"
            else:
                status = "ok"
            rows.append((rel, ref_rel, copy, value, status))

    fails = under = accepted = known = unpaired = 0
    for rel, ref_rel, copy, value, status in rows:
        size = f"{copy.width}x{copy.height}"
        size_bytes = os.path.getsize(os.path.join(ROOT, rel))
        if value is None:
            print(f"{rel:52s} {size:>10s} {size_bytes:>8d} B  {status}")
            unpaired += 1
            continue
        print(f"{rel:52s} {size:>10s} {size_bytes:>8d} B  {value:6.2f} dB  vs {ref_rel:40s} {status}")
        fails += status.startswith("FAIL")
        under += status == "UNDER TARGET"
        accepted += status.startswith("ACCEPTED")
        known += status.startswith("KNOWN")
    measured = sum(1 for r in rows if r[3] is not None)
    print(f"master check: {measured} copies measured, {under} under the 41 dB target, {accepted} accepted, {known} known under the 39 dB bar, "
          f"{unpaired} not measured, {fails} new under the 39 dB bar")
    return 1 if fails else 0


if __name__ == "__main__":
    sys.exit(main())
