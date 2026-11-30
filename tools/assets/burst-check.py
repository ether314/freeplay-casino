# The Gem Rush star win's burst picture is teal around a gold star (art lane, round one hundred and three, item V103-F). The glow and the
# rays were warm yellow before, so a star win showed two colours at once: its card rays and its win tag are teal (WIN_WASH star,
# js/games/slots.js). This reads assets/symbols-3d/webp/star-burst.webp and checks: the halo around the star (the pixels between 110
# and 150 px from the centre, partly transparent) has a hue between 170 and 200 degrees and a saturation of at least 0.25; the star
# body (the opaque pixels) is unchanged from the committed picture to within 3 levels on average; and the alpha is unchanged.
# It exits 1 when any of these fail.
#
# Run from the repo root:   python3 tools/assets/burst-check.py
# The picture is built by tools/assets/gemrush-burst.sh (ImageMagick): run that first if the glow colour changes.
import colorsys
import io
import os
import subprocess

import numpy as np
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")
PATH = os.path.join(ROOT, "assets", "symbols-3d", "webp", "star-burst.webp")
HUE_RANGE = (170.0, 200.0)
MIN_SAT = 0.25
MAX_BODY_DIFF = 3.0

new = np.asarray(Image.open(PATH).convert("RGBA")).astype(float)
h, w = new.shape[:2]
ys, xs = np.mgrid[0:h, 0:w]
r = np.sqrt((xs - w / 2 + 0.5) ** 2 + (ys - h / 2 + 0.5) ** 2)
a = new[..., 3] / 255.0

ring = (r > 110) & (r < 150) & (a > 0.25) & (a < 0.9)
mean = new[ring][:, :3].mean(axis=0)
hue, sat, _ = colorsys.rgb_to_hsv(*(mean / 255.0))
hue_deg = hue * 360.0
print(f"halo: mean RGB ({mean[0]:.0f}, {mean[1]:.0f}, {mean[2]:.0f}), hue {hue_deg:.0f} degrees, saturation {sat:.2f}")
assert HUE_RANGE[0] <= hue_deg <= HUE_RANGE[1], f"the halo's hue is {hue_deg:.0f} degrees, not teal ({HUE_RANGE[0]:.0f} to {HUE_RANGE[1]:.0f})"
assert sat >= MIN_SAT, f"the halo's saturation is {sat:.2f} (need {MIN_SAT})"

# the star body is the committed picture's: compare with the version in git HEAD, if it is there
try:
    old_bytes = subprocess.run(["git", "show", "HEAD:assets/symbols-3d/webp/star-burst.webp"], cwd=ROOT, capture_output=True, check=True).stdout
    old = np.asarray(Image.open(io.BytesIO(old_bytes)).convert("RGBA")).astype(float)
    body = new[..., 3] > 230
    diff = float(np.abs(new[body][:, :3] - old[body][:, :3]).mean())
    print(f"star body: {int(body.sum())} opaque pixels, mean change {diff:.2f} levels")
    assert diff <= MAX_BODY_DIFF, f"the star body changed by {diff:.2f} levels (limit {MAX_BODY_DIFF})"
    assert np.abs(new[..., 3] - old[..., 3]).mean() < 0.5, "the alpha changed"
except subprocess.CalledProcessError:
    print("star body: no committed version to compare with (skipped)")
print("the star win's burst is teal around a gold star")
