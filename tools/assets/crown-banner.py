# Video Poker's big-win crown (art lane, 2026-12-24): the app icon's jeweled crown (tools/assets/crown-icon.py), cut out and sized for the win banner.
#
#   blender -b -P tools/assets/crown-icon.py -- --out DIR --samples 128 --size 512     (renders DIR/crown.png, transparent)
#   python3 -I tools/assets/crown-banner.py DIR                                       (writes assets/videopoker/crown.webp)
import os
import subprocess
import sys

from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
src = sys.argv[1]
im = Image.open(os.path.join(src, "crown.png")).convert("RGBA")
im = im.crop(im.getchannel("A").point(lambda v: 255 if v > 24 else 0).getbbox())
im = im.resize((360, round(im.height * 360 / im.width)), Image.LANCZOS)  # 2 device pixels to a CSS pixel at its widest
cut = os.path.join(src, "crown-banner.png")
im.save(cut)
os.makedirs(os.path.join(ROOT, "assets", "videopoker"), exist_ok=True)
dst = os.path.join(ROOT, "assets", "videopoker", "crown.webp")
subprocess.run(["cwebp", "-q", "90", "-alpha_q", "100", "-sharp_yuv", "-m", "6", "-quiet", cut, "-o", dst], check=True)
print(im.size, os.path.getsize(dst), "bytes")
