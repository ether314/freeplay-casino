"""crown-124.webp and crown-126.webp, lossless, from the crown's PNG master (art lane, queue 570 item 1).

The sideways reel's sharp box is 16vw times the density, so it changes with the window. At 650 by 360 at 1.19x it draws the crown at 124 device px, and the
128 copy drew it at 1.03 times (item 34k's run read the 128 copies at 39.8 to 40.4 dB for four symbols there). At 680 by 380 at 1.15x it draws 126 px, and the 128 copy drew it at 1.02 times and
read 37.8 dB, under the 39 bar. A copy cut to each box in one pass is exact (the item 37 and 110 lesson), so each reads at its own box with no second resample:
124 reads 66.1 dB and 126 reads 65.9 dB at those windows. js/games/slots.js adds both to the crown's sharp srcset only.

Two copies were tried and taken out, and the reason belongs with this script. A 131 copy and a 135 copy cannot sit beside a 130 box: at 700 by 390 at 1.15x
the request is 128.8 px and the box 130, and at 680 by 380 at 1.19x the request is 129.5 and the box 131, so the smallest candidate at or above each request
is drawn at the wrong size (a 131 copy at 130 px read 37.0 dB, a 135 copy at 130 px 39.6 and at 131 px 39.8). Fixing those windows needs a sizes split by
density, which is a separate change (queue 570 item 1's follow-up).

The method is the house one: premultiplied Lanczos resample, then WebP lossless (method 6), as crown-110-lossless.py. Each copy is written only if it does
not exist.

Run from the repo root (needs Pillow):
    python3 tools/assets/crown-124-126-lossless.py
"""
import os

from PIL import Image

SRC = os.path.join("assets", "symbols-3d", "crown.png")
SIZES = (124, 126)


def main():
    master = Image.open(SRC).convert("RGBa")
    for size in SIZES:
        out_path = os.path.join("assets", "symbols-3d", "webp", f"crown-{size}.webp")
        if os.path.exists(out_path):
            print("kept (existing)", out_path)
            continue
        im = master.resize((size, size), Image.LANCZOS).convert("RGBA")
        im.save(out_path, "WEBP", lossless=True, method=6)
        print(f"wrote {out_path} ({os.path.getsize(out_path)} bytes)")


if __name__ == "__main__":
    main()
