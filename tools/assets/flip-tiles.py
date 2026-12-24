# The flip games' tiles, path-traced (art lane, 2026-12-24; the owner: "keep generating hyper realistic blender assets for the casino"): a violet
# lacquer back inlaid with a gold sunburst round a ruby, and Tile Flip's ivory and gilt faces to match. css/fliptileskin.css.
#
#   blender -b --python tools/assets/flip-tiles.py -- [--samples 160] [--out assets/pieces]
# Writes flip-tiles.webp (480 x 200: back, ivory face, gilt face across), flip-back.webp (160 x 160, the back for square tiles) and flip-faces.webp
# (320 x 160: square ivory and gilt), transparent.
# The tile builder and its light come from suit-tiles.py. Blender 4.0 (apt), Cycles on the CPU; needs python3-pil.
import importlib.util
import math
import os
import subprocess
import sys

import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('suit_tiles', os.path.join(HERE, 'suit-tiles.py'))
st = importlib.util.module_from_spec(spec)
spec.loader.exec_module(st)

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
opt = lambda name, default: argv[argv.index(name) + 1] if name in argv else default
OUT = os.path.abspath(opt('--out', os.path.join(st.ROOT, 'assets', 'pieces')))
st.SAMPLES = int(opt('--samples', '160'))


def star(points, outer, inner, turn=0.0):
    n = points * 2
    return [((outer if i % 2 == 0 else inner) * math.cos(turn + math.pi / 2 + math.tau * i / n),
             (outer if i % 2 == 0 else inner) * math.sin(turn + math.pi / 2 + math.tau * i / n)) for i in range(n)]


def bead(x, y, z, r, flat, m):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=24, location=(x, y, z), scale=(r, r, r * flat))
    o = bpy.context.object
    o.data.materials.append(m)
    bpy.ops.object.shade_smooth()


def back(w, h):
    gold = st.mat('gold', '#f0c25a', 0.2, 1.0)
    lacquer = st.mat('lacquer', '#3a2374', 0.22, 0.25, 1.0)
    deep = st.mat('deep', '#25154f', 0.3, 0.25, 1.0)
    st.slab('rim', w, h, 0.34, -0.42, -0.06, 0.09, gold)
    st.slab('face', w - 0.24, h - 0.24, 0.24, -0.2, 0.0, 0.05, lacquer)
    st.slab('line', w - 0.56, h - 0.56, 0.17, -0.1, 0.022, 0.012, gold)
    st.slab('field', w - 0.68, h - 0.68, 0.13, -0.1, 0.036, 0.012, deep)
    ray = st.mat('ray', '#e9b84e', 0.26, 1.0)
    for k, (outer, inner, turn, z) in enumerate(((0.74, 0.2, math.pi / 8, 0.075), (0.58, 0.26, 0.0, 0.1))):
        o = st.prism('star%d' % k, star(8 if k == 0 else 4, outer, inner, turn if k == 0 else math.pi / 4), 0.02, z, ray if k == 0 else gold)
        b = o.modifiers.new('bevel', 'BEVEL')
        b.width, b.segments = 0.018, 2
    bpy.ops.mesh.primitive_torus_add(major_radius=0.27, minor_radius=0.055, location=(0, 0, 0.11), major_segments=72, minor_segments=20)
    bpy.context.object.data.materials.append(gold)
    bpy.ops.object.shade_smooth()
    ruby = st.mat('ruby', '#b80f3a', 0.06, 0.55, 1.0)
    bead(0, 0, 0.11, 0.24, 0.62, ruby)
    for sx in (-1, 1):
        for sy in (-1, 1):
            bead(sx * (w / 2 - 0.55), sy * (h / 2 - 0.55), 0.04, 0.085, 0.8, gold)


def face(w, h, gilt):
    gold = st.mat('gold', '#f0c25a', 0.22, 1.0)
    top = st.mat('gilt-face', '#ffd368', 0.34, 0.75, 0.6) if gilt else st.mat('porcelain', '#f6eedc', 0.2, 0.0, 1.0)
    st.slab('rim', w, h, 0.34, -0.42, -0.06, 0.09, gold)
    st.slab('face', w - 0.24, h - 0.24, 0.24, -0.2, 0.0, 0.05, top)


def main():
    os.makedirs(OUT, exist_ok=True)
    tmp = os.environ.get('TMPDIR', '/tmp')
    pngs = []
    for name, build, res, ortho in (('back', lambda: back(2.16, 2.66), (320, 400), 2.76), ('face', lambda: face(2.16, 2.66, False), (320, 400), 2.76),
                                    ('gilt', lambda: face(2.16, 2.66, True), (320, 400), 2.76), ('square', lambda: back(2.44, 2.44), (320, 320), 2.53),
                                    ('square-face', lambda: face(2.44, 2.44, False), (320, 320), 2.53), ('square-gilt', lambda: face(2.44, 2.44, True), (320, 320), 2.53)):
        sc = st.stage(res[0], res[1], ortho)
        build()
        sc.render.filepath = os.path.join(tmp, 'flip-%s.png' % name)
        bpy.ops.render.render(write_still=True)
        pngs.append(sc.render.filepath)
    tall, square, faces = (os.path.join(OUT, n) for n in ('flip-tiles.webp', 'flip-back.webp', 'flip-faces.webp'))
    finish = ('import sys\nfrom PIL import Image\n'
              'load = lambda p, s: Image.open(p).convert("RGBa").resize(s, Image.LANCZOS).convert("RGBA")\n'
              'W = Image.new("RGBA", (480, 200), (0, 0, 0, 0))\n'
              'for i, p in enumerate(sys.argv[3:6]):\n'
              '    W.alpha_composite(load(p, (160, 200)), (i * 160, 0))\n'
              'W.save(sys.argv[1], "WEBP", quality=90, alpha_quality=95, method=6)\n'
              'load(sys.argv[6], (160, 160)).save(sys.argv[2], "WEBP", quality=90, alpha_quality=95, method=6)\n'
              'W = Image.new("RGBA", (320, 160), (0, 0, 0, 0))\n'
              'for i, p in enumerate(sys.argv[7:9]):\n'
              '    W.alpha_composite(load(p, (160, 160)), (i * 160, 0))\n'
              'W.save(sys.argv[9], "WEBP", quality=90, alpha_quality=95, method=6)\n')
    subprocess.check_call(['/usr/bin/python3', '-I', '-c', finish, tall, square] + pngs + [faces])
    print('WROTE', tall, os.path.getsize(tall))
    print('WROTE', square, os.path.getsize(square))
    print('WROTE', faces, os.path.getsize(faces))


main()
