# Gem Rush Boost's SPIN picture for phones at 2.5 device pixels (the 784 pixel copy of the copper pill), re-encoded smaller (art lane, round
# eighty item T80-A). It is 76 KB as WebP. Quality 92 fails the mean limit (1.27 levels of 255); quality 94 passes, with a mean difference of
# 0.93 and a 99th percentile of 6, and saves 10.8 KB. The 1x copy (spin-gem-boost.webp) saves only 4.0 KB at 94, below the 5 KB bar, so it
# is left as it is (decided with no change). A side-by-side at 784 px shows no visible change.
#
# Run from the repo root (Pillow and numpy, as the other lane scripts). It reads the current picture, so run it once: a second run
# encodes the already re-encoded picture again.
#   python3 tools/assets/boost-spin-recode.py
import io
import os

import numpy as np
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")
PATH = os.path.join(ROOT, "assets", "machine", "spin-gem-boost-784.webp")
QUALITY = 94
MAX_MEAN, MAX_P99 = 1.0, 8.0

src = Image.open(PATH).convert("RGBA")
base = np.asarray(src).astype(float)
buf = io.BytesIO()
src.save(buf, "WEBP", quality=QUALITY, method=6)
buf.seek(0)
out = np.asarray(Image.open(buf).convert("RGBA")).astype(float)
d = np.abs(out[..., :3] - base[..., :3])
mean, p99 = float(d.mean()), float(np.percentile(d, 99))
assert mean <= MAX_MEAN and p99 <= MAX_P99, f"spin-gem-boost-784.webp: the re-encode differs too much (mean {mean:.2f}, 99th percentile {p99:.1f})"
assert np.array_equal(out[..., 3], base[..., 3]), "spin-gem-boost-784.webp: the alpha channel changed"
saved = os.path.getsize(PATH) - len(buf.getvalue())
with open(PATH, "wb") as f:
    f.write(buf.getvalue())
print(f"wrote {os.path.normpath(PATH)}: {len(buf.getvalue())} bytes, {saved / 1024:.1f} KB smaller; mean difference {mean:.2f}, 99th percentile {p99:.1f}")
