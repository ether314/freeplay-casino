# The arcade's stars as struck metal (art lane, 2026-12-24): a ridged gold star, like a medal's, for one that is earned and a low pewter one for one that
# is not. css/starskin.css puts them in the three-star rows of the Arcade page and of a mini-game's result card, in place of the text characters.
#
#   blender -b -P tools/assets/stars.py -- --out DIR [--samples 96]     (renders DIR/star-on.png and star-off.png, transparent)
#   python3 -I tools/assets/stars.py --web DIR                          (writes assets/pieces/star-on.webp and star-off.webp, and css/starskin.css)
#
# It also renders the tile pieces of css/tileartskin.css in the same metal: sym-star, sym-sun and sym-moon (assets/pieces/, 144 px).
#
# The stylesheet carries the two pictures in itself (3 KB and 2 KB): a result card appears at the end of a round, and a round asks the network for nothing
# (tools/playtest/features.cjs).
import base64
import math
import os
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
SIZE = 96  # 4 or more device pixels to a CSS pixel of the 20 to 24 it fills
TILE = 144  # the same for the 36 to 44 a tile's piece fills
OUT_SIZES = {"star-on": SIZE, "star-off": SIZE, "sym-star": TILE, "sym-sun": TILE, "sym-moon": TILE}


def arg(name, default):
    return sys.argv[sys.argv.index(name) + 1] if name in sys.argv else default


CSS = """/* The arcade's three stars as struck metal: gold when earned, pewter when not. Written by tools/assets/stars.py; the pictures are inside so that a
   result card asks the network for nothing. The characters stay in the page for screen readers and tests, drawn clear over their picture, in
   their own box so nothing is clipped. Forced-colors mode keeps the characters (css/minigames.css). */
@media (forced-colors: none) {
  html body :is(.arcade-stars, .mg-star-row) i {
    display: inline-block; padding: 0 1px; vertical-align: middle; color: transparent; text-shadow: none;
    background: url(data:image/webp;base64,%s) center / contain no-repeat;
  }
  html body :is(.arcade-stars, .mg-star-row) i.on { color: transparent; background-image: url(data:image/webp;base64,%s); }
}
"""


def write_css():
    data = {}
    for kind in ("on", "off"):
        with open(os.path.join(ROOT, "assets", "pieces", "star-%s.webp" % kind), "rb") as f:
            data[kind] = base64.b64encode(f.read()).decode("ascii")
    with open(os.path.join(ROOT, "css", "starskin.css"), "w") as f:
        f.write(CSS % (data["off"], data["on"]))


if "--web" in sys.argv:
    src = arg("--web", "")
    for name, size in OUT_SIZES.items():
        dst = os.path.join(ROOT, "assets", "pieces", "%s.webp" % name)
        subprocess.run(["cwebp", "-q", "92", "-alpha_q", "100", "-sharp_yuv", "-m", "6", "-quiet", "-resize", str(size), str(size),
                        os.path.join(src, "%s.png" % name), "-o", dst], check=True)
        print(os.path.basename(dst), os.path.getsize(dst), "bytes")
    write_css()
    sys.exit(0)

import importlib.util  # noqa: E402

import bmesh  # noqa: E402
import bpy  # noqa: E402


def load(name, path):
    spec = importlib.util.spec_from_file_location(name, os.path.join(HERE, path))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


G = load("game_covers", "game-covers.py")
OUT = arg("--out", "/tmp/stars")
G.SAMPLES = int(arg("--samples", "96"))
os.makedirs(OUT, exist_ok=True)


def star(material, rim, outer, inner, rise, base, name, n=5):
    """A star of n points (five, unless said) with a ridge from the middle to each point and a valley to each notch, standing on a thin wall."""
    bm = bmesh.new()
    pts = []
    for i in range(2 * n):
        a = math.pi / 2 + i * math.pi / n
        r = outer if i % 2 == 0 else inner
        pts.append((r * math.cos(a), r * math.sin(a)))
    low = [bm.verts.new((x, y, 0)) for x, y in pts]
    top = [bm.verts.new((x, y, base)) for x, y in pts]
    apex = bm.verts.new((0, 0, base + rise))
    for i in range(2 * n):
        j = (i + 1) % (2 * n)
        face = bm.faces.new((top[i], top[j], apex))
        face.material_index = 0
        wall = bm.faces.new((low[i], low[j], top[j], top[i]))
        wall.material_index = 1
    bm.faces.new(list(reversed(low)))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    o = G.obj_from_bm(bm, name, material, smooth=False)
    o.data.materials.append(rim)
    G.bevel(o, 0.022, 2)
    return o


def crescent(material, rim, rise, base, name):
    """A moon with a ridge along its middle: what is inside the big circle and outside the smaller one laid over its upper right."""
    r1, r2, cx, cy, steps = 1.04, 0.9, 0.5, 0.26, 28
    d = math.hypot(cx, cy)
    towards = math.atan2(cy, cx)
    spread = math.acos((d * d + r1 * r1 - r2 * r2) / (2 * d * r1))  # half the big circle's arc that the small one covers
    inside = math.acos((d * d + r2 * r2 - r1 * r1) / (2 * d * r2))  # half the small circle's arc that lies in the big one
    rows = {"outer": [], "ridge": [], "inner": []}
    for i in range(steps + 1):
        t = i / steps
        a1 = towards + spread + (2 * math.pi - 2 * spread) * t
        a2 = towards + math.pi - inside + 2 * inside * t
        o = (r1 * math.cos(a1), r1 * math.sin(a1))
        n = (cx + r2 * math.cos(a2), cy + r2 * math.sin(a2))
        rows["outer"].append(o)
        rows["inner"].append(n)
        rows["ridge"].append(((o[0] + n[0]) / 2, (o[1] + n[1]) / 2, math.sin(math.pi * t) ** 0.6))
    bm = bmesh.new()
    outer = [bm.verts.new((x, y, base)) for x, y in rows["outer"]]
    ridge = [bm.verts.new((x, y, base + rise * h)) for x, y, h in rows["ridge"]]
    inner = [outer[0]] + [bm.verts.new((x, y, base)) for x, y in rows["inner"][1:-1]] + [outer[-1]]
    for i in range(steps):
        for a, b in ((outer, ridge), (ridge, inner)):
            quad = []
            for v in (a[i], a[i + 1], b[i + 1], b[i]):
                if v not in quad:
                    quad.append(v)
            if len(quad) > 2:
                bm.faces.new(quad)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    o = G.obj_from_bm(bm, name, material, smooth=False)
    return o


def build(name):
    if name in ("star-on", "sym-star"):
        star(G.mat("#ffc222", 0.3, metal=0.9, emit=0.32, name="gold"), G.mat("#8a5200", 0.3, metal=1.0, name="edge"), 1.06, 0.47, 0.42, 0.1, "star")
    elif name == "star-off":  # not yet struck: low relief, dull metal
        star(G.mat("#565b72", 0.62, metal=0.6, name="pewter"), G.mat("#33374a", 0.6, metal=0.6, name="edge"), 1.02, 0.46, 0.14, 0.08, "star")
    elif name == "sym-sun":
        ray = G.mat("#ff9d1e", 0.3, metal=0.9, emit=0.3, name="amber")
        star(ray, G.mat("#8a4200", 0.3, metal=1.0, name="edge"), 1.08, 0.66, 0.26, 0.08, "rays", n=10)
        G.sphere(0.6, G.mat("#ffc222", 0.24, metal=0.9, emit=0.34, name="gold"), loc=(0, 0, 0.2), scale=(1, 1, 0.42))
        G.ring(0.62, 0.045, G.mat("#ffdc70", 0.2, metal=1.0, name="bright"), loc=(0, 0, 0.3))
    else:
        crescent(G.mat("#8fb0f4", 0.28, metal=0.9, emit=0.16, name="bluesilver"), None, 0.17, 0.06, "moon")


for name in OUT_SIZES:
    G.studio(90, 2.2, (0, 0, 0))
    for o in list(bpy.context.scene.collection.objects):
        if o.type == "MESH" and o.is_shadow_catcher:
            bpy.data.objects.remove(o)
    cam = bpy.context.scene.camera
    cam.data.type, cam.data.ortho_scale = "ORTHO", 2.16
    # a flat metal face seen from above mirrors only what is above it: a broad soft sky, brighter to the upper left, so the facets step from light to dark
    for loc, wd, ht, power in (((-2.6, 2.2, 4.0), 3.6, 3.6, 3.2), ((0.4, -0.2, 6.0), 7.0, 7.0, 0.55), ((3.2, -2.6, 3.0), 2.0, 2.0, 0.9)):
        me = bpy.data.meshes.new("sky")
        me.from_pydata([(-wd / 2, -ht / 2, 0), (wd / 2, -ht / 2, 0), (wd / 2, ht / 2, 0), (-wd / 2, ht / 2, 0)], [], [(0, 1, 2, 3)])
        panel = G.link(bpy.data.objects.new("sky", me))
        panel.location = loc
        panel.rotation_euler = (-panel.location).to_track_quat("Z", "Y").to_euler()
        glow = bpy.data.materials.new("sky")
        glow.use_nodes = True
        nt = glow.node_tree
        nt.nodes.remove(nt.nodes["Principled BSDF"])
        em = nt.nodes.new("ShaderNodeEmission")
        em.inputs["Color"].default_value = (1.0, 0.96, 0.9, 1)
        em.inputs["Strength"].default_value = power
        nt.links.new(em.outputs[0], nt.nodes["Material Output"].inputs["Surface"])
        me.materials.append(glow)
        panel.visible_camera = panel.visible_shadow = False
    bpy.context.scene.view_settings.view_transform = "Standard"
    bpy.context.scene.view_settings.look = "None"
    bpy.context.scene.view_settings.exposure = 0.0
    build(name)
    sc = bpy.context.scene
    sc.render.resolution_x = sc.render.resolution_y = OUT_SIZES[name] * 3
    sc.render.filepath = os.path.join(OUT, "%s.png" % name)
    bpy.ops.render.render(write_still=True)
    print("wrote", sc.render.filepath)
