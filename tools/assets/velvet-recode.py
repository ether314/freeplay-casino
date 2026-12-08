# Gem Rush's reel velvet, re-encoded smaller (art lane, round-seventy-eight item T78-E). The velvet is the reels' background texture on the
# flat machine and on Boost (the same picture, under Boost's blend). It is re-encoded as WebP at quality 90 (method 6), which saves about 15 KB.
# Quality 88 and below flatten its fine grain (at 86 the file drops to 2.7 KB), so the step is 90: the mean difference from the current
# picture is at most 1 level of 255 and the 99th percentile at most 8 levels. Measured when this was written: mean 0.94, 99th percentile 4,
# 14.8 KB saved; a side-by-side keeps the grain.
#
# Run from the repo root (Pillow and numpy, as the other lane scripts). It reads the current picture, so run it once: a second run
# encodes the already re-encoded picture again.
#   python3 tools/assets/velvet-recode.py
import io
import os

import numpy as np
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")
PATH = os.path.join(ROOT, "assets", "machine", "reel-velvet.webp")
QUALITY = 90  # queue 584 item 1 raised the shipped copy to quality 95 (42.8 dB at the lobby box; 41.3 at 90); this script is the old step and is not to be run again
MAX_MEAN, MAX_P99 = 1.0, 8.0

src = Image.open(PATH).convert("RGB")
base = np.asarray(src).astype(float)
buf = io.BytesIO()
src.save(buf, "WEBP", quality=QUALITY, method=6)
buf.seek(0)
out = np.asarray(Image.open(buf).convert("RGB")).astype(float)
d = np.abs(out - base)
mean, p99 = float(d.mean()), float(np.percentile(d, 99))
assert mean <= MAX_MEAN and p99 <= MAX_P99, f"reel-velvet.webp: the re-encode differs too much (mean {mean:.2f}, 99th percentile {p99:.1f})"
saved = os.path.getsize(PATH) - len(buf.getvalue())
with open(PATH, "wb") as f:
    f.write(buf.getvalue())
print(f"wrote {os.path.normpath(PATH)}: {len(buf.getvalue())} bytes, {saved / 1024:.1f} KB smaller; mean difference {mean:.2f}, 99th percentile {p99:.1f}")
