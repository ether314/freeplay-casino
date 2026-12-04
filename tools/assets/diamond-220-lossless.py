"""diamond-220.webp, lossless, from the diamond's PNG master (art lane, queue 452).

On a 2560 by 1440 window at 1.5 the reel draws the diamond at 220 device pixels. The 222 copy drawn there was resampled a second
time to 220 and read 38.9 dB (under the 39 dB bar, in two of three runs). A 220 copy cut from the master in one pass reads 71.5 dB.
js/games/slots.js adds this copy to the diamond's srcset, ahead of the 222 copy.

The method is the house one: premultiplied Lanczos resample, then WebP lossless (method 6), as diamond-222-lossless.py.
Run from the repo root (needs Pillow):
    python3 tools/assets/diamond-220-lossless.py
"""
import os
from PIL import Image

SRC = os.path.join("assets", "symbols-3d", "diamond.png")
OUT = os.path.join("assets", "symbols-3d", "webp", "diamond-220.webp")
SIZE = 220

im = Image.open(SRC).convert("RGBa").resize((SIZE, SIZE), Image.LANCZOS).convert("RGBA")
im.save(OUT, "WEBP", lossless=True, method=6)
print(f"wrote {OUT} ({os.path.getsize(OUT)} bytes)")
