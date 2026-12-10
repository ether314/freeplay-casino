# Gem backdrop (art lane, manager decision 2026-12-09: game backdrops, one per ship; bg-gem, the twelfth).
# A violet crystal cavern: a large faceted gem standing low in the middle, glass with a violet tint and a warm glowing core,
# a few smaller gems around it, a light from above behind, and a dark rock wall. Rendered with Cycles at 1200 x 800
# (2400 x 1600 with hd), perspective, front-on. Deterministic.
#
# Run from the repo root:  blender -b --python tools/assets/gem-backdrop.py -- assets/gem/bg-gem-1200.png
#                          blender -b --python tools/assets/gem-backdrop.py -- assets/gem/bg-gem-2400.png hd
import math
import os
import sys

import bpy
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
HD = 'hd' in argv
OUT = os.path.abspath(next((a for a in argv if a != 'hd'), 'assets/gem/bg-gem-1200.png'))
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
world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.03, 0.01, 0.07, 1.0)
world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.5


def glass(name, colour, ior=1.8, rough=0.04):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    n = m.node_tree.nodes
    n.clear()
    out = n.new('ShaderNodeOutputMaterial')
    g = n.new('ShaderNodeBsdfGlass')
    g.inputs['Color'].default_value = colour
    g.inputs['IOR'].default_value = ior
    g.inputs['Roughness'].default_value = rough
    m.node_tree.links.new(g.outputs['BSDF'], out.inputs['Surface'])
    return m


def emit(name, colour, strength):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = colour
    p.inputs['Emission Color'].default_value = colour
    p.inputs['Emission Strength'].default_value = strength
    return m


def gem(loc, scale, mat, spin):
    """A faceted gem: a low icosphere squashed into a double point, flat shaded."""
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=1.0, location=loc)
    o = bpy.context.active_object
    o.scale = (scale[0], scale[1], scale[2] * 1.5)
    o.rotation_euler = (0.0, 0.0, spin)
    o.data.materials.append(mat)
    bpy.ops.object.shade_flat()
    return o


# the rock wall behind, dark violet
rock = bpy.data.materials.new('rock')
rock.use_nodes = True
rb = rock.node_tree.nodes['Principled BSDF']
rb.inputs['Base Color'].default_value = (0.05, 0.02, 0.12, 1.0)
rb.inputs['Roughness'].default_value = 0.95
bpy.ops.mesh.primitive_plane_add(size=80, location=(0, 12.0, 0), rotation=(math.radians(90), 0, 0))
bpy.context.active_object.data.materials.append(rock)

# the light from above, behind the gem, violet
bpy.ops.object.light_add(type='SPOT', location=(0.0, 4.0, 22.0))
top = bpy.context.active_object
top.data.energy = 2600
top.data.spot_size = math.radians(55)
top.data.spot_blend = 0.9
top.data.color = (0.78, 0.6, 1.0)
top.rotation_euler = (math.radians(20), 0.0, 0.0)

# a warm light in front, low, for the gem's facets
bpy.ops.object.light_add(type='AREA', location=(0.0, -10.0, -2.0))
front = bpy.context.active_object
front.data.energy = 260
front.data.size = 10
front.data.color = (1.0, 0.85, 0.6)
front.rotation_euler = (math.radians(90), 0.0, 0.0)

def halo_plane(name, colour, strength, radius, loc):
    """A soft warm glow around the core: a plane whose emission fades to transparent at its edge (Object coordinates)."""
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


violet = glass('violet_glass', (0.62, 0.35, 1.0, 1.0))
gold_core = emit('core', (1.0, 0.7, 0.3, 1.0), 2.2)
gem((0.0, 0.0, -1.6), (2.2, 2.2, 2.2), violet, 0.3)
gem((0.0, 0.0, -1.6), (0.6, 0.6, 0.6), gold_core, 0.0)
# a soft warm glow in front of the core, so the light reads through the glass rather than as a solid bead
halo_plane('core_glow', (1.0, 0.7, 0.3), 0.9, 1.7, (0.0, -0.4, -1.6))

# smaller gems around it
small = [(-6.0, 1.0, -3.6, 1.1), (6.2, 0.5, -3.8, 1.0), (-3.4, -2.5, -4.6, 0.7), (3.6, -2.0, -4.7, 0.75)]
for x, y, z, s in small:
    m = glass(f'g{x}{z}', (0.4, 0.75, 1.0, 1.0) if x < 0 else (1.0, 0.5, 0.85, 1.0))
    gem((x, y, z), (s, s, s), m, x * 0.1)

# the camera: perspective, front-on, looking along +Y at the gem
bpy.ops.object.camera_add(location=(0.0, -22.0, 1.0), rotation=(math.radians(90), 0.0, 0.0))
cam = bpy.context.active_object
cam.data.lens = 50
scene.camera = cam

scene.render.filepath = OUT
os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.render.render(write_still=True)
print('wrote', OUT)
