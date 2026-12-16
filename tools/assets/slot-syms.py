# The small slots' reel symbols, one set per world (art lane, 2026-12-14; the owner: "don't make them all candy themes ... diversity is key").
# The games draw the same six pictures in every world (a cherry, a bell, gold bars, a seven, a star, a crown; Lucky Five adds a grape, a lemon and a gem).
# The pictures stay what the games and their pay rules call them, and each world makes them of its own material, so a cherry is red lacquer in the casino,
# a glass bead with a lit edge in the neon world, ruby glass in the palace, glazed clay in the saloon, coral under the sea:
#   vegas     red enamel, polished brass, ruby jewels
#   neon      dark glass with an edge of neon light, glowing rims
#   royal     ruby glass, gilt, marble and sapphire
#   saloon    glazed clay, worn brass, a tin sheriff star, painted wood
#   cosmos    titanium, navy glass, a star that shines, red glass lit blue at its edge
#   deepsea   coral, verdigris, pirate gold, pearl, a starfish
#   emerald   wine-red glass, gold, jade, amethyst grapes, an emerald-cut gem
#   blossom   pink porcelain, rose gold, red lacquer
# Each symbol is modeled once (primitives, a lathe, extruded outlines with inset panels) and takes its world's materials. Units: one unit is 1 CSS pixel * 0.01;
# the picture box is 120 px (the cell shows it at 72%), drawn at 4 samples a pixel here and shrunk to 240 px by the finisher.
# Original work, built here from primitives and rendered with Cycles.
#
#   blender -b --python tools/assets/slot-syms.py -- <out dir> [--only vegas,neon,...] [--syms cherry,bell,...] [--samples 96]
# tools/assets/slot-syms-finish.py writes the web copies (assets/slotscenes/sym-<world>-<symbol>.webp).
import importlib.util
import math
import os

import bmesh
import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('slot_frames', os.path.join(HERE, 'slot-frames.py'))
F = importlib.util.module_from_spec(spec)
spec.loader.exec_module(F)
S = F.S
mat, glow, srgb, noise_bump, color_noise = S.mat, S.glow, S.srgb, S.noise_bump, S.color_noise
PI = math.pi
K = F.K
F.H = 60.0
F.SCALE = 4
F.RES = int(2 * F.H * F.SCALE)

CORE = ['cherry', 'bell', 'bar', 'seven', 'star', 'crown']
EXTRA = {'emerald': ['grape', 'lemon', 'diamond']}


# ---------------------------------------------------------------------------------------------
# materials
# ---------------------------------------------------------------------------------------------
def gloss(color, rough=0.12, coat=1.0, spec=0.6, sheen=0.0):
    return mat('Gloss', color, rough=rough, coat=coat, spec=spec, sheen=sheen)


def metal(color, rough=0.22, bump=0.0):
    m = mat('Metal', color, rough=rough, metal=1.0)
    if bump:
        noise_bump(m, 38.0, bump)
    return m


def rough_stuff(color, rough=0.55, bump=0.3, scale=18.0):
    m = mat('Rough', color, rough=rough)
    noise_bump(m, scale, bump, kind='VORONOI')
    return m


def jewel(color):
    return mat('Jewel', color, rough=0.04, trans=0.5, ior=1.55, coat=1.0, spec=0.8, emit=0.7)


def edge(base, color, strength, rough=0.1):
    """Dark glass whose edge gives off light (a lit rim without a flat glow): the emission follows how steeply the surface turns away."""
    m = mat('Edge', base, rough=rough, coat=1.0, spec=0.7)
    t = m.node_tree
    p = t.nodes['Principled BSDF']
    lw = t.nodes.new('ShaderNodeLayerWeight')
    lw.inputs['Blend'].default_value = 0.35
    ramp = t.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].position = 0.35
    ramp.color_ramp.elements[0].color = (0, 0, 0, 1)
    ramp.color_ramp.elements[1].position = 1.0
    ramp.color_ramp.elements[1].color = (*srgb(color), 1)
    t.links.new(lw.outputs['Facing'], ramp.inputs['Fac'])
    t.links.new(ramp.outputs['Color'], p.inputs['Emission Color'])
    p.inputs['Emission Strength'].default_value = strength
    return m


def marble(a, b):
    m = mat('Marble', a, rough=0.1, coat=1.0, spec=0.7)
    t = m.node_tree
    p = t.nodes['Principled BSDF']
    tc = t.nodes.new('ShaderNodeTexCoord')
    nz = t.nodes.new('ShaderNodeTexNoise')
    nz.inputs['Scale'].default_value = 2.4
    nz.inputs['Detail'].default_value = 8.0
    nz.inputs['Distortion'].default_value = 1.1
    ramp = t.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].position = 0.46
    ramp.color_ramp.elements[0].color = (*srgb(a), 1)
    ramp.color_ramp.elements[1].position = 0.56
    ramp.color_ramp.elements[1].color = (*srgb(b), 1)
    t.links.new(tc.outputs['Generated'], nz.inputs['Vector'])
    t.links.new(nz.outputs['Fac'], ramp.inputs['Fac'])
    t.links.new(ramp.outputs['Color'], p.inputs['Base Color'])
    return m


def styles():
    """Each world's materials: fruit, stem, leaf, bell, lip (the bell's rim), clap, ingot, rim (outline of the 7, star and crown), f7, fstar, fcrown, gem; Lucky Five's extras."""
    gold = '#f2b92c'
    return {
        'vegas': dict(fruit=gloss('#d4121f'), stem=gloss('#5b8f2a', 0.4, 0), leaf=gloss('#34a03a'), bell=metal(gold), lip=metal(gold), clap=metal(gold), ingot=metal(gold),
                      rim=metal(gold), f7=gloss('#c8101c'), fstar=gloss('#d4121f'), fcrown=gloss('#6a1fa0'), gem=jewel('#ff2f4a')),
        'neon': dict(fruit=edge('#26083f', '#ff3cd8', 3.6), stem=glow('Stem', '#27ffb0', 4.0), leaf=glow('Leaf', '#27ffb0', 3.0),
                     bell=edge('#0e1440', '#00e5ff', 3.6), lip=glow('Lip', '#00e5ff', 4.0), clap=glow('Clap', '#ff3cd8', 4.0),
                     ingot=edge('#10143a', '#00e5ff', 3.4), rim=glow('Rim', '#00e5ff', 4.0), rim_star=glow('RimS', '#ff3cd8', 4.0), rim_crown=glow('RimC', '#ffc83a', 4.0),
                     f7=gloss('#1b0f55'), fstar=gloss('#1b0f55'), fcrown=gloss('#1b0f55'), gem=glow('Gem', '#ff3cd8', 5.0)),
        'royal': dict(fruit=jewel('#c4001f'), stem=metal('#dca52a'), leaf=gloss('#1c7a46'), bell=metal('#dca52a', 0.2), lip=metal('#dca52a', 0.2), clap=jewel('#2a5cff'),
                      ingot=metal('#e2ae33', 0.2), rim=metal('#dca52a', 0.2), f7=marble('#8a1632', '#b8405a'), fstar=gloss('#1b3aa6'), fcrown=gloss('#5a1678', 0.3, 0.6, sheen=1.0),
                      gem=jewel('#e0183c')),
        'saloon': dict(fruit=gloss('#b02a1e', 0.3, 0.5), stem=rough_stuff('#5a3a1c', 0.7, 0.2), leaf=gloss('#5f7a2e', 0.5, 0), bell=metal('#b8862b', 0.38, 0.25), lip=metal('#8a6420', 0.4, 0.2),
                       clap=metal('#6d4a1a', 0.45), ingot=metal('#c79a2c', 0.34, 0.2), rim=rough_stuff('#4a2e12', 0.65, 0.18), rim_star=metal('#c9ccd2', 0.3, 0.12),
                       f7=gloss('#a6321e', 0.4, 0.4), fstar=metal('#d6d9de', 0.26, 0.1), fcrown=metal('#b8862b', 0.36, 0.2), gem=gloss('#d4a017', 0.2, 1.0)),
        'cosmos': dict(fruit=edge('#7a0a1a', '#6aa8ff', 2.4), stem=metal('#aab6d8', 0.2), leaf=glow('Leaf', '#6aa8ff', 2.0), bell=metal('#aab6d8', 0.18), lip=metal('#dfe7ff', 0.15),
                       clap=jewel('#6ab4ff'), ingot=metal('#6f7fb0', 0.2, 0.1), rim=metal('#aab6d8', 0.18), f7=edge('#2c4ad0', '#9ad1ff', 2.6, 0.08), fstar=glow('Star', '#9ad1ff', 3.2),
                       rim_star=metal('#dfe7ff', 0.16), fcrown=edge('#2c4ad0', '#9ad1ff', 2.6, 0.08), gem=jewel('#6ab4ff')),
        'deepsea': dict(fruit=rough_stuff('#ff5a4a', 0.5, 0.35, 22.0), stem=gloss('#2f7f6a', 0.45, 0), leaf=gloss('#2aa96a', 0.4, 0), bell=metal('#4f9a8f', 0.42, 0.5), lip=metal('#3a7a70', 0.45, 0.4),
                        clap=gloss('#fff6ee', 0.15, 1.0, sheen=1.0), ingot=metal('#d9a82e', 0.3, 0.5), rim=metal('#0f8f98', 0.3, 0.15), rim_star=rough_stuff('#e8702a', 0.6, 0.4, 16.0),
                        f7=gloss('#f4e8f0', 0.1, 1.0, sheen=1.0), fstar=rough_stuff('#ff8a3a', 0.6, 0.5, 14.0), fcrown=rough_stuff('#ff8fa8', 0.5, 0.35, 20.0),
                        gem=gloss('#fff6ee', 0.08, 1.0, sheen=1.0)),
        'emerald': dict(fruit=jewel('#9c1020'), stem=metal('#e8c23a'), leaf=gloss('#1fa05a'), bell=metal('#e8c23a', 0.2), lip=metal('#e8c23a', 0.2), clap=jewel('#25d27a'),
                        ingot=metal('#e8c23a', 0.22), rim=metal('#e8c23a', 0.2), f7=color_noise(gloss('#1f9a5a'), '#17804a', '#2fb86e', 5.0), fstar=gloss('#177a44'), fcrown=gloss('#177a44'),
                        gem=jewel('#25d27a'), grape=gloss('#5a1fa0', 0.1, 1.0), lemon=gloss('#f4d21a', 0.28, 0.6), diamond=jewel('#3df0a0')),
        'blossom': dict(fruit=gloss('#e8244f'), stem=rough_stuff('#7a5a3a', 0.6, 0.2), leaf=gloss('#ff9ab8', 0.3, 0.6), bell=gloss('#ffd7e4', 0.06, 1.0, 0.8), lip=metal('#e3a08c', 0.2),
                        clap=metal('#e3a08c', 0.2), ingot=metal('#e3a08c', 0.22), rim=metal('#e3a08c', 0.2), f7=gloss('#e8467c', 0.06, 1.0, 0.8), fstar=gloss('#ff86aa', 0.06, 1.0, 0.8),
                        fcrown=gloss('#ff9ec0', 0.06, 1.0, 0.8), gem=jewel('#ff7aa8')),
    }


# ---------------------------------------------------------------------------------------------
# geometry (px units; x right, z up, y toward the viewer is negative)
# ---------------------------------------------------------------------------------------------
def poly_solid(pts, rim_m, face_m=None, depth=16.0, bevel=2.0, inset=0.0, recess=2.2, name='poly'):
    """An outline pushed out into a solid with rounded edges; with `face_m` its front gets an inset panel in that material."""
    bm = bmesh.new()
    vs = [bm.verts.new((x * K, (depth * 0.5) * K, z * K)) for x, z in pts]
    f = bm.faces.new(vs)
    bm.normal_update()
    if f.normal.y > 0:
        bmesh.ops.reverse_faces(bm, faces=[f])
    if face_m is not None and inset > 0:
        # an outline can be concave (the 7, the crown): cut it into triangles first, so the inset works on the whole region and only its rim is moved in
        tri = bmesh.ops.triangulate(bm, faces=[f])['faces']
        th = inset * K
        # (bmesh operators take a flag as false unless it is passed: without use_boundary the operator adds nothing, and says nothing)
        while th > 0.01 and not bmesh.ops.inset_region(bm, faces=tri, thickness=th, depth=-recess * K, use_boundary=True, use_even_offset=True, use_interpolate=True)['faces']:
            th *= 0.8        # nothing is added either when the rim is wider than a short edge of the outline: try a narrower one
        for fc in bm.faces:
            fc.material_index = 0
        for fc in tri:
            fc.material_index = 1
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    sol = o.modifiers.new('S', 'SOLIDIFY')
    sol.thickness = depth * K
    sol.offset = 1.0
    bev = o.modifiers.new('B', 'BEVEL')
    bev.width = bevel * K
    bev.segments = 4
    if face_m is None:
        # a plain solid is rounded by a subdivision; with an inset panel it would pull the panel's edge in toward the middle and eat it, so the bevel alone rounds it
        sub = o.modifiers.new('Sub', 'SUBSURF')
        sub.levels = 1
        sub.render_levels = 1
    for poly in o.data.polygons:
        poly.use_smooth = True
    o.data.materials.append(rim_m)
    if face_m is not None and inset > 0:
        o.data.materials.append(face_m)
    return o


def lathe(profile, m, seg=56, name='lathe'):
    """A solid of revolution about the vertical axis: `profile` is a list of (radius, height) from the top down."""
    bm = bmesh.new()
    rings = []
    for r, z in profile:
        if r < 1e-4:
            rings.append([bm.verts.new((0, 0, z * K))])
        else:
            rings.append([bm.verts.new((r * K * math.cos(2 * PI * i / seg), r * K * math.sin(2 * PI * i / seg), z * K)) for i in range(seg)])
    for a, b in zip(rings, rings[1:]):
        for i in range(seg):
            j = (i + 1) % seg
            vs = [a[i], a[j], b[j], b[i]] if len(a) > 1 and len(b) > 1 else None
            if len(a) == 1:
                bm.faces.new([a[0], b[j], b[i]])
            elif len(b) == 1:
                bm.faces.new([a[i], a[j], b[0]])
            else:
                bm.faces.new(vs)
    bm.normal_update()
    bm.faces.ensure_lookup_table()
    # normals outward: the first ring's top is at the top, so a face should point away from the axis
    f0 = bm.faces[len(bm.faces) // 2]
    c = f0.calc_center_median()
    if f0.normal.x * c.x + f0.normal.y * c.y < 0:
        bmesh.ops.reverse_faces(bm, faces=list(bm.faces))
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    sub = o.modifiers.new('Sub', 'SUBSURF')
    sub.levels = 1
    sub.render_levels = 2
    for poly in o.data.polygons:
        poly.use_smooth = True
    o.data.materials.append(m)
    return o


def star_pts(ro, ri, n=5, cz=0.0):
    pts = []
    for i in range(2 * n):
        r = ro if i % 2 == 0 else ri
        a = math.radians(90 + 180 * i / n)
        pts.append((r * math.cos(a), r * math.sin(a) + cz))
    return pts


# ---------------------------------------------------------------------------------------------
# the symbols
# ---------------------------------------------------------------------------------------------
def sym_cherry(M, key):
    F.tube(M['stem'], [(-20, 0, -1), (-17, 0, 22), (-6, 0, 40), (6, 0, 48)], 2.4)
    F.tube(M['stem'], [(22, 0, -7), (21, 0, 20), (14, 0, 38), (6, 0, 48)], 2.4)
    F.ball(M['fruit'], -20, 0, -22, 21, 20, 21, seg=40, ring=24)
    F.ball(M['fruit'], 22, 0, -27, 20, 19, 20, seg=40, ring=24)
    F.ball(M['leaf'], 24, -1, 46, 19, 3.2, 8, rot=(0, -18, 0), seg=24, ring=12)


def sym_bell(M, key):
    prof = [(0, 42), (4, 42), (7, 39), (10, 34), (14, 27), (18, 18), (22, 8), (26, -4), (31, -16), (38, -27), (45, -33), (48, -37), (47, -41), (40, -41), (0, -38)]
    lathe(prof, M['bell'])
    S.torus(M['lip'], (0, 0, -39 * K), 44 * K, 3.4 * K, (0, 0, 0))
    S.torus(M['lip'], (0, 0, 48 * K), 6 * K, 2.2 * K, (90, 0, 0))
    F.ball(M['clap'], 0, 0, -46, 8.5)
    S.torus(M['lip'], (0, 0, 14 * K), 21 * K, 1.6 * K, (0, 0, 0))   # a waist band


def sym_bar(M, key):
    trap = [(-30, -13), (30, -13), (23, 13), (-23, 13)]
    for x, z in ((-31, -30), (31, -30), (0, 2)):
        poly_solid([(px + x, pz + z) for px, pz in trap], M['ingot'], None, depth=34, bevel=2.6, name='ingot')


def sym_seven(M, key):
    pts = [(-36, 48), (40, 48), (8, -48), (-26, -48), (8, 22), (-36, 22)]
    poly_solid(pts, M['rim'], M['f7'], depth=12, bevel=1.1, inset=4.0, recess=0.9, name='seven')


def sym_star(M, key):
    poly_solid(star_pts(54, 24, 5, -2), M.get('rim_star', M['rim']), M['fstar'], depth=12, bevel=1.1, inset=4.4, recess=0.9, name='star')


def sym_crown(M, key):
    pts = [(-44, -36), (44, -36), (46, 30), (24, 0), (0, 48), (-24, 0), (-46, 30)]
    poly_solid(pts, M.get('rim_crown', M['rim']), M['fcrown'], depth=12, bevel=1.1, inset=4.2, recess=0.9, name='crown')
    for x, z in ((-46, 31), (0, 49), (46, 31)):
        F.ball(M['gem'], x, -4, z, 6.5)
    for x in (-24, 0, 24):
        F.ball(M['gem'], x, -10, -24, 5.5)


def sym_grape(M, key):
    F.tube(M['stem'], [(0, 0, 26), (2, 0, 38), (9, 0, 48)], 2.2)
    F.ball(M['leaf'], 20, -1, 46, 17, 3.0, 8, rot=(0, -22, 0))
    for z, xs in ((14, (-30, -10, 10, 30)), (-7, (-20, 0, 20)), (-28, (-10, 10)), (-48, (0,))):
        for x in xs:
            F.ball(M['grape'], x, 0, z, 14, 13.5, 14, seg=28, ring=16)


def sym_lemon(M, key):
    F.ball(M['lemon'], 0, 0, 0, 46, 30, 30, rot=(0, 18, 0), seg=40, ring=24)
    F.ball(M['lemon'], 44, 0, 14, 8, 6, 7, rot=(0, 18, 0), seg=16, ring=10)
    F.ball(M['lemon'], -44, 0, -14, 8, 6, 7, rot=(0, 18, 0), seg=16, ring=10)
    F.ball(M['leaf'], 14, -2, 30, 16, 3, 8, rot=(0, -26, 0))


def sym_diamond(M, key):
    S.cyl(M['diamond'], F.p3(0, 0, 14), 42 * K, 22 * K, (0, 0, 0), 26 * K, 8)         # the crown: a flat-topped frustum (wide at the girdle)
    S.cyl(M['diamond'], F.p3(0, 0, -24), 0.5 * K, 42 * K, (0, 0, 0), 42 * K, 8)       # the pavilion: down to a point


SYMS = {'cherry': sym_cherry, 'bell': sym_bell, 'bar': sym_bar, 'seven': sym_seven, 'star': sym_star, 'crown': sym_crown,
        'grape': sym_grape, 'lemon': sym_lemon, 'diamond': sym_diamond}
# a symbol's pose: tilt toward the viewer (about x), turn (about z) and roll (about y, in the picture), in degrees
POSE = {'cherry': (14, -8, 0), 'bell': (12, -10, 10), 'bar': (22, -14, 0), 'seven': (11, -9, -3), 'star': (11, -8, 6), 'crown': (11, -8, 0),
        'grape': (12, -8, 0), 'lemon': (10, -8, 0), 'diamond': (16, -10, 0)}


def build(world, sym):
    sc = F.setup()
    M = styles()[world]
    before = set(bpy.data.objects)
    SYMS[sym](M, world)
    new = [o for o in bpy.data.objects if o not in before]
    e = bpy.data.objects.new('pose', None)
    sc.collection.objects.link(e)
    for o in new:
        o.parent = e
    px, pz, pr = POSE[sym]
    e.rotation_euler = (math.radians(px), math.radians(pr), math.radians(pz))
    return sc


if __name__ == '__main__':
    os.makedirs(F.OUT, exist_ok=True)
    worlds = F.ONLY or list(styles())
    only_syms = [s for s in F.arg('--syms', '').split(',') if s]
    for world in worlds:
        for sym in (only_syms or CORE + EXTRA.get(world, [])):
            sc = build(world, sym)
            sc.render.filepath = os.path.join(F.OUT, f'{world}-{sym}.png')
            bpy.ops.render.render(write_still=True)
            print('rendered', world, sym)
