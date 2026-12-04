"""crown-220.webp, lossless, from the crown's PNG master (art lane, queue 486).

On a 2560 by 1440 window at 1.5 the reel draws the crown at 220 device pixels. The 224 copy drawn there is resampled to 220 and read
40.9 dB (under the 41 dB target). A 220 copy cut from the master in one pass is the exact box. js/games/slots.js adds this copy to the
crown's srcset only (the crown's sharp srcset, `SHARP_AT_1X`), ahead of the 224 copy.

The method is the house one: premultiplied Lanczos resample, then WebP lossless (method 6), as diamond-222-lossless.py (the house method).
Run from the repo root (needs Pillow):
    python3 tools/assets/crown-220-lossless.py
"""
import os
from PIL import Image

SRC = os.path.join("assets", "symbols-3d", "crown.png")
OUT = os.path.join("assets", "symbols-3d", "webp", "crown-220.webp")
SIZE = 220

im = Image.open(SRC).convert("RGBa").resize((SIZE, SIZE), Image.LANCZOS).convert("RGBA")
im.save(OUT, "WEBP", lossless=True, method=6)
print(f"wrote {OUT} ({os.path.getsize(OUT)} bytes)")
