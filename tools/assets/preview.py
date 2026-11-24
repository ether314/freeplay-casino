# Renders a PNG preview of a .glb with Cycles (CPU). Run: python tools/assets/preview.py assets/3d/gem-ruby.glb out.png
import sys, os, math, bpy
from mathutils import Vector
src, out = os.path.abspath(sys.argv[-2]), os.path.abspath(sys.argv[-1])
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
objs = [o for o in bpy.context.scene.objects if o.type == "MESH"]
# centre and frame the object
bpy.ops.object.select_all(action="DESELECT")
for o in objs:
    o.select_set(True)
bpy.context.view_layer.objects.active = objs[0]
bpy.ops.object.origin_set(type="ORIGIN_GEOMETRY", center="BOUNDS")
for o in objs:
    o.location = (0, 0, 0)
cam_data = bpy.data.cameras.new("Cam")
cam = bpy.data.objects.new("Cam", cam_data)
bpy.context.collection.objects.link(cam)
cam.location = (2.4, -3.2, 1.8)
cam.rotation_euler = (Vector((0, 0, 0)) - cam.location).to_track_quat("-Z", "Y").to_euler()
bpy.context.scene.camera = cam
# key and fill lights plus a dark backdrop so the glass shows its colour
for loc, power in (((3, -3, 4), 2400), ((-3, 2, 2), 700), ((0, 3, 1), 500)):
    l = bpy.data.lights.new("L", "POINT"); l.energy = power
    lo = bpy.data.objects.new("L", l); lo.location = loc; bpy.context.collection.objects.link(lo)
world = bpy.data.worlds.new("W"); world.use_nodes = True
world.node_tree.nodes["Background"].inputs["Color"].default_value = (0.02, 0.01, 0.06, 1)
bpy.context.scene.world = world
scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.device = "CPU"
scene.cycles.samples = 128
# OpenImageDenoise is not in every Blender build (the apt build of 4.0 lacks it): without it the render keeps its samples and skips the denoiser
# (the same fallback as studio.py; a missing denoiser was a failed preview, 2026-11-24)
try:
    scene.cycles.use_denoising = True
    scene.cycles.denoiser = "OPENIMAGEDENOISE"
except TypeError:
    scene.cycles.use_denoising = False
scene.render.resolution_x = 480
scene.render.resolution_y = 480
scene.render.film_transparent = False
scene.render.filepath = out
bpy.ops.render.render(write_still=True)
print("RENDERED", out)
