#!/usr/bin/env python3
"""The 560 px SPIN pictures for 2x phones, re-encoded smaller (art lane, round 183, item GG).

The 2x phone SPIN (css/scene.css, the 1.5 to 2.49 device pixel rule) draws `spin-gem-560.webp` and `spin-gem-boost-560.webp` at about
470 device px. Re-encoding each at a lower WebP quality is measured against the current picture, at the drawn size, with the lane's SPIN bar
(earlier SPIN recodes: a mean difference of at most 1 level of 255, and a 99th percentile of at most 8 levels):

  Gem Rush 560:  quality 92 -> 84% of the bytes, mean 0.84 levels, 99th percentile 5 (quality 90 fails: mean 1.11)
  Boost 560:     quality 90 -> 81% of the bytes, mean 0.83 levels, 99th percentile 5 (quality 88 fails: mean 1.01)

That saves about 6 KB per picture, once per 2x phone visit. It is short of the third that the item asked for; it is made under the same bar
as the base SPIN recode (spin-recode.py, 5 KB). Run once from the repo root: a second run encodes the already re-encoded picture again.

Usage: python3 tools/assets/spin-560-recode.py     (needs Pillow and numpy)
"""
import io
import os

import numpy as np
from PIL import Image

MACHINE = os.path.join("assets", "machine")
GROUND = (30, 20, 40)  # the SPIN's dark ground behind the pill
DRAWN = 470  # device px: the 560 pictures at a 2x phone's SPIN width (235 CSS px)
PLAN = {"spin-gem-560.webp": 92, "spin-gem-boost-560.webp": 90}


def over(im):
    bg = Image.new("RGBA", im.size, GROUND + (255,))
    return Image.alpha_composite(bg, im).convert("RGB")


def scaled(im, width):
    height = max(1, round(width * im.height / im.width))
    return im.convert("RGBa").resize((width, height), Image.LANCZOS).convert("RGBA")


def main():
    failed = []
    for name, quality in PLAN.items():
        path = os.path.join(MACHINE, name)
        current = Image.open(path).convert("RGBA")
        before = os.path.getsize(path)
        ref = np.asarray(over(scaled(current, DRAWN)), dtype=np.int32)
        buf = io.BytesIO()
        current.save(buf, "WEBP", quality=quality, method=6)
        encoded = Image.open(io.BytesIO(buf.getvalue())).convert("RGBA")
        diff = np.abs(ref - np.asarray(over(scaled(encoded, DRAWN)), dtype=np.int32))
        mean, p99 = float(diff.mean()), float(np.percentile(diff, 99))
        ok = mean <= 1.0 and p99 <= 8
        print(f"{name} at quality {quality}: {len(buf.getvalue())} bytes ({len(buf.getvalue()) / before * 100:.0f}% of {before}), "
              f"mean {mean:.2f} levels, 99th percentile {p99:.0f} {'ok' if ok else 'FAILS THE BAR, not written'}")
        if not ok:
            failed.append(name)
            continue
        with open(path, "wb") as f:
            f.write(buf.getvalue())
    return 1 if failed else 0


if __name__ == "__main__":
    raise SystemExit(main())
