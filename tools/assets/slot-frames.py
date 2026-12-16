# The nine small slots' frames (art lane, 2026-12-14): a modeled frame per world, rendered top-down on a transparent background as a nine-slice picture.
# The CSS rings in css/slotskin.css were gradients; Gumdrop Falls has a modeled candy-cane frame (assets/gumdropfalls/frame-1560.webp), and the owner
# asked for the same quality on every slot. Each world's frame is its own object, not a recolor:
#   vegas     a red enamel marquee with brass sockets and glass bulbs (two renders, lit on the even or the odd sockets, so the chase still runs)
#   neon      a black rail with two glass tubes of neon (cyan and magenta) on clamps
#   royal     a gilded molding: bead, egg-and-dart band, and a ruby boss at each corner
#   saloon    iron-bound planks with a brass strap, rivets and corner plates
#   cosmos    a polished titanium orbit with a glowing groove, studs and a four-point star at each corner
#   deepsea   a three-strand hemp rope with a starfish at each corner
#   emerald   green enamel with gold beads and four-leaf clovers; a gold clover at each corner
#   blossom   a bamboo cane with nodes and cherry blossoms
#   forge     hammered cast iron with a molten channel, hex bolts and a bolt boss at each corner
# Units: one unit is 1 CSS pixel * 0.01. The picture is a square frame 120 px across (the border-image source): corners 40 px, a 40 px tile of edge
# between them (the elements repeat every 10 or 20 px, so the tile repeats cleanly), rendered at 3 samples a pixel and shrunk by the finisher.
# Original work, built here from primitives and rendered with Cycles.
#
#   blender -b --python tools/assets/slot-frames.py -- <out dir> [--only vegas,...] [--samples 128] [--scale 6]
# tools/assets/slot-frames-finish.py writes the web copies (assets/slotscenes/frame-<key>.webp).
import importlib.util
import math
import os
import random
import sys

import bmesh
import bpy
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('slot_scenes', os.path.join(HERE, 'slot-scenes.py'))
S = importlib.util.module_from_spec(spec)
spec.loader.exec_module(S)
mat, glow, srgb, noise_bump, color_noise, light = S.mat, S.glow, S.srgb, S.noise_bump, S.color_noise, S.light
PI = math.pi
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []


def arg(name, default):
    return argv[argv.index(name) + 1] if name in argv else default


OUT = os.path.abspath(argv[0] if argv and not argv[0].startswith('--') else 'slot-frames-raw')
ONLY = [s for s in arg('--only', '').split(',') if s]
SAMPLES = int(arg('--samples', 128))
SCALE = int(arg('--scale', 6))          # rendered pixels per CSS pixel (the finisher shrinks 6 to 3)
K = 0.01                                # one CSS pixel in scene units
H = 60.0                                # half the picture, in CSS pixels
RES = int(2 * H * SCALE)

# the stage radius each world's frame follows (css/slotskin.css `--st-r`) and the band thickness; the outer corner radius is st_r + band - 5
WORLDS = {
    'vegas': dict(st_r=14, band=18), 'neon': dict(st_r=18, band=10), 'royal': dict(st_r=8, band=18), 'saloon': dict(st_r=6, band=18),
    'cosmos': dict(st_r=24, band=14), 'deepsea': dict(st_r=22, band=18), 'emerald': dict(st_r=20, band=16), 'blossom': dict(st_r=12, band=16),
    'forge': dict(st_r=14, band=18),
}


def p3(x, y, z):
    return (x * K, y * K, z * K)


# ---------------------------------------------------------------------------------------------
# set-up
# ---------------------------------------------------------------------------------------------
def setup():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    cy = sc.cycles
    cy.device = 'CPU'
    cy.samples = SAMPLES
    cy.use_adaptive_sampling = True
    cy.adaptive_threshold = 0.008
    cy.max_bounces = 8
    cy.use_denoising = False
    cy.caustics_reflective = False
    cy.caustics_refractive = False
    cy.sample_clamp_indirect = 4.0
    sc.render.film_transparent = True
    sc.render.resolution_x = RES
    sc.render.resolution_y = RES
    sc.render.resolution_percentage = 100
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    sc.view_settings.view_transform = 'Standard'
    cd = bpy.data.cameras.new('Cam')
    cd.type = 'ORTHO'
    cd.ortho_scale = 2 * H * K
    cam = bpy.data.objects.new('Cam', cd)
    cam.location = (0, -6.0, 0)
    S.look_at(cam, (0, 0, 0))
    sc.collection.objects.link(cam)
    sc.camera = cam
    # a studio sky for the metals to reflect: bright overhead, dim below
    w = bpy.data.worlds.new('W')
    w.use_nodes = True
    t = w.node_tree
    bg = t.nodes['Background']
    tc = t.nodes.new('ShaderNodeTexCoord')
    sep = t.nodes.new('ShaderNodeSeparateXYZ')
    rng = t.nodes.new('ShaderNodeMapRange')
    ramp = t.nodes.new('ShaderNodeValToRGB')
    t.links.new(tc.outputs['Generated'], sep.inputs[0])
    t.links.new(sep.outputs['Z'], rng.inputs['Value'])
    rng.inputs['From Min'].default_value = 0.0
    rng.inputs['From Max'].default_value = 1.0
    t.links.new(rng.outputs['Result'], ramp.inputs['Fac'])
    ramp.color_ramp.elements[0].position = 0.15
    ramp.color_ramp.elements[0].color = (0.16, 0.16, 0.2, 1)
    ramp.color_ramp.elements[1].position = 0.8
    ramp.color_ramp.elements[1].color = (0.9, 0.92, 1.0, 1)
    t.links.new(ramp.outputs['Color'], bg.inputs['Color'])
    bg.inputs['Strength'].default_value = 0.9
    sc.world = w
    # the key from above left, a cool fill from the right, a low rim for the bevels
    light('AREA', (-2.4, -3.6, 3.0), 150, '#fff6ea', 2.6, target=(0, 0, 0))
    light('AREA', (3.2, -3.2, -1.2), 34, '#dfeaff', 3.0, target=(0, 0, 0))
    light('AREA', (0.4, -3.0, -3.4), 20, '#ffe8d0', 3.0, target=(0, 0, 0))
    light('AREA', (0.6, -5.0, 0.8), 26, '#fffaf2', 5.0, target=(0, 0, 0))
    random.seed(7)
    return sc


# ---------------------------------------------------------------------------------------------
# the frame's outline and the sweep that models a band along it
# ---------------------------------------------------------------------------------------------
def outline(R, step=6.0, n_arc=18):
    """The outer edge of a rounded square (half-size H, corner radius R), counter-clockwise from the top middle:
    a list of (x, z, nx, nz, s) with the outward normal and the distance along the edge."""
    hs = H - R
    pieces = [
        ('line', (0, H), (-hs, H), (0, 1)),
        ('arc', (-hs, hs), 90, 180),
        ('line', (-H, hs), (-H, -hs), (-1, 0)),
        ('arc', (-hs, -hs), 180, 270),
        ('line', (-hs, -H), (hs, -H), (0, -1)),
        ('arc', (hs, -hs), 270, 360),
        ('line', (H, -hs), (H, hs), (1, 0)),
        ('arc', (hs, hs), 0, 90),
        ('line', (hs, H), (0, H), (0, 1)),
    ]
    pts = []
    for pc in pieces:
        if pc[0] == 'line':
            a, b, n = pc[1], pc[2], pc[3]
            ln = math.hypot(b[0] - a[0], b[1] - a[1])
            m = max(1, int(math.ceil(ln / step)))
            for i in range(m):
                f = i / m
                pts.append([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, n[0], n[1]])
        else:
            c, a0, a1 = pc[1], math.radians(pc[2]), math.radians(pc[3])
            for i in range(n_arc):
                a = a0 + (a1 - a0) * i / n_arc
                pts.append([c[0] + R * math.cos(a), c[1] + R * math.sin(a), math.cos(a), math.sin(a)])
    s = 0.0
    out = []
    for i, p in enumerate(pts):
        if i:
            s += math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1])
        out.append((p[0], p[1], p[2], p[3], s))
    return out


def corner_outline(R, corner, ext, n_arc=18, step=4.0):
    """One corner's arc plus `ext` px of straight edge each side (a plate over a corner). corner: 0 TL, 1 BL, 2 BR, 3 TR. Returns an open path."""
    hs = H - R
    cx, cz, a0 = [(-hs, hs, 90), (-hs, -hs, 180), (hs, -hs, 270), (hs, hs, 0)][corner]
    pts = []
    m = max(1, int(ext / step))
    # the run before the arc: tangent to the arc start
    a_start = math.radians(a0)
    tx, tz = -math.sin(a_start), math.cos(a_start)   # direction of travel along a CCW arc at its start
    for i in range(m, 0, -1):
        pts.append([cx + R * math.cos(a_start) - tx * step * i, cz + R * math.sin(a_start) - tz * step * i, math.cos(a_start), math.sin(a_start)])
    for i in range(n_arc + 1):
        a = math.radians(a0 + 90.0 * i / n_arc)
        pts.append([cx + R * math.cos(a), cz + R * math.sin(a), math.cos(a), math.sin(a)])
    a_end = math.radians(a0 + 90)
    tx, tz = -math.sin(a_end), math.cos(a_end)
    for i in range(1, m + 1):
        pts.append([cx + R * math.cos(a_end) + tx * step * i, cz + R * math.sin(a_end) + tz * step * i, math.cos(a_end), math.sin(a_end)])
    s = 0.0
    out = []
    for i, p in enumerate(pts):
        if i:
            s += math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1])
        out.append((p[0], p[1], p[2], p[3], s))
    return out


def sweep(name, path, profile, m, closed=True, uv=(0.02, 0.05), sharp=38.0):
    """Models a band: the profile [(d, h), ...] (d px in from the outer edge, h px toward the camera) swept along the outline."""
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new('UVMap')
    rows = []
    for (x, z, nx, nz, s) in path:
        rows.append([bm.verts.new(((x - nx * d) * K, -h * K, (z - nz * d) * K)) for d, h in profile])
    n = len(rows)
    last = n if closed else n - 1
    for i in range(last):
        j = (i + 1) % n
        for k in range(len(profile) - 1):
            try:
                f = bm.faces.new((rows[i][k], rows[j][k], rows[j][k + 1], rows[i][k + 1]))
            except ValueError:
                continue
            f.smooth = True
            s0 = path[i][4]
            s1 = path[j][4] if j else path[-1][4] + math.hypot(path[0][0] - path[-1][0], path[0][1] - path[-1][1])
            for lp, (u, v) in zip(f.loops, ((s0, profile[k][0]), (s1, profile[k][0]), (s1, profile[k + 1][0]), (s0, profile[k + 1][0]))):
                lp[uvl].uv = (u * uv[0], v * uv[1])
    # the faces are wound the same way all along the strip; turn them all toward the camera (a recalculation on an open strip can split them)
    bm.faces.ensure_lookup_table()
    bm.normal_update()
    if sum(f.normal.y * f.calc_area() for f in bm.faces) > 0:
        bmesh.ops.reverse_faces(bm, faces=bm.faces)
    for e in bm.edges:
        if len(e.link_faces) == 2 and e.calc_face_angle(0.0) > math.radians(sharp):
            e.smooth = False
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    o.data.materials.append(m)
    return o


def slab(d0, d1, h, r=1.2, seg=4):
    """A flat-topped band profile with rounded top edges."""
    r = min(r, (d1 - d0) / 2, h)
    pts = [(d0, 0.0), (d0, h - r)]
    for i in range(1, seg):
        a = PI / 2 * i / seg
        pts.append((d0 + r - r * math.cos(a), h - r + r * math.sin(a)))
    pts.append((d0 + r, h))
    pts.append((d1 - r, h))
    for i in range(1, seg):
        a = PI / 2 * i / seg
        pts.append((d1 - r + r * math.sin(a), h - r + r * math.cos(a)))
    pts += [(d1, h - r), (d1, 0.0)]
    return pts


def dome(d0, d1, h, seg=10, base=0.0):
    """A half-round bead: an ellipse arc from d0 to d1 peaking at h."""
    pts = []
    for i in range(seg + 1):
        a = PI * i / seg
        pts.append((d0 + (d1 - d0) * (1 - math.cos(a)) / 2, base + (h - base) * math.sin(a)))
    pts[0] = (d0, 0.0)
    pts[-1] = (d1, 0.0)
    return pts


def round_tube(dc, hc, r, seg=14):
    """The upper two thirds of a round rod centred at depth dc, height hc."""
    return [(dc + r * math.cos(PI * (1.15 - 1.3 * i / seg)), hc + r * math.sin(PI * (1.15 - 1.3 * i / seg))) for i in range(seg + 1)]


# ---------------------------------------------------------------------------------------------
# primitives placed in px
# ---------------------------------------------------------------------------------------------
def ball(m, x, y, z, rx, ry=None, rz=None, rot=(0, 0, 0), seg=24, ring=12):
    ry = rx if ry is None else ry
    rz = rx if rz is None else rz
    return S.ball(m, p3(x, y, z), (rx * K, ry * K, rz * K), rot, seg, ring)


def cyl(m, x, y, z, r, h, r2=None, rot=(90, 0, 0), seg=24):
    """A cylinder whose axis points at the camera by default (rot 90 about X)."""
    return S.cyl(m, p3(x, y, z), r * K, h * K, rot, None if r2 is None else r2 * K, seg)


def bar(m, x, y, z, sx, sy, sz, rot=(0, 0, 0), bevel=0.0):
    return S.box(m, p3(x, y, z), (sx * K, sy * K, sz * K), rot, bevel * K)


def tube(m, pts, r, res=5):
    return S.tube(m, [p3(*q) for q in pts], r * K, 1.0, res)


def ring_positions(R, band, d, pitch, margin, offset=0.5):
    """(x, z, tx, tz, nx, nz) for elements on the four straight edges at depth d, every `pitch` px, kept clear of the corner arcs."""
    hs = H - R
    out = []
    n = int(H / pitch) + 2
    for j in range(-n, n):
        u = (j + offset) * pitch
        if abs(u) > hs + margin:
            continue
        e = H - d
        out.append((u, e, 1, 0, 0, 1, j))      # top
        out.append((u, -e, 1, 0, 0, -1, j))    # bottom
        out.append((-e, u, 0, 1, -1, 0, j))    # left
        out.append((e, u, 0, 1, 1, 0, j))      # right
    return out


def corner_spots(R, d):
    """The middle of each corner arc at depth d: (x, z, nx, nz)."""
    hs = H - R
    r = R - d
    out = []
    for cx, cz, a in ((-hs, hs, 135), (-hs, -hs, 225), (hs, -hs, 315), (hs, hs, 45)):
        c, s = math.cos(math.radians(a)), math.sin(math.radians(a))
        out.append((cx + r * c, cz + r * s, c, s))
    return out


def facing_rot(nx, nz):
    """Rotation about Y that turns a shape's local x toward the edge's tangent (0 on the top and bottom, 90 on the sides)."""
    return 0.0 if abs(nz) > 0.5 else 90.0


# ---------------------------------------------------------------------------------------------
# worlds
# ---------------------------------------------------------------------------------------------
def frame_vegas(phase=0):
    R = WORLDS['vegas']['st_r'] + WORLDS['vegas']['band'] - 5
    B = 18
    path = outline(R)
    red = mat('Enamel', '#c4121c', rough=0.22, coat=1.0, spec=0.6)
    gold = mat('Brass', '#e8b830', rough=0.2, metal=1.0)
    sweep('base', path, slab(0, B, 5.0, 2.4), red)
    sweep('lip0', path, slab(0.0, 2.8, 6.6, 1.3), gold)
    sweep('lip1', path, slab(B - 2.8, B, 6.6, 1.3), gold)
    sweep('channel', path, dome(4.4, B - 4.4, 5.6, 8), mat('Inner', '#7a0a12', rough=0.3, coat=1.0))
    lit = glow('Lit', '#ffd773', 16.0)
    off = mat('OffBulb', '#f2e6c4', rough=0.06, coat=1.0, emit=0.06, spec=0.8)

    def bulb(x, z, r, on):
        cyl(gold, x, -6.4, z, r + 1.3, 2.4, r + 1.0, seg=28)
        ball(lit if on else off, x, -7.2 - r * 0.5, z, r, r, r * 0.95, seg=28, ring=16)
        if on:
            ball(glow('Core', '#fffbe8', 30.0), x, -8.0 - r * 0.4, z, r * 0.45, r * 0.4, r * 0.4, seg=16, ring=8)

    for (x, z, tx, tz, nx, nz, j) in ring_positions(R, B, B / 2, 20, 4.4):
        bulb(x, z, 4.3, (j + phase) % 2 == 0)
    for (x, z, nx, nz) in corner_spots(R, B / 2):
        cyl(gold, x, -6.6, z, 8.6, 2.8, 8.0, seg=40)
        bulb(x, z, 6.0, True)


def neon_mat(name, color, strength):
    """A glass tube of neon: a white-hot middle fading to the colour at its sides."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    t = m.node_tree
    for n in list(t.nodes):
        t.nodes.remove(n)
    lw = t.nodes.new('ShaderNodeLayerWeight')
    lw.inputs['Blend'].default_value = 0.5
    ramp = t.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].position = 0.0
    ramp.color_ramp.elements[0].color = (1.0, 1.0, 1.0, 1.0)
    ramp.color_ramp.elements[1].position = 0.22
    ramp.color_ramp.elements[1].color = (*srgb(color), 1.0)
    e = t.nodes.new('ShaderNodeEmission')
    e.inputs['Strength'].default_value = strength
    o = t.nodes.new('ShaderNodeOutputMaterial')
    t.links.new(lw.outputs['Facing'], ramp.inputs['Fac'])
    t.links.new(ramp.outputs['Color'], e.inputs['Color'])
    t.links.new(e.outputs[0], o.inputs['Surface'])
    return m


def frame_neon(phase=0):
    R = WORLDS['neon']['st_r'] + WORLDS['neon']['band'] - 5
    B = 10
    path = outline(R)
    black = mat('Anodised', '#0c0c14', rough=0.3, metal=0.85)
    sweep('rail', path, slab(0, B, 3.4, 1.4), black)
    sweep('rail-in', path, dome(0.6, B - 0.6, 3.9, 8), mat('Rail2', '#16162a', rough=0.18, metal=0.9))
    cyan = neon_mat('NeonCyan', '#00b4ff', 5.0)
    mag = neon_mat('NeonMagenta', '#ff1fc0', 5.0)
    sweep('tube-m', path, round_tube(2.7, 4.4, 1.5), mag)
    sweep('tube-c', path, round_tube(7.3, 4.4, 1.5), cyan)
    clip = mat('Clip', '#07070c', rough=0.35, metal=0.7)
    for (x, z, tx, tz, nx, nz, j) in ring_positions(R, B, B / 2, 20, 3.0):
        bar(clip, x, -5.2, z, 2.0 if abs(nz) > 0.5 else B - 0.4, 1.6, B - 0.4 if abs(nz) > 0.5 else 2.0, bevel=0.5)
    for (x, z, nx, nz) in corner_spots(R, B / 2):
        ball(mat('Stud', '#2a2a44', rough=0.2, metal=1.0), x, -5.6, z, 2.4, 2.4, 1.5, seg=16, ring=8)


def frame_royal(phase=0):
    R = WORLDS['royal']['st_r'] + WORLDS['royal']['band'] - 5
    B = 18
    path = outline(R)
    gold = mat('Gilt', '#dca52a', rough=0.26, metal=1.0)
    gold.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 0.24
    dark = mat('Dark', '#5a0f20', rough=0.4, coat=0.6)
    noise_bump(gold, 90.0, 0.04)
    sweep('bead', path, dome(0, 4.2, 5.8, 10), gold)
    sweep('flat', path, slab(4.2, 6.8, 3.4, 0.8), gold)
    sweep('well', path, slab(6.8, 14.0, 2.6, 0.5), dark)
    sweep('step', path, slab(14.0, 15.4, 4.2, 0.6), gold)
    sweep('crest', path, dome(15.0, B, 7.0, 10), gold)
    egg = mat('Egg', '#f0c24a', rough=0.22, metal=1.0)
    for (x, z, tx, tz, nx, nz, j) in ring_positions(R, B, 10.4, 10, 3.4, offset=0.5):
        rot = facing_rot(nx, nz)
        if j % 2 == 0:
            ball(egg, x, -4.6, z, 2.5 if rot == 0 else 3.6, 1.7, 3.6 if rot == 0 else 2.5, seg=20, ring=10)
        else:
            # a dart between two eggs
            c = S.cyl(gold, p3(x, -4.2, z), 1.3 * K, 6.4 * K, (0, 90 if rot else 0, 0), 0.1 * K, 12)
            c.scale = (c.scale[0], c.scale[1] * 0.6, c.scale[2])
    ruby = mat('Ruby', '#c10a2a', rough=0.04, coat=1.0, emit=0.25)
    pearl = mat('Pearl', '#fff4e4', rough=0.08, coat=1.0)
    for (x, z, nx, nz) in corner_spots(R, B / 2):
        cyl(gold, x, -6.0, z, 8.4, 4.4, 7.6, seg=40)
        ball(ruby, x, -9.2, z, 5.6, 3.4, 5.6, seg=32, ring=16)
        for k in range(8):
            a = 2 * PI * k / 8
            ball(pearl, x + 7.4 * math.cos(a), -9.0, z + 7.4 * math.sin(a), 1.15, seg=12, ring=8)


def frame_saloon(phase=0):
    R = WORLDS['saloon']['st_r'] + WORLDS['saloon']['band'] - 5
    B = 18
    path = outline(R)
    wood = wood_mat('Plank', '#6a4423', '#3c2310', '#8b5e30')
    wood2 = wood_mat('Plank2', '#5f3d1f', '#34200d', '#7d5428')
    brass = mat('BrassS', '#d9a93c', rough=0.3, metal=1.0)
    noise_bump(brass, 60.0, 0.12)
    plate_brass = mat('BrassP', '#cf9d34', rough=0.36, metal=1.0)
    noise_bump(plate_brass, 18.0, 0.5, kind='VORONOI')
    sweep('board-out', path, slab(0, 8.6, 5.4, 2.6, 6), wood, uv=(0.03, 0.12))
    sweep('board-in', path, slab(9.4, B, 5.0, 2.6, 6), wood2, uv=(0.03, 0.12))
    sweep('strap', path, slab(7.2, 10.8, 5.7, 0.9), brass)
    rivet = mat('Rivet', '#f0c862', rough=0.22, metal=1.0)
    for (x, z, tx, tz, nx, nz, j) in ring_positions(R, B, 9.0, 20, 2.6):
        ball(rivet, x, -6.0, z, 1.7, 1.2, 1.7, seg=14, ring=8)
    for c in range(4):
        cp = corner_outline(R, c, 12.0)
        sweep('plate%d' % c, cp, slab(0.8, B - 0.8, 6.8, 1.0), plate_brass, closed=False, uv=(0.03, 0.05))
    for (x, z, nx, nz) in corner_spots(R, B / 2):
        for a in (45, 135, 225, 315):
            ball(rivet, x + 5.0 * math.cos(math.radians(a)), -7.4, z + 5.0 * math.sin(math.radians(a)), 1.6, 1.1, 1.6, seg=14, ring=8)
        ball(rivet, x, -7.8, z, 2.3, 1.4, 2.3, seg=16, ring=8)


def wood_mat(name, c1, c2, c3):
    """Grain along the band: a noise stretched along the sweep's own u."""
    m = mat(name, c1, rough=0.62)
    t = m.node_tree
    p = t.nodes['Principled BSDF']
    uvn = t.nodes.new('ShaderNodeTexCoord')
    mp = t.nodes.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = (0.5, 8.0, 1.0)
    nz = t.nodes.new('ShaderNodeTexNoise')
    nz.inputs['Scale'].default_value = 1.3
    nz.inputs['Detail'].default_value = 8.0
    ramp = t.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].color = (*srgb(c2), 1)
    ramp.color_ramp.elements[1].color = (*srgb(c3), 1)
    mid = ramp.color_ramp.elements.new(0.5)
    mid.color = (*srgb(c1), 1)
    bump = t.nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = 0.45
    t.links.new(uvn.outputs['UV'], mp.inputs['Vector'])
    t.links.new(mp.outputs['Vector'], nz.inputs['Vector'])
    t.links.new(nz.outputs['Fac'], ramp.inputs['Fac'])
    t.links.new(ramp.outputs['Color'], p.inputs['Base Color'])
    t.links.new(nz.outputs['Fac'], bump.inputs['Height'])
    t.links.new(bump.outputs['Normal'], p.inputs['Normal'])
    return m


def frame_cosmos(phase=0):
    R = WORLDS['cosmos']['st_r'] + WORLDS['cosmos']['band'] - 5
    B = 14
    path = outline(R)
    ti = mat('Titanium', '#c4cfe6', rough=0.26, metal=1.0)
    navy = mat('Navy', '#070d2c', rough=0.18, coat=1.0)
    sweep('ring', path, slab(0, B, 4.0, 1.9), ti)
    sweep('well', path, slab(3.6, B - 3.6, 4.5, 0.7), navy)
    sweep('line', path, dome(5.6, B - 5.6, 5.5, 8), glow('Orbit', '#4a6dff', 3.2))
    chrome = mat('Chrome', '#f4f7ff', rough=0.08, metal=1.0)
    for (x, z, tx, tz, nx, nz, j) in ring_positions(R, B, B / 2, 20, 3.0):
        ball(chrome, x, -5.2, z, 2.1, 1.7, 2.1, seg=20, ring=10)
    star = mat('StarMetal', '#e8eefc', rough=0.12, metal=1.0)
    for (x, z, nx, nz) in corner_spots(R, B / 2):
        for rot in (0, 90):
            S.ball(star, p3(x, -6.4, z), (1.6 * K, 1.3 * K, 8.8 * K), (0, rot, 0))
        ball(glow('StarCore', '#bcd0ff', 18.0), x, -8.0, z, 2.6, 2.0, 2.6, seg=18, ring=10)
        S.torus(star, p3(x, -5.6, z), 6.0 * K, 0.5 * K, (90, 0, 0))


def frame_deepsea(phase=0):
    R = WORLDS['deepsea']['st_r'] + WORLDS['deepsea']['band'] - 5
    B = 18
    path = outline(R)
    rope = mat('Hemp', '#cdab6c', rough=0.92, sheen=0.4)
    color_noise(rope, '#a8854a', '#e0c488', 30.0, 8.0)
    noise_bump(rope, 90.0, 0.22)
    # the centre line of the rope and its three strands, twisting 3 times to every 40 px of straight edge
    c = outline(R - B / 2, step=1.2, n_arc=40)
    c = [(x, z, nx, nz, s) for (x, z, nx, nz, s) in c]
    pitch = 40.0
    # arcs absorb the difference so the strands close on themselves
    seg_len = [math.hypot(c[(i + 1) % len(c)][0] - c[i][0], c[(i + 1) % len(c)][1] - c[i][1]) for i in range(len(c))]
    straight = sum(l for i, l in enumerate(seg_len) if abs(abs(c[i][2]) - 1) < 1e-6 or abs(abs(c[i][3]) - 1) < 1e-6)
    total = sum(seg_len)
    arc_len = total - straight
    twists = round(straight / pitch + arc_len / pitch)
    arc_pitch = arc_len / max(0.01, twists - straight / pitch)
    ph = [0.0]
    for i in range(len(c) - 1):
        is_straight = abs(abs(c[i][2]) - 1) < 1e-6 or abs(abs(c[i][3]) - 1) < 1e-6
        ph.append(ph[-1] + seg_len[i] / (pitch if is_straight else arc_pitch) * 2 * PI)
    helix, rs = 4.3, 3.8
    for k in range(3):
        pts = []
        for i in range(len(c) + 6):
            ii = i % len(c)
            x, z, nx, nz, s = c[ii]
            a = ph[ii] + (2 * PI * twists if i >= len(c) else 0.0) + 2 * PI * k / 3
            # offset: toward the camera and inward, turning with the phase
            off_in = helix * math.cos(a)
            off_y = helix * math.sin(a)
            pts.append((x - nx * off_in, -(rs + 1.0 + off_y + helix), z - nz * off_in))
        tube(rope, pts, rs, res=6)
    star = mat('Starfish', '#ff7e48', rough=0.5, coat=0.4)
    noise_bump(star, 55.0, 0.5, kind='VORONOI')
    dots = mat('Dots', '#ffd9a6', rough=0.4)
    for ci, (x, z, nx, nz) in enumerate(corner_spots(R, B / 2)):
        base = random.uniform(0, 72)
        for a in range(5):
            ang = math.radians(base + 72 * a)
            dx, dz = math.cos(ang), math.sin(ang)
            ball(star, x + dx * 5.2, -12.0, z + dz * 5.2, 5.4, 1.9, 2.6, rot=(0, -math.degrees(ang), 0), seg=20, ring=10)
            for q in (0.35, 0.62, 0.86):
                ball(dots, x + dx * 9.6 * q, -13.4 + q * 0.5, z + dz * 9.6 * q, 0.75, seg=8, ring=6)
        ball(star, x, -13.2, z, 3.6, 3.0, 3.6, seg=20, ring=10)
        ball(dots, x, -15.0, z, 1.0, seg=8, ring=6)


def frame_emerald(phase=0):
    R = WORLDS['emerald']['st_r'] + WORLDS['emerald']['band'] - 5
    B = 16
    path = outline(R)
    green = mat('Enamel', '#0e7a3b', rough=0.16, coat=1.0, spec=0.6)
    gold = mat('Gold', '#e6b82c', rough=0.2, metal=1.0)
    sweep('base', path, slab(0, B, 4.4, 2.0), green)
    sweep('bead0', path, dome(0, 3.4, 5.9, 10), gold)
    sweep('bead1', path, dome(B - 3.4, B, 5.9, 10), gold)
    leaf = mat('Leaf', '#46d977', rough=0.14, coat=1.0)
    deep = mat('Leaf2', '#1fa653', rough=0.14, coat=1.0)

    def clover(x, z, sc, m, centre):
        for a in (45, 135, 225, 315):
            ang = math.radians(a)
            ux, uz = math.cos(ang), math.sin(ang)
            vx, vz = -uz, ux
            for sgn in (-1, 1):
                ball(m, x + ux * 3.2 * sc + vx * sgn * 1.45 * sc, -6.4, z + uz * 3.2 * sc + vz * sgn * 1.45 * sc, 2.1 * sc, 1.5 * sc, 2.1 * sc, seg=18, ring=10)
            ball(m, x + ux * 1.5 * sc, -6.0, z + uz * 1.5 * sc, 1.6 * sc, 1.2 * sc, 1.6 * sc, seg=14, ring=8)
        ball(centre, x, -7.2, z, 1.35 * sc, 1.0 * sc, 1.35 * sc, seg=14, ring=8)

    for (x, z, tx, tz, nx, nz, j) in ring_positions(R, B, B / 2, 20, 4.6):
        clover(x, z, 0.92, leaf if j % 2 else deep, gold)
    for (x, z, nx, nz) in corner_spots(R, B / 2):
        cyl(green, x, -5.6, z, 9.0, 2.4, 8.4, seg=36)
        sweep_ring = S.torus(gold, p3(x, -6.4, z), 8.6 * K, 0.9 * K, (90, 0, 0))
        clover(x, z, 1.55, gold, mat('Gem', '#18c060', rough=0.05, coat=1.0, emit=0.2))


def frame_blossom(phase=0):
    R = WORLDS['blossom']['st_r'] + WORLDS['blossom']['band'] - 5
    B = 16
    path = outline(R)
    bamboo = mat('Bamboo', '#86b53a', rough=0.34, coat=0.5, spec=0.6)
    t = bamboo.node_tree
    p = t.nodes['Principled BSDF']
    uvn = t.nodes.new('ShaderNodeTexCoord')
    mp = t.nodes.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = (1.2, 40.0, 1.0)
    nz = t.nodes.new('ShaderNodeTexNoise')
    nz.inputs['Scale'].default_value = 5.0
    nz.inputs['Detail'].default_value = 6.0
    ramp = t.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].color = (*srgb('#5f8e22'), 1)
    ramp.color_ramp.elements[1].color = (*srgb('#a6cf56'), 1)
    t.links.new(uvn.outputs['UV'], mp.inputs['Vector'])
    t.links.new(mp.outputs['Vector'], nz.inputs['Vector'])
    t.links.new(nz.outputs['Fac'], ramp.inputs['Fac'])
    t.links.new(ramp.outputs['Color'], p.inputs['Base Color'])
    sweep('cane', path, dome(0, B, 7.4, 16), bamboo, uv=(0.02, 0.12))
    node = mat('Node', '#6f9c2a', rough=0.4, coat=0.4)
    cord = mat('Cord', '#4a2c18', rough=0.8)
    for (x, z, tx, tz, nx, nz, j) in ring_positions(R, B, B / 2, 40, 3.0, offset=0.0):
        rot = facing_rot(nx, nz)
        ball(node, x, -2.8, z, 1.7 if rot == 0 else B / 2 + 0.6, 1.0, B / 2 + 0.6 if rot == 0 else 1.7, seg=20, ring=10)
        ball(cord, x - (1.9 if rot == 0 else 0), -3.1, z - (0 if rot == 0 else 1.9), 0.9 if rot == 0 else B / 2 + 0.7, 0.9, B / 2 + 0.7 if rot == 0 else 0.9, seg=14, ring=8)
        ball(cord, x + (1.9 if rot == 0 else 0), -3.1, z + (0 if rot == 0 else 1.9), 0.9 if rot == 0 else B / 2 + 0.7, 0.9, B / 2 + 0.7 if rot == 0 else 0.9, seg=14, ring=8)
    petal = mat('Petal', '#ffb7d0', rough=0.5, sheen=1.0)
    petal2 = mat('Petal2', '#ff8fb6', rough=0.5, sheen=1.0)
    eye = mat('Eye', '#f6c13a', rough=0.5)
    stam = mat('Stamen', '#e0446f', rough=0.5)

    def blossom(x, z, sc, rot0, y0=-8.0, m=petal):
        for a in range(5):
            ang = math.radians(rot0 + 72 * a)
            dx, dz = math.cos(ang), math.sin(ang)
            ball(m, x + dx * 2.7 * sc, y0, z + dz * 2.7 * sc, 3.2 * sc, 0.8 * sc, 2.5 * sc, rot=(0, -math.degrees(ang), 0), seg=20, ring=10)
        ball(eye, x, y0 - 1.0 * sc, z, 1.15 * sc, 0.7 * sc, 1.15 * sc, seg=12, ring=8)
        for a in range(7):
            ang = math.radians(rot0 + 51 * a)
            ball(stam, x + math.cos(ang) * 1.9 * sc, y0 - 1.4 * sc, z + math.sin(ang) * 1.9 * sc, 0.38 * sc, seg=8, ring=6)

    for (x, z, tx, tz, nx, nz, j) in ring_positions(R, B, B / 2, 40, 5.0, offset=0.0):
        pass
    # a blossom half way between the nodes
    for (x, z, tx, tz, nx, nz, j) in ring_positions(R, B, B / 2, 40, 5.0, offset=0.5):
        blossom(x, z, 0.95, random.uniform(0, 72), m=petal if j % 2 else petal2)
    for ci, (x, z, nx, nz) in enumerate(corner_spots(R, B / 2)):
        blossom(x, z, 1.7, 20 + ci * 31, y0=-8.4)


def frame_forge(phase=0):
    R = WORLDS['forge']['st_r'] + WORLDS['forge']['band'] - 5
    B = 18
    path = outline(R)
    iron = mat('Iron', '#6c6a76', rough=0.42, metal=1.0)
    noise_bump(iron, 10.0, 0.3, kind='VORONOI')
    dark = mat('IronDark', '#3a3842', rough=0.5, metal=0.9)
    sweep('plate-out', path, slab(0, 11.6, 5.8, 2.0), iron)
    sweep('plate-in', path, slab(15.4, B, 5.8, 1.6), iron)
    sweep('trough', path, slab(11.0, 16.0, 2.6, 0.6), dark)
    lava = mat('Lava', '#ff6a12', rough=0.4, emit=0.0)
    t = lava.node_tree
    p = t.nodes['Principled BSDF']
    nz = t.nodes.new('ShaderNodeTexNoise')
    nz.inputs['Scale'].default_value = 45.0
    nz.inputs['Detail'].default_value = 6.0
    tc = t.nodes.new('ShaderNodeTexCoord')
    t.links.new(tc.outputs['Object'], nz.inputs['Vector'])
    ramp = t.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].color = (0.7, 0.07, 0.0, 1)
    ramp.color_ramp.elements[1].color = (1.0, 0.62, 0.12, 1)
    t.links.new(nz.outputs['Fac'], ramp.inputs['Fac'])
    t.links.new(ramp.outputs['Color'], p.inputs['Emission Color'])
    p.inputs['Emission Strength'].default_value = 1.25
    p.inputs['Base Color'].default_value = (0.05, 0.01, 0.0, 1)
    sweep('lava', path, slab(11.8, 15.2, 3.4, 0.8), lava)
    bolt = mat('Bolt', '#55535e', rough=0.4, metal=1.0)
    for (x, z, tx, tz, nx, nz, j) in ring_positions(R, B, 5.8, 20, 3.8):
        S.cyl(bolt, p3(x, -7.4, z), 3.4 * K, 2.8 * K, (90, 0, 0), 3.1 * K, 6)
        ball(bolt, x, -8.8, z, 1.5, 0.7, 1.5, seg=12, ring=6)
    ember = glow('Ember', '#ff6a14', 2.4)
    for (x, z, nx, nz) in corner_spots(R, B / 2):
        cyl(iron, x, -6.8, z, 9.0, 3.0, 8.4, seg=12)
        cyl(dark, x, -8.6, z, 5.6, 2.2, 5.2, seg=24)
        ball(ember, x, -10.0, z, 3.0, 1.9, 3.0, seg=20, ring=10)
        for a in range(6):
            ang = 2 * PI * a / 6
            S.cyl(bolt, p3(x + 7.0 * math.cos(ang), -8.4, z + 7.0 * math.sin(ang)), 1.5 * K, 2.0 * K, (90, 0, 0), 1.3 * K, 6)


WORLD_FN = {'vegas': frame_vegas, 'neon': frame_neon, 'royal': frame_royal, 'saloon': frame_saloon, 'cosmos': frame_cosmos,
            'deepsea': frame_deepsea, 'emerald': frame_emerald, 'blossom': frame_blossom, 'forge': frame_forge}


def render(name, fn, phase=0):
    sc = setup()
    fn(phase)
    sc.render.filepath = os.path.join(OUT, name + '.png')
    os.makedirs(OUT, exist_ok=True)
    bpy.ops.render.render(write_still=True)
    print('rendered', name)


if __name__ == '__main__':
    keys = ONLY or list(WORLD_FN)
    for key in keys:
        base = key.split('-')[0]
        render(key, WORLD_FN[base], 1 if key.endswith('-b') else 0)
