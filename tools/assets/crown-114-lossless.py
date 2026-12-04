"""crown-114.webp, lossless, from the crown's PNG master (art lane, queue 533).

On a 390 by 844 phone at 2 device pixels the reel draws the crown at 114 pixels (the 57 px sizes clause). The 117 copy, which the browser
picks there once it is in the srcset (queue 502), is resampled by 2.6 percent and reads 38.8 dB, under the bar. A 114 copy cut from the
master in one pass reads 65.6 dB. js/games/slots.js adds this copy to the crown's sharp srcset only, ahead of the 117 copy.

The method is the house one: premultiplied Lanczos resample, then WebP lossless (method 6), as crown-117-lossless.py.
Run from the repo root (needs Pillow):
    python3 tools/assets/crown-114-lossless.py
"""
import os
from PIL import Image

SRC = os.path.join("assets", "symbols-3d", "crown.png")
OUT = os.path.join("assets", "symbols-3d", "webp", "crown-114.webp")
SIZE = 114

im = Image.open(SRC).convert("RGBa").resize((SIZE, SIZE), Image.LANCZOS).convert("RGBA")
im.save(OUT, "WEBP", lossless=True, method=6)
print(f"wrote {OUT} ({os.path.getsize(OUT)} bytes)")
