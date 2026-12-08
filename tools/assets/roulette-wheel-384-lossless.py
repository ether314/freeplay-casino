"""roulette-wheel-384.webp, lossless, from the wheel's PNG master (art lane, queue 582 item 3).

The lobby's 180 CSS px roulette tile is 270 device px at 1.5x and 360 at 2x. The 576 copy drew 360 px at 1.6 times and read 41.2 dB there; a 384
copy cut from the master in one pass reads 48.2 dB at 360 px and 54.4 at 270. The 256 copy is the pick from 1.07x to 1.49x (43.3 dB at 270 px), so this
copy takes 1.5x to 2.99x (css/scene.css). Above 2.99x the 576 copy stays: no copy in the set reads 41 dB at 3x (the master is 576 px).

The method is the house one: premultiplied Lanczos resample, then WebP lossless (method 6). Run from the repo root (needs Pillow):
    python3 tools/assets/roulette-wheel-384-lossless.py
"""
import os
from PIL import Image

SRC = os.path.join("assets", "machine", "roulette-wheel.png")
OUT = os.path.join("assets", "machine", "roulette-wheel-384.webp")
SIZE = 384

im = Image.open(SRC).convert("RGBa").resize((SIZE, SIZE), Image.LANCZOS).convert("RGBA")
im.save(OUT, "WEBP", lossless=True, method=6)
print(f"wrote {OUT} ({os.path.getsize(OUT)} bytes)")
