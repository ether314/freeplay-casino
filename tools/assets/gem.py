# Builds a faceted gem (brilliant cut) with glossy PBR glass, and exports assets/3d/gem-<colour>.glb.
# Run with: python tools/assets/gem.py [colour] (ruby | emerald | sapphire | diamond | topaz | amethyst)
# Needs the `bpy` package (Blender as a Python module). Output is a few KB.
#
# The cut: a table, a crown with a star row of bezel facets (the offset ring is what makes it sparkle), a girdle,
# then a pavilion with a second offset row that runs down to the culet (the point).
import sys, os, math, bpy, bmesh

COLOURS = {
    "ruby": (0.62, 0.01, 0.07),
    "emerald": (0.04, 0.70, 0.34),
    "sapphire": (0.04, 0.24, 0.92),
    "diamond": (0.93, 0.96, 1.0),
    "topaz": (1.0, 0.66, 0.12),
    "amethyst": (0.56, 0.24, 0.92),
}
name = sys.argv[-1] if sys.argv[-1] in COLOURS else "ruby"
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "..", "assets", "3d", f"gem-{name}.glb")
sys.path.insert(0, HERE)
import rig

SIDES = 16
# (radius, height, angle offset as a fraction of one facet step). Table, bezel, girdle, pavilion.
RINGS = [
    (0.50, 0.62, 0.0),   # table edge
    (0.84, 0.34, 0.5),   # bezel: offset by half a step, so each star facet points between two table facets
    (1.00, 0.10, 0.0),   # girdle, upper
    (1.00, -0.02, 0.0),  # girdle, lower
    (0.56, -0.52, 0.5),  # pavilion: a second offset row
]
CULET = -1.12
TABLE = 0.62


def ring_point(radius, height, frac, i):
    a = 2 * math.pi * (i + frac) / SIDES
    return (radius * math.cos(a), radius * math.sin(a), height)


rig.new_scene()
me = bpy.data.meshes.new("Gem")
bm = bmesh.new()
rings = [[bm.verts.new(ring_point(r, h, f, i)) for i in range(SIDES)] for r, h, f in RINGS]
table_centre = bm.verts.new((0, 0, TABLE))
culet = bm.verts.new((0, 0, CULET))
bm.verts.index_update()

# Table: a fan of triangles on top
for i in range(SIDES):
    bm.faces.new([table_centre, rings[0][i], rings[0][(i + 1) % SIDES]])
# Crown, girdle and pavilion bands: quads between consecutive rings
for r in range(len(rings) - 1):
    a, b = rings[r], rings[r + 1]
    for i in range(SIDES):
        j = (i + 1) % SIDES
        bm.faces.new([a[i], a[j], b[j], b[i]])
# Pavilion point: a fan down to the culet
for i in range(SIDES):
    bm.faces.new([rings[-1][i], rings[-1][(i + 1) % SIDES], culet])
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
bm.to_mesh(me)
bm.free()
me.validate()
obj = bpy.data.objects.new("Gem", me)
bpy.context.collection.objects.link(obj)
bpy.context.view_layer.objects.active = obj
bpy.ops.object.shade_flat()  # keep the facets crisp: smooth shading would blur the cut

# Glossy coloured glass
mat = bpy.data.materials.new(f"Gem-{name}")
mat.use_nodes = True
bsdf = mat.node_tree.nodes["Principled BSDF"]
r, g, b = COLOURS[name]
bsdf.inputs["Base Color"].default_value = (r, g, b, 1)
bsdf.inputs["Roughness"].default_value = 0.02
bsdf.inputs["Metallic"].default_value = 0.0
bsdf.inputs["Transmission Weight"].default_value = 0.92
bsdf.inputs["Coat Weight"].default_value = 0.6
# a little inner glow in the stone's own colour, so the gem reads as lit from within
bsdf.inputs["Emission Color"].default_value = (r, g, b, 1)
bsdf.inputs["Emission Strength"].default_value = 0.10
bsdf.inputs["IOR"].default_value = 2.42 if name == "diamond" else 2.1
obj.data.materials.append(mat)

os.makedirs(os.path.dirname(os.path.abspath(OUT)), exist_ok=True)
bpy.ops.object.select_all(action="SELECT")
bpy.ops.export_scene.gltf(filepath=os.path.abspath(OUT), export_format="GLB", use_selection=True)
print("EXPORTED", os.path.abspath(OUT), os.path.getsize(os.path.abspath(OUT)), "bytes")
