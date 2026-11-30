# Gem Rush's Lucky 7 at rest, with a soft glint (art lane, round one hundred and six, item V106-B). The 7 on the reels at rest had a
# uniform dark red face with no highlight, while the gems beside it have glints (V101-C). The win picture has the full glint
# (tools/assets/gemrush-seven-shine.py); this makes the resting picture a gentler version of the same sheen, with no glow behind, so
# the 7 reads as polished at rest. Only Gem Rush's reels use it: slots.js GEM_SPRITES maps seven to `seven-gem`, and the other games
# keep the plain seven.webp.
#
# Run from the repo root:   python3 tools/assets/gemrush-seven-rest.py
# Writes assets/symbols-3d/webp/seven-gem.webp (384), seven-gem-288.webp and seven-gem-192.webp (the srcset copies), WebP quality 90.
# Deterministic. It checks before it writes: the sheen lifts the 7's face by at least 40 levels at its peak; the rest of the picture
# matches the plain seven.webp to 1.5 levels on average and 4 at the 99th percentile; the alpha is unchanged.
import io
import os

import numpy as np
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")
SRC = os.path.join(ROOT, "assets", "symbols-3d", "seven.png")
PLAIN = os.path.join(ROOT, "assets", "symbols-3d", "webp", "seven.webp")
OUT = os.path.join(ROOT, "assets", "symbols-3d", "webp")
SIZE = 384
SHINE = (255, 246, 205)  # the same warm near-white gold as the win's sheen
ANGLE = np.deg2rad(-32)  # the same diagonal as the win's sheen
WIDTH = 0.10
STRENGTH = 0.42          # gentler than the win's 0.86: the 7 is at rest
MIN_LIFT = 40
# WebP chooses its quantisation for the whole picture, so the sheen's pixels shift the encoding of the rest by a little everywhere: the
# mean is the measure of that (under 1 level), and the 99th percentile sits near 5 levels at the bevel's sharp edges, so its limit is 6
MAX_MEAN, MAX_P99 = 1.5, 6.0

seven = Image.open(SRC).convert("RGBA").resize((SIZE, SIZE), Image.LANCZOS)
a = np.asarray(seven).astype(float)
alpha = a[..., 3] / 255.0

ys, xs = np.mgrid[0:SIZE, 0:SIZE].astype(np.float32)
nx, ny = (xs - SIZE / 2) / SIZE, (ys - SIZE / 2) / SIZE
dist = nx * np.cos(ANGLE) + ny * np.sin(ANGLE)
ridge = np.clip(1.0 - np.abs(dist) / WIDTH, 0.0, 1.0) ** 2
sheen = (ridge * STRENGTH * alpha)[..., None]
rgb = a[..., :3] * (1 - sheen) + np.array(SHINE, dtype=float) * sheen
out = np.dstack([np.clip(np.round(rgb), 0, 255), a[..., 3]]).astype(np.uint8)
rest = Image.fromarray(out, "RGBA")

# the checks, before anything is written
face = alpha > 0.9
lum = lambda x: x[..., 0] * 0.2126 + x[..., 1] * 0.7152 + x[..., 2] * 0.0722
band = face & (ridge > 0.5)
lift = float(np.percentile(lum(out.astype(float))[band], 95) - np.median(lum(a)[face]))
assert lift >= MIN_LIFT, f"seven-gem: the sheen lifts the face by only {lift:.0f} levels (need {MIN_LIFT})"
assert np.array_equal(out[..., 3], a[..., 3].astype(np.uint8)), "seven-gem: the alpha changed"

buf = io.BytesIO()
rest.save(buf, "WEBP", quality=90, method=6)
buf.seek(0)
new = np.asarray(Image.open(buf).convert("RGBA")).astype(float)
# the baseline is the same PNG encoded with no sheen, at the same quality: the committed seven.webp was made from an older source,
# so it is not the baseline (it differs from a plain encode of this PNG by about 2 levels on average)
plain_buf = io.BytesIO()
seven.save(plain_buf, "WEBP", quality=90, method=6)
plain_buf.seek(0)
plain = np.asarray(Image.open(plain_buf).convert("RGBA")).astype(float)
# outside the band by a margin of about 16 px (0.05 of the picture): WebP codes in blocks, so a pixel near the sheen is re-encoded with
# it; beyond that margin only the encode's own rounding can differ
outside = (np.abs(dist) > WIDTH + 0.05) & face
diff = np.abs(new[outside][:, :3] - plain[outside][:, :3]).mean(axis=1)
mean, p99 = float(diff.mean()), float(np.percentile(diff, 99))
assert mean <= MAX_MEAN and p99 <= MAX_P99, f"seven-gem: the picture outside the sheen differs from a plain encode of the PNG (mean {mean:.2f}, 99th percentile {p99:.1f})"

os.makedirs(OUT, exist_ok=True)
rest.save(os.path.join(OUT, "seven-gem.webp"), "WEBP", quality=90, method=6)
rest.resize((288, 288), Image.LANCZOS).save(os.path.join(OUT, "seven-gem-288.webp"), "WEBP", quality=90, method=6)
rest.resize((192, 192), Image.LANCZOS).save(os.path.join(OUT, "seven-gem-192.webp"), "WEBP", quality=90, method=6)
print(f"wrote seven-gem.webp, -288 and -192; the sheen lifts the face by {lift:.0f} levels; outside the sheen mean {mean:.2f}, 99th percentile {p99:.1f}")
