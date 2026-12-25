# The win-moment pieces of the six game families (css/fx-families.css, js/fx-families.js), rendered in Blender: one sprite per piece kind,
# in its family's colour (the die stays white with black pips, as the family's die has no colour). Original, modelled here: a card and a
# tile with a gradient face and a gold or white rim, a die with five pips, a glowing wheel light, a reel bar with a bright middle, a
# twelve-point spark and nothing else. No samples, no image files, no picture of anything real.
#
#   flock /tmp/hive-blender.lock blender -b -t 2 -P tools/assets/family-celebrations.py -- --out DIR [--samples 128]
#
# Writes DIR/<kind>.png (RGBA, transparent) at twice each piece's CSS box. tools/assets/family-celebrations-finish.py turns them into WebP.
import math
import os
import sys
import tempfile

import bpy
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []


def opt(name, default):
    return argv[argv.index(name) + 1] if name in argv else default


OUT = opt("--out", os.path.join(tempfile.gettempdir(), "family-celebrations"))
SAMPLES = int(opt("--samples", "128"))
os.makedirs(OUT, exist_ok=True)

WHITE = "#ffffff"
BLACK = "#0d0a08"
GOLD_RIM = "#b08a2e"

# kind, the family's colour (css/fx-families.css, --fxf), its sprite size in px (twice the CSS box), the ortho view width in units
SPRITES = [
    ("card", "#5fd89b", (68, 96), 1.2),
    ("die", None, (44, 44), 1.0),
    ("light", "#ffc247", (20, 20), 1.0),
    ("bar", "#ff86cc", (92, 18), 1.3),
    ("spark", "#57ccff", (24, 24), 0.62),
    ("tile", "#b39dff", (56, 56), 1.1),
]


def rgba(hex_):
    """sRGB hex to Blender's linear colour, so that the Standard view transform writes the same hex back."""
    h = hex_.lstrip("#")
    out = []
    for i in (0, 2, 4):
        c = int(h[i:i + 2], 16) / 255.0
        out.append(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4)
    return (out[0], out[1], out[2], 1.0)


def new_scene(size):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = SAMPLES
    scene.cycles.use_denoising = False
    scene.render.film_transparent = True
    scene.render.resolution_x, scene.render.resolution_y = size
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.view_settings.view_transform = "Standard"
    scene.view_settings.look = "None"
    world = bpy.data.worlds.new("world")
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs[0].default_value = (1, 1, 1, 1)
    world.node_tree.nodes["Background"].inputs[1].default_value = 0.6
    scene.world = world
    return scene


def camera(scene, ortho):
    data = bpy.data.cameras.new("camera")
    data.type = "ORTHO"
    data.ortho_scale = ortho
    cam = bpy.data.objects.new("camera", data)
    scene.collection.objects.link(cam)
    # looks along +Y from -Y: the front of each piece faces it, object Z is up in the picture
    cam.location = (0, -10, 0)
    cam.rotation_euler = (math.radians(90), 0, 0)
    scene.camera = cam


def area(scene, name, loc, energy, size):
    data = bpy.data.lights.new(name, "AREA")
    data.energy = energy
    data.size = size
    obj = bpy.data.objects.new(name, data)
    scene.collection.objects.link(obj)
    obj.location = loc
    obj.rotation_euler = (Vector((0, 0, 0)) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()


def lights(scene):
    area(scene, "key", (-2.5, -4.0, 3.5), 140, 3.0)
    area(scene, "fill", (3.0, -3.0, -1.0), 45, 4.0)


def plain(name, colour, roughness=0.3, emit=0.0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    if emit:
        node = nt.nodes.new("ShaderNodeEmission")
        node.inputs["Color"].default_value = rgba(colour)
        node.inputs["Strength"].default_value = emit
    else:
        node = nt.nodes.new("ShaderNodeBsdfPrincipled")
        node.inputs["Base Color"].default_value = rgba(colour)
        node.inputs["Roughness"].default_value = roughness
    nt.links.new(node.outputs[0], out.inputs["Surface"])
    return mat


def set_stops(ramp, stops):
    """Replaces a colour ramp's stops with (position, hex) pairs, in order (the new node starts with two)."""
    ramp.color_ramp.interpolation = "LINEAR"
    els = ramp.color_ramp.elements
    while len(els) > 1:
        els.remove(els[-1])
    els[0].position, els[0].color = stops[0][0], rgba(stops[0][1])
    for pos, hex_ in stops[1:]:
        els.new(pos).color = rgba(hex_)


def ramp_material(name, stops, component, roughness=0.3):
    """A surface whose colour runs along one axis of its generated coordinates (0 to 1 over the object), through (position, hex) stops."""
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Roughness"].default_value = roughness
    gen = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    set_stops(ramp, stops)
    nt.links.new(gen.outputs["Generated"], sep.inputs["Vector"])
    nt.links.new(sep.outputs[component], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(bsdf.outputs[0], out.inputs["Surface"])
    return mat


def spark_material(name, colour):
    """A white-hot centre fading to the family colour at the points: a spherical gradient on the star's generated coordinates."""
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    emit = nt.nodes.new("ShaderNodeEmission")
    emit.inputs["Strength"].default_value = 1.0
    gen = nt.nodes.new("ShaderNodeTexCoord")
    mapping = nt.nodes.new("ShaderNodeMapping")
    mapping.inputs["Location"].default_value = (-0.5, -0.5, 0.0)
    grad = nt.nodes.new("ShaderNodeTexGradient")
    grad.gradient_type = "SPHERICAL"
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    set_stops(ramp, [(0.0, colour), (0.55, colour), (0.9, WHITE), (1.0, WHITE)])
    nt.links.new(gen.outputs["Generated"], mapping.inputs["Vector"])
    nt.links.new(mapping.outputs["Vector"], grad.inputs["Vector"])
    nt.links.new(grad.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], emit.inputs["Color"])
    nt.links.new(emit.outputs[0], out.inputs["Surface"])
    return mat


def rounded_box(name, size, bevel):
    bpy.ops.mesh.primitive_cube_add(size=1.0)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    mod = obj.modifiers.new("Bevel", "BEVEL")
    mod.width = bevel
    mod.segments = 3
    mod.limit_method = "ANGLE"
    bpy.ops.object.shade_smooth()
    return obj


def card_like(kind, face_stops, rim_hex):
    """A flat card or tile: the front and back take the gradient face, the edges the rim."""
    obj = rounded_box(kind, (0.62, 0.06, 0.88) if kind == "card" else (0.8, 0.06, 0.8), 0.02)
    face = ramp_material(kind + "-face", face_stops, "Z")
    rim = plain(kind + "-rim", rim_hex, 0.25)
    obj.data.materials.append(face)
    obj.data.materials.append(rim)
    for p in obj.data.polygons:
        p.material_index = 0 if abs(p.normal.y) > 0.5 else 1
    obj.rotation_euler = (math.radians(12), 0, math.radians(-9))
    return [obj]


def make_card(colour):
    # the CSS gradient: white over the top half, then the family colour at the foot
    return card_like("card", [(0.0, colour), (0.48, WHITE), (1.0, WHITE)], GOLD_RIM)


def make_tile(colour):
    return card_like("tile", [(0.0, colour), (0.6, WHITE), (1.0, WHITE)], WHITE)


def make_die(_colour):
    body = rounded_box("die", (0.5, 0.5, 0.5), 0.05)
    body.data.materials.append(plain("die-body", WHITE, 0.2))
    pips = [(-0.13, -0.13), (0.13, -0.13), (0.0, 0.0), (-0.13, 0.13), (0.13, 0.13)]
    parts = [body]
    for x, z in pips:
        bpy.ops.mesh.primitive_cylinder_add(radius=0.055, depth=0.012, location=(x, -0.252, z), rotation=(math.radians(90), 0, 0))
        pip = bpy.context.active_object
        pip.data.materials.append(plain("pip", BLACK, 0.25))
        bpy.ops.object.shade_smooth()
        parts.append(pip)
    holder = bpy.data.objects.new("die-holder", None)
    bpy.context.scene.collection.objects.link(holder)
    for part in parts:
        part.parent = holder
    holder.rotation_euler = (math.radians(18), 0, math.radians(-24))
    return parts


def bulb_material(name, colour):
    """A lit glass bulb: white where the surface faces the camera, the family colour at its rim (Layer Weight's facing)."""
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    emit = nt.nodes.new("ShaderNodeEmission")
    emit.inputs["Strength"].default_value = 1.0
    facing = nt.nodes.new("ShaderNodeLayerWeight")
    facing.inputs["Blend"].default_value = 0.5
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    set_stops(ramp, [(0.0, WHITE), (0.35, WHITE), (0.75, colour), (1.0, colour)])
    nt.links.new(facing.outputs["Facing"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], emit.inputs["Color"])
    nt.links.new(emit.outputs[0], out.inputs["Surface"])
    return mat


def make_light(colour):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.42, location=(0, 0, 0), segments=32, ring_count=16)
    bulb = bpy.context.active_object
    bulb.data.materials.append(bulb_material("light-bulb", colour))
    bpy.ops.object.shade_smooth()
    return [bulb]


def make_bar(colour):
    obj = rounded_box("bar", (1.0, 0.1, 0.2), 0.045)
    obj.data.materials.append(ramp_material("bar-face", [(0.0, colour), (0.5, WHITE), (1.0, colour)], "X", 0.35))
    return [obj]


def make_spark(colour):
    # the star of the CSS clip-path (its ten points, in per cent of the box), scaled to 0.6 units
    pts = [(50, 0), (61, 35), (98, 35), (68, 57), (79, 91), (50, 70), (21, 91), (32, 57), (2, 35), (39, 35)]
    verts = [((x - 50) / 100.0 * 0.6, 0.0, (50 - y) / 100.0 * 0.6) for x, y in pts]
    mesh = bpy.data.meshes.new("spark")
    mesh.from_pydata(verts, [], [list(range(len(verts)))])
    mesh.update()
    obj = bpy.data.objects.new("spark", mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj.data.materials.append(spark_material("spark-glow", colour))
    return [obj]


MAKERS = {"card": make_card, "die": make_die, "light": make_light, "bar": make_bar, "spark": make_spark, "tile": make_tile}

for kind, colour, size, ortho in SPRITES:
    scene = new_scene(size)
    MAKERS[kind](colour or WHITE)
    camera(scene, ortho)
    lights(scene)
    scene.render.filepath = os.path.join(OUT, kind + ".png")
    bpy.ops.render.render(write_still=True)
    print("rendered", kind, size, "->", scene.render.filepath)
