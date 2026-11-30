# Gem Rush big-win crest: the white feathers get a warm ivory shade (art lane, round one hundred and two, item V102-C).
# The studio's white lacquer is clipped to pure white (255) across most of the fan, so the feathers show no shading and read as
# paper, not lacquer. This re-shades only those clipped feathers: a vertical ramp from 252 at the top of the fan to about 226 near
# the ring (232), with a soft falloff away from the ruby, tinted warm (blue lowest). The ring, the ruby and the transparent margin are not
# touched. The sprite is assets/machine/crest-gem.png (the source the WebP copies are made from), 384 x 384.
#
# Run from the repo root:   python3 tools/assets/gemrush-crest-fan.py
# After any re-render of the crest (tools/assets/gemrush-crest.py writes crest-gem.png afresh, with its clipped white), run this again.
# Then the WebP copies: the art notes' step (quality 95, method 6) for crest-gem.webp, and tools/assets/gemrush-boost-pieces.py
# for crest-gem-boost.webp (its copper job reads the same PNG).
# Idempotent: it selects only pixels that are clipped (every channel at least 253), and its output never reaches 253, so a second
# run changes nothing. Deterministic: no random numbers.
# The check runs before the write: the clipped white falls below 10 percent of the sprite's opaque pixels, the ring and the ruby
# are unchanged, the alpha is unchanged, and every channel of a shaded feather stays at least 215 (still ivory, not grey).
import os

import numpy as np
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")
PATH = os.path.join(ROOT, "assets", "machine", "crest-gem.png")
TOP, BOTTOM = 252.0, 232.0      # the ramp's values at the top of the fan and near the ring
TOP_ROW, BOTTOM_ROW = 114, 215  # the rows over which the ramp runs (the fan spans rows 114 to 271)
RUBY = (192.0, 150.0)           # the ruby's centre, as the falloff's origin (x, y)
FALLOFF, FALLOFF_PX = 4.0, 150.0
TINT = (0.0, -2.0, -9.0)        # the ivory's warm offset from the grey: green and blue lower
MAX_CLIPPED_SHARE, MIN_SHADED = 0.10, 215  # every channel of a shaded feather stays above 215: ivory, not grey

img = Image.open(PATH).convert("RGBA")
a = np.asarray(img).astype(float)
rgb, alpha = a[..., :3], a[..., 3]
opaque = alpha > 200
clipped = (rgb.min(axis=2) >= 253) & opaque

h, w = alpha.shape
ys, xs = np.mgrid[0:h, 0:w].astype(float)
ramp = np.clip((ys - TOP_ROW) / (BOTTOM_ROW - TOP_ROW), 0.0, 1.0)
value = TOP + (BOTTOM - TOP) * ramp
dist = np.sqrt((xs - RUBY[0]) ** 2 + (ys - RUBY[1]) ** 2)
value = value - FALLOFF * np.clip(dist / FALLOFF_PX, 0.0, 1.0)

out = rgb.copy()
for c in range(3):
    shaded = np.clip(np.round(value + TINT[c]), 0, 255)
    out[..., c] = np.where(clipped, shaded, rgb[..., c])

# the checks, before the write
share = float(((out.min(axis=2) >= 250) & opaque).sum()) / max(int(opaque.sum()), 1)
assert share < MAX_CLIPPED_SHARE, f"crest-gem.png: {100 * share:.1f} percent of the opaque pixels are still white (limit 10)"
untouched = opaque & ~clipped
assert np.array_equal(out[untouched], rgb[untouched]), "crest-gem.png: a pixel outside the feathers changed"
n = int(clipped.sum())
if n == 0:
    print(f"nothing to shade in {PATH}: no clipped feathers are left (a re-run)")
    raise SystemExit(0)
shaded_vals = out[clipped].min(axis=1)
assert shaded_vals.min() >= MIN_SHADED, f"crest-gem.png: a shaded feather fell to {shaded_vals.min():.0f} (limit {MIN_SHADED})"
assert int(out[clipped].max()) <= 252, "crest-gem.png: a shaded feather reached 253, so a second run would shade it again"

res = np.dstack([out, alpha]).astype(np.uint8)  # the alpha is carried over unchanged
Image.fromarray(res, "RGBA").save(PATH, "PNG", optimize=True)
print(f"shaded {n} feather pixels in {PATH}; the clipped white is now {100 * share:.1f} percent of the opaque pixels")
