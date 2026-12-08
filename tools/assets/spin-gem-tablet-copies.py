"""SPIN and BOOST face copies between 440 and 552 px wide, lossless, for the tablet and sideways-phone bands (art lane, queue 573 item 76).

The SPIN and BOOST faces on 761 to 900 px wide windows at 3.1x to 3.99x draw 429 to 552 device px. The only copy there was spin-gem-560 (the master
itself, 560 by 300), which reads 41.1 dB at 3.0x, 40.3 at 3.6x and 39.7 at 3.99x, so the ladder reads under the 41 dB target. These copies are cut from the
PNG masters (spin-gem.png and spin-gem-boost.png, both 560 by 300) in one pass with the house method (premultiplied Lanczos, then WebP lossless, method 6),
so each is the nearest size to its box. tools/assets/tablet-face-bands.py picks among the copies on disk, smallest first, so these are used only where they
read 41.5 dB or better at their box.

Run from the repo root (needs Pillow):
    python3 tools/assets/spin-gem-tablet-copies.py
"""
import os
import sys
from PIL import Image

MASTERS = {
    'spin-gem': os.path.join('assets', 'machine', 'spin-gem.png'),
    'spin-gem-boost': os.path.join('assets', 'machine', 'spin-gem-boost.png'),
}
OUT_DIR = os.path.join('assets', 'machine')
WIDTHS = (440,)  # queue 605 item 1: only 440 is drawn (css/scene.css); 460, 500 and 552 were unreferenced and are removed (git history has them)

if "--check" in sys.argv:
    # queue 607 item 3: prints the widths this script would write, and exits, so a re-run cannot add orphans unnoticed
    print("widths:", ", ".join(map(str, WIDTHS)))
    sys.exit(0)

for stem, src in MASTERS.items():
    master = Image.open(src).convert('RGBa')
    w0, h0 = master.size
    for w in WIDTHS:
        h = round(h0 * w / w0)
        out = os.path.join(OUT_DIR, f'{stem}-{w}.webp')
        im = master.resize((w, h), Image.LANCZOS).convert('RGBA')
        im.save(out, 'WEBP', lossless=True, method=6)
        print(f'wrote {out} ({w} by {h}, {os.path.getsize(out)} bytes)')
