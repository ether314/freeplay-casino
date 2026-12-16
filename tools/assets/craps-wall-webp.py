# Crops the middle tile of tools/assets/craps-wall.py's render and writes assets/craps/wall.webp (art lane, 2026-12-15).
#   python3 -I tools/assets/craps-wall-webp.py <work dir>
# The render is six pyramids by four at 104 px each; the middle four by two (416 x 208) repeats seamlessly, shown at 44 x 22 css px (176 x 88 here).
import os
import sys

from PIL import Image

W = sys.argv[1]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'craps')
os.makedirs(OUT, exist_ok=True)
im = Image.open(os.path.join(W, 'craps-wall.png')).convert('RGB')
tile = im.crop((104, 104, 104 + 416, 104 + 208)).resize((176, 88), Image.LANCZOS)
p = os.path.join(OUT, 'wall.webp')
tile.save(p, 'WEBP', quality=88, method=6)
print('wall.webp', tile.size, os.path.getsize(p), 'bytes')
# a 3-tile preview to judge the seam
prev = Image.new('RGB', (176 * 3, 88))
for k in range(3):
    prev.paste(tile, (k * 176, 0))
prev.save(os.path.join(W, 'craps-wall-preview.png'))
