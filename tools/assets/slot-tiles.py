# Cluster Pop's five tiles (art lane, 2026-12-14): glazed enamel with a cast-iron emblem, in the forge world's iron rim.
# The game draws each gem as a pastel square with a text glyph (circle, triangle, square, diamond, star); the colors and shapes carry the game, so the
# tiles keep both: the same five pastels and the same five emblems, modeled. The cells are 62 px (58 on a very narrow phone), so a tile is drawn at 3 samples a pixel.
#   0 red circle   1 blue triangle   2 green square   3 yellow diamond   4 violet star
# Original work, built here from primitives and rendered with Cycles.
#
#   blender -b --python tools/assets/slot-tiles.py -- <out dir> [--only 0,1,...] [--samples 128]
# tools/assets/slot-tiles-finish.py writes the web copies (assets/slotscenes/tile-forge-<n>.webp).
import importlib.util
import math
import os

import bmesh
import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('slot_plates', os.path.join(HERE, 'slot-plates.py'))
P = importlib.util.module_from_spec(spec)
spec.loader.exec_module(P)
F, S = P.F, P.S
mat, glow = P.mat, P.glow
PI = math.pi
K = F.K
# a tile is 62 px square with 14 px corners (the plates' helpers read these module values when called)
F.H = 31.0
F.RES = int(2 * F.H * F.SCALE)
P.R = 14.0

COLORS = ['#ff8b95', '#86bdff', '#7fe0a8', '#ffd777', '#c9a3ff']


def outline_points(kind):
    if kind == 0:   # circle
        return [(11.5 * math.cos(2 * PI * i / 48), 11.5 * math.sin(2 * PI * i / 48)) for i in range(48)]
    if kind == 1:   # triangle, point up, centred on its middle
        return [(14.0 * math.cos(math.radians(a)), 14.0 * math.sin(math.radians(a)) - 2.0) for a in (90, 210, 330)]
    if kind == 2:   # square
        return [(-9.5, -9.5), (9.5, -9.5), (9.5, 9.5), (-9.5, 9.5)]
    if kind == 3:   # diamond
        return [(0, 14.5), (-12.5, 0), (0, -14.5), (12.5, 0)]
    pts = []        # star
    for i in range(10):
        r = 14.5 if i % 2 == 0 else 6.2
        a = math.radians(90 + 36 * i)
        pts.append((r * math.cos(a), r * math.sin(a) - 0.8))
    return pts


def emblem(kind, m, y, height):
    """The emblem as a solid with rounded edges: a flat outline pushed out toward the camera."""
    bm = bmesh.new()
    vs = [bm.verts.new((x * K, -y * K, z * K)) for x, z in outline_points(kind)]
    f = bm.faces.new(vs)
    bm.normal_update()
    if f.normal.y > 0:
        bmesh.ops.reverse_faces(bm, faces=[f])
    me = bpy.data.meshes.new('emblem')
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new('emblem', me)
    bpy.context.scene.collection.objects.link(o)
    sol = o.modifiers.new('S', 'SOLIDIFY')
    sol.thickness = height * K
    sol.offset = 1.0
    bev = o.modifiers.new('B', 'BEVEL')
    bev.width = 1.1 * K
    bev.segments = 4
    sub = o.modifiers.new('Sub', 'SUBSURF')
    sub.levels = 1
    sub.render_levels = 1
    for poly in o.data.polygons:
        poly.use_smooth = True
    o.data.materials.append(m)
    return o


def lighten(hexcolor, t):
    h = hexcolor.lstrip('#')
    c = [int(h[i:i + 2], 16) for i in (0, 2, 4)]
    return '#%02x%02x%02x' % tuple(int(v + (255 - v) * t) for v in c)


def tile(kind):
    iron = mat('Iron', '#6c6a76', rough=0.4, metal=1.0)
    S.noise_bump(iron, 10.0, 0.25, kind='VORONOI')
    P.rim(5.0, 5.0, iron, 1.8)
    F.sweep('ember', F.outline(P.R, step=3.0, n_arc=16), F.slab(5.0, 6.2, 4.2, 0.4), glow('EmberLine', '#ff7a1c', 2.4))
    face = mat('Enamel', COLORS[kind], rough=0.12, coat=1.0, spec=0.8)
    P.vgrad(face, lighten(COLORS[kind], 0.38), COLORS[kind])
    P.face(6.2, 2.6, face)
    cast = mat('Cast', '#2c2832', rough=0.34, metal=0.95)
    S.noise_bump(cast, 40.0, 0.12)
    emblem(kind, cast, 2.6, 3.4)
    for x, z in P.corners(2.6):
        P.stud(mat('Rivet', '#7d7a88', rough=0.3, metal=1.0), x, z, 1.1, 5.4)


if __name__ == '__main__':
    os.makedirs(F.OUT, exist_ok=True)
    only = [int(k) for k in F.ONLY] if F.ONLY else range(5)
    for kind in only:
        sc = F.setup()
        tile(kind)
        sc.render.filepath = os.path.join(F.OUT, f'tile-{kind}.png')
        bpy.ops.render.render(write_still=True)
        print('rendered tile', kind)
