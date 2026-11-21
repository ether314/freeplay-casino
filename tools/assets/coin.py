# Builds the gold coin: a bevelled disc, a raised rim bead on each face, and a raised ₿ on the face (set in Inter ExtraBold,
# SIL Open Font License). PBR gold. Exports assets/3d/coin-gold.glb.
# Run with Python that has the bpy package installed (pip install bpy), for example:  python tools/assets/coin.py
import os
import bpy
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "..", "assets", "3d", "coin-gold.glb")
# Inter ExtraBold carries U+20BF (the bitcoin sign). Set COIN_FONT to its path if it is not in the default place.
FONT = os.environ.get("COIN_FONT", "/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf")
R = 1.0  # coin radius
T = 0.16  # coin thickness
bpy.ops.wm.read_factory_settings(use_empty=True)


def gold(name, color, roughness):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True  # bpy 5 deprecates this for new materials; it still works
    bsdf = mat.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (*color, 1)
    bsdf.inputs["Metallic"].default_value = 1.0
    bsdf.inputs["Roughness"].default_value = roughness
    return mat


GOLD = gold("Gold", (1.0, 0.72, 0.22), 0.22)
BRIGHT = gold("Gold Emblem", (1.0, 0.8, 0.36), 0.3)

# 1. The disc: 64 sides, with a small bevel so the edge catches the light.
bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=R, depth=T)
disc = bpy.context.active_object
disc.name = "Coin"
bpy.ops.object.shade_smooth()
bpy.ops.object.modifier_add(type="BEVEL")
disc.modifiers["Bevel"].width = 0.03
disc.modifiers["Bevel"].segments = 3
bpy.ops.object.modifier_apply(modifier="Bevel")
disc.data.materials.append(GOLD)

# 2. A raised bead around each face, close to the edge: a reeded rim that reads as a real coin.
parts = [disc]
for z in (T / 2, -T / 2):
    bpy.ops.mesh.primitive_torus_add(major_radius=R * 0.9, minor_radius=0.035, major_segments=80, minor_segments=10, location=(0, 0, z))
    bead = bpy.context.active_object
    bead.name = "Rim"
    bpy.ops.object.shade_smooth()
    bead.data.materials.append(GOLD)
    parts.append(bead)

# 3. The ₿ on the front face, extruded a little, then fitted to about 60% of the diameter.
if not os.path.exists(FONT):
    raise SystemExit(f"Missing font for the coin face: {FONT}")
font = bpy.data.fonts.load(FONT)
bpy.ops.object.text_add(location=(0, 0, T / 2))
sign = bpy.context.active_object
sign.name = "Bitcoin sign"
sign.data.body = "₿"
sign.data.font = font
sign.data.extrude = 0.02
sign.data.bevel_depth = 0.006
sign.data.bevel_resolution = 2
sign.data.align_x = "CENTER"
sign.data.align_y = "CENTER"
bpy.ops.object.convert(target="MESH")
sign.data.materials.append(BRIGHT)
bpy.ops.object.origin_set(type="ORIGIN_GEOMETRY", center="BOUNDS")
sign.location = (0, 0, T / 2)
height = max(sign.dimensions.x, sign.dimensions.y)
sign.scale = sign.scale * (1.2 / height)  # the glyph's larger side becomes 1.2 units (about 60% of the coin)
bpy.context.view_layer.update()
parts.append(sign)

# Join everything into one mesh. The sprite script moves each mesh in a file to the origin, so separate parts would lose
# their raised offsets (the emblem and the rims would sink into the disc); one joined mesh keeps its shape.
bpy.ops.object.select_all(action="DESELECT")
for p in parts:
    p.select_set(True)
bpy.context.view_layer.objects.active = disc
bpy.ops.object.join()
disc.name = "Coin"

os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.export_scene.gltf(filepath=os.path.abspath(OUT), export_format="GLB", use_selection=True)
print("EXPORTED", os.path.abspath(OUT), os.path.getsize(os.path.abspath(OUT)), "bytes", "parts joined", len(parts))
