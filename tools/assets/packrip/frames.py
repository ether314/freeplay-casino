# Pack Rip card frame, step two (art lane): renders the height maps from frame_maps.py as real reflective metal under studio lights, one render per
# rarity. The camera looks straight down on a plane whose surface is bumped by the height map, so every bevel catches the light the way cast metal
# does; frame_maps.py `post` then cuts the render to its mask and adds the shadow.
#
#   blender -b --python tools/assets/packrip/frames.py -- DIR [common,rare,...]
import math
import os
import sys

import bpy
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
DIR = argv[0]
ONLY = argv[1].split(",") if len(argv) > 1 else ["common", "uncommon", "rare", "epic", "legend", "mythic"]
RES = int(os.environ.get("FRAME_RES", "1280"))
BUMP = float(os.environ.get("FRAME_BUMP", "0.02"))
CROP = os.environ.get("FRAME_CROP", "")  # "x0,y0,x1,y1" as fractions: render a part only (for tuning)
TAG = os.environ.get("FRAME_TAG", "")
SAMPLES = int(os.environ.get("FRAME_SAMPLES", "64"))


def lin(c):
    return (c[0] ** 2.2, c[1] ** 2.2, c[2] ** 2.2, 1.0)


METAL = {
    "common": ((0.55, 0.38, 0.26), 0.34),
    "uncommon": ((0.88, 0.9, 0.95), 0.2),
    "rare": ((1.0, 0.76, 0.32), 0.2),
    "epic": ((0.98, 0.58, 0.52), 0.16),
    "legend": ((1.0, 0.82, 0.3), 0.12),
    "mythic": ((0.93, 0.93, 0.97), 0.12),
}


def render(rarity):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = SAMPLES
    sc.cycles.use_denoising = False
    sc.cycles.max_bounces = 6
    sc.cycles.glossy_bounces = 4
    sc.render.resolution_x = RES
    sc.render.resolution_y = int(RES * 1.4)
    sc.render.film_transparent = False
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGB"
    sc.view_settings.view_transform = "Standard"
    sc.view_settings.exposure = -0.3
    # world: a soft gradient, brighter overhead, so flat metal reads as itself
    world = bpy.data.worlds.new("w")
    world.use_nodes = True
    nt = world.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputWorld")
    bg = nt.nodes.new("ShaderNodeBackground")
    bg.inputs["Strength"].default_value = 1.0
    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tc.outputs["Generated"], sep.inputs[0])
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.35
    ramp.color_ramp.elements[0].color = (0.02, 0.02, 0.03, 1)
    ramp.color_ramp.elements[1].position = 0.95
    ramp.color_ramp.elements[1].color = (0.3, 0.27, 0.24, 1)
    nt.links.new(sep.outputs["Z"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bg.inputs["Color"])
    nt.links.new(bg.outputs[0], out.inputs[0])
    sc.world = world

    # the plate, bumped by the height map
    bpy.ops.mesh.primitive_plane_add(size=1.0, location=(0, 0, 0))
    pl = bpy.context.object
    pl.scale = (1.0, 1.4, 1.0)
    m = bpy.data.materials.new("metal")
    m.use_nodes = True
    mt = m.node_tree
    bsdf = mt.nodes["Principled BSDF"]
    img = bpy.data.images.load(os.path.join(DIR, "height-%s.png" % rarity))
    img.colorspace_settings.name = "Non-Color"
    tex = mt.nodes.new("ShaderNodeTexImage")
    tex.image = img
    tex.interpolation = "Linear"
    tex.extension = "EXTEND"
    bump = mt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 1.0
    bump.inputs["Distance"].default_value = BUMP
    mt.links.new(tex.outputs["Color"], bump.inputs["Height"])
    mt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    color, rough = METAL[rarity]
    bsdf.inputs["Metallic"].default_value = 1.0
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Base Color"].default_value = lin(color)
    pl.data.materials.append(m)

    # studio lights: big soft boxes low on each side, so a bevel facing a side lights up
    def area(name, loc, energy, size, color=(1, 1, 1)):
        d = bpy.data.lights.new(name, "AREA")
        d.energy = energy
        d.size = size
        d.color = color
        ob = bpy.data.objects.new(name, d)
        bpy.context.collection.objects.link(ob)
        ob.location = loc
        ob.rotation_euler = (Vector((0, 0, 0)) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()

    if rarity == "mythic":  # silver under four colored lights: every bevel shows a different hue
        area("ul", (-1.6, 1.8, 1.6), 300, 2.4, (1.0, 0.8, 0.3))
        area("ur", (1.8, 1.4, 1.2), 240, 2.0, (1.0, 0.35, 0.75))
        area("lr", (1.6, -1.8, 1.4), 240, 2.4, (0.3, 0.9, 1.0))
        area("ll", (-1.8, -1.4, 1.2), 240, 2.0, (0.6, 0.45, 1.0))
    else:
        area("ul", (-1.6, 1.8, 1.6), 300, 2.4, (1.0, 0.95, 0.88))
        area("ur", (1.8, 1.4, 1.2), 130, 2.0, (0.85, 0.9, 1.0))
        area("lr", (1.6, -1.8, 1.4), 80, 2.4, (1.0, 0.9, 0.8))
        area("ll", (-1.8, -1.4, 1.2), 160, 2.0, (0.9, 0.95, 1.0))
    area("top", (0, 0, 3.0), 40, 3.0)

    # an overhead sheet of light that the camera cannot see: flat metal mirrors it, so the plateaus carry a diagonal sheen like foil
    bpy.ops.mesh.primitive_plane_add(size=3.4, location=(0, 0, 0.9))
    sheet = bpy.context.object
    sheet.visible_camera = False
    em = bpy.data.materials.new("sheet")
    em.use_nodes = True
    et = em.node_tree
    et.nodes.clear()
    eo = et.nodes.new("ShaderNodeOutputMaterial")
    ee = et.nodes.new("ShaderNodeEmission")
    ecoord = et.nodes.new("ShaderNodeTexCoord")
    emap = et.nodes.new("ShaderNodeMapping")
    emap.inputs["Rotation"].default_value = (0, 0, 0.62)
    egrad = et.nodes.new("ShaderNodeTexGradient")
    eramp = et.nodes.new("ShaderNodeValToRGB")
    et.links.new(ecoord.outputs["Generated"], emap.inputs["Vector"])
    et.links.new(emap.outputs["Vector"], egrad.inputs["Vector"])
    et.links.new(egrad.outputs["Fac"], eramp.inputs["Fac"])
    et.links.new(eramp.outputs["Color"], ee.inputs["Color"])
    et.links.new(ee.outputs[0], eo.inputs[0])
    if rarity == "mythic":
        stops = [(0.0, (1.0, 0.85, 0.35)), (0.2, (1.0, 0.4, 0.7)), (0.4, (0.5, 0.45, 1.0)), (0.6, (0.3, 0.95, 1.0)), (0.8, (0.6, 1.0, 0.5)), (1.0, (1.0, 0.8, 0.4))]
    else:
        stops = [(0.0, (0.05, 0.04, 0.04)), (0.28, (1.0, 0.95, 0.88)), (0.42, (0.2, 0.18, 0.16)), (0.62, (0.95, 0.9, 0.85)), (0.8, (0.12, 0.1, 0.1)), (1.0, (0.5, 0.45, 0.4))]
    els = eramp.color_ramp.elements
    els[0].position, els[0].color = stops[0][0], lin(stops[0][1])
    els[1].position, els[1].color = stops[-1][0], lin(stops[-1][1])
    for pos, col in stops[1:-1]:
        els.new(pos).color = lin(col)
    ee.inputs["Strength"].default_value = float(os.environ.get("FRAME_SHEET", "0.45" if rarity == "mythic" else "0.9"))
    sheet.data.materials.append(em)

    cam = bpy.data.cameras.new("cam")
    cam.type = "ORTHO"
    cam.ortho_scale = 1.4
    co = bpy.data.objects.new("cam", cam)
    bpy.context.collection.objects.link(co)
    co.location = (0, 0, 3)
    sc.camera = co
    sc.render.resolution_x = RES
    sc.render.resolution_y = int(RES * 1.4)
    if CROP:
        x0, y0, x1, y1 = [float(v) for v in CROP.split(",")]
        sc.render.use_border = True
        sc.render.use_crop_to_border = True
        sc.render.border_min_x, sc.render.border_min_y, sc.render.border_max_x, sc.render.border_max_y = x0, y0, x1, y1
    sc.render.filepath = os.path.join(DIR, "render-%s%s.png" % (rarity, TAG))
    bpy.ops.render.render(write_still=True)
    print("rendered", rarity, flush=True)


for r in ONLY:
    render(r)
