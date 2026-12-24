# The Blackjack table, path-traced (art lane, 2026-12-13, the owner's goal: "making blackjack hyper realistic and visually stunning").
#
# A real-time table cannot have soft bounced light, cloth sheen, lacquer and a tray of chips on a phone. So the table is rendered once, here,
# from the seat the player looks from, and the game draws only its cards and chips over that picture with a camera that matches this one
# (js/bj3d.js reads the numbers this script writes to table-<view>.json). The picture holds everything that never moves: the printed felt, the
# padded rail, the dealer's lacquered ledge with its chip tray, the shoe, the discard holder and the lounge behind.
#
# Run from the repo root, after tools/assets/blackjack-felt.py has written the felt print into the work directory:
#   blender -b --python tools/assets/blackjack-table.py -- <work dir> --view wide|tall [--variant base|boost] [--samples 256] [--scale 100]
# Output: <work dir>/table-<view>-<variant>.png and <work dir>/table-<view>.json. Blender 4.0 (apt), Cycles on the CPU, fixed seed.
import json
import math
import os
import random
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
WORK = os.path.abspath(argv[0])
opt = lambda name, default: argv[argv.index(name) + 1] if name in argv else default
VIEW = opt('--view', 'wide')
VARIANT = opt('--variant', 'base')
SAMPLES = int(opt('--samples', '256'))
SCALE = int(opt('--scale', '100'))
L = json.load(open(os.path.join(WORK, 'felt-layout.json')))
A, B, TOP = L['a'], L['b'], L['top']

# ---- the two seats. `tall` is the phone's: nearer and steeper, so a card is wide enough to read on a 360 px screen. ----
VIEWS = {
    #        picture (px)        look at            degrees above the cloth, metres away, vertical field of view
    'wide': {'size': (1920, 1200), 'target': (0.0, -0.075, 0.0), 'elev': 52.0, 'dist': 0.93, 'fov': 38.0},
    'tall': {'size': (1200, 1440), 'target': (0.0, -0.045, 0.0), 'elev': 57.0, 'dist': 0.97, 'fov': 41.0},
}
V = VIEWS[VIEW]
LEDGE = 0.135                # the dealer's ledge, behind the felt's straight edge
RAIL = 0.042                 # the padded rail's radius
SHOE = {'at': (0.292, 0.118), 'turn': math.radians(204)}     # the shoe's mouth points this way (toward the middle of the cloth)
DISCARD = {'at': (-0.3, 0.125), 'turn': math.radians(-18)}
# the tray's plastic: the tint each face gives the light through it, its own colour, and how much of the surface is that colour (--acrylic tint,body,share)
ACRYLIC_TINT, ACRYLIC_BODY, ACRYLIC_BODY_SHARE = (lambda v: (v[0], v[1], float(v[2])))(opt('--acrylic', '#e8f2f6,#d4e9f2,0.07').split(','))
LAMP = (-0.14, 0.06, 1.08)   # the pendant lamp

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
random.seed(21)


# ---------------------------------------------------------------- materials
def material(name):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    bsdf = nt.nodes['Principled BSDF']
    return m, nt, bsdf


def setp(bsdf, **kw):
    names = {'color': 'Base Color', 'metal': 'Metallic', 'rough': 'Roughness', 'coat': 'Coat Weight', 'coat_rough': 'Coat Roughness', 'sheen': 'Sheen Weight',
             'sheen_rough': 'Sheen Roughness', 'sheen_tint': 'Sheen Tint', 'aniso': 'Anisotropic', 'alpha': 'Alpha', 'spec': 'Specular IOR Level', 'ior': 'IOR'}
    for k, v in kw.items():
        bsdf.inputs[names[k]].default_value = v


def rgb(hexa, a=1.0):
    """sRGB hex to the linear colour Blender works in."""
    h = hexa.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c) + (a,)


def bump(nt, bsdf, height_socket, strength, distance):
    b = nt.nodes.new('ShaderNodeBump')
    b.inputs['Strength'].default_value = strength
    b.inputs['Distance'].default_value = distance
    nt.links.new(height_socket, b.inputs['Height'])
    nt.links.new(b.outputs['Normal'], bsdf.inputs['Normal'])
    return b


def noise(nt, scale, detail=2.0, rough=0.5, coords=None):
    n = nt.nodes.new('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = scale
    n.inputs['Detail'].default_value = detail
    n.inputs['Roughness'].default_value = rough
    if coords:
        nt.links.new(coords, n.inputs['Vector'])
    return n


def felt_material():
    m, nt, bsdf = material('felt')
    tc = nt.nodes.new('ShaderNodeTexCoord')
    img = nt.nodes.new('ShaderNodeTexImage')
    img.image = bpy.data.images.load(os.path.join(WORK, f'felt-print-{VARIANT}.png'))
    img.extension = 'CLIP'
    nt.links.new(tc.outputs['UV'], img.inputs['Vector'])
    # the cloth: a deep emerald baize, a little uneven where hands and cards have brushed the nap
    nap = noise(nt, 26.0, 5.0, 0.6, tc.outputs['Object'])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].position, ramp.color_ramp.elements[0].color = 0.3, rgb('#0a6648')
    ramp.color_ramp.elements[1].position, ramp.color_ramp.elements[1].color = 0.72, rgb('#0d7451')
    nt.links.new(nap.outputs['Fac'], ramp.inputs['Fac'])
    mix = nt.nodes.new('ShaderNodeMix')
    mix.data_type = 'RGBA'
    nt.links.new(img.outputs['Alpha'], mix.inputs[0])
    nt.links.new(ramp.outputs['Color'], mix.inputs[6])
    nt.links.new(img.outputs['Color'], mix.inputs[7])
    nt.links.new(mix.outputs[2], bsdf.inputs['Base Color'])
    setp(bsdf, rough=0.93, sheen=0.75, sheen_rough=0.42, sheen_tint=rgb('#b8ffd9'), spec=0.25)
    # the weave: fine fibres, and the ink sits a hair proud of them
    fibre = noise(nt, 1500.0, 2.0, 0.6, tc.outputs['Object'])
    add = nt.nodes.new('ShaderNodeMath')
    add.operation = 'ADD'
    scale_ink = nt.nodes.new('ShaderNodeMath')
    scale_ink.operation = 'MULTIPLY'
    scale_ink.inputs[1].default_value = 0.6
    nt.links.new(img.outputs['Alpha'], scale_ink.inputs[0])
    nt.links.new(fibre.outputs['Fac'], add.inputs[0])
    nt.links.new(scale_ink.outputs[0], add.inputs[1])
    bump(nt, bsdf, add.outputs[0], 0.35, 0.00025)
    return m


def leather_material():
    m, nt, bsdf = material('leather')
    tc = nt.nodes.new('ShaderNodeTexCoord')
    vor = nt.nodes.new('ShaderNodeTexVoronoi')
    vor.feature = 'DISTANCE_TO_EDGE'
    vor.inputs['Scale'].default_value = 520.0
    nt.links.new(tc.outputs['Object'], vor.inputs['Vector'])
    pores = noise(nt, 2400.0, 2.0, 0.5, tc.outputs['Object'])
    crease = nt.nodes.new('ShaderNodeMapRange')
    crease.inputs['From Max'].default_value = 0.09
    nt.links.new(vor.outputs['Distance'], crease.inputs['Value'])
    add = nt.nodes.new('ShaderNodeMath')
    add.operation = 'ADD'
    half = nt.nodes.new('ShaderNodeMath')
    half.operation = 'MULTIPLY'
    half.inputs[1].default_value = 0.3
    nt.links.new(pores.outputs['Fac'], half.inputs[0])
    nt.links.new(crease.outputs['Result'], add.inputs[0])
    nt.links.new(half.outputs[0], add.inputs[1])
    bump(nt, bsdf, add.outputs[0], 0.32, 0.0003)
    tone = noise(nt, 9.0, 3.0, 0.5, tc.outputs['Object'])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].color = rgb('#1a0f0c')
    ramp.color_ramp.elements[1].color = rgb('#2c1811')
    nt.links.new(tone.outputs['Fac'], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], bsdf.inputs['Base Color'])
    setp(bsdf, rough=0.36, coat=0.25, coat_rough=0.2, spec=0.5)
    return m


def wood_material():
    m, nt, bsdf = material('walnut')
    tc = nt.nodes.new('ShaderNodeTexCoord')
    mp = nt.nodes.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = (1.0, 9.0, 9.0)      # grain runs along the ledge
    nt.links.new(tc.outputs['Object'], mp.inputs['Vector'])
    wave = nt.nodes.new('ShaderNodeTexWave')
    wave.wave_type = 'BANDS'
    wave.bands_direction = 'Y'
    wave.inputs['Scale'].default_value = 5.0
    wave.inputs['Distortion'].default_value = 7.0
    wave.inputs['Detail'].default_value = 4.0
    wave.inputs['Detail Scale'].default_value = 2.2
    nt.links.new(mp.outputs['Vector'], wave.inputs['Vector'])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].color = rgb('#2a1208')
    ramp.color_ramp.elements[1].color = rgb('#6b3518')
    mid = ramp.color_ramp.elements.new(0.55)
    mid.color = rgb('#43200e')
    nt.links.new(wave.outputs['Fac'], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], bsdf.inputs['Base Color'])
    setp(bsdf, rough=0.32, coat=1.0, coat_rough=0.04)
    return m


def simple(name, color, **kw):
    m, nt, bsdf = material(name)
    bsdf.inputs['Base Color'].default_value = rgb(color) if isinstance(color, str) else color
    setp(bsdf, **kw)
    return m


def chip_material(name, color, insert='#f4efe2'):
    """A clay chip: its colour, with six pale inserts around the edge (by the angle about the chip's own axis)."""
    m, nt, bsdf = material(name)
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['Object'], sep.inputs[0])
    at = nt.nodes.new('ShaderNodeMath')
    at.operation = 'ARCTAN2'
    nt.links.new(sep.outputs['Y'], at.inputs[0])
    nt.links.new(sep.outputs['X'], at.inputs[1])
    mul = nt.nodes.new('ShaderNodeMath')
    mul.operation = 'MULTIPLY'
    mul.inputs[1].default_value = 6 / (2 * math.pi)
    nt.links.new(at.outputs[0], mul.inputs[0])
    fr = nt.nodes.new('ShaderNodeMath')
    fr.operation = 'FRACT'
    nt.links.new(mul.outputs[0], fr.inputs[0])
    gt = nt.nodes.new('ShaderNodeMath')
    gt.operation = 'GREATER_THAN'
    gt.inputs[1].default_value = 0.62
    nt.links.new(fr.outputs[0], gt.inputs[0])
    # the distance from the chip's axis: the inserts sit in the outer fifth (the edge and the face's rim), and the face carries a pale inlay
    flat = nt.nodes.new('ShaderNodeCombineXYZ')
    nt.links.new(sep.outputs['X'], flat.inputs['X'])
    nt.links.new(sep.outputs['Y'], flat.inputs['Y'])
    rad = nt.nodes.new('ShaderNodeVectorMath')
    rad.operation = 'LENGTH'
    nt.links.new(flat.outputs[0], rad.inputs[0])
    rim = nt.nodes.new('ShaderNodeMath')
    rim.operation = 'GREATER_THAN'
    rim.inputs[1].default_value = CHIP_R * 0.8
    nt.links.new(rad.outputs['Value'], rim.inputs[0])
    spot = nt.nodes.new('ShaderNodeMath')
    spot.operation = 'MULTIPLY'
    nt.links.new(gt.outputs[0], spot.inputs[0])
    nt.links.new(rim.outputs[0], spot.inputs[1])
    mix = nt.nodes.new('ShaderNodeMix')
    mix.data_type = 'RGBA'
    mix.inputs[6].default_value = rgb(color)
    mix.inputs[7].default_value = rgb(insert)
    nt.links.new(spot.outputs[0], mix.inputs[0])
    inlay = nt.nodes.new('ShaderNodeMath')
    inlay.operation = 'LESS_THAN'
    inlay.inputs[1].default_value = CHIP_R * 0.6
    nt.links.new(rad.outputs['Value'], inlay.inputs[0])
    mix2 = nt.nodes.new('ShaderNodeMix')
    mix2.data_type = 'RGBA'
    mix2.inputs[7].default_value = rgb('#f3ead6')
    nt.links.new(inlay.outputs[0], mix2.inputs[0])
    nt.links.new(mix.outputs[2], mix2.inputs[6])
    nt.links.new(mix2.outputs[2], bsdf.inputs['Base Color'])
    setp(bsdf, rough=0.5, spec=0.4)
    return m


# ---------------------------------------------------------------- geometry helpers
def add_obj(name, mesh, mat=None, smooth=False):
    o = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(o)
    if mat:
        o.data.materials.append(mat)
    if smooth:
        for p in o.data.polygons:
            p.use_smooth = True
    return o


def outline(off, n=96, top=None):
    """The felt's edge moved outward by `off`: dealer's corner to corner, then round the player's half-ellipse."""
    a, b = A + off, B + off
    t = TOP if top is None else top
    pts = [(-a, t), (a, t)]
    for i in range(n + 1):
        ang = math.pi * i / n
        pts.append((a * math.cos(ang), -b * math.sin(ang)))
    return pts


def box(name, x0, x1, y0, y1, z0, z1, mat, bevel=0.0):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co = Vector(((x0 + x1) / 2 + v.co.x * (x1 - x0), (y0 + y1) / 2 + v.co.y * (y1 - y0), (z0 + z1) / 2 + v.co.z * (z1 - z0)))
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = add_obj(name, me, mat)
    if bevel:
        mod = o.modifiers.new('bevel', 'BEVEL')
        mod.width = bevel
        mod.segments = 3
        for p in o.data.polygons:
            p.use_smooth = True
    return o


def tube(name, pts, radius, mat, z=0.0, squash=1.0, cyclic=False):
    """A round tube along a path on the table plane: the padded rail and the brass piping."""
    cu = bpy.data.curves.new(name, 'CURVE')
    cu.dimensions = '3D'
    cu.bevel_depth = radius
    cu.bevel_resolution = 10
    cu.use_fill_caps = True
    sp = cu.splines.new('POLY')
    sp.points.add(len(pts) - 1)
    for p, (x, y) in zip(sp.points, pts):
        p.co = (x, y, 0.0, 1.0)
    sp.use_cyclic_u = cyclic
    o = bpy.data.objects.new(name, cu)
    scene.collection.objects.link(o)
    o.location.z = z
    o.scale.z = squash
    o.data.materials.append(mat)
    return o


# ---------------------------------------------------------------- the table
FELT, LEATHER, WOOD = felt_material(), leather_material(), wood_material()
BRASS = simple('brass', '#e2b25a', metal=1.0, rough=0.24)
STEEL = simple('steel', '#c9ccd4', metal=1.0, rough=0.3, aniso=0.6)
GLOSS_BLACK = simple('acrylic-black', '#08080b', rough=0.07, coat=1.0, coat_rough=0.03)
CARD_EDGE = simple('card-stock', '#efe9dc', rough=0.6)
DARK = simple('under', '#0a0707', rough=0.8)

# the felt
bm = bmesh.new()
verts = [bm.verts.new((x, y, 0.0)) for x, y in outline(0.0)]
face = bm.faces.new(verts)
if face.normal.z < 0:
    face.normal_flip()
uv = bm.loops.layers.uv.new()
for loop in face.loops:
    loop[uv].uv = ((loop.vert.co.x + A) / (2 * A), (loop.vert.co.y + B) / (TOP + B))
me = bpy.data.meshes.new('felt')
bm.to_mesh(me)
bm.free()
add_obj('felt', me, FELT)

# the padded rail runs from one end of the dealer's ledge, round the player's side, to the other end
rail_path = [(A + RAIL, TOP + LEDGE)] + outline(RAIL)[1:] + [(-(A + RAIL), TOP + LEDGE)]
rail = tube('rail', rail_path, RAIL, LEATHER, z=0.004, squash=0.78)
# brass piping where the cloth meets the leather, and a stitched welt along the rail's crown
tube('piping', outline(0.0015)[1:], 0.0032, BRASS, z=0.0022)
tube('welt', [(A + RAIL * 1.02, TOP + LEDGE)] + outline(RAIL * 1.02)[1:] + [(-(A + RAIL * 1.02), TOP + LEDGE)], 0.0022, simple('welt', '#3a2218', rough=0.5), z=0.004 + RAIL * 0.78 - 0.0008)
# the body under the rail, so no light leaks beneath it
bm = bmesh.new()
ring = [bm.verts.new((x, y, -0.004)) for x, y in [(-(A + RAIL * 1.6), TOP + LEDGE + 0.03), (A + RAIL * 1.6, TOP + LEDGE + 0.03)] + outline(RAIL * 1.6)[2:]]
f = bm.faces.new(ring)
ext = bmesh.ops.extrude_face_region(bm, geom=[f])
bmesh.ops.translate(bm, verts=[v for v in ext['geom'] if isinstance(v, bmesh.types.BMVert)], vec=(0, 0, -0.16))
me = bpy.data.meshes.new('body')
bm.to_mesh(me)
bm.free()
add_obj('body', me, DARK)

# the dealer's ledge: lacquered walnut with a brass rule, and the chip tray let into it
box('ledge', -A, A, TOP, TOP + LEDGE, -0.02, 0.011, WOOD, bevel=0.003)
box('ledge-rule', -A + 0.012, A - 0.012, TOP + 0.0085, TOP + 0.0105, 0.0108, 0.0118, BRASS)
TRAY_W, TRAY_Y0, TRAY_Y1, CH_N = 0.275, TOP + 0.03, TOP + 0.122, 5
box('tray-base', -TRAY_W / 2, TRAY_W / 2, TRAY_Y0, TRAY_Y1, 0.0105, 0.0135, STEEL)
for (x0, x1, y0, y1) in ((-TRAY_W / 2 - 0.004, TRAY_W / 2 + 0.004, TRAY_Y0 - 0.004, TRAY_Y0), (-TRAY_W / 2 - 0.004, TRAY_W / 2 + 0.004, TRAY_Y1, TRAY_Y1 + 0.004),
                         (-TRAY_W / 2 - 0.004, -TRAY_W / 2, TRAY_Y0, TRAY_Y1), (TRAY_W / 2, TRAY_W / 2 + 0.004, TRAY_Y0, TRAY_Y1)):
    box('tray-rim', x0, x1, y0, y1, 0.0105, 0.026, STEEL, bevel=0.0012)
pitch = TRAY_W / CH_N
for i in range(1, CH_N):
    box('tray-rib', -TRAY_W / 2 + i * pitch - 0.0011, -TRAY_W / 2 + i * pitch + 0.0011, TRAY_Y0, TRAY_Y1, 0.0135, 0.021, STEEL, bevel=0.0008)

# the chips in the tray, on edge in their channels (the game's four chips, and a black high chip). Cards and chips are drawn 1.3 times life
# size, here and in js/bj3d.js, so a card's index can be read on a phone.
CHIP_R, CHIP_T = 0.0254, 0.0043
bm = bmesh.new()
bmesh.ops.create_cone(bm, cap_ends=True, segments=40, radius1=CHIP_R, radius2=CHIP_R, depth=CHIP_T)
chip_me = bpy.data.meshes.new('chip')
bm.to_mesh(chip_me)
bm.free()
CHIPS = {'black': chip_material('chip-black', '#17151c', '#e0b24e'), 'purple': chip_material('chip-purple', '#6d28d9'), 'green': chip_material('chip-green', '#15803d'),
         'red': chip_material('chip-red', '#c1202f'), 'blue': chip_material('chip-blue', '#2563eb')}
for i, (col, count) in enumerate((('black', 11), ('purple', 17), ('green', 20), ('red', 19), ('blue', 15))):
    cx = -TRAY_W / 2 + (i + 0.5) * pitch
    for k in range(count):
        o = bpy.data.objects.new('tray-chip', chip_me.copy() if k == 0 else o.data)
        scene.collection.objects.link(o)
        if k == 0:
            o.data.materials.append(CHIPS[col])
            mod_src = o
        mod = o.modifiers.new('bevel', 'BEVEL')
        mod.width = 0.0005
        mod.segments = 2
        for p in o.data.polygons:
            p.use_smooth = True
        y = TRAY_Y0 + 0.003 + CHIP_T / 2 + k * (CHIP_T + 0.00012)
        o.matrix_world = (Matrix.Translation((cx + random.uniform(-0.0004, 0.0004), y, 0.0135 + CHIP_R)) @ Matrix.Rotation(math.pi / 2, 4, 'X')
                          @ Matrix.Rotation(random.uniform(0, 6.283), 4, 'Z'))

# ---- the shoe and the discard tray: what both are made of ----
def make_acrylic(name, tint, body, share):
    # A tinted pane with a little body colour and a gloss on its outside. The gloss is mixed in by Fresnel on front faces only:
    # a Fresnel node on a back face (the ray leaving the plastic) is total reflection past 42 degrees, which made a whole holder a black
    # mirror of the dark room (2026-12-14: it rendered as a solid black box).
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    clear = nt.nodes.new('ShaderNodeBsdfTransparent')       # light passes through tinted
    clear.inputs['Color'].default_value = rgb(tint)         # pale: a ray crosses several faces of it, and each one tints
    lit = nt.nodes.new('ShaderNodeBsdfDiffuse')             # the plastic's own colour, lit by the lamp
    lit.inputs['Color'].default_value = rgb(body)
    mixed = nt.nodes.new('ShaderNodeMixShader')
    mixed.inputs[0].default_value = share
    nt.links.new(clear.outputs[0], mixed.inputs[1])
    nt.links.new(lit.outputs[0], mixed.inputs[2])
    gloss = nt.nodes.new('ShaderNodeBsdfGlossy')
    gloss.inputs['Roughness'].default_value = 0.03
    fres = nt.nodes.new('ShaderNodeFresnel')
    fres.inputs['IOR'].default_value = 1.49
    geo = nt.nodes.new('ShaderNodeNewGeometry')
    front = nt.nodes.new('ShaderNodeMath')                  # 1 on a front face, 0 on a back face
    front.operation = 'SUBTRACT'
    front.inputs[0].default_value = 1.0
    nt.links.new(geo.outputs['Backfacing'], front.inputs[1])
    shine = nt.nodes.new('ShaderNodeMath')
    shine.operation = 'MULTIPLY'
    nt.links.new(fres.outputs[0], shine.inputs[0])
    nt.links.new(front.outputs[0], shine.inputs[1])
    top = nt.nodes.new('ShaderNodeMixShader')
    nt.links.new(shine.outputs[0], top.inputs[0])
    nt.links.new(mixed.outputs[0], top.inputs[1])
    nt.links.new(gloss.outputs[0], top.inputs[2])
    nt.links.new(top.outputs[0], out.inputs['Surface'])
    return m


def prism(name, verts, extrude, mat, parent, bevel=0.0):
    # a flat polygon (its corners in order) pushed along `extrude`
    bm = bmesh.new()
    face = bm.faces.new([bm.verts.new(v) for v in verts])
    ext = bmesh.ops.extrude_face_region(bm, geom=[face])
    bmesh.ops.translate(bm, verts=[v for v in ext['geom'] if isinstance(v, bmesh.types.BMVert)], vec=Vector(extrude))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = add_obj(name, me, mat)
    if bevel:
        mod = o.modifiers.new('bevel', 'BEVEL')
        mod.width = bevel
        mod.segments = 3
        mod.limit_method = 'ANGLE'
        for p in o.data.polygons:
            p.use_smooth = True
    o.parent = parent
    return o


def rod(name, pts, radius, mat, parent):
    # a round rod along a path in space: the shoe's brass rails and the tray's polished edges
    cu = bpy.data.curves.new(name, 'CURVE')
    cu.dimensions = '3D'
    cu.bevel_depth = radius
    cu.bevel_resolution = 6
    cu.use_fill_caps = True
    sp = cu.splines.new('POLY')
    sp.points.add(len(pts) - 1)
    for p, co in zip(sp.points, pts):
        p.co = (*co, 1.0)
    o = bpy.data.objects.new(name, cu)
    scene.collection.objects.link(o)
    o.data.materials.append(mat)
    o.parent = parent
    return o


def box_in(parent, *args, **kw):
    o = box(*args, **kw)
    o.parent = parent
    return o


# the casino's card back (assets/cards/back.png, the one js/bj3d.js draws), for the cards in the shoe and the tray
BACK, _nt, _bsdf = material('card-back-art')
_img = _nt.nodes.new('ShaderNodeTexImage')
_img.image = bpy.data.images.load(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'cards', 'back.png'))
_nt.links.new(_img.outputs['Color'], _bsdf.inputs['Base Color'])
setp(_bsdf, rough=0.34, coat=0.3, coat_rough=0.12, spec=0.4)
CARD_W, CARD_L, CARD_T = 0.0826, 0.1156, 0.0007      # as in js/bj3d.js


def flat_card(name, at, yaw, parent):
    # a face-down card: cream stock with rounded corners and the back printed on its upper side; its long side is y before the yaw
    r = 0.0044
    pts = []
    for cx, cy, a0 in ((CARD_W / 2 - r, CARD_L / 2 - r, 0.0), (-CARD_W / 2 + r, CARD_L / 2 - r, 0.5), (-CARD_W / 2 + r, -CARD_L / 2 + r, 1.0), (CARD_W / 2 - r, -CARD_L / 2 + r, 1.5)):
        pts += [(cx + r * math.cos((a0 + 0.125 * k) * math.pi), cy + r * math.sin((a0 + 0.125 * k) * math.pi)) for k in range(5)]
    stock = prism(name, [(x, y, -CARD_T / 2) for x, y in pts], (0, 0, CARD_T), CARD_EDGE, parent)
    bm = bmesh.new()
    face = bm.faces.new([bm.verts.new((x, y, CARD_T / 2 + 0.00004)) for x, y in pts])
    uv = bm.loops.layers.uv.new()
    for loop in face.loops:
        loop[uv].uv = (loop.vert.co.x / CARD_W + 0.5, loop.vert.co.y / CARD_L + 0.5)
    me = bpy.data.meshes.new(name + '-back')
    bm.to_mesh(me)
    bm.free()
    art = add_obj(name + '-back', me, BACK)
    art.parent = parent
    for o in (stock, art):
        o.location = at
        o.rotation_euler.z = yaw


# ---- the dealing shoe: a lacquered base and hood, clear sides under brass rails, the pack standing inside and the next card out at the mouth ----
# Its outline is the one js/bj3d.js hides a card behind until it has left the mouth (SHOE there): change both together.
shoe = bpy.data.objects.new('shoe', None)
scene.collection.objects.link(shoe)
shoe.location = (SHOE['at'][0], SHOE['at'][1], 0.0)
shoe.rotation_euler.z = SHOE['turn']
SL, SW = 0.205, 0.112       # length, width
H, E = SL / 2, SW / 2
NOSE, SHOULDER, TAIL = 0.046, 0.064, 0.112     # heights: at the mouth, where the hood meets the rails, and at the back
LACQUER = simple('shoe-lacquer', '#5c0a14', rough=0.12, coat=1.0, coat_rough=0.03)
CLEAR_WALL = make_acrylic('shoe-acrylic', '#eef4f6', '#dcebf2', 0.035)
EDGE = make_acrylic('polished-edge', '#ffffff', '#eef8ff', 0.55)
CARD_SHADE = simple('card-stock-shade', '#cfc6b2', rough=0.65)
CUT_CARD = simple('cut-card', '#f2b91c', rough=0.3, coat=0.4)


def roof(x):
    # the height of the outline at x (behind the shoulder)
    return SHOULDER + (H - 0.03 - x) * (TAIL - SHOULDER) / (SL - 0.03)


# the base, with a brass rule round it, and the lip the next card lies on
box_in(shoe, 'shoe-base', -H - 0.004, H - 0.002, -E - 0.003, E + 0.003, 0.0, 0.005, LACQUER, bevel=0.0018)
for sgn in (-1, 1):
    rod('shoe-base-rule', [(-H - 0.001, sgn * (E + 0.0022), 0.0042), (H - 0.004, sgn * (E + 0.0022), 0.0042)], 0.0011, BRASS, shoe)
box_in(shoe, 'shoe-lip', H - 0.004, H + 0.008, -E + 0.008, E - 0.008, 0.0, 0.0045, LACQUER, bevel=0.0018)
# the back
box_in(shoe, 'shoe-back', -H, -H + 0.009, -E, E, 0.005, TAIL - 0.004, LACQUER, bevel=0.0025)
# clear sides, each topped by a brass rail that draws the shoe's slope
for sgn in (-1, 1):
    y = sgn * (E - 0.004) - 0.002
    prism('shoe-side', [(-H + 0.008, y, 0.005), (H, y, 0.005), (H, y, NOSE), (H - 0.03, y, SHOULDER), (-H + 0.008, y, roof(-H + 0.008))],
          (0.0, 0.004, 0.0), CLEAR_WALL, shoe, bevel=0.0009)
    yr = sgn * (E - 0.004)
    rod('shoe-rail', [(-H + 0.002, yr, roof(-H + 0.002)), (H - 0.03, yr, SHOULDER), (H, yr, NOSE), (H, yr, 0.006)], 0.0026, BRASS, shoe)
# the pack: cards standing on edge and leaning back, their top edges showing as a ridged stack; a yellow cut card among them
LEAN, PITCH, FIRST, LAST, CARD_HALF = 0.5, 0.0026, -H + 0.056, H - 0.012, 0.043     # LEAN: metres back per metre up
n = int((LAST - FIRST) / PITCH) + 1
for i in range(n):
    x = FIRST + i * PITCH
    z = 0.075
    for _ in range(4):                                # the top stays under the rails: the lean moves it back, where the roof is higher
        z = min(0.075, roof(min(H - 0.03, x - LEAN * (z - 0.005))) - 0.008)
    z += random.uniform(-0.0006, 0.0006)
    cut = i == n // 4
    top = z + (0.006 if cut else 0.0)
    w = CARD_HALF + (0.0015 if cut else 0.0)
    xt = x - LEAN * (top - 0.005)
    prism('pack-card', [(x, -w, 0.005), (x, w, 0.005), (xt, w, top), (xt, -w, top)], (0.0017, 0.0, 0.0),
          CUT_CARD if cut else (CARD_SHADE if i % 2 else CARD_EDGE), shoe)
# the front card's back, seen through the thumb notch
zf = 0.046
xf = LAST + PITCH + 0.001
bm = bmesh.new()
face = bm.faces.new([bm.verts.new(v) for v in ((xf, -CARD_HALF, 0.006), (xf, CARD_HALF, 0.006), (xf - LEAN * (zf - 0.006), CARD_HALF, zf), (xf - LEAN * (zf - 0.006), -CARD_HALF, zf))])
uv = bm.loops.layers.uv.new()
for loop, c in zip(face.loops, ((0, 0), (1, 0), (1, 1), (0, 1))):
    loop[uv].uv = c
me = bpy.data.meshes.new('pack-front')
bm.to_mesh(me)
bm.free()
add_obj('pack-front', me, BACK).parent = shoe
# the weighted wedge that pushes the pack forward, with its brass roller
xw = FIRST - 0.002
prism('shoe-wedge', [(-H + 0.012, -0.043, 0.005), (xw, -0.043, 0.005), (xw - LEAN * 0.055, -0.043, 0.06), (-H + 0.012, -0.043, 0.06)],
      (0.0, 0.086, 0.0), GLOSS_BLACK, shoe, bevel=0.003)
rod('shoe-roller', [(xw - LEAN * 0.055 - 0.008, -0.036, 0.064), (xw - LEAN * 0.055 - 0.008, 0.036, 0.064)], 0.0065, BRASS, shoe)
# the front: two cheeks either side of the thumb notch, and the hood sloping back over the first cards
for sgn in (-1, 1):
    box_in(shoe, 'shoe-cheek', H - 0.006, H, min(sgn * 0.025, sgn * E), max(sgn * 0.025, sgn * E), 0.0095, NOSE, LACQUER, bevel=0.0018)
prism('shoe-hood', [(H, -E, NOSE - 0.001), (H - 0.032, -E, SHOULDER + 0.001), (H - 0.032, -E, SHOULDER - 0.003), (H - 0.006, -E, NOSE - 0.008), (H, -E, NOSE - 0.008)],
      (0.0, SW, 0.0), LACQUER, shoe, bevel=0.0016)
rod('shoe-hood-rule', [(H - 0.031, -E + 0.002, SHOULDER + 0.0012), (H - 0.031, E - 0.002, SHOULDER + 0.0012)], 0.0017, BRASS, shoe)
rod('shoe-nose-rule', [(H + 0.0004, -E + 0.002, NOSE - 0.001), (H + 0.0004, E - 0.002, NOSE - 0.001)], 0.0017, BRASS, shoe)
rod('shoe-notch', [(H + 0.0003, -0.025, 0.0095), (H + 0.0003, -0.025, 0.028), (H + 0.0003, -0.016, 0.037), (H + 0.0003, 0.016, 0.037), (H + 0.0003, 0.025, 0.028),
                   (H + 0.0003, 0.025, 0.0095)], 0.0013, BRASS, shoe)
slope = math.atan2(SHOULDER - NOSE, 0.03)
diamond = box_in(shoe, 'shoe-badge', -0.0065, 0.0065, -0.0065, 0.0065, -0.0006, 0.0006, BRASS, bevel=0.0004)
diamond.matrix_basis = Matrix.Translation((H - 0.016, 0.0, (NOSE + SHOULDER) / 2 + 0.0009)) @ Matrix.Rotation(slope, 4, 'Y') @ Matrix.Rotation(math.pi / 4, 4, 'Z')
# the next card, half out of the mouth: its long side along the shoe, as js/bj3d.js starts a dealt card
flat_card('shoe-next', (H - 0.046, 0.0, 0.0058), -math.pi / 2, shoe)
turn = Matrix.Rotation(SHOE['turn'], 4, 'Z')
mouth = Vector((SHOE['at'][0], SHOE['at'][1], 0.0)) + turn @ Vector((SL / 2 + 0.004, 0.0, 0.006))

# ---- the discard tray: clear acrylic with polished edges, a tall back with a finger notch, one tall side that falls to the front, two low
# lips, and the few cards burnt from the new shoe lying in it. The game's last hand lands on them (PILE_Z in js/bj3d.js). Walls stand only
# on the far sides from the player's seat, so the cards js/bj3d.js draws over this picture are never in front of a wall they should be behind.
ACRYLIC = make_acrylic('acrylic-clear', ACRYLIC_TINT, ACRYLIC_BODY, ACRYLIC_BODY_SHARE)
disc = bpy.data.objects.new('discard', None)
scene.collection.objects.link(disc)
disc.location = (DISCARD['at'][0], DISCARD['at'][1], 0.0)
disc.rotation_euler.z = DISCARD['turn']
DW, DL, DT, DH, LOW, LIP = 0.1, 0.134, 0.004, 0.064, 0.024, 0.0075
WALL = 0.006
X0, X1, Y0, Y1 = -DW / 2, DW / 2, -DL / 2, DL / 2
prism('discard-base', [(X0, Y0, 0.0), (X1, Y0, 0.0), (X1, Y1, 0.0), (X0, Y1, 0.0)], (0.0, 0.0, DT), ACRYLIC, disc, bevel=0.0012)
# the back wall, notched for the fingers
prism('discard-back', [(X0, Y1 - WALL, DT), (X1, Y1 - WALL, DT), (X1, Y1 - WALL, DH), (0.019, Y1 - WALL, DH), (0.013, Y1 - WALL, DH - 0.026),
                       (-0.013, Y1 - WALL, DH - 0.026), (-0.019, Y1 - WALL, DH), (X0, Y1 - WALL, DH)], (0.0, WALL, 0.0), ACRYLIC, disc, bevel=0.0012)
prism('discard-side', [(X0, Y0, DT), (X0, Y1 - WALL, DT), (X0, Y1 - WALL, DH), (X0, Y0, LOW)], (WALL, 0.0, 0.0), ACRYLIC, disc, bevel=0.0012)
box_in(disc, 'discard-lip', X1 - 0.003, X1, Y0, Y1 - WALL, DT, LIP, ACRYLIC, bevel=0.001)
box_in(disc, 'discard-lip', X0 + WALL, X1 - 0.003, Y0, Y0 + 0.003, DT, LIP, ACRYLIC, bevel=0.001)
# the polished edges catch the lamp: they are what draws a clear tray against the cloth
ym = Y1 - WALL / 2
xm = X0 + WALL / 2
rod('discard-edge-back', [(xm, ym, DH), (-0.019, ym, DH), (-0.013, ym, DH - 0.026), (0.013, ym, DH - 0.026), (0.019, ym, DH), (X1, ym, DH)], 0.0018, EDGE, disc)
rod('discard-edge-side', [(xm, ym, DH), (xm, Y0, LOW)], 0.0018, EDGE, disc)
rod('discard-edge-front', [(xm, Y0, LOW), (xm, Y0, 0.002), (X1 - 0.0015, Y0, 0.002), (X1 - 0.0015, ym, 0.002), (X1 - 0.0015, ym, DH)], 0.0014, EDGE, disc)
rod('discard-edge-lip', [(X0 + WALL, Y0 + 0.0015, LIP), (X1 - 0.0015, Y0 + 0.0015, LIP), (X1 - 0.0015, Y1 - WALL, LIP)], 0.0012, EDGE, disc)
BURNT = 5
for i in range(BURNT):
    flat_card('discard-card', ((WALL - 0.003) / 2 + random.uniform(-0.0006, 0.0006), -(WALL - 0.003) / 2 + random.uniform(-0.0008, 0.0008), DT + CARD_T / 2 + i * 0.0008),
              random.uniform(-0.025, 0.025), disc)

# ---------------------------------------------------------------- the room and the light
world = bpy.data.worlds.new('room')
world.use_nodes = True
world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.004, 0.003, 0.006, 1.0)
world.node_tree.nodes['Background'].inputs['Strength'].default_value = 1.0
scene.world = world

LOUNGE_AT = 3.2      # metres beyond the point the camera looks at; the picture is built after the camera, below


def aim(obj, at):
    obj.rotation_euler = (Vector(at) - obj.location).to_track_quat('-Z', 'Y').to_euler()


lamp = bpy.data.lights.new('pendant', 'SPOT')
lamp.energy = 95.0
lamp.color = (1.0, 0.9, 0.76)
lamp.spot_size = math.radians(96)
lamp.spot_blend = 0.85
lamp.shadow_soft_size = 0.11
lo = bpy.data.objects.new('pendant', lamp)
scene.collection.objects.link(lo)
lo.location = LAMP
aim(lo, (0.0, 0.0, 0.0))
fill = bpy.data.lights.new('fill', 'AREA')
fill.energy = 9.0
fill.size = 1.4
fill.color = (0.78, 0.84, 1.0)
fo = bpy.data.objects.new('fill', fill)
scene.collection.objects.link(fo)
fo.location = (0.25, -1.15, 0.85)
aim(fo, (0.0, 0.0, 0.0))
back = bpy.data.lights.new('rim', 'AREA')       # a warm rim from the lounge side, so the shoe, the tray and the far rail have an edge
back.energy = 7.0
back.size = 0.9
back.color = (1.0, 0.72, 0.46)
bo = bpy.data.objects.new('rim', back)
scene.collection.objects.link(bo)
bo.location = (0.5, 1.2, 0.5)
aim(bo, (0.0, 0.2, 0.0))

# ---------------------------------------------------------------- the camera
el = math.radians(V['elev'])
target = Vector(V['target'])
eye = target + V['dist'] * Vector((0.0, -math.cos(el), math.sin(el)))
cam_data = bpy.data.cameras.new('seat')
cam_data.sensor_fit = 'VERTICAL'
cam_data.angle = math.radians(V['fov'])
cam_data.clip_start, cam_data.clip_end = 0.05, 30.0
cam = bpy.data.objects.new('seat', cam_data)
scene.collection.objects.link(cam)
cam.location = eye
aim(cam, target)
scene.camera = cam

# the lounge: a picture of lamps far out of focus, set square to the camera behind and below the table (from a seat that looks down at the
# cloth, "behind" the table is the floor of the room). The camera and the lacquer's reflections see it; it lights nothing, so it adds no noise.
bk, nt, bsdf = material('lounge')
tc = nt.nodes.new('ShaderNodeTexCoord')
img = nt.nodes.new('ShaderNodeTexImage')
img.image = bpy.data.images.load(os.path.join(WORK, 'lounge-bokeh.png'))
nt.links.new(tc.outputs['UV'], img.inputs['Vector'])
lp = nt.nodes.new('ShaderNodeLightPath')
seen = nt.nodes.new('ShaderNodeMath')
seen.operation = 'MAXIMUM'
nt.links.new(lp.outputs['Is Camera Ray'], seen.inputs[0])
nt.links.new(lp.outputs['Is Glossy Ray'], seen.inputs[1])
power = nt.nodes.new('ShaderNodeMath')
power.operation = 'MULTIPLY'
power.inputs[1].default_value = 1.5
nt.links.new(seen.outputs[0], power.inputs[0])
em = nt.nodes.new('ShaderNodeEmission')
nt.links.new(img.outputs['Color'], em.inputs['Color'])
nt.links.new(power.outputs[0], em.inputs['Strength'])
nt.links.new(em.outputs[0], nt.nodes['Material Output'].inputs['Surface'])
view_dir = (target - eye).normalized()
right = Vector((1.0, 0.0, 0.0))
up = right.cross(view_dir).normalized()
centre = target + view_dir * LOUNGE_AT
depth = (centre - eye).length
half_h = depth * math.tan(math.radians(V['fov']) / 2) * 1.25
half_w = half_h * max(V['size'][0] / V['size'][1], 1.0) * 1.05
bm = bmesh.new()
vs = [bm.verts.new(centre + right * sx * half_w + up * sy * half_h) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
f = bm.faces.new(vs)
uv = bm.loops.layers.uv.new()
for loop, c in zip(f.loops, ((0, 0), (1, 0), (1, 1), (0, 1))):
    loop[uv].uv = c
me = bpy.data.meshes.new('lounge')
bm.to_mesh(me)
bm.free()
add_obj('lounge', me, bk)

# ---------------------------------------------------------------- render
scene.render.engine = 'CYCLES'
scene.cycles.device = 'CPU'
scene.cycles.samples = SAMPLES
scene.cycles.seed = 3
# the apt build of Blender has no OpenImageDenoise, so the picture is rendered to convergence instead: adaptive sampling stops each pixel when it is clean
scene.cycles.use_denoising = False
scene.cycles.use_adaptive_sampling = True
scene.cycles.adaptive_threshold = float(opt('--noise', '0.008'))
scene.cycles.max_bounces = 6
scene.cycles.caustics_reflective = False
scene.cycles.caustics_refractive = False
scene.render.resolution_x, scene.render.resolution_y = V['size']
scene.render.resolution_percentage = SCALE
scene.render.film_transparent = False
scene.view_settings.view_transform = 'AgX'
try:
    scene.view_settings.look = 'AgX - Medium High Contrast'
except TypeError:
    pass
scene.view_settings.exposure = 0.0
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGB'
scene.render.filepath = os.path.join(WORK, f'table-{VIEW}-{VARIANT}.png')
scene.render.threads_mode = 'AUTO'
# --border x0,y0,x1,y1 (shares of the picture, from its top left) renders that part only: the Boost table differs from the base one in its lettering
BORDER = opt('--border', '')
if BORDER:
    bx0, by0, bx1, by1 = (float(v) for v in BORDER.split(','))
    scene.render.use_border = True
    scene.render.use_crop_to_border = False
    scene.render.border_min_x, scene.render.border_max_x = bx0, bx1
    scene.render.border_min_y, scene.render.border_max_y = 1.0 - by1, 1.0 - by0

lamp_dir = (Vector(LAMP) - Vector((0.0, 0.0, 0.0))).normalized()
with open(os.path.join(WORK, f'table-{VIEW}.json'), 'w') as f:
    json.dump({
        'view': VIEW, 'size': V['size'], 'fov': V['fov'], 'eye': [round(v, 5) for v in eye], 'target': list(V['target']),
        'mouth': [round(v, 5) for v in mouth], 'shoe_turn': SHOE['turn'], 'discard': list(DISCARD['at']), 'lamp': [round(v, 4) for v in lamp_dir],
        'layout': L, 'tray': [TRAY_W, TRAY_Y0, TRAY_Y1],
    }, f, indent=1)
bpy.ops.render.render(write_still=True)
print('rendered', scene.render.filepath)
