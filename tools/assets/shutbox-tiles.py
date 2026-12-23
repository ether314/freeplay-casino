# Shut the Box's flip tiles, path-traced (art lane, 2026-12-23; the owner: "keep generating hyper realistic blender assets for the casino").
#
# The game drew its nine tiles as a CSS gradient. These are maple blocks with their grain, a lacquer, rounded shoulders, a routed finger groove and
# the brass pin they turn on. Three of them side by side in one picture, so neighbors are not copies; css/shutboxskin.css lays them under the
# numbers the game writes.
#   assets/pieces/shutbox-tiles.webp   324 x 180 (three tiles of 108 x 180)
#
#   blender -b --python tools/assets/shutbox-tiles.py -- [--samples 128] [--out assets/pieces]
# Blender 4.0 (apt), Cycles on the CPU; needs python3-pil for the WebP.
import math
import os
import subprocess
import sys

import bpy
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
opt = lambda name, default: argv[argv.index(name) + 1] if name in argv else default
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
OUT = os.path.abspath(opt('--out', os.path.join(ROOT, 'assets', 'pieces')))
SAMPLES = int(opt('--samples', '128'))
W, H = 1.08, 1.80  # one tile's frame, in Blender units (108 x 180 pixels)


def rgb(hexa):
    h = hexa.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c) + (1.0,)


def maple(seed):
    m = bpy.data.materials.new('maple')
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    geo = nt.nodes.new('ShaderNodeNewGeometry')
    move = nt.nodes.new('ShaderNodeVectorMath')
    move.operation = 'ADD'
    move.inputs[1].default_value = (seed * 3.7, seed * 1.3, seed * 0.9)
    nt.links.new(geo.outputs['Position'], move.inputs[0])

    def noise(scale, detail):
        stretch = nt.nodes.new('ShaderNodeVectorMath')
        stretch.operation = 'MULTIPLY'
        stretch.inputs[1].default_value = scale
        nt.links.new(move.outputs['Vector'], stretch.inputs[0])
        n = nt.nodes.new('ShaderNodeTexNoise')
        n.inputs['Scale'].default_value = 1.0
        n.inputs['Detail'].default_value = detail
        nt.links.new(stretch.outputs['Vector'], n.inputs['Vector'])
        return n.outputs['Fac']

    # long grain up the tile: the noise is drawn out along its height (world y here, the camera looks down z)
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    el = ramp.color_ramp.elements
    el[0].position, el[0].color = 0.36, rgb('#c2853f')
    el[1].position, el[1].color = 0.66, rgb('#f3d399')
    for pos, col in ((0.46, '#dcab65'), (0.52, '#e9c07e'), (0.57, '#d9a55e')):
        e = el.new(pos)
        e.color = rgb(col)
    nt.links.new(noise((9.0, 0.9, 9.0), 5.0), ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = 0.34
    b.inputs['Coat Weight'].default_value = 0.6
    b.inputs['Coat Roughness'].default_value = 0.09
    bump = nt.nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = 0.25
    bump.inputs['Distance'].default_value = 0.012
    nt.links.new(noise((60.0, 7.0, 60.0), 2.0), bump.inputs['Height'])
    nt.links.new(bump.outputs['Normal'], b.inputs['Normal'])
    return m


def brass():
    m = bpy.data.materials.new('brass')
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = rgb('#e8bc5c')
    b.inputs['Metallic'].default_value = 1.0
    b.inputs['Roughness'].default_value = 0.22
    return m


def tile(x0, seed, pin):
    # the face seen from above: a board with rounded shoulders, extruded toward the camera
    hw, lo, hi, r = 0.47, -0.82, 0.83, 0.17
    pts = [(-hw, lo + 0.05), (-hw + 0.05, lo), (hw - 0.05, lo), (hw, lo + 0.05)]
    for cx, a0 in ((hw - r, 0.0), (-hw + r, math.pi / 2)):
        pts += [(cx + r * math.cos(a0 + math.pi / 2 * i / 12), hi - r + r * math.sin(a0 + math.pi / 2 * i / 12)) for i in range(13)]
    n, depth = len(pts), 0.22
    verts = [(x0 + x, y, 0.0) for x, y in pts] + [(x0 + x, y, depth) for x, y in pts]
    faces = [tuple(range(n))[::-1], tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    me = bpy.data.meshes.new('tile')
    me.from_pydata(verts, [], faces)
    me.update()
    me.materials.append(maple(seed))
    o = bpy.data.objects.new('tile', me)
    bpy.context.collection.objects.link(o)
    # the finger groove near the top
    bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=0.05, depth=0.52, location=(x0, 0.60, depth + 0.012), rotation=(0, math.pi / 2, 0))
    groove = bpy.context.object
    groove.hide_render = True
    cut = o.modifiers.new('groove', 'BOOLEAN')
    cut.operation, cut.object, cut.solver = 'DIFFERENCE', groove, 'EXACT'
    bev = o.modifiers.new('bevel', 'BEVEL')
    bev.width, bev.segments, bev.limit_method, bev.angle_limit = 0.06, 5, 'ANGLE', math.radians(50)
    bev.use_clamp_overlap = False  # the short edges round the corners would clamp it to nothing
    me.use_auto_smooth = True
    me.auto_smooth_angle = math.radians(50)
    for p in me.polygons:
        p.use_smooth = True
    # the pin it turns on, and a cap at each end
    for dx in (-0.47, 0.47):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.052, location=(x0 + dx, -0.64, depth * 0.72))
        s = bpy.context.object
        s.data.materials.append(pin)
        bpy.ops.object.shade_smooth()
    bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=0.022, depth=0.94, location=(x0, -0.64, depth + 0.004), rotation=(0, math.pi / 2, 0))
    rod = bpy.context.object
    rod.data.materials.append(pin)


def sun(energy, elev, azim, color, angle):
    d = bpy.data.lights.new('s', 'SUN')
    d.energy, d.color, d.angle = energy, color, math.radians(angle)
    o = bpy.data.objects.new('s', d)
    bpy.context.collection.objects.link(o)
    e, a = math.radians(elev), math.radians(azim)
    at = Vector((math.cos(e) * math.cos(a), math.cos(e) * math.sin(a), math.sin(e)))
    o.rotation_euler = (-at).to_track_quat('-Z', 'Y').to_euler()


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = SAMPLES
    sc.cycles.use_denoising = False
    sc.cycles.sample_clamp_indirect = 8
    sc.render.resolution_x, sc.render.resolution_y = 648, 360
    sc.render.film_transparent = True
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    sc.view_settings.view_transform = 'Standard'
    cam = bpy.data.cameras.new('cam')
    cam.type = 'ORTHO'
    cam.ortho_scale = 3 * W
    co = bpy.data.objects.new('cam', cam)
    bpy.context.collection.objects.link(co)
    co.location = (0, 0, 10)
    sc.camera = co
    world = bpy.data.worlds.new('w')
    sc.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes['Background']
    bg.inputs['Color'].default_value = rgb('#cdbfae')
    bg.inputs['Strength'].default_value = 0.55
    pin = brass()
    for k in range(3):
        tile((k - 1) * W, k + 1, pin)
    sun(2.2, 48, 122, (1.0, 0.95, 0.86), 18)   # from the upper left, as the dice are lit
    sun(0.5, 30, -40, (0.86, 0.9, 1.0), 40)
    tmp = bpy.app.tempdir or '/tmp/'
    png = os.path.join(tmp, 'sbx.png')
    sc.render.filepath = png
    bpy.ops.render.render(write_still=True)
    os.makedirs(OUT, exist_ok=True)
    dst = os.path.join(OUT, 'shutbox-tiles.webp')
    finish = 'import sys\nfrom PIL import Image\nImage.open(sys.argv[1]).convert("RGBA").resize((324, 180), Image.LANCZOS).save(sys.argv[2], "WEBP", quality=90, method=6)\n'
    subprocess.check_call(['/usr/bin/python3', '-I', '-c', finish, png, dst])
    print('WROTE', dst, os.path.getsize(dst))


main()
