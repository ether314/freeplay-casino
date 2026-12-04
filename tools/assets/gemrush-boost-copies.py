# The Boost gem copies re-cut from their PNG masters (art lane, queue 401 item 1). The masters are the warm() output that
# tools/assets/gemrush-boost-png.py writes (spin-gem-boost.png, crest-gem-boost.png). Each copy is one premultiplied Lanczos resample
# of its master, as the base copies are:
#   spin-gem-boost-128.webp   128 by 69, lossless (the base SPIN 128 is lossless too)
#   spin-gem-boost-192.webp   192 by 103, lossless (the desktop 2x spin's copy; WebP q92 read 37.0 dB at 194 px, lossless 39 dB or more)
#   spin-gem-boost-560.webp   560 by 300, WebP quality 92, method 6 (the base SPIN 560's recipe, tools/assets/spin-560-origin.py)
#   crest-gem-boost-144.webp  144 by 144, lossless (as crest-gem-144 is)
#   crest-gem-boost-80.webp   80 by 80, lossless (the 1x lobby crest draws its copy at 76 px; a 72 copy read 34.6 dB there)
# Run from the repo root (Pillow, as the other lane scripts):
#   python3 tools/assets/gemrush-boost-copies.py
import os

from PIL import Image

OUT_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "assets", "machine")

# (master, copy, width, height, encode): encode is "lossless" or a WebP quality
JOBS = [
    ("spin-gem-boost.png", "spin-gem-boost-128.webp", 128, 69, "lossless"),
    ("spin-gem-boost.png", "spin-gem-boost-192.webp", 192, 103, "lossless"),  # the desktop 2x spin (194 by 104 device px); q92 read 37.0 dB
    ("spin-gem-boost.png", "spin-gem-boost-560.webp", 560, 300, 92),
    ("crest-gem-boost.png", "crest-gem-boost-144.webp", 144, 144, "lossless"),
    ("crest-gem-boost.png", "crest-gem-boost-80.webp", 80, 80, "lossless"),
]

for master, copy, w, h, encode in JOBS:
    im = Image.open(os.path.join(OUT_DIR, master)).convert("RGBa").resize((w, h), Image.LANCZOS).convert("RGBA")
    path = os.path.join(OUT_DIR, copy)
    if encode == "lossless":
        im.save(path, "WEBP", lossless=True, method=6)
    else:
        im.save(path, "WEBP", quality=encode, method=6)
    print("wrote", os.path.normpath(path), im.size, os.path.getsize(path), "bytes")
