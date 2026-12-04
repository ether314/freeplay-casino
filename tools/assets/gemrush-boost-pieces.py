# Gem Rush Boost's warm machine pieces (art lane, round-fifty XA and round-fifty-one YD): Boost's gold pieces go bronze or copper,
# so the machine reads as the Boost family with the stage (RA), the lobby tile (SA) and the velvet (SD). A hue shift in HSV keeps each
# picture's shading, value, saturation and alpha. Only the gold band is shifted (hues 15 to 70 degrees), so the dark red-brown edge
# pixels of the frame keep their colour. The frame and the SPIN are border-image and background pictures, so each is its own file:
# a background blend or a filter on the frame would also warm the reels and the gems, which must keep their colour.
#
# Run from the repo root (Pillow and numpy, as the other lane scripts):
#   python3 tools/assets/gemrush-boost-pieces.py
# Writes, as WebP (quality 95, method 6), as the gold pictures are (the plaque is added in round sixty-six, item RL):
#   assets/machine/gemrush-frame-boost.webp      from gemrush-frame.png      (bronze, -14 degrees; XA)
#   assets/machine/spin-gem-boost.webp           from spin-gem.png           (copper, -18 degrees; YD)
#   assets/machine/spin-gem-boost-784.webp       from spin-gem-784.png       (the same, for 2.5 dppx phones; YD)
#   assets/machine/gemrush-plaque-boost.webp     from gemrush-plaque.png     (copper ring, -18 degrees; RL)
#   assets/machine/crest-gem-boost.webp          from crest-gem.png          (the big-win crest, copper, -18 degrees; VB)
# Each job checks its result before it writes: the gold band's mean hue lands in its target range, the value and saturation
# are kept within 0.02, and the alpha is unchanged from the gold picture. Deterministic: no random numbers.
import os

import numpy as np
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")
OUT_DIR = os.path.join(ROOT, "assets", "machine")
GOLD_LO, GOLD_HI = 15.0, 70.0  # the gold band in degrees; the dark red-brown edge pixels (under 15 or over 330) are not shifted
MIN_SAT = 0.25  # below this a pixel is grey or near it, and keeps its colour
ALPHA_MIN = 200  # the opaque pixels of the picture

# (gold source, Boost output, hue shift in degrees, target range for the gold band's mean hue after the shift)
JOBS = [
    # The source is the shipped 1024 px gold webp, which the shipped Boost frame was made from (art lane, queue 334 item 2: 43.1 dB; the
    # 624 px PNG gives 26 dB). A run re-encodes the shipped Boost frame at about 43 dB of itself, so do not run this script without a look.
    ("gemrush-frame.webp", "gemrush-frame-boost.webp", -14.0, (14.0, 24.0)),  # gold (about 35) to bronze-orange (about 20)
    ("spin-gem.png", "spin-gem-boost.webp", -18.0, (14.0, 26.0)),  # gold (about 38) to copper (about 20); -14 left it orange-gold (about 24)
    ("spin-gem-784.png", "spin-gem-boost-784.webp", -18.0, (14.0, 26.0)),  # the 784 px copy of the SPIN, the same shift
    ("gemrush-plaque.png", "gemrush-plaque-boost.webp", -18.0, (14.0, 26.0)),  # the title plaque's gold ring (round-sixty-six item RL); its ruby and emerald bezels are outside the gold band and keep their hue
    ("crest-gem.png", "crest-gem-boost.webp", -18.0, (14.0, 26.0)),  # the big-win card's winged crest (round-sixty-seven item VB); its gem keeps its hue as the plaque's bezels do
]


def hsv_float(im):
    arr = np.asarray(im.convert("RGB").convert("HSV"), dtype=np.float32)
    return arr[..., 0] * 360.0 / 255.0, arr[..., 1] / 255.0, arr[..., 2] / 255.0


def band(h, s, alpha):
    return (alpha > ALPHA_MIN) & (s > MIN_SAT) & (h >= GOLD_LO) & (h <= GOLD_HI)


def mean_hue_deg(h, mask):
    rad = np.radians(h[mask])
    return float(np.degrees(np.arctan2(np.sin(rad).mean(), np.cos(rad).mean())) % 360.0)


def warm(src_path, shift, target):
    im = Image.open(src_path).convert("RGBA")
    alpha = np.asarray(im.getchannel("A"))
    h0, s0, v0 = hsv_float(im)
    mask = band(h0, s0, alpha)
    h1 = np.where(mask, (h0 + shift) % 360.0, h0)
    hsv = np.stack([h1 * 255.0 / 360.0, s0 * 255.0, v0 * 255.0], axis=-1)
    hsv = np.clip(np.round(hsv), 0, 255).astype(np.uint8)
    out = Image.fromarray(hsv, "HSV").convert("RGBA")
    out.putalpha(im.getchannel("A"))
    h2, s2, v2 = hsv_float(out)
    hue_before, hue_after = mean_hue_deg(h0, mask), mean_hue_deg(h2, mask)
    assert target[0] <= hue_after <= target[1], f"{os.path.basename(src_path)}: the gold band's hue {hue_after:.1f} is outside {target}"
    assert np.abs(v2[mask] - v0[mask]).max() <= 0.02 + 1 / 255, f"{os.path.basename(src_path)}: value changed"
    assert np.abs(s2[mask] - s0[mask]).max() <= 0.02 + 1 / 255, f"{os.path.basename(src_path)}: saturation changed"
    assert np.array_equal(np.asarray(out.getchannel("A")), alpha), f"{os.path.basename(src_path)}: alpha changed"
    return out, hue_before, hue_after, int(mask.sum())


# pictures written at a width other than their source's (art lane, round one hundred and forty-six, SE): the Boost SPIN pill is drawn at
# 97 to 138 CSS px below 2.5 density, so its 560 px copy is written at 256 px (as tools/assets/machine-webp.py writes the base SPIN)
WIDTH = {"spin-gem-boost.webp": 256}

if __name__ == "__main__":  # the jobs run only as a script: importing this file for warm() writes nothing (art lane, queue 401 item 1)
    for src_name, dst_name, shift, target in JOBS:
        out, before, after, n = warm(os.path.join(OUT_DIR, src_name), shift, target)
        dst = os.path.join(OUT_DIR, dst_name)
        if dst_name in WIDTH:
            w = WIDTH[dst_name]
            out = out.convert("RGBa").resize((w, w * out.height // out.width), Image.LANCZOS).convert("RGBA")
        out.save(dst, "WEBP", quality=95, method=6)
        print("wrote", os.path.normpath(dst), f"gold band hue {before:.1f} -> {after:.1f}, {n} px shifted")
