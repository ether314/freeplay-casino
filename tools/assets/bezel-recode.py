# Gem Rush's window bezel, re-encoded smaller (art lane, round-seventy-eight item T79-A). The bezel is the metal frame around the reel
# window on the flat machine. It is re-encoded as WebP at quality 90 (method 6), which saves about 6.6 KB. The check before the write is the
# same as the velvet's: the mean difference from the current picture is at most 1 level of 255, the 99th percentile at most 8 levels, and
# the alpha channel does not change. Measured when this was written: mean 0.70, 99th percentile 8.0, 6.6 KB saved. A side-by-side at 480 px
# shows no visible grain. (The logo at quality 92 passed its numbers and was not taken, because its metal showed grain at 1024 px.)
#
# Superseded for the bezel's copy by tools/assets/window-bezel-q100.py (queue 428 item 5): quality 90 read 38.8 dB at the bezel's 3x box, under
# the 39 dB bar, so that script writes the copy at quality 100 from the PNG. Do not run this file again: it encodes the current copy.
#
# Run from the repo root (Pillow and numpy, as the other lane scripts). It reads the current picture, so run it once: a second run
# encodes the already re-encoded picture again.
#   python3 tools/assets/bezel-recode.py
import io
import os

import numpy as np
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")
PATH = os.path.join(ROOT, "assets", "machine", "window-bezel.webp")
QUALITY = 90
MAX_MEAN, MAX_P99 = 1.0, 8.0

src = Image.open(PATH).convert("RGBA")
base = np.asarray(src).astype(float)
buf = io.BytesIO()
src.save(buf, "WEBP", quality=QUALITY, method=6)
buf.seek(0)
out = np.asarray(Image.open(buf).convert("RGBA")).astype(float)
d = np.abs(out[..., :3] - base[..., :3])
mean, p99 = float(d.mean()), float(np.percentile(d, 99))
assert mean <= MAX_MEAN and p99 <= MAX_P99, f"window-bezel.webp: the re-encode differs too much (mean {mean:.2f}, 99th percentile {p99:.1f})"
assert np.array_equal(out[..., 3], base[..., 3]), "window-bezel.webp: the alpha channel changed"
saved = os.path.getsize(PATH) - len(buf.getvalue())
with open(PATH, "wb") as f:
    f.write(buf.getvalue())
print(f"wrote {os.path.normpath(PATH)}: {len(buf.getvalue())} bytes, {saved / 1024:.1f} KB smaller; mean difference {mean:.2f}, 99th percentile {p99:.1f}")
