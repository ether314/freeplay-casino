# Gumdrop Falls symbols, finishing pass (2026-12-13): takes the raw Cycles renders of tools/assets/gumdropfalls-symbols.py and makes the
# pictures the game draws. For each symbol it deepens the colour, trims the render to its shape, fits it in a square with the same margin
# for every symbol, puts a dark outline and a soft shadow under it (so it reads on the pale grid), and writes the web copies.
#
# Run from the repo root (Pillow 10 or newer):
#   python3 tools/assets/gumdropfalls-finish.py <raw dir> [out dir = assets/gumdropfalls/sym] [--sheet contact.png]
# Writes <name>-<width>.webp for each width in WIDTHS. Existing files are replaced: the raw renders are the source.
#
# The scenery (tools/assets/gumdropfalls-scene.py: frame, logo, backdrop, backdrop-tall) has its own pass:
#   python3 tools/assets/gumdropfalls-finish.py --scene <raw scene dir> [out dir = assets/gumdropfalls]
# It writes frame-1560.webp, logo-1120.webp and logo-560.webp (outlined like a sticker), backdrop-1920.webp and backdrop-1280.webp,
# backdrop-tall-900.webp and backdrop-tall-600.webp, and the same four with -night- in the name (the valley at dusk, for the free spins).
# The backdrops get a light blur: they sit behind the game, and the renders are not denoised. A picture whose render is not in the raw dir is skipped.
# If the raw dir holds clouds.png (two clouds side by side on a clear film), it also writes cloud-a.webp and cloud-b.webp, the drifting clouds.
# If it holds coin-0.png to coin-7.png (tools/assets/gumdropfalls-coin.py), it also writes coin-spin-1024.webp, the win fountain's coin.
import os
import sys

from PIL import Image, ImageChops, ImageEnhance, ImageFilter

SCENE = sys.argv[sys.argv.index('--scene') + 1] if '--scene' in sys.argv else None
ARGS = [a for i, a in enumerate(sys.argv[1:], 1) if not a.startswith('--') and sys.argv[i - 1] not in ('--scene', '--sheet')]
RAW = None if SCENE else ARGS[0]
OUT = (ARGS[0] if SCENE and ARGS else 'assets/gumdropfalls') if SCENE else (ARGS[1] if len(ARGS) > 1 else 'assets/gumdropfalls/sym')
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
BIGGER = {'lollipop': 0.94, 'bomb': 0.92, 'twist': 0.94}  # the two specials fill more of their cell; the twist candy is mostly wrapper, so it is fitted larger to read the size of the other sweets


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


def deepen(im, colour, contrast):
    """More colour and contrast, alpha untouched."""
    if im.mode != 'RGBA':
        rgb = ImageEnhance.Color(im.convert('RGB')).enhance(colour)
        return ImageEnhance.Contrast(rgb).enhance(contrast)
    r, g, b, a = im.split()
    rgb = ImageEnhance.Color(Image.merge('RGB', (r, g, b))).enhance(colour)
    rgb = ImageEnhance.Contrast(rgb).enhance(contrast)
    return Image.merge('RGBA', (*rgb.split(), a))


def grown(alpha, radius, gain=4.2, floor=28):
    """The shape grown by about `radius` pixels with a round edge."""
    return alpha.filter(ImageFilter.GaussianBlur(radius)).point(lambda v: min(255, int(max(0, v - floor) * gain)))


def layer(size, colour, alpha):
    im = Image.new('RGBA', size, (*colour, 0))
    im.putalpha(alpha)
    return im


def resized(im, w):
    h = round(im.height * w / im.width)
    if im.mode == 'RGBA':
        return im.convert('RGBa').resize((w, h), Image.LANCZOS).convert('RGBA')
    return im.resize((w, h), Image.LANCZOS)


def scene():
    os.makedirs(OUT, exist_ok=True)
    if os.path.exists(os.path.join(SCENE, 'frame.png')):
        # the frame: deeper colour, a thin dark rim so the white stripes hold against a pale backdrop
        frame = deepen(Image.open(os.path.join(SCENE, 'frame.png')).convert('RGBA'), 1.35, 1.1)
        a = frame.getchannel('A')
        rim = layer(frame.size, (120, 10, 78), grown(a, 2.4, gain=5.0, floor=40).point(lambda v: int(v * 0.85)))
        frame = Image.alpha_composite(rim, frame)
        frame.save(os.path.join(OUT, 'frame-1560.webp'), 'WEBP', quality=90, method=6, alpha_quality=100)
        print('frame', frame.size)

    if os.path.exists(os.path.join(SCENE, 'logo.png')):
        # the logo: trimmed, then a dark plum outline, a white outline around that, and a soft shadow: a sticker
        logo = deepen(Image.open(os.path.join(SCENE, 'logo.png')).convert('RGBA'), 1.4, 1.12)
        logo = logo.crop(logo.getchannel('A').point(lambda v: 255 if v > 10 else 0).getbbox())
        W, H = 1120, 600
        pad = 44  # room for the outlines and the shadow
        k = min((W - 2 * pad) / logo.width, (H - 2 * pad) / logo.height)
        logo = logo.convert('RGBa').resize((round(logo.width * k), round(logo.height * k)), Image.LANCZOS).convert('RGBA')
        canvas = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        canvas.paste(logo, ((W - logo.width) // 2, (H - logo.height) // 2 - 6))
        a = canvas.getchannel('A')
        dark = grown(a, 7)
        white = grown(dark, 7)
        shadow = ImageChops.offset(white, 0, 12).filter(ImageFilter.GaussianBlur(10)).point(lambda v: int(v * 0.5))
        out = layer((W, H), (38, 0, 78), shadow)
        out = Image.alpha_composite(out, layer((W, H), (255, 255, 255), white))
        out = Image.alpha_composite(out, layer((W, H), (88, 8, 96), dark))
        out = Image.alpha_composite(out, canvas)
        out.save(os.path.join(OUT, 'logo-1120.webp'), 'WEBP', quality=92, method=6, alpha_quality=100)
        resized(out, 560).save(os.path.join(OUT, 'logo-560.webp'), 'WEBP', quality=92, method=6, alpha_quality=100)
        print('logo', out.size)

    # the drifting clouds: the render holds two; each is cut out, softened like the backdrop and saved 440 px wide
    clouds = os.path.join(SCENE, 'clouds.png')
    if os.path.exists(clouds):
        sheet = deepen(Image.open(clouds).convert('RGBA'), 1.18, 1.04)
        half = sheet.width // 2
        for name, box in (('cloud-a', (0, 0, half, sheet.height)), ('cloud-b', (half, 0, sheet.width, sheet.height))):
            part = sheet.crop(box)
            bb = part.getchannel('A').point(lambda v: 255 if v > 6 else 0).getbbox()
            part = part.crop((max(0, bb[0] - 8), max(0, bb[1] - 8), min(part.width, bb[2] + 8), min(part.height, bb[3] + 8)))
            part = part.convert('RGBa').filter(ImageFilter.GaussianBlur(0.9)).convert('RGBA')
            resized(part, 440).save(os.path.join(OUT, name + '.webp'), 'WEBP', quality=86, method=6, alpha_quality=90)
            print(name, part.size)

    # the candy coin of the win fountain (tools/assets/gumdropfalls-coin.py): eight frames of a half turn, each with a dark edge so it
    # reads over the dimmed game, joined in a row of 128 px frames
    if os.path.exists(os.path.join(SCENE, 'coin-0.png')):
        cell = 128
        strip = Image.new('RGBA', (cell * 8, cell), (0, 0, 0, 0))
        for i in range(8):
            im = deepen(Image.open(os.path.join(SCENE, f'coin-{i}.png')).convert('RGBA'), 1.12, 1.05)
            edge = layer(im.size, (122, 52, 0), grown(im.getchannel('A'), 2.2))
            edge.alpha_composite(im)
            strip.alpha_composite(resized(edge, cell), (i * cell, 0))
        strip.save(os.path.join(OUT, 'coin-spin-1024.webp'), 'WEBP', quality=90, method=6, alpha_quality=95)
        print('coin', strip.size)

    # the backdrops: a little more colour, and a light blur that takes the render's grain
    # (backdrop-night and backdrop-tall-night are the valley at dusk, behind the free spins)
    for name, widths in (('backdrop', (1920, 1280)), ('backdrop-tall', (900, 600)), ('backdrop-night', (1920, 1280)), ('backdrop-tall-night', (900, 600))):
        if not os.path.exists(os.path.join(SCENE, name + '.png')):
            continue
        im = deepen(Image.open(os.path.join(SCENE, name + '.png')).convert('RGB'), 1.18, 1.04).filter(ImageFilter.GaussianBlur(1.1))
        for w in widths:
            resized(im, w).save(os.path.join(OUT, f'{name}-{w}.webp'), 'WEBP', quality=84, method=6)
        print(name, im.size)


def main():
    if SCENE:
        return scene()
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
