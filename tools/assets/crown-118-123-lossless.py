"""crown-118 to crown-123 .webp, lossless, from the crown's PNG master (art lane, queue 573 item 18).

The sideways reel's sharp box is 95 CSS px times the density, so it changes with the window. At 1280 by 720 at 1.235x and 1.24x it draws the crown at 118 device
px, and the 119 copy resampled it by 1.7 percent: 36.9 dB at both (the probe's machine-draws run, HEAD). At 1280 by 720 at 1.29x it draws 123 px, and the 124
copy resampled it by 0.8 percent: 36.9 dB there. A copy cut to each box in one pass is exact (the item 37, 110 and 124 lesson), so each reads at its own box
with no second resample. The box is the request rounded up: the 95 px clause times the density gives requests of 117.3 to 123.0 px from 1.235x to 1.295x, and
the boxes there are 118, 119, 120, 121, 122, 123 and 124. A copy at each box makes the smallest candidate at or above the request the one drawn at its own size.
A 123 copy alone served the 120, 121 and 122 px boxes at 1.255x, 1.27x and 1.28x, reading 39.1, 37.8 and 37.0 dB, so the 120, 121 and 122 copies are added
as well. js/games/slots.js adds them to the crown's sharp srcset only. The 124 copy stays for the 124 box (1.295x reads 66.1 dB at HEAD).

The method is the house one: premultiplied Lanczos resample, then WebP lossless (method 6), as crown-124-126-lossless.py. Each copy is written only if it does
not exist.

Run from the repo root (needs Pillow):
    python3 tools/assets/crown-118-123-lossless.py
"""
import os

from PIL import Image

SRC = os.path.join("assets", "symbols-3d", "crown.png")
SIZES = (118, 120, 121, 122, 123)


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
