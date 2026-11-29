# Gem Rush Boost's bronze machine pieces (art lane, round-fifty item XA): Boost's frame is bronze, not gold, so the machine's
# gold ring reads as the Boost family with the stage (RA), the lobby tile (SA) and the velvet (SD). A hue shift in HSV keeps the
# ring's shading, its value and its alpha. Only the gold band is shifted (hues 15 to 70 degrees), so the dark red-brown edge
# pixels of the ring keep their colour. The frame is a border-image in css/scene.css, so this picture is the Boost frame's own
# file; a background blend or a filter on the frame would also warm the reels and the gems, which must keep their colour.
#
# Run from the repo root (Pillow and numpy, as the other lane scripts):
#   python3 tools/assets/gemrush-boost-pieces.py
# Writes assets/machine/gemrush-frame-boost.webp (WebP quality 95, method 6), as the gold frame is.
# Checks the result before it writes: the gold band's mean hue moves into bronze-orange (14 to 24 degrees), its value and
# saturation are kept within 0.02, and the alpha is unchanged from the gold frame. Deterministic: no random numbers.
import os

import numpy as np
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")
OUT_DIR = os.path.join(ROOT, "assets", "machine")
FRAME_SHIFT_DEG = -14.0  # gold (about 32 degrees) to bronze-orange (about 18 degrees), the Boost family's warm shift
GOLD_LO, GOLD_HI = 15.0, 70.0  # the gold band in degrees; the dark red-brown edge pixels (under 15 or over 330) are not shifted
MIN_SAT = 0.25  # below this a pixel is grey or near it, and keeps its colour
ALPHA_MIN = 200  # the opaque pixels of the picture


def hsv_float(im):
    arr = np.asarray(im.convert("RGB").convert("HSV"), dtype=np.float32)
    return arr[..., 0] * 360.0 / 255.0, arr[..., 1] / 255.0, arr[..., 2] / 255.0


def band(h, s, alpha):
    return (alpha > ALPHA_MIN) & (s > MIN_SAT) & (h >= GOLD_LO) & (h <= GOLD_HI)


def mean_hue_deg(h, mask):
    rad = np.radians(h[mask])
    return float(np.degrees(np.arctan2(np.sin(rad).mean(), np.cos(rad).mean())) % 360.0)


def bronze(src_path):
    im = Image.open(src_path).convert("RGBA")
    alpha = np.asarray(im.getchannel("A"))
    h, s, v = hsv_float(im)
    mask = band(h, s, alpha)
    h_out = np.where(mask, (h + FRAME_SHIFT_DEG) % 360.0, h)
    hsv = np.stack([h_out * 255.0 / 360.0, s * 255.0, v * 255.0], axis=-1)
    hsv = np.clip(np.round(hsv), 0, 255).astype(np.uint8)
    out = Image.fromarray(hsv, "HSV").convert("RGBA")
    out.putalpha(im.getchannel("A"))
    return out, alpha, (h, s, v), mask


src = os.path.join(OUT_DIR, "gemrush-frame.png")
out, alpha, (h0, s0, v0), mask = bronze(src)
h1, s1, v1 = hsv_float(out)
hue_before = mean_hue_deg(h0, mask)
hue_after = mean_hue_deg(h1, mask)
assert 14.0 <= hue_after <= 24.0, f"gemrush-frame-boost: the gold band's hue {hue_after:.1f} is not bronze-orange"
assert np.abs(v1[mask] - v0[mask]).max() <= 0.02 + 1 / 255, "value changed"
assert np.abs(s1[mask] - s0[mask]).max() <= 0.02 + 1 / 255, "saturation changed"
assert np.array_equal(np.asarray(out.getchannel("A")), alpha), "alpha changed"

dst = os.path.join(OUT_DIR, "gemrush-frame-boost.webp")
out.save(dst, "WEBP", quality=95, method=6)
print("wrote", os.path.normpath(dst), f"gold band hue {hue_before:.1f} -> {hue_after:.1f}, {int(mask.sum())} px shifted")
