# Gem Rush teal coin piles (art lane, round-forty-five OI): the gold coin piles turned teal for a win of stars alone, so the WIN
# counter's heap matches the teal star tags, coins and glow. A hue shift in HSV keeps the piles' shading and their alpha, so the
# edges stay soft. The rubies on top are kept red: they are red, and a shift turns them green. Not a re-render: the gold piles
# stay the source (gemrush-pile.py), and this script derives from them.
#
# Run from the repo root (Pillow and numpy, as the other lane scripts):
#   python3 tools/assets/gemrush-pile-teal.py
# Writes assets/machine/coin-pile-s-teal.webp and coin-pile-m-teal.webp (WebP quality 95, method 6), as the gold piles are.
# Checks the result before it writes: the coin pixels (not the rubies) average a hue between 165 and 195 degrees, and the alpha
# is unchanged from the gold pile. Deterministic: no random numbers.
import os

import numpy as np
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")
OUT_DIR = os.path.join(ROOT, "assets", "machine")
TEAL_HUE = 178.0  # the star's teal (#78f0ff is hue 184; the coins land on 178)
RED_LO, RED_HI = 235, 8  # PIL's HSV hue runs 0..255: the rubies sit at about 330 to 11 degrees, and stay red
MIN_SAT = 90  # PIL's HSV saturation runs 0..255: only saturated pixels count as a ruby or a coin


def hsv_of(im):
    return np.asarray(im.convert("RGB").convert("HSV"), dtype=np.float32)


def coin_mask(hsv, alpha):
    h, s = hsv[..., 0], hsv[..., 1]
    ruby = ((h >= RED_LO) | (h <= RED_HI)) & (s > MIN_SAT)
    return (alpha > 200) & ~ruby


def mean_hue_deg(hsv, mask):
    h = hsv[..., 0][mask] * 360.0 / 255.0
    rad = np.radians(h)
    return float(np.degrees(np.arctan2(np.sin(rad).mean(), np.cos(rad).mean())) % 360.0)


def teal(src_path):
    im = Image.open(src_path).convert("RGBA")
    alpha = np.asarray(im.getchannel("A"))
    hsv = hsv_of(im)
    mask = coin_mask(hsv, alpha)
    shift_units = ((TEAL_HUE - mean_hue_deg(hsv, mask)) % 360.0) / 360.0 * 255.0
    h = hsv[..., 0]
    hsv[..., 0] = np.where(mask, (h + shift_units) % 256.0, h)
    out = Image.fromarray(hsv.astype(np.uint8), "HSV").convert("RGBA")
    out.putalpha(im.getchannel("A"))
    return out, hsv_of(out), alpha


for size in ("s", "m"):
    src = os.path.join(OUT_DIR, f"coin-pile-{size}.png")
    out, out_hsv, alpha = teal(src)
    mask = coin_mask(out_hsv, alpha)
    hue = mean_hue_deg(out_hsv, mask)
    assert 165.0 <= hue <= 195.0, f"coin-pile-{size}-teal: coin hue {hue:.1f} is not teal"
    assert np.array_equal(np.asarray(out.getchannel("A")), np.asarray(Image.open(src).convert("RGBA").getchannel("A"))), "alpha changed"
    dst = os.path.join(OUT_DIR, f"coin-pile-{size}-teal.webp")
    out.save(dst, "WEBP", quality=95, method=6)
    print("wrote", os.path.normpath(dst), f"coin hue {hue:.1f}")
