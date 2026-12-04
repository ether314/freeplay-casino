"""crown-119.webp, lossless, from the crown's PNG master (art lane, queue 491).

On a 1280 by 720 window at 1.25 the reel draws the crown at about 119 device pixels (the 95 px sizes clause, 118.75). The 128 copy drawn
there is resampled by about 7 percent and read 40.6 dB (under the 41 dB target). A 119 copy cut from the master in one pass reads 65.9 dB.
js/games/slots.js adds this copy to the crown's sharp srcset only, ahead of the 128 copy.

The method is the house one: premultiplied Lanczos resample, then WebP lossless (method 6), as crown-154-lossless.py.
Run from the repo root (needs Pillow):
    python3 tools/assets/crown-119-lossless.py
"""
import os
from PIL import Image

SRC = os.path.join("assets", "symbols-3d", "crown.png")
OUT = os.path.join("assets", "symbols-3d", "webp", "crown-119.webp")
SIZE = 119

im = Image.open(SRC).convert("RGBa").resize((SIZE, SIZE), Image.LANCZOS).convert("RGBA")
im.save(OUT, "WEBP", lossless=True, method=6)
print(f"wrote {OUT} ({os.path.getsize(OUT)} bytes)")
