#!/usr/bin/env python3
"""WebP copies of the Gem Rush machine's pictures (assets/machine/*.png), which the base Gem Rush route loads.

The PNGs are the sources (Blender and GIMP output, written by the tools/assets/gemrush-*.py scripts and the gimp/ scripts). The
route loads the .webp copies, so the first load of the slots route drops from about 3.9 MB to well under 1 MB. Quality 95 for the
velvet (its fine grain is the point of the GIMP pass: at 90 it smooths), 90 for the two crystal stages (their glows and dark
areas do not show the difference at 1:1), 95 for the frame, plaque, bezel, spin face, logo, glow ring and coin, which are
9-slice borders and sprites with alpha. Pillow is used because ImageMagick's WebP writer ignores its quality setting below 100.

Usage: python3 tools/assets/machine-webp.py          (writes next to each PNG; needs Pillow with WebP support)
"""
import glob
import os
import sys

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
MACHINE = os.path.join(HERE, "..", "..", "assets", "machine")
QUALITY = {"reel-velvet": 95, "stage-gem": 90, "stage-gem-portrait": 92, "window-bezel": 100}  # window-bezel: a border image drawn to 370 device px at 3x, 41.0 dB at 100 (queue 428 item 5); stage-gem-portrait: 40.64 dB at 90 and 41.37 at 92 (59 to 83 KB), the same at every box from 925 to 1772 px (queue 573 item 87)
DEFAULT = 95
# pictures written at a width other than their PNG's (art lane, round one hundred and forty-six, SC): the Gem Rush logo is drawn at
# 269 to 493 device px across the widths checked (tools/playtest/picture-sizes.cjs), so its 1024 px PNG is written at 480 px.
# The SPIN pill (spin-gem, the base route below 2.5 density) is drawn at 97 to 138 CSS px, so its 560 px PNG is written at 256 px (SE, round 146)
# window-bezel: the reel bezel's copies at the sizes its border image draws (queue 428 item 9, written by tools/assets/window-bezel-sizes.py; lossless, since quality 100 falls under 41 dB in each band)
VARIANTS = {"window-bezel": [("-120", 120), ("-136", 136), ("-168", 168), ("-184", 184), ("-200", 200), ("-256", 256), ("-312", 312), ("-336", 336), ("-408", 408)], "tile-gem-rush": [("-384", 384), ("-192", 192)], "crest-gem": [("-224", 224), ("-112", 112)], "coin-stack": [("-80", 80), ("-40", 40), ("-96", 96), ("-24", 24), ("-48", 48), ("-56", 56), ("-72", 72)], "blackjack-card": [("-128", 128), ("-256", 256)], "roulette-wheel": [("-256", 256)]}
WIDTH = {"logo-gem-rush": 480, "spin-gem": 256}
# variants written lossless: the 1x lobby tile (154 device px) reads 30.9 dB as a q95 WebP and 45.9 dB lossless, against the 576 px source
# (art lane, queue 187: the 1x tile now takes the 192 copy, which is lossless; the old 160 q95 copy is retired)
LOSSLESS_VARIANTS = {"tile-gem-rush-192", "coin-stack-80", "coin-stack-96", "coin-stack-24", "coin-stack-48", "coin-stack-56", "coin-stack-72", "window-bezel-120", "window-bezel-136", "window-bezel-168", "window-bezel-184", "window-bezel-200", "window-bezel-256", "window-bezel-312", "window-bezel-336", "window-bezel-408"}  # coin-stack-80: the bet stack's 2x copy, 39.00 dB at 60 px as q95 (queue 428 item 3); coin-stack-96: the 2.5 to 3.49 wide copy (queue 428 item 7); -24 to -72: the short-window copies (queue 428 item 8)
# PNGs kept as design masters with no WebP copy (art lane, queue 428 items 2 and 4). coin-gold: the still render of the win coin, which
# gemrush-coin-spin.py turns into the flying strip (coin-spin.webp); its copy read 38.4 dB and no route drew it. logo-gem-rush and
# logo-gem-rush-boost: the pages draw only the sized plaque copies (-192 to -896, from density-2x-copies.py and logo-384-short-2x.py), so
# the 480 px WIDTH entry above is not written (its copy read 36.3 dB and no route drew it)
NO_COPY = {"coin-gold", "logo-gem-rush", "logo-gem-rush-boost"}

total_png = total_webp = 0
for src in sorted(glob.glob(os.path.join(MACHINE, "*.png"))):
    name = os.path.splitext(os.path.basename(src))[0]
    if name in NO_COPY:
        continue
    out = os.path.join(MACHINE, name + ".webp")
    q = QUALITY.get(name, DEFAULT)
    im = Image.open(src)
    im.load()
    if name in WIDTH:
        w = WIDTH[name]
        # resampled with premultiplied alpha, so the transparent edge of the logo does not fringe
        im = im.convert("RGBa").resize((w, w * im.height // im.width), Image.LANCZOS).convert("RGBA")
    im.save(out, "WEBP", quality=q, method=6)
    # extra copies at other widths (name, width): the Gem Rush lobby tile is drawn at 154 CSS px, so a 2x screen takes the 384 px copy
    # and a 3x screen the 576 px one (js/lobby.js gemRushTile, srcset; round one hundred and fifty, PM)
    for suffix, w in VARIANTS.get(name, []):
        small = Image.open(src).convert("RGBA")
        small.load()
        small = small.convert("RGBa").resize((w, w * small.height // small.width), Image.LANCZOS).convert("RGBA")
        out_v = os.path.join(MACHINE, name + suffix + ".webp")
        if name + suffix in LOSSLESS_VARIANTS:
            small.save(out_v, "WEBP", lossless=True, method=6)
        else:
            small.save(out_v, "WEBP", quality=q, method=6)
    a, b = os.path.getsize(src), os.path.getsize(out)
    total_png += a
    total_webp += b
    print(f"{name:22s} q{q}  {a:9d} -> {b:7d} bytes")
print(f"total {total_png} -> {total_webp} bytes")
sys.exit(0)
