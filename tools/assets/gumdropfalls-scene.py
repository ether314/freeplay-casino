# Gumdrop Falls scenery (2026-12-13): the candy-cane frame around the grid, the logo, and the candy valley behind the stage, each modeled
# here from primitives and rendered with Cycles. Original work: nothing is traced or imported. The sweets and the light rig come from
# gumdropfalls-symbols.py, which this file imports.
#
# Run from the repo root (Blender 4.0, apt: blender):
#   blender -b --python tools/assets/gumdropfalls-scene.py -- <out dir> --font <LilitaOne.ttf> [--only clouds,frame,logo,backdrop,backdrop-tall,backdrop-night,backdrop-tall-night] [--samples 160] [--percent 100]
# The font is the site's own display face (assets/fonts/lilita-one.woff2, OFL). Blender reads TTF, so unpack it once:
#   python3 -c "from fontTools.ttLib import TTFont; f = TTFont('assets/fonts/lilita-one.woff2'); f.flavor = None; f.save('LilitaOne.ttf')"
# The PNGs are raw renders. tools/assets/gumdropfalls-finish.py --scene <out dir> outlines the logo and writes the web copies.
import importlib.util
import math
import os
import random
import sys

import bmesh
import bpy
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('gumdropfalls_symbols', os.path.join(HERE, 'gumdropfalls-symbols.py'))
sym = importlib.util.module_from_spec(spec)
spec.loader.exec_module(sym)

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []


def arg(name, default):
    return argv[argv.index(name) + 1] if name in argv else default


OUT = os.path.abspath(argv[0] if argv and not argv[0].startswith('--') else 'assets/gumdropfalls/raw-scene')
ONLY = [s for s in arg('--only', '').split(',') if s]
SAMPLES = int(arg('--samples', 160))
PERCENT = int(arg('--percent', 100))  # a quick look: --percent 40 --samples 24
FONT = arg('--font', '')
PI = math.pi
sym.SAMPLES = SAMPLES


def wrap(root, loc=(0.0, 0.0, 0.0), scale=1.0, rot=(0.0, 0.0, 0.0)):
    """Places a built piece (its own root keeps the pose the symbol picture uses)."""
    holder = sym.link(bpy.data.objects.new(root.name + 'Holder', None))
    root.parent = holder
    holder.location = loc
    holder.scale = (scale, scale, scale)
    holder.rotation_euler = rot
    return holder


# ---------------------------------------------------------------------------------------------
# a striped tube: a round tube along a path, with candy-cane stripes that wind around it
# ---------------------------------------------------------------------------------------------
def stripe_material(name, pairs, base=(1.0, 1.0, 1.0), stripe=(1.0, 0.03, 0.26), thin=(1.0, 0.25, 0.5), twist=1.0):
    """Stripes from the tube's own UVs: u runs along the path (0..1), v around the tube (0..1). `pairs` stripes along the whole path."""
    mat, p, tree = sym.principled(name)
    nodes, links = tree.nodes, tree.links
    uv = nodes.new('ShaderNodeUVMap')
    sep = nodes.new('ShaderNodeSeparateXYZ')
    links.new(uv.outputs['UV'], sep.inputs['Vector'])
    along = nodes.new('ShaderNodeMath')
    along.operation = 'MULTIPLY'
    along.inputs[1].default_value = float(pairs)
    links.new(sep.outputs['X'], along.inputs[0])
    around = nodes.new('ShaderNodeMath')
    around.operation = 'MULTIPLY'
    around.inputs[1].default_value = twist
    links.new(sep.outputs['Y'], around.inputs[0])
    add = nodes.new('ShaderNodeMath')
    add.operation = 'ADD'
    links.new(along.outputs[0], add.inputs[0])
    links.new(around.outputs[0], add.inputs[1])
    frac = nodes.new('ShaderNodeMath')
    frac.operation = 'FRACT'
    links.new(add.outputs[0], frac.inputs[0])
    ramp = nodes.new('ShaderNodeValToRGB')
    sym.fill_ramp(ramp, [(0.0, stripe), (0.42, base), (0.6, thin), (0.69, base)], constant=True)
    links.new(frac.outputs[0], ramp.inputs['Fac'])
    links.new(ramp.outputs['Color'], p.inputs['Base Color'])
    p.inputs['Roughness'].default_value = 0.14
    p.inputs['Coat Weight'].default_value = 1.0
    p.inputs['Coat Roughness'].default_value = 0.04
    links.new(ramp.outputs['Color'], p.inputs['Emission Color'])
    p.inputs['Emission Strength'].default_value = 0.06
    return mat


def striped_tube(name, path, radius, mat, closed=False, around=28):
    """`path` is a list of points. Builds the tube ring by ring, with u = distance along the path and v = angle around it."""
    pts = [Vector(p) for p in path]
    n = len(pts)
    dist = [0.0]
    last = n if closed else n - 1
    for i in range(last):
        dist.append(dist[-1] + (pts[(i + 1) % n] - pts[i]).length)
    total = dist[-1]
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new('UVMap')
    rings = []
    for i in range(n):
        prev = pts[(i - 1) % n] if (closed or i > 0) else pts[i]
        nxt = pts[(i + 1) % n] if (closed or i < n - 1) else pts[i]
        tangent = (nxt - prev).normalized()
        # the path lies in the XZ plane: one normal is in that plane, the other is Y
        side = Vector((tangent.z, 0.0, -tangent.x))
        if side.length < 1e-6:
            side = Vector((1.0, 0.0, 0.0))
        side.normalize()
        up = Vector((0.0, 1.0, 0.0))
        rings.append([bm.verts.new(pts[i] + radius * (math.cos(2 * PI * j / around) * side + math.sin(2 * PI * j / around) * up)) for j in range(around)])
    for i in range(last):
        a, b = rings[i], rings[(i + 1) % n]
        u0, u1 = dist[i] / total, dist[i + 1] / total
        for j in range(around):
            k = (j + 1) % around
            face = bm.faces.new((a[j], b[j], b[k], a[k]))
            face.smooth = True
            v0, v1 = j / around, (j + 1) / around
            for loop, uv in zip(face.loops, ((u0, v0), (u1, v0), (u1, v1), (u0, v1))):
                loop[uv_layer].uv = uv
    if not closed:
        for ring, flip in ((rings[0], True), (rings[-1], False)):
            cap = bm.faces.new(list(reversed(ring)) if flip else ring)
            for loop in cap.loops:
                loop[uv_layer].uv = (0.0, 0.0)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    obj = sym.link(bpy.data.objects.new(name, me))
    obj.data.materials.append(mat)
    return obj, total


def rounded_rect(half_w, half_h, radius, step=0.004):
    """Points around a rounded rectangle in the XZ plane, evenly spaced (about `step` apart), counter-clockwise from the right side."""
    pts = []

    def line(a, b):
        length = (Vector(b) - Vector(a)).length
        k = max(1, int(length / step))
        for i in range(k):
            t = i / k
            pts.append((a[0] + (b[0] - a[0]) * t, 0.0, a[1] + (b[1] - a[1]) * t))

    def arc(cx, cz, a0):
        k = max(4, int(radius * PI / 2 / step))
        for i in range(k):
            a = a0 + (PI / 2) * i / k
            pts.append((cx + radius * math.cos(a), 0.0, cz + radius * math.sin(a)))

    w, hh = half_w - radius, half_h - radius
    line((half_w, -hh), (half_w, hh))
    arc(w, hh, 0.0)
    line((w, half_h), (-w, half_h))
    arc(-w, hh, PI / 2)
    line((-half_w, hh), (-half_w, -hh))
    arc(-w, -hh, PI)
    line((-w, -half_h), (w, -half_h))
    arc(w, -hh, 3 * PI / 2)
    return pts


# ---------------------------------------------------------------------------------------------
# the frame: a candy-cane tube around a 3:2 grid. The design is 1500 by 1030 with a 45 px tube (css/gumdropfalls.css, .gdf-frame);
# the picture is 1560 by 1072, which leaves 18 px (1.2%) of margin each side and 12.75 px (1.238%) above and below.
# ---------------------------------------------------------------------------------------------
def render_frame(scene):
    unit = 0.16 / 100.0  # one design pixel, so the symbols' light rig fits the frame
    scene.render.resolution_x = 1560
    scene.render.resolution_y = 1072
    cam = scene.camera
    cam.location = (0.0, -10.0, 0.0)
    sym.look_at(cam, (0.0, 0.0, 0.0))
    cam.data.ortho_scale = 1536 * unit
    tube_r = 22.5 * unit
    path = rounded_rect((750 - 22.5) * unit, (515 - 22.5) * unit, (66 - 22.5) * unit, step=1.5 * unit)
    mat = stripe_material('Cane', pairs=76)
    striped_tube('Frame', path, tube_r, mat, closed=True, around=32)


# ---------------------------------------------------------------------------------------------
# the logo: GUMDROP over FALLS in the site's display face, a sugar gumdrop for the O, a gold star each side of FALLS
# ---------------------------------------------------------------------------------------------
def letter(font, ch, size, mat):
    curve = bpy.data.curves.new('Letter' + ch, 'FONT')
    curve.body = ch
    curve.font = font
    curve.size = size
    curve.align_x = 'CENTER'
    curve.extrude = size * 0.11
    curve.bevel_depth = size * 0.035
    curve.bevel_resolution = 5
    curve.resolution_u = 10
    obj = sym.link(bpy.data.objects.new('Letter' + ch, curve))
    obj.rotation_euler = (PI / 2, 0.0, 0.0)
    obj.data.materials.append(mat)
    return obj


def set_line(font, text, size, mat, baseline, arc, tilt, gap, slot=None):
    """Lays a word out centred on x = 0. Returns {index: (x, z, width)} for the letters named in `slot` (left empty for a sweet)."""
    objs = []
    for ch in text:
        obj = letter(font, ch, size, mat)
        objs.append(obj)
    bpy.context.view_layer.update()
    widths = [o.dimensions.x for o in objs]
    total = sum(widths) + gap * (len(objs) - 1)
    x = -total / 2
    slots = {}
    for i, (obj, w) in enumerate(zip(objs, widths)):
        cx = x + w / 2
        t = cx / (total / 2)
        z = baseline + arc * (1 - t * t)
        obj.location = (cx, 0.0, z)
        obj.rotation_euler = (PI / 2, -tilt * t, 0.0)
        if slot and i in slot:
            slots[i] = (cx, z, w)
            bpy.data.objects.remove(obj, do_unlink=True)
        x += w + gap
    return slots, total


def render_logo(scene):
    if not FONT or not os.path.exists(FONT):
        raise SystemExit('the logo needs --font <LilitaOne.ttf> (see the top of this file)')
    font = bpy.data.fonts.load(FONT)
    scene.render.resolution_x = 1680
    scene.render.resolution_y = 900
    scene.camera.data.ortho_scale = 2.9
    pink = sym.ramp_material('LogoPink', [(0.0, (0.7, 0.0, 0.22)), (0.5, (1.0, 0.02, 0.4)), (1.0, (1.0, 0.26, 0.6))], axis='Y', lo=0.0, hi=0.4, rough=0.14, coat=1.0, emit=0.04)
    blue = sym.ramp_material('LogoBlue', [(0.0, (0.0, 0.08, 0.7)), (0.5, (0.0, 0.36, 1.0)), (1.0, (0.22, 0.8, 1.0))], axis='Y', lo=0.0, hi=0.36, rough=0.14, coat=1.0, emit=0.04)
    slots, _ = set_line(font, 'GUMDROP', 0.56, pink, baseline=0.06, arc=0.07, tilt=0.12, gap=0.012, slot={5})
    _, falls_w = set_line(font, 'FALLS', 0.5, blue, baseline=-0.5, arc=-0.03, tilt=-0.07, gap=0.014)
    # the O is a gumdrop: the symbol's own model, sized to the letter's slot
    cx, z, w = slots[5]
    wrap(sym.build_gumdrop(), loc=(cx, -0.02, z + 0.2), scale=w / 1.86 * 1.08, rot=(0.0, 0.0, 0.0))
    for side in (-1, 1):
        wrap(sym.build_goldstar(), loc=(side * (falls_w / 2 + 0.2), 0.0, -0.33), scale=0.115, rot=(0.0, side * -0.25, 0.0))


# ---------------------------------------------------------------------------------------------
# the valley: a violet-to-pink sky, clouds, sugar hills, a syrup fall, lollipop trees and candy canes
# ---------------------------------------------------------------------------------------------
def emission(name, color, strength=1.0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    nodes.clear()
    out = nodes.new('ShaderNodeOutputMaterial')
    em = nodes.new('ShaderNodeEmission')
    em.inputs['Color'].default_value = (*color, 1.0)
    em.inputs['Strength'].default_value = strength
    links.new(em.outputs[0], out.inputs['Surface'])
    return mat, em, mat.node_tree


def sky_material(stops, lo, hi):
    """A wall that glows: `stops` run from world height `lo` to `hi`."""
    mat, em, tree = emission('Sky', (1, 1, 1))
    nodes, links = tree.nodes, tree.links
    geo = nodes.new('ShaderNodeNewGeometry')
    sep = nodes.new('ShaderNodeSeparateXYZ')
    links.new(geo.outputs['Position'], sep.inputs['Vector'])
    rng = nodes.new('ShaderNodeMapRange')
    rng.inputs['From Min'].default_value = lo
    rng.inputs['From Max'].default_value = hi
    links.new(sep.outputs['Z'], rng.inputs['Value'])
    ramp = nodes.new('ShaderNodeValToRGB')
    sym.fill_ramp(ramp, stops)
    links.new(rng.outputs['Result'], ramp.inputs['Fac'])
    links.new(ramp.outputs['Color'], em.inputs['Color'])
    return mat


def plane(name, size_x, size_y, loc, rot, mat):
    bm = bmesh.new()
    bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=0.5)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    obj = sym.link(bpy.data.objects.new(name, me))
    obj.scale = (size_x, size_y, 1.0)
    obj.location = loc
    obj.rotation_euler = rot
    obj.data.materials.append(mat)
    return obj


def soft(name, color, rough=0.5, emit=0.0, coat=0.0):
    mat, p, _ = sym.principled(name)
    p.inputs['Base Color'].default_value = (*color, 1.0)
    p.inputs['Roughness'].default_value = rough
    p.inputs['Coat Weight'].default_value = coat
    if emit:
        p.inputs['Emission Color'].default_value = (*color, 1.0)
        p.inputs['Emission Strength'].default_value = emit
    return mat


def hill(name, loc, scale, color, top, frost=0.62, rough=0.42, emit=0.0):
    """A sugar hill: a squashed ball whose top is iced. `frost` is where the icing starts (0 = the middle, 1 = the top)."""
    mat = sym.ramp_material(name + 'Mat', [(0.0, color), (frost, color), (min(1.0, frost + 0.012), top), (1.0, top)], axis='Z', lo=0.0, hi=1.0, rough=rough, coat=0.3, emit=emit, bump=(2.2, 0.1))
    return sym.sphere(name, radius=1.0, loc=loc, scale=scale, segments=64, rings=32).data.materials.append(mat)


def cloud(rnd, loc, size, mat):
    for i in range(6):
        dx = (i - 2.5) * size * 0.5 + rnd.uniform(-0.1, 0.1) * size
        r = size * rnd.uniform(0.42, 0.7) * (1.0 - abs(i - 2.5) * 0.14)
        s = sym.sphere('Cloud', radius=r, loc=(loc[0] + dx, loc[1] + rnd.uniform(-0.4, 0.4), loc[2] + rnd.uniform(-0.12, 0.2) * size), scale=(1.0, 1.0, 0.82), segments=32, rings=16)
        s.data.materials.append(mat)


def spiral_material(name, colors, turns=2.2, emit=0.08):
    """A pinwheel: bands that wind out from the middle of a disc that faces -Y."""
    mat, p, tree = sym.principled(name)
    nodes, links = tree.nodes, tree.links
    coord = nodes.new('ShaderNodeTexCoord')
    sep = nodes.new('ShaderNodeSeparateXYZ')
    links.new(coord.outputs['Object'], sep.inputs['Vector'])
    ang = nodes.new('ShaderNodeMath')
    ang.operation = 'ARCTAN2'
    links.new(sep.outputs['Z'], ang.inputs[0])
    links.new(sep.outputs['X'], ang.inputs[1])
    norm = nodes.new('ShaderNodeMath')
    norm.operation = 'DIVIDE'
    norm.inputs[1].default_value = 2 * PI
    links.new(ang.outputs[0], norm.inputs[0])
    flat = nodes.new('ShaderNodeCombineXYZ')
    links.new(sep.outputs['X'], flat.inputs['X'])
    links.new(sep.outputs['Z'], flat.inputs['Z'])
    length = nodes.new('ShaderNodeVectorMath')
    length.operation = 'LENGTH'
    links.new(flat.outputs['Vector'], length.inputs[0])
    wind = nodes.new('ShaderNodeMath')
    wind.operation = 'MULTIPLY'
    wind.inputs[1].default_value = turns
    links.new(length.outputs['Value'], wind.inputs[0])
    add = nodes.new('ShaderNodeMath')
    add.operation = 'ADD'
    links.new(norm.outputs[0], add.inputs[0])
    links.new(wind.outputs[0], add.inputs[1])
    scale = nodes.new('ShaderNodeMath')
    scale.operation = 'MULTIPLY'
    scale.inputs[1].default_value = 3.0  # three arms
    links.new(add.outputs[0], scale.inputs[0])
    frac = nodes.new('ShaderNodeMath')
    frac.operation = 'FRACT'
    links.new(scale.outputs[0], frac.inputs[0])
    ramp = nodes.new('ShaderNodeValToRGB')
    sym.fill_ramp(ramp, [(i / len(colors), c) for i, c in enumerate(colors)], constant=True)
    links.new(frac.outputs[0], ramp.inputs['Fac'])
    links.new(ramp.outputs['Color'], p.inputs['Base Color'])
    p.inputs['Roughness'].default_value = 0.16
    p.inputs['Coat Weight'].default_value = 1.0
    links.new(ramp.outputs['Color'], p.inputs['Emission Color'])
    p.inputs['Emission Strength'].default_value = emit
    return mat


def lolly_tree(name, loc, height, radius, colors, white, emit=0.08):
    sym.cylinder(name + 'Stick', radius * 0.09, height, loc=(loc[0], loc[1], loc[2] + height / 2)).data.materials.append(white)
    head = sym.sphere(name + 'Head', radius=1.0, loc=(loc[0], loc[1] - 0.02, loc[2] + height + radius * 0.75), scale=(radius, radius * 0.3, radius), segments=48, rings=24)
    head.data.materials.append(spiral_material(name + 'Swirl', colors, emit=emit))


def candy_cane(name, loc, height, radius, lean, mat_pairs=18):
    """A cane: a straight stem and a hooked top, in the XZ plane, leaning by `lean` radians."""
    pts = []
    stem = int(height / 0.03)
    for i in range(stem):
        pts.append((0.0, 0.0, height * i / stem))
    hook = radius * 3.2
    for i in range(25):
        a = PI * i / 24 * 1.08
        pts.append((hook - hook * math.cos(a), 0.0, height + hook * math.sin(a)))
    obj, _ = striped_tube(name, pts, radius, stripe_material(name + 'Mat', pairs=mat_pairs), closed=False, around=20)
    obj.location = loc
    obj.rotation_euler = (0.0, lean, 0.0)
    return obj


def dome(name, loc, scale, colors):
    profile = [(0.0, -0.66), (0.5, -0.66), (0.7, -0.64), (0.8, -0.56), (0.83, -0.42), (0.8, -0.16), (0.7, 0.2), (0.55, 0.5), (0.36, 0.7), (0.18, 0.79), (0.0, 0.82)]
    body = sym.lathe(name, profile)
    body.data.materials.append(sym.ramp_material(name + 'Mat', [(0.0, colors[0]), (0.55, colors[1]), (1.0, colors[2])], axis='Z', lo=-0.7, hi=0.85, rough=0.32, coat=0.6, emit=0.06, bump=(70.0, 0.35)))
    body.location = (loc[0], loc[1], loc[2] + 0.66 * scale)
    body.scale = (scale, scale, scale)
    return body


# The valley's light. Free spins play at dusk: the same valley under a blue-violet sky with stars, in cool light, with deeper icing on
# the hills and lollipops that glow. `cool` moves each hill's colour that far towards blue; `frost` lowers where the icing starts.
DAY = dict(world=(0.72, 0.5, 1.0), world_s=0.42, sun_e=2.3, sun_c=(1.0, 0.93, 0.9), sun_rot=(54, 0, -36),
           sky=[(0.0, (1.0, 0.62, 0.62)), (0.16, (1.0, 0.36, 0.66)), (0.42, (0.62, 0.16, 0.86)), (0.72, (0.25, 0.08, 0.7)), (1.0, (0.1, 0.03, 0.42))],
           cloud=(1.0, 0.8, 0.93), cloud_emit=0.32, ground=(0.95, 0.3, 0.66), cool=0.0, frost=0.0, far_emit=0.1, tree_emit=0.08, syrup_emit=0.22, stars=0)
DUSK = dict(world=(0.34, 0.4, 1.0), world_s=0.5, sun_e=1.6, sun_c=(0.72, 0.82, 1.0), sun_rot=(58, 0, 30),
            sky=[(0.0, (0.78, 0.62, 1.0)), (0.12, (0.5, 0.42, 1.0)), (0.36, (0.22, 0.18, 0.86)), (0.7, (0.07, 0.05, 0.46)), (1.0, (0.02, 0.015, 0.2))],
            cloud=(0.74, 0.8, 1.0), cloud_emit=0.3, ground=(0.5, 0.42, 0.98), cool=0.5, frost=-0.2, far_emit=0.16, tree_emit=0.55, syrup_emit=0.5, stars=160)


def build_valley(scene, tall, night=False):
    L = DUSK if night else DAY
    tone = lambda c: tuple(a + (b - a) * L['cool'] for a, b in zip(c, (0.25, 0.35, 1.0)))
    scene.render.film_transparent = False
    scene.render.resolution_x, scene.render.resolution_y = (900, 1600) if tall else (1920, 1080)
    scene.render.image_settings.color_mode = 'RGB'
    scene.cycles.max_bounces = 4
    for obj in list(scene.collection.objects):
        if obj.type == 'LIGHT':
            bpy.data.objects.remove(obj, do_unlink=True)
    cam = scene.camera
    cam.data.type = 'PERSP'
    cam.data.lens = 50
    cam.data.sensor_fit = 'VERTICAL' if tall else 'HORIZONTAL'
    cam.data.sensor_width = 36
    cam.data.sensor_height = 40 if tall else 24
    cam.location = (-3.0 if tall else 0.0, -20.0, 3.4)
    sym.look_at(cam, (-3.0 if tall else 0.0, 0.0, 7.2 if tall else 3.2))
    cam.data.clip_end = 400
    sky_top = 62.0 if tall else 27.0
    world = scene.world.node_tree.nodes['Background']
    world.inputs['Color'].default_value = (*L['world'], 1.0)
    world.inputs['Strength'].default_value = L['world_s']
    sun = bpy.data.lights.new('Sun', 'SUN')
    sun.energy = L['sun_e']
    sun.angle = math.radians(10)
    sun.color = L['sun_c']
    sun_obj = sym.link(bpy.data.objects.new('Sun', sun))
    sun_obj.rotation_euler = tuple(math.radians(a) for a in L['sun_rot'])

    rnd = random.Random(20261213)
    # the sky: a wall far behind everything, lit from within, peach at the ground and deep violet at the top of the view (by day)
    sky = sky_material(L['sky'], lo=0.0, hi=sky_top)
    plane('Sky', 500.0, 300.0, (0.0, 90.0, 100.0), (PI / 2, 0.0, 0.0), sky)
    if L['stars']:
        # stars just in front of the sky wall; their own random stream, so the valley is laid out exactly as by day
        star_rnd = random.Random(20261214)
        star_mat = emission('StarMat', (1.0, 0.96, 0.86), 7.0)[0]
        mid, half, top = (-3.0, 27.0, 76.0) if tall else (0.0, 43.0, 28.0)
        for i in range(L['stars'] * (2 if tall else 1)):
            star = sym.sphere(f'Star{i}', radius=star_rnd.uniform(0.045, 0.12) * (star_rnd.random() < 0.12 and 1.7 or 1.0), loc=(mid + star_rnd.uniform(-half, half), 88.0, star_rnd.uniform(8.5, top)), segments=8, rings=4)
            star.data.materials.append(star_mat)
    cloud_mat = soft('CloudMat', L['cloud'], rough=0.9, emit=L['cloud_emit'])
    spots = [((-17.0, 60.0, 12.5), 4.6), ((7.0, 66.0, 17.0), 5.6), ((22.0, 58.0, 11.5), 4.2), ((-31.0, 70.0, 18.5), 6.0), ((-3.0, 56.0, 9.0), 3.0), ((33.0, 72.0, 20.0), 5.4)]
    if tall:
        spots += [((-12.0, 64.0, 30.0), 5.5), ((4.0, 62.0, 40.0), 5.0), ((-6.0, 68.0, 50.0), 6.0), ((6.0, 60.0, 24.0), 3.6)]
    for loc, size in spots:
        cloud(rnd, loc, size, cloud_mat)

    # the ground and the hills, far to near: each nearer row is more saturated
    ground = soft('Ground', L['ground'], rough=0.58, coat=0.12)
    plane('GroundPlane', 500.0, 240.0, (0.0, 40.0, 0.0), (0.0, 0.0, 0.0), ground)
    white = (1.0, 0.93, 0.97)
    hill('FarA', (-27.0, 50.0, -3.0), (17.0, 9.0, 11.5), tone((0.5, 0.3, 0.92)), (0.9, 0.78, 1.0), frost=0.9 + L['frost'], emit=L['far_emit'])
    hill('FarB', (5.0, 54.0, -3.0), (20.0, 9.0, 13.5), tone((0.72, 0.3, 0.9)), (0.95, 0.78, 1.0), frost=0.9 + L['frost'], emit=L['far_emit'])
    hill('FarC', (31.0, 48.0, -3.0), (15.0, 9.0, 10.0), tone((0.4, 0.34, 0.95)), (0.88, 0.8, 1.0), frost=0.88 + L['frost'], emit=L['far_emit'])
    hill('MidA', (-16.5, 28.0, -2.0), (7.5, 5.0, 7.0), tone((0.95, 0.3, 0.62)), white, frost=0.86 + L['frost'])
    hill('MidB', (12.5, 28.0, -2.0), (10.0, 6.0, 6.6), tone((0.1, 0.72, 0.6)), white, frost=0.84 + L['frost'])
    hill('MidC', (-1.0, 34.0, -2.0), (7.5, 5.0, 5.6), tone((0.2, 0.55, 1.0)), white, frost=0.85 + L['frost'])
    hill('NearB', (9.5, 14.0, -1.4), (4.6, 3.4, 3.2), tone((0.5, 0.28, 1.0)), white, frost=0.86 + L['frost'])

    # Gumdrop Falls itself: a tall mint hill, pink syrup pouring down its face into a pool
    hill('Cliff', (-8.6, 19.0, -1.0), (3.9, 3.2, 7.6), tone((0.08, 0.72, 0.56)), white, frost=0.93 + L['frost'])
    syrup = sym.ramp_material('Syrup', [(0.0, (1.0, 0.16, 0.5)), (0.5, (1.0, 0.05, 0.42)), (1.0, (1.0, 0.45, 0.72))], axis='Z', lo=-0.5, hi=0.5, rough=0.08, coat=1.0, emit=L['syrup_emit'], bump=(5.0, 0.5))
    fall = sym.sphere('Fall', radius=1.0, loc=(-8.6, 16.25, 2.7), scale=(1.25, 0.9, 3.9), segments=32, rings=24)
    fall.data.materials.append(syrup)
    pool = sym.sphere('Pool', radius=1.0, loc=(-8.4, 13.6, -0.06), scale=(3.8, 2.4, 0.16), segments=48, rings=16)
    pool.data.materials.append(syrup)
    foam = soft('Foam', (1.0, 0.86, 0.95), rough=0.6, emit=0.3)
    for i in range(12):
        s = sym.sphere('Foam', radius=rnd.uniform(0.28, 0.56), loc=(-8.6 + rnd.uniform(-1.6, 1.6), 14.7 + rnd.uniform(-0.5, 0.5), rnd.uniform(0.05, 0.4)), segments=24, rings=12)
        s.data.materials.append(foam)

    # lollipop trees and candy canes
    stick = soft('Stick', (1.0, 0.95, 0.92), rough=0.4)
    swirls = [[(1.0, 0.05, 0.4), (1.0, 0.95, 0.97)], [(0.0, 0.55, 1.0), (1.0, 0.95, 0.97), (1.0, 0.75, 0.0), (1.0, 0.95, 0.97)], [(0.42, 0.1, 1.0), (1.0, 0.5, 0.8)], [(1.0, 0.36, 0.0), (1.0, 0.9, 0.3)]]
    for i, (x, y, hgt, r) in enumerate([(-4.2, 9.0, 3.0, 1.0), (6.6, 8.5, 3.6, 1.15), (-12.6, 12.5, 2.6, 0.85), (4.2, 14.0, 2.2, 0.75), (11.8, 11.0, 3.0, 0.95), (-14.6, 9.0, 3.4, 1.05), (1.8, 20.0, 2.6, 0.9), (-2.4, 23.0, 2.2, 0.8)]):
        lolly_tree(f'Tree{i}', (x, y, 0.0), hgt, r, swirls[i % len(swirls)], stick, emit=L['tree_emit'])
    for i, (x, y, hgt, lean) in enumerate([(-5.9, 6.8, 2.6, 0.12), (8.5, 6.0, 2.9, -0.14), (14.2, 9.0, 2.4, -0.1), (-11.2, 7.6, 2.2, 0.1)]):
        cane = candy_cane(f'Cane{i}', (x, y, 0.0), hgt, 0.2, lean)
        if x > 0:
            cane.scale = (-1.0, 1.0, 1.0)
    # gumdrops in the grass, nearest the camera
    tints = [((0.7, 0.0, 0.25), (1.0, 0.04, 0.42), (1.0, 0.35, 0.65)), ((0.0, 0.32, 0.7), (0.0, 0.6, 1.0), (0.4, 0.88, 1.0)), ((0.8, 0.32, 0.0), (1.0, 0.6, 0.0), (1.0, 0.88, 0.3)), ((0.25, 0.03, 0.7), (0.48, 0.14, 1.0), (0.75, 0.48, 1.0)), ((0.0, 0.42, 0.1), (0.14, 0.78, 0.18), (0.55, 1.0, 0.45))]
    for i, (x, y, s) in enumerate([(-7.6, 2.0, 1.15), (-4.9, 3.4, 0.8), (7.4, 2.2, 1.2), (5.0, 3.6, 0.85), (-10.4, 4.4, 0.95), (10.2, 4.8, 1.0), (-2.6, 5.4, 0.6), (2.8, 5.8, 0.62), (0.2, 7.5, 0.5)]):
        dome(f'Drop{i}', (x, y, 0.0), s, tints[i % len(tints)])


def render_clouds(scene):
    """Two loose clouds on a clear film, side by side, in the valley's light: the ones that drift across the game's sky."""
    scene.render.film_transparent = True
    scene.render.resolution_x, scene.render.resolution_y = 1400, 400
    scene.render.image_settings.color_mode = 'RGBA'
    scene.cycles.max_bounces = 4
    for obj in list(scene.collection.objects):
        if obj.type == 'LIGHT':
            bpy.data.objects.remove(obj, do_unlink=True)
    world = scene.world.node_tree.nodes['Background']
    world.inputs['Color'].default_value = (0.72, 0.5, 1.0, 1.0)
    world.inputs['Strength'].default_value = 0.42
    sun = bpy.data.lights.new('Sun', 'SUN')
    sun.energy = 2.3
    sun.angle = math.radians(10)
    sun.color = (1.0, 0.93, 0.9)
    sun_obj = sym.link(bpy.data.objects.new('Sun', sun))
    sun_obj.rotation_euler = (math.radians(54), 0.0, math.radians(-36))
    cam = scene.camera
    cam.data.type = 'ORTHO'
    cam.data.ortho_scale = 28.0
    cam.location = (0.0, -40.0, 0.0)
    sym.look_at(cam, (0.0, 0.0, 0.0))
    cam.data.clip_end = 200
    rnd = random.Random(7)
    cloud_mat = soft('CloudMat', (1.0, 0.8, 0.93), rough=0.9, emit=0.32)
    cloud(rnd, (-7.0, 0.0, -0.3), 3.6, cloud_mat)
    cloud(rnd, (7.0, 0.0, -0.3), 3.0, cloud_mat)


TARGETS = {
    'clouds': render_clouds,
    'frame': render_frame,
    'logo': render_logo,
    'backdrop': lambda scene: build_valley(scene, False),
    'backdrop-tall': lambda scene: build_valley(scene, True),
    'backdrop-night': lambda scene: build_valley(scene, False, night=True),
    'backdrop-tall-night': lambda scene: build_valley(scene, True, night=True),
}

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for name, build in TARGETS.items():
        if ONLY and name not in ONLY:
            continue
        scene = sym.reset()
        build(scene)
        scene.render.resolution_percentage = PERCENT
        scene.render.filepath = os.path.join(OUT, name + '.png')
        bpy.ops.render.render(write_still=True)
        print('rendered', name)
