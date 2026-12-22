# The playing cards' back, modeled in Blender and seen from straight above (art lane, 2026-12-22): linen card stock with a white border, a crimson
# field with a raised gold-foil lattice, a double foil frame and a medallion with a diamond. The same layout as the canvas drawing it replaces
# (js/card-art.js cardBackCanvas), in that drawing's pixels: 512 by 716. It reads the same either way up.
#
#   blender -b --python tools/assets/card-back.py -- [--samples 48]
# Writes assets/cards/back.png (the master, 1024 by 1432 halved) and assets/cards/back.webp (512 by 716). Blender 4.0; needs cwebp.
# The webp is lossy q92 (98 KB): js/card-skin.js re-encodes every card picture at 0.92 before it shows it, so a lossless copy (260 KB, the fine
# lines do not pack) would be thrown away at that step. The lattice's spacing (46) is wider than the drawing's was (34) for the same reason.
import math
import os
import subprocess
import sys

import bpy

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []


def opt(name, default):
    return argv[argv.index(name) + 1] if name in argv else default


ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
SAMPLES = int(opt('--samples', '48'))
W, H = 512, 716
M = 30  # the white border


def P(x, y, z=0.0):
    """A point of the card in the drawing's pixels (y down) as a Blender point: 100 px is one unit, the middle of the card is the origin."""
    return ((x - W / 2) / 100, (H / 2 - y) / 100, z)


def linear(hexcolor):
    def ch(v):
        s = v / 255
        return s / 12.92 if s <= 0.04045 else ((s + 0.055) / 1.055) ** 2.4
    return tuple(ch(int(hexcolor[i:i + 2], 16)) for i in (1, 3, 5))


def material(name, color, rough, metallic=0.0, linen=0.0, spec=0.35):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metallic
    b.inputs['Specular IOR Level'].default_value = spec
    if linen:
        # the weave of linen-finish stock: two sets of fine ridges, one across and one down
        coords = nt.nodes.new('ShaderNodeTexCoord')
        waves = []
        for axis in ('X', 'Y'):
            w = nt.nodes.new('ShaderNodeTexWave')
            w.wave_type = 'BANDS'
            w.bands_direction = axis
            w.inputs['Scale'].default_value = 3.6
            w.inputs['Distortion'].default_value = 1.4
            w.inputs['Detail'].default_value = 2
            w.inputs['Detail Scale'].default_value = 3
            nt.links.new(coords.outputs['Object'], w.inputs['Vector'])
            waves.append(w)
        add = nt.nodes.new('ShaderNodeMath')
        add.operation = 'MULTIPLY'
        nt.links.new(waves[0].outputs['Fac'], add.inputs[0])
        nt.links.new(waves[1].outputs['Fac'], add.inputs[1])
        bump = nt.nodes.new('ShaderNodeBump')
        bump.inputs['Strength'].default_value = linen
        bump.inputs['Distance'].default_value = 0.02
        nt.links.new(add.outputs[0], bump.inputs['Height'])
        nt.links.new(bump.outputs['Normal'], b.inputs['Normal'])
    return m


def link(o):
    bpy.context.collection.objects.link(o)
    return o


def rounded(x, y, w, h, r, steps=10):
    """The outline of a rounded rectangle in card pixels, clockwise."""
    pts = []
    for cx, cy, a0 in ((x + w - r, y + r, -90), (x + w - r, y + h - r, 0), (x + r, y + h - r, 90), (x + r, y + r, 180)):
        for i in range(steps + 1):
            a = math.radians(a0 + 90 * i / steps)
            pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return pts


def flat(name, outline, z, mat):
    me = bpy.data.meshes.new(name)
    verts = [P(x, y, z) for x, y in outline]
    me.from_pydata(verts, [], [tuple(range(len(verts)))[::-1]])
    me.update()
    me.materials.append(mat)
    return link(bpy.data.objects.new(name, me))


def wire(name, outline, z, radius_px, mat, closed=True):
    """A raised round line (foil thickness) along `outline`."""
    cu = bpy.data.curves.new(name, 'CURVE')
    cu.dimensions = '3D'
    cu.bevel_depth = radius_px / 100
    cu.bevel_resolution = 3
    cu.use_fill_caps = True
    sp = cu.splines.new('POLY')
    sp.points.add(len(outline) - 1)
    for p, (x, y) in zip(sp.points, outline):
        p.co = (*P(x, y, z), 1)
    sp.use_cyclic_u = closed
    cu.materials.append(mat)
    return link(bpy.data.objects.new(name, cu))


def clip(x0, y0, x1, y1, box):
    """The part of the segment inside `box` (Liang-Barsky), or None."""
    bx0, by0, bx1, by1 = box
    dx, dy = x1 - x0, y1 - y0
    t0, t1 = 0.0, 1.0
    for p, q in ((-dx, x0 - bx0), (dx, bx1 - x0), (-dy, y0 - by0), (dy, by1 - y0)):
        if p == 0:
            if q < 0:
                return None
            continue
        t = q / p
        if p < 0:
            t0 = max(t0, t)
        else:
            t1 = min(t1, t)
    if t0 >= t1:
        return None
    return (x0 + t0 * dx, y0 + t0 * dy), (x0 + t1 * dx, y0 + t1 * dy)


bpy.ops.wm.read_factory_settings(use_empty=True)
s = bpy.context.scene
stock = material('stock', linear('#f6f1e4'), 0.55, linen=0.35)
crimson = material('crimson', linear('#8f0a1f'), 0.55, linen=0.30, spec=0.15)
crimson_deep = material('crimson-deep', linear('#6b0816'), 0.45, linen=0.20, spec=0.2)
foil = material('foil', (0.93, 0.66, 0.24), 0.24, metallic=1.0)
foil_fine = material('foil-fine', (0.62, 0.37, 0.12), 0.34, metallic=1.0)

flat('card', [(0, 0), (W, 0), (W, H), (0, H)], 0.0, stock)
flat('field', rounded(M, M, W - 2 * M, H - 2 * M, 22), 0.004, crimson)

# the lattice: two sets of fine diagonal foil lines, clipped to the field, and a bead in each diamond
box = (M + 6, M + 6, W - M - 6, H - M - 6)
cx, cy = W / 2, H / 2
STEP = 46
for k in range(-22, 23):
    for slope in (1, -1):
        # lines through the middle of the card shifted sideways, so the pattern is the same either way up
        x_mid = cx + (k + 0.5) * STEP
        seg = clip(x_mid - H * slope, cy - H, x_mid + H * slope, cy + H, box)
        if seg:
            wire('lat', [seg[0], seg[1]], 0.006, 1.5, foil_fine, closed=False)
for i in range(-9, 10):
    for j in range(-22, 23):
        x, y = cx + i * STEP, cy + j * STEP / 2
        if (i + j) % 2 == 0 and box[0] + 4 < x < box[2] - 4 and box[1] + 4 < y < box[3] - 4:
            bpy.ops.mesh.primitive_uv_sphere_add(radius=0.036, segments=12, ring_count=8, location=P(x, y, 0.004))
            o = bpy.context.object
            o.scale.z = 0.55
            o.data.materials.append(foil_fine)
            bpy.ops.object.shade_smooth()

wire('frame-outer', rounded(M + 16, M + 16, W - 2 * M - 32, H - 2 * M - 32, 12), 0.012, 3.2, foil)
wire('frame-inner', rounded(M + 27, M + 27, W - 2 * M - 54, H - 2 * M - 54, 8), 0.010, 1.4, foil)


def circle(r, n=96):
    return [(cx + r * math.cos(math.tau * i / n), cy + r * math.sin(math.tau * i / n)) for i in range(n)]


def diamond(r):
    return [(cx, cy - r), (cx + r * 0.72, cy), (cx, cy + r), (cx - r * 0.72, cy)]


flat('medallion', circle(84), 0.030, crimson_deep)
wire('ring-outer', circle(84), 0.040, 4.6, foil)
wire('ring-inner', circle(68), 0.038, 1.6, foil)
for i in range(32):
    a = math.tau * i / 32
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.028, segments=12, ring_count=8, location=P(cx + 76 * math.cos(a), cy + 76 * math.sin(a), 0.036))
    bpy.context.object.data.materials.append(foil)
    bpy.ops.object.shade_smooth()


def pyramid(name, outline, z0, peak, mat):
    """A faceted stud: the outline at z0 rising to a point over the middle, so each facet catches its own light."""
    me = bpy.data.meshes.new(name)
    verts = [P(x, y, z0) for x, y in outline] + [P(cx, cy, peak)]
    n = len(outline)
    me.from_pydata(verts, [], [(n, (i + 1) % n, i) for i in range(n)])
    me.update()
    me.materials.append(mat)
    return link(bpy.data.objects.new(name, me))


pyramid('diamond', diamond(52), 0.034, 0.16, foil)
pyramid('heart-of-diamond', diamond(20), 0.110, 0.19, crimson_deep)

world = bpy.data.worlds.new('room')
s.world = world
world.use_nodes = True
bg = world.node_tree.nodes['Background']
bg.inputs['Color'].default_value = (0.62, 0.59, 0.56, 1)
bg.inputs['Strength'].default_value = 0.95


def sun(name, toward_deg, height_deg, strength, col):
    """A distant lamp: even over the whole card (no falloff across it), from `toward_deg` round the card (90: the top edge)."""
    from mathutils import Vector
    data = bpy.data.lights.new(name, 'SUN')
    data.energy, data.color, data.angle = strength, col, math.radians(14)
    o = bpy.data.objects.new(name, data)
    a, h = math.radians(toward_deg), math.radians(height_deg)
    came_from = Vector((math.cos(a) * math.cos(h), math.sin(a) * math.cos(h), math.sin(h)))
    o.rotation_euler = (-came_from).to_track_quat('-Z', 'Y').to_euler()
    s.collection.objects.link(o)


sun('key', 122, 48, 1.25, (1.0, 0.95, 0.87))
sun('glint', 312, 58, 0.35, (0.88, 0.92, 1.0))

cam_data = bpy.data.cameras.new('top')
cam_data.type = 'ORTHO'
cam_data.ortho_scale = H / 100
cam = bpy.data.objects.new('top', cam_data)
cam.location = (0, 0, 8)
s.collection.objects.link(cam)
s.camera = cam
s.render.engine = 'CYCLES'
s.cycles.device = 'CPU'
s.cycles.samples = SAMPLES
s.cycles.use_denoising = False
s.view_settings.view_transform = 'Standard'
s.render.resolution_x, s.render.resolution_y = W * 2, H * 2
s.render.image_settings.file_format = 'PNG'
s.render.image_settings.color_mode = 'RGB'
os.makedirs(os.path.join(ROOT, 'assets', 'cards'), exist_ok=True)
out = os.path.join(ROOT, 'assets', 'cards', 'back.png')
s.render.filepath = out
bpy.ops.render.render(write_still=True)
img = bpy.data.images.load(out)
img.scale(W, H)
img.filepath_raw = out
img.file_format = 'PNG'
img.save()
webp = out[:-4] + '.webp'
subprocess.run(['cwebp', '-quiet', '-q', '92', '-sharp_yuv', '-m', '6', out, '-o', webp], check=True)
print('wrote', os.path.relpath(webp, ROOT), os.path.getsize(webp), 'bytes', flush=True)
