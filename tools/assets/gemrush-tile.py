#!/usr/bin/env python3
"""The Gem Rush lobby tile's picture (art lane, 2026-11-29): the cabinet's gold ring (assets/machine/gemrush-frame.png, Blender) with the
crown and the diamond (assets/symbols-3d, Blender) set inside it, on a dark violet ground. 576 x 576, so the tile is sharp at 3x.

Run from the repo root (needs Pillow, which tools/assets/machine-webp.py already uses):
    python3 tools/assets/gemrush-tile.py    (writes assets/machine/tile-gem-rush.png and .webp)
Deterministic: fixed positions, no random numbers.
"""
import os

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, "..", "..")
SIZE = 576
GROUND = (22, 10, 46, 255)

frame = Image.open(os.path.join(ROOT, "assets/machine/gemrush-frame.png")).convert("RGBA").resize((SIZE, SIZE), Image.LANCZOS)
crown = Image.open(os.path.join(ROOT, "assets/symbols-3d/webp/crown.webp")).convert("RGBA")
diamond = Image.open(os.path.join(ROOT, "assets/symbols-3d/webp/diamond.webp")).convert("RGBA")

# the picture's ground fills only the inside of the ring: the corners outside the frame stay transparent, so the tile shows its own colour there
from PIL import ImageDraw
alpha = frame.getchannel("A").point(lambda a: 255 if a > 40 else 0)
probe = Image.merge("RGB", (alpha, alpha, alpha))
ImageDraw.floodfill(probe, (SIZE // 2, SIZE // 2), (128, 128, 128), thresh=0)
inside = probe.getchannel("R").point(lambda v: 255 if v == 128 else 0)
canvas = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
# a soft violet glow behind the centre, so the frame and the two gems stand out
glow = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
for r in range(260, 0, -4):
    a = int(90 * (1 - r / 260) ** 1.6)
    ring = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    ring.paste((120, 60, 200, a), (SIZE // 2 - r, SIZE // 2 - r, SIZE // 2 + r, SIZE // 2 + r))
    glow = Image.alpha_composite(glow, ring)
ground = Image.new("RGBA", (SIZE, SIZE), GROUND)
ground.putalpha(inside)
canvas = Image.alpha_composite(canvas, ground)
glow.putalpha(Image.composite(glow.getchannel("A"), Image.new("L", (SIZE, SIZE), 0), inside))
canvas = Image.alpha_composite(canvas, glow)
canvas = Image.alpha_composite(canvas, frame)

# the crown sits high and to the left, the diamond low and to the right, a little overlapped
cs = int(SIZE * 0.48)
ds = int(SIZE * 0.44)
crown_s = crown.resize((cs, cs), Image.LANCZOS)
diamond_s = diamond.resize((ds, ds), Image.LANCZOS)
canvas.alpha_composite(crown_s, (int(SIZE * 0.13), int(SIZE * 0.13)))
canvas.alpha_composite(diamond_s, (int(SIZE * 0.38), int(SIZE * 0.38)))

out_png = os.path.join(ROOT, "assets/machine/tile-gem-rush.png")
canvas.save(out_png)
canvas.save(os.path.join(ROOT, "assets/machine/tile-gem-rush.webp"), "WEBP", quality=95, method=6)
print("wrote", out_png, canvas.size)
