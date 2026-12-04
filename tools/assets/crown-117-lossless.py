"""crown-117.webp, lossless, from the crown's PNG master (art lane, queue 502).

On a 1440 by 900 window at 1 the reel draws the crown at 117 device pixels. With the 119 copy in the srcset (queue 491) the browser
picks it, resamples it by 1.7 percent, and the crown reads 37.7 dB, under the bar. A 117 copy cut from the master in one pass is the exact box
(queue 502). js/games/slots.js adds this copy to the crown's sharp srcset only, ahead of the 119 copy.

The method is the house one: premultiplied Lanczos resample, then WebP lossless (method 6), as crown-154-lossless.py.
Run from the repo root (needs Pillow):
    python3 tools/assets/crown-117-lossless.py
"""
import os
from PIL import Image

SRC = os.path.join("assets", "symbols-3d", "crown.png")
OUT = os.path.join("assets", "symbols-3d", "webp", "crown-117.webp")
SIZE = 117

im = Image.open(SRC).convert("RGBa").resize((SIZE, SIZE), Image.LANCZOS).convert("RGBA")
im.save(OUT, "WEBP", lossless=True, method=6)
print(f"wrote {OUT} ({os.path.getsize(OUT)} bytes)")
