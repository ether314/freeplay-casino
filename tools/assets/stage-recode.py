# Gem Rush's portrait stage backdrop, re-encoded smaller (art lane, round-seventy-eight item T78-B). It is the largest picture on the flat
# machine's cold load (78 KB of the route's 547 KB of images). It is re-encoded as WebP at quality 88 (method 6), which saves about 19 KB.
# Checked before it writes: the mean difference from the current picture is under 1 level of 255 and the 99th percentile under 8 levels,
# below a visible step on this smooth backdrop. Measured when this was written: mean 0.78, 99th percentile 6, 18.8 KB saved.
#
# Run from the repo root (Pillow and numpy, as the other lane scripts). It reads the current picture, so run it once: a second run
# encodes the already re-encoded picture again.
#   python3 tools/assets/stage-recode.py
import io
import os

import numpy as np
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")
PATH = os.path.join(ROOT, "assets", "machine", "stage-gem-portrait.webp")
QUALITY = 88
MAX_MEAN, MAX_P99 = 1.0, 8.0

src = Image.open(PATH).convert("RGB")
base = np.asarray(src).astype(float)
buf = io.BytesIO()
src.save(buf, "WEBP", quality=QUALITY, method=6)
buf.seek(0)
out = np.asarray(Image.open(buf).convert("RGB")).astype(float)
d = np.abs(out - base)
mean, p99 = float(d.mean()), float(np.percentile(d, 99))
assert mean < MAX_MEAN and p99 < MAX_P99, f"stage-gem-portrait.webp: the re-encode differs too much (mean {mean:.2f}, 99th percentile {p99:.1f})"
saved = os.path.getsize(PATH) - len(buf.getvalue())
with open(PATH, "wb") as f:
    f.write(buf.getvalue())
print(f"wrote {os.path.normpath(PATH)}: {len(buf.getvalue())} bytes, {saved / 1024:.1f} KB smaller; mean difference {mean:.2f}, 99th percentile {p99:.1f}")
