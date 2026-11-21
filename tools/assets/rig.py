# Shared studio rig for the art lane: a clean scene, soft-box lights, a dark violet world (so glass and gold
# have something to reflect), camera framing and the Cycles settings. Imported by sprite.py and preview.py.
# Needs the `bpy` package (Blender as a Python module). Not run on its own.
import math, os, bpy
from mathutils import Vector

GEM_BACKDROP = (0.05, 0.03, 0.12, 1)    # the dark violet of the Gem Rush stage: glass shows a deep colour, not a pastel
METAL_BACKDROP = (0.30, 0.24, 0.48, 1)  # a lit violet: gold has something bright to reflect, or it reads brown


# Camera (elevation, azimuth) per model, by the first word of its file name. The flat extrusions face the camera
# straight on, the coin is tipped up so its face shows, and the gems keep the three-quarter view that shows the table.
VIEWS = {"coin": (50, 0), "seven": (10, 0), "star": (10, 0), "crown": (12, 0), "bars": (16, -6), "gem": (16, -24)}


def view_for(name):
    return VIEWS.get(os.path.basename(name).split("-")[0].split(".")[0], VIEWS["gem"])


def new_scene(src=""):
    """A clean scene with the studio world. Gems get the dark backdrop, metal the lit one (see the notes above)."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    gem = os.path.basename(src).startswith("gem")
    colour, strength = (GEM_BACKDROP, 0.6) if gem else (METAL_BACKDROP, 1.0)
    world = bpy.data.worlds.new("Studio")
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs["Color"].default_value = colour
    world.node_tree.nodes["Background"].inputs["Strength"].default_value = strength
    bpy.context.scene.world = world


def import_glb(path):
    bpy.ops.import_scene.gltf(filepath=path)
    return [o for o in bpy.context.scene.objects if o.type == "MESH"]


def normalise(objs, size=2.0):
    """Centre the whole model on the origin and scale its largest side to `size` units.

    The centre is the bounds of all the parts together. Centring each part on its own bounds would pull parts
    that sit off-centre (a coin's rim and relief) down into the face, so the parts keep their places to each other.
    The imported objects have no parents, so location and scale map straight to world space."""
    bpy.context.view_layer.update()
    corners = [o.matrix_world @ Vector(c) for o in objs for c in o.bound_box]
    lo = Vector(tuple(min(c[i] for c in corners) for i in range(3)))
    hi = Vector(tuple(max(c[i] for c in corners) for i in range(3)))
    centre = (lo + hi) / 2
    scale = size / max(hi - lo)
    for o in objs:
        o.location = (o.location - centre) * scale
        o.scale = o.scale * scale
    bpy.context.view_layer.update()


def _area(name, loc, energy, size, colour=(1, 1, 1)):
    light = bpy.data.lights.new(name, "AREA")
    light.energy = energy
    light.size = size
    light.color = colour
    obj = bpy.data.objects.new(name, light)
    obj.location = loc
    obj.rotation_euler = (Vector((0, 0, 0)) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    bpy.context.collection.objects.link(obj)


def studio_lights(gem=False):
    """A warm key soft-box, a cool rim from behind, a fill and an overhead strip for the table facets."""
    _area("Key", (2.6, -3.4, 3.6), 900, 3.0, (1.0, 0.95, 0.88))
    _area("Rim", (-3.2, 2.8, 2.6), 650, 2.2, (0.85, 0.9, 1.0))
    _area("Fill", (3.6, 0.8, 0.6), 160, 3.0, (1.0, 0.85, 0.95))
    # the overhead strip sits straight above the table facets, so for gems it is dimmed: it is what blows them out
    _area("Top", (0.0, 0.0, 5.0), 70 if gem else 260, 4.0, (1.0, 1.0, 1.0))


def frame_camera(size_radius=1.0, elevation_deg=18, azimuth_deg=-28, fov_deg=32):
    """A perspective camera that fits a unit-ish object (radius `size_radius`) in the frame, looking at the origin."""
    cam_data = bpy.data.cameras.new("Cam")
    cam_data.lens_unit = "FOV"
    cam_data.angle = math.radians(fov_deg)
    cam = bpy.data.objects.new("Cam", cam_data)
    bpy.context.collection.objects.link(cam)
    dist = size_radius / math.sin(math.radians(fov_deg) / 2) * 1.12
    el, az = math.radians(elevation_deg), math.radians(azimuth_deg)
    cam.location = (dist * math.cos(el) * math.sin(az), -dist * math.cos(el) * math.cos(az), dist * math.sin(el))
    cam.rotation_euler = (Vector((0, 0, 0)) - cam.location).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.camera = cam
    return cam


def cycles_settings(size=512, samples=160, transparent=True):
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = samples
    scene.cycles.use_denoising = True
    scene.cycles.max_bounces = 12
    scene.cycles.transmission_bounces = 12
    scene.cycles.caustics_reflective = False
    scene.cycles.caustics_refractive = False
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Medium High Contrast"
    scene.render.resolution_x = scene.render.resolution_y = size
    scene.render.film_transparent = transparent
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA" if transparent else "RGB"
    return scene
