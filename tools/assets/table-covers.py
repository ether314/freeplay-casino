# Lobby covers for ten table and card games (and Plinko, Crash, Mines and Keno) (art lane, 2026-12-14): the game's own felt in play (captured by tools/assets/table-covers.cjs), set like a
# framed table on a sunburst in the game's own color, the way the dice covers are. Writes assets/tables/cover-<id>.webp (510 by 312).
#   node tools/assets/table-covers.cjs <dir> && python3 -I tools/assets/table-covers.py <dir> [--sheet OUT.png]
import importlib.util
import os
import sys

from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('dice_covers', os.path.join(HERE, 'dice-covers.py'))
D = importlib.util.module_from_spec(spec)
spec.loader.exec_module(D)
W, H = D.W, D.H
# --out DIR writes somewhere else (tools/playtest/cover-fresh.py composes the covers to compare them with the committed ones)
OUT = sys.argv[sys.argv.index('--out') + 1] if '--out' in sys.argv else os.path.join(HERE, '..', '..', 'assets', 'tables')

# id: (inner, outer, rays, the width of the felt on the 680 px canvas, the crop of the capture as fractions (x0, y0, x1, y1))
GAMES = {
    # the crops leave out the leather rail (the cover draws its own gold frame) and the game's result line ("You win ..."): a cover shows the table, not a win
    'baccarat': ('#1c9a78', '#03261d', 26, 560, (0.03, 0.04, 0.97, 0.83)),
    'dragontiger': ('#d04a30', '#2e0805', 26, 560, (0.03, 0.04, 0.97, 0.83)),
    'threecard': ('#8a45b4', '#1a0a2c', 26, 470, (0.03, 0.04, 0.97, 0.81)),
    'roulette': ('#d4a02e', '#2a1604', 30, 400, (0.0, 0.0, 0.43, 1.0)),
    # Bridge Hands: the whole board (five cards, the suit tally and its shape line); no result line is inside it
    'bridgehands': ('#fbe45a', '#7a5a00', 26, 470, (0.0, 0.0, 1.0, 1.0)),
    # the four that are not felts, from scripted play: Plinko's board with six balls in flight (its lower part, where the rows are widest), Crash's plot mid-climb
    # (the caption "Climbing... cash out any time" is cut), Mines' board with six safe cells open, Keno's board after a draw (picks, hits and misses; no banner)
    'plinko': ('#19c3d6', '#032a33', 26, 430, (0.0, 0.2, 1.0, 1.0)),
    'crash': ('#ff4f8b', '#3a0618', 26, 520, (0.0, 0.0, 1.0, 0.9)),
    'mines': ('#2ecf7a', '#04301a', 26, 330, (0.0, 0.0, 1.0, 1.0)),
    # Lucky Wheel: the walnut stage with the wheel and its brass pointer (the message line under the wheel is cut)
    'wheel': ('#e0a830', '#2a1604', 30, 470, (0.02, 0.0, 0.98, 0.87)),
    'keno': ('#ff9f2e', '#3b1a02', 26, 430, (0.0, 0.0, 1.0, 1.0)),
    # the seven sin machines: the title plate and the gold reel frame with the sin's scenery at the sides (the tagline, Turbo and Auto spins and the
    # balance bar with its Spin button are cut); the sunburst takes each sin's own color (js/lobby.js SIN_TILE), a little brighter
    'pride': ('#8a6ae8', '#1c1446', 26, 500, (0.07, 0.0, 0.93, 0.71)),
    'greed': ('#2fbf7a', '#0c3a24', 26, 500, (0.07, 0.0, 0.93, 0.71)),
    'wrath': ('#f06a2a', '#4a0e0a', 26, 500, (0.07, 0.0, 0.93, 0.71)),
    'envy': ('#7bc24a', '#1f4016', 26, 500, (0.07, 0.0, 0.93, 0.71)),
    'sloth': ('#4fb3b3', '#163a3c', 26, 500, (0.07, 0.0, 0.93, 0.71)),
    'gluttony': ('#d56aa8', '#3c1632', 26, 500, (0.07, 0.0, 0.93, 0.71)),
    'lust': ('#e63b78', '#4a0c24', 26, 500, (0.07, 0.0, 0.93, 0.71)),
}


def framed(shot, width):
    """The capture scaled to `width`, with rounded corners; returns (picture, mask)."""
    h = round(shot.height * width / shot.width)
    pic = shot.resize((width, h), Image.LANCZOS).convert('RGBA')
    mask = Image.new('L', (width, h), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, width - 1, h - 1), 20, fill=255)
    return pic, mask


def build(key, shot):
    inner, outer, ray, width, (fx0, fy0, fx1, fy1) = GAMES[key]
    w0, h0 = shot.size
    shot = shot.crop((int(w0 * fx0), int(h0 * fy0), int(w0 * fx1), int(h0 * fy1)))
    im = D.backdrop(inner, outer, ray)
    pic, mask = framed(shot, width)
    x, y = (W - pic.width) // 2, (H - pic.height) // 2 + 6
    sh = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(sh).rounded_rectangle((x - 4, y + 10, x + pic.width + 4, y + pic.height + 16), 24, fill=(0, 0, 0, 150))
    im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(12)))
    im.paste(pic, (x, y), mask)
    ImageDraw.Draw(im).rounded_rectangle((x, y, x + pic.width - 1, y + pic.height - 1), 20, outline=(255, 210, 90, 220), width=4)
    return im.convert('RGB').resize((510, 312), Image.LANCZOS)


def save_cover(im, dst):
    """Writes a cover as WebP: cwebp's sharp-YUV at q92 when cwebp is installed (Mines: 36.7 dB at 2x and 33.9 at 3x in 20.7 KB, against PIL's q86 at 33.1 and 31.5 in 15.2 KB, queue 213 (1)); PIL q86 otherwise."""
    import shutil
    import subprocess
    import tempfile
    cw = shutil.which('cwebp')
    if cw:
        with tempfile.TemporaryDirectory() as d:
            png = os.path.join(d, 'cover.png')
            im.save(png, 'PNG')
            subprocess.run([cw, '-q', '92', '-sharp_yuv', '-m', '6', '-quiet', png, '-o', dst], check=True)
    else:
        im.save(dst, 'WEBP', quality=86, method=6)


if __name__ == '__main__':
    src = sys.argv[1]
    sheet = sys.argv[sys.argv.index('--sheet') + 1] if '--sheet' in sys.argv else None
    os.makedirs(OUT, exist_ok=True)
    made = []
    for key in GAMES:
        path = os.path.join(src, f'{key}.png')
        if not os.path.exists(path):
            continue
        im = build(key, Image.open(path).convert('RGB'))
        dst = os.path.join(OUT, f'cover-{key}.webp')
        save_cover(im, dst)
        print(f'cover-{key}.webp', os.path.getsize(dst), 'bytes')
        made.append(im)
    if sheet and made:
        sh = Image.new('RGB', (len(made) * 520, 322), (255, 255, 255))
        for i, im in enumerate(made):
            sh.paste(im, (i * 520 + 5, 5))
        sh.save(sheet)
