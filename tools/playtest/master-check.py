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
    "assets/machine/stage-gem-portrait-512.webp": "assets/machine/stage-gem-portrait.webp",
}

# known differences that are not defects; a pair listed here reports its figure and does not fail
ACCEPTED = {
    "assets/machine/stage-gem.webp": "the shipped stage render carries the contact-shadow pass (tools/assets/gemrush-contact.py), which the PNG does not",
    "assets/machine/stage-gem-portrait.webp": "the shipped portrait stage carries the contact-shadow pass, which the PNG does not",
}

# copies under 39 dB when the check was written; each is tracked to the queue item that fixes or settles it (queue 428 in the art notes)
KNOWN = {
    "assets/machine/coin-pile.webp": "queue 428 item 1: the 512 base copy lacks the sparkle glints its PNG and the drawn 80, 140 and 166 variants have (26.8 dB)",
    "assets/machine/coin-pile-m.webp": "queue 428 item 1: the 512 base copy lacks the sparkle glints its PNG has (27.8 dB)",
    "assets/machine/coin-pile-s.webp": "queue 428 item 1: the 512 base copy lacks the sparkle glints its PNG has (29.1 dB)",
    "assets/machine/coin-gold.webp": "queue 428 item 2: no page or stylesheet references this copy (only the .glb is loaded); remove it or record why it is kept (38.4 dB)",
    "assets/machine/coin-stack-80.webp": "queue 428 item 3: a small lossy copy at 37.8 dB at its own size; judge it at its drawn box and re-encode if it is drawn near 80 px",
    "assets/machine/logo-gem-rush.webp": "queue 428 item 4: the 480 px lossy copy reads 36.3 dB at its own size; judge each drawn box with logo-psnr.py and re-encode",
    "assets/machine/window-bezel.webp": "queue 428 item 5: a 480 px copy at 36.5 dB at its own size; judge its drawn box and re-encode if it is drawn near 480 px",
    "assets/machine/spin-gem.webp": "queue 428 item 6: the SPIN pill copies read 37.7 to 39.0 dB at their own size; judge each at its drawn box (picture-sizes.cjs slots) and re-encode the ones drawn near native",
    "assets/machine/spin-gem-192.webp": "queue 428 item 6: SPIN pill copy, 38.2 dB at its own size",
    "assets/machine/spin-gem-216-q100.webp": "queue 428 item 6: SPIN pill copy, 38.7 dB at its own size",
    "assets/machine/spin-gem-320.webp": "queue 428 item 6: SPIN pill copy, 38.9 dB at its own size",
    "assets/machine/spin-gem-384.webp": "queue 428 item 6: SPIN pill copy, 38.9 dB at its own size",
    "assets/machine/spin-gem-boost.webp": "queue 428 item 6: SPIN pill (Boost) copy, 37.7 dB at its own size",
    "assets/machine/spin-gem-boost-384.webp": "queue 428 item 6: SPIN pill (Boost) copy, 38.7 dB at its own size",
    "assets/machine/spin-gem-boost-560.webp": "queue 428 item 6: SPIN pill (Boost) copy, 38.7 dB at its own size",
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
