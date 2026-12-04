"""crown-110.webp, lossless, from the crown's PNG master (art lane, queue 430 item 34b).

On a 680 by 380 window at 1 device pixel the reel draws the crown at 110 device pixels. The 111 copy (queue 430 item 37) is the smallest copy at or above
that request, so the browser resamples it by 1 percent, and the crown reads 36.7 dB there, under the 39 bar (machine-draws). The 114 copy read 39.3 dB
at 110 px before item 37, so item 37 made this box worse. A 110 copy cut from the master in one pass is the exact box, so it reads at 110 px with no
second resample. js/games/slots.js adds this copy to the crown's sharp srcset only, ahead of the 111 copy.

The method is the house one: premultiplied Lanczos resample, then WebP lossless (method 6), as crown-117-lossless.py. The copy is written only if it
does not exist.

Run from the repo root (needs Pillow):
    python3 tools/assets/crown-110-lossless.py
"""
import os

from PIL import Image

SRC = os.path.join("assets", "symbols-3d", "crown.png")
OUT = os.path.join("assets", "symbols-3d", "webp", "crown-110.webp")
SIZE = 110

if os.path.exists(OUT):
    print("kept (existing)", OUT)
else:
    im = Image.open(SRC).convert("RGBa").resize((SIZE, SIZE), Image.LANCZOS).convert("RGBA")
    im.save(OUT, "WEBP", lossless=True, method=6)
    print(f"wrote {OUT} ({os.path.getsize(OUT)} bytes)")
