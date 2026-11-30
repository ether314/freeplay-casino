# Gem Rush Lucky Seven's halo, with a shine (art lane, round one hundred and one, item V101-C). It replaces the ImageMagick halo in
# tools/assets/gemrush-seven.sh: the same warm gold radial glow behind assets/symbols-3d/seven.png (centre 0.85, edge 0), and a diagonal
# sheen laid over the seven's own shape, so the red 7 has a glint like the gems beside it on the reels. The same recipe as the crown's
# (tools/assets/gemrush-crown-shine.py). The reels read this picture (js/games/slots.js maps seven to seven-halo), so no game code
# changes; seven-halo is used by Gem Rush alone. The plain seven.webp, which the other games use, is not changed.
#
# Run from the repo root:   python3 tools/assets/gemrush-seven-shine.py
# Writes assets/symbols-3d/webp/seven-halo.webp (384) and seven-halo-288.webp (288), WebP quality 90.
# Deterministic: a fixed band position and width, no random numbers. It checks before it writes: the sheen's peak on the seven's face
# is at least 60 levels brighter than the face's median.
import os

import numpy as np
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")
SRC = os.path.join(ROOT, "assets", "symbols-3d", "seven.png")
OUT = os.path.join(ROOT, "assets", "symbols-3d", "webp")
SIZE = 384
GLOW = (255, 190, 90)    # the halo colour the old ImageMagick recipe used
GLOW_PEAK = 0.85         # its opacity at the centre, falling to 0 at the edge
SHINE = (255, 246, 205)  # the sheen: a warm near-white gold
ANGLE = np.deg2rad(-32)  # the band runs up and to the right, as a light sweeps across a polished 7
WIDTH = 0.11             # the band's half-width, as a fraction of the picture
STRENGTH = 0.86          # the sheen's peak opacity over the seven
MIN_LIFT = 60            # the sheen's peak must be this many levels brighter than the face's median

seven = Image.open(SRC).convert("RGBA").resize((SIZE, SIZE), Image.LANCZOS)
alpha = np.asarray(seven.getchannel("A"), dtype=np.float32) / 255.0

# the sheen band: a distance from a diagonal line through the centre, shaped as a soft ridge, over the seven's own pixels only
ys, xs = np.mgrid[0:SIZE, 0:SIZE].astype(np.float32)
nx, ny = (xs - SIZE / 2) / SIZE, (ys - SIZE / 2) / SIZE
dist = nx * np.cos(ANGLE) + ny * np.sin(ANGLE)
ridge = np.clip(1.0 - np.abs(dist) / WIDTH, 0.0, 1.0) ** 2
sheen_a = ridge * STRENGTH * alpha
shine = Image.new("RGBA", (SIZE, SIZE), SHINE + (0,))
shine.putalpha(Image.fromarray((sheen_a * 255).astype(np.uint8), "L"))
seven_shine = Image.alpha_composite(seven, shine)

# the glow behind, exactly as the old ImageMagick recipe: 0.85 at the centre, falling linearly to 0 at 192 px (the edge midpoints).
# Checked against `convert -size 384x384 radial-gradient:...` at 48, 96, 144 and 190 px: 0.64, 0.42, 0.21 and 0.01 in both.
d = np.sqrt((xs - SIZE / 2 + 0.5) ** 2 + (ys - SIZE / 2 + 0.5) ** 2)
glow_a = np.clip(GLOW_PEAK * (1.0 - d / (SIZE / 2)), 0.0, 1.0)
glow = Image.new("RGBA", (SIZE, SIZE), GLOW + (0,))
glow.putalpha(Image.fromarray((glow_a * 255).astype(np.uint8), "L"))

halo = Image.alpha_composite(glow, seven_shine)
halo288 = halo.resize((288, 288), Image.LANCZOS)

# the check: the highlight lifts the face. The face is the seven's own opaque pixels; the sheen's peak is the brightest of them.
face = alpha > 0.9
lum = lambda a: a[..., 0] * 0.2126 + a[..., 1] * 0.7152 + a[..., 2] * 0.0722
before = lum(np.asarray(seven, dtype=np.float32))
after = lum(np.asarray(halo, dtype=np.float32))
lift = float(np.percentile(after[face & (ridge > 0.5)], 95) - np.median(before[face]))
assert lift >= MIN_LIFT, f"seven-halo: the sheen lifts the face by only {lift:.0f} levels (need {MIN_LIFT})"
assert halo.size == (SIZE, SIZE) and halo288.size == (288, 288)

os.makedirs(OUT, exist_ok=True)
halo.save(os.path.join(OUT, "seven-halo.webp"), "WEBP", quality=90, method=6)
halo288.save(os.path.join(OUT, "seven-halo-288.webp"), "WEBP", quality=90, method=6)
print(f"wrote {os.path.join(OUT, 'seven-halo.webp')} and seven-halo-288.webp; the sheen lifts the face by {lift:.0f} levels")
