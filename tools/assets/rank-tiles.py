# Blank tiles and plaques for Pick a Rank and Pick a Color (art lane, 2026-12-24), in suit-tiles.py's porcelain, gold and lighting: an ivory and a
# gilt square tile that the rank is printed on, and wide lacquer plaques (black and red) under the color's name. css/ranktileskin.css.
#
#   blender -b --python tools/assets/rank-tiles.py -- [--samples 128] [--out assets/pieces]
# Writes choice-{violet,green,iron,gilt}.webp (128 x 128 each, css/choiceskin.css), pick-squares.webp (256 x 128: black, gilt; the number buttons, css/numbtnskin.css), toggle-plaques.webp (512 x 112: black, gilt; the Calm/Wild toggles, css/riskskin.css), seed-cards.webp (288 x 128: ivory, gilt, blue; Bracket's slots, css/seedcardskin.css), rank-tiles.webp (256 x 128: ivory, gilt) and color-plaques.webp (512 x 112: black, red), transparent.
import importlib.util
import os
import subprocess

import bpy

here = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('suit_tiles', os.path.join(here, 'suit-tiles.py'))
T = importlib.util.module_from_spec(spec)
spec.loader.exec_module(T)


def face(kind):
    if kind == 'gilt':
        return T.mat('gilt-face', '#ffd368', 0.34, 0.75, 0.6)
    color = {'ivory': '#f6eedc', 'black': '#1b1826', 'red': '#b30f1d', 'blue': '#76b6ff', 'violet': '#3c2878', 'green': '#35b56e', 'iron': '#37323f'}[kind]
    return T.mat(kind, color, 0.16, 0.0, 1.0)


# shape: (render size, tile height seen, plaque width and height, cell size in the sheet)
SHAPES = {'square': ((256, 256), 2.34, (2.12, 2.12), (128, 128)), 'wide': ((512, 224), 2.3, (4.9, 2.12), (256, 112)),
          'card': ((192, 256), 2.72, (1.9, 2.52), (96, 128))}


def render(kind, shape, png):
    size, ortho, (w, h), _ = SHAPES[shape]
    sc = T.stage(size[0], size[1], ortho)
    gold = T.mat('gold', '#f0c25a', 0.22, 1.0)
    T.slab('rim', w, h, 0.36, -0.42, -0.06, 0.09, gold)
    T.slab('face', w - 0.24, h - 0.24, 0.26, -0.2, 0.0, 0.05, face(kind))
    sc.render.filepath = png
    bpy.ops.render.render(write_still=True)


def sheet(name, cells, shape):
    tmp = os.environ.get('TMPDIR', '/tmp')
    pngs = []
    for kind in cells:
        png = os.path.join(tmp, '%s-%s.png' % (name, kind))
        render(kind, shape, png)
        pngs.append(png)
    w, h = SHAPES[shape][3]
    dst = os.path.join(T.OUT, name + '.webp')
    finish = ('import sys\nfrom PIL import Image\nw, h = int(sys.argv[2]), int(sys.argv[3])\n'
              'W = Image.new("RGBA", (w * len(sys.argv[4:]), h), (0, 0, 0, 0))\n'
              'for i, p in enumerate(sys.argv[4:]):\n'
              '    W.alpha_composite(Image.open(p).convert("RGBa").resize((w, h), Image.LANCZOS).convert("RGBA"), (i * w, 0))\n'
              'W.save(sys.argv[1], "WEBP", quality=90, alpha_quality=95, method=6)\n')
    subprocess.check_call(['/usr/bin/python3', '-I', '-c', finish, dst, str(w), str(h)] + pngs)
    print('WROTE', dst, os.path.getsize(dst))


def nine(name, kind):
    """One square plaque of its own, for CSS border-image: the corners stay round at any button size."""
    png = os.path.join(os.environ.get('TMPDIR', '/tmp'), name + '.png')
    render(kind, 'square', png)
    dst = os.path.join(T.OUT, name + '.webp')
    finish = ('import sys\nfrom PIL import Image\nim = Image.open(sys.argv[1]).convert("RGBa").resize((128, 128), Image.LANCZOS).convert("RGBA")\n'
              'im.save(sys.argv[2], "WEBP", quality=90, alpha_quality=95, method=6)\n')
    subprocess.check_call(['/usr/bin/python3', '-I', '-c', finish, png, dst])
    print('WROTE', dst, os.path.getsize(dst))


os.makedirs(T.OUT, exist_ok=True)
sheet('rank-tiles', ('ivory', 'gilt'), 'square')
sheet('color-plaques', ('black', 'red'), 'wide')
sheet('seed-cards', ('ivory', 'gilt', 'blue'), 'card')
sheet('toggle-plaques', ('black', 'gilt'), 'wide')
sheet('pick-squares', ('black', 'gilt'), 'square')
for kind in ('violet', 'green', 'iron', 'gilt'):
    nine('choice-' + kind, kind)
