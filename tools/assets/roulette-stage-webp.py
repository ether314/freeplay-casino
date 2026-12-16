# Turns tools/assets/roulette-stage.py's two renders into the pictures the game loads (art lane, 2026-12-14).
#   python3 -I tools/assets/roulette-stage-webp.py <work dir>
# stage: 1600 x 900 walnut bar-top behind the wheel; bowl: 1024 x 384 grain strip the live wheel's bowl wraps (js/wheel3d.js).
import os
import sys

from PIL import Image

W = sys.argv[1]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'roulette')
os.makedirs(OUT, exist_ok=True)
for src, dst, q in (('roulette-stage.png', 'stage.webp', 70), ('roulette-bowl.png', 'bowl.webp', 80)):
    im = Image.open(os.path.join(W, src)).convert('RGB')
    p = os.path.join(OUT, dst)
    im.save(p, 'WEBP', quality=q, method=6)
    print(dst, im.size, os.path.getsize(p), 'bytes')
