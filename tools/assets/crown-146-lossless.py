"""crown-146.webp, lossless, from the crown's PNG master (art lane, queue 538).

On a 1366 by 1024 window at 1 the reel draws the crown at 146 pixels (the 146 px sizes clause). The 154 copy drawn there is resampled by
5 percent and reads 40.6 dB (under the 41 dB target). A 146 copy cut from the master in one pass reads about 65 dB. js/games/slots.js
adds this copy to the crown's sharp srcset only, ahead of the 154 copy. (A 1536 by 864 window at 1.25 asks for 146.25 px and stays on
the 154 copy, 40.4 to 40.6 dB: no copy at or below 146.25 can serve it, and a 147 copy would be resampled by about 0.7 percent.)

The method is the house one: premultiplied Lanczos resample, then WebP lossless (method 6), as crown-114-lossless.py.
Run from the repo root (needs Pillow):
    python3 tools/assets/crown-146-lossless.py
"""
import os
from PIL import Image

SRC = os.path.join("assets", "symbols-3d", "crown.png")
OUT = os.path.join("assets", "symbols-3d", "webp", "crown-146.webp")
SIZE = 146

im = Image.open(SRC).convert("RGBa").resize((SIZE, SIZE), Image.LANCZOS).convert("RGBA")
im.save(OUT, "WEBP", lossless=True, method=6)
print(f"wrote {OUT} ({os.path.getsize(OUT)} bytes)")
