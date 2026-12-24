# The dealer's props that stand on the card games' felt, path-traced (art lane, 2026-12-24; the owner: "keep generating hyper realistic blender
# assets for the casino"): a black lacquer dealing shoe with a card drawn half out of its mouth, and a discard tray with the dead cards in it.
# The cards wear the casino's own back (assets/cards/back.webp, tools/assets/card-back.py). css/shoeskin.css stands them on the felt.
#
#   blender -b --python tools/assets/table-props.py -- [--samples 128] [--only shoe|discard] [--out assets/table]
# Writes card-shoe.webp (360 x 300) and discard-tray.webp (300 x 240), transparent, with a soft contact shadow baked in. Blender 4.0 (apt), Cycles
# on the CPU; needs python3-pil for the WebP.
import math
import os
import random
import subprocess
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
opt = lambda name, default: argv[argv.index(name) + 1] if name in argv else default
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
OUT = os.path.abspath(opt('--out', os.path.join(ROOT, 'assets', 'table')))
SAMPLES = int(opt('--samples', '128'))
ONLY = opt('--only', '')
CW, CH = 1.0, 1.4  # a card


def rgb(hexa):
    h = hexa.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c) + (1.0,)


def mat(name, color, metallic=0.0, rough=0.4, coat=0.0, transmission=0.0, image=None):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = rgb(color)
    b.inputs['Metallic'].default_value = metallic
    b.inputs['Roughness'].default_value = rough
    b.inputs['Coat Weight'].default_value = coat
    b.inputs['Coat Roughness'].default_value = 0.06
    b.inputs['Transmission Weight'].default_value = transmission
    b.inputs['IOR'].default_value = 1.49
    if image:
        t = nt.nodes.new('ShaderNodeTexImage')
        t.image = bpy.data.images.load(image)
        nt.links.new(t.outputs['Color'], b.inputs['Base Color'])
    return m


def mesh(name, verts, faces, material, bevel=0.0, matrix=None, uv=None):
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    if uv:
        layer = me.uv_layers.new()
        for poly in me.polygons:
            for li in poly.loop_indices:
                layer.data[li].uv = uv[me.loops[li].vertex_index]
    else:
        bm = bmesh.new()
        bm.from_mesh(me)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bm.to_mesh(me)
        bm.free()
    me.materials.append(material)
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    if matrix:
        o.matrix_world = matrix
    if bevel:
        mod = o.modifiers.new('bevel', 'BEVEL')
        mod.width, mod.segments, mod.limit_method = bevel, 3, 'ANGLE'
    return o


def side_prism(x0, x1, profile, material, bevel=0.02, matrix=None):
    """A wall or lid drawn in the shoe's side view (y, z) and pushed from x0 to x1."""
    n = len(profile)
    verts = [(x0, y, z) for y, z in profile] + [(x1, y, z) for y, z in profile]
    faces = [tuple(range(n)), tuple(range(n, 2 * n))[::-1]] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    return mesh('prism', verts, faces, material, bevel, matrix)


def box(x0, x1, y0, y1, z0, z1, material, bevel=0.02, matrix=None):
    return side_prism(x0, x1, [(y0, z0), (y1, z0), (y1, z1), (y0, z1)], material, bevel, matrix)


def card_face(matrix, material):
    """One card's printed side, facing local +z, rounded corners, the back picture across it."""
    r, pts = 0.07, []
    for cx, cy, a0 in ((CW / 2 - r, CH / 2 - r, 0), (-CW / 2 + r, CH / 2 - r, 90), (-CW / 2 + r, -CH / 2 + r, 180), (CW / 2 - r, -CH / 2 + r, 270)):
        for k in range(6):
            a = math.radians(a0 + 18 * k)
            pts.append((cx + r * math.cos(a), cy + r * math.sin(a), 0.0))
    uv = [((x / CW) + 0.5, (y / CH) + 0.5) for x, y, _ in pts]
    return mesh('face', pts, [tuple(range(len(pts)))], material, 0.0, matrix, uv)


def cylinder(p, axis, radius, depth, material, bevel=0.015):
    bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=radius, depth=depth, location=p)
    o = bpy.context.object
    o.rotation_euler = Vector(axis).to_track_quat('Z', 'Y').to_euler()
    o.data.materials.append(material)
    for f in o.data.polygons:
        f.use_smooth = True
    o.data.use_auto_smooth = True
    mod = o.modifiers.new('bevel', 'BEVEL')
    mod.width, mod.segments, mod.limit_method = bevel, 3, 'ANGLE'
    return o


def shoe(turn):
    random.seed(7)
    R = Matrix.Rotation(turn, 4, 'Z')
    lacquer = mat('lacquer', '#08070a', rough=0.18, coat=0.35)
    brass = mat('brass', '#d9b465', metallic=1.0, rough=0.24)
    chrome = mat('chrome', '#d8dbe2', metallic=1.0, rough=0.14)
    velvet = mat('lining', '#4a0f16', rough=0.85)
    stock = mat('stock', '#efe9dc', rough=0.6)
    edge = mat('edge', '#c9c2b2', rough=0.6)
    back = mat('back', '#ffffff', rough=0.3, coat=0.25, image=os.path.join(ROOT, 'assets', 'cards', 'back.webp'))
    # the floor of the box and its two walls: low at the mouth (-y), high at the far end
    box(-0.66, 0.66, -1.25, 1.2, 0.0, 0.14, lacquer, 0.04, R)
    box(-0.56, 0.56, -0.5, 1.12, 0.14, 0.16, velvet, 0.0, R)
    wall = [(-1.25, 0.14), (1.2, 0.14), (1.2, 0.92), (-0.35, 0.92), (-1.25, 0.3)]
    for x0, x1 in ((-0.66, -0.56), (0.56, 0.66)):
        side_prism(x0, x1, wall, lacquer, 0.025, R)
        # a brass rail along the top of each wall
        side_prism(x0 + 0.02, x1 - 0.02, [(-0.34, 0.92), (1.19, 0.92), (1.19, 0.955), (-0.35, 0.955)], brass, 0.012, R)
    box(-0.66, 0.66, 1.12, 1.2, 0.14, 0.92, lacquer, 0.025, R)
    # the hood over the mouth: a sloped lacquer lid with a slot under its lip
    side_prism(-0.66, 0.66, [(-1.22, 0.34), (-0.34, 0.94), (-0.34, 1.02), (-0.5, 1.0), (-1.27, 0.46)], lacquer, 0.03, R)
    side_prism(-0.67, 0.67, [(-1.27, 0.45), (-1.19, 0.505), (-1.215, 0.54), (-1.295, 0.485)], brass, 0.012, R)
    # the house medallion on the hood
    slope = Vector((0.0, 0.54, -0.77)).normalized()  # the hood's outward normal
    at = R @ Vector((0.0, -0.84, 0.75))
    cylinder(at, R.to_3x3() @ Vector((0.0, -0.57, 0.82)), 0.2, 0.05, brass, 0.02)
    cylinder(at + (R.to_3x3() @ Vector((0.0, -0.57, 0.82))) * 0.03, R.to_3x3() @ Vector((0.0, -0.57, 0.82)), 0.1, 0.03, chrome, 0.012)
    # the pack: cards standing on edge, leaning back, seen from above as a ribbed block
    lean = math.radians(18)
    y = -0.42
    while y < 0.6:
        M = R @ Matrix.Translation((random.uniform(-0.006, 0.006), y, 0.16)) @ Matrix.Rotation(-lean, 4, 'X')
        h = 0.86 + random.uniform(-0.008, 0.008)
        box(-0.53, 0.53, 0.0, 0.013, 0.0, h, stock if random.random() > 0.3 else edge, 0.0, M)
        y += 0.019
    # the last card shows its back to the far end
    M = R @ Matrix.Translation((0.0, y + 0.004, 0.16)) @ Matrix.Rotation(-lean, 4, 'X')
    card_face(M @ Matrix.Translation((0, 0.02, 0.62)) @ Matrix.Rotation(-math.pi / 2, 4, 'X') @ Matrix.Rotation(math.pi, 4, 'Z') @ Matrix.Scale(0.98, 4), back)
    # the roller weight that leans on the pack
    cylinder(R @ Vector((0.0, y + 0.3, 0.42)), R.to_3x3() @ Vector((1, 0, 0)), 0.2, 1.06, chrome, 0.04)
    box(-0.3, 0.3, y + 0.28, y + 0.46, 0.16, 0.3, lacquer, 0.03, R)
    # a card drawn half out of the mouth, lying on the cloth
    M = R @ Matrix.Translation((0.02, -1.5, 0.155)) @ Matrix.Rotation(math.radians(2.5), 4, 'Z') @ Matrix.Rotation(math.radians(4.5), 4, 'X')
    box(-CW / 2 + 0.02, CW / 2 - 0.02, -0.5, 0.45, -0.014, -0.002, stock, 0.0, M)
    card_face(M @ Matrix.Translation((0, -0.02, 0.0)) @ Matrix.Scale(0.97, 4), back)


def discard(turn):
    random.seed(11)
    R = Matrix.Rotation(turn, 4, 'Z')
    acrylic = mat('acrylic', '#7a0b16', rough=0.04, transmission=0.85)
    lacquer = mat('lacquer', '#08070a', rough=0.18, coat=0.35)
    brass = mat('brass', '#d9b465', metallic=1.0, rough=0.24)
    stock = mat('stock', '#efe9dc', rough=0.6)
    edge = mat('edge', '#c9c2b2', rough=0.6)
    back = mat('back', '#ffffff', rough=0.3, coat=0.25, image=os.path.join(ROOT, 'assets', 'cards', 'back.webp'))
    box(-0.66, 0.66, -0.86, 0.86, 0.0, 0.1, lacquer, 0.035, R)
    # two walls make the L: the far one and the left one, red acrylic with a brass cap
    box(-0.66, 0.66, 0.76, 0.86, 0.1, 0.72, acrylic, 0.03, R)
    box(-0.66, -0.56, -0.86, 0.76, 0.1, 0.72, acrylic, 0.03, R)
    box(-0.665, 0.665, 0.75, 0.87, 0.72, 0.76, brass, 0.012, R)
    box(-0.67, -0.55, -0.87, 0.75, 0.72, 0.76, brass, 0.012, R)
    z = 0.1
    for i in range(26):
        M = R @ Matrix.Translation((0.05 + random.uniform(-0.025, 0.025), -0.03 + random.uniform(-0.035, 0.035), z)) @ Matrix.Rotation(math.radians(random.uniform(-3.5, 3.5)), 4, 'Z')
        box(-CW / 2, CW / 2, -CH / 2, CH / 2, 0.0, 0.0125, stock if i % 3 else edge, 0.0, M)
        z += 0.014
    card_face(M @ Matrix.Translation((0, 0, 0.016)) @ Matrix.Scale(0.975, 4), back)


def sun(energy, elev, azim, color, angle):
    d = bpy.data.lights.new('s', 'SUN')
    d.energy, d.color, d.angle = energy, color, math.radians(angle)
    o = bpy.data.objects.new('s', d)
    bpy.context.collection.objects.link(o)
    e, a = math.radians(elev), math.radians(azim)
    o.rotation_euler = (-Vector((math.cos(e) * math.cos(a), math.cos(e) * math.sin(a), math.sin(e)))).to_track_quat('-Z', 'Y').to_euler()


def render(name, build, turn, ortho, aim, size, out_size):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = SAMPLES
    sc.cycles.use_denoising = False
    sc.cycles.sample_clamp_indirect = 6
    sc.render.resolution_x, sc.render.resolution_y = size
    sc.render.film_transparent = True
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    sc.view_settings.view_transform = 'Standard'
    build(math.radians(turn))
    bpy.ops.mesh.primitive_plane_add(size=40)
    bpy.context.object.is_shadow_catcher = True
    cam = bpy.data.cameras.new('cam')
    cam.type = 'ORTHO'
    cam.ortho_scale = ortho
    co = bpy.data.objects.new('cam', cam)
    bpy.context.collection.objects.link(co)
    elev = math.radians(52)
    d = Vector((0.0, -math.cos(elev), math.sin(elev)))
    co.location = Vector(aim) + d * 12
    co.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
    sc.camera = co
    world = bpy.data.worlds.new('w')
    sc.world = world
    world.use_nodes = True
    nt = world.node_tree
    bg = nt.nodes['Background']
    tc = nt.nodes.new('ShaderNodeTexCoord')
    n = nt.nodes.new('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = 1.9
    nt.links.new(tc.outputs['Generated'], n.inputs['Vector'])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    el = ramp.color_ramp.elements
    el[0].position, el[0].color = 0.38, (0.09, 0.08, 0.09, 1)
    el[1].position, el[1].color = 0.68, (0.95, 0.86, 0.74, 1)
    nt.links.new(n.outputs['Fac'], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], bg.inputs['Color'])
    sun(2.4, 52, 130, (1.0, 0.94, 0.84), 25)
    sun(0.7, 35, -40, (0.82, 0.88, 1.0), 40)
    png = os.path.join(os.environ.get('TMPDIR', '/tmp'), name + '.png')
    sc.render.filepath = png
    bpy.ops.render.render(write_still=True)
    os.makedirs(OUT, exist_ok=True)
    dst = os.path.join(OUT, name + '.webp')
    finish = ('import sys\nfrom PIL import Image\nim = Image.open(sys.argv[1]).convert("RGBA").resize((int(sys.argv[3]), int(sys.argv[4])), Image.LANCZOS)\n'
              'a = im.getchannel("A")\nbase = max(a.getpixel(p) for p in ((2, 2), (im.width - 3, 2), (2, im.height - 3), (im.width - 3, im.height - 3))) + 4\n'
              'a = a.point(lambda v: max(0, round((v - base) * 255 / (255 - base))))\nfrom PIL import ImageChops\nramp = Image.new("L", im.size, 255)\npx = ramp.load()\n'
              '[px.__setitem__((x, y), min(255, min(x, y, im.width - 1 - x, im.height - 1 - y) * 16)) for y in range(im.height) for x in range(im.width)]\n'
              'soft = a.point(lambda v: 255 if v > 200 else 0)\na = Image.composite(a, ImageChops.multiply(a, ramp), soft)\nim.putalpha(a)\nim.save(sys.argv[2], "WEBP", quality=88, alpha_quality=92, method=6)\n'
              'print("box", a.getbbox(), im.size)\n')
    subprocess.check_call(['/usr/bin/python3', '-I', '-c', finish, png, dst, str(out_size[0]), str(out_size[1])])
    print('WROTE', dst, os.path.getsize(dst))


if ONLY in ('', 'shoe'):
    render('card-shoe', shoe, -32, 4.1, (-0.12, -0.2, 0.3), (720, 600), (360, 300))
if ONLY in ('', 'discard'):
    render('discard-tray', discard, 14, 2.75, (0.0, 0.0, 0.3), (600, 480), (300, 240))
