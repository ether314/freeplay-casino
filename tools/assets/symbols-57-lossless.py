"""crown-57.webp and diamond-57.webp, lossless, from the PNG masters (art lane, queue 496).

On a 390 by 844 phone at 1 device pixel the reel draws the crown and the diamond at 57 pixels (the 57 px sizes clause). Their 64 copies
drawn there are resampled by about 11 percent and read 40.4 dB (crown) and 40.2 dB (diamond), under the 41 dB target. A 57 copy cut
from the master in one pass reads 63.8 dB (crown) and 65.2 dB (diamond). js/games/slots.js adds these copies to the crown's and the
diamond's srcsets only, ahead of the 64 copies.

The method is the house one: premultiplied Lanczos resample, then WebP lossless (method 6), as crown-119-lossless.py.
Run from the repo root (needs Pillow):
    python3 tools/assets/symbols-57-lossless.py
"""
import os
from PIL import Image

SIZE = 57
for name in ("crown", "diamond"):
    SRC = os.path.join("assets", "symbols-3d", f"{name}.png")
    OUT = os.path.join("assets", "symbols-3d", "webp", f"{name}-57.webp")
    im = Image.open(SRC).convert("RGBa").resize((SIZE, SIZE), Image.LANCZOS).convert("RGBA")
    im.save(OUT, "WEBP", lossless=True, method=6)
    print(f"wrote {OUT} ({os.path.getsize(OUT)} bytes)")
