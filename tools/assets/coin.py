# Builds a gold coin with a bevelled edge, PBR metal, and exports assets/3d/coin-gold.glb.
# Run with: python tools/assets/coin.py   (needs the `bpy` package)
import os, bpy
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "..", "assets", "3d", "coin-gold.glb")
bpy.ops.wm.read_factory_settings(use_empty=True)

# The disc: a short 40-sided cylinder with a small bevel for a rounded edge. Kept low-poly: it repeats on every reel.
bpy.ops.mesh.primitive_cylinder_add(vertices=40, radius=1.0, depth=0.16)
coin = bpy.context.active_object
coin.name = "Coin"
bpy.ops.object.modifier_add(type="BEVEL")
coin.modifiers["Bevel"].width = 0.04
coin.modifiers["Bevel"].segments = 2
bpy.ops.object.shade_smooth()
bpy.ops.object.modifier_apply(modifier="Bevel")

# Gold: metallic, slightly rough, with a warm tint
mat = bpy.data.materials.new("Gold")
mat.use_nodes = True
bsdf = mat.node_tree.nodes["Principled BSDF"]
bsdf.inputs["Base Color"].default_value = (1.0, 0.72, 0.22, 1)
bsdf.inputs["Metallic"].default_value = 1.0
bsdf.inputs["Roughness"].default_value = 0.22
coin.data.materials.append(mat)

os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.object.select_all(action="SELECT")
bpy.ops.export_scene.gltf(filepath=os.path.abspath(OUT), export_format="GLB", use_selection=True)
print("EXPORTED", os.path.abspath(OUT), os.path.getsize(os.path.abspath(OUT)), "bytes")
