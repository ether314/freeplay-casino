# The lobby card of Blackjack (art lane, 2026-12-14): the rendered table in play, cropped to the card's shape.
#   node tools/assets/blackjack-cover.cjs felt.png && python3 -I tools/assets/blackjack-cover.py felt.png
# Writes assets/blackjack/cover-blackjack.webp (510 by 312: a photograph-like picture needs more pixels than the drawn covers). The input is the 1920 by 1200 capture of the stage: the crop keeps the dealer's cards, the
# felt's legend, the player's K and Q and the shoe.
import os
import sys

from PIL import Image

im = Image.open(sys.argv[1]).convert('RGB')
x0, y0, w = 340, 180, 1240
h = round(w * 208 / 340)
im = im.crop((x0, y0, x0 + w, y0 + h)).resize((510, 312), Image.LANCZOS)
out = sys.argv[sys.argv.index('--out') + 1] if '--out' in sys.argv else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'blackjack')
dst = os.path.join(out, 'cover-blackjack.webp')
im.save(dst, 'WEBP', quality=86, method=6)
print('cover-blackjack.webp', os.path.getsize(dst), 'bytes')
