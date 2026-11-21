# Renders a transparent square PNG of a .glb for use as a reel symbol. Run:
#   python tools/assets/sprite.py assets/3d/gem-ruby.glb assets/symbols-3d/ruby.png
import sys, os, bpy
from mathutils import Vector
src, out = os.path.abspath(sys.argv[-2]), os.path.abspath(sys.argv[-1])
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
objs = [o for o in bpy.context.scene.objects if o.type == "MESH"]
bpy.ops.object.select_all(action="DESELECT")
for o in objs:
    o.select_set(True)
bpy.context.view_layer.objects.active = objs[0]
bpy.ops.object.origin_set(type="ORIGIN_GEOMETRY", center="BOUNDS")
for o in objs:
    o.location = (0, 0, 0)
# scale so the largest side is 2 units, so every symbol fills the frame the same way
size = max(max(o.dimensions) for o in objs)
for o in objs:
    o.scale = o.scale * (2.0 / size)
bpy.context.view_layer.update()
cam = bpy.data.objects.new("Cam", bpy.data.cameras.new("Cam"))
bpy.context.collection.objects.link(cam)
cam.location = (3.0, -3.8, 2.6)
cam.rotation_euler = (Vector((0, 0, 0)) - cam.location).to_track_quat("-Z", "Y").to_euler()
bpy.context.scene.camera = cam
for loc, power in (((3, -3, 4), 2400), ((-3, 2, 2), 700), ((0, 3, 1), 500)):
    l = bpy.data.lights.new("L", "POINT"); l.energy = power
    lo = bpy.data.objects.new("L", l); lo.location = loc; bpy.context.collection.objects.link(lo)
scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.device = "CPU"
scene.cycles.samples = 96
scene.cycles.use_denoising = True
scene.render.resolution_x = scene.render.resolution_y = 384
scene.render.film_transparent = True          # transparent background for reel sprites
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGBA"
os.makedirs(os.path.dirname(out), exist_ok=True)
scene.render.filepath = out
bpy.ops.render.render(write_still=True)
print("SPRITE", out)
