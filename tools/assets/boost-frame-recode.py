# Gem Rush Boost's bronze frame, re-encoded smaller (art lane, round-eighty-eight item T88-B). It is the Boost route's frame, the same bronze
# frame that the flat machine's base frame is (tools/assets/frame-recode.py, round seventy-eight). It is re-encoded as WebP at quality 92
# (method 6), which saves about 12 KB. The frame has sharp gold edges, so its limit is looser than the backdrop's in
# tools/assets/stage-recode.py: the mean difference from the current picture is at most 1 level of 255, and the 99th percentile at most 8
# levels. Measured when this was written: mean 0.77, 99th percentile 8.0, 11.6 KB saved. The alpha channel must not change (it is checked).
#
# Run from the repo root (Pillow and numpy, as the other lane scripts). It reads the current picture, so run it once: a second run
# encodes the already re-encoded picture again.
#   python3 tools/assets/boost-frame-recode.py
import io
import os

import numpy as np
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")
PATH = os.path.join(ROOT, "assets", "machine", "gemrush-frame-boost.webp")
QUALITY = 92
MAX_MEAN, MAX_P99 = 1.0, 8.0

src = Image.open(PATH).convert("RGBA")
base = np.asarray(src).astype(float)
buf = io.BytesIO()
src.save(buf, "WEBP", quality=QUALITY, method=6)
buf.seek(0)
out = np.asarray(Image.open(buf).convert("RGBA")).astype(float)
d = np.abs(out[..., :3] - base[..., :3])
mean, p99 = float(d.mean()), float(np.percentile(d, 99))
assert mean <= MAX_MEAN and p99 <= MAX_P99, f"gemrush-frame-boost.webp: the re-encode differs too much (mean {mean:.2f}, 99th percentile {p99:.1f})"
assert np.array_equal(out[..., 3], base[..., 3]), "gemrush-frame-boost.webp: the alpha channel changed"
saved = os.path.getsize(PATH) - len(buf.getvalue())
with open(PATH, "wb") as f:
    f.write(buf.getvalue())
print(f"wrote {os.path.normpath(PATH)}: {len(buf.getvalue())} bytes, {saved / 1024:.1f} KB smaller; mean difference {mean:.2f}, 99th percentile {p99:.1f}")
