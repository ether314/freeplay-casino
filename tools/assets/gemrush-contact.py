# Gem Rush's desktop stage: a contact shadow under each crystal base (art lane, round one hundred, item V100-A).
# The crystals stand on the floor, but the floor right under each base reads the same as the floor beside it, so the shards look
# as if they float. This darkens the floor just under each base: a tight shadow (about 3.5 px at 1x) and a wider soft one (about
# 12 px). It touches floor pixels only: in each column, the rows at or above the lowest crystal pixel are left alone, so a shard in
# front keeps its own colour. Both desktop pictures get it: stage-gem.webp (1280 x 800) and stage-gem-2x.webp (2560 x 1600, the same
# shadows at double size). The phone picture is not changed (item V100-B).
#
# Checks run before anything is written: under each base the floor is at least 20 percent darker than before; the rest of the
# picture changes by at most 1 level on average and 4 at the 99th percentile (the re-encode); the file grows by at most 15 percent.
#
# Run from the repo root (Pillow and numpy, as the other lane scripts). Run it once: a second run shades the picture again.
#   python3 tools/assets/gemrush-contact.py
import io
import os

import numpy as np
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")
MACHINE = os.path.join(ROOT, "assets", "machine")
STRENGTH = 0.30          # the darkness right at a base (before the soft term)
AMBIENT = 0.12           # the soft term's darkness at a base
TIGHT_PX, SOFT_PX = 3.5, 12.0
MAX_MEAN, MAX_P99, MAX_GROWTH = 1.0, 4.0, 1.15

# (x0, x1, base row) at 1280 x 800: the floor under each crystal base, measured as the lowest crystal pixel per column
# (tools/assets/gemrush-contact.py is the record of how; the far green base is row 455-457, the front shards 511-515)
SEGS = [
    (200, 292, 456),   # far green cluster, left
    (318, 420, 455),   # magenta crystal, left (its visible foot)
    (386, 452, 491),   # small green, left front
    (294, 372, 513),   # gold shard, left front
    (834, 896, 490),   # small green, right front
    (896, 952, 453),   # red crystal, right
    (922, 990, 511),   # gold shard, right front
    (990, 1088, 451),  # violet crystal, right
]
CRYSTAL_BAND = (440, 540)   # rows searched for a column's lowest crystal pixel, at 1x


def crystal_mask(rgb):
    """A pixel is crystal when it is saturated and bright (the floor and the wall are dark, so they fail)."""
    f = rgb.astype(float) / 255.0
    mx, mn = f.max(axis=2), f.min(axis=2)
    v = mx
    s = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-6), 0.0)
    return (s > 0.42) & (v > 0.45)


def lowest_crystal_per_column(rgb, lo, hi):
    mask = crystal_mask(rgb[lo:hi])
    h = hi - lo
    rows = np.arange(h)[:, None]
    lowest = np.where(mask, rows, -1).max(axis=0)
    env = np.where(lowest >= 0, lowest + lo, lo)
    return env  # one row per column


def darkness(shape, env, scale):
    h, w = shape
    ys = np.arange(h)[:, None].astype(float)
    xs = np.arange(w)[None, :].astype(float)
    keep = ys > env[None, :]          # floor only: below the column's lowest crystal pixel
    d_total = np.zeros((h, w))
    for x0, x1, yb in SEGS:
        x0, x1, yb = x0 * scale, x1 * scale, yb * scale
        edge = 4.0 * scale
        ramp = np.clip((xs - (x0 - edge)) / edge, 0, 1) * np.clip(((x1 + edge) - xs) / edge, 0, 1)
        dy = ys - yb
        below = (dy >= 1).astype(float)
        tight = STRENGTH * np.exp(-0.5 * (dy / (TIGHT_PX * scale)) ** 2)
        soft = AMBIENT * np.exp(-0.5 * (dy / (SOFT_PX * scale)) ** 2)
        d = (tight + soft) * below * ramp * keep
        d_total = 1.0 - (1.0 - d_total) * (1.0 - np.clip(d, 0, 1))
    return d_total


def luminance(a):
    return a[..., 0] * 0.2126 + a[..., 1] * 0.7152 + a[..., 2] * 0.0722


def process(name, scale, quality):
    path = os.path.join(MACHINE, name)
    src = Image.open(path).convert("RGB")
    rgb = np.asarray(src).astype(float)
    h, w = rgb.shape[:2]
    lo, hi = CRYSTAL_BAND[0] * scale, CRYSTAL_BAND[1] * scale
    env = lowest_crystal_per_column(np.asarray(src), lo, hi)
    d = darkness(rgb.shape[:2], env, scale)
    out = rgb * (1.0 - d[..., None])

    # the re-encode, then the checks: the bases, the rest of the picture, the size
    buf = io.BytesIO()
    Image.fromarray(np.clip(np.round(out), 0, 255).astype(np.uint8)).save(buf, "WEBP", quality=quality, method=6)
    buf.seek(0)
    new = np.asarray(Image.open(buf).convert("RGB")).astype(float)

    old_l, new_l = luminance(rgb), luminance(new)
    for x0, x1, yb in SEGS:
        x0, x1, yb = x0 * scale, x1 * scale, yb * scale
        band = slice(yb + 2 * scale, yb + 5 * scale)
        cols = np.zeros(w, dtype=bool)
        cols[x0:x1] = True
        core = np.zeros((h, w), dtype=bool)
        core[band, :] = True
        core &= cols[None, :] & (d > 0.3)
        if core.sum() == 0:
            raise AssertionError(f"{name}: a base at x {x0 // scale}-{x1 // scale} has no floor under it to shade")
        ratio = new_l[core].mean() / max(old_l[core].mean(), 1e-6)
        assert ratio <= 0.8, f"{name}: the floor under the base at x {x0 // scale}-{x1 // scale} is only {100 * (1 - ratio):.0f} percent darker"

    untouched = d < 0.005
    diff = np.abs(new - rgb).mean(axis=2)[untouched]
    mean, p99 = float(diff.mean()), float(np.percentile(diff, 99))
    assert mean <= MAX_MEAN and p99 <= MAX_P99, f"{name}: the picture outside the shadows changed (mean {mean:.2f}, 99th percentile {p99:.1f})"

    old_size = os.path.getsize(path)
    growth = len(buf.getvalue()) / old_size
    assert growth <= MAX_GROWTH, f"{name}: the file grows {100 * (growth - 1):.0f} percent (limit 15)"

    with open(path, "wb") as f:
        f.write(buf.getvalue())
    print(f"wrote {name}: {old_size} -> {len(buf.getvalue())} bytes; outside the shadows mean {mean:.2f}, 99th percentile {p99:.1f}")


# each picture keeps close to its own encoding quality (the 2x file was q80, so q90 grew it 26 percent).
# Run as a script only: importing this file for darkness() and lowest_crystal_per_column() must not rewrite the pictures (queue 402 item 2).
if __name__ == "__main__":
    process("stage-gem.webp", 1, 90)
    process("stage-gem-2x.webp", 2, 80)
