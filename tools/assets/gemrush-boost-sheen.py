# Gem Rush Boost's SPIN sheen, warm (art lane, round-sixty-seven item VL): the base's sheen is a pure white glint. Mid-sweep it crosses the
# copper SPIN as stark white streaks, which read cold beside the copper. This tints the same glint toward copper: each colour channel is
# scaled (red kept, blue cut most), and the alpha is kept, so the glint keeps its shape and its sweep. css/scene.css lays it over Boost's
# SPIN (.stage.machine-gem-rush.boost .btn-spin::after); the base keeps spin-sheen.webp.
#
# Run from the repo root (Pillow and numpy, as the other lane scripts):
#   python3 tools/assets/gemrush-boost-sheen.py
# Writes assets/machine/spin-sheen-boost.webp from assets/machine/spin-sheen.png (WebP quality 95, method 6). Checks before it writes:
# the alpha is unchanged, and the glint's bright pixels run blue below green below red. Deterministic: no random numbers.
import os

import numpy as np
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")
OUT_DIR = os.path.join(ROOT, "assets", "machine")
SRC = os.path.join(OUT_DIR, "spin-sheen.png")
DST = os.path.join(OUT_DIR, "spin-sheen-boost.webp")
TINT = np.array([1.0, 0.86, 0.70], dtype=np.float32)  # copper light: red kept, green a little less, blue cut most

src = Image.open(SRC).convert("RGBA")
a = np.asarray(src).astype(np.float32)
out = np.dstack([np.clip(a[..., :3] * TINT, 0, 255), a[..., 3]]).round().astype(np.uint8)
im = Image.fromarray(out, "RGBA")
assert np.array_equal(np.asarray(im.getchannel("A")), np.asarray(src.getchannel("A"))), "the alpha changed"
bright = (a[..., 3] > 200) & (a[..., 0] > 200)
assert bright.any(), "no bright glint pixels"
r, g, b = (float(out[..., c][bright].mean()) for c in (0, 1, 2))
assert b < g < r, f"the glint is not warm: r {r:.0f} g {g:.0f} b {b:.0f}"
im.save(DST, "WEBP", quality=95, method=6)
print("wrote", os.path.normpath(DST), f"glint r {r:.0f} g {g:.0f} b {b:.0f}")
