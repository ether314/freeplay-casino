# The Gem Catch basket, rendered (art lane, 2026-12-15, queue item 29): a shallow gold-rimmed wicker dish seen from just above the front, its woven side lit and its dark inside
# showing through the opening.
#
#   blender -b -P tools/assets/catch-pieces.py -- --out DIR [--scale 2] [--samples 192] [--ss 2]
#
# The basket is 74 by 22 CSS px (css/minigames.css, .gc-basket); the picture fills it edge to edge so css/catchskin.css can lay it straight over the element. One PNG (RGBA):
# basket.png. tools/assets/catch-pieces-finish.py writes assets/catch/basket.webp.
import math
import os
import sys

import bmesh
import bpy

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []


def opt(name, default):
    return argv[argv.index(name) + 1] if name in argv else default


OUT = opt("--out", "/tmp/catch-pieces")
SCALE = float(opt("--scale", "2"))
SAMPLES = int(opt("--samples", "192"))
SS = int(opt("--ss", "2"))
os.makedirs(OUT, exist_ok=True)
PX = SCALE * SS
UNIT_PX, W, H = 74.0, 1.0, 22.0 / 74.0   # the element, in units (its width = 1)


def fresh():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.samples = SAMPLES
    sc.cycles.device = "CPU"
    sc.cycles.use_denoising = False
    sc.cycles.max_bounces = 8
    sc.render.resolution_x = int(round(W * UNIT_PX * PX))
    sc.render.resolution_y = int(round(H * UNIT_PX * PX))
    sc.render.film_transparent = True
    sc.view_settings.view_transform = "Standard"
    sc.view_settings.look = "None"
    return sc


def principled(m):
    return m.node_tree.nodes["Principled BSDF"]


def new_mat(name):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    return m


def noise_bump(m, scale, strength, aniso=(1, 1, 1), detail=6.0):
    nt = m.node_tree
    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (scale * aniso[0], scale * aniso[1], scale * aniso[2])
    nz = nt.nodes.new("ShaderNodeTexNoise")
    nz.inputs["Detail"].default_value = detail
    nz.inputs["Roughness"].default_value = 0.6
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = strength
    bump.inputs["Distance"].default_value = 0.02
    nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])
    nt.links.new(mp.outputs["Vector"], nz.inputs["Vector"])
    nt.links.new(nz.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], principled(m).inputs["Normal"])
    return nz


def gold(tint=1.0):
    m = new_mat("brass")
    b = principled(m)
    b.inputs["Base Color"].default_value = (1.0 * tint, 0.72 * tint, 0.14 * tint, 1)
    b.inputs["Metallic"].default_value = 0.6
    b.inputs["Roughness"].default_value = 0.3
    b.inputs["Coat Weight"].default_value = 0.25
    b.inputs["Coat Roughness"].default_value = 0.15
    noise_bump(m, 6.0, 0.14, aniso=(1, 70, 1), detail=3.0)  # brushed
    return m


def glossy(name, base, rough=0.1, emission=None, strength=0.0):
    m = new_mat(name)
    b = principled(m)
    b.inputs["Base Color"].default_value = (*base, 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Coat Weight"].default_value = 1.0
    b.inputs["Coat Roughness"].default_value = 0.03
    b.inputs["Specular IOR Level"].default_value = 0.8
    if emission:
        b.inputs["Emission Color"].default_value = (*emission, 1)
        b.inputs["Emission Strength"].default_value = strength
    return m


def radial(name, edge, centre, rough=0.12, scale=1.6, stretch=1.0):
    """A glossy face whose color runs from `edge` to `centre` (a spherical gradient on object coordinates; `stretch` squeezes it along y for a tall dial)."""
    m = glossy(name, edge, rough)
    nt = m.node_tree
    b = principled(m)
    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (scale, scale / stretch, scale)
    gr = nt.nodes.new("ShaderNodeTexGradient")
    gr.gradient_type = "SPHERICAL"
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = (*edge, 1)
    ramp.color_ramp.elements[1].color = (*centre, 1)
    nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])
    nt.links.new(mp.outputs["Vector"], gr.inputs["Vector"])
    nt.links.new(gr.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], b.inputs["Base Color"])
    return m




def lights(world_strength=0.3):
    world = bpy.data.worlds.new("w")
    bpy.context.scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes["Background"]
    bg.inputs["Color"].default_value = (0.78, 0.76, 0.9, 1)
    bg.inputs["Strength"].default_value = world_strength
    bpy.ops.object.light_add(type="AREA", location=(-1.6, -1.9, 2.6))
    key = bpy.context.object
    key.data.energy = 105
    key.data.size = 2.2
    key.rotation_euler = (math.radians(35), math.radians(-24), 0)
    bpy.ops.object.light_add(type="AREA", location=(2.2, 1.6, 1.6))
    fill = bpy.context.object
    fill.data.energy = 16
    fill.data.size = 2.4
    fill.rotation_euler = (math.radians(-35), math.radians(40), 0)


def camera_tilt(deg, shift_y=0.0, dist=6.0):
    t = math.radians(deg)
    bpy.ops.object.camera_add(location=(0, -dist * math.sin(t), dist * math.cos(t)))
    cam = bpy.context.object
    cam.rotation_euler = (t, 0, 0)
    cam.data.type = "ORTHO"
    cam.data.ortho_scale = 1.0
    cam.data.shift_y = shift_y
    bpy.context.scene.camera = cam


def render(path):
    sc = bpy.context.scene
    sc.render.filepath = path
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGBA"
    bpy.ops.render.render(write_still=True)
    print("wrote", path)


def wicker():
    """Gold-brown wicker: horizontal bands of stagger-laid strands, drawn on the angle round the basket and the height (so the weave wraps), as bump and as color."""
    m = new_mat("wicker")
    nt = m.node_tree
    b = principled(m)
    b.inputs["Roughness"].default_value = 0.55
    b.inputs["Specular IOR Level"].default_value = 0.3
    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    ang = nt.nodes.new("ShaderNodeMath")
    ang.operation = "ARCTAN2"
    mulA = nt.nodes.new("ShaderNodeMath")
    mulA.operation = "MULTIPLY"
    mulA.inputs[1].default_value = 0.8
    mulZ = nt.nodes.new("ShaderNodeMath")
    mulZ.operation = "MULTIPLY"
    mulZ.inputs[1].default_value = 3.2
    comb = nt.nodes.new("ShaderNodeCombineXYZ")
    brick = nt.nodes.new("ShaderNodeTexBrick")
    brick.inputs["Scale"].default_value = 3.0
    brick.inputs["Mortar Size"].default_value = 0.14
    brick.inputs["Mortar Smooth"].default_value = 0.5
    brick.inputs["Bias"].default_value = 0.0
    brick.inputs["Brick Width"].default_value = 0.5
    brick.inputs["Row Height"].default_value = 0.25
    brick.inputs["Color1"].default_value = (0.78, 0.5, 0.12, 1)
    brick.inputs["Color2"].default_value = (0.95, 0.68, 0.22, 1)
    brick.inputs["Mortar"].default_value = (0.09, 0.035, 0.008, 1)
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 1.0
    bump.inputs["Distance"].default_value = 0.02
    nt.links.new(tc.outputs["Object"], sep.inputs["Vector"])
    nt.links.new(sep.outputs["Y"], ang.inputs[0])
    nt.links.new(sep.outputs["X"], ang.inputs[1])
    nt.links.new(ang.outputs["Value"], mulA.inputs[0])
    nt.links.new(sep.outputs["Z"], mulZ.inputs[0])
    nt.links.new(mulA.outputs["Value"], comb.inputs["X"])
    nt.links.new(mulZ.outputs["Value"], comb.inputs["Y"])
    nt.links.new(comb.outputs["Vector"], brick.inputs["Vector"])
    nt.links.new(brick.outputs["Color"], b.inputs["Base Color"])
    nt.links.new(brick.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], b.inputs["Normal"])
    return m


def basket():
    bpy.ops.mesh.primitive_cone_add(vertices=128, radius1=0.36, radius2=0.485, depth=0.14, end_fill_type="NOTHING", location=(0, 0, 0.07))
    body = bpy.context.object
    body.data.materials.append(wicker())
    bpy.ops.object.shade_smooth()
    sol = body.modifiers.new("solid", "SOLIDIFY")
    sol.thickness = 0.012
    bpy.context.view_layer.objects.active = body
    bpy.ops.object.modifier_apply(modifier="solid")
    # the floor, so the inside reads dark and not see-through
    bpy.ops.mesh.primitive_circle_add(radius=0.34, fill_type="NGON", vertices=96, location=(0, 0, 0.012))
    fl = bpy.context.object
    fl.data.materials.append(glossy("inside", (0.03, 0.015, 0.006), 0.8))
    # the rim: a gold torus, and a thinner one at the foot
    for z, r, mr in ((0.142, 0.488, 0.02), (0.003, 0.362, 0.014)):
        bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=mr, major_segments=128, minor_segments=16, location=(0, 0, z))
        t = bpy.context.object
        t.data.materials.append(gold(1.05))
        bpy.ops.object.shade_smooth()


fresh()
basket()
lights(0.3)
camera_tilt(83, 0.086)   # seen 7 degrees above the front; the shift puts the basket (not its foot) in the middle of the 74 by 22 frame
render(os.path.join(OUT, "basket.png"))
