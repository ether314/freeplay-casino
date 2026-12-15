# The Whack-a-Gem pit and bomb, rendered (art lane, 2026-12-15, queue item 27): a rocky pit seen from above and in front (a violet-grey stone rim round a dark floor) in two layers,
# so an item can rise from inside it -- `hole-back` (rim and floor) is the hole's background and `hole-rim` (the front half of the rim alone) is drawn over the item, which then
# comes up from behind the lip -- and an iron bomb with a brass cap and a fuse stub.
#
#   blender -b -P tools/assets/whack-pieces.py -- --out DIR --kind hole|bomb [--scale 2] [--samples 192] [--ss 2]
#
# A hole is up to 112 CSS px square (the game's .wg-hole, 91 px at 390 px wide) and the picture fills it edge to edge; the bomb is drawn square too.
# One PNG (RGBA) per picture: hole-back.png, hole-rim.png, bomb.png. tools/assets/whack-pieces-finish.py cuts the rim to its front half and writes assets/whack/holes.webp and bomb.webp.
import math
import os
import sys

import bmesh
import bpy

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


def stone():
    """Violet-grey rock: two tones mixed by noise, a strong rough bump."""
    m = new_mat("stone")
    nt = m.node_tree
    b = principled(m)
    b.inputs["Roughness"].default_value = 0.72
    b.inputs["Specular IOR Level"].default_value = 0.35
    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (7.0, 7.0, 7.0)
    nz = nt.nodes.new("ShaderNodeTexNoise")
    nz.inputs["Detail"].default_value = 8.0
    nz.inputs["Roughness"].default_value = 0.62
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = (0.065, 0.047, 0.105, 1)
    ramp.color_ramp.elements[1].color = (0.26, 0.22, 0.33, 1)
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.65
    bump.inputs["Distance"].default_value = 0.03
    nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])
    nt.links.new(mp.outputs["Vector"], nz.inputs["Vector"])
    nt.links.new(nz.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], b.inputs["Base Color"])
    nt.links.new(nz.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], b.inputs["Normal"])
    return m


def hole(layer):
    """The pit: a rocky dome with a round pit cut clean through it, and (for the back layer) a dark floor inside."""
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.46, segments=96, ring_count=48, location=(0, 0, 0))
    dome = bpy.context.object
    dome.name = "dome"
    dome.scale = (1.0, 1.0, 0.3)
    bpy.ops.object.transform_apply(scale=True)
    dome.data.materials.append(stone())
    bpy.ops.object.shade_smooth()
    tex = bpy.data.textures.new("rock", "CLOUDS")
    tex.noise_scale = 0.16
    tex.noise_depth = 4
    dm = dome.modifiers.new("rough", "DISPLACE")
    dm.texture = tex
    dm.strength = 0.045
    dm.mid_level = 0.5
    bpy.context.view_layer.objects.active = dome
    bpy.ops.object.modifier_apply(modifier="rough")
    bpy.ops.mesh.primitive_cylinder_add(radius=0.3, depth=2.0, vertices=96, location=(0, 0, 0))
    cut = bpy.context.object
    cut.name = "cut"
    bo = dome.modifiers.new("pit", "BOOLEAN")
    bo.operation = "DIFFERENCE"
    bo.object = cut
    bo.solver = "EXACT"
    bpy.context.view_layer.objects.active = dome
    bpy.ops.object.modifier_apply(modifier="pit")
    bpy.data.objects.remove(cut, do_unlink=True)
    bpy.ops.mesh.primitive_circle_add(radius=0.305, fill_type="NGON", vertices=96, location=(0, 0, -0.02))
    floor = bpy.context.object
    floor.name = "floor"
    floor.data.materials.append(glossy("pit-floor", (0.003, 0.002, 0.008), 0.8, (0.05, 0.02, 0.15), 0.18))
    floor.data.materials[0].node_tree.nodes["Principled BSDF"].inputs["Coat Weight"].default_value = 0.0
    if layer == "rim":
        floor.hide_render = True


def bomb():
    mat = glossy("iron", (0.025, 0.025, 0.032), 0.36)
    p = principled(mat)
    p.inputs["Metallic"].default_value = 0.85
    p.inputs["Coat Weight"].default_value = 0.4
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.38, segments=64, ring_count=32, location=(0, 0, 0))
    ball = bpy.context.object
    ball.data.materials.append(mat)
    bpy.ops.object.shade_smooth()
    # a brass cap on the sphere's upper right, facing out along its normal, with a curled fuse standing on it
    ang = math.radians(38)
    nx, nz = math.sin(ang), math.cos(ang)
    bpy.ops.mesh.primitive_cylinder_add(radius=0.12, depth=0.13, vertices=48, location=(0.37 * nx, 0.0, 0.37 * nz))
    cap = bpy.context.object
    cap.rotation_euler = (0, ang, 0)
    cap.data.materials.append(gold())
    bpy.ops.object.shade_smooth()
    bx, bz = 0.37 * nx + 0.06 * nx, 0.37 * nz + 0.06 * nz
    cu = bpy.data.curves.new("fuse", "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = 0.017
    cu.bevel_resolution = 6
    sp = cu.splines.new("BEZIER")
    pts = [(0.0, 0.0), (0.02, 0.09), (0.09, 0.15), (0.17, 0.12)]
    sp.bezier_points.add(len(pts) - 1)
    for bp, (dx, dz) in zip(sp.bezier_points, pts):
        bp.co = (bx + dx, 0.0, bz + dz)
        bp.handle_left_type = bp.handle_right_type = "AUTO"
    fuse = bpy.data.objects.new("fuse", cu)
    bpy.context.collection.objects.link(fuse)
    fuse.data.materials.append(glossy("fuse", (0.42, 0.27, 0.12), 0.6))



fresh()
if KIND == "hole":
    for layer in ("back", "rim"):
        fresh()
        hole(layer)
        lights(0.28)
        camera_tilt(50, 0.06)
        render(os.path.join(OUT, f"hole-{layer}.png"))
else:
    fresh()
    bomb()
    lights(0.3)
    camera_tilt(18, 0.0)
    render(os.path.join(OUT, "bomb.png"))
