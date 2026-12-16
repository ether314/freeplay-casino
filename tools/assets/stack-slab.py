# Stack Tower's slabs, rendered (art lane, 2026-12-15, queue item 30): three enamel slabs (pink, cyan, gold: the game's three colors, picked by .st-block:nth-child) with a bevel, a
# brass inlay stripe and a bright top edge, drawn as one long slab each. tools/assets/stack-slab-finish.py cuts each into two end caps and a middle so css/stackskin.css can
# stretch it to any width as a border-image (the game sets each slab's width from the overlap, down to a sliver).
#
#   blender -b -P tools/assets/stack-slab.py -- --out DIR [--scale 2] [--samples 128] [--ss 2]
#
# Writes DIR/slab-pink.png, slab-cyan.png and slab-gold.png (RGBA).
import math
import os
import sys

import bmesh
import bpy

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []


def opt(name, default):
    return argv[argv.index(name) + 1] if name in argv else default


OUT = opt("--out", "/tmp/stack-slabs")
SCALE = float(opt("--scale", "2"))
SAMPLES = int(opt("--samples", "192"))
SS = int(opt("--ss", "2"))
os.makedirs(OUT, exist_ok=True)
PX = SCALE * SS
UNIT_PX, W, H = 26.0, 6.0, 1.0   # a slab is 26 CSS px high (css/minigames.css, .st-block); a long one is drawn, and the finish script cuts it into two caps and a middle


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


def lights_slab(world_strength=0.22):
    """A long slab is stretched sideways, so its light must not change along its length: two wide rectangle lights (as long as the slab) and a flat world."""
    world = bpy.data.worlds.new("w")
    bpy.context.scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes["Background"]
    bg.inputs["Color"].default_value = (0.78, 0.76, 0.9, 1)
    bg.inputs["Strength"].default_value = world_strength
    bpy.ops.object.light_add(type="AREA", location=(0, -2.2, 3.0))
    key = bpy.context.object
    key.data.shape = "RECTANGLE"
    key.data.size = 18.0
    key.data.size_y = 2.4
    key.data.energy = 190
    key.rotation_euler = (math.radians(38), 0, 0)
    bpy.ops.object.light_add(type="AREA", location=(0, -3.0, -0.4))
    fill = bpy.context.object
    fill.data.shape = "RECTANGLE"
    fill.data.size = 18.0
    fill.data.size_y = 1.2
    fill.data.energy = 45
    fill.rotation_euler = (math.radians(95), 0, 0)


def slab(kind):
    body_mat = {
        "pink": glossy("enamel", (0.9, 0.03, 0.3), 0.22),
        "cyan": glossy("enamel", (0.0, 0.5, 0.86), 0.22),
        "gold": gold(1.0),
    }[kind]
    if kind != "gold":
        b = principled(body_mat)
        b.inputs["Coat Weight"].default_value = 0.55
        b.inputs["Coat Roughness"].default_value = 0.08
        b.inputs["Subsurface Weight"].default_value = 0.25
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, 0, 0))
    sl = bpy.context.object
    sl.scale = (W * 0.995, 0.9, 0.8)
    bpy.ops.object.transform_apply(scale=True)
    bev = sl.modifiers.new("bev", "BEVEL")
    bev.width = 0.17
    bev.segments = 6
    bev.limit_method = "NONE"
    bpy.context.view_layer.objects.active = sl
    bpy.ops.object.modifier_apply(modifier="bev")
    sl.data.materials.append(body_mat)
    bpy.ops.object.shade_smooth()
    # a brass inlay stripe across the front face (a darker bronze one on the gold slab)
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, -0.452, -0.03))
    st = bpy.context.object
    st.scale = (W * 0.97, 0.03, 0.09)
    bpy.ops.object.transform_apply(scale=True)
    st.data.materials.append(gold(1.1 if kind != "gold" else 0.55))
    bpy.ops.object.shade_smooth()


for kind in ("pink", "cyan", "gold"):
    fresh()
    slab(kind)
    lights_slab(0.22)
    camera_tilt(80, 0.0)   # 10 degrees above the front: the top edge catches the light as a thin bright band
    bpy.context.object  # the camera
    bpy.context.scene.camera.data.ortho_scale = W
    render(os.path.join(OUT, "slab-%s.png" % kind))
