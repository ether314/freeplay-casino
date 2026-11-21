# Builds the remaining Gem Rush symbols as beveled, extruded 3D shapes: star, seven, crown and gold bars.
# Each becomes assets/3d/<name>.glb. Run: python tools/assets/symbols3d.py   (needs the `bpy` package)
import os, math, bpy, bmesh, mathutils
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "..", "assets", "3d")

SHAPES = {
    "star": [(0.5 * math.cos(math.radians(90 + 36 * i)) * (1.0 if i % 2 == 0 else 0.45),
              0.5 * math.sin(math.radians(90 + 36 * i)) * (1.0 if i % 2 == 0 else 0.45)) for i in range(10)],
    "seven": [(-0.62, 0.95), (0.62, 0.95), (0.62, 0.58), (0.16, -1.0), (-0.22, -1.0), (0.2, 0.58), (-0.62, 0.58)],
    "crown": [(-0.8, -0.6), (0.8, -0.6), (0.9, 0.3), (0.6, 0.05), (0.4, 0.6), (0.0, 0.1), (-0.4, 0.6), (-0.6, 0.05), (-0.9, 0.3)],
}
MATERIALS = {
    "gold": ((1.0, 0.72, 0.24, 1), 0.92, 0.2),  # metal: the stage world is lit now, so the gold reflects it and reads gold, not black
    "ruby": ((0.42, 0.01, 0.04, 1), 0.0, 0.1),
}

def material(name, colour, metal, rough):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = colour
    b.inputs["Metallic"].default_value = metal
    b.inputs["Roughness"].default_value = rough
    return m

def extrude_outline(points, depth=0.45):
    bm = bmesh.new()
    front = [bm.verts.new((x, y, depth / 2)) for x, y in points]
    back = [bm.verts.new((x, y, -depth / 2)) for x, y in points]
    bm.faces.new(front)
    bm.faces.new(back[::-1])
    n = len(points)
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new([front[i], front[j], back[j], back[i]])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new("Shape")
    bm.to_mesh(me)
    bm.free()
    # the outline is drawn in the XY plane, which is flat on the ground in Blender (Z up). Stand it up, so the
    # letter faces the front (-Y) and reads upright in the sprite and the preview.
    me.transform(mathutils.Matrix.Rotation(math.pi / 2, 4, "X"))
    return me

def finish(name, obj, mat, bevel=0.05):
    obj.data.materials.append(mat)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    mod = obj.modifiers.new("Bevel", "BEVEL")
    mod.width = bevel
    mod.segments = 2
    bpy.ops.object.modifier_apply(modifier="Bevel")
    bpy.ops.object.shade_smooth()
    path = os.path.abspath(os.path.join(OUT, f"{name}.glb"))
    os.makedirs(os.path.dirname(path), exist_ok=True)
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.ops.export_scene.gltf(filepath=path, export_format="GLB", use_selection=True)
    print("EXPORTED", path, os.path.getsize(path), "bytes")

for name, pts in SHAPES.items():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    obj = bpy.data.objects.new(name, extrude_outline(pts))
    gold = name != "seven"
    mat = material(name, MATERIALS["gold" if gold else "ruby"][0], MATERIALS["gold" if gold else "ruby"][1], MATERIALS["gold" if gold else "ruby"][2])
    finish(name, obj, mat)

# Gold bars: two rounded bars, one on the other
bpy.ops.wm.read_factory_settings(use_empty=True)
mesh_bars = bpy.data.meshes.new("Bars")
bm = bmesh.new()
for cx, cz in ((-0.55, -0.12), (0.55, -0.12), (0.0, 0.22)):
    v = []
    for dx in (-0.5, 0.5):
        for dy in (-0.25, 0.25):
            for dz in (-0.14, 0.14):
                v.append(bm.verts.new((cx + dx * 0.9, dy * 0.9, cz + dz)))
    bmesh.ops.convex_hull(bm, input=v)
bm.to_mesh(mesh_bars)
bm.free()
bars = bpy.data.objects.new("bars", mesh_bars)
finish("bars", bars, material("gold", MATERIALS["gold"][0], MATERIALS["gold"][1], MATERIALS["gold"][2]), bevel=0.03)
