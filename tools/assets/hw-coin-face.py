# The Hold & Win base coin's face (art lane, round one hundred and fifteen, item V115-A): a head-on minted gold disc with a bevelled rim, a
# reeded edge and an engraved groove, and a flat centre for the value. The value is printed over the centre in CSS (`.hw-coin .amt`), so the
# centre stays plain: no stamp, no watermark. The jackpot coins keep their coloured discs, and the plain coin's CSS gradient is replaced only
# for the base coins (css/app.css).
#
# Run from the repo root (Pillow and numpy):   python3 tools/assets/hw-coin-face.py
# Writes assets/machine/hw-coin-face.webp (384 px, quality 90, with alpha outside the rim).
# Deterministic. It checks before it writes: the value colour (#3a2000, the CSS colour of `.hw-coin`) reads on the centre at 4.5 to 1 or more,
# and the file is 25 KB or less.
import io
import os

import numpy as np
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")
OUT = os.path.join(ROOT, "assets", "machine", "hw-coin-face.webp")
N = 384
C = (N - 1) / 2.0
R_EDGE = 186.0      # outer edge of the disc (antialiased over 1.5 px)
R_GROOVE = 150.0    # the engraved groove between the centre and the rim
R_RIM_IN = 168.0    # the reeded band runs from here to the outer edge
TEXT = (0x3A, 0x20, 0x00)   # the value's colour in css/app.css (.hw-coin)
MIN_CONTRAST = 4.5
MAX_BYTES = 25 * 1024

ys, xs = np.mgrid[0:N, 0:N].astype(float)
dx, dy = xs - C, ys - C
r = np.sqrt(dx * dx + dy * dy)
ang = np.arctan2(dy, dx)

# the disc's coverage (antialiased edge)
cover = np.clip(R_EDGE + 0.75 - r, 0.0, 1.0)

# height of the face: flat in the centre, a bevel that rises across the rim; the normal comes from its slope
def height(rr):
    rim = np.clip((rr - R_GROOVE) / (R_EDGE - R_GROOVE), 0.0, 1.0)
    bevel = np.where(rr > R_RIM_IN, 1.0 - ((rr - R_RIM_IN) / (R_EDGE - R_RIM_IN)) ** 2, 0.0)
    return 0.22 * rim + 0.9 * bevel
h = height(r)
hx = np.gradient(h, axis=1)
hy = np.gradient(h, axis=0)
nz = np.ones_like(h)
norm = np.sqrt(hx * hx + hy * hy + nz * nz)
nx, ny, nzz = -hx / norm, -hy / norm, nz / norm
# a light from the top left and a little above, so the bevel shows on every side
L = np.array([-0.45, -0.55, 0.70])
L = L / np.linalg.norm(L)
shade = np.clip(nx * L[0] + ny * L[1] + nzz * L[2], 0.0, 1.0)

# gold: a warm gradient across the face, darkened by the shade on the bevel
gx = (xs + ys) / (2 * N)
base_r = 255 - 40 * gx
base_g = 216 - 52 * gx
base_b = 92 - 60 * gx
k = 0.58 + 0.62 * shade
rgb = np.stack([base_r * k, base_g * k, base_b * k], axis=2)

# the reeded edge: fine radial ridges in the rim band
rim_band = (r > R_RIM_IN) & (r < R_EDGE - 1)
reeds = 0.9 + 0.1 * np.sin(ang * 96.0)
rgb = np.where(rim_band[..., None], rgb * reeds[..., None], rgb)

# the engraved groove: a thin darker ring at R_GROOVE
groove = np.exp(-((r - R_GROOVE) / 1.6) ** 2)
rgb = rgb * (1.0 - 0.28 * groove)[..., None]

# the flat centre is lifted a little, so the value reads on it; a soft highlight sits at the top left, as on the coin's CSS gradient it replaces
centre = np.clip((R_GROOVE - r) / 14.0, 0.0, 1.0)
rgb = rgb * (1.0 + 0.10 * centre)[..., None]
spec = np.exp(-(((xs - 0.36 * N) ** 2 + (ys - 0.30 * N) ** 2) / (2 * (0.30 * N) ** 2))) * centre
rgb = np.clip(rgb + (255.0 - rgb) * (0.42 * spec)[..., None], 0, 255)

# the bead ring at the very edge (small dots, as on the Blender coin)
bead = np.exp(-((r - (R_EDGE - 4.0)) / 1.4) ** 2) * (0.5 + 0.5 * np.cos(ang * 48.0))
rgb = np.clip(rgb * (1.0 + 0.12 * bead)[..., None], 0, 255)

alpha = (cover * 255.0)
out = np.dstack([rgb, alpha]).astype(np.uint8)
img = Image.fromarray(out, "RGBA")

# the checks: the value's colour on the centre
def lum(c):
    c = np.asarray(c, dtype=float) / 255.0
    c = np.where(c <= 0.03928, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    return 0.2126 * c[..., 0] + 0.7152 * c[..., 1] + 0.0722 * c[..., 2]

centre_mask = r < 110
centre_rgb = out[..., :3][centre_mask].astype(float)
bg_L = float(np.percentile(lum(centre_rgb), 10))   # the darker part of the centre, where the value's strokes sit
txt_L = float(lum(np.array(TEXT)))
contrast = (max(bg_L, txt_L) + 0.05) / (min(bg_L, txt_L) + 0.05)
assert contrast >= MIN_CONTRAST, f"hw-coin-face: the value colour reads at {contrast:.2f} to 1 on the centre (need {MIN_CONTRAST})"

buf = io.BytesIO()
img.save(buf, "WEBP", quality=90, method=6)
size = len(buf.getvalue())
assert size <= MAX_BYTES, f"hw-coin-face: {size} bytes (limit {MAX_BYTES})"

os.makedirs(os.path.dirname(OUT), exist_ok=True)
with open(OUT, "wb") as f:
    f.write(buf.getvalue())
print(f"wrote {os.path.normpath(OUT)}: {size} bytes; the value reads at {contrast:.2f} to 1 on the centre")
