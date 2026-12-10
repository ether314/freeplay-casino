# Vault backdrop (art lane, manager decision 2026-12-09: game backdrops, one per ship; bg-vault, the sixth).
# A bank vault door low in a dark steel room: a round steel door with a gold rim, twelve bolts and a spoked
# wheel, lit amber from above with a cool rim behind. Rendered with Cycles at 1200 x 800 (or 2400 x 1600 with hd),
# front-on orthographic. Deterministic.
#
# Run from the repo root:  blender -b --python tools/assets/vault-backdrop.py -- assets/vault/bg-vault-1200.png
#                          blender -b --python tools/assets/vault-backdrop.py -- assets/vault/bg-vault-2400.png hd
import math
import os
import sys

import bpy
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
HD = 'hd' in argv
OUT = os.path.abspath(next((a for a in argv if a != 'hd'), 'assets/vault/bg-vault-1200.png'))
W, H = (2400, 1600) if HD else (1200, 800)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 160
scene.cycles.use_denoising = False  # this Blender build has no OpenImageDenoiser
scene.render.resolution_x = W
scene.render.resolution_y = H
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGB'
scene.view_settings.view_transform = 'Filmic'
scene.view_settings.look = 'Medium High Contrast'
world = bpy.data.worlds.new('world')
scene.world = world
world.use_nodes = True
world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.02, 0.015, 0.012, 1.0)
world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.3


def material(name, colour, roughness=0.5, metallic=0.0, emission=None, strength=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = colour
    p.inputs['Roughness'].default_value = roughness
    p.inputs['Metallic'].default_value = metallic
    if emission:
        p.inputs['Emission Color'].default_value = emission
        p.inputs['Emission Strength'].default_value = strength
    return m


def _hash(i, k):
    v = math.sin(i * 12.9898 + k * 78.233) * 43758.5453
    return v - math.floor(v)


wall = material('wall', (0.16, 0.11, 0.08, 1.0), roughness=0.85)
steel = material('steel', (0.30, 0.31, 0.33, 1.0), roughness=0.32, metallic=1.0)
gold = material('gold', (1.0, 0.72, 0.28, 1.0), roughness=0.22, metallic=1.0)
gold_glow = material('gold_glow', (1.0, 0.7, 0.3, 1.0), roughness=0.3, metallic=1.0, emission=(1.0, 0.6, 0.2, 1.0), strength=0.8)

# the back wall: a dark steel room, facing the camera (camera looks along +Y)
bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 6.0, 0), rotation=(math.radians(90), 0, 0))
bpy.context.active_object.data.materials.append(wall)

# the door: a round steel plate, axis along Y, centre low in the frame
DOOR = Vector((0.0, 0.0, -1.2))
bpy.ops.mesh.primitive_cylinder_add(radius=5.0, depth=1.2, location=DOOR, rotation=(math.radians(90), 0, 0), vertices=96)
bpy.context.active_object.data.materials.append(steel)
door = bpy.context.active_object
bev = door.modifiers.new('bevel', 'BEVEL')
bev.width = 0.12
bev.segments = 4
bpy.ops.object.shade_smooth()

# the gold rim, a thin ring around the door
bpy.ops.mesh.primitive_torus_add(major_radius=5.1, minor_radius=0.14, location=DOOR + Vector((0, -0.6, 0)),
                                 rotation=(math.radians(90), 0, 0), major_segments=96, minor_segments=12)
bpy.context.active_object.data.materials.append(gold)

# twelve bolts on the door face
for k in range(12):
    a = k / 12 * math.tau
    p = DOOR + Vector((math.cos(a) * 4.45, -0.62, math.sin(a) * 4.45))
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.2, location=p, segments=24, ring_count=12)
    bpy.context.active_object.data.materials.append(gold)

# the wheel: a gold ring, three spokes and a hub, standing on the door face
WHEEL = DOOR + Vector((0, -0.7, 0))
bpy.ops.mesh.primitive_torus_add(major_radius=2.2, minor_radius=0.16, location=WHEEL, rotation=(math.radians(90), 0, 0),
                                 major_segments=64, minor_segments=12)
bpy.context.active_object.data.materials.append(gold_glow)
for k in range(3):
    a = k / 3 * math.tau + math.pi / 2
    mid = WHEEL + Vector((math.cos(a) * 1.1, 0, math.sin(a) * 1.1))
    bpy.ops.mesh.primitive_cylinder_add(radius=0.12, depth=2.3, location=mid, rotation=(math.radians(90), 0, 0))
    bar = bpy.context.active_object
    bar.rotation_euler = (math.radians(90), 0, a)
    bar.location = WHEEL
    bar.data.materials.append(gold)
bpy.ops.mesh.primitive_uv_sphere_add(radius=0.45, location=WHEEL + Vector((0, -0.25, 0)), segments=32, ring_count=16)
bpy.context.active_object.data.materials.append(gold_glow)

def halo_plane(name, colour, strength, radius, loc):
    """A soft warm glow behind the door: a plane whose emission fades to transparent at its edge (Object coordinates)."""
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


# a warm glow behind the door: a soft halo plane between the door and the wall, so the door sits in light
halo_plane('door_glow', (1.0, 0.6, 0.25), 0.45, 4.6, (DOOR.x, 5.5, DOOR.z))

# light: a warm spot from above the door, a cool rim from behind the wall, and an amber lamp low in front
bpy.ops.object.light_add(type='SPOT', location=(0.0, -10.0, 16.0))
spot = bpy.context.active_object
spot.data.energy = 3400
spot.data.spot_size = math.radians(55)
spot.data.spot_blend = 0.9
spot.data.color = (1.0, 0.78, 0.45)
spot.rotation_euler = (math.radians(25), 0.0, 0.0)
bpy.ops.object.light_add(type='AREA', location=(0.0, 8.0, 6.0))
rim = bpy.context.active_object
rim.data.energy = 240
rim.data.size = 14
rim.data.color = (0.6, 0.75, 1.0)
rim.rotation_euler = (math.radians(90), 0, 0)
bpy.ops.object.light_add(type='POINT', location=(0.0, 4.2, 3.0))
lamp = bpy.context.active_object
lamp.data.energy = 700
lamp.data.color = (1.0, 0.6, 0.25)

# the camera: front-on, orthographic, looking along +Y
bpy.ops.object.camera_add(location=(0.0, -30.0, 0.0), rotation=(math.radians(90), 0.0, 0.0))
cam = bpy.context.active_object
cam.data.type = 'ORTHO'
cam.data.ortho_scale = 24.0
scene.camera = cam

scene.render.filepath = OUT
os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.render.render(write_still=True)
print('wrote', OUT)
