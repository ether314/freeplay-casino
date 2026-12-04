"""crown-180.webp, lossless, from the crown's PNG master (art lane, queue 543).

The Save-Data hero's crown (the sprite hero of the lobby, no 3D) at 390 by 844 at 1.5 draws 120 CSS px, 180 device px. Its sizes clause
asks for 118 CSS px (177 device px), so the browser takes the 192 copy and draws it resampled, which reads 40.8 dB (under the 41 dB target).
A 180 copy cut from the master in one pass reads 66 dB or better there. js/lobby.js adds this copy to the crown's hero srcset only
(`sharpImg`, for the crown), after the 144 copy.

The method is the house one: premultiplied Lanczos resample, then WebP lossless (method 6), as crown-146-lossless.py.
Run from the repo root (needs Pillow):
    python3 tools/assets/crown-180-lossless.py
"""
import os
from PIL import Image

SRC = os.path.join("assets", "symbols-3d", "crown.png")
OUT = os.path.join("assets", "symbols-3d", "webp", "crown-180.webp")
SIZE = 180

im = Image.open(SRC).convert("RGBa").resize((SIZE, SIZE), Image.LANCZOS).convert("RGBA")
im.save(OUT, "WEBP", lossless=True, method=6)
print(f"wrote {OUT} ({os.path.getsize(OUT)} bytes)")
