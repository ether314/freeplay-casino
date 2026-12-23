# Stack backdrop (art lane; bg-stack, first shipped 2026-12-09, rebuilt 2026-12-23 for the owner's "hyper realistic" ask: the first one was one row of
# flat black cut-outs). A night city at the edge of dusk seen with a long lens, in three depths: hazy towers far off, a middle row, and near blocks with
# setbacks, water tanks and antennas, every window in its own frame (most dark, some lit warm or cool); over it a cratered moon with its halo, stars and
# two thin banks of cloud. The stacking tower sits in front of it. Every surface is self-lit (emission only, no lamps), so the render has no grain and
# the web copies stay small. Deterministic.
#
# Run from the repo root:  blender -b --python tools/assets/stack-backdrop.py -- assets/stack/bg-stack-1200.png
#                          blender -b --python tools/assets/stack-backdrop.py -- assets/stack/bg-stack-2400.png hd
# then:                    python3 tools/assets/backdrop-ladders.py stack --write
import math
import os
import random
import sys

import bpy

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
HD = 'hd' in argv
OUT = os.path.abspath(next((a for a in argv if a != 'hd'), 'assets/stack/bg-stack-1200.png'))
W, H = (2400, 1600) if HD else (1200, 800)
DIST, LENS = 40.0, 96.0  # the camera: at y = 0 the frame is 15 units by 10
rnd = random.Random(2026)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 48
scene.cycles.use_denoising = False  # this Blender build has no OpenImageDenoiser
scene.cycles.filter_width = 1.7  # soft enough that the small warm panes survive WebP at a phone-friendly size
scene.render.resolution_x, scene.render.resolution_y = W, H
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGB'
scene.view_settings.view_transform = 'Standard'
world = bpy.data.worlds.new('world')
scene.world = world
world.use_nodes = True
world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.0, 0.0, 0.0, 1.0)


def lin(c):
    """'#rrggbb' to linear light."""
    out = []
    for i in (1, 3, 5):
        v = int(c[i:i + 2], 16) / 255
        out.append(v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4)
    return (*out, 1.0)


_mats = {}


def flat(color, strength=1.0):
    """A self-lit paint: the colour comes out as written."""
    key = (color, strength)
    if key not in _mats:
        m = bpy.data.materials.new('f' + color)
        m.use_nodes = True
        nd, ln = m.node_tree.nodes, m.node_tree.links
        nd.clear()
        e = nd.new('ShaderNodeEmission')
        e.inputs['Color'].default_value = lin(color)
        e.inputs['Strength'].default_value = strength
        out = nd.new('ShaderNodeOutputMaterial')
        ln.new(e.outputs['Emission'], out.inputs['Surface'])
        _mats[key] = m
    return _mats[key]


def mesh(name, verts, faces, mats, index=None):
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    for m in mats:
        me.materials.append(m)
    if index:
        for p, i in zip(me.polygons, index):
            p.material_index = i
    o = bpy.data.objects.new(name, me)
    scene.collection.objects.link(o)
    return o


def block(x0, x1, z0, z1, y, depth, front, left, right, top):
    """A box whose four seen faces each take their own paint."""
    v = [(x0, y, z0), (x1, y, z0), (x1, y, z1), (x0, y, z1), (x0, y + depth, z0), (x1, y + depth, z0), (x1, y + depth, z1), (x0, y + depth, z1)]
    f = [(0, 1, 2, 3), (4, 0, 3, 7), (1, 5, 6, 2), (3, 2, 6, 7)]
    mesh('block', v, f, [flat(front), flat(left), flat(right), flat(top)], [0, 1, 2, 3])


def quad(x0, x1, z0, z1, y, m):
    return mesh('quad', [(x0, y, z0), (x1, y, z0), (x1, y, z1), (x0, y, z1)], [(0, 1, 2, 3)], [m])


def disc(x, z, y, r, m, n=24):
    return mesh('disc', [(x + r * math.cos(2 * math.pi * i / n), y, z + r * math.sin(2 * math.pi * i / n)) for i in range(n)], [tuple(range(n))], [m])


def ball(x, y, z, r, m):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=(x, y, z), segments=24, ring_count=12)
    o = bpy.context.active_object
    o.data.materials.append(m)
    return o


def span(y):
    """How much wider the frame is at depth y than at y = 0."""
    return (DIST + y) / DIST


def nodes_mat(name):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    m.node_tree.nodes.clear()
    return m, m.node_tree.nodes, m.node_tree.links


# ---- the sky: ember at the horizon, through rose and violet, to indigo
SKY_Y = 12.0
sk = span(SKY_Y)
m, nd, ln = nodes_mat('sky')
tex = nd.new('ShaderNodeTexCoord')
sep = nd.new('ShaderNodeSeparateXYZ')
rng = nd.new('ShaderNodeMapRange')
rng.inputs['From Min'].default_value = -5.0 * sk
rng.inputs['From Max'].default_value = 5.0 * sk
ramp = nd.new('ShaderNodeValToRGB')
stops = [(0.0, '#ff9a5c'), (0.17, '#f2708a'), (0.31, '#c45fae'), (0.46, '#8b4fb4'), (0.66, '#5a3592'), (1.0, '#241352')]
els = ramp.color_ramp.elements
els[0].position, els[0].color = stops[0][0], lin(stops[0][1])
els[1].position, els[1].color = stops[-1][0], lin(stops[-1][1])
for pos, col in stops[1:-1]:
    els.new(pos).color = lin(col)
em = nd.new('ShaderNodeEmission')
out = nd.new('ShaderNodeOutputMaterial')
ln.new(tex.outputs['Object'], sep.inputs['Vector'])
ln.new(sep.outputs['Z'], rng.inputs['Value'])
ln.new(rng.outputs['Result'], ramp.inputs['Fac'])
ln.new(ramp.outputs['Color'], em.inputs['Color'])
ln.new(em.outputs['Emission'], out.inputs['Surface'])
quad(-12, 12, -8, 8, SKY_Y, m)

# ---- stars, thinning toward the glow
for _ in range(170):
    t = rnd.random() ** 1.7
    x, z = rnd.uniform(-7.6, 7.6) * sk, (5.0 - t * 5.2) * sk
    r = rnd.choice((0.008, 0.01, 0.012, 0.014, 0.022)) * (1.0 - 0.5 * t)
    disc(x, z, SKY_Y - 0.05, r * sk, flat(rnd.choice(('#ffffff', '#cfd8ff', '#fff0d8', '#b9a8e8'))), 8)


def veil(name, x, z, y, wide, high, color, power, inner=0.0):
    """A soft glow: full in the middle (inside `inner` of its radius), gone at the rim."""
    m, nd, ln = nodes_mat(name)
    tex = nd.new('ShaderNodeTexCoord')
    length = nd.new('ShaderNodeVectorMath')
    length.operation = 'LENGTH'
    fade = nd.new('ShaderNodeMapRange')
    fade.inputs['From Min'].default_value = inner
    fade.inputs['From Max'].default_value = 1.0
    fade.inputs['To Min'].default_value = 1.0
    fade.inputs['To Max'].default_value = 0.0
    sq = nd.new('ShaderNodeMath')
    sq.operation = 'POWER'
    sq.inputs[1].default_value = 2.2
    mul = nd.new('ShaderNodeMath')
    mul.operation = 'MULTIPLY'
    mul.inputs[1].default_value = power
    em = nd.new('ShaderNodeEmission')
    em.inputs['Color'].default_value = lin(color)
    clear = nd.new('ShaderNodeBsdfTransparent')
    mix = nd.new('ShaderNodeMixShader')
    out = nd.new('ShaderNodeOutputMaterial')
    ln.new(tex.outputs['Object'], length.inputs[0])
    ln.new(length.outputs['Value'], fade.inputs['Value'])
    ln.new(fade.outputs['Result'], sq.inputs[0])
    ln.new(sq.outputs[0], mul.inputs[0])
    ln.new(mul.outputs[0], mix.inputs['Fac'])
    ln.new(clear.outputs[0], mix.inputs[1])
    ln.new(em.outputs[0], mix.inputs[2])
    ln.new(mix.outputs[0], out.inputs['Surface'])
    o = mesh(name, [(-1, 0, -1), (1, 0, -1), (1, 0, 1), (-1, 0, 1)], [(0, 1, 2, 3)], [m])
    o.location = (x, y, z)
    o.scale = (wide, 1, high)
    return o


# ---- the moon: grey seas and craters on ivory, inside a halo
MX, MZ, MR = 3.25 * sk, 2.55 * sk, 0.72 * sk
veil('halo', MX, MZ, SKY_Y - 0.3, MR * 3.4, MR * 3.4, '#ffe9c8', 0.42, 0.26)
m, nd, ln = nodes_mat('moon')
tex = nd.new('ShaderNodeTexCoord')
seas = nd.new('ShaderNodeTexNoise')
seas.inputs['Scale'].default_value = 2.1 / MR
seas.inputs['Detail'].default_value = 7.0
seas.inputs['Roughness'].default_value = 0.62
ramp = nd.new('ShaderNodeValToRGB')
els = ramp.color_ramp.elements
els[0].position, els[0].color = 0.40, lin('#b9b2c4')
els[1].position, els[1].color = 0.62, lin('#fff6dc')
em = nd.new('ShaderNodeEmission')
out = nd.new('ShaderNodeOutputMaterial')
ln.new(tex.outputs['Object'], seas.inputs['Vector'])
ln.new(seas.outputs['Fac'], ramp.inputs['Fac'])
ln.new(ramp.outputs['Color'], em.inputs['Color'])
ln.new(em.outputs[0], out.inputs['Surface'])
ball(MX, SKY_Y - 0.5, MZ, MR, m)
for cx, cz, cr in ((-0.32, 0.26, 0.13), (0.2, -0.3, 0.1), (0.34, 0.2, 0.06), (-0.12, -0.42, 0.055), (-0.45, -0.1, 0.045), (0.05, 0.45, 0.05)):
    y = SKY_Y - 0.5 - MR * math.sqrt(1 - cx * cx - cz * cz) - 0.02
    disc(MX + cx * MR, MZ + cz * MR, y, cr * MR, flat('#c9c0c8'))
    disc(MX + (cx - 0.02) * MR, MZ + (cz + 0.02) * MR, y - 0.01, cr * MR * 0.72, flat('#d9d2d4'))

# ---- thin banks of cloud, lit from under
for x, z, w, hgt, col, p in ((-4.2, 1.5, 3.6, 0.16, '#ff9ec4', 0.34), (-2.6, 1.22, 2.4, 0.10, '#ffb58f', 0.34), (2.4, 0.55, 4.0, 0.15, '#ff9ec4', 0.28),
                             (5.6, 1.9, 2.6, 0.09, '#c89cf0', 0.3), (-5.8, 3.3, 2.8, 0.1, '#9a78d8', 0.3), (0.6, -0.1, 5.0, 0.2, '#ffc09a', 0.3)):
    for k in range(5):
        veil('cloud', (x + rnd.uniform(-0.5, 0.5) * w) * sk, (z + rnd.uniform(-1, 1) * hgt) * sk, SKY_Y - 0.8 - k * 0.01, w * sk * rnd.uniform(0.35, 0.7),
             hgt * sk * rnd.uniform(0.9, 1.6), col, p)

# ---- the city
WARM = ('#ffd27a', '#ffdf9c', '#ffc266', '#fff0c4')
COOL = ('#a8d4ff', '#d6e8ff')


def windows(x0, x1, z0, z1, y, cell_w, cell_h, dark, lit, share):
    """A grid of panes on a front face: each a dark pane or a lit one, with its mullion."""
    cols = max(1, int((x1 - x0 - 0.08) / cell_w))
    rows = int((z1 - z0 - 0.1) / cell_h)
    pad = (x1 - x0 - cols * cell_w) / 2
    for r in range(rows):
        top = z1 - 0.09 - r * cell_h
        whole = rnd.random() < 0.06  # now and then a whole floor works late
        for c in range(cols):
            a = x0 + pad + c * cell_w + cell_w * 0.2
            b = a + cell_w * 0.6
            on = whole or rnd.random() < share
            col = rnd.choice(COOL if rnd.random() < 0.16 else lit) if on else dark
            quad(a, b, top - cell_h * 0.62, top, y - 0.012, flat(col))
            if on and cell_w > 0.2:
                quad((a + b) / 2 - 0.008, (a + b) / 2 + 0.008, top - cell_h * 0.62, top, y - 0.016, flat('#6a4a50'))


def tank(x, z, y):
    """A water tank on legs under its pointed roof."""
    for dx in (-0.16, 0.14):
        quad(x + dx, x + dx + 0.03, z, z + 0.24, y - 0.02, flat('#120a24'))
    quad(x - 0.2, x + 0.2, z + 0.2, z + 0.58, y - 0.03, flat('#1d1236'))
    for k in (0.27, 0.42, 0.52):
        quad(x - 0.2, x + 0.2, z + k, z + k + 0.015, y - 0.035, flat('#3b2a5c'))
    quad(x + 0.12, x + 0.2, z + 0.2, z + 0.58, y - 0.036, flat('#342350'))
    mesh('roof', [(x - 0.23, y - 0.03, z + 0.58), (x + 0.23, y - 0.03, z + 0.58), (x, y - 0.03, z + 0.8)], [(0, 1, 2)], [flat('#2a1a48')])


def antenna(x, z, y, high):
    quad(x - 0.012, x + 0.012, z, z + high, y, flat('#150c2a'))
    for k in (0.3, 0.6):
        quad(x - 0.09 * (1 - k), x + 0.09 * (1 - k), z + high * k, z + high * k + 0.012, y, flat('#150c2a'))
    veil('beacon', x, z + high, y - 0.05, 0.17, 0.17, '#ff5a5a', 0.75)
    disc(x, z + high, y - 0.07, 0.028, flat('#ff8a80'))


def row(y, widths, heights, front, side_l, side_r, roof, cell, dark, lit, share, gap, extras):
    k = span(y)
    base = -5.0 * k - 0.4
    x = -8.4 * k
    while x < 8.4 * k:
        w = rnd.uniform(*widths)
        high = rnd.uniform(*heights)
        # the middle of the picture stays low, where the tower is built
        if abs(x + w / 2) < 2.0 * k:
            high *= 0.82
        z1 = -5.0 * k + high
        depth = rnd.uniform(0.6, 1.1)
        block(x, x + w, base, z1, y, depth, front, side_l, side_r, roof)
        windows(x, x + w, max(base, -5.0 * k), z1, y, cell[0], cell[1], dark, lit, share)
        quad(x - 0.02, x + w + 0.02, z1 - 0.035, z1 + 0.02, y - 0.02, flat(roof))  # the cornice catching the sky
        tier = rnd.random()
        top, tx0, tx1 = z1, x, x + w
        if extras and tier < 0.4 and w > 0.9:  # a setback storey or two
            for _ in range(rnd.choice((1, 1, 2))):
                inset = (tx1 - tx0) * rnd.uniform(0.14, 0.24)
                tx0, tx1 = tx0 + inset, tx1 - inset
                up = rnd.uniform(0.3, 0.6)
                block(tx0, tx1, top, top + up, y + 0.05, depth * 0.7, front, side_l, side_r, roof)
                windows(tx0, tx1, top, top + up, y + 0.05, cell[0], cell[1], dark, lit, share)
                top += up
                quad(tx0 - 0.02, tx1 + 0.02, top - 0.03, top + 0.02, y + 0.03, flat(roof))
        if extras:
            pick = rnd.random()
            if pick < 0.3:
                tank((tx0 + tx1) / 2 + rnd.uniform(-0.12, 0.12), top, y)
            elif pick < 0.55:
                antenna(rnd.uniform(tx0 + 0.15, tx1 - 0.15), top, y, rnd.uniform(0.45, 0.95))
            elif pick < 0.75:
                quad(tx0 + 0.12, tx0 + 0.42, top, top + 0.14, y - 0.02, flat('#1b1034'))  # plant on the roof
        x += w + rnd.uniform(*gap)


# far off, paled by the air; then the middle row; then the near blocks
row(8.0, (0.5, 1.2), (2.4, 5.0), '#6b3f8e', '#613985', '#7a4a98', '#9c62a8', (0.17, 0.2), '#77489a', ('#f6c0a0', '#e8b0c0'), 0.16, (-0.1, 0.25), False)
for x, high in ((-5.2, 5.6), (4.4, 5.2), (-1.7, 4.5)):  # three landmarks with spires
    k = span(8.3)
    z1 = -5.0 * k + high
    block(x, x + 0.6, -6.6, z1, 8.3, 0.6, '#6b3f8e', '#613985', '#7a4a98', '#9c62a8')
    windows(x, x + 0.6, -5.0 * k, z1, 8.3, 0.15, 0.2, '#77489a', ('#f6c0a0',), 0.2)
    block(x + 0.14, x + 0.46, z1, z1 + 0.35, 8.32, 0.3, '#6b3f8e', '#613985', '#7a4a98', '#9c62a8')
    mesh('spire', [(x + 0.24, 8.3, z1 + 0.35), (x + 0.36, 8.3, z1 + 0.35), (x + 0.3, 8.3, z1 + 1.15)], [(0, 1, 2)], [flat('#7a4a98')])
veil('haze', 0.0, -5.2 * span(5.5), 5.5, 16.0, 3.2, '#e27aa0', 0.55, 0.1)
row(3.5, (0.7, 1.4), (1.7, 3.9), '#33195c', '#2a1350', '#4a2874', '#7c4a94', (0.2, 0.25), '#3f2168', WARM, 0.2, (0.0, 0.3), True)
veil('haze2', 0.0, -5.4 * span(2.0), 2.0, 14.0, 1.9, '#b0508c', 0.4, 0.1)
row(0.0, (0.95, 1.7), (0.9, 2.5), '#150a2c', '#0e0620', '#2b1650', '#55307a', (0.26, 0.33), '#231342', WARM, 0.26, (0.02, 0.12), True)

# ---- the camera
cam = bpy.data.cameras.new('cam')
cam.lens = LENS
cam.sensor_width = 36.0
co = bpy.data.objects.new('cam', cam)
co.location = (0.0, -DIST, 0.0)
co.rotation_euler = (math.radians(90), 0.0, 0.0)
scene.collection.objects.link(co)
scene.camera = co
scene.cycles.transparent_max_bounces = 24

scene.render.filepath = OUT
os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.render.render(write_still=True)
print('wrote', OUT)
