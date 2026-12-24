# Blank tiles and plaques for Pick a Rank and Pick a Color (art lane, 2026-12-24), in suit-tiles.py's porcelain, gold and lighting: an ivory and a
# gilt square tile that the rank is printed on, and wide lacquer plaques (black and red) under the color's name. css/ranktileskin.css.
#
#   blender -b --python tools/assets/rank-tiles.py -- [--samples 128] [--out assets/pieces]
# Writes rank-tiles.webp (256 x 128: ivory, gilt) and color-plaques.webp (512 x 112: black, red), transparent.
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
    color = {'ivory': '#f6eedc', 'black': '#1b1826', 'red': '#b30f1d'}[kind]
    return T.mat(kind, color, 0.16, 0.0, 1.0)


def render(kind, wide, png):
    sc = T.stage(512 if wide else 256, 224 if wide else 256, 2.3 if wide else 2.34)
    w = 4.9 if wide else 2.12
    gold = T.mat('gold', '#f0c25a', 0.22, 1.0)
    T.slab('rim', w, 2.12, 0.36, -0.42, -0.06, 0.09, gold)
    T.slab('face', w - 0.24, 1.88, 0.26, -0.2, 0.0, 0.05, face(kind))
    sc.render.filepath = png
    bpy.ops.render.render(write_still=True)


def sheet(name, cells, wide):
    tmp = os.environ.get('TMPDIR', '/tmp')
    pngs = []
    for kind in cells:
        png = os.path.join(tmp, '%s-%s.png' % (name, kind))
        render(kind, wide, png)
        pngs.append(png)
    w, h = (256, 112) if wide else (128, 128)
    dst = os.path.join(T.OUT, name + '.webp')
    finish = ('import sys\nfrom PIL import Image\nw, h = int(sys.argv[2]), int(sys.argv[3])\n'
              'W = Image.new("RGBA", (w * len(sys.argv[4:]), h), (0, 0, 0, 0))\n'
              'for i, p in enumerate(sys.argv[4:]):\n'
              '    W.alpha_composite(Image.open(p).convert("RGBa").resize((w, h), Image.LANCZOS).convert("RGBA"), (i * w, 0))\n'
              'W.save(sys.argv[1], "WEBP", quality=90, alpha_quality=95, method=6)\n')
    subprocess.check_call(['/usr/bin/python3', '-I', '-c', finish, dst, str(w), str(h)] + pngs)
    print('WROTE', dst, os.path.getsize(dst))


os.makedirs(T.OUT, exist_ok=True)
sheet('rank-tiles', ('ivory', 'gilt'), False)
sheet('color-plaques', ('black', 'red'), True)
