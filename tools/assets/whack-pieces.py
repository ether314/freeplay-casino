# The Whack-a-Gem pit, rendered (art lane, 2026-12-15, queue item 27; 2026-12-24 a carnival well: a moulded, riveted brass rim round a velvet-lined
# pit, in place of the grey stone ring), seen from above and in front, in two layers, so an item can rise from inside it -- `hole-back` (rim and floor) is the hole's background and `hole-rim` (the front half of the rim alone) is drawn over the item, which then
# comes up from behind the lip. The bomb is the Mines one (tools/assets/mines-pieces.py), since 2026-12-23.
#
#   blender -b -P tools/assets/whack-pieces.py -- --out DIR --kind hole [--scale 2] [--samples 192] [--ss 2]
#
# A hole is up to 112 CSS px square (the game's .wg-hole, 91 px at 390 px wide) and the picture fills it edge to edge.
# One PNG (RGBA) per picture: hole-back.png and hole-rim.png. tools/assets/whack-pieces-finish.py cuts the rim to its front half and writes assets/whack/holes.webp.
import math
import os
import sys

import bmesh
import bpy
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []


def opt(name, default):
    return argv[argv.index(name) + 1] if name in argv else default


OUT = opt("--out", "/tmp/whack-pieces")
KIND = opt("--kind", "hole")
SCALE = float(opt("--scale", "2"))
SAMPLES = int(opt("--samples", "192"))
SS = int(opt("--ss", "2"))
os.makedirs(OUT, exist_ok=True)
PX = SCALE * SS
UNIT_PX, W, H = 112.0, 1.0, 1.0   # the element, in units (its width = 1)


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


def revolve(name, profile, m, steps=144):
    """A solid of revolution about z from a list of (radius, height) points."""
    verts = [(r * math.cos(math.tau * i / steps), r * math.sin(math.tau * i / steps), z) for i in range(steps) for r, z in profile]
    n = len(profile)
    faces = [(i * n + j, ((i + 1) % steps) * n + j, ((i + 1) % steps) * n + j + 1, i * n + j + 1) for i in range(steps) for j in range(n - 1)]
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    for f in me.polygons:
        f.use_smooth = True
    me.materials.append(m)
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    return o


def hole(layer):
    """The well: a moulded, riveted brass ring round a velvet-lined pit, and (for the back layer) a dark floor inside."""
    brass = new_mat("well-brass")  # polished, not the brushed gold(): a fairground rim catches the lamps
    bb = principled(brass)
    bb.inputs["Base Color"].default_value = (0.83, 0.5, 0.14, 1)
    bb.inputs["Metallic"].default_value = 1.0
    bb.inputs["Roughness"].default_value = 0.2
    for loc, energy, size in (((0.2, -2.4, 0.9), 14, 1.6), ((-2.4, 0.8, 1.2), 22, 0.5), ((1.6, 2.2, 1.0), 26, 0.4)):  # something for the metal to mirror
        d = bpy.data.lights.new("strip", "AREA")
        d.energy, d.size = energy, size
        o = bpy.data.objects.new("strip", d)
        bpy.context.collection.objects.link(o)
        o.location = loc
        o.rotation_euler = (-Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    revolve("ring", [(0.300, 0.104), (0.306, 0.130), (0.326, 0.142), (0.345, 0.130), (0.352, 0.110), (0.364, 0.110), (0.375, 0.134),
                     (0.405, 0.148), (0.438, 0.130), (0.450, 0.100), (0.452, 0.070), (0.466, 0.050), (0.468, 0.008), (0.458, -0.01)], brass)
    velvet = new_mat("velvet")
    b = principled(velvet)
    b.inputs["Base Color"].default_value = (0.11, 0.006, 0.035, 1)
    b.inputs["Roughness"].default_value = 0.85
    b.inputs["Sheen Weight"].default_value = 0.6
    b.inputs["Sheen Tint"].default_value = (0.8, 0.25, 0.4, 1)
    noise_bump(velvet, 90.0, 0.25)
    revolve("lining", [(0.292, -0.03), (0.3, 0.02), (0.3, 0.104)], velvet)
    for k in range(10):
        a = math.tau * (k + 0.5) / 10
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.022, location=(0.406 * math.cos(a), 0.406 * math.sin(a), 0.146))
        bpy.context.object.data.materials.append(brass)
        bpy.ops.object.shade_smooth()
    bpy.ops.mesh.primitive_circle_add(radius=0.305, fill_type="NGON", vertices=96, location=(0, 0, -0.025))
    floor = bpy.context.object
    floor.name = "floor"
    floor.data.materials.append(glossy("pit-floor", (0.004, 0.001, 0.006), 0.8, (0.08, 0.01, 0.05), 0.14))
    floor.data.materials[0].node_tree.nodes["Principled BSDF"].inputs["Coat Weight"].default_value = 0.0
    if layer == "rim":
        floor.hide_render = True


fresh()
if KIND == "hole":
    for layer in ("back", "rim"):
        fresh()
        hole(layer)
        lights(0.28)
        camera_tilt(50, 0.06)
        render(os.path.join(OUT, f"hole-{layer}.png"))
