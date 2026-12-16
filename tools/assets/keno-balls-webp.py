# Turns tools/assets/keno-balls.py's render into assets/keno/balls.webp (art lane, 2026-12-14).
#   python3 -I tools/assets/keno-balls-webp.py <work dir>
import os
import sys

from PIL import Image

W = sys.argv[1]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'keno')
os.makedirs(OUT, exist_ok=True)
im = Image.open(os.path.join(W, 'keno-balls.png')).convert('RGBA')
p = os.path.join(OUT, 'balls.webp')
im.save(p, 'WEBP', quality=82, method=6, alpha_quality=90)
print('balls.webp', im.size, os.path.getsize(p), 'bytes')
