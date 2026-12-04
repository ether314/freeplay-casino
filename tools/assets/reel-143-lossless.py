"""ruby, topaz, crown, diamond, emerald, amethyst and bars at 143 px, lossless, from the PNG masters (art lane, queue 506).

On a 1280 by 720 window at 1.5 the reel's boxes are 95.4 CSS px (143.1 device px) and the sizes clause asks for 142.5. The browser
takes the 144 copy and draws it resampled by 0.7 percent, which reads 36.0 to 40.5 dB on every symbol (under the bar in three of
three runs). A 143 copy cut from the master in one pass is the exact box. js/games/slots.js adds these copies to the sharp reel
srcsets (the SHARP_AT_1X symbols, and the diamond's), ahead of the 144 copies.

The method is the house one: premultiplied Lanczos resample, then WebP lossless (method 6), as symbols-57-lossless.py.
Run from the repo root (needs Pillow):
    python3 tools/assets/reel-143-lossless.py
"""
import os
from PIL import Image

SIZE = 143
for name in ("ruby", "topaz", "crown", "diamond", "emerald", "amethyst", "bars"):
    SRC = os.path.join("assets", "symbols-3d", f"{name}.png")
    OUT = os.path.join("assets", "symbols-3d", "webp", f"{name}-143.webp")
    im = Image.open(SRC).convert("RGBa").resize((SIZE, SIZE), Image.LANCZOS).convert("RGBA")
    im.save(OUT, "WEBP", lossless=True, method=6)
    print(f"wrote {OUT} ({os.path.getsize(OUT)} bytes)")
