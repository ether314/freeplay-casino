"""crown-154.webp, lossless, from the crown's PNG master (art lane, queue 487).

On a 1366 by 768 window at 1.5 the reel draws the crown at 154 device pixels. The 160 copy drawn there is resampled by about 4 percent
and read 39.5 dB (under the 41 dB target, in all three runs). A 154 copy cut from the master in one pass reads 66.7 dB.
js/games/slots.js adds this copy to the crown's sharp srcset only, ahead of the 220 and 224 copies.

The method is the house one: premultiplied Lanczos resample, then WebP lossless (method 6), as crown-220-lossless.py.
Run from the repo root (needs Pillow):
    python3 tools/assets/crown-154-lossless.py
"""
import os
from PIL import Image

SRC = os.path.join("assets", "symbols-3d", "crown.png")
OUT = os.path.join("assets", "symbols-3d", "webp", "crown-154.webp")
SIZE = 154

im = Image.open(SRC).convert("RGBa").resize((SIZE, SIZE), Image.LANCZOS).convert("RGBA")
im.save(OUT, "WEBP", lossless=True, method=6)
print(f"wrote {OUT} ({os.path.getsize(OUT)} bytes)")
