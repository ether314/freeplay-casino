#!/usr/bin/env python3
"""The Gem Rush desktop stage's 1x picture, encoded once from its true master (art lane, queue 401 item 2; corrected in queue 402).

The shipped picture is the PNG master (stage-gem.png, the render) with two passes on top: the contact shadows under the crystal
bases (gemrush-contact.py, darkness() on the lowest crystal of each column), then the caustic light pools (stage-caustic-desktop.py,
add_pools). Each pass was applied to a decoded WebP, so the shipped file was several encodes deep, and `stage-gem.webp` was
encoded at q90 each time.

`truth()` is the picture before any encode: contact on the PNG, then the pools, in whole 8-bit values. It is the reference the
probe (tools/playtest/machine-draws.cjs) measures this copy against. The copy is one encode of it, at the shipped quality, 90.

Two mistakes are on record. Commit 3fc02f95 wrote the picture from the PNG with the pools only, so it left out the contact
shadows: the bases lost their shading and the crystal feet their highlights, and the figures it reported were against a reference that
left them out too. This version restores them.

Do not run stage-caustic-desktop.py for the 1x again: it pools the picture it reads, so it would add the pools twice.

Run from the repo root (Pillow and numpy):
    python3 tools/assets/stage-gem-1x-pooled.py
"""
import importlib.util
import os

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
MACHINE = os.path.join(HERE, "..", "..", "assets", "machine")


def _load(name, file):
    spec = importlib.util.spec_from_file_location(name, os.path.join(HERE, file))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)  # both files run their passes only under __main__
    return mod


caustic = _load("caustic", "stage-caustic-desktop.py")
contact = _load("contact", "gemrush-contact.py")


def truth(png_path, quiet=False):
    """The 1x picture before its encode: contact shadows on the PNG, then the caustic pools, as 8-bit values."""
    png = Image.open(png_path).convert("RGBA")
    rgb = np.asarray(png.convert("RGB"))
    lo, hi = contact.CRYSTAL_BAND[0], contact.CRYSTAL_BAND[1]
    env = contact.lowest_crystal_per_column(rgb, lo, hi)
    d = contact.darkness(rgb.shape[:2], env, 1)
    shaded = np.clip(np.round(rgb.astype(float) * (1.0 - d[..., None])), 0, 255)
    base = np.concatenate([shaded, np.asarray(png)[..., 3:4].astype(float)], axis=2)
    out = caustic.add_pools(base, 1)
    lift = caustic.check(base, out, 1)  # the pass's own guards: wall rows, floor lift, no pixel over 60 levels, alpha
    if not quiet:
        print("pool check passed; the most any pixel lifts is %.1f levels" % lift.max())
    return Image.fromarray(np.clip(np.round(out), 0, 255).astype(np.uint8), "RGBA")


if __name__ == "__main__":
    img = truth(os.path.join(MACHINE, "stage-gem.png"))
    dst = os.path.join(MACHINE, "stage-gem.webp")
    img.save(dst, "WEBP", quality=90, method=6)
    print("wrote", os.path.normpath(dst), img.size, os.path.getsize(dst), "bytes")
