# The 144 px copies of the sin machines' pictures (art lane, item casino-sins-win-144).
# A pulsing win cell draws about 137 to 140 device px on a wide window, where the 128 copy read 38.2 to 39.0 dB (win-psnr.py):
# this writes the 144 copy of every sin picture from its 384 master, so the srcset of js/games/sins.js can offer it.
#
#   python3 -I tools/assets/sins-144.py [--check]
#
# Needs Pillow with WebP. Writes assets/sins/3d/<name>-144.webp for each <name>-384.webp (plain, halo, seal and win).
import os
import sys

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
OUTDIR = os.path.join(HERE, "..", "..", "assets", "sins", "3d")
SIDE = 144


def main():
    check = "--check" in sys.argv
    masters = sorted(f for f in os.listdir(OUTDIR) if f.endswith("-384.webp"))
    if not masters:
        sys.exit("no 384 masters in " + OUTDIR)
    for master in masters:
        src = os.path.join(OUTDIR, master)
        dst = os.path.join(OUTDIR, master.replace("-384.webp", "-144.webp"))
        if check:
            print("present" if os.path.exists(dst) else "missing", os.path.basename(dst))
            continue
        im = Image.open(src).convert("RGBA")
        # premultiplied resize, so the transparent pixels do not darken the edges (the art lane's method)
        im = im.convert("RGBa").resize((SIDE, SIDE), Image.LANCZOS).convert("RGBA")
        im.save(dst, "WEBP", lossless=True, method=6)  # lossy alpha reads 33 dB against the master; lossless 67 dB
        print("wrote", os.path.basename(dst))


if __name__ == "__main__":
    main()
