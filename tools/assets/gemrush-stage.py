# Gem Rush stage backdrop (art lane, 2026-11-23): a dark crystal cave, with lit gem shards at the left and right edges and a
# dark centre, so the cabinet and the HUD stay readable. Rendered with Cycles at 1280 x 800 (the picture is set to `cover`).
#
# Run from the repo root:   blender -b --python tools/assets/gemrush-stage.py -- assets/machine/stage-gem.png
# Blender 4.0 (apt: blender). Deterministic: no random numbers, so a re-run gives the same picture.
import math
import os
import sys

import bmesh
import bpy
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = os.path.abspath(argv[0] if argv else 'assets/machine/stage-gem.png')
# a second argument, portrait, renders the phone stage: a tall picture with the camera pulled back, so the crystals still frame the cabinet
PORTRAIT = len(argv) > 1 and argv[1] == 'portrait'
# preview renders a small, quick picture (640 x 400, 48 samples) for choosing where the shards stand; --kx=N and --size=N try other desktop values
PREVIEW = 'preview' in argv
# hd renders the desktop stage at 2560 x 1600, the same framing and samples, for screens at 2 device pixels per pixel (art lane, round ninety-three item T93-A)
HD = 'hd' in argv
# mask renders only the crystal shards, as white on black, with the same camera (2026-12-02: the rim light needs the shards' own pixels)
MASK = 'mask' in argv
opts = {a.split('=')[0]: float(a.split('=')[1]) for a in argv if a.startswith('--') and '=' in a}

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


def gem_material(name, colour, emission):
    """Clear quartz-like glass tinted to the stone, with a faint glow from inside."""
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    p = mat.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = (colour[0], colour[1], colour[2], 1.0)
    p.inputs['Roughness'].default_value = 0.02
    p.inputs['IOR'].default_value = 1.55
    p.inputs['Transmission Weight'].default_value = 0.9
    p.inputs['Emission Color'].default_value = (colour[0], colour[1], colour[2], 1.0)
    p.inputs['Emission Strength'].default_value = emission
    return mat


ruby = gem_material('Ruby', (0.9, 0.12, 0.2), 0.25)
emerald = gem_material('Emerald', (0.15, 0.85, 0.45), 0.25)
amethyst = gem_material('Amethyst', (0.6, 0.35, 0.95), 0.25)
topaz = gem_material('Topaz', (1.0, 0.7, 0.3), 0.25)

# a crystal shard, stood upright and tilted a little
def crystal(name, loc, height, radius, tilt, mat):
    """A quartz-like shard: a hexagonal prism with a pointed cap, so its faces catch the light in bands."""
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    angles = [math.radians(60 * k + 30) for k in range(6)]
    base = [bm.verts.new((radius * math.cos(t), radius * math.sin(t), 0.0)) for t in angles]
    shoulder = [bm.verts.new((radius * math.cos(t), radius * math.sin(t), height * 0.7)) for t in angles]
    tip = bm.verts.new((0.0, 0.0, height))
    bm.faces.new(base)
    for k in range(6):
        j = (k + 1) % 6
        bm.faces.new((base[k], base[j], shoulder[j], shoulder[k]))
        bm.faces.new((shoulder[k], shoulder[j], tip))
    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.location = loc
    obj.rotation_euler = (tilt[0], tilt[1], tilt[2])
    obj.data.materials.append(mat)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.shade_flat()
    return obj


# clusters of shards on each side, leaning outward, the centre left clear. Each entry: (x, y, tilt_x, tilt_z, height, radius, material)
CLUSTERS = [
    # left
    (-6.4, 0.4, 0.0, 0.30, 5.2, 1.0, ruby), (-5.5, -0.2, -0.05, 0.42, 3.6, 0.8, amethyst), (-7.6, -0.6, 0.06, -0.32, 3.9, 0.85, emerald),
    (-6.0, -1.0, 0.18, 0.12, 2.4, 0.6, topaz), (-7.0, 1.6, -0.12, -0.2, 2.8, 0.7, amethyst), (-4.9, 1.2, 0.1, 0.5, 1.9, 0.5, emerald),
    # right
    (6.5, 0.4, 0.0, -0.30, 5.4, 1.0, emerald), (5.4, -0.2, -0.05, -0.42, 3.7, 0.8, ruby), (7.8, -0.6, 0.06, 0.32, 4.0, 0.85, amethyst),
    (6.2, -1.0, 0.18, -0.12, 2.5, 0.6, topaz), (7.2, 1.6, -0.12, 0.2, 2.9, 0.7, ruby), (5.0, 1.2, 0.1, -0.5, 2.0, 0.5, emerald),
]
# the portrait stage brings the clusters in, so the cover-crop of a phone still shows them
# the desktop stage is about square (it holds the cabinet and the controls), so `cover` shows only the middle 60% of the 16:10 picture and the cabinet hides the
# middle of that: the shards have to stand in the gutters beside the cabinet, smaller and further in (2026-11-29; before, the outer shards were cut by the stage edge)
DESKTOP_KX = opts.get('--kx', 0.52)
DESKTOP_SIZE = opts.get('--size', 0.7)
KX = 0.42 if PORTRAIT else DESKTOP_KX
SIZE = 1.0 if PORTRAIT else DESKTOP_SIZE
for i, (x, y, tx, tz, h, r, mat) in enumerate(CLUSTERS):
    crystal("Shard%d" % i, (x * KX, y, h * SIZE / 2 - 2.2), h * SIZE, r * SIZE, (tx, 0.0, tz), mat)

# a violet back wall, lit from within, so the shards are silhouetted against it
bpy.ops.mesh.primitive_plane_add(size=90, location=(0.0, 9.0, 4.0), rotation=(math.radians(90), 0.0, 0.0))
wall = bpy.context.active_object
wm = bpy.data.materials.new('Wall')
wm.use_nodes = True
wp = wm.node_tree.nodes['Principled BSDF']
wp.inputs['Base Color'].default_value = (0.05, 0.02, 0.12, 1.0)
wp.inputs['Emission Color'].default_value = (0.45, 0.2, 0.75, 1.0)
wp.inputs['Emission Strength'].default_value = 0.16
wall.data.materials.append(wm)

# a dark floor the shards stand on, so their reflections read
bpy.ops.mesh.primitive_plane_add(size=40, location=(0.0, 0.0, -2.2))
floor = bpy.context.active_object
fl = bpy.data.materials.new('Floor')
fl.use_nodes = True
fp = fl.node_tree.nodes['Principled BSDF']
fp.inputs['Base Color'].default_value = (0.04, 0.02, 0.1, 1.0)
fp.inputs['Roughness'].default_value = 0.25
fp.inputs['Metallic'].default_value = 0.2
# 2026-12-02 (art lane, Vision "stage depth"): the desktop floor is glossy, so the shards reflect in it. The phone stage keeps 0.25.
# 2026-12-02: the phone stage takes the same depth (item 3 of the art lane's round): DESK is on for both pictures
DESK = True
if DESK and not PORTRAIT:
    # the phone frame looks down at the floor, so a glossy floor mirrors the room's point lights as bright orbs: the phone floor stays matte
    fp.inputs['Roughness'].default_value = 0.08
floor.data.materials.append(fl)

# the world: a near-black violet room
world = bpy.data.worlds.new('StageWorld')
world.use_nodes = True
world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.02, 0.01, 0.05, 1.0)
world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.4
scene.world = world


def point(name, loc, energy, color):
    data = bpy.data.lights.new(name, 'POINT')
    data.energy = energy
    data.color = color
    data.shadow_soft_size = 0.6
    obj = bpy.data.objects.new(name, data)
    obj.location = loc
    bpy.context.collection.objects.link(obj)
    return obj


# coloured light from each side, and a faint warm glow high in the centre
point('LeftGlow', (-4.0, -1.5, 1.5), 260, (1.0, 0.4, 0.7))
point('RightGlow', (4.2, -1.5, 1.5), 260, (0.5, 1.0, 0.7))
point('Haze', (0.0, 4.0, 3.0), 120, (1.0, 0.8, 0.5))

# 2026-12-02, desktop only (DESK): the stage gets depth where the flat plane had none.
#   - a warm pool of light on the floor, straight below the centre (the cabinet covers most of it, the edges show the gold)
#   - a violet halo on the back wall behind the cabinet, aimed along +Y (a spot's default is -Z; x = 90 turns it to +Y)
#   - a thin glowing strip where the wall meets the floor, so the horizon is a line of light, not a hard edge
#   - two faint light shafts from above, a volume cone (no shadow, low density)
if DESK:
    def spot(name, loc, rot, energy, color, size_deg, blend):
        data = bpy.data.lights.new(name, 'SPOT')
        data.energy = energy
        data.color = color
        data.spot_size = math.radians(size_deg)
        data.spot_blend = blend
        data.shadow_soft_size = 1.5
        obj = bpy.data.objects.new(name, data)
        obj.location = loc
        obj.rotation_euler = rot
        bpy.context.collection.objects.link(obj)
        return obj

    spot('FloorPool', (0.0, -0.5, 9.0), (0.0, 0.0, 0.0), 900, (1.0, 0.72, 0.38), 75, 0.7)
    spot('WallHalo', (0.0, -7.0, 3.0), (math.radians(90), 0.0, 0.0), 4500, (0.75, 0.45, 1.0), 42, 0.9)

    bpy.ops.mesh.primitive_plane_add(size=1.0, location=(0.0, 8.95, -2.1), rotation=(math.radians(90), 0.0, 0.0))
    strip = bpy.context.active_object
    strip.scale = (60.0, 0.14, 1.0)   # the plane lies in local XY; after the x-rotation local Y is world Z, the strip's height
    sm = bpy.data.materials.new('HorizonStrip')
    sm.use_nodes = True
    sp = sm.node_tree.nodes['Principled BSDF']
    sp.inputs['Base Color'].default_value = (0.1, 0.02, 0.15, 1.0)
    sp.inputs['Emission Color'].default_value = (0.75, 0.4, 0.95, 1.0)
    sp.inputs['Emission Strength'].default_value = 0.7
    strip.data.materials.append(sm)

    # the shafts: a closed cone, wide at the top, filled with a very thin gold volume (density 0.05); it blocks no light and casts no shadow
    bpy.ops.mesh.primitive_cone_add(vertices=40, radius1=0.25, radius2=4.5, depth=15.0, location=(0.0, 1.0, 4.5))
    shaft = bpy.context.active_object
    shaft.name = 'Shafts'
    vm = bpy.data.materials.new('Shafts')
    vm.use_nodes = True
    vt = vm.node_tree
    vt.nodes.clear()
    out = vt.nodes.new('ShaderNodeOutputMaterial')
    vol = vt.nodes.new('ShaderNodeVolumePrincipled')
    vol.inputs['Color'].default_value = (1.0, 0.8, 0.5, 1.0)
    vol.inputs['Density'].default_value = 0.05
    vol.inputs['Anisotropy'].default_value = 0.35
    vt.links.new(vol.outputs['Volume'], out.inputs['Volume'])
    shaft.data.materials.append(vm)
    # the phone frame shows the cone's top cap as a warm disc above the sign (2026-12-02, art lane round seven item 2): the shafts stay on the desktop only
    shaft.hide_render = PORTRAIT

# the camera looks straight on, a little above the floor, with a long lens so the shards keep their shape
cam_data = bpy.data.cameras.new('Camera')
cam_data.lens = 50
cam = bpy.data.objects.new('Camera', cam_data)
cam.location = (0.0, -28.0, 1.6) if PORTRAIT else (0.0, -19.0, 1.6)
cam.rotation_euler = (math.radians(84), 0.0, 0.0)
bpy.context.collection.objects.link(cam)
scene.camera = cam

if MASK:
    # only the shards, as white emission on a black world: the same framing, so the mask lines up with the stage picture
    for o in list(bpy.data.objects):
        if not (o.name.startswith('Shard') or o.name == 'Camera'):
            bpy.data.objects.remove(o, do_unlink=True)
    white = bpy.data.materials.new('MaskWhite')
    white.use_nodes = True
    wp_ = white.node_tree.nodes['Principled BSDF']
    wp_.inputs['Base Color'].default_value = (0.0, 0.0, 0.0, 1.0)
    wp_.inputs['Emission Color'].default_value = (1.0, 1.0, 1.0, 1.0)
    wp_.inputs['Emission Strength'].default_value = 1.0
    for o in bpy.data.objects:
        if o.name.startswith('Shard'):
            o.data.materials.clear()
            o.data.materials.append(white)
    world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.0, 0.0, 0.0, 1.0)
    world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.0
scene.render.engine = 'CYCLES'
scene.cycles.device = 'CPU'
scene.cycles.samples = 48 if PREVIEW else (64 if MASK else 320)   # enough samples that the glass has no sampling grain (64 left a visible speckle); the preview is only for placement
scene.cycles.use_denoising = False
scene.cycles.max_bounces = 6
# Standard, not AgX: AgX would wash the saturated gems toward white
scene.view_settings.view_transform = 'Standard'
scene.render.resolution_x = (780 if PORTRAIT else (2560 if HD else 1280)) // (2 if PREVIEW else 1)
scene.render.resolution_y = (1200 if PORTRAIT else (1600 if HD else 800)) // (2 if PREVIEW else 1)
scene.render.resolution_percentage = 100
scene.render.film_transparent = False
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGB'
scene.render.filepath = OUT
os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.render.render(write_still=True)
print('wrote', OUT)
