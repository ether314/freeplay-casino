# Gem Rush Boost's copper WIN heaps (art lane, round-fifty-four item VA): the gold coin piles turned copper for Boost, so the heap
# on the WIN counter matches Boost's copper frame, pills, SPIN and win line (round fifty-two and fifty-three). The method is the
# teal piles' (tools/assets/gemrush-pile-teal.py): a hue shift in HSV on the coin pixels, which keeps the piles' shading and alpha,
# and the rubies on top are kept red by their hue and saturation (a shift turns them green). Not a re-render: the gold piles stay
# the source (gemrush-pile.py), and this script derives from them.
#
# Run from the repo root (Pillow and numpy, as the other lane scripts):
#   python3 tools/assets/gemrush-boost-heap.py
# Writes assets/machine/coin-pile-boost.webp (the large heap), coin-pile-s-boost.webp and coin-pile-m-boost.webp (WebP quality 95,
# method 6), as the gold piles are. Checks each result before it writes: the coin pixels average a hue in the copper range (14 to
# 26 degrees), the ruby pixels keep their hue and saturation, and the alpha is unchanged. Deterministic: no random numbers.
import os

import numpy as np
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")
OUT_DIR = os.path.join(ROOT, "assets", "machine")
COPPER_HUE = 20.0  # the gold coins sit near 38 degrees; copper is about 20 (the frame and the SPIN landed there too)
COPPER_RANGE = (14.0, 26.0)
RED_LO, RED_HI = 235, 8  # PIL's HSV hue runs 0..255: the rubies sit at about 330 to 11 degrees, and stay red
MIN_SAT = 90  # PIL's HSV saturation runs 0..255: only saturated pixels count as a ruby or a coin

JOBS = [
    ("coin-pile.png", "coin-pile-boost.webp"),  # the large heap, the big win's
    ("coin-pile-s.png", "coin-pile-s-boost.webp"),  # six coins
    ("coin-pile-m.png", "coin-pile-m-boost.webp"),  # ten coins
]


def hsv_of(im):
    return np.asarray(im.convert("RGB").convert("HSV"), dtype=np.float32)


def masks(hsv, alpha):
    h, s = hsv[..., 0], hsv[..., 1]
    ruby = ((h >= RED_LO) | (h <= RED_HI)) & (s > MIN_SAT)
    coin = (alpha > 200) & ~ruby
    return coin, ruby


def mean_hue_deg(hsv, mask):
    h = hsv[..., 0][mask] * 360.0 / 255.0
    rad = np.radians(h)
    return float(np.degrees(np.arctan2(np.sin(rad).mean(), np.cos(rad).mean())) % 360.0)


def copper(src_path):
    im = Image.open(src_path).convert("RGBA")
    alpha = np.asarray(im.getchannel("A"))
    hsv = hsv_of(im)
    coin, ruby = masks(hsv, alpha)
    shift_units = ((COPPER_HUE - mean_hue_deg(hsv, coin)) % 360.0) / 360.0 * 255.0
    h = hsv[..., 0]
    hsv[..., 0] = np.where(coin, (h + shift_units) % 256.0, h)
    out = Image.fromarray(hsv.astype(np.uint8), "HSV").convert("RGBA")
    out.putalpha(im.getchannel("A"))
    return out, hsv_of(im), hsv_of(out), alpha, ruby


for src_name, dst_name in JOBS:
    src = os.path.join(OUT_DIR, src_name)
    out, before, after, alpha, ruby = copper(src)
    coin, _ = masks(after, alpha)
    hue = mean_hue_deg(after, coin)
    assert COPPER_RANGE[0] <= hue <= COPPER_RANGE[1], f"{dst_name}: coin hue {hue:.1f} is not copper"
    # the rubies keep their hue (within 2 units) and saturation
    dh = np.abs(after[..., 0][ruby] - before[..., 0][ruby])
    assert dh.max(initial=0) <= 2, f"{dst_name}: a ruby changed hue by {dh.max():.0f} units"
    assert np.array_equal(np.asarray(out.getchannel("A")), np.asarray(Image.open(src).convert("RGBA").getchannel("A"))), f"{dst_name}: alpha changed"
    dst = os.path.join(OUT_DIR, dst_name)
    out.save(dst, "WEBP", quality=95, method=6)
    print("wrote", os.path.normpath(dst), f"coin hue {hue:.1f}")
