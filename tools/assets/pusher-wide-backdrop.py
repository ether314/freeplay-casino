# Coin pusher WIDE backdrop (art lane, queue 193 item 1): the same wall, light and rivets as pusher-backdrop.py, framed 3:2 for the
# lobby tile's wide box. Only the frame changes: W by H is 1440 by 960 (or 480 by 320 with `preview`), and the orthographic camera
# is lowered to the wall's upper part with CAM_Z (the copy's glow sits high in its frame). Run from the repo root:
#   CAM_Z=0.0 blender -b --python tools/assets/pusher-wide-backdrop.py -- assets/pusher/bg-pusher-wide-1440.png hd
# Coin pusher backdrop (art lane, manager decision 2026-12-09: game backdrops, one per ship; bg-pusher, the eleventh).
# A brushed bronze wall in vertical panels with rivets, lit by a warm spot from above: a light cone and a glowing pool low on
# the wall, dust specks in the beam, and a dark vignette at the edges. Portrait, 720 by 1080 (1440 by 2160 with hd), straight
# on, orthographic. Rendered with Cycles. Deterministic.
#
# Run from the repo root:  blender -b --python tools/assets/pusher-backdrop.py -- assets/pusher/bg-pusher-720.png
#                          blender -b --python tools/assets/pusher-backdrop.py -- assets/pusher/bg-pusher-1440.png hd
import math
import os
import sys

import bpy
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
HD = 'hd' in argv
PREVIEW = 'preview' in argv
OUT = os.path.abspath(next((a for a in argv if a not in ('hd', 'preview')), 'assets/pusher/bg-pusher-wide-1440.png'))
W, H = (1440, 960) if HD else ((480, 320) if PREVIEW else (720, 480))
CAM_Z = float(os.environ.get('CAM_Z', '0.0'))
ORTHO_H = 4.8  # the frame's height in world units at 200 px per unit (the wall is 7.2 wide, so 1440 px across)
UNIT = 100.0  # 100 px per world unit, so the wall is 7.2 by 10.8 units

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 64 if PREVIEW else 128
scene.cycles.use_denoising = False  # this Blender build has no OpenImageDenoiser
scene.render.resolution_x = W
scene.render.resolution_y = H
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGB'
scene.view_settings.view_transform = 'Standard'  # keeps the warm bronze colours
world = bpy.data.worlds.new('world')
scene.world = world
world.use_nodes = True
world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.02, 0.01, 0.005, 1.0)
world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.4

# the wall: brushed bronze, vertical panels from a wave texture, a little metal sheen
wall = bpy.data.materials.new('wall')
wall.use_nodes = True
nt = wall.node_tree
nd = nt.nodes
bsdf = nd['Principled BSDF']
bsdf.inputs['Roughness'].default_value = 0.45
bsdf.inputs['Metallic'].default_value = 0.2
coord = nd.new('ShaderNodeTexCoord')
wave = nd.new('ShaderNodeTexWave')
wave.wave_type = 'BANDS'
wave.bands_direction = 'X'
wave.inputs['Scale'].default_value = 13.0  # about one panel per 1.2 units
wave.inputs['Distortion'].default_value = 0.0
ramp = nd.new('ShaderNodeValToRGB')
ramp.color_ramp.elements[0].color = (0.035, 0.016, 0.006, 1.0)
ramp.color_ramp.elements[0].position = 0.0
ramp.color_ramp.elements[1].color = (0.085, 0.045, 0.018, 1.0)
ramp.color_ramp.elements[1].position = 1.0
nt.links.new(coord.outputs['Object'], wave.inputs['Vector'])
nt.links.new(wave.outputs['Fac'], ramp.inputs['Fac'])
nt.links.new(ramp.outputs['Color'], bsdf.inputs['Base Color'])
bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 0, 0), rotation=(math.radians(90), 0, 0))
wall_obj = bpy.context.active_object
wall_obj.scale = (7.2, 10.8, 1)
wall_obj.data.materials.append(wall)

# rivets: brass studs in rows on the panel seams
rivet = bpy.data.materials.new('rivet')
rivet.use_nodes = True
rb = rivet.node_tree.nodes['Principled BSDF']
rb.inputs['Base Color'].default_value = (0.42, 0.26, 0.09, 1.0)
rb.inputs['Metallic'].default_value = 1.0
rb.inputs['Roughness'].default_value = 0.3
for row in range(8):
    z = 4.9 - row * 1.25
    for col in range(6):
        x = -3.2 + col * 1.28
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.05, location=(x, -0.03, z), segments=12, ring_count=6)
        bpy.context.active_object.data.materials.append(rivet)

# the light: a warm spot from above and in front, its cone and pool across the lower wall
def halo_plane(name, colour, strength, radius, loc):
    """A soft warm glow behind the coin shelf: a plane whose emission fades to transparent at its edge (Object coordinates)."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nd = nt.nodes
    nd.clear()
    out = nd.new('ShaderNodeOutputMaterial')
    tc = nd.new('ShaderNodeTexCoord')
    grad = nd.new('ShaderNodeTexGradient')
    grad.gradient_type = 'SPHERICAL'
    fade = nd.new('ShaderNodeMapRange')
    fade.clamp = True
    fade.inputs['From Min'].default_value = 0.5
    fade.inputs['From Max'].default_value = 1.0
    fade.inputs['To Min'].default_value = 0.0
    fade.inputs['To Max'].default_value = 1.0
    trans = nd.new('ShaderNodeBsdfTransparent')
    em = nd.new('ShaderNodeEmission')
    em.inputs['Color'].default_value = (*colour, 1.0)
    em.inputs['Strength'].default_value = strength
    mix = nd.new('ShaderNodeMixShader')
    nt.links.new(tc.outputs['Object'], grad.inputs['Vector'])
    nt.links.new(grad.outputs['Fac'], fade.inputs['Value'])
    nt.links.new(fade.outputs['Result'], mix.inputs['Fac'])
    nt.links.new(trans.outputs['BSDF'], mix.inputs[1])
    nt.links.new(em.outputs['Emission'], mix.inputs[2])
    nt.links.new(mix.outputs['Shader'], out.inputs['Surface'])
    bpy.ops.mesh.primitive_plane_add(size=1, location=loc, rotation=(math.radians(90), 0, 0))
    p = bpy.context.active_object
    p.scale = (radius * 2, radius * 2, 1.0)
    p.data.materials.append(m)


# a warm glow behind the coin shelf, between the back plate and the coins
halo_plane('shelf_glow', (1.0, 0.7, 0.3), 0.3, 3.4, (0.0, -0.1, 0.5))

bpy.ops.object.light_add(type='SPOT', location=(0.0, -14.0, 16.0))
spot = bpy.context.active_object
spot.data.energy = 9000
spot.data.spot_size = math.radians(float(os.environ.get('SPOT_DEG', '42')))  # a narrower cone flattens the pool into an ellipse on the wall (queue 194)
spot.data.spot_blend = float(os.environ.get('SPOT_BLEND', '0.9'))
spot.data.color = (1.0, 0.82, 0.5)
spot.rotation_euler = (math.radians(50), 0.0, 0.0)
bpy.ops.object.light_add(type='AREA', location=(0.0, -6.0, -6.0))
pool = bpy.context.active_object
pool.data.energy = 120
pool.data.size = 6
pool.data.color = (1.0, 0.8, 0.45)
pool.rotation_euler = (math.radians(0), 0.0, 0.0)

# dust specks in the beam: tiny warm points in front of the wall
dust = bpy.data.materials.new('dust')
dust.use_nodes = True
db = dust.node_tree.nodes['Principled BSDF']
db.inputs['Base Color'].default_value = (1.0, 0.9, 0.6, 1.0)
db.inputs['Emission Color'].default_value = (1.0, 0.9, 0.6, 1.0)
db.inputs['Emission Strength'].default_value = 0.9
for i in range(14):
    x = (math.sin(i * 12.9898) * 43758.5453) % 1.0 * 5.6 - 2.8
    z = (math.sin(i * 78.233 + 4.0) * 43758.5453) % 1.0 * 8.0 - 2.5
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.035, location=(x, -2.0 - (i % 3) * 0.6, z), segments=8, ring_count=4)
    bpy.context.active_object.data.materials.append(dust)

# the camera: straight on and orthographic, the whole wall in frame
bpy.ops.object.camera_add(location=(0.0, -20.0, CAM_Z), rotation=(math.radians(90), 0.0, 0.0))
cam = bpy.context.active_object
cam.data.type = 'ORTHO'
cam.data.ortho_scale = 7.2  # a landscape frame: the ortho scale is the width, so the wall is 7.2 units across and 4.8 tall at 3:2
scene.camera = cam

scene.render.filepath = OUT
os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.render.render(write_still=True)
print('wrote', OUT)
