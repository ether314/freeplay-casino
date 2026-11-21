# Builds a play-money gold token: a bevelled disc, a raised rim, and a raised dollar sign on both faces.
# Exports assets/3d/coin-gold.glb. Run with: python tools/assets/coin.py   (needs the `bpy` package)
# The disc is kept at 64 sides: it repeats on every reel, so the triangle count stays low.
import os, sys, math, bpy
from mathutils import Vector
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "..", "assets", "3d", "coin-gold.glb")
sys.path.insert(0, HERE)
import rig

DISC_R, DISC_H = 1.0, 0.14
RIM_R, RIM_MINOR = 0.9, 0.055

rig.new_scene()


def gold(name, colour=(1.0, 0.74, 0.25, 1), roughness=0.2):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = colour
    b.inputs["Metallic"].default_value = 1.0
    b.inputs["Roughness"].default_value = roughness
    return m


def apply_bevel(obj, width, segments=3):
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    mod = obj.modifiers.new("Bevel", "BEVEL")
    mod.width = width
    mod.segments = segments
    bpy.ops.object.modifier_apply(modifier="Bevel")


def smooth(obj):
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.shade_smooth()


disc_mat = gold("Gold")
bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=DISC_R, depth=DISC_H)
disc = bpy.context.active_object
disc.name = "Coin"
apply_bevel(disc, 0.035)
smooth(disc)
disc.data.materials.append(disc_mat)

# Raised rim on each face: a torus sitting just inside the bevel
relief_mat = gold("Gold-relief", (1.0, 0.66, 0.18, 1), 0.3)
for z in (DISC_H / 2 + 0.005, -(DISC_H / 2 + 0.005)):
    bpy.ops.mesh.primitive_torus_add(major_radius=RIM_R, minor_radius=RIM_MINOR, major_segments=64, minor_segments=10, location=(0, 0, z))
    rim = bpy.context.active_object
    rim.name = "Rim"
    smooth(rim)
    rim.data.materials.append(disc_mat)


# Dollar sign on both faces, extruded, bevelled and centred on the disc
def dollar(z, flip):
    bpy.ops.object.text_add(location=(0, 0, 0))
    t = bpy.context.active_object
    t.name = "Dollar"
    t.data.body = "$"
    t.data.align_x = "CENTER"
    t.data.align_y = "CENTER"
    t.data.extrude = 0.03
    t.data.bevel_depth = 0.008
    t.data.bevel_resolution = 2
    t.data.resolution_u = 4
    bpy.ops.object.convert(target="MESH")
    t = bpy.context.active_object
    bpy.ops.object.origin_set(type="ORIGIN_GEOMETRY", center="BOUNDS")
    # fit the glyph to about 1.1 units tall and centre it on the face
    scale = 1.05 / max(t.dimensions)
    t.scale = (scale, scale, scale)
    t.location = (0, 0, z)
    if flip:
        t.rotation_euler = (0, math.pi, 0)  # reads correctly from the back
    t.data.materials.clear()
    t.data.materials.append(relief_mat)
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    return t


dollar(DISC_H / 2 + 0.01, flip=False)
dollar(-(DISC_H / 2 + 0.01), flip=True)

os.makedirs(os.path.dirname(os.path.abspath(OUT)), exist_ok=True)
bpy.ops.object.select_all(action="SELECT")
bpy.ops.export_scene.gltf(filepath=os.path.abspath(OUT), export_format="GLB", use_selection=True)
print("EXPORTED", os.path.abspath(OUT), os.path.getsize(os.path.abspath(OUT)), "bytes")
