# The ornaments over each slot's win word (art lane, 2026-12-14): three modeled props per world, rendered on a transparent background.
# They replace the flat SVG sketches in css/slotwin.css, the way Gumdrop Falls' win screen carries rendered sweets and gold stars.
#   vegas gold coins with a red seven | neon glowing rings | royal a jewelled crown | saloon sheriff stars | cosmos a ringed planet and sparkles
#   deepsea a pearl between two starfish | emerald clover | blossom cherry blossoms | forge flames | gem cut gems | vault gold bars | girls hearts
# Original work, built here from primitives and rendered with Cycles.
#
#   blender -b --python tools/assets/slot-ornaments.py -- <out dir> [--only vegas,...] [--samples 96]
# tools/assets/slot-ornaments-finish.py writes the web copies (assets/slotscenes/orn-<key>-660.webp).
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
mat, glow, ball, cyl, torus, lathe, tube, box, rock, put, srgb, noise_bump, color_noise, light = (
    S.mat, S.glow, S.ball, S.cyl, S.torus, S.lathe, S.tube, S.box, S.rock, S.put, S.srgb, S.noise_bump, S.color_noise, S.light)
PI = math.pi
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []


def arg(name, default):
    return argv[argv.index(name) + 1] if name in argv else default


OUT = os.path.abspath(argv[0] if argv and not argv[0].startswith('--') else 'slot-ornaments-raw')
ONLY = [s for s in arg('--only', '').split(',') if s]
SAMPLES = int(arg('--samples', 96))
RW, RH = 660, 236


def setup():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    cy = sc.cycles
    cy.device = 'CPU'
    cy.samples = SAMPLES
    cy.use_adaptive_sampling = True
    cy.adaptive_threshold = 0.01
    cy.max_bounces = 6
    cy.use_denoising = False
    cy.caustics_reflective = False
    cy.caustics_refractive = False
    cy.sample_clamp_indirect = 3.0
    sc.render.film_transparent = True
    sc.render.resolution_x = RW
    sc.render.resolution_y = RH
    sc.render.resolution_percentage = 100
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    sc.view_settings.view_transform = 'Standard'
    cd = bpy.data.cameras.new('Cam')
    cd.type = 'ORTHO'
    cd.ortho_scale = 7.7
    cam = bpy.data.objects.new('Cam', cd)
    cam.location = (0, -10, 1.6)
    S.look_at(cam, (0, 0, 0.85))
    sc.collection.objects.link(cam)
    sc.camera = cam
    w = bpy.data.worlds.new('W')
    w.use_nodes = True
    w.node_tree.nodes['Background'].inputs['Color'].default_value = (0.9, 0.86, 1.0, 1.0)
    w.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.25
    sc.world = w
    light('AREA', (-3.6, -5.0, 5.2), 560, '#fff8f0', 3.6, target=(0, 0, 0.5))
    light('AREA', (4.6, -4.4, 0.6), 90, '#f4eaff', 5.0, target=(0, 0, 0.5))
    light('AREA', (3.0, 4.6, 4.2), 520, '#ffe0f0', 3.2, target=(0, 0, 0.5))
    light('AREA', (-2.2, -6.0, 3.4), 300, '#ffffff', 0.9, target=(0, 0, 0.5))
    random.seed(3)
    return sc


def trio(build, centre=1.0, side=0.62, dx=2.05, dz=-0.4):
    """Three of the same prop, the middle one larger and raised (the shape the CSS laid out before)."""
    build(0.0, 0.0, centre)
    build(-dx, dz, side)
    build(dx, dz, side)


def polygon_prop(points, thick, m, bevel=0.03, sub=1):
    """An outline (a list of x, z points) pushed out into a solid with rounded edges."""
    bm = bmesh.new()
    vs = [bm.verts.new((x, 0, z)) for x, z in points]
    bm.faces.new(vs)
    me = bpy.data.meshes.new('poly')
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new('poly', me)
    bpy.context.scene.collection.objects.link(o)
    sol = o.modifiers.new('S', 'SOLIDIFY')
    sol.thickness = thick
    sol.offset = 0
    b = o.modifiers.new('B', 'BEVEL')
    b.width = bevel
    b.segments = 4
    if sub:
        s = o.modifiers.new('Sub', 'SUBSURF')
        s.levels = sub
        s.render_levels = sub
    for p in me.polygons:
        p.use_smooth = True
    o.data.materials.append(m)
    return o


def heart_points(n=48):
    pts = []
    for i in range(n):
        t = 2 * PI * i / n
        x = 16 * math.sin(t) ** 3
        z = 13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)
        pts.append((x / 17.0, z / 17.0 + 0.05))
    return pts


def star_points(k, r_out, r_in, rot=PI / 2):
    pts = []
    for i in range(2 * k):
        a = rot + PI * i / k
        r = r_out if i % 2 == 0 else r_in
        pts.append((math.cos(a) * r, math.sin(a) * r))
    return pts


def moved(o, x, z, s, rot=None):
    o.location = (x, o.location.y, z)
    return o


# ---- the props -----------------------------------------------------------------------------------
def o_vegas():
    gold = mat('Gold', '#f2b524', rough=0.2, metal=1.0)
    red = mat('Red', '#c8101e', rough=0.25, coat=1.0)

    def coin(x, z, s):
        c = cyl(gold, (x, 0, z + 0.55 * s), 0.8 * s, 0.16 * s, rot=(90, 0, 0), seg=64)
        b = c.modifiers.new('B', 'BEVEL')
        b.width = 0.03 * s
        b.segments = 3
        torus(gold, (x, -0.09 * s, z + 0.55 * s), 0.63 * s, 0.03 * s, rot=(90, 0, 0), seg=64, mseg=8)
        return c
    coin(-2.1, -0.25, 0.62)
    coin(2.1, -0.25, 0.62)
    coin(0.0, 0.0, 1.0)
    bpy.ops.object.text_add()
    t = bpy.context.object
    t.data.body = '7'
    t.data.extrude = 0.05
    t.data.size = 0.95
    t.data.align_x = 'CENTER'
    t.data.align_y = 'CENTER'
    t.data.materials.append(red)
    t.location = (0, -0.16, 0.6)
    t.rotation_euler = (math.radians(90), 0, 0)


def o_neon():
    for x, z, r, c, e in ((-2.1, 0.0, 0.55, '#ff2bd6', 14), (2.1, 0.0, 0.55, '#ff2bd6', 14), (0.0, 0.35, 0.95, '#18f0ff', 16)):
        torus(glow('Neon', c, e), (x, 0, z + r), r, 0.1, rot=(90, 0, 0), seg=72, mseg=16)
        torus(S.haze('Halo', c, 0.1, 5), (x, 0.02, z + r), r, 0.2, rot=(90, 0, 0), seg=72, mseg=16)
        torus(mat('Tube', '#ffffff', rough=0.2, emit=3), (x, -0.02, z + r), r, 0.04, rot=(90, 0, 0), seg=72, mseg=8)


def o_royal():
    gold = mat('Gold', '#eab32a', rough=0.16, metal=1.0)
    velvet = mat('Velvet', '#a30f2a', rough=0.7, sheen=1.0)
    gems = [mat('Ruby', '#e8143c', rough=0.02, coat=1.0), mat('Sapphire', '#1f5cff', rough=0.02, coat=1.0), mat('Emerald', '#12c060', rough=0.02, coat=1.0)]
    # a crown seen from the front: five points on a band, a jewel on each point, jewels along the band, a velvet cap showing between the points
    ball(velvet, (0, 0.1, 1.05), (1.25, 0.35, 0.5))
    polygon_prop([(-1.55, 0.35), (-1.65, 1.55), (-0.85, 1.0), (-0.45, 1.75), (0.0, 1.05), (0.45, 1.75), (0.85, 1.0), (1.65, 1.55), (1.55, 0.35)], 0.42, gold, 0.05, 1)
    box(gold, (0, 0, 0.3), (3.3, 0.5, 0.42), bevel=0.08)
    for x, z, c in ((-1.65, 1.6, 0), (-0.45, 1.82, 1), (0.45, 1.82, 1), (1.65, 1.6, 0), (0.0, 1.12, 2)):
        ball(gold, (x, 0, z), (0.2, 0.2, 0.2))
        ball(gems[c], (x, -0.12, z), (0.14, 0.14, 0.14))
    for k, x in enumerate((-1.2, -0.6, 0.0, 0.6, 1.2)):
        ball(gems[k % 3], (x, -0.28, 0.3), (0.17, 0.1, 0.17))
    for x in (-0.9, -0.3, 0.3, 0.9):
        ball(mat('Pearl', '#fff6ea', rough=0.1, coat=1.0), (x, -0.27, 0.5), (0.07, 0.05, 0.07))


def o_saloon():
    gold = mat('Brass', '#e0a828', rough=0.22, metal=1.0)

    def badge(x, z, s):
        o = polygon_prop(star_points(5, 1.0 * s, 0.46 * s), 0.16 * s, gold, 0.03 * s, 1)
        o.location = (x, 0, z + 0.7 * s)
        for k in range(5):
            a = PI / 2 + 2 * PI * k / 5
            ball(gold, (x + math.cos(a) * 1.0 * s, -0.06, z + 0.7 * s + math.sin(a) * 1.0 * s), (0.11 * s, 0.11 * s, 0.11 * s))
        ball(mat('Pin', '#fff2b0', rough=0.2, metal=1.0), (x, -0.12 * s, z + 0.7 * s), (0.16 * s, 0.05, 0.16 * s))
    trio(badge)


def o_cosmos():
    pl = mat('Planet', '#e0a060', rough=0.6)
    S.ramp_z(pl, [(0.0, '#7a3a2a'), (0.25, '#e8a868'), (0.45, '#f6d8a0'), (0.65, '#c8703a'), (0.85, '#f0c488'), (1.0, '#8a4a2a')], -1, 1)
    ball(pl, (0, 0, 1.05), (0.72, 0.72, 0.72), seg=64, ring=32)
    for r, w, c in ((1.2, 0.13, '#e8d4b0'), (1.5, 0.07, '#c8a878')):
        torus(mat('Ring', c, rough=0.5), (0, 0, 1.05), r, w, rot=(80, 0, -12), scale=(1, 1, 0.1), seg=96, mseg=10)
    sparkle = glow('Spark', '#ffffff', 10)
    for x, z, s in ((-2.35, 1.0, 0.9), (2.35, 0.8, 0.7), (-1.55, 2.0, 0.4), (1.7, 2.05, 0.45), (0.0, 2.5, 0.3)):
        o = polygon_prop(star_points(4, 1.0 * s, 0.17 * s), 0.05 * s, sparkle, 0.005, 0)
        o.location = (x, 0, z)
        ball(sparkle, (x, -0.04, z), (0.14 * s, 0.05, 0.14 * s), seg=12, ring=8)


def o_deepsea():
    pearl = mat('Pearl', '#fbf6ff', rough=0.12, coat=1.0, sheen=0.5)
    ball(pearl, (0, 0, 1.0), (0.72, 0.72, 0.72), seg=64, ring=32)
    ball(S.mat('Gleam', '#ffffff', rough=0.0, emit=0.6), (-0.26, -0.55, 1.3), (0.14, 0.05, 0.09), seg=16, ring=8)
    star = mat('Starfish', '#ff7a3c', rough=0.55, coat=0.3)
    noise_bump(star, 60.0, 0.7, kind='VORONOI')
    for x, z, s, a in ((-2.1, 0.0, 0.75, 14), (2.1, 0.0, 0.75, -20)):
        o = polygon_prop(star_points(5, 1.0 * s, 0.4 * s), 0.3 * s, star, 0.08 * s, 2)
        o.location = (x, 0, z + 0.7 * s)
        o.rotation_euler = (0, math.radians(a) * 0, math.radians(a))
        o.rotation_euler = (0, 0, 0)
        for k in range(5):
            ang = PI / 2 + 2 * PI * k / 5
            for q in (0.4, 0.7):
                ball(mat('Dot', '#ffd2a0', rough=0.5), (x + math.cos(ang) * q * s, -0.2 * s, z + 0.7 * s + math.sin(ang) * q * s), (0.06 * s, 0.06 * s, 0.06 * s), seg=10, ring=6)
    # tiny bubbles
    gl = mat('Bub', '#e8ffff', rough=0.0, trans=1.0, ior=1.1)
    for x, z, r in ((-1.0, 1.7, 0.16), (1.1, 1.5, 0.12), (1.5, 2.0, 0.08), (-1.4, 1.1, 0.07)):
        ball(gl, (x, -0.3, z), (r, r, r), seg=20, ring=12)


def o_emerald():
    leaf = mat('Leaf', '#22a652', rough=0.3, coat=0.8)
    stem = mat('Stem', '#177a3a', rough=0.4)

    def clover(x, z, s):
        for k in range(3):
            a = 90 + 120 * k
            pts = [(px * 0.62 * s, pz * 0.62 * s) for px, pz in heart_points()]
            o = polygon_prop([(px, pz + 0.55 * s) for px, pz in pts], 0.14 * s, leaf, 0.03 * s, 1)
            o.rotation_euler = (0, math.radians(a - 90) * -1, 0)
            o.location = (x, 0, z + 0.85 * s)
            # rotate the heart about the clover's centre
            c = Vector((x, 0, z + 0.85 * s))
            o.matrix_world = o.matrix_world
        tube(stem, [(x, 0, z + 0.85 * s), (x + 0.1 * s, 0, z + 0.4 * s), (x + 0.3 * s, 0, z)], 0.04 * s)
    # three leaves round a point: heart tips toward the centre
    def clover3(x, z, s):
        cz = z + 0.95 * s
        for k in range(3):
            a = math.radians(90 + 120 * k)
            pts = [(px * 0.62 * s, pz * 0.62 * s) for px, pz in heart_points()]
            # a heart points down (tip at -z): turn it so the tip is at the centre and the lobes face outward
            ang = a - math.radians(90) + PI
            rot = [(px * math.cos(ang) - pz * math.sin(ang), px * math.sin(ang) + pz * math.cos(ang)) for px, pz in pts]
            off = (math.cos(a) * 0.3 * s, math.sin(a) * 0.3 * s)
            o = polygon_prop([(px + off[0] + x, pz + off[1] + cz) for px, pz in rot], 0.14 * s, leaf, 0.03 * s, 1)
        tube(stem, [(x, 0, cz), (x + 0.08 * s, 0, cz - 0.5 * s), (x + 0.25 * s, 0, cz - 0.95 * s)], 0.04 * s)
        ball(mat('Dew', '#d8ffe0', rough=0.05, trans=0.6), (x - 0.2 * s, -0.12, cz + 0.3 * s), (0.07 * s, 0.05, 0.07 * s), seg=12, ring=8)
    trio(lambda x, z, s: clover3(x, z, s), centre=1.0, side=0.68)


def o_blossom():
    pet = mat('Petal', '#ffb8cf', rough=0.5, sheen=0.5)
    pet2 = mat('Petal2', '#ffe0ea', rough=0.5, sheen=0.5)
    cen = mat('Cen', '#ffcf3a', rough=0.4)

    def flower(x, z, s):
        cz = z + 0.9 * s
        for k in range(5):
            a = PI / 2 + 2 * PI * k / 5
            # a petal: an egg with a notch at the tip
            raw = []
            for i in range(40):
                t = 2 * PI * i / 40
                rx, rz = 0.36 * math.sin(t), 0.55 * (1 - math.cos(t)) * 0.9
                if abs(math.sin(t)) < 0.18 and math.cos(t) < -0.5:
                    rz += 0.07
                raw.append((rx, rz))
            pts = [(px * math.cos(a - PI / 2) - pz * math.sin(a - PI / 2), px * math.sin(a - PI / 2) + pz * math.cos(a - PI / 2)) for px, pz in raw]
            o = polygon_prop([(x + px * s * 1.25, cz + pz * s * 1.25) for px, pz in pts], 0.08 * s, pet if k % 2 else pet2, 0.025 * s, 1)
        for k in range(10):
            a = 2 * PI * k / 10
            ball(cen, (x + math.cos(a) * 0.17 * s, -0.12, cz + math.sin(a) * 0.17 * s), (0.04 * s, 0.04 * s, 0.04 * s), seg=8, ring=6)
        ball(cen, (x, -0.1, cz), (0.07 * s, 0.05 * s, 0.07 * s), seg=12, ring=8)
    trio(flower, centre=1.0, side=0.66)


def o_forge():
    def flame(x, z, s):
        m = mat('Fire', '#ff7a1a', rough=1.0, emit=6)
        S.ramp_z(m, [(0.0, '#b01c00'), (0.45, '#ff5a0a'), (0.8, '#ff9a1a'), (1.0, '#ffd04a')], 0.0, 2.0, emit=2.4)
        prof = [(0.0, 0.0), (0.45, 0.15), (0.62, 0.55), (0.5, 1.0), (0.3, 1.4), (0.12, 1.85), (0.0, 2.1)]
        o = lathe(m, prof, (x, 0, z), (s, s * 0.7, s * 1.0), subdiv=2)
        tx = bpy.data.textures.new('fl', 'CLOUDS')
        tx.noise_scale = 0.5
        d = o.modifiers.new('D', 'DISPLACE')
        d.texture = tx
        d.strength = 0.22
        inner = mat('Core', '#ffd060', rough=1.0, emit=3.5)
        lathe(inner, [(0.0, 0.1), (0.2, 0.2), (0.26, 0.5), (0.14, 0.95), (0.0, 1.2)], (x, -0.12, z), (s, s * 0.6, s))
    trio(flame, centre=1.05, side=0.7, dz=0.0)
    for k in range(10):
        ball(glow('Ember', '#ffb040', 40), (random.uniform(-2.6, 2.6), -0.2, random.uniform(0.2, 2.6)), (0.04, 0.04, 0.04), seg=8, ring=6)


def o_gem():
    glass = mat('Amethyst', '#9a3cff', rough=0.02, coat=1.0, trans=0.7, ior=1.7)

    def gem(x, z, s):
        prof = [(0.0, 0.0), (0.38, 0.5), (0.95, 0.9), (0.8, 1.25), (0.5, 1.4), (0.0, 1.4)]
        o = lathe(glass, prof, (x, 0, z), (s, s, s), rot=(math.radians(-90) * 0, 0, 0), steps=8, subdiv=0)
        for p in o.data.polygons:
            p.use_smooth = False
        o.rotation_euler = (math.radians(75), 0, math.radians(22))
        o.location = (x, 0, z + 0.8 * s)
        sh = mat('Glint', '#ffffff', rough=0.0, emit=2.0)
        ball(sh, (x - 0.25 * s, -0.5 * s, z + 1.35 * s), (0.11 * s, 0.03, 0.06 * s), seg=12, ring=8)
    trio(gem, centre=1.0, side=0.68)


def o_vault():
    gold = mat('Gold', '#f2b524', rough=0.2, metal=1.0)
    stamp = mat('Stamp', '#b9801a', rough=0.35, metal=1.0)

    def bar(x, z, sx=1.0, sz=1.0):
        c = cyl(gold, (x, 0, z + 0.3), 1.0, 0.6, r2=0.78, seg=4, rot=(0, 0, 45), scale=(sx * 1.0, sx * 0.62, sz))
        b = c.modifiers.new('B', 'BEVEL')
        b.width = 0.04
        b.segments = 3
        box(stamp, (x, -0.35 * sx * 0.62 - 0.01, z + 0.34), (0.8 * sx, 0.02, 0.26 * sz), bevel=0.01)
    for i in range(4):
        bar(-1.5 + i * 1.0, 0.0)
    for i in range(3):
        bar(-1.0 + i * 1.0, 0.62)
    for i in range(2):
        bar(-0.5 + i * 1.0, 1.24)


def o_girls():
    rose = mat('Rose', '#ff7aa5', rough=0.12, coat=1.0, sheen=0.4)
    pale = mat('Pale', '#ffc0d4', rough=0.12, coat=1.0)

    def heart(x, z, s):
        o = polygon_prop([(px * 1.1 * s + x, pz * 1.1 * s + z + 0.95 * s) for px, pz in heart_points()], 0.55 * s, rose if s > 0.9 else pale, 0.12 * s, 2)
        ball(mat('Gleam', '#ffffff', rough=0.0, emit=1.4), (x - 0.38 * s, -0.36 * s, z + 1.45 * s), (0.2 * s, 0.05, 0.1 * s), seg=16, ring=8)
    trio(heart, centre=1.0, side=0.66)


ORN = {'vegas': o_vegas, 'neon': o_neon, 'royal': o_royal, 'saloon': o_saloon, 'cosmos': o_cosmos, 'deepsea': o_deepsea, 'emerald': o_emerald,
       'blossom': o_blossom, 'forge': o_forge, 'gem': o_gem, 'vault': o_vault, 'girls': o_girls}

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for key, build in ORN.items():
        if ONLY and key not in ONLY:
            continue
        setup()
        build()
        bpy.context.scene.render.filepath = os.path.join(OUT, key + '.png')
        bpy.ops.render.render(write_still=True)
        print('rendered', key, flush=True)
