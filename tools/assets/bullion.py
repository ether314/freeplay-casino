# Gold bullion and struck coins, for a numismatic look (art lane, 2026-12-23, the owner: "gold bullion, gold bars and silver coins too"). An ingot with its
# stamps, gold and silver tokens with a ring of lettering and a raised emblem (our own designs and our own words, no real mint's), stacks of them and a
# hoard. The pictures go into assets/bullion/; tools/assets/game-pieces.py uses the same ingot and tokens behind the vault and the prize door.
#
#   blender -b -P tools/assets/bullion.py -- --out DIR [--only coin-gold,hoard] [--samples 96]     (renders DIR/<name>.png, transparent)
#   python3 -I tools/assets/bullion.py --web DIR [--only a,b]                                      (writes assets/bullion/<name>.webp)
#
# Blender 4.0.2, Cycles on the CPU, no denoiser: everything is rendered at twice its size and shrunk.
import math
import os
import random
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf"
# the sizes each picture is rendered at. --web ships the coins and the bar smaller (WEB: the largest a page draws them, a 48 px coin on a
# 3x screen) and trims stacks and hoard to their piles (441 by 233 and 856 by 362)
WEB = {"coin-gold": (144, 144), "coin-silver": (144, 144), "bar": (144, 96)}
SIZES = {"coin-gold": (192, 192), "coin-silver": (192, 192), "bar": (288, 192), "stacks": (480, 360), "hoard": (900, 640)}


def fade_floor(png, dst):
    """The floor's faint shadow reaches the picture's edges and reads as a grey rectangle on a dark page: cut its faintest part
    and feather the rest of it (only see-through pixels) to nothing at the sides and the foot."""
    import numpy as np
    from PIL import Image

    px = np.array(Image.open(png).convert("RGBA")).astype(np.float32)
    h, w = px.shape[:2]
    a = px[..., 3]
    x, y = np.arange(w, dtype=np.float32), np.arange(h, dtype=np.float32)
    ramp = lambda t: np.clip(t, 0, 1) ** 2 * (3 - 2 * np.clip(t, 0, 1))
    window = ramp((h - 1 - y) / (0.2 * h))[:, None] * (ramp(x / (0.09 * w)) * ramp((w - 1 - x) / (0.09 * w)))[None, :]
    faint = a < 235
    a[faint] = (np.clip(a - 12, 0, None) * 255 / 243 * window)[faint]
    out = Image.fromarray(np.clip(px + 0.5, 0, 255).astype(np.uint8), "RGBA")
    left, top, right, bottom = out.getchannel("A").point(lambda v: 255 if v > 6 else 0).getbbox()  # trim the empty margin, so a page can place it by its pile
    out.crop((max(left - 4, 0), max(top - 4, 0), min(right + 4, w), min(bottom + 4, h))).save(dst)
    return dst


if "--web" in sys.argv:
    src = sys.argv[sys.argv.index("--web") + 1]
    out = os.path.join(ROOT, "assets", "bullion")
    os.makedirs(out, exist_ok=True)
    names = sys.argv[sys.argv.index("--only") + 1].split(",") if "--only" in sys.argv else list(SIZES)
    for name in names:
        dst = os.path.join(out, name + ".webp")
        png = os.path.join(src, name + ".png")
        if name in ("coin-gold", "bar"):  # gold renders dull next to the site's gold: lift it, as coin-faces.py does
            from PIL import Image, ImageEnhance
            im = Image.open(png).convert("RGBA")
            rgb = ImageEnhance.Color(ImageEnhance.Brightness(im.convert("RGB")).enhance(1.14)).enhance(1.12)
            png = os.path.join(src, name + "-graded.png")
            Image.merge("RGBA", (*rgb.split(), im.getchannel("A"))).save(png)
        if name in ("stacks", "hoard"):
            png = fade_floor(png, os.path.join(src, name + "-faded.png"))
        if name in WEB:
            from PIL import Image

            small = os.path.join(src, name + "-web.png")
            Image.open(png).convert("RGBA").resize(WEB[name], Image.LANCZOS).save(small)
            png = small
        subprocess.run(["cwebp", "-q", "90", "-alpha_q", "100", "-sharp_yuv", "-m", "6", "-quiet", png, "-o", dst], check=True)
        print(name + ".webp", os.path.getsize(dst), "bytes")
    sys.exit(0)

import bmesh  # noqa: E402
import bpy  # noqa: E402

METALS = {"gold": ("#ffda6e", "#c59022", "#4e3206"), "silver": ("#eef3fc", "#8d97a9", "#333a46")}  # polished, field, shadow


def metal(G, kind, tone, rough):
    return G.mat(METALS[kind][tone], rough, metal=1.0, name=f"{kind}-{tone}")


# ---------------- shapes of its own (the studio's helpers make the rest)
def solid(G, verts, faces, m, bevel=0.0, smooth=True):
    bm = bmesh.new()
    vs = [bm.verts.new(v) for v in verts]
    for f in faces:
        bm.faces.new([vs[i] for i in f])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    o = G.obj_from_bm(bm, "solid", m, smooth=smooth)
    if bevel:
        G.bevel(o, bevel)
    return o


def lettering(G, body, size, m, extrude=0.012, bevel=0.004):
    """A line of raised lettering in the x, y plane, centred on the origin."""
    cu = bpy.data.curves.new("txt", "FONT")
    cu.body = body
    cu.font = bpy.data.fonts.load(FONT, check_existing=True)
    cu.size = size
    cu.align_x, cu.align_y = "CENTER", "CENTER"
    cu.extrude, cu.bevel_depth, cu.bevel_resolution = extrude, bevel, 2
    cu.materials.append(m)
    return G.link(bpy.data.objects.new("txt", cu))


def parent(objs, G, name, loc, rot=(0, 0, 0), scale=1.0):
    e = G.link(bpy.data.objects.new(name, None))
    for o in objs:
        o.parent = e
    return G.place(e, loc, rot, (scale, scale, scale))


def crown(G, m, z, s=1.0, cy=0.0, depth=0.045):
    pts = [(-0.30, -0.14), (0.30, -0.14), (0.37, 0.16), (0.17, 0.02), (0.0, 0.2), (-0.17, 0.02), (-0.37, 0.16)]
    out = [G.prism([(x * s, y * s + cy) for x, y in pts], depth, m, (0, 0, z), round_=0.012 * s)]
    out.append(G.box((0.6 * s, 0.07 * s, depth), m, (0, cy - 0.215 * s, z + depth / 2), round_=0.012 * s))
    for x, y in ((-0.37, 0.19), (0.0, 0.24), (0.37, 0.19)):
        out.append(G.sphere(0.047 * s, m, (x * s, y * s + cy, z + depth / 2), (1, 1, 0.8)))
    return out


# ---------------- the token: radius 1, 0.17 thick, lying flat with its face up
def token(G, kind, motif="B", legend=("FREEPLAY MINT", "MMXXVI"), loc=(0, 0, 0), rot=(0, 0, 0), radius=1.0):
    """A struck coin: reeded edge, rolled rim, beads, a ring of lettering and an emblem ("B" the floor's coin sign, "crown" or "star")."""
    top = 0.085
    bright, field, shade = metal(G, kind, 0, 0.17), metal(G, kind, 1, 0.34), metal(G, kind, 2, 0.4)
    parts = [G.cyl(1.0, 0.17, field, verts=112, round_=0.028)]
    ridge = G.box((0.03, 0.022, 0.13), bright, (1.003, 0, 0), round_=0)
    parts.append(ridge)
    for i in range(1, 100):  # the reeding: one ridge, linked round the rim
        a = 2 * math.pi * i / 100
        o = G.link(ridge.copy())
        G.place(o, (1.003 * math.cos(a), 1.003 * math.sin(a), 0), (0, 0, math.degrees(a)))
        parts.append(o)
    profile = [(0.864, top - 0.004), (0.884, top + 0.032), (0.93, top + 0.05), (0.974, top + 0.034), (0.993, top - 0.004)]
    parts.append(G.lathe(profile, bright, steps=112))
    bead = G.sphere(0.024, bright, (0.815, 0, top), (1, 1, 0.8))
    parts.append(bead)
    for i in range(1, 76):
        a = 2 * math.pi * i / 76
        o = G.link(bead.copy())
        o.location = (0.815 * math.cos(a), 0.815 * math.sin(a), top)
        parts.append(o)
    # the legend: the name over the top, reading clockwise with its letters' tops outward; the year along the foot, tops inward, so both read upright
    for text, mid, sign, step in ((legend[0], 90, -1, 10.6), (legend[1], -90, 1, 11.6)):
        for i, ch in enumerate(text):
            if ch == " ":
                continue
            deg = mid + sign * step * (i - (len(text) - 1) / 2)
            a = math.radians(deg)
            t = lettering(G, ch, 0.175, bright, extrude=0.022, bevel=0.004)
            G.place(t, (0.692 * math.cos(a), 0.692 * math.sin(a), top + 0.004), (0, 0, deg + sign * 90))
            parts.append(t)
    for deg in (0, 180):
        a = math.radians(deg)
        parts.append(G.prism(G.star_points(0.075, 0.032), 0.04, bright, (0.692 * math.cos(a), 0.692 * math.sin(a), top), round_=0.008))
    parts.append(G.ring(0.575, 0.011, bright, (0, 0, top)))
    if motif == "B":
        def glyph(dx, dy, lift, m, extrude):
            out = []
            t = lettering(G, "B", 1.16, m, extrude=extrude, bevel=0.012 if extrude > 0.02 else 0.0)
            G.place(t, (0.02 + dx, dy, top + lift))
            out.append(t)
            for x in (-0.14, 0.05):
                for y in (-0.345, 0.345):
                    out.append(G.box((0.09, 0.13, max(2 * extrude, 0.01)), m, (x + dx, y + dy, top + lift), round_=0.012 if extrude > 0.02 else 0))
            return out

        parts += glyph(0, 0, 0.02, bright, 0.055)
        for i in range(8):  # a dark shoulder all round, so the sign reads at twenty pixels
            a = math.pi * i / 4
            parts += glyph(0.028 * math.cos(a), 0.028 * math.sin(a), 0.002, shade, 0.006)
    elif motif == "crown":
        parts += crown(G, bright, top, 1.0, 0.04, 0.06)
    else:
        parts.append(G.prism(G.star_points(0.42, 0.18), 0.06, bright, (0, 0.01, top), round_=0.016))
        parts.append(G.prism(G.star_points(0.475, 0.215), 0.016, shade, (0, 0.0, top - 0.002), round_=0))
    return parent(parts, G, "token", loc, rot, radius)


def copy_of(G, proto, loc, rot=(0, 0, 0), scale=1.0):
    """Another of a token or an ingot already made: its parts share the first one's meshes, so a heap costs little."""
    e = G.link(proto.copy())
    for part in proto.children:
        o = G.link(part.copy())
        o.parent = e
    return G.place(e, loc, rot, (scale, scale, scale))


def stack(G, kind, n, loc, radius=1.0, seed=1, motif="B"):
    """n tokens piled, each turned and nudged a little, the top one upright."""
    rnd = random.Random(seed)
    out = []
    for i in range(n):
        last = i == n - 1
        dx, dy = (0, 0) if last else (rnd.uniform(-0.05, 0.05), rnd.uniform(-0.05, 0.05))
        yaw = rnd.uniform(-6, 6) if last else rnd.uniform(0, 360)
        out.append(token(G, kind, motif, loc=(loc[0] + dx * radius, loc[1] + dy * radius, loc[2] + (0.085 + i * 0.174) * radius), rot=(0, 0, yaw), radius=radius))
    return out


# ---------------- the ingot: 3.0 by 1.45 at the foot, 0.62 tall, its stamps on top
def ingot(G, loc=(0, 0, 0), rot=(0, 0, 0), scale=1.0, stamps=True):
    """A cast gold bar with sloped sides. `loc` is the middle of its foot."""
    W, D, w, d, h = 1.5, 0.725, 1.36, 0.585, 0.62
    body = G.textured(G.mat("#ffc040", 0.2, metal=1.0), 14, 0.02)
    verts = [(-W, -D, 0), (W, -D, 0), (W, D, 0), (-W, D, 0), (-w, -d, h), (w, -d, h), (w, d, h), (-w, d, h)]
    faces = [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    parts = [solid(G, verts, faces, body, bevel=0.07, smooth=False)]
    if stamps:
        raised, dark = G.mat("#ffd874", 0.14, metal=1.0), G.mat("#8a5a0c", 0.36, metal=1.0)
        for x, y, sx, sy in ((0, 0.45, 2.42, 0.035), (0, -0.45, 2.42, 0.035), (1.19, 0, 0.035, 0.9), (-1.19, 0, 0.035, 0.9)):
            parts.append(G.box((sx, sy, 0.03), raised, (x, y, h + 0.006), round_=0.008))
        for o in crown(G, dark, h - 0.004, 0.82, 0.02, 0.03):
            o.location.x -= 0.72
            parts.append(o)
        for body_text, size, x, y in (("FREEPLAY", 0.215, 0.42, 0.24), ("FINE GOLD", 0.17, 0.42, 0.0), ("999.9  1 KG", 0.17, 0.42, -0.24)):
            t = lettering(G, body_text, size, dark, extrude=0.008, bevel=0.002)
            G.place(t, (x, y, h + 0.006))
            parts.append(t)
    return parent(parts, G, "ingot", loc, rot, scale)


def sparkle(G, x, y, z, r):
    G.prism(G.star_points(r, r * 0.18, 4), 0.012, G.mat("#fff3c8", 0.3, emit=2.6), (x, y, z), (90, 0, 0), round_=0)


def hoard(G):
    """Bars in a pyramid, gold and silver coins in piles, a few loose and one leaning on its rim. About 9 units wide, standing on z = 0."""
    for row, n in enumerate((3, 2, 1)):
        for i in range(n):
            ingot(G, ((i - (n - 1) / 2) * 3.08 * 0.78 + 0.5, 1.3, row * 0.62 * 0.78), (0, 0, 0 if row else (i - 1) * 2), 0.78)
    stack(G, "silver", 9, (-3.35, 0.1, 0), 0.8, 3, "star")
    stack(G, "silver", 5, (-2.2, -0.85, 0), 0.7, 5, "crown")
    stack(G, "gold", 7, (3.55, -0.1, 0), 0.8, 7)
    stack(G, "gold", 3, (2.2, -1.05, 0), 0.7, 9)
    token(G, "gold", "B", loc=(-0.45, -1.0, 0.86), rot=(74, 0, 8), radius=0.86)  # leaning on its rim, facing out
    token(G, "silver", "star", loc=(0.95, -1.25, 0.1), rot=(8, 4, 30), radius=0.66)
    token(G, "gold", "crown", loc=(-1.25, -1.75, 0.07), rot=(0, 0, -18), radius=0.56)
    token(G, "gold", "B", loc=(2.95, -1.95, 0.07), rot=(0, 0, 25), radius=0.5)
    token(G, "silver", "crown", loc=(-3.3, -1.55, 0.07), rot=(0, 0, 40), radius=0.52)
    for x, y, z, r in ((-1.2, 0.2, 2.45, 0.24), (2.2, 0.3, 1.9, 0.18), (-4.0, -0.4, 1.7, 0.16), (1.1, -1.6, 1.1, 0.12)):
        sparkle(G, x, y, z, r)


def main():
    import importlib.util

    spec = importlib.util.spec_from_file_location("game_covers", os.path.join(HERE, "game-covers.py"))
    G = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(G)
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []

    def opt(name, default):
        return argv[argv.index(name) + 1] if name in argv else default

    out = opt("--out", "/tmp/bullion")
    G.SAMPLES = int(opt("--samples", "96"))
    os.makedirs(out, exist_ok=True)

    def flat(width, pitch, target):
        """The studio without its floor, so no shadow lies under a picture that will move."""
        G.studio(pitch, width, target)
        for o in list(bpy.context.scene.collection.objects):
            if o.type == "MESH" and o.is_shadow_catcher:
                bpy.data.objects.remove(o)

    def face(kind, motif):
        flat(2.1, 90, (0, 0, 0))  # straight down on the face
        cam = bpy.context.scene.camera
        cam.data.type, cam.data.ortho_scale = "ORTHO", 2.08
        token(G, kind, motif)

    def scene(name):
        if name == "coin-gold":
            face("gold", "B")
        elif name == "coin-silver":
            face("silver", "star")
        elif name == "bar":
            flat(3.7, 38, (0, 0, 0.3))
            ingot(G, (0, 0, 0), (0, 0, -18))
        elif name == "stacks":
            G.studio(26, 6.4, (0, 0, 0.75))
            stack(G, "gold", 8, (-1.25, 0.35, 0), 0.95, 7)
            stack(G, "silver", 5, (1.0, 0.1, 0), 0.95, 3, "star")
            token(G, "gold", "crown", loc=(2.0, -0.95, 0.06), rot=(0, 0, 20), radius=0.6)
            token(G, "silver", "crown", loc=(0.0, -1.0, 0.62), rot=(72, 0, -10), radius=0.62)
        else:
            G.studio(22, 10.4, (0, -0.1, 0.95))
            hoard(G)

    for name in opt("--only", ",".join(SIZES)).split(","):
        scene(name)
        sc = bpy.context.scene
        w, h = SIZES[name]
        sc.render.resolution_x, sc.render.resolution_y = w * 2, h * 2
        path = os.path.join(out, name + ".png")
        sc.render.filepath = path
        bpy.ops.render.render(write_still=True)
        img = bpy.data.images.load(path)
        img.scale(w, h)
        img.filepath_raw, img.file_format = path, "PNG"
        img.save()
        print("RENDERED", name, flush=True)


if __name__ == "__main__" and "bpy" in sys.modules:
    main()
