# Turns tools/assets/wheel-pointer.py's render into assets/wheel/pointer.webp (art lane, 2026-12-14).
#   python3 -I tools/assets/wheel-pointer-webp.py <work dir>
import os
import sys

from PIL import Image

W = sys.argv[1]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'wheel')
os.makedirs(OUT, exist_ok=True)
im = Image.open(os.path.join(W, 'wheel-pointer.png')).convert('RGBA')
im = im.resize((im.width // 2, im.height // 2), Image.LANCZOS)   # rendered at twice the size, so the edge is smooth
p = os.path.join(OUT, 'pointer.webp')
im.save(p, 'WEBP', quality=84, method=6, alpha_quality=92)
print('pointer.webp', im.size, os.path.getsize(p), 'bytes')
