# Sin backdrops (art lane, manager decision 2026-12-09: game backdrops, one per ship; the seven bg-sin-* stages).
# One script renders any of the seven: pride, greed, wrath, envy, sloth, gluttony, lust. Each has its own wall gradient,
# a halo at the bottom centre (the stage sits "center bottom"), and one abstract motif in its own colour: pride rays,
# greed discs, wrath flames, envy twin glows, sloth bands, gluttony rings, lust bloom. No figures, no creatures.
# Landscape 3 by 2 at 1200 by 800 (2400 by 1600 with hd), straight on and orthographic. Cycles, no lamps, no denoising.
# Deterministic (seeded).
#
# Run from the repo root:  blender -b --python tools/assets/sin-backdrop.py -- wrath assets/sin-backdrops/bg-sin-wrath-1200.png
#                          blender -b --python tools/assets/sin-backdrop.py -- wrath assets/sin-backdrops/bg-sin-wrath-2400.png hd
import math
import os
import random
import sys

import bpy

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
HD = 'hd' in argv
args = [a for a in argv if a != 'hd']
NAME = args[0] if args else 'pride'
OUT = os.path.abspath(args[1] if len(args) > 1 else f'assets/sin-backdrops/bg-sin-{NAME}-1200.png')
W, H = (2400, 1600) if HD else (1200, 800)

# name: (wall bottom, wall top, halo colour, accent colour, motif)
PALETTE = {
    'pride':   ((0.07, 0.04, 0.12), (0.14, 0.10, 0.34), (0.45, 0.32, 0.10), (1.00, 0.82, 0.35), 'rays'),
    'greed':   ((0.01, 0.04, 0.02), (0.04, 0.16, 0.09), (0.12, 0.50, 0.28), (0.45, 1.00, 0.60), 'discs'),
    'wrath':   ((0.04, 0.01, 0.01), (0.16, 0.04, 0.02), (0.80, 0.24, 0.06), (1.00, 0.55, 0.15), 'flames'),
    'envy':    ((0.01, 0.03, 0.01), (0.07, 0.18, 0.04), (0.22, 0.52, 0.14), (0.60, 1.00, 0.35), 'twin'),
    'sloth':   ((0.01, 0.03, 0.03), (0.06, 0.17, 0.18), (0.16, 0.38, 0.38), (0.45, 0.95, 0.90), 'bands'),
    'gluttony': ((0.04, 0.01, 0.03), (0.18, 0.08, 0.24), (0.42, 0.11, 0.34), (0.95, 0.45, 0.75), 'rings'),
    'lust':    ((0.04, 0.01, 0.02), (0.15, 0.02, 0.07), (0.58, 0.10, 0.24), (1.00, 0.35, 0.55), 'bloom'),
}
WALL_B, WALL_T, HALO, ACCENT, MOTIF = PALETTE[NAME]

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 48
scene.cycles.use_denoising = False  # this Blender build has no OpenImageDenoiser
scene.render.resolution_x = W
scene.render.resolution_y = H
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGB'
scene.view_settings.view_transform = 'Standard'
world = bpy.data.worlds.new('world')
scene.world = world
world.use_nodes = True
world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.01, 0.01, 0.02, 1.0)
world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.2


def halo_disc(name, colour, strength, radius, loc):
    """A soft round glow: a flat plane whose emission fades to transparent at its edge (spherical gradient as the mix factor)."""
    colour = (*colour, 1.0) if len(colour) == 3 else colour
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nd = nt.nodes
    nd.clear()
    out = nd.new('ShaderNodeOutputMaterial')
    texc = nd.new('ShaderNodeTexCoord')
    grad = nd.new('ShaderNodeTexGradient')
    grad.gradient_type = 'SPHERICAL'
    trans = nd.new('ShaderNodeBsdfTransparent')
    em = nd.new('ShaderNodeEmission')
    em.inputs['Color'].default_value = colour
    em.inputs['Strength'].default_value = strength
    fade = nd.new('ShaderNodeMapRange')  # the gradient is 0.5 at the plane's edge (transparent) and 1 at the centre (full)
    fade.clamp = True
    fade.inputs['From Min'].default_value = 0.5
    fade.inputs['From Max'].default_value = 1.0
    fade.inputs['To Min'].default_value = 0.0
    fade.inputs['To Max'].default_value = 1.0
    mix = nd.new('ShaderNodeMixShader')
    nt.links.new(texc.outputs['Object'], grad.inputs['Vector'])  # object space: the plane is centred on zero, so the gradient is round
    nt.links.new(grad.outputs['Fac'], fade.inputs['Value'])
    nt.links.new(fade.outputs['Result'], mix.inputs['Fac'])
    nt.links.new(trans.outputs['BSDF'], mix.inputs[1])
    nt.links.new(em.outputs['Emission'], mix.inputs[2])
    nt.links.new(mix.outputs['Shader'], out.inputs['Surface'])
    bpy.ops.mesh.primitive_plane_add(size=1, location=loc, rotation=(math.radians(90), 0, 0))
    p = bpy.context.active_object
    p.scale = (radius * 2, radius * 2, 1.0)
    p.data.materials.append(m)


def ray_mat(name, colour, strength):
    """An emission that is bright at a ray's base and dim at its tip: Object Z runs -0.5 (base) to 0.5 (tip) on a unit cube."""
    colour = (*colour, 1.0) if len(colour) == 3 else colour
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nd = nt.nodes
    nd.clear()
    out = nd.new('ShaderNodeOutputMaterial')
    tc = nd.new('ShaderNodeTexCoord')
    sep = nd.new('ShaderNodeSeparateXYZ')
    mr = nd.new('ShaderNodeMapRange')
    mr.clamp = True
    mr.inputs['From Min'].default_value = -0.5
    mr.inputs['From Max'].default_value = 0.5
    mr.inputs['To Min'].default_value = 0.0
    mr.inputs['To Max'].default_value = 1.0
    ramp = nd.new('ShaderNodeValToRGB')
    rc = ramp.color_ramp
    rc.elements[0].position = 0.0
    rc.elements[0].color = (*colour[:3], 1.0)
    rc.elements[1].position = 1.0
    rc.elements[1].color = (colour[0] * 0.12, colour[1] * 0.12, colour[2] * 0.12, 1.0)
    em = nd.new('ShaderNodeEmission')
    em.inputs['Strength'].default_value = strength
    nt.links.new(tc.outputs['Object'], sep.inputs['Vector'])
    nt.links.new(sep.outputs['Z'], mr.inputs['Value'])
    nt.links.new(mr.outputs['Result'], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], em.inputs['Color'])
    nt.links.new(em.outputs['Emission'], out.inputs['Surface'])
    return m


def band_mat(name, colour, strength):
    """An emission that is brightest in the middle of a band and dark at both ends: Object X runs -0.5 to 0.5 on a unit cube."""
    colour = (*colour, 1.0) if len(colour) == 3 else colour
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nd = nt.nodes
    nd.clear()
    out = nd.new('ShaderNodeOutputMaterial')
    tc = nd.new('ShaderNodeTexCoord')
    sep = nd.new('ShaderNodeSeparateXYZ')
    mr = nd.new('ShaderNodeMapRange')
    mr.clamp = True
    mr.inputs['From Min'].default_value = -0.5
    mr.inputs['From Max'].default_value = 0.5
    mr.inputs['To Min'].default_value = 0.0
    mr.inputs['To Max'].default_value = 1.0
    ramp = nd.new('ShaderNodeValToRGB')
    rc = ramp.color_ramp
    rc.elements[0].position = 0.0
    rc.elements[0].color = (0.0, 0.0, 0.0, 1.0)
    rc.elements[1].position = 1.0
    rc.elements[1].color = (0.0, 0.0, 0.0, 1.0)
    rc.elements.new(0.5).color = (*colour[:3], 1.0)
    em = nd.new('ShaderNodeEmission')
    em.inputs['Strength'].default_value = strength
    nt.links.new(tc.outputs['Object'], sep.inputs['Vector'])
    nt.links.new(sep.outputs['X'], mr.inputs['Value'])
    nt.links.new(mr.outputs['Result'], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], em.inputs['Color'])
    nt.links.new(em.outputs['Emission'], out.inputs['Surface'])
    return m


def emit_mat(name, colour, strength):
    colour = (*colour, 1.0) if len(colour) == 3 else colour
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = colour
    p.inputs['Emission Color'].default_value = colour
    p.inputs['Emission Strength'].default_value = strength
    return m


# the wall (a vertical ramp from the bottom colour to the top colour) plus a halo at the bottom centre (a spherical
# gradient, centred at 50 per cent across and 30 per cent up), added together by an Add shader
wall = bpy.data.materials.new('wall')
wall.use_nodes = True
nt = wall.node_tree
nd = nt.nodes
nd.clear()
out = nd.new('ShaderNodeOutputMaterial')
texc = nd.new('ShaderNodeTexCoord')
sep = nd.new('ShaderNodeSeparateXYZ')
vramp = nd.new('ShaderNodeValToRGB')
vc = vramp.color_ramp
vc.elements[0].position = 0.0
vc.elements[0].color = (*WALL_B, 1.0)
vc.elements[1].position = 1.0
vc.elements[1].color = (*WALL_T, 1.0)
wallemit = nd.new('ShaderNodeEmission')
wallemit.inputs['Strength'].default_value = 1.0
mapping = nd.new('ShaderNodeMapping')
mapping.inputs['Location'].default_value = (-0.5, -0.3, 0.0)
halo = nd.new('ShaderNodeTexGradient')
halo.gradient_type = 'SPHERICAL'
hramp = nd.new('ShaderNodeValToRGB')
hc = hramp.color_ramp
hc.elements[0].position = 0.0
hc.elements[0].color = (0.0, 0.0, 0.0, 1.0)
hc.elements[1].position = 1.0
hc.elements[1].color = (*HALO, 1.0)
hc.elements.new(0.4).color = (0.0, 0.0, 0.0, 1.0)
halemit = nd.new('ShaderNodeEmission')
halemit.inputs['Strength'].default_value = 0.8
add = nd.new('ShaderNodeAddShader')
nt.links.new(texc.outputs['Generated'], sep.inputs['Vector'])
nt.links.new(sep.outputs['Y'], vramp.inputs['Fac'])
nt.links.new(vramp.outputs['Color'], wallemit.inputs['Color'])
nt.links.new(texc.outputs['Generated'], mapping.inputs['Vector'])
nt.links.new(mapping.outputs['Vector'], halo.inputs['Vector'])
nt.links.new(halo.outputs['Fac'], hramp.inputs['Fac'])
nt.links.new(hramp.outputs['Color'], halemit.inputs['Color'])
nt.links.new(wallemit.outputs['Emission'], add.inputs[0])
nt.links.new(halemit.outputs['Emission'], add.inputs[1])
nt.links.new(add.outputs['Shader'], out.inputs['Surface'])
bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 6.0, 0), rotation=(math.radians(90), 0, 0))
wp = bpy.context.active_object
wp.scale = (12.0, 8.0, 1.0)
wp.data.materials.append(wall)

rng = random.Random(11)
acc = emit_mat('accent', ACCENT, 0.3)

if MOTIF == 'rays':
    # pride: rays fanning up from the bottom centre, each a thin bar pivoting at the base
    base = (0.0, 4.8, -4.6)
    for i in range(21):
        ang = math.radians(-70 + i * 140 / 20)
        L = 7.0
        cx = base[0] + math.sin(ang) * L / 2
        cz = base[2] + math.cos(ang) * L / 2
        bpy.ops.mesh.primitive_cube_add(size=1, location=(cx, base[1], cz))
        r = bpy.context.active_object
        r.scale = (0.05, 0.02, L / 2)
        r.rotation_euler = (0.0, ang, 0.0)  # Ry(ang) maps local +Z to (sin ang, cos ang): the bar points along its midpoint's direction
        r.data.materials.append(ray_mat('ray', ACCENT, 0.9 + 0.2 * (i % 3)))
elif MOTIF == 'discs':
    # greed: two soft coin-like glows low in the frame (no cylinder geometry: the old discs read as faceted)
    halo_disc('greed_outer', ACCENT, 0.35, 2.9, (0.0, 4.9, -2.6))
    halo_disc('greed_inner', ACCENT, 0.7, 1.5, (0.0, 4.8, -2.0))
elif MOTIF == 'flames':
    # wrath: nine flame tongues, cones standing on the bottom edge, of varied height
    for i in range(9):
        x = -4.6 + i * 1.15 + rng.uniform(-0.3, 0.3)
        h = rng.uniform(2.6, 4.6)
        r0 = rng.uniform(0.55, 0.9)
        bpy.ops.mesh.primitive_cone_add(radius1=r0, radius2=0.0, depth=h, location=(x, 4.8, -4.2 + h / 2), vertices=16)
        bpy.context.active_object.data.materials.append(emit_mat('flame', ACCENT, 0.16))
elif MOTIF == 'twin':
    # envy: two soft glows side by side, mirrored about the centre (soft halo planes, as greed and lust)
    for sx in (-3.3, 3.3):
        halo_disc('twin', ACCENT, 0.5, 1.7, (sx, 4.9, -1.2))
elif MOTIF == 'bands':
    # sloth: slow horizontal bands across the frame, thin and far apart; each is brightest mid-length and fades at its ends (a gradient, not an animation)
    for z in (-3.4, -2.2, -1.0, 0.2, 1.4, 2.6):
        bpy.ops.mesh.primitive_cube_add(size=1, location=(0.0, 4.6, z))
        b = bpy.context.active_object
        b.scale = (7.0, 0.05, 0.035)
        b.data.materials.append(band_mat('band', ACCENT, 0.5))
elif MOTIF == 'rings':
    # gluttony: concentric rings around the bottom centre, facing the camera
    for rad, minor in [(3.2, 0.06), (2.4, 0.05), (1.6, 0.05), (0.9, 0.04)]:
        bpy.ops.mesh.primitive_torus_add(major_radius=rad, minor_radius=minor, location=(0.0, 4.8, -3.0), rotation=(math.radians(90), 0, 0))
        bpy.context.active_object.data.materials.append(emit_mat('ring', ACCENT, 0.35))
elif MOTIF == 'bloom':
    # lust: two nested soft glows that brighten towards the centre
    halo_disc('lust_outer', ACCENT, 0.3, 3.4, (0.0, 4.9, -2.6))
    halo_disc('lust_inner', ACCENT, 0.6, 1.6, (0.0, 4.8, -2.2))

# the camera: straight on and orthographic, the frame 3 by 2 (ortho scale is the width)
bpy.ops.object.camera_add(location=(0.0, -20.0, 0.0), rotation=(math.radians(90), 0.0, 0.0))
cam = bpy.context.active_object
cam.data.type = 'ORTHO'
cam.data.ortho_scale = 12.0
scene.camera = cam

scene.render.filepath = OUT
os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.render.render(write_still=True)
print('wrote', OUT)
