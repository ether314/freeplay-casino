# The roulette wheel, modeled once in Blender (art lane, 2026-12-22, the owner: "use blender to make the assets hyper realistic for the casino like
# roulette wheel, dice and other assets"). One model gives the lobby picture and the game's live 3D wheel (js/wheel3d.js), so they are the same wheel:
#
#   assets/roulette/wheel.json         the wheel's shape: lathe profiles (radius, height) with the shading Blender bakes into each point, and the sizes
#                                      of the frets, deflectors and turret arms. The game rebuilds the meshes from it, so no model file is downloaded.
#   assets/roulette/wheel-rotor.webp   the rotor seen from above: numbered ring, pockets and the sunburst veneer cone (text set by Blender)
#   assets/roulette/wheel-studio.webp  the room the lacquer and metal reflect (an equirectangular Cycles render, stored two stops down)
#   assets/machine/roulette-wheel.png  the lobby tile: a Cycles render of the same wheel, 576 px, transparent (its webp copies: roulette-wheel-*.py)
# The bowl's wood is assets/roulette/bowl.webp (tools/assets/roulette-stage.py), which the betting board's rail already loads.
#
# Run from the repo root (Blender 4.0, apt: blender, plus python3-numpy; needs cwebp):
#   blender -b --python tools/assets/roulette-model.py -- [--only shape,rotor,studio,tile] [--tile PATH] [--samples 96] [--ss 2]
# Deterministic: the noise comes from a fixed seed.
import json
import math
import os
import subprocess
import sys
import tempfile

import bpy
import numpy as np
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []


def opt(name, default):
    return argv[argv.index(name) + 1] if name in argv else default


ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
OUT = os.path.join(ROOT, 'assets', 'roulette')
TILE = os.path.abspath(opt('--tile', os.path.join(ROOT, 'assets', 'machine', 'roulette-wheel.png')))
ONLY = set(opt('--only', 'shape,rotor,studio,tile').split(','))
SAMPLES = int(opt('--samples', '96'))
SS = int(opt('--ss', '2'))
TMP = tempfile.mkdtemp(prefix='wheel-')

# the European order, clockwise from 0 (js/games/roulette.js)
ORDER = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26]
REDS = {1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36}
STEP = 2 * math.pi / 37
SEG = 96  # around the wheel: a multiple of 8, so the mirrored grain turns on a vertex
ATLAS_R = 3.15  # the rotor texture covers the square of this half-width

# The profiles, in the game's units: (radius, height). Each is traced so its outward face is on the same side all the way (out and up the outer
# wall, then in over the top and down toward the middle). group: bowl stands still, rotor spins.
PARTS = [
    ('wall', 'bowl', 'wall', [(4.38, -0.45), (4.45, -0.30), (4.475, 0.02), (4.47, 0.26), (4.445, 0.42), (4.41, 0.53), (4.38, 0.565)]),
    ('trim', 'bowl', 'brass', [(4.38, 0.565), (4.375, 0.625), (4.34, 0.66), (4.29, 0.665), (4.25, 0.64), (4.235, 0.585)]),
    ('lip', 'bowl', 'wood', [(4.235, 0.585), (4.175, 0.628), (4.10, 0.622), (4.052, 0.585), (4.03, 0.52)]),
    ('track', 'bowl', 'track', [(4.03, 0.52), (3.975, 0.41), (3.80, 0.30), (3.60, 0.185), (3.40, 0.07), (3.245, 0.022)]),
    ('ring', 'bowl', 'brass', [(3.245, 0.022), (3.222, 0.062), (3.19, 0.07), (3.165, 0.055), (3.155, -0.06)]),
    ('edge', 'rotor', 'brass', [(3.14, -0.06), (3.135, 0.052), (3.11, 0.076), (3.08, 0.062)]),
    ('numbers', 'rotor', 'rotor', [(3.08, 0.062), (2.89, 0.082), (2.70, 0.102)]),
    ('divider', 'rotor', 'brass', [(2.70, 0.102), (2.685, 0.138), (2.66, 0.14), (2.643, 0.112)]),
    ('outerwall', 'rotor', 'rotor', [(2.643, 0.112), (2.615, -0.032)]),
    ('floor', 'rotor', 'rotor', [(2.615, -0.032), (2.50, -0.03), (2.35, -0.024), (2.205, -0.018)]),
    ('innerwall', 'rotor', 'rotor', [(2.205, -0.018), (2.168, 0.096)]),
    ('inner', 'rotor', 'brass', [(2.168, 0.096), (2.145, 0.14), (2.095, 0.148), (2.05, 0.104)]),
    ('cone', 'rotor', 'rotor', [(2.05, 0.104), (1.75, 0.15), (1.40, 0.212), (1.05, 0.27), (0.80, 0.325), (0.66, 0.362)]),
    ('collar', 'rotor', 'brass', [(0.66, 0.362), (0.645, 0.42), (0.61, 0.438), (0.565, 0.432), (0.525, 0.40)]),
    ('hub', 'rotor', 'track', [(0.525, 0.40), (0.42, 0.44), (0.35, 0.47), (0.30, 0.50)]),
    ('spindle', 'rotor', 'brass', [(0.30, 0.50), (0.32, 0.575), (0.24, 0.635), (0.15, 0.70), (0.125, 0.86), (0.175, 0.94), (0.195, 1.015),
                                   (0.145, 1.085), (0.078, 1.14), (0.085, 1.21), (0.135, 1.275), (0.13, 1.345), (0.085, 1.40), (0.001, 1.425)]),
]
FRETS = {'r0': 2.19, 'r1': 2.63, 'y0': -0.034, 'y1': 0.108, 't': 0.03, 'm': 'chrome'}
DEFLECTORS = {'r': 3.63, 'y': 0.24, 'long': 0.50, 'short': 0.17, 'h': 0.095, 'tilt': 0.50, 'm': 'chrome'}
ARMS = {'y': 1.01, 'r0': 0.14, 'r1': 1.08, 'thick': 0.048, 'knob': 0.13, 'm': 'brass'}
# where the ball rolls, from the pocket floor out to the top of the track: (radius, height of the surface under it)
SURFACE = [(2.20, -0.02), (2.60, -0.03), (2.66, 0.14), (2.70, 0.102), (3.08, 0.062), (3.20, 0.07), (3.40, 0.07), (3.80, 0.30), (4.05, 0.52)]


# ---------------------------------------------------------------------------------------------------------------- Blender helpers
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    s.cycles.device = 'CPU'
    s.cycles.use_denoising = False  # this build has no denoiser: samples and supersampling carry it
    s.cycles.seed = 3
    return s


def link(obj):
    bpy.context.scene.collection.objects.link(obj)
    return obj


def mesh_object(name, verts, faces, uvs=None, smooth=True):
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.update()
    if uvs is not None:
        layer = me.uv_layers.new(name='uv')
        for poly in me.polygons:
            for li in poly.loop_indices:
                layer.data[li].uv = uvs[me.loops[li].vertex_index]
    for p in me.polygons:
        p.use_smooth = smooth
    return link(bpy.data.objects.new(name, me))


def arclengths(pts):
    d = [0.0]
    for (r0, y0), (r1, y1) in zip(pts, pts[1:]):
        d.append(d[-1] + math.hypot(r1 - r0, y1 - y0))
    return d


def wood_u(a):
    # four bays of grain around the bowl, every second one mirrored, so there is no seam (the game computes the same)
    t = (a / (2 * math.pi)) * 8 % 2
    return t if t <= 1 else 2 - t


def lathe(name, mat, pts):
    # vertex (i, j) is at angle i around the wheel and profile point j. The pocket angle a is clockwise from +Y: x = r sin a, y = r cos a.
    n = len(pts)
    d = arclengths(pts)
    verts, uvs = [], []
    for i in range(SEG + 1):
        a = i / SEG * 2 * math.pi
        for j, (r, h) in enumerate(pts):
            x, y_ = r * math.sin(a), r * math.cos(a)
            verts.append((x, y_, h))
            # the rotor's picture is laid on from above; the bowl's grain runs around it, and across it along the profile
            if mat == 'rotor':
                uvs.append((x / (2 * ATLAS_R) + 0.5, y_ / (2 * ATLAS_R) + 0.5))
            else:
                uvs.append((wood_u(a), 0.08 + 0.84 * d[j] / d[-1]))
    faces = []
    for i in range(SEG):
        for j in range(n - 1):
            f = [i * n + j, (i + 1) * n + j, (i + 1) * n + j + 1, i * n + j + 1]
            # turn the face so its normal is on the profile's outward side: radial * dh + up * (-dr)
            a = (i + 0.5) / SEG * 2 * math.pi
            dr, dh = pts[j + 1][0] - pts[j][0], pts[j + 1][1] - pts[j][1]
            want = Vector((math.sin(a) * dh, math.cos(a) * dh, -dr))
            p0, p1, p2 = Vector(verts[f[0]]), Vector(verts[f[1]]), Vector(verts[f[2]])
            p3 = Vector(verts[f[3]])
            normal = (p2 - p0).cross(p3 - p1)
            faces.append(f if normal.dot(want) >= 0 else f[::-1])
    return mesh_object(name, verts, faces, uvs)


def box(name, size, loc, rot_z=0.0, bevel=0.0):
    sx, sy, sz = (s / 2 for s in size)
    verts = [(x, y, z) for x in (-sx, sx) for y in (-sy, sy) for z in (-sz, sz)]
    faces = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    o = mesh_object(name, verts, faces, smooth=False)
    o.location = loc
    o.rotation_euler = (0, 0, rot_z)
    if bevel:
        m = o.modifiers.new('bevel', 'BEVEL')
        m.width = bevel
        m.segments = 2
    return o


def diamond(name, long, short, height):
    verts = [(long / 2, 0, 0), (-long / 2, 0, 0), (0, short / 2, 0), (0, -short / 2, 0), (0, 0, height), (0, 0, -height)]
    faces = [(0, 2, 4), (2, 1, 4), (1, 3, 4), (3, 0, 4), (2, 0, 5), (1, 2, 5), (3, 1, 5), (0, 3, 5)]
    return mesh_object(name, verts, faces, smooth=False)


def wheel_objects():
    """Builds the whole wheel. Returns (lathe objects by part name, rotor objects, bowl objects)."""
    lathes, rotor, bowl = {}, [], []
    for name, group, mat, pts in PARTS:
        o = lathe(name, mat, pts)
        o['mat'] = mat
        lathes[name] = o
        (rotor if group == 'rotor' else bowl).append(o)
    for i in range(37):
        a = (i - 0.5) * STEP
        r = (FRETS['r0'] + FRETS['r1']) / 2
        o = box('fret%d' % i, (FRETS['t'], FRETS['r1'] - FRETS['r0'], FRETS['y1'] - FRETS['y0']),
                (r * math.sin(a), r * math.cos(a), (FRETS['y0'] + FRETS['y1']) / 2), rot_z=-a, bevel=0.012)
        o['mat'] = FRETS['m']
        rotor.append(o)
    D = DEFLECTORS
    for k in range(8):
        a = k / 8 * 2 * math.pi + math.pi / 8
        o = diamond('deflector%d' % k, D['long'], D['short'], D['h'])
        o.location = (D['r'] * math.sin(a), D['r'] * math.cos(a), D['y'])
        # turned so local x runs along the track (even) or up it (odd), and leaned to the track's slope
        o.rotation_mode = 'XYZ'
        if k % 2:
            o.rotation_euler = (0, -D['tilt'], math.pi / 2 - a)
        else:
            o.rotation_euler = (D['tilt'], 0, -a)
        o['mat'] = D['m']
        bowl.append(o)
    A = ARMS
    for k in range(4):
        a = k * math.pi / 2 + math.pi / 4
        mid, length = (A['r0'] + A['r1']) / 2, A['r1'] - A['r0']
        bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=A['thick'], depth=length, location=(mid * math.sin(a), mid * math.cos(a), A['y']))
        bar = bpy.context.object
        bar.rotation_euler = (math.pi / 2, 0, -a)
        bpy.ops.mesh.primitive_uv_sphere_add(radius=A['knob'], segments=24, ring_count=16, location=((A['r1'] + 0.05) * math.sin(a), (A['r1'] + 0.05) * math.cos(a), A['y']))
        knob = bpy.context.object
        for o in (bar, knob):
            for p in o.data.polygons:
                p.use_smooth = True
            o['mat'] = A['m']
            rotor.append(o)
    return lathes, rotor, bowl


# ---------------------------------------------------------------------------------------------------------------- the rotor texture
def noise2(x, y, rng_grid):
    xi, yi = np.floor(x).astype(int), np.floor(y).astype(int)
    xf, yf = x - xi, y - yi
    xf, yf = xf * xf * (3 - 2 * xf), yf * yf * (3 - 2 * yf)
    g = rng_grid
    n = g.shape[0]
    a = g[yi % n, xi % n] * (1 - xf) + g[yi % n, (xi + 1) % n] * xf
    b = g[(yi + 1) % n, xi % n] * (1 - xf) + g[(yi + 1) % n, (xi + 1) % n] * xf
    return a * (1 - yf) + b * yf


def fbm(x, y, grid, octaves=5):
    out, amp, f, tot = 0, 1.0, 1.0, 0
    for k in range(octaves):
        out = out + amp * noise2(x * f + 17.3 * k, y * f + 5.1 * k, grid)
        tot += amp
        amp *= 0.55
        f *= 2.03
    return out / tot


def numbers_mask(size):
    s = reset()
    font = bpy.data.fonts.load('/usr/share/fonts/truetype/dejavu/DejaVuSerifCondensed-Bold.ttf')
    white = bpy.data.materials.new('white')
    white.use_nodes = True
    nt = white.node_tree
    nt.nodes.remove(nt.nodes['Principled BSDF'])
    em = nt.nodes.new('ShaderNodeEmission')
    em.inputs['Color'].default_value = (1, 1, 1, 1)
    nt.links.new(em.outputs[0], nt.nodes['Material Output'].inputs['Surface'])
    for i, n in enumerate(ORDER):
        a = i * STEP
        cu = bpy.data.curves.new('n%d' % n, 'FONT')
        cu.body = str(n)
        cu.font = font
        cu.size = 0.31  # as large as a pocket takes: they must read on a phone
        cu.align_x = 'CENTER'
        cu.align_y = 'CENTER'
        cu.offset = 0.004
        o = link(bpy.data.objects.new('n%d' % n, cu))
        o.location = (2.89 * math.sin(a), 2.89 * math.cos(a), 0)
        o.rotation_euler = (0, 0, -a)
        o.data.materials.append(white)
    world = bpy.data.worlds.new('black')
    world.use_nodes = True
    world.node_tree.nodes['Background'].inputs['Color'].default_value = (0, 0, 0, 1)
    s.world = world
    cam_data = bpy.data.cameras.new('top')
    cam_data.type = 'ORTHO'
    cam_data.ortho_scale = 2 * ATLAS_R
    cam = link(bpy.data.objects.new('top', cam_data))
    cam.location = (0, 0, 10)
    s.camera = cam
    s.cycles.samples = 24
    s.view_settings.view_transform = 'Standard'
    s.render.resolution_x = s.render.resolution_y = size
    s.render.image_settings.file_format = 'PNG'
    s.render.image_settings.color_mode = 'BW'
    s.render.filepath = os.path.join(TMP, 'mask.png')
    bpy.ops.render.render(write_still=True)
    img = bpy.data.images.load(s.render.filepath)
    img.colorspace_settings.name = 'Non-Color'
    px = np.array(img.pixels[:], dtype=np.float32).reshape(size, size, img.channels)[::-1, :, 0]
    return px


def save_png(path, rgb):
    h, w, _ = rgb.shape
    img = bpy.data.images.new('out', w, h, alpha=True)
    rgba = np.ones((h, w, 4), dtype=np.float32)
    rgba[..., :3] = np.clip(rgb[::-1], 0, 1)
    img.pixels.foreach_set(rgba.ravel())
    img.filepath_raw = path
    img.file_format = 'PNG'
    img.save()
    bpy.data.images.remove(img)


def rotor_atlas(path_png, size=1024):
    mask = numbers_mask(size)
    rng = np.random.default_rng(11)
    grid = rng.random((256, 256)).astype(np.float32)
    px = (np.arange(size) + 0.5) / size * 2 * ATLAS_R - ATLAS_R
    X, Y = np.meshgrid(px, -px)  # row 0 is the far side (+Y)
    R = np.hypot(X, Y)
    A = np.arctan2(X, Y) % (2 * math.pi)
    k = np.floor((A + STEP / 2) / STEP).astype(int) % 37
    local = ((A + STEP / 2) % STEP) - STEP / 2
    edge = (STEP / 2 - np.abs(local)) * R  # distance along the arc to the nearest divider
    col = np.array([(178, 16, 32) if n in REDS else ((10, 122, 60) if n == 0 else (20, 18, 23)) for n in ORDER], dtype=np.float32) / 255
    base = col[k]
    brass = np.array((214, 168, 82), dtype=np.float32) / 255
    out = np.zeros((size, size, 3), dtype=np.float32) + brass * 0.8

    def paint(where, rgb):
        out[where] = rgb[where] if rgb.ndim == 3 else rgb

    soft = lambda d, w: np.clip(1 - d / w, 0, 1) ** 2
    grain = fbm(X * 9, Y * 9, grid, 4)[..., None]
    # the numbered ring: deep lacquer, a little lighter toward the inner edge, thin brass wires between the pockets, then the numbers
    ring = base * (1.10 - 0.28 * np.clip((R - 2.70) / 0.38, 0, 1))[..., None] * (0.96 + 0.08 * grain)
    wire = (edge < 0.011)
    ring = np.where(wire[..., None], brass * (0.85 + 0.3 * grain), ring)
    ring = ring * (1 - mask[..., None]) + np.array((0.96, 0.95, 0.91), dtype=np.float32) * mask[..., None]
    paint((R >= 2.66) & (R <= 3.10), ring)
    # the pockets: darker, shaded where they meet the frets and the walls, so they read as cut into the wheel
    shade = (1 - 0.55 * soft(edge - 0.015, 0.075)) * (1 - 0.45 * soft(2.62 - R, 0.13)) * (1 - 0.30 * soft(R - 2.20, 0.09))
    pocket = (base * 0.92 + 0.012) * shade[..., None] * (0.96 + 0.08 * grain)
    paint((R >= 2.12) & (R < 2.66), pocket)
    # the cone: burl veneer laid in eight mirrored leaves, a brass inlay line, a darker border
    leaf = math.pi / 4
    fold = np.abs((A % (2 * leaf)) - leaf)  # 0..leaf, mirrored from one leaf to the next
    u = fold * np.maximum(R, 0.35) * 2.6
    v = R * 2.1
    warp = fbm(u * 1.1, v * 1.1, grid)
    fig = fbm(u * 2.4 + warp * 3.2, v * 1.3 + warp * 2.0, grid)
    lines = 0.5 + 0.5 * np.sin((R * 17 + warp * 16 + fold * 5))
    t = np.clip((fig - 0.34) * 1.9 + 0.06, 0, 1)
    lo, mid, hi = (np.array(c, dtype=np.float32) / 255 for c in ((50, 20, 9), (100, 44, 19), (146, 76, 34)))
    wood = np.where((t < 0.5)[..., None], lo + (mid - lo) * (t * 2)[..., None], mid + (hi - mid) * ((t - 0.5) * 2)[..., None])
    wood = wood * (0.89 + 0.16 * lines)[..., None]
    pores = fbm(u * 22, v * 22, grid, 2)
    wood = wood * (1 - 0.28 * np.clip((pores - 0.62) * 5, 0, 1))[..., None]
    seam = (np.minimum(fold, leaf - fold) * R) < 0.006
    wood = np.where(seam[..., None], wood * 0.7, wood)
    border = (R > 1.80) & (R <= 2.10)
    wood = np.where(border[..., None], wood * 0.55 + 0.01, wood)
    inlay = (np.abs(R - 1.80) < 0.018) | (np.abs(R - 0.92) < 0.012)
    wood = np.where(inlay[..., None], brass * (0.85 + 0.3 * grain), wood)
    paint(R < 2.10, wood)
    save_png(path_png, out)


# ---------------------------------------------------------------------------------------------------------------- the room
def emitter(name, strength, color, camera=True):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.remove(nt.nodes['Principled BSDF'])
    em = nt.nodes.new('ShaderNodeEmission')
    em.inputs['Color'].default_value = (*color, 1)
    em.inputs['Strength'].default_value = strength
    nt.links.new(em.outputs[0], nt.nodes['Material Output'].inputs['Surface'])
    return m


def panel(name, w, h, loc, strength, color, camera=True):
    o = mesh_object(name, [(-w / 2, -h / 2, 0), (w / 2, -h / 2, 0), (w / 2, h / 2, 0), (-w / 2, h / 2, 0)], [(0, 1, 2, 3)], smooth=False)
    o.location = loc
    o.rotation_euler = (-Vector(loc)).to_track_quat('Z', 'Y').to_euler()
    o.data.materials.append(emitter(name, strength, color))
    o.visible_camera = camera
    o.visible_shadow = False
    return o


def studio(camera=True, scale=1.0):
    """The room: a warm ceiling softbox, two tall side lights, a low strip in front and a ring of small lamps."""
    world = bpy.data.worlds.new('room')
    world.use_nodes = True
    nt = world.node_tree
    geo = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    mr = nt.nodes.new('ShaderNodeMapRange')
    mr.inputs['From Min'].default_value = -1
    mr.inputs['From Max'].default_value = 1
    nt.links.new(geo.outputs['Generated'], sep.inputs[0])
    nt.links.new(sep.outputs['Z'], mr.inputs['Value'])
    nt.links.new(mr.outputs[0], ramp.inputs['Fac'])
    cr = ramp.color_ramp
    cr.elements[0].position = 0.0
    cr.elements[0].color = (0.055, 0.030, 0.018, 1)
    cr.elements[1].position = 1.0
    cr.elements[1].color = (0.36, 0.30, 0.25, 1)
    for pos, c in ((0.42, (0.16, 0.085, 0.045, 1)), (0.52, (0.045, 0.030, 0.050, 1)), (0.70, (0.13, 0.10, 0.11, 1))):
        e = cr.elements.new(pos)
        e.color = c
    nt.links.new(ramp.outputs['Color'], nt.nodes['Background'].inputs['Color'])
    bpy.context.scene.world = world
    s = scale
    panel('ceiling', 7 * s, 4.5 * s, (-2.5 * s, 4.0 * s, 11 * s), 2.6, (1.0, 0.93, 0.82), camera)
    panel('left', 2.4 * s, 8 * s, (-11 * s, 1.0 * s, 4.5 * s), 3.0, (0.82, 0.89, 1.0), camera)
    panel('right', 1.6 * s, 8 * s, (11 * s, 3.0 * s, 4.0 * s), 2.6, (1.0, 0.82, 0.70), camera)
    panel('front', 10 * s, 1.0 * s, (0, -11 * s, 2.5 * s), 1.4, (1.0, 0.96, 0.9), camera)
    for i in range(9):
        a = i / 9 * 2 * math.pi + 0.2
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.32 * s, segments=16, ring_count=10, location=(12 * s * math.sin(a), 12 * s * math.cos(a), (3.0 + (i % 3) * 1.3) * s))
        o = bpy.context.object
        o.data.materials.append(emitter('lamp%d' % i, 9.0, (1.0, 0.78, 0.45) if i % 2 else (1.0, 0.9, 0.78)))
        o.visible_camera = camera
        o.visible_shadow = False


def studio_map(path_png):
    s = reset()
    studio()
    cam_data = bpy.data.cameras.new('pano')
    cam_data.type = 'PANO'
    cam_data.panorama_type = 'EQUIRECTANGULAR'
    cam = link(bpy.data.objects.new('pano', cam_data))
    cam.rotation_euler = (math.pi / 2, 0, 0)
    s.camera = cam
    s.cycles.samples = 48
    s.view_settings.view_transform = 'Standard'
    s.view_settings.exposure = -2.0  # stored two stops down; the game multiplies by 4 (js/wheel3d.js)
    s.render.resolution_x, s.render.resolution_y = 512, 256
    s.render.image_settings.file_format = 'PNG'
    s.render.image_settings.color_mode = 'RGB'
    s.render.filepath = path_png
    bpy.ops.render.render(write_still=True)


# ---------------------------------------------------------------------------------------------------------------- shape + shading
def bake_shape(path_json):
    s = reset()
    lathes, rotor, bowl = wheel_objects()
    world = bpy.data.worlds.new('ao')
    s.world = world
    world.light_settings.distance = 0.55
    s.cycles.samples = 96
    grey = bpy.data.materials.new('grey')
    grey.use_nodes = True
    ao = {}
    for name, o in lathes.items():
        o.data.materials.clear()
        o.data.materials.append(grey)
        attr = o.data.color_attributes.new(name='ao', type='FLOAT_COLOR', domain='POINT')
        o.data.color_attributes.active_color = attr
        bpy.ops.object.select_all(action='DESELECT')
        o.select_set(True)
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.bake(type='AO', target='VERTEX_COLORS')
        attr = o.data.color_attributes['ao']
        vals = np.array([d.color[0] for d in attr.data]).reshape(SEG + 1, -1)
        ao[name] = vals.mean(axis=0)
        print('ao', name, np.round(ao[name], 2).tolist(), flush=True)
    r3 = lambda v: round(float(v), 3)
    parts = []
    for name, group, mat, pts in PARTS:
        parts.append({'n': name, 'g': group, 'm': mat, 'p': [[r3(r), r3(h)] for r, h in pts], 'a': [r3(min(1.0, 0.30 + 0.75 * v)) for v in ao[name]]})
    data = {'order': ORDER, 'reds': sorted(REDS), 'parts': parts, 'frets': FRETS, 'deflectors': DEFLECTORS, 'arms': ARMS, 'surface': SURFACE, 'atlas': ATLAS_R}
    with open(path_json, 'w') as f:
        json.dump(data, f, separators=(',', ':'))
        f.write('\n')


# ---------------------------------------------------------------------------------------------------------------- the lobby picture
def pbr(name, color=(0.8, 0.8, 0.8), image=None, tint=None, metallic=0.0, rough=0.4, coat=0.0, coat_rough=0.04):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1)
    b.inputs['Metallic'].default_value = metallic
    b.inputs['Roughness'].default_value = rough
    b.inputs['Coat Weight'].default_value = coat
    b.inputs['Coat Roughness'].default_value = coat_rough
    if image:
        tex = nt.nodes.new('ShaderNodeTexImage')
        tex.image = bpy.data.images.load(image)
        tex.extension = 'EXTEND'
        if tint:
            mix = nt.nodes.new('ShaderNodeMix')
            mix.data_type = 'RGBA'
            mix.blend_type = 'MULTIPLY'
            mix.inputs['Factor'].default_value = 1.0
            nt.links.new(tex.outputs['Color'], mix.inputs['A'])
            mix.inputs['B'].default_value = (*tint, 1)
            nt.links.new(mix.outputs['Result'], b.inputs['Base Color'])
        else:
            nt.links.new(tex.outputs['Color'], b.inputs['Base Color'])
    return m


def dressed_wheel(rotor_png):
    """The finished wheel with its ball in pocket 17, lacquered, in a fresh scene (tools/assets/flagship-covers.py uses it too)."""
    s = reset()
    lathes, rotor, bowl = wheel_objects()
    wood_png = os.path.join(OUT, 'bowl.webp')
    mats = {
        'wood': pbr('wood', image=wood_png, tint=(0.62, 0.34, 0.25), rough=0.36, coat=0.7, coat_rough=0.07),
        'wall': pbr('wall', image=wood_png, tint=(0.36, 0.19, 0.14), rough=0.45, coat=0.25, coat_rough=0.12),
        'track': pbr('track', image=wood_png, tint=(0.34, 0.18, 0.13), rough=0.28, coat=0.6, coat_rough=0.08),
        'rotor': pbr('rotor', image=rotor_png, rough=0.34, coat=0.3, coat_rough=0.08),
        'brass': pbr('brass', color=(0.86, 0.60, 0.24), metallic=1.0, rough=0.17),
        'chrome': pbr('chrome', color=(0.82, 0.83, 0.86), metallic=1.0, rough=0.09),
    }
    for o in rotor + bowl:
        o.data.materials.clear()
        o.data.materials.append(mats[o['mat']])
    # the wheel turned so the ball's pocket (17) faces front and to the right
    pivot = link(bpy.data.objects.new('pivot', None))
    for o in rotor:
        o.parent = pivot
    i = ORDER.index(17)
    turn = math.radians(150) - i * STEP  # pocket angle it should end at, clockwise from the far side
    pivot.rotation_euler = (0, 0, -turn)
    a = i * STEP + turn
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.14, segments=40, ring_count=24, location=(2.41 * math.sin(a), 2.41 * math.cos(a), 0.11))
    ball = bpy.context.object
    for p in ball.data.polygons:
        p.use_smooth = True
    ball.data.materials.append(pbr('ball', color=(0.92, 0.89, 0.80), rough=0.16, coat=1.0))
    studio(camera=False)
    return s


def tile_picture(rotor_png, out_png):
    s = dressed_wheel(rotor_png)
    bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 0, -0.455))
    floor = bpy.context.object
    floor.is_shadow_catcher = True
    floor.visible_glossy = floor.visible_diffuse = False  # it only takes the shadow: seen in the lacquer it turned the outer wall pale

    def area(name, loc, size, energy, color):
        data = bpy.data.lights.new(name, 'AREA')
        data.size, data.energy, data.color = size, energy, color
        o = link(bpy.data.objects.new(name, data))
        o.location = loc
        o.rotation_euler = (-Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
        o.visible_camera = False

    area('key', (-6.0, -3.0, 8.0), 3.0, 560, (1.0, 0.93, 0.80))
    area('fill', (7.0, -5.0, 4.0), 6.0, 160, (0.82, 0.90, 1.0))
    cam_data = bpy.data.cameras.new('cam')
    cam_data.angle = math.radians(35.6)
    cam = link(bpy.data.objects.new('cam', cam_data))
    cam.location = (0.0, -8.4, 12.2)
    cam.rotation_euler = (Vector((0.0, -0.22, -0.05)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
    s.camera = cam
    s.cycles.samples = SAMPLES
    s.cycles.sample_clamp_indirect = 6
    s.cycles.max_bounces = 8
    s.render.film_transparent = True
    s.view_settings.view_transform = 'Filmic'
    s.view_settings.look = 'Medium High Contrast'
    s.view_settings.exposure = 0.25
    s.render.resolution_x = s.render.resolution_y = 576 * SS
    s.render.image_settings.file_format = 'PNG'
    s.render.image_settings.color_mode = 'RGBA'
    s.render.filepath = os.path.join(TMP, 'tile.png')
    bpy.ops.render.render(write_still=True)
    img = bpy.data.images.load(s.render.filepath)
    img.scale(576, 576)
    img.filepath_raw = out_png
    img.file_format = 'PNG'
    img.save()


def cwebp(src, dst, *args):
    subprocess.run(['cwebp', '-quiet', *args, src, '-o', dst], check=True)
    print('wrote', os.path.relpath(dst, ROOT), os.path.getsize(dst), 'bytes')


def main():
    os.makedirs(OUT, exist_ok=True)
    rotor_png = os.path.join(TMP, 'rotor.png')
    if 'shape' in ONLY:
        bake_shape(os.path.join(OUT, 'wheel.json'))
        print('wrote assets/roulette/wheel.json', os.path.getsize(os.path.join(OUT, 'wheel.json')), 'bytes')
    if 'rotor' in ONLY or 'tile' in ONLY:
        rotor_atlas(rotor_png)
    if 'rotor' in ONLY:
        cwebp(rotor_png, os.path.join(OUT, 'wheel-rotor.webp'), '-q', '82', '-sharp_yuv', '-m', '6', '-resize', '768', '768')  # about 1:1 on a 3x phone
    if 'studio' in ONLY:
        p = os.path.join(TMP, 'studio.png')
        studio_map(p)
        cwebp(p, os.path.join(OUT, 'wheel-studio.webp'), '-q', '90', '-m', '6')
    if 'tile' in ONLY:
        tile_picture(rotor_png, TILE)
        print('wrote', TILE, os.path.getsize(TILE), 'bytes')


if __name__ == '__main__':
    main()
