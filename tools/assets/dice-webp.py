#!/usr/bin/env python3
"""WebP copies of the dice pictures in assets/dice/: die-N.png (the lobby's dice tiles) and face-N.png (the play screens'
top faces, js/dice-faces.js). The PNGs are the sources (tools/assets/die.py, Blender). The pages load the .webp copies:
a PNG die is 85 to 93 KB and a face is 93 to 104 KB, a WebP about 8 to 10 KB, and the lobby's dice tiles and the play
screens' three-dice boxes both draw them at 60 to 110 CSS px, so 384 px stays the largest size they need at 3x.

Quality 92, method 6, as machine-webp.py writes its copies. The script prints the colour error on the opaque pixels (PSNR,
dB; 39 dB or more is the bar) and whether the alpha changed, and exits 1 if either check fails. Pillow is used because
ImageMagick's WebP writer ignores its quality setting below 100.

Usage: python3 tools/assets/dice-webp.py       (writes assets/dice/*.webp next to each PNG; needs Pillow with WebP support)
"""
import glob
import math
import os
import sys

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
DICE = os.path.join(HERE, "..", "..", "assets", "dice")
QUALITY = 96  # the satin faces of casino-die.py carry a fine grain: at 92 they measured 38.4 dB, under the 39 dB bar
MIN_PSNR = 39.0

failed = False
# the faces by default (the lobby dice die-N are converted by naming them: dice-webp.py "die-*.png"); the felt backdrops are left alone
for src in sorted(glob.glob(os.path.join(DICE, sys.argv[1] if len(sys.argv) > 1 else "face-[1-6].png"))):
    name = os.path.splitext(os.path.basename(src))[0]
    out = os.path.join(DICE, name + ".webp")
    im = Image.open(src).convert("RGBA")
    im.load()
    im.save(out, "WEBP", quality=QUALITY, method=6)
    if name.startswith("die-"):
        # the lobby's dice are drawn at 186 to 327 device px at 3x and about 190 at 2x (round one hundred and fifty, PM): a 192 px copy serves
        # 1x and 2x screens, and the 384 px copy serves 3x (js/lobby.js die(), srcset)
        small = im.convert("RGBa").resize((192, 192), Image.LANCZOS).convert("RGBA")
        small.save(os.path.join(DICE, name + "-192.webp"), "WEBP", quality=QUALITY, method=6)

    back = Image.open(out).convert("RGBA")
    back.load()
    src_b, out_b = im.tobytes(), back.tobytes()  # RGBA bytes, four to a pixel
    alpha_same = src_b[3::4] == out_b[3::4]

    # colour error on the pixels the source leaves opaque (a fully transparent pixel has no colour to compare)
    se = 0
    n = 0
    for i in range(0, len(src_b), 4):
        if src_b[i + 3] != 255:
            continue
        for c in range(3):
            d = src_b[i + c] - out_b[i + c]
            se += d * d
        n += 3
    mse = se / n if n else 0.0
    psnr = 99.0 if mse == 0 else 10 * math.log10(255 * 255 / mse)

    a, b = os.path.getsize(src), os.path.getsize(out)
    ok = alpha_same and psnr >= MIN_PSNR
    failed = failed or not ok
    print(f"{name:8s} q{QUALITY}  {a:7d} -> {b:6d} bytes  psnr {psnr:5.1f} dB  alpha {'same' if alpha_same else 'CHANGED'}  {'ok' if ok else 'FAIL'}")

sys.exit(1 if failed else 0)
