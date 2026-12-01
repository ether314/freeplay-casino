# Builds a faceted gem (brilliant cut) with glossy PBR glass, and exports assets/3d/gem-ruby.glb.
# Run with: python tools/assets/gem.py [colour] (ruby | emerald | sapphire | diamond | topaz | amethyst)
# Needs the `bpy` package (Blender as a Python module). Output is small (a few KB).
import sys, os, math, bpy, bmesh
from mathutils import Vector

COLOURS = {
    "ruby": (0.55, 0.01, 0.06),
    "emerald": (0.05, 0.62, 0.30),
    "sapphire": (0.05, 0.22, 0.85),
    "diamond": (0.92, 0.95, 1.0),
    "topaz": (0.95, 0.62, 0.10),
    "amethyst": (0.52, 0.22, 0.85),
}
name = sys.argv[-1] if sys.argv[-1] in COLOURS else "ruby"
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "..", "assets", "3d", f"gem-{name}.glb")

bpy.ops.wm.read_factory_settings(use_empty=True)

# A brilliant cut: a flat table, a steep crown, a girdle, then a deep pavilion ending in a point (the culet).
def brilliant_profile():
    # (radius, height) from the table edge down to the girdle; the pavilion point is added below
    return [(0.46, 0.62), (0.86, 0.30), (1.0, 0.10), (1.0, 0.0)]

me = bpy.data.meshes.new("Gem")
bm = bmesh.new()
sides = 16 if name == "diamond" else 8  # the diamond has twice the facets, so its brilliant cut reads at the hero's size (art lane, round 251, KO)
rings = []
for radius, height in brilliant_profile():
    ring = []
    for i in range(sides):
        a = 2 * math.pi * i / sides
        ring.append(bm.verts.new((radius * math.cos(a), radius * math.sin(a), height)))
    rings.append(ring)
table_centre = bm.verts.new((0, 0, 0.62))
culet = bm.verts.new((0, 0, -1.1))
bm.verts.index_update()
# Table: a fan of triangles on top
for i in range(sides):
    j = (i + 1) % sides
    bm.faces.new([table_centre, rings[0][i], rings[0][j]])
# Crown and girdle bands
for r in range(len(rings) - 1):
    a, b = rings[r], rings[r + 1]
    for i in range(sides):
        j = (i + 1) % sides
        bm.faces.new([a[i], a[j], b[j], b[i]])
# Pavilion: a fan down to the culet
for i in range(sides):
    j = (i + 1) % sides
    bm.faces.new([rings[-1][i], rings[-1][j], culet])
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
bm.to_mesh(me)
bm.free()
me.validate()
obj = bpy.data.objects.new("Gem", me)
bpy.context.collection.objects.link(obj)
bpy.context.view_layer.objects.active = obj
bpy.ops.object.shade_smooth()
bpy.ops.object.shade_flat()  # faceted look: keep the flat facets, the smooth shading would blur the cut

# Glossy coloured glass
mat = bpy.data.materials.new(f"Gem-{name}")
mat.use_nodes = True
bsdf = mat.node_tree.nodes["Principled BSDF"]
r, g, b = COLOURS[name]
bsdf.inputs["Base Color"].default_value = (r, g, b, 1)
bsdf.inputs["Roughness"].default_value = 0.02
bsdf.inputs["Metallic"].default_value = 0.0
bsdf.inputs["Transmission Weight"].default_value = 0.9
bsdf.inputs["Coat Weight"].default_value = 0.6
# a small inner glow in the stone's own colour, so the gem reads as lit from within
bsdf.inputs["Emission Color"].default_value = (r, g, b, 1)
bsdf.inputs["Emission Strength"].default_value = 0.12
bsdf.inputs["IOR"].default_value = 2.1 if name != "diamond" else 2.42
obj.data.materials.append(mat)

os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.export_scene.gltf(filepath=os.path.abspath(OUT), export_format="GLB", export_materials="EXPORT")
print("EXPORTED", os.path.abspath(OUT), os.path.getsize(os.path.abspath(OUT)), "bytes")
