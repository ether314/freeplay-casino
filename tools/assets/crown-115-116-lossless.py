"""crown-115 and crown-116 .webp, lossless, from the crown's PNG master (art lane, queue 573 item 32).

The sideways reel's sharp box is 95 CSS px times the density (1280 by 720 is the window where it is 115 to 116 device px: 95 times 1.21 is 114.95 and 95 times
1.22 is 115.9, and the box is the request rounded up). At 1280 by 720 at 1.21x it draws 115 px and the 117 copy resampled it by 1.7 percent (37.3 dB at HEAD);
at 1.22x it draws 116 px and the 117 copy resampled it by 0.9 percent (36.7 dB at HEAD). A copy cut to each box in one pass is exact (the item 18 lesson), so
each reads at its own box with no second resample. The copies are added to the crown's sharp srcset only (js/games/slots.js): the smallest candidate at or
above a request is the one drawn, so the only requests that change are the 115 and 116 ones. The 117 copy stays for the 117 box (1.23x).

The method is the house one: premultiplied Lanczos resample, then WebP lossless (method 6), as crown-118-123-lossless.py. Each copy is written only if it
does not exist.

Run from the repo root (needs Pillow):
    python3 tools/assets/crown-115-116-lossless.py
"""
import os

from PIL import Image

SRC = os.path.join("assets", "symbols-3d", "crown.png")
SIZES = (115, 116)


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
