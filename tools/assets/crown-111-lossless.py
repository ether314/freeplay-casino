"""crown-111.webp, lossless, from the crown's PNG master (art lane, queue 430 item 37).

On a 1280 by 720 window at 1.16 device pixels the reel draws the crown at 111 device pixels (96 CSS px). The 114 copy is in the crown's srcset,
so the browser picks it and resamples it by 2.7 percent, and the crown reads 38.5 dB, under the 39 bar (machine-draws, queue 430 item 37). A 111 copy
cut from the master in one pass is the exact box, so it reads at 111 px with no second resample. js/games/slots.js adds this copy to the crown's sharp
srcset only, ahead of the 114 copy.

The method is the house one: premultiplied Lanczos resample, then WebP lossless (method 6), as crown-117-lossless.py. The copy is written only if it
does not exist.

Run from the repo root (needs Pillow):
    python3 tools/assets/crown-111-lossless.py
"""
import os

from PIL import Image

SRC = os.path.join("assets", "symbols-3d", "crown.png")
OUT = os.path.join("assets", "symbols-3d", "webp", "crown-111.webp")
SIZE = 111

if os.path.exists(OUT):
    print("kept (existing)", OUT)
else:
    im = Image.open(SRC).convert("RGBa").resize((SIZE, SIZE), Image.LANCZOS).convert("RGBA")
    im.save(OUT, "WEBP", lossless=True, method=6)
    print(f"wrote {OUT} ({os.path.getsize(OUT)} bytes)")
