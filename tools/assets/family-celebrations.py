# The win-moment pieces of the six game families (css/fx-families.css, js/fx-families.js), rendered in Blender: one sprite per piece kind,
# in its family's colour (the die stays white with black pips, as the family's die has no colour). Original, modelled here: a card and a
# tile with rounded corners, a gradient face and a gold or white rim round the face, a die with five pips, a glowing wheel light, a reel
# bar with a bright middle and a five-pointed star for the spark. No samples, no image files, no picture of anything real.
# Each piece fills its frame, so it shows at the full size of its CSS box; the shadows and the light's glow are the stylesheet's.
#
#   flock /tmp/hive-blender.lock blender -b -t 2 -P tools/assets/family-celebrations.py -- --out DIR [--samples 128]
#
# Writes DIR/<kind>.png (RGBA, transparent) at twice each piece's CSS box. tools/assets/family-celebrations-finish.py turns them into WebP.
import math
import os
import sys
import tempfile

import bmesh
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

PX = 0.01  # units per sprite px of the flat pieces (card, tile, bar), so their corners and rims are given in px
SPARK_BOX = 0.6  # the spark's CSS box in units: the camera shows exactly it, so the star sits in the box as the CSS clip-path does

# kind, the family's colour (css/fx-families.css, --fxf), its sprite size in px (twice the CSS box), the ortho view width in units
# (None: the camera is fitted to the piece, which then fills the frame)
SPRITES = [
    ("card", "#5fd89b", (68, 96), None),
    ("die", None, (44, 44), None),
    ("light", "#ffc247", (20, 20), None),
    ("bar", "#ff86cc", (92, 18), None),
    ("spark", "#57ccff", (24, 24), SPARK_BOX),
    ("tile", "#b39dff", (56, 56), None),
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


def bounds():
    """The box of every mesh as the camera sees it (it looks along +Y): min x, max x, min z, max z."""
    bpy.context.view_layer.update()
    graph = bpy.context.evaluated_depsgraph_get()
    points = []
    for obj in bpy.context.scene.objects:
        if obj.type != "MESH":
            continue
        shown = obj.evaluated_get(graph)
        mesh = shown.to_mesh()
        points.extend(shown.matrix_world @ v.co for v in mesh.vertices)
        shown.to_mesh_clear()
    return min(p.x for p in points), max(p.x for p in points), min(p.z for p in points), max(p.z for p in points)


def camera(scene, ortho):
    data = bpy.data.cameras.new("camera")
    data.type = "ORTHO"
    x = z = 0.0
    if ortho is None:
        x0, x1, z0, z1 = bounds()
        x, z = (x0 + x1) / 2, (z0 + z1) / 2
        w, h = scene.render.resolution_x, scene.render.resolution_y
        # ortho_scale spans the longer side of the picture: take the scale at which neither side of the piece is cut off
        ortho = max(w, h) / min(w / (x1 - x0), h / (z1 - z0))
    data.ortho_scale = ortho
    cam = bpy.data.objects.new("camera", data)
    scene.collection.objects.link(cam)
    # looks along +Y from -Y: the front of each piece faces it, object Z is up in the picture
    cam.location = (x, -10, z)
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
    # the star lies in X and Z: drop Y and measure from the middle of the other two
    mapping.inputs["Scale"].default_value = (1.0, 0.0, 1.0)
    mapping.inputs["Location"].default_value = (-0.5, 0.0, -0.5)
    grad = nt.nodes.new("ShaderNodeTexGradient")
    grad.gradient_type = "SPHERICAL"
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    set_stops(ramp, [(0.0, colour), (0.68, colour), (0.84, WHITE), (1.0, WHITE)])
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


def outline(w, h, r, segments=8):
    """A rounded rectangle's corner points (x, z), centred, going counterclockwise as the camera sees it."""
    pts = []
    for cx, cz, start in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
        for i in range(segments + 1):
            a = math.radians(start + 90 * i / segments)
            pts.append((cx + r * math.cos(a), cz + r * math.sin(a)))
    return pts


def slab(name, size, radius, depth, face, rim=None, rim_width=0):
    """A flat rounded rectangle, size and radius in sprite px. With a rim material, the outer rim_width px of the front and the edges
    take it, and the face material stays inside."""
    w, h, r, t = size[0] * PX, size[1] * PX, radius * PX, rim_width * PX
    outer = outline(w, h, r)
    n = len(outer)
    front = -depth / 2
    verts = [(x, front, z) for x, z in outer] + [(x, -front, z) for x, z in outer]
    faces = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]  # the edges
    faces.append(tuple(range(2 * n - 1, n - 1, -1)))  # the back
    materials = [1 if rim else 0] * len(faces)
    if rim:
        verts += [(x, front, z) for x, z in outline(w - 2 * t, h - 2 * t, max(r - t, PX))]
        faces += [(i, (i + 1) % n, 2 * n + (i + 1) % n, 2 * n + i) for i in range(n)]  # the rim's ring on the front
        materials += [1] * n
        faces.append(tuple(range(2 * n, 3 * n)))
    else:
        faces.append(tuple(range(n)))
    materials.append(0)
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    mesh.materials.append(face)
    if rim:
        mesh.materials.append(rim)
    for poly, index in zip(mesh.polygons, materials):
        poly.material_index = index
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    mod = obj.modifiers.new("Bevel", "BEVEL")  # only the sharp edges between the front, the sides and the back
    mod.width = 1.5 * PX
    mod.segments = 2
    mod.limit_method = "ANGLE"
    return obj


def card_like(kind, size, radius, face_stops, rim_hex):
    """A card or tile, turned only a little (more leaves gaps inside its square box-shadow): the gradient face inside a rim 4 px wide
    (2 px of the CSS box)."""
    obj = slab(kind, size, radius, 0.05, ramp_material(kind + "-face", face_stops, "Z"), plain(kind + "-rim", rim_hex, 0.25), 4)
    obj.rotation_euler = (math.radians(7), 0, math.radians(-4))
    return [obj]


def make_card(colour):
    # the CSS gradient: white over the top half, then the family colour at the foot; corners of 5 CSS px, as the box-shadow has
    return card_like("card", (68, 96), 10, [(0.0, colour), (0.48, WHITE), (1.0, WHITE)], GOLD_RIM)


def make_tile(colour):
    return card_like("tile", (56, 56), 12, [(0.0, colour), (0.6, WHITE), (1.0, WHITE)], WHITE)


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
    """A lit glass bulb: a small white spot where the surface faces the camera, the family colour round it (Layer Weight's facing)."""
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
    set_stops(ramp, [(0.0, WHITE), (0.04, WHITE), (0.25, colour), (1.0, colour)])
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
    return [slab("bar", (92, 18), 6, 0.1, ramp_material("bar-face", [(0.0, colour), (0.5, WHITE), (1.0, colour)], "X", 0.35))]


def make_spark(colour):
    # the five-pointed star of the CSS clip-path (its ten points, in per cent of the box), scaled to the box in units
    pts = [(50, 0), (61, 35), (98, 35), (68, 57), (79, 91), (50, 70), (21, 91), (32, 57), (2, 35), (39, 35)]
    verts = [((x - 50) / 100.0 * SPARK_BOX, 0.0, (50 - y) / 100.0 * SPARK_BOX) for x, y in pts]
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
