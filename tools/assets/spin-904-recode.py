#!/usr/bin/env python3
"""The 904 px SPIN pictures for 3x phones, re-encoded smaller (art lane, round 184, item HI).

The 3x phone SPIN (css/scene.css, the 2.5 device pixel rule) draws `spin-gem-904.webp` and `spin-gem-boost-904.webp` at about 902 device px,
and they are the largest SPIN files a phone loads (95 KB and 91 KB). Each is re-encoded at WebP quality 92 and measured against the current
picture at its drawn size, with the lane's SPIN bar (a mean difference of at most 1 level of 255, and a 99th percentile of at most 8):

  Gem Rush 904:  quality 92 -> 61% of the bytes (saves 36 KiB), mean 0.97 levels, 99th percentile 5
                 (quality 90 fails: mean 1.11; quality 94 saves only 21 KiB)
  Boost 904:     quality 92 -> 63% of the bytes (saves 33 KiB), mean 0.96 levels, 99th percentile 6

The Gem Rush mean is 0.03 levels under the bar: the margin is recorded here. Run once from the repo root: a second run encodes the already
re-encoded picture again, so the script writes only when the bar is met, and it is not meant to be repeated.

Usage: python3 tools/assets/spin-904-recode.py     (needs Pillow and numpy)
"""
import io
import os

import numpy as np
from PIL import Image

MACHINE = os.path.join("assets", "machine")
GROUND = (30, 20, 40)  # the SPIN's dark ground behind the pill
DRAWN = 902  # device px: the 904 pictures at a 3x phone's SPIN width
QUALITY = 92
FILES = ["spin-gem-904.webp", "spin-gem-boost-904.webp"]


def over(im):
    bg = Image.new("RGBA", im.size, GROUND + (255,))
    return Image.alpha_composite(bg, im).convert("RGB")


def scaled(im, width):
    height = max(1, round(width * im.height / im.width))
    return im.convert("RGBa").resize((width, height), Image.LANCZOS).convert("RGBA")


def main():
    failed = []
    for name in FILES:
        path = os.path.join(MACHINE, name)
        current = Image.open(path).convert("RGBA")
        before = os.path.getsize(path)
        ref = np.asarray(over(scaled(current, DRAWN)), dtype=np.int32)
        buf = io.BytesIO()
        current.save(buf, "WEBP", quality=QUALITY, method=6)
        encoded = Image.open(io.BytesIO(buf.getvalue())).convert("RGBA")
        diff = np.abs(ref - np.asarray(over(scaled(encoded, DRAWN)), dtype=np.int32))
        mean, p99 = float(diff.mean()), float(np.percentile(diff, 99))
        ok = mean <= 1.0 and p99 <= 8
        after = len(buf.getvalue())
        print(f"{name} at quality {QUALITY}: {after} bytes ({after / before * 100:.0f}% of {before}), saves {(before - after) / 1024:.1f} KiB, "
              f"mean {mean:.2f} levels, 99th percentile {p99:.0f} {'ok' if ok else 'FAILS THE BAR, not written'}")
        if not ok:
            failed.append(name)
            continue
        with open(path, "wb") as f:
            f.write(buf.getvalue())
    return 1 if failed else 0


if __name__ == "__main__":
    raise SystemExit(main())
