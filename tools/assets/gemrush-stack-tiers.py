# Gem Rush bet coin stack tiers (art lane, round-sixty-one item PV): the TOTAL BET stack shows one coin on the low bets, three on the
# middle bets and five (the existing stack) on the high ones, so the stack reads as the bet. Each tier is a Blender render of the
# same stack with a different coin count (tools/assets/gemrush-stack.py, STACK_COINS), framed by the same camera, so the coins keep
# their size. This script crops each raw render to the same box as the five-coin picture and scales it by the same factor, so the
# bottom of the stack sits where the five-coin stack's does.
#
# Run from the repo root (Pillow and numpy, as the other lane scripts). Render the raw stacks first, into any folder:
#   STACK_COINS=1 blender -b --python tools/assets/gemrush-stack.py -- <dir>/stack-1.png
#   STACK_COINS=3 blender -b --python tools/assets/gemrush-stack.py -- <dir>/stack-3.png
#   STACK_COINS=5 blender -b --python tools/assets/gemrush-stack.py -- <dir>/stack-5.png
#   python3 tools/assets/gemrush-stack-tiers.py <dir>
# Writes assets/machine/coin-stack-1.webp and coin-stack-3.webp (WebP quality 95, method 6). The five-coin placement is checked
# first: placing the 5-coin raw render this way must reproduce assets/machine/coin-stack.png to within a mean difference of 6 (of 255).
# The best fit measured 3.5 (bicubic, scale 1.84, offset (3, 7)): gemrush-stack.py has changed a little since coin-stack.png was made, so
# the five-coin render and that picture differ slightly. A larger difference stops the script. Deterministic: no random numbers.
import os
import sys

import numpy as np
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")
OUT_DIR = os.path.join(ROOT, "assets", "machine")
BOX = (60, 72, 196, 203)  # the five-coin raw render's content box: its bounds, plus a pixel
SCALE = 1.84  # the five-coin picture's content over the raw content (the best fit to coin-stack.png, see the header)
OFFSET = (3, 7)  # where the scaled box sits on the 256 square (the best fit to coin-stack.png)


def place(raw_path):
    raw = Image.open(raw_path).convert("RGBA")
    crop = raw.crop(BOX)
    scaled = crop.resize((round(crop.width * SCALE), round(crop.height * SCALE)), Image.BICUBIC)
    canvas = Image.new("RGBA", (256, 256), (0, 0, 0, 0))
    canvas.paste(scaled, OFFSET)
    return canvas


def mean_diff(a, b):
    return float(np.abs(np.asarray(a, dtype=np.float32) - np.asarray(b, dtype=np.float32)).mean())


folder = sys.argv[1] if len(sys.argv) > 1 else "."
five = place(os.path.join(folder, "stack-5.png"))
reference = Image.open(os.path.join(OUT_DIR, "coin-stack.png")).convert("RGBA")
diff = mean_diff(five, reference)
assert diff < 6.0, f"the five-coin placement does not reproduce coin-stack.png (mean difference {diff:.2f}); the tiers are not written"
print(f"five-coin placement reproduces coin-stack.png: mean difference {diff:.2f}")

for n in (1, 3):
    picture = place(os.path.join(folder, f"stack-{n}.png"))
    alpha = np.asarray(picture.getchannel("A"))
    ys = np.nonzero(alpha > 20)[0]
    assert ys.size and abs(int(ys.max()) - int(np.nonzero(np.asarray(five.getchannel("A")) > 20)[0].max())) <= 1, f"{n}-coin stack does not sit on the five-coin stack's base"
    dst = os.path.join(OUT_DIR, f"coin-stack-{n}.webp")
    picture.save(dst, "WEBP", quality=95, method=6)
    print("wrote", os.path.normpath(dst))
