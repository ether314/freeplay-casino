#!/usr/bin/env python3
"""The Gem Rush desktop stage's 1x picture, encoded once from its pooled master (art lane, queue 401 item 2).

`stage-gem.webp` was a second-generation encode. The caustic pools (stage-caustic-desktop.py, round twenty-five) were added to the
decoded q90 picture, and the result was encoded at q90 again. Against the pooled master it read 38.3 to 38.4 dB at the four boxes
it is drawn in (slots and gem3d at 1x), under the 39 dB bar. From the PNG in one encode it reads 42.3 dB or more, at 49 KB (the
shipped file was 43 KB). The quality is the shipped one, 90 (method 6).

The pooled master is the PNG (contact shadows, no pools) with the same pools `add_pools` adds. The pools are not in the PNG, so
measure the copy against `add_pools(stage-gem.png)`, as tools/playtest/machine-draws.cjs does for this file.

Do not run stage-caustic-desktop.py again for the 1x: it pools the picture it reads, so it would add the pools twice. Its 2x and
tablet pictures are unchanged here.

Run from the repo root (Pillow and numpy):
    python3 tools/assets/stage-gem-1x-pooled.py
"""
import importlib.util
import os

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
MACHINE = os.path.join(HERE, "..", "..", "assets", "machine")

spec = importlib.util.spec_from_file_location("caustic", os.path.join(HERE, "stage-caustic-desktop.py"))
caustic = importlib.util.module_from_spec(spec)
spec.loader.exec_module(caustic)  # its main() runs only under __main__


def pooled(png_path):
    """The pooled 1x picture from the PNG master, with the caustic pass's own checks."""
    base = np.asarray(Image.open(png_path).convert("RGBA")).astype(float)
    out = caustic.add_pools(base, 1)
    lift = caustic.check(base, out, 1)  # the same guards as the shipped pass: wall rows, floor lift, no pixel over 60 levels, alpha
    print("pool check passed; the most any pixel lifts is %.1f levels" % lift.max())
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8), "RGBA")


if __name__ == "__main__":
    img = pooled(os.path.join(MACHINE, "stage-gem.png"))
    dst = os.path.join(MACHINE, "stage-gem.webp")
    img.save(dst, "WEBP", quality=90, method=6)
    print("wrote", os.path.normpath(dst), img.size, os.path.getsize(dst), "bytes")
