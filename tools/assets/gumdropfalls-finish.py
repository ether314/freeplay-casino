# Gumdrop Falls symbols, finishing pass (2026-12-13): takes the raw Cycles renders of tools/assets/gumdropfalls-symbols.py and makes the
# pictures the game draws. For each symbol it deepens the colour, trims the render to its shape, fits it in a square with the same margin
# for every symbol, puts a dark outline and a soft shadow under it (so it reads on the pale grid), and writes the web copies.
#
# Run from the repo root (Pillow 10 or newer):
#   python3 tools/assets/gumdropfalls-finish.py <raw dir> [out dir = assets/gumdropfalls/sym] [--sheet contact.png]
# Writes <name>-<width>.webp for each width in WIDTHS. Existing files are replaced: the raw renders are the source.
import os
import sys

from PIL import Image, ImageChops, ImageEnhance, ImageFilter

RAW = sys.argv[1]
OUT = sys.argv[2] if len(sys.argv) > 2 and not sys.argv[2].startswith('--') else 'assets/gumdropfalls/sym'
SHEET = sys.argv[sys.argv.index('--sheet') + 1] if '--sheet' in sys.argv else None

MASTER = 512  # the square every symbol is fitted in
WIDTHS = [384, 288, 192, 144, 96, 64]
FIT = 0.86  # the larger side of the symbol, as a share of the square
# the outline of each symbol: a dark shade of its own colour, pulled toward the grid's violet
OUTLINE = {
    'gumdrop': (110, 0, 60), 'star': (58, 12, 130), 'bear': (0, 62, 120), 'twist': (120, 10, 50), 'strawberry': (110, 0, 20),
    'blueberry': (16, 20, 110), 'pear': (40, 86, 10), 'orange': (140, 50, 0), 'lemon': (140, 84, 0), 'lollipop': (120, 14, 90),
    'bomb': (60, 14, 110), 'goldstar': (150, 70, 0),
}
BIGGER = {'lollipop': 0.94, 'bomb': 0.92}  # the two specials fill more of their cell


def finish(name):
    im = Image.open(os.path.join(RAW, name + '.png')).convert('RGBA')
    r, g, b, a = im.split()
    rgb = Image.merge('RGB', (r, g, b))
    rgb = ImageEnhance.Color(rgb).enhance(1.42)
    rgb = ImageEnhance.Contrast(rgb).enhance(1.12)
    im = Image.merge('RGBA', (*rgb.split(), a))

    box = a.point(lambda v: 255 if v > 10 else 0).getbbox()
    im = im.crop(box)
    fit = BIGGER.get(name, FIT) * MASTER
    k = fit / max(im.size)
    # premultiplied resize, so the edge does not pick up the colour of clear pixels
    im = im.convert('RGBa').resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS).convert('RGBA')

    canvas = Image.new('RGBA', (MASTER, MASTER), (0, 0, 0, 0))
    ox = (MASTER - im.width) // 2
    oy = round((MASTER - im.height) * 0.46)
    canvas.paste(im, (ox, oy))

    alpha = canvas.getchannel('A')
    # the outline: the shape grown by a few pixels, with a round edge (blur, then a steep curve)
    grow = 7
    grown = alpha.filter(ImageFilter.GaussianBlur(grow)).point(lambda v: min(255, int(max(0, v - 28) * 4.2)))
    outline = Image.new('RGBA', (MASTER, MASTER), (*OUTLINE.get(name, (60, 10, 100)), 0))
    outline.putalpha(grown.point(lambda v: int(v * 0.9)))
    # the shadow: the grown shape, lower and soft
    shadow_a = ImageChops.offset(grown, 0, 12).filter(ImageFilter.GaussianBlur(9)).point(lambda v: int(v * 0.42))
    shadow = Image.new('RGBA', (MASTER, MASTER), (38, 0, 78, 0))
    shadow.putalpha(shadow_a)

    out = Image.alpha_composite(Image.alpha_composite(shadow, outline), canvas)
    return out


def main():
    os.makedirs(OUT, exist_ok=True)
    names = sorted(f[:-4] for f in os.listdir(RAW) if f.endswith('.png'))
    tiles = []
    for name in names:
        out = finish(name)
        tiles.append((name, out))
        for w in WIDTHS:
            small = out.convert('RGBa').resize((w, w), Image.LANCZOS).convert('RGBA')
            path = os.path.join(OUT, f'{name}-{w}.webp')
            if w <= 144:
                small.save(path, 'WEBP', lossless=True, method=6)
            else:
                small.save(path, 'WEBP', quality=92, method=6, alpha_quality=100)
        print(name, 'done')
    if SHEET:
        cols = 6
        rows = (len(tiles) + cols - 1) // cols
        t = 256
        sheet = Image.new('RGB', (cols * t, rows * t), (176, 140, 236))
        for i, (name, out) in enumerate(tiles):
            small = out.convert('RGBa').resize((t, t), Image.LANCZOS).convert('RGBA')
            sheet.paste(small, ((i % cols) * t, (i // cols) * t), small)
        sheet.save(SHEET)


main()
