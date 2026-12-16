# Finisher for tools/assets/slot-signs.py: shrinks each raw sign render (900 px wide) to a 600 px webp in assets/slotscenes/sign-<world>.webp.
#   python3 -I tools/assets/slot-signs-finish.py <raw dir>
import os
import sys

from PIL import Image

raw = sys.argv[1]
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'slotscenes')
total = 0
for name in sorted(os.listdir(raw)):
    if not name.endswith('.png'):
        continue
    key = name[:-4]
    im = Image.open(os.path.join(raw, name)).convert('RGBA')
    if im.width > 600:   # the signs are rendered at 900 px; the small Boost plaque (300 px) stays as it is
        im = im.resize((600, round(im.height * 600 / im.width)), Image.LANCZOS)
    dst = os.path.join(out, f'sign-{key}.webp')
    im.save(dst, 'WEBP', quality=86, method=6)
    n = os.path.getsize(dst)
    total += n
    print(f'sign-{key}.webp {im.size} {n} bytes')
print('total', total)
