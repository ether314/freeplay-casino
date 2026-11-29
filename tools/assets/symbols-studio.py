# Builds the reel symbols as physically based 3D models, exports each to assets/3d/<name>.glb and renders
# assets/symbols-3d/<name>.png under the shared studio (tools/assets/studio.py): seven, crown, star and bars, and the coin
# re-rendered under the same light, plus the five brilliant-cut gems (ruby, emerald, topaz, amethyst, diamond).
# High quality: 1024 samples at 3x, denoised, then downscaled to the sprite size.
#   python tools/assets/symbols-studio.py [--no-glb] [name ...]   (--no-glb renders the sprites without the GLB export)
#   python tools/assets/symbols-studio.py [name ...]        (no names builds seven, crown, star, bars and coin;
#                                                             name the gems explicitly, e.g. ruby emerald topaz amethyst diamond)
import math
import os
import sys

import bpy
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import studio  # noqa: E402

ASSETS = studio.ASSETS
STAR = [(0.5 * math.cos(math.radians(90 + 36 * i)) * (1.0 if i % 2 == 0 else 0.5), 0.5 * math.sin(math.radians(90 + 36 * i)) * (1.0 if i % 2 == 0 else 0.5)) for i in range(10)]
FLAT_EYE = (1.5, -4.2, 1.3)  # a near-frontal view, for the flat symbols
GEM_EYE = (2.2, -2.9, 3.6)  # above, at about 45 degrees, so the table and the facets show
WORLD_GREY = {"diamond": 0.03}  # the diamond's studio world is dark (the bright one filled every facet, so the white stone read flat); the others keep the bright studio
EYE = {"seven": FLAT_EYE, "star": FLAT_EYE, "crown": (1.8, -4.4, 1.9), "ruby": GEM_EYE, "emerald": GEM_EYE, "topaz": GEM_EYE, "amethyst": GEM_EYE, "diamond": GEM_EYE}  # the coin keeps the default three-quarter eye: a higher eye turns its gold pale
SIZE = {"bars": 3.3, "crown": 2.35, "seven": 2.25, "star": 2.15, "ruby": 2.55, "emerald": 2.55, "topaz": 2.55, "amethyst": 2.55, "diamond": 2.2, "coin": 3.1}  # sized so the visible footprint matches the gems; the diamond is smaller because its white table reads much bigger


def build_seven():
    base = studio.text_glyph("7", "Seven base", extrude=0.05, bevel=0.02)
    base.data.materials.append(studio.gold("Seven gold rim"))
    face = studio.text_glyph("7", "Seven face", extrude=0.02, bevel=0.008)
    face.data.materials.append(studio.lacquer("Seven red lacquer", (0.42, 0.0, 0.02)))
    face.scale = (0.90, 0.90, 1.0)
    bpy.context.view_layer.update()
    base_top = max((base.matrix_world @ Vector(c)).z for c in base.bound_box)
    face_bottom = min((face.matrix_world @ Vector(c)).z for c in face.bound_box)
    face.location.z += base_top - face_bottom - 0.02
    return [base, face]


def build_crown():
    """A crown: a bevelled band with a raised rim, five smooth spikes with jewelled tips, pearls round the base, and cabochon
    stones set on the band's front. Every part is subdivided so the curves are smooth."""
    parts = []
    bpy.ops.mesh.primitive_cylinder_add(vertices=96, radius=0.7, depth=0.34, location=(0, 0, 0.18))
    band = bpy.context.active_object
    band.name = "Crown band"
    bev = band.modifiers.new("Bevel", "BEVEL")
    bev.width = 0.045
    bev.segments = 5
    bpy.ops.object.modifier_apply(modifier="Bevel")
    studio.smooth(band, 1)
    band.data.materials.append(studio.gold("Crown gold"))
    parts.append(band)
    bpy.ops.mesh.primitive_torus_add(major_radius=0.7, minor_radius=0.045, major_segments=96, minor_segments=24, location=(0, 0, 0.36))
    rim = bpy.context.active_object
    rim.name = "Crown rim"
    studio.smooth(rim, 1)
    rim.data.materials.append(studio.gold("Crown rim gold"))
    parts.append(rim)
    tips = [("Ruby", (0.75, 0.02, 0.05)), ("Emerald", (0.05, 0.62, 0.30)), ("Topaz", (0.95, 0.62, 0.10)), ("Diamond", (0.88, 0.94, 1.0)), ("Amethyst", (0.45, 0.18, 0.80))]
    spikes = [(-66, 0.62), (-33, 0.9), (0, 1.12), (33, 0.9), (66, 0.62)]  # tall centre, slimmer spikes, wide spacing: a crown, not a cake
    for i, (deg, height) in enumerate(spikes):
        a = math.radians(deg)
        x, y = 0.6 * math.sin(a), -0.6 * math.cos(a)
        # a broad, pointed spike that rises from the band, with a gold cap and a jewel seated on the cap
        bpy.ops.mesh.primitive_cone_add(vertices=32, radius1=0.2, radius2=0.018, depth=height, location=(x, y, 0.36 + height / 2 - 0.02))
        cone = bpy.context.active_object
        cone.name = f"Spike {i}"
        studio.smooth(cone, 1)
        cone.data.materials.append(studio.gold(f"Spike gold {i}"))
        parts.append(cone)
        top = 0.36 + height - 0.02
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.075, segments=32, ring_count=16, location=(x, y, top))
        cap = bpy.context.active_object
        cap.name = f"Cap {i}"
        cap.scale = (1.0, 1.0, 0.55)
        bpy.context.view_layer.objects.active = cap
        bpy.ops.object.transform_apply(scale=True)
        studio.smooth(cap, 1)
        cap.data.materials.append(studio.gold(f"Cap gold {i}"))
        parts.append(cap)
        name, colour = tips[i]
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.065, segments=32, ring_count=16, location=(x, y, top + 0.03))
        tip = bpy.context.active_object
        tip.name = f"{name} tip"
        studio.smooth(tip, 1)
        tip.data.materials.append(studio.gem(name, colour))
        parts.append(tip)
    # pearls round the foot of the spikes
    for k in range(14):
        a = math.radians(-70 + k * 140 / 13)
        x, y = 0.7 * math.sin(a), -0.7 * math.cos(a)
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.042, segments=32, ring_count=16, location=(x, y, 0.36))
        pearl = bpy.context.active_object
        pearl.name = f"Pearl {k}"
        studio.smooth(pearl, 0)
        pm = studio.lacquer(f"Pearl {k}", (0.96, 0.94, 0.90))
        pm.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = 0.08
        pearl.data.materials.append(pm)
        parts.append(pearl)
    # cabochon stones on the band's front, each in a small gold collar
    for i, (deg, (name, colour)) in enumerate(zip([-20, 0, 20], [("Emerald", (0.05, 0.62, 0.30)), ("Ruby", (0.75, 0.02, 0.05)), ("Emerald", (0.05, 0.62, 0.30))])):
        a = math.radians(deg)
        x, y = 0.715 * math.sin(a), -0.715 * math.cos(a)
        bpy.ops.mesh.primitive_torus_add(major_radius=0.095, minor_radius=0.02, major_segments=48, minor_segments=12, location=(x, y, 0.2))
        collar = bpy.context.active_object
        collar.name = f"Collar {i}"
        collar.rotation_euler = (math.radians(90), 0, a)
        studio.smooth(collar, 0)
        collar.data.materials.append(studio.gold(f"Collar gold {i}"))
        parts.append(collar)
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.1, segments=64, ring_count=32, location=(x, y, 0.2))
        stone = bpy.context.active_object
        stone.name = f"Band gem {i}"
        stone.scale = (1.0, 0.7, 0.9)
        bpy.context.view_layer.objects.active = stone
        bpy.ops.object.transform_apply(scale=True)
        studio.smooth(stone, 1)
        stone.data.materials.append(studio.gem(name, colour))
        parts.append(stone)
    return parts


def build_star():
    """A five-point star: a flat outline extruded, bevelled wide so the edges catch the light, then smoothed."""
    n = len(STAR)
    verts = [(x, y, 0.2) for x, y in STAR] + [(x, y, -0.2) for x, y in STAR]
    faces = [list(range(n)), list(range(2 * n - 1, n - 1, -1))]
    for i in range(n):
        j = (i + 1) % n
        faces.append([i, j, n + j, n + i])
    me = bpy.data.meshes.new("Star")
    me.from_pydata(verts, [], faces)
    me.update()
    obj = bpy.data.objects.new("Star", me)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode="OBJECT")
    bev = obj.modifiers.new("Bevel", "BEVEL")
    bev.width = 0.14
    bev.segments = 8
    bev.limit_method = "NONE"
    bpy.ops.object.modifier_apply(modifier="Bevel")
    studio.smooth(obj, 1)
    obj.data.materials.append(studio.gold("Star gold"))
    return [obj]


def build_bars():
    """Three gold bars in a pyramid, bevelled and smoothed, with a ₿ stamped on the top bar."""
    parts = []
    dims = (1.25, 0.62, 0.36)
    spots = [(-0.66, 0.0, 0.18), (0.66, 0.0, 0.18), (0.0, 0.0, 0.54)]
    for i, p in enumerate(spots):
        bpy.ops.mesh.primitive_cube_add(size=1, location=p)
        bar = bpy.context.active_object
        bar.name = f"Bar {i}"
        bar.scale = dims
        bpy.ops.object.transform_apply(scale=True)
        bev = bar.modifiers.new("Bevel", "BEVEL")
        bev.width = 0.07
        bev.segments = 6
        bpy.ops.object.modifier_apply(modifier="Bevel")
        studio.smooth(bar, 1)
        bar.data.materials.append(studio.gold(f"Bar gold {i}"))
        parts.append(bar)
    stamp = studio.text_glyph("₿", "Bar stamp", extrude=0.012, bevel=0.004)
    stamp.data.materials.append(studio.gold("Stamp gold", bright=True))
    bpy.context.view_layer.update()
    # sized by its height: the bar is narrow front to back, so the stamp must fit that way, and it can be larger than before
    stamp.scale = stamp.scale * (0.46 / stamp.dimensions.y)
    bpy.context.view_layer.update()
    stamp.location.z = 0.72 - min((stamp.matrix_world @ Vector(c)).z for c in stamp.bound_box) + 0.002
    stamp.location.x = 0.0
    stamp.location.y = 0.0
    parts.append(stamp)
    return parts



# ---- gems: a round brilliant cut, built from its real proportions ----------------------------------------------------------------
GEM_COLOURS = {"ruby": ("Ruby", (0.72, 0.02, 0.06)), "emerald": ("Emerald", (0.04, 0.58, 0.30)), "topaz": ("Topaz", (0.95, 0.60, 0.12)),
               "amethyst": ("Amethyst", (0.50, 0.18, 0.85)), "diamond": ("Diamond", (0.92, 0.95, 1.0))}


def build_brilliant(name):
    """A round brilliant: a 16-sided table, a crown, a girdle, a pavilion and a culet, with sharp flat facets. The faces are
    triangles and quads on rings at alternating angles, the way a cut stone is put together."""
    n = 16
    half = math.pi / n
    ring = lambda r, z, off: [(r * math.cos(k * 2 * math.pi / n + off), r * math.sin(k * 2 * math.pi / n + off), z) for k in range(n)]
    table = ring(0.56, 0.18, 0.0)
    crown = ring(0.86, 0.10, half)
    girdle_top = ring(1.0, 0.0, 0.0)
    girdle_bot = ring(1.0, -0.02, 0.0)
    pavilion = ring(0.52, -0.58, half)
    culet = [(0.0, 0.0, -0.92)]
    verts = table + crown + girdle_top + girdle_bot + pavilion + culet
    T, C, G, B, P, CU = 0, n, 2 * n, 3 * n, 4 * n, 5 * n
    faces = [list(range(T, T + n))]  # the table
    for k in range(n):
        k1 = (k + 1) % n
        faces.append([T + k, T + k1, C + k])  # table to crown
        faces.append([C + k, T + k1, C + k1])
        faces.append([C + k, G + k, G + k1])  # crown to girdle
        faces.append([C + k, G + k1, C + k1])
        faces.append([G + k, G + k1, B + k1, B + k])  # the girdle band
        faces.append([B + k, B + k1, P + k])  # girdle to pavilion
        faces.append([P + k, B + k1, P + k1])
        faces.append([P + k, P + k1, CU])  # pavilion to culet
    me = bpy.data.meshes.new(f"Gem {name}")
    me.from_pydata(verts, [], faces)
    me.update()
    obj = bpy.data.objects.new(f"Gem {name}", me)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode="OBJECT")
    # flat facets on purpose: smooth shading would blur the sparkle that makes a stone read as a gem
    obj.data.materials.append(studio.gem(GEM_COLOURS[name][0], GEM_COLOURS[name][1]))
    return [obj]


BUILDERS = {"seven": build_seven, "crown": build_crown, "star": build_star, "bars": build_bars}
BUILDERS.update({g: (lambda g=g: build_brilliant(g)) for g in GEM_COLOURS})


def stand_up(obj):
    """The 7 and the star are drawn flat (in the XY plane). A reel symbol stands up, then turns a little, the way a product shot is
    angled: a face that points straight at the camera reflects no light into it, so the tilt is what shows the gloss."""
    obj.rotation_euler = (math.radians(90 - 7), 0.0, math.radians(-10))
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.transform_apply(rotation=True)


# a triangle budget for a model's GLB (the sprite is always rendered from the full mesh): the crown is about 25 subdivided parts and exported at 3 MB, and no game loads it
GLB_MAX_TRIS = {"crown": 30000}


def render_symbol(name):
    studio.reset()
    if name in WORLD_GREY:  # a darker studio world, so a stone's facets reflect dark between the highlights and read as sparkle
        g = WORLD_GREY[name]
        bpy.context.scene.world.node_tree.nodes["Background"].inputs["Color"].default_value = (g, g, g, 1)
    if name == "coin":
        bpy.ops.import_scene.gltf(filepath=os.path.join(ASSETS, "3d", "coin-gold.glb"))
        objs = [o for o in bpy.context.scene.objects if o.type == "MESH"]
    else:
        objs = [o for o in BUILDERS[name]() if o.type == "MESH"]
    joined = studio.join(objs, name) if len(objs) > 1 else objs[0]
    joined.name = name
    if name in ("seven", "star"):
        stand_up(joined)
    if "--no-glb" in sys.argv:  # sprites only: the glTF exporter needs numpy, which Blender's own Python may lack (the cloud session's does)
        pass
    elif name in GEM_COLOURS:
        studio.export_glb([joined], os.path.join(ASSETS, "3d", f"gem-{name}.glb"))
    elif name != "coin":
        studio.export_glb([joined], os.path.join(ASSETS, "3d", f"{name}.glb"), max_tris=GLB_MAX_TRIS.get(name))
    studio.normalise_and_frame([joined], size=SIZE.get(name, 2.0), eye=EYE.get(name, (3.0, -3.8, 2.6)))
    if "--export-only" not in sys.argv:  # re-export the GLBs without re-rendering the sprites (the renders are slow)
        studio.render(os.path.join(ASSETS, "symbols-3d", f"{name}.png"))


if __name__ == "__main__":
    names = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    names = [n for n in names if n not in ("--export-only", "--no-glb")] or ["seven", "crown", "star", "bars", "coin"]  # the gems: pass ruby emerald topaz amethyst diamond
    for name in names:
        render_symbol(name)
