# Gem Rush's SPIN picture (the base machine's), re-encoded smaller (art lane, round-seventy-nine item T79-B). It is the glossy pill behind
# SPIN on the base route, 41 KB as WebP. Quality 90 and 92 fail the mean limit (1.91 and 1.17 levels of 255): the gloss has fine detail.
# Quality 94 passes: it saves about 5 KB, with a mean difference of at most 1 level and a 99th percentile of at most 8 levels. The Boost
# SPIN is built from its own source (spin-gem-boost.webp, tools/assets/gemrush-boost-pieces.py) and is not changed here. Measured when this
# was written: mean 0.93, 99th percentile 6, 5.2 KB saved; a side-by-side at 560 px shows no visible change.
#
# Run from the repo root (Pillow and numpy, as the other lane scripts). It reads the current picture, so run it once: a second run
# encodes the already re-encoded picture again.
#   python3 tools/assets/spin-recode.py
import io
import os

import numpy as np
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")
PATH = os.path.join(ROOT, "assets", "machine", "spin-gem.webp")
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
assert mean <= MAX_MEAN and p99 <= MAX_P99, f"spin-gem.webp: the re-encode differs too much (mean {mean:.2f}, 99th percentile {p99:.1f})"
assert np.array_equal(out[..., 3], base[..., 3]), "spin-gem.webp: the alpha channel changed"
saved = os.path.getsize(PATH) - len(buf.getvalue())
with open(PATH, "wb") as f:
    f.write(buf.getvalue())
print(f"wrote {os.path.normpath(PATH)}: {len(buf.getvalue())} bytes, {saved / 1024:.1f} KB smaller; mean difference {mean:.2f}, 99th percentile {p99:.1f}")
