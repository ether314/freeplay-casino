#!/usr/bin/env python3
"""Stadium backdrop (art lane; the eighth backdrop, rebuilt 2026-12-15, queue item 15): a night match seen from the penalty spot, looking over the goal into the stands.

The first version was a flat striped pitch under an empty navy sky (a Blender render). With the goal now a transparent rendered net (css/penaltyskin.css) this is what shows through
it, so it has to be worth looking through: a long row of glowing LED advertising boards (plain colored bars, no brands), twenty-two tiers of seated crowd lit by floodlights, a few phone
lights, a roof edge with a strip of light under it, and two floodlight glares at the top corners. A real long lens focused on the goal melts a crowd that far away into soft dots, so the
crowd here is drawn as exactly that: rows of shirts and heads, each row blurred by its own size, dimmer in the middle (so the net and the keeper stay the things you read) and brighter
toward the floodlights. A first attempt as a modeled crowd in Blender (a sharp LEGO-like crowd, six minutes for a 550 px test frame) was dropped for this.

Deterministic (fixed seed). Needs Pillow and numpy. Writes the two masters the density ladders are cut from:

    python3 tools/assets/stadium-backdrop.py            # assets/stadium/bg-stadium-2200.png (2200 x 2000) and bg-stadium-1100.png (1100 x 1000)
    python3 tools/assets/stadium-backdrop.py --out DIR  # the same two files in DIR (a look at it before replacing the masters)

Then run  python3 tools/assets/backdrop-ladders.py stadium stadium-wide stadium-phone --write  to cut the density copies and rewrite their lists in css/scene.css.
"""
import math
import os
import random
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

W, H = 2200, 2000
S = 2.0  # drawing units are a 1100 x 1000 frame; everything is scaled by this
rnd = random.Random(20261215)
nrnd = np.random.default_rng(20261215)

SHIRTS = [(190, 40, 40), (60, 90, 200), (210, 210, 215), (215, 160, 40), (40, 150, 80), (40, 40, 50), (225, 110, 30), (90, 170, 210), (170, 60, 170)]
SKIN = [(205, 150, 120), (160, 110, 85), (120, 80, 60), (232, 188, 160)]
BOARDS = [(30, 200, 185), (245, 50, 130), (255, 165, 30), (225, 230, 255), (120, 80, 255), (40, 140, 255), (150, 240, 50)]


def lamp_light(x, y):
    """How much the two floodlights light a point of the stands (0 to 1), by distance to each glare."""
    d = min(math.hypot(x - 175, y - 95), math.hypot(x - 925, y - 95))
    return math.exp(-(d / 520.0) ** 2)


def centre_dim(x, y):
    """The stands behind the goal are dimmer, so the net and the keeper read against them."""
    dx = (x - 550.0) / 330.0
    dy = (y - 330.0) / 230.0
    return 1.0 - 0.26 * math.exp(-(dx * dx + dy * dy))


def main():
    out_dir = os.path.join('assets', 'stadium')
    if '--out' in sys.argv:
        out_dir = sys.argv[sys.argv.index('--out') + 1]
    os.makedirs(out_dir, exist_ok=True)

    # ---- the night: a deep navy sky that warms toward the horizon behind the stands -------------------------------------------------------------------------------
    ys = np.linspace(0, 1, H)[:, None]
    sky = np.zeros((H, W, 3), np.float32)
    top = np.array([6, 8, 26], np.float32)
    mid = np.array([22, 18, 54], np.float32)
    sky[:] = (top * (1 - ys[:, :, None]) + mid * ys[:, :, None])
    canvas = Image.fromarray(np.clip(sky, 0, 255).astype(np.uint8), 'RGB').convert('RGBA')

    # ---- the stands: rows from the top (far, small) down to the boards (near, big) ------------------------------------------------------------------------------
    rows = 22
    y_far, y_near = 62.0, 496.0
    for r in range(rows):
        t = r / (rows - 1)  # 0 far, 1 near
        y = y_far + (y_near - y_far) * (t ** 1.18)
        rad = 5.5 + 7.5 * t  # the shirt's radius in frame units
        step = rad * 2.25
        layer = Image.new('RGBA', (W, int(rad * 7 * S)), (0, 0, 0, 0))
        d = ImageDraw.Draw(layer)
        cy = layer.height / 2
        x = -step * rnd.random()
        while x < 1100 + step:
            if rnd.random() < 0.94:
                light = (0.62 + 0.6 * lamp_light(x, y)) * centre_dim(x, y) * rnd.uniform(0.5, 1.12)
                sh = rnd.choice(SHIRTS)
                col = tuple(int(min(255, c * light)) for c in sh) + (255,)
                px, py = x * S, cy
                d.ellipse([px - rad * S, py - rad * 0.8 * S, px + rad * S, py + rad * 0.9 * S], fill=col)
                hk = rnd.choice(SKIN)
                hcol = tuple(int(min(255, c * light * 0.9)) for c in hk) + (255,)
                hr = rad * 0.52
                d.ellipse([px - hr * S, py - rad * 1.65 * S, px + hr * S, py - rad * 1.65 * S + 2 * hr * S], fill=hcol)
                if rnd.random() < 0.04:  # a phone held up
                    pc = (235, 245, 255, 255)
                    d.rectangle([px + rad * 0.5 * S, py - rad * 1.2 * S, px + rad * 0.8 * S, py - rad * 0.7 * S], fill=pc)
            x += step * rnd.uniform(0.9, 1.1)
        layer = layer.filter(ImageFilter.GaussianBlur(rad * 0.7 * S))
        canvas.alpha_composite(layer, (0, int(y * S - layer.height / 2)))

    # ---- the roof: a dark slab across the top with a strip of warm light along its front edge --------------------------------------------------------------------
    roof = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    rd = ImageDraw.Draw(roof)
    rd.rectangle([0, 0, W, int(30 * S)], fill=(4, 5, 14, 255))
    rd.rectangle([0, int(30 * S), W, int(34 * S)], fill=(255, 226, 170, 255))
    glow = roof.filter(ImageFilter.GaussianBlur(9 * S))
    canvas.alpha_composite(glow)
    canvas.alpha_composite(roof.filter(ImageFilter.GaussianBlur(0.8 * S)))

    # ---- the advertising boards: glowing colored bars in a long row, and their light on the turf below ---------------------------------------------------------------
    boards = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    bd = ImageDraw.Draw(boards)
    bx, i = -20.0, rnd.randrange(len(BOARDS))
    top_y, bot_y = 503.0, 556.0
    while bx < 1120:
        w = rnd.choice((120, 160, 200))
        c = tuple(int(v * 0.6) for v in BOARDS[i % len(BOARDS)])
        bd.rectangle([bx * S, top_y * S, (bx + w - 5) * S, bot_y * S], fill=(c[0], c[1], c[2], 255))
        # a lighter band inside each board, like a lit screen
        bd.rectangle([bx * S, top_y * S, (bx + w - 5) * S, (top_y + 9) * S], fill=(min(255, c[0] + 50), min(255, c[1] + 50), min(255, c[2] + 50), 255))
        bd.rectangle([bx * S, (bot_y - 16) * S, (bx + w - 5) * S, bot_y * S], fill=(c[0] // 2, c[1] // 2, c[2] // 2, 255))
        bx += w
        i += 1
    bd.rectangle([0, (bot_y) * S, W, (bot_y + 4) * S], fill=(8, 8, 14, 255))
    spill = boards.filter(ImageFilter.GaussianBlur(26 * S))
    spill = Image.eval(spill, lambda v: v)  # keep alpha as is
    canvas.alpha_composite(spill)
    canvas.alpha_composite(boards.filter(ImageFilter.GaussianBlur(0.7 * S)))

    # ---- the turf beyond the goal line: dark mown stripes under the boards' light --------------------------------------------------------------------------------------
    turf = np.zeros((H, W, 3), np.float32)
    ty = np.arange(H, dtype=np.float32)[:, None] / S
    y0 = bot_y + 4
    stripe = ((np.floor((ty - y0) / 34.0) % 2) * 0.22 + 0.78)
    shade = np.clip((ty - y0) / (1000 - y0), 0, 1)
    base = np.array([22, 92, 48], np.float32)
    turf[:] = base[None, None, :] * stripe[:, :, None] * (0.55 + 0.45 * (1 - shade[:, :, None] * 0.7))
    turf_img = Image.fromarray(np.clip(turf, 0, 255).astype(np.uint8), 'RGB').convert('RGBA')
    mask = Image.new('L', (W, H), 0)
    ImageDraw.Draw(mask).rectangle([0, int((y0) * S), W, H], fill=255)
    canvas.paste(turf_img, (0, 0), mask)
    # the boards' glow lies on the grass
    glow2 = boards.filter(ImageFilter.GaussianBlur(40 * S))
    gm = Image.new('L', (W, H), 0)
    ImageDraw.Draw(gm).rectangle([0, int((y0 + 2) * S), W, int((y0 + 90) * S)], fill=140)
    canvas.paste(glow2, (0, int(10 * S)), gm)

    # ---- the floodlight glares at the top corners -------------------------------------------------------------------------------------------------------------------------
    gl = np.zeros((H, W), np.float32)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    for cx in (175.0, 925.0):
        dd = np.hypot(xx / S - cx, yy / S - 95.0)
        gl += np.exp(-(dd / 10.0) ** 2) * 1.5 + np.exp(-(dd / 40.0) ** 1.4) * 0.45 + np.exp(-(dd / 140.0) ** 1.2) * 0.16
        # four faint rays
        for ang in (0.0, 0.5 * math.pi, 0.25 * math.pi, 0.75 * math.pi):
            ca, sa = math.cos(ang), math.sin(ang)
            dx, dy = xx / S - cx, yy / S - 95.0
            along = dx * ca + dy * sa
            across = np.abs(-dx * sa + dy * ca)
            gl += np.exp(-(across / 1.6) ** 2) * np.exp(-(np.abs(along) / 80.0)) * 0.28
    arr = np.asarray(canvas.convert('RGB'), np.float32)
    warm = np.array([255, 244, 220], np.float32)
    arr = arr + gl[:, :, None] * warm[None, None, :] * 0.9
    # ---- grade: vignette, a little grain ---------------------------------------------------------------------------------------------------------------------------------
    vx = (xx / W - 0.5) * 2
    vy = (yy / H - 0.45) * 2
    vig = 1.0 - 0.2 * np.clip(vx ** 2 * 0.8 + vy ** 2 * 0.6, 0, 1.4)
    arr = arr * vig[:, :, None]
    # no grain: it cost bytes and kept the narrow copies under the ladder floor
    img = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), 'RGB')
    img = img.filter(ImageFilter.GaussianBlur(2.4))  # a long lens: nothing in a far stand is pixel-sharp; it also lets the narrow density copies reach the ladder's floor
    p2200 = os.path.join(out_dir, 'bg-stadium-2200.png')
    p1100 = os.path.join(out_dir, 'bg-stadium-1100.png')
    img.save(p2200, optimize=True)
    img.resize((1100, 1000), Image.LANCZOS).save(p1100, optimize=True)
    print('wrote', p2200, os.path.getsize(p2200), 'bytes;', p1100, os.path.getsize(p1100), 'bytes')


if __name__ == '__main__':
    main()
