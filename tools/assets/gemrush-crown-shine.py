# Gem Rush crown wild's halo, with a gold shine (art lane, Vision item 2, 2026-11-29). It replaces the ImageMagick halo in
# tools/assets/gemrush-crown.sh: the same soft gold glow behind assets/symbols-3d/crown.png, and a diagonal sheen laid over the
# crown's own shape, so the crown reads as polished gold when it wins. The reels show this picture on a win (js/games/slots.js,
# GEM_WIN_PICTURES), so no game code changes. The sheen is a 2D band composited with numpy and Pillow, not a separate 3D render:
# a shine on a flat picture needs no geometry (decision recorded in docs/lanes/art.md).
#
# Run from the repo root:   python3 tools/assets/gemrush-crown-shine.py
# Writes assets/symbols-3d/webp/crown-halo.webp (384) and crown-halo-288.webp, as the old recipe did (WebP quality 90).
# Deterministic: fixed band position and width, no random numbers.
import os

import numpy as np
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")
SRC = os.path.join(ROOT, "assets", "symbols-3d", "crown.png")
OUT = os.path.join(ROOT, "assets", "symbols-3d", "webp")
SIZE = 384
GLOW = (255, 214, 90)  # the halo colour the old recipe used
SHINE = (255, 246, 205)  # the sheen: a warm near-white gold
ANGLE = np.deg2rad(-32)  # the band runs up and to the right, as a light sweeps across a gold crown
CENTRE_OFFSET = 0.0  # the band passes through the middle of the crown
WIDTH = 0.11  # the band's half-width, as a fraction of the picture
STRENGTH = 0.86  # the sheen's peak opacity over the crown

crown = Image.open(SRC).convert("RGBA").resize((SIZE, SIZE), Image.LANCZOS)
alpha = np.asarray(crown.getchannel("A"), dtype=np.float32) / 255.0

# the sheen band: a distance from a diagonal line through the centre, shaped as a soft ridge
ys, xs = np.mgrid[0:SIZE, 0:SIZE].astype(np.float32)
nx, ny = (xs - SIZE / 2) / SIZE, (ys - SIZE / 2) / SIZE
dist = nx * np.cos(ANGLE) + ny * np.sin(ANGLE) - CENTRE_OFFSET
ridge = np.clip(1.0 - np.abs(dist) / WIDTH, 0.0, 1.0) ** 2
sheen_a = ridge * STRENGTH * alpha  # only over the crown's own pixels

shine = Image.new("RGBA", (SIZE, SIZE), SHINE + (0,))
shine.putalpha(Image.fromarray((sheen_a * 255).astype(np.uint8), "L"))
crown_shine = Image.alpha_composite(crown, shine)

# the glow behind: a linear radial falloff from the centre, as the old recipe's radial gradient (0.75 at the centre to 0 at the edge; the old recipe used 0.85, eased so the glow does not outshine the crown)
grad = np.asarray(Image.radial_gradient("L").resize((SIZE, SIZE), Image.LANCZOS), dtype=np.float32) / 255.0
glow_a = np.clip((1.0 - grad) * 0.75, 0.0, 1.0)
glow = Image.new("RGBA", (SIZE, SIZE), GLOW + (0,))
glow.putalpha(Image.fromarray((glow_a * 255).astype(np.uint8), "L"))

halo = Image.alpha_composite(glow, crown_shine)
halo288 = halo.resize((288, 288), Image.LANCZOS)

os.makedirs(OUT, exist_ok=True)
halo.save(os.path.join(OUT, "crown-halo.webp"), "WEBP", lossless=True, method=6)  # lossless since art lane queue 170 (the lossy master read 36 dB against its truth at 293 px)
halo288.save(os.path.join(OUT, "crown-halo-288.webp"), "WEBP", lossless=True, method=6)
halo.resize((128, 128), Image.LANCZOS).save(os.path.join(OUT, "crown-halo-128.webp"), "WEBP", lossless=True, method=6)  # lossless 128 rung (art lane, queue 156.1): 47.2 dB at 63 px
print("wrote", os.path.join(OUT, "crown-halo.webp"), "and crown-halo-288.webp")
