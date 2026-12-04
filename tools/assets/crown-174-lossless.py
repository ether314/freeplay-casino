"""crown-174.webp, lossless, from the crown's PNG master (art lane, queue 544).

The lobby's crown tile at 1280 by 800 and 1366 by 768 at 1.5 draws 174 device px (116 CSS px). The 192 copy the browser took there reads
41.7 dB, and the 180 copy added with the hero (queue 543) reads 39.6 dB, a 3 percent downscale. A 174 copy cut from the master in one pass
reads about 67 dB. js/lobby.js adds this copy to the crown's sharp srcset only, ahead of the 180 copy.

The method is the house one: premultiplied Lanczos resample, then WebP lossless (method 6), as crown-180-lossless.py.
Run from the repo root (needs Pillow):
    python3 tools/assets/crown-174-lossless.py
"""
import os
from PIL import Image

SRC = os.path.join("assets", "symbols-3d", "crown.png")
OUT = os.path.join("assets", "symbols-3d", "webp", "crown-174.webp")
SIZE = 174

im = Image.open(SRC).convert("RGBa").resize((SIZE, SIZE), Image.LANCZOS).convert("RGBA")
im.save(OUT, "WEBP", lossless=True, method=6)
print(f"wrote {OUT} ({os.path.getsize(OUT)} bytes)")
