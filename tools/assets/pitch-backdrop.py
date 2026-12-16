#!/usr/bin/env python3
"""The Penalty pitch strip (art lane, queue item 17, 2026-12-15): the turf under the goal, seen from above, drawn with Pillow and numpy.

The first version was a Blender render lifted out of the dark by tools/assets/pitch-turf-lift.py (a dim bottle-green slab with faint stripes and a bare spot). This one is lit like the
stadium behind it: broad mown stripes with soft edges and a visible lengthwise grain, a pool of floodlight around the penalty spot that falls off to the corners, chalk-white lines with a
slightly broken edge, and the penalty mark itself (a chalk disc on a worn patch), which css/penaltyskin.css now hides the game's own 8 px dot for. The lines sit where bg-pitch.svg drew
them (a 1200 by 400 frame, stretched to the stage's box), so the game's own ball and keeper stay on the same lines. The ball rests at 50% by 112% of the goal box, which is 21.6% down this strip.

    python3 tools/assets/pitch-backdrop.py          # writes assets/pitch/bg-pitch-1500.png, -720.png and -400.png and the two webp copies the stage loads
    python3 tools/assets/pitch-backdrop.py --out DIR # the PNGs only, into DIR (a look before replacing the masters)
    python3 tools/assets/pitch-backdrop.py --check   # the committed masters equal what this script draws, and each webp copy reads 41.5 dB or better against its master (tools/lane/art-checks.sh)

Deterministic (fixed seed). tools/assets/pitch-turf-lift.py and the old Blender version are retired: this script makes the finished picture.
"""
import math
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

W, H = 1500, 500
SX, SY = W / 1200.0, H / 400.0  # the svg frame's pixels to ours
rng = np.random.default_rng(20261215)


def noise(h, w, blur):
    """Gaussian noise blurred by `blur` pixels, scaled back to a standard deviation of 1 (Pillow blurs only 8-bit images)."""
    a = np.clip(128 + rng.normal(0, 1, (h, w)) * 42, 0, 255).astype(np.uint8)
    b = np.asarray(Image.fromarray(a, 'L').filter(ImageFilter.GaussianBlur(blur)), np.float32)
    b = b - b.mean()
    return b / max(float(b.std()), 1e-6)


def main():
    check = '--check' in sys.argv
    out = None
    if '--out' in sys.argv:
        out = sys.argv[sys.argv.index('--out') + 1]
        os.makedirs(out, exist_ok=True)
    xs = np.linspace(0, 1, W, dtype=np.float32)[None, :]
    ys = np.linspace(0, 1, H, dtype=np.float32)[:, None]

    # ---- turf: mown stripes (twelve across, soft edges), a lengthwise grain, a fine speckle -----------------------------------------------------------------------------
    band = np.floor(xs * 12.0) % 2
    frac = (xs * 12.0) % 1.0
    edge = np.minimum(frac, 1 - frac)
    soft = np.clip(edge / 0.06, 0, 1)  # 0 at a band's edge, 1 in its body
    stripe = 1.0 + (band * 2 - 1) * 0.085 * soft  # light and dark bands, flattening toward the seams
    grain_small = rng.normal(0, 1, (6, 1100)).astype(np.float32)
    grain = np.asarray(Image.fromarray(grain_small).resize((W, H), Image.BICUBIC), np.float32)  # streaks along the length of the pitch
    speck = noise(H, W, 0.9)
    lum = stripe * (1.0 + 0.014 * grain + 0.004 * speck)

    # ---- the floodlight pool: bright around the spot, falling off to the corners and the bottom edge -------------------------------------------------------------------------
    cx, cy = 0.5, 0.216
    d = np.sqrt(((xs - cx) / 0.62) ** 2 + ((ys - cy) / 0.95) ** 2)
    pool = 1.12 - 0.56 * np.clip(d, 0, 1.3) ** 1.5
    lum = lum * pool

    base = np.array([48, 120, 62], np.float32)  # the mid green; the pool and stripes move it a little either side
    tint = np.array([1.0, 1.0, 1.0], np.float32)
    img = base[None, None, :] * lum[:, :, None] * tint[None, None, :]
    # greener in the shade, a touch yellower in the light
    img[:, :, 0] *= 0.92 + 0.16 * np.clip(pool - 0.62, 0, 0.5)[:, :] * 1.0
    img = np.clip(img, 0, 255)
    turf = Image.fromarray(img.astype(np.uint8), 'RGB').convert('RGBA')

    # ---- the worn patch round the penalty mark, then the chalk: lines and the mark ----------------------------------------------------------------------------------------------
    spot_x, spot_y = W * 0.5, H * 0.216
    wear = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    wd = ImageDraw.Draw(wear)
    r = H * 0.075
    wd.ellipse([spot_x - r * 1.5, spot_y - r, spot_x + r * 1.5, spot_y + r], fill=(150, 128, 70, 85))
    wear = wear.filter(ImageFilter.GaussianBlur(H * 0.03))
    turf.alpha_composite(wear)

    chalk = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    cd = ImageDraw.Draw(chalk)

    def line(p1, p2, w):
        cd.line([(p1[0] * SX, p1[1] * SY), (p2[0] * SX, p2[1] * SY)], fill=(246, 247, 238, 255), width=int(round(w)))

    # the goal line along the top, the goal area and the penalty box, as bg-pitch.svg drew them
    line((0, 10), (1200, 10), 7)
    line((460, 10), (436, 52), 6)
    line((436, 52), (764, 52), 6)
    line((764, 52), (740, 10), 6)
    line((230, 10), (130, 214), 6)
    line((130, 214), (1070, 214), 6)
    line((1070, 214), (970, 10), 6)
    cd.ellipse([spot_x - 10, spot_y - 7, spot_x + 10, spot_y + 7], fill=(246, 247, 238, 255))  # the mark, a little squashed like the rest of the strip
    chalk = chalk.filter(ImageFilter.GaussianBlur(2.0))
    a = np.asarray(chalk, np.float32)
    crumble = noise(H, W, 0.8)
    a[:, :, 3] = np.clip(a[:, :, 3] * (0.9 + 0.12 * crumble), 0, 255)
    chalk = Image.fromarray(a.astype(np.uint8), 'RGBA')
    # a soft shadow under the chalk, so the lines sit in the grass instead of on it
    shadow = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    sa = np.asarray(chalk, np.float32)[:, :, 3] * 0.35
    shadow = Image.fromarray(np.dstack([np.zeros((H, W, 3), np.uint8), sa.astype(np.uint8)]), 'RGBA').filter(ImageFilter.GaussianBlur(2.2))
    turf.alpha_composite(shadow, (2, 3))
    turf.alpha_composite(chalk)

    master = turf.convert('RGB')
    if check:
        return check_files(master)
    dest = out or os.path.join('assets', 'pitch')
    os.makedirs(dest, exist_ok=True)
    p1500 = os.path.join(dest, 'bg-pitch-1500.png')
    master.save(p1500, optimize=True)
    master.resize((720, 252), Image.LANCZOS).save(os.path.join(dest, 'bg-pitch-720.png'), optimize=True)
    master.resize((400, 135), Image.LANCZOS).save(os.path.join(dest, 'bg-pitch-400.png'), optimize=True)
    print('wrote', p1500, 'and the 720 and 400 px copies in', dest)
    if not out:
        runpy_webp()


def psnr(a, b):
    a = np.asarray(a.convert('RGB'), np.float32)
    b = np.asarray(b.convert('RGB'), np.float32)
    mse = float(((a - b) ** 2).mean())
    return 99.0 if mse == 0 else 10 * math.log10(255.0 ** 2 / mse)


def check_files(master):
    """The masters on disk are what this script draws, and each webp copy reads the lane's bar (41.5 dB) against its master."""
    bad = []
    disk = Image.open(os.path.join('assets', 'pitch', 'bg-pitch-1500.png')).convert('RGB')
    if psnr(master, disk) < 60:
        bad.append('assets/pitch/bg-pitch-1500.png is not what the script draws: rerun python3 tools/assets/pitch-backdrop.py')
    lows = []
    for n in (400, 720):
        png = Image.open(os.path.join('assets', 'pitch', f'bg-pitch-{n}.png'))
        webp = Image.open(os.path.join('assets', f'bg-pitch-{n}.webp'))
        v = psnr(png, webp)
        lows.append(v)
        if v < 41.5:
            bad.append(f'bg-pitch-{n}.webp reads {v:.1f} dB against its master, under 41.5')
    for b in bad:
        print(b)
    print('RESULT pitch: 2 copies, lowest %.1f dB, masters %s' % (min(lows), 'match' if not bad else 'DIFFER'))
    return 1 if bad else 0


def runpy_webp():
    import runpy
    runpy.run_path(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'pitch-backdrop-webp.py'), run_name='__main__')


if __name__ == '__main__':
    sys.exit(main() or 0)
