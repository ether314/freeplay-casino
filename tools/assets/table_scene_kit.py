# The shared kit of the dice and coin games' lobby covers (tools/assets/dice-cover-scenes.py, coin-cover-scenes.py): a lit 3D table scene for each game,
# large casino dice (tools/assets/casino-die.py) and gold and steel coins (tools/assets/casino-coin.py) on felt, with a padded rail, a curtain and soft
# lamps behind them, and one prop that tells the game's rule. Materials and simple shapes come from the studio of tools/assets/game-covers.py.
#
# A scene script calls main(SCENES, ...) with SCENES = {id: (felt, build(K))}. It then has three steps:
#   flock /tmp/hive-blender.lock blender -b -t 2 -P <script> -- --out DIR [--only a,b] [--samples 24]     (renders DIR/<id>.png)
#   python3 -I <script> --finish DIR [--only a,b] [--sheet OUT.png]                                       (writes the 510 by 312 WebP covers)
#   python3 -I <script> --record                                                                           (records each cover's hash)
# node tools/check-scene-covers.mjs fails when a cover is not the recorded render.
import hashlib
import importlib.util
import io
import json
import math
import os
import random
import sys
import time
import types

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
W, H = 510, 312
BUDGET = 28 * 1024  # bytes a cover may weigh: the lobby's first load carries a screenful of them


def _opt(argv, name, default):
    return argv[argv.index(name) + 1] if name in argv else default


# ------------------------------------------------------------------ finishing (plain Python with Pillow)
def encode(im):
    """The WebP bytes of a cover: the best quality from 86 down that keeps it within BUDGET."""
    for quality in (86, 82, 78, 74, 70, 66, 60, 54):
        buf = io.BytesIO()
        im.save(buf, "WEBP", quality=quality, method=6, use_sharp_yuv=True)
        if buf.tell() <= BUDGET:
            break
    return buf.getvalue()


def finish(src, keys, folder, sheet=None):
    from PIL import Image, ImageFilter

    made, total = [], 0
    for key in keys:
        path = os.path.join(src, key + ".png")
        if not os.path.exists(path):
            continue
        # this Blender build has no denoiser: a 3px median mixed into the oversized render takes the speckle out and keeps the edges
        im = Image.open(path).convert("RGB")
        im = Image.blend(im, im.filter(ImageFilter.MedianFilter(3)), 0.65).resize((W, H), Image.LANCZOS).filter(ImageFilter.UnsharpMask(0.8, 45, 2))
        data = encode(im)
        with open(os.path.join(ROOT, folder, f"cover-{key}.webp"), "wb") as f:
            f.write(data)
        total += len(data)
        print(f"cover-{key}.webp {len(data)} bytes")
        made.append(im)
    print("finished", len(made), "total", total)
    if sheet and made:
        out = Image.new("RGB", (4 * 516, ((len(made) + 3) // 4) * 318), (255, 255, 255))
        for i, im in enumerate(made):
            out.paste(im, ((i % 4) * 516 + 3, (i // 4) * 318 + 3))
        out.save(sheet)


def record(keys, folder, manifest):
    have = {}
    for key in keys:
        with open(os.path.join(ROOT, folder, f"cover-{key}.webp"), "rb") as f:
            have[key] = hashlib.sha256(f.read()).hexdigest()
    with open(os.path.join(HERE, manifest), "w") as f:
        json.dump(have, f, indent=1, sort_keys=True)
        f.write("\n")


# ------------------------------------------------------------------ the builders borrowed from the sprite renderers
def _borrow(file):
    """casino-die.py or casino-coin.py as a module, without the sprite run at its foot."""
    path = os.path.join(HERE, file)
    with open(path) as f:
        code = f.read().rsplit("\nmain()", 1)[0]
    module = types.ModuleType(file[:-3].replace("-", "_"))
    module.__file__ = path
    argv, sys.argv = sys.argv, ["blender", "--", "--out", "/tmp/scene-kit-unused"]
    try:
        exec(compile(code, path, "exec"), module.__dict__)
    finally:
        sys.argv = argv
    return module


def _load(name, file):
    spec = importlib.util.spec_from_file_location(name, os.path.join(HERE, file))
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def _shade(color, k):
    """'#rrggbb' scaled by k (below 1 darker, above 1 lighter)."""
    c = [int(color[i:i + 2], 16) for i in (1, 3, 5)]
    return "#" + "".join(f"{max(0, min(255, round(v * k))):02x}" for v in c)


# ------------------------------------------------------------------ the set and its pieces (Blender)
class Kit:
    """One render's set. A scene function places pieces on the felt (z = 0): x to the right, y away from the camera, the rail at y = 3."""

    def __init__(self, samples):
        import bpy
        from mathutils import Euler, Matrix, Vector

        self.bpy, self.Euler, self.Matrix, self.Vector = bpy, Euler, Matrix, Vector
        self.G = _load("game_covers", "game-covers.py")
        self.D = _borrow("casino-die.py")
        self.C = _borrow("casino-coin.py")
        self.samples = samples
        self.cache = {}

    # ---- the set
    def stage(self, felt, seed):
        bpy, G = self.bpy, self.G
        bpy.ops.wm.read_factory_settings(use_empty=True)
        G._font.clear()
        self.cache = {}
        self.felt = felt
        self.rnd = random.Random(seed)
        sc = bpy.context.scene
        sc.render.engine = "CYCLES"
        sc.cycles.device = "CPU"
        sc.cycles.samples = self.samples
        sc.cycles.use_denoising = False
        sc.cycles.max_bounces = 4
        sc.cycles.transmission_bounces = 4
        sc.cycles.use_adaptive_sampling = True
        sc.cycles.adaptive_threshold = 0.03
        sc.render.use_persistent_data = False
        sc.cycles.sample_clamp_indirect = 4
        sc.render.film_transparent = False
        sc.render.resolution_x, sc.render.resolution_y = W * 3 // 2, H * 3 // 2
        sc.render.image_settings.file_format = "PNG"
        sc.render.image_settings.color_mode = "RGB"
        sc.view_settings.view_transform = "Filmic"
        sc.view_settings.look = "Medium High Contrast"
        sc.view_settings.exposure = 0.2
        self._world()
        self._lights()
        self._table(felt)
        self.camera()

    def _world(self):
        """A studio gradient: a metal shows its surroundings, so a flat world would leave a gold coin black."""
        w = self.bpy.data.worlds.new("w")
        self.bpy.context.scene.world = w
        w.use_nodes = True
        nt = w.node_tree
        bg = nt.nodes["Background"]
        tc = nt.nodes.new("ShaderNodeTexCoord")
        sep = nt.nodes.new("ShaderNodeSeparateXYZ")
        ramp = nt.nodes.new("ShaderNodeValToRGB")
        stops = ramp.color_ramp.elements
        stops[0].position, stops[0].color = 0.0, (0.03, 0.02, 0.015, 1)
        stops[1].position, stops[1].color = 1.0, (0.55, 0.53, 0.55, 1)
        horizon = stops.new(0.35)
        horizon.color = (0.42, 0.30, 0.18, 1)
        nt.links.new(tc.outputs["Generated"], sep.inputs[0])
        nt.links.new(sep.outputs["Z"], ramp.inputs["Fac"])
        nt.links.new(ramp.outputs["Color"], bg.inputs["Color"])
        bg.inputs["Strength"].default_value = 0.75

    def area(self, loc, size, energy, color, target=(0, 0, 0.6), glossy=True):
        L = self.bpy.data.lights.new("a", "AREA")
        L.size, L.energy, L.color = size, energy, color
        o = self.G.link(self.bpy.data.objects.new("a", L))
        o.location = loc
        o.rotation_euler = (self.Vector(target) - self.Vector(loc)).to_track_quat("-Z", "Y").to_euler()
        o.visible_camera = False
        o.visible_glossy = glossy
        return o

    def softbox(self, loc, wd, ht, strength, color):
        """A glowing card the camera never sees: it is what the polished faces and the coins reflect."""
        me = self.bpy.data.meshes.new("s")
        me.from_pydata([(-wd / 2, -ht / 2, 0), (wd / 2, -ht / 2, 0), (wd / 2, ht / 2, 0), (-wd / 2, ht / 2, 0)], [], [(0, 1, 2, 3)])
        o = self.G.link(self.bpy.data.objects.new("s", me))
        o.location = loc
        o.rotation_euler = (self.Vector((0, 0, 0.8)) - self.Vector(loc)).to_track_quat("Z", "Y").to_euler()
        me.materials.append(self.glow_mat(color, strength))
        o.visible_camera = o.visible_shadow = o.visible_diffuse = False

    def glow_mat(self, color, strength):
        m = self.bpy.data.materials.new("glow")
        m.use_nodes = True
        nt = m.node_tree
        nt.nodes.remove(nt.nodes["Principled BSDF"])
        em = nt.nodes.new("ShaderNodeEmission")
        em.inputs["Color"].default_value = self.G.lin(color)
        em.inputs["Strength"].default_value = strength
        nt.links.new(em.outputs[0], nt.nodes["Material Output"].inputs["Surface"])
        m.cycles.emission_sampling = "NONE"  # a lamp is seen, not a light: sampling each one as a light costs time and noise
        return m

    def _lights(self):
        self.area((-6, -4.5, 8), 4.0, 800, (1.0, 0.93, 0.84))
        self.area((7.5, -3, 4), 5.0, 190, (0.82, 0.9, 1.0))
        self.area((2.5, 4.5, 5.5), 3.0, 380, (1.0, 0.9, 0.75), glossy=False)
        self.area((0, -0.5, 6), 1.6, 130, (1.0, 0.97, 0.92))
        self.softbox((-7, -2, 6), 2.0, 7.0, 2.4, "#e4ecff")
        self.softbox((7, -1, 5), 1.2, 6.0, 1.8, "#ffe0bc")
        self.softbox((-1, 5, 9), 9.0, 3.0, 1.0, "#fff6e8")
        self.softbox((0, -10, 6), 8.0, 1.4, 1.0, "#fffaf4")

    def _table(self, felt):
        G = self.G
        cloth = G.textured(G.mat(felt, 0.92, spec=0.08), 55, 0.35)
        G.box((40, 16, 0.4), cloth, (0, -4.6, -0.2), round_=0)
        # the padded rail at the back of the table, a brass line along its foot
        leather = G.textured(G.mat("#2a1108", 0.34, coat=0.35), 26, 0.3)
        G.cyl(0.42, 40, leather, (0, 3.55, 0.18), (0, 90, 0), round_=0)
        G.cyl(0.06, 40, G.gold(0.22), (0, 3.06, 0.09), (0, 90, 0), round_=0)
        for i in range(-9, 10):
            G.sphere(0.075, G.gold(0.2), (i * 0.95, 3.22, 0.47))
        # a curtain in the felt's own hue, its folds lit from the side, and the room's lamps in front of it, out of focus
        velvet = G.mat(_shade(felt, 0.55), 0.7, spec=0.15)
        for i in range(-16, 17):
            G.cyl(0.52, 12, velvet, (i * 0.82, 6.6 + 0.12 * math.sin(i * 1.7), 2.0), verts=28, round_=0)
        warm = ("#ffd27a", "#ffb04a", "#fff0c4")
        for i in range(12):
            x = -7.0 + i * 1.27 + self.rnd.uniform(-0.35, 0.35)
            G.sphere(self.rnd.uniform(0.13, 0.22), self.glow_mat(warm[i % 3], self.rnd.uniform(1.1, 2.4)), (x, 5.8, self.rnd.uniform(0.35, 2.0)))

    def camera(self, width=9.8, pitch=37.0, target=(0, 0.3, 0.85), focus=None, fstop=0.14):
        bpy, V = self.bpy, self.Vector
        sc = bpy.context.scene
        if sc.camera:
            o, cam = sc.camera, sc.camera.data
        else:
            cam = bpy.data.cameras.new("cam")
            o = self.G.link(bpy.data.objects.new("cam", cam))
            sc.camera = o
        cam.lens, cam.sensor_width = 70, 36
        dist = (width / 2) / (18 / 70)
        p = math.radians(pitch)
        o.location = V(target) + V((0, -dist * math.cos(p), dist * math.sin(p)))
        o.rotation_euler = (V(target) - o.location).to_track_quat("-Z", "Y").to_euler()
        cam.dof.use_dof = True
        cam.dof.focus_distance = (V(focus or (0, 0, 0.9)) - o.location).length
        cam.dof.aperture_fstop = fstop

    # ---- dice
    def _die_parts(self, color):
        if color not in self.cache:
            cube, paint = self.D.build_die(color)
            for o in (cube, paint):
                o.hide_render = o.hide_viewport = True
            self.cache[color] = (cube, paint)
        return self.cache[color]

    def die(self, value, x, y, s=1.8, yaw=0.0, color="ivory", z=None, front=None, tip=(0.0, 0.0)):
        """A casino die with `value` up, `s` across, resting on the felt at (x, y) unless z is given (its middle). `front`: the face to turn to the camera.
        `tip` leans it (degrees about x and y) for a die in the air or one shown to the camera."""
        D, M = self.D, self.Matrix
        others = [v for v in (1, 2, 3, 4, 5, 6) if v not in (value, 7 - value)]
        want = front or others[0]

        def facing(k):
            turn = M.Rotation(math.radians(90 * k), 3, "Z") @ D.UP[value].to_matrix()
            return (turn @ D.FACES[want][0]).y

        k = min(range(4), key=facing)
        turn = (M.Rotation(math.radians(tip[0]), 3, "X") @ M.Rotation(math.radians(tip[1]), 3, "Y") @ M.Rotation(math.radians(yaw), 3, "Z")
                @ M.Rotation(math.radians(90 * k), 3, "Z") @ D.UP[value].to_matrix())
        holder = self.G.link(self.bpy.data.objects.new("die-holder", None))
        for part in self._die_parts(color):
            o = part.copy()
            self.bpy.context.collection.objects.link(o)
            o.hide_render = o.hide_viewport = False
            o.parent = holder
        holder.location = (x, y, s / 2 if z is None else z)
        holder.rotation_euler = turn.to_euler()
        holder.scale = (s / 2,) * 3
        return holder

    # ---- coins
    def _coin_parts(self, kind):
        if "warm" not in self.cache:  # a standing coin mirrors what is in front of it: a warm card there, or the gold takes the felt's color
            self.softbox((0, -8, 2.0), 13.0, 4.5, 1.1, "#ffdc9a")
            self.cache["warm"] = True
        if kind not in self.cache:
            holder = self.C.build_coin(kind)
            parts = list(holder.children)
            for o in parts:
                o.hide_render = o.hide_viewport = True
            self.cache[kind] = parts
        return self.cache[kind]

    def coin(self, side, x, y, r=1.0, pose="flat", yaw=0.0, z=None, lean=0.0, roll=0.0):
        """A coin of radius r. side "H" is gold heads, "T" steel tails. pose: flat on the felt, stand on its rim facing the camera, or tipped by `lean` degrees."""
        parts = self._coin_parts("gold" if side == "H" else "steel")
        holder = self.G.link(self.bpy.data.objects.new("coin-holder", None))
        for part in parts:
            o = part.copy()
            self.bpy.context.collection.objects.link(o)
            o.hide_render = o.hide_viewport = False
            o.parent = holder
        tilt = {"flat": 0.0, "stand": 84.0, "lean": lean}[pose]
        t = math.radians(tilt)
        rest = r * (0.08 * abs(math.cos(t)) + abs(math.sin(t)))
        holder.location = (x, y, rest if z is None else z)
        holder.rotation_euler = (t, math.radians(roll), math.radians(yaw))
        holder.scale = (r,) * 3
        return holder

    def stack(self, side, x, y, n, r=0.9, z=0.0, jitter=0.05):
        for i in range(n):
            self.coin(side, x + self.rnd.uniform(-jitter, jitter), y + self.rnd.uniform(-jitter, jitter), r, yaw=self.rnd.uniform(-20, 20), z=z + r * (0.08 + 0.17 * i))

    # ---- props
    def cup(self, x, y, color="#6a1a12", s=1.0, tip=0.0, yaw=0.0, z=0.0):
        """A leather dice cup, open end up (tip = 0) or spilled toward the dice (tip near 90, turned by yaw)."""
        G = self.G
        holder = G.link(self.bpy.data.objects.new("cup", None))
        profile = [(0.0, 0.0), (0.72, 0.0), (0.78, 0.12), (0.92, 1.9), (0.99, 1.98), (0.92, 2.05), (0.82, 1.95), (0.68, 0.22), (0.0, 0.2)]
        G.lathe(profile, G.textured(G.mat(color, 0.38, coat=0.35), 30, 0.35)).parent = holder
        for zz, rr in ((0.24, 0.8), (1.72, 0.92)):
            G.ring(rr, 0.035, G.gold(0.25), (0, 0, zz)).parent = holder
        holder.scale = (s,) * 3
        holder.location = (x, y, z + (0.92 * s * math.sin(math.radians(tip)) if tip else 0.0))
        holder.rotation_euler = (0, math.radians(tip), math.radians(yaw))
        return holder

    def tray(self, x, y, w, d, lining="#3a1010", h=0.34):
        """A walnut tray with a lined floor; its floor's top is at z = 0.1."""
        G = self.G
        wood = G.walnut()
        G.box((w, d, 0.1), G.textured(G.mat(lining, 0.9, spec=0.08), 55, 0.3), (x, y, 0.05), round_=0)
        for sy in (-1, 1):
            G.box((w + 0.44, 0.22, h), wood, (x, y + sy * (d / 2 + 0.11), h / 2), round_=0.07)
        for sx in (-1, 1):
            G.box((0.22, d, h), wood, (x + sx * (w / 2 + 0.11), y, h / 2), round_=0.07)
            for sy in (-1, 1):
                G.sphere(0.09, G.gold(0.2), (x + sx * (w / 2 + 0.11), y + sy * (d / 2 + 0.11), h))

    def plaque(self, label, x, y, w=1.7, h=1.25, color="#fff6e2", ink="#3a1602", z=0.0, size=None, lean=-18.0, yaw=0.0):
        """An enamel number plate in a brass frame, standing and leaned back toward the camera's eye."""
        G = self.G
        holder = G.link(self.bpy.data.objects.new("plaque", None))
        G.box((w + 0.2, 0.2, h + 0.2), G.gold(0.2), (0, 0.04, h / 2 + 0.1), round_=0.09).parent = holder
        G.box((w, 0.2, h), G.lacquer(color, 0.2), (0, -0.01, h / 2 + 0.1), round_=0.06).parent = holder
        fit = min(h * 0.74, w * 1.45 / max(1, len(label)))
        G.text(label, size or fit, G.lacquer(ink, 0.35), (0, -0.125, h / 2 + 0.1), (90, 0, 0), depth=0.03).parent = holder
        holder.location = (x, y, z)
        holder.rotation_euler = (math.radians(lean), 0, math.radians(yaw))
        return holder

    def token(self, label, x, y, r=0.55, color="#c8101c", ink="#ffffff", z=0.0):
        """A casino chip lying flat with a number on it."""
        G = self.G
        G.cyl(r, 0.2, G.lacquer(color), (x, y, z + 0.1), round_=0.04)
        for i in range(8):
            a = math.tau * i / 8
            G.box((r * 0.24, r * 0.14, 0.21), G.ivory(), (x + r * 0.9 * math.cos(a), y + r * 0.9 * math.sin(a), z + 0.1), (0, 0, math.degrees(a) + 90), round_=0.02)
        G.cyl(r * 0.64, 0.02, G.ivory() if not label else G.lacquer(_shade(color, 0.7)), (x, y, z + 0.21), round_=0)
        if label:
            G.text(label, r * 1.15, G.lacquer(ink, 0.3), (x, y, z + 0.235), depth=0.015)

    def chips(self, x, y, n, color="#1650c8", r=0.55):
        for i in range(n):
            self.token("", x + self.rnd.uniform(-0.04, 0.04), y + self.rnd.uniform(-0.04, 0.04), r, color, z=0.2 * i)

    def arrow(self, a, b, r=0.16, color="#22d060", via=()):
        """A thick glowing arrow from a to b, through `via`."""
        G, V = self.G, self.Vector
        m = G.mat(color, 0.2, coat=1.0, emit=0.45)
        pts = [a, *via, b]
        way = (V(b) - V(pts[-2])).normalized()
        G.tube([a, *via, tuple(V(b) - way * r * 3.6)], r, m, smooth=bool(via))
        head = G.cyl(r * 2.6, r * 4.4, m, tuple(V(b) - way * r * 2.1), verts=40, round_=0, r2=0.001)
        head.rotation_mode = "QUATERNION"
        head.rotation_quaternion = way.to_track_quat("Z", "Y")

    def bar(self, a, b, r=0.08, m=None):
        return self.G.tube([a, b], r, m or self.G.gold(0.2), smooth=False)

    def mark(self, x, y, r, color="#ffd34a", strength=2.2, z=0.04):
        """A lit ring on the felt around a piece the rule picks out."""
        self.G.ring(r, 0.07, self.glow_mat(color, strength), (x, y, z))

    def line(self, x1, x2, y, color="#ffd34a", strength=1.8, z=0.05):
        self.G.tube([(x1, y, z), (x2, y, z)], 0.09, self.glow_mat(color, strength), smooth=False)

    def crown(self, x, y, z, s=1.0, lean=-8.0):
        G = self.G
        holder = G.link(self.bpy.data.objects.new("crown", None))
        gold = G.gold(0.16)
        G.lathe([(0.82, 0.0), (0.9, 0.0), (0.93, 0.42), (0.84, 0.42), (0.82, 0.0)], gold).parent = holder
        stones = (G.lacquer("#e0142a", 0.03), G.lacquer("#1466e0", 0.03))
        for i in range(8):
            a = math.tau * i / 8 + math.pi / 8 * 0
            c, sn = math.cos(a - math.pi / 2), math.sin(a - math.pi / 2)
            spike = G.cyl(0.26, 0.66, gold, (0.86 * c, 0.86 * sn, 0.72), verts=4, round_=0.02, r2=0.02)
            spike.parent = holder
            G.sphere(0.1, gold, (0.86 * c, 0.86 * sn, 1.1)).parent = holder
            G.sphere(0.12, stones[i % 2], (0.93 * c, 0.93 * sn, 0.22)).parent = holder
        holder.location = (x, y, z)
        holder.rotation_euler = (math.radians(lean), 0, 0)
        holder.scale = (s,) * 3
        return holder

    def star(self, x, y, z, r=0.6, color="#ffd34a", strength=0.6):
        G = self.G
        G.prism(G.star_points(r, r * 0.45), r * 0.28, G.mat(color, 0.2, metal=1.0, emit=strength), (x, y, z), (78, 0, 0), round_=r * 0.07)

    def magnifier(self, x, y, z, r=1.0, handle=(1.0, -1.0), lean=55.0):
        """A reading glass held over a piece: a brass ring (no lens, so nothing blurs the piece) and a wooden handle."""
        G, V = self.G, self.Vector
        holder = G.link(self.bpy.data.objects.new("glass", None))
        G.ring(r, r * 0.1, G.gold(0.16)).parent = holder
        d = V((handle[0], handle[1], 0)).normalized()
        G.tube([tuple(d * r * 1.02), tuple(d * r * 1.4)], r * 0.11, G.gold(0.16), smooth=False).parent = holder
        G.tube([tuple(d * r * 1.38), tuple(d * r * 2.3)], r * 0.17, G.walnut(), smooth=False).parent = holder
        holder.location = (x, y, z)
        holder.rotation_euler = (math.radians(lean), 0, 0)

    def chain(self, a, b, links=5, r=0.3):
        G, V = self.G, self.Vector
        a, b = V(a), V(b)
        for i in range(links):
            p = a.lerp(b, (i + 0.5) / links)
            o = G.ring(r, r * 0.24, G.gold(0.14), tuple(p), (90 if i % 2 else 0, 0, 0))
            o.scale = (1.25, 1.0, 1.0)

    def steps(self, xs, heights, y=0.6, w=1.7, d=1.8):
        G = self.G
        wood = G.walnut()
        for x, h in zip(xs, heights):
            G.box((w, d, h), wood, (x, y, h / 2), round_=0.07)
            G.box((w + 0.04, d + 0.04, 0.12), G.gold(0.22), (x, y, h + 0.03), round_=0.04)

    def flag(self, x, y, h=3.0, cell=0.34, cols=4, rows=3):
        G = self.G
        G.cyl(0.07, h, G.gold(0.2), (x, y, h / 2), round_=0)
        G.sphere(0.14, G.gold(0.14), (x, y, h + 0.05))
        white, black = G.lacquer("#f6f2ea", 0.3), G.lacquer("#111114", 0.3)
        for c in range(cols):
            for r in range(rows):
                G.box((cell, 0.05, cell), white if (c + r) % 2 == 0 else black,
                      (x + 0.07 + cell * (c + 0.5), y + 0.1 * math.sin(c * 1.6), h - cell * (r + 0.5)), round_=0)

    def mirror(self, x, y, w, h):
        """A standing mirror in a brass frame, facing the camera: it gives back the pieces in front of it."""
        G = self.G
        G.box((w, 0.06, h), G.mat("#eef4fa", 0.015, metal=1.0), (x, y, h / 2 + 0.1), round_=0)
        for sx in (-1, 1):
            G.box((0.18, 0.24, h + 0.3), G.gold(0.18), (x + sx * (w / 2 + 0.08), y, (h + 0.3) / 2), round_=0.07)
        G.box((w + 0.34, 0.24, 0.18), G.gold(0.18), (x, y, h + 0.24), round_=0.07)
        G.box((w + 0.34, 0.3, 0.14), G.gold(0.18), (x, y, 0.07), round_=0.05)

    def balance(self, x, y, drop=0.45, span=2.6, h=2.9):
        """A brass pair of scales, the left pan lower by `drop`; returns where each pan's floor is."""
        G = self.G
        brass = G.gold(0.2)
        G.cyl(0.8, 0.2, G.walnut(), (x, y + 0.5, 0.1), round_=0.05)
        G.cyl(0.11, h, brass, (x, y + 0.5, h / 2), round_=0)
        G.sphere(0.22, brass, (x, y + 0.5, h + 0.05))
        left, right = (x - span, y + 0.5, h - drop), (x + span, y + 0.5, h + drop)
        self.bar(left, right, 0.09, brass)
        floors = []
        for px, _, pz in (left, right):
            floor = pz - 1.75
            G.lathe([(0.0, 0.0), (0.95, 0.0), (1.15, 0.2), (1.08, 0.22), (0.92, 0.08), (0.0, 0.08)], brass, (px, y, floor))
            for a in (90, 215, 325):
                self.bar((px + 1.08 * math.cos(math.radians(a)), y + 1.08 * math.sin(math.radians(a)), floor + 0.2), (px, y + 0.5, pz), 0.022, brass)
            floors.append((px, y, floor + 0.08))
        return floors

    def ticket(self, label, x, y, w=2.3, h=1.3, color="#ffe9a8", ink="#6a1010", z=0.0, lean=-24.0, yaw=0.0):
        """A paper coupon with a punched stub, standing."""
        G = self.G
        holder = G.link(self.bpy.data.objects.new("ticket", None))
        G.box((w, 0.07, h), G.mat(color, 0.55), (0, 0, h / 2), round_=0.02).parent = holder
        for i in range(7):
            G.box((0.04, 0.02, h * 0.07), G.mat(ink, 0.5), (-w * 0.24, -0.045, h * (0.1 + 0.133 * i)), round_=0).parent = holder
        G.text(label, min(h * 0.5, w * 1.0 / max(1, len(label))), G.lacquer(ink, 0.4), (w * 0.13, -0.05, h / 2), (90, 0, 0), depth=0.012).parent = holder
        G.prism(G.star_points(h * 0.19, h * 0.085), 0.03, G.gold(0.2), (-w * 0.37, -0.04, h / 2), (90, 0, 0), round_=0.008).parent = holder
        holder.location = (x, y, z)
        holder.rotation_euler = (math.radians(lean), 0, math.radians(yaw))
        return holder

    def card(self, x, y, suit="heart", rank="A", w=1.8, z=0.0, lean=-20.0, yaw=0.0):
        """A playing card standing: its rank and one large pip."""
        G = self.G
        h = w * 1.4
        holder = G.link(self.bpy.data.objects.new("card", None))
        G.prism(G.rounded_rect(w, h, w * 0.09), 0.07, G.mat("#fbf8f0", 0.35, coat=0.3), (0, 0, h / 2), (90, 0, 0), round_=0.01).parent = holder
        col = G.lacquer("#d0102a" if suit == "heart" else "#15121c", 0.2)
        pts = []
        for i in range(48):
            t = math.tau * i / 48
            px = 16 * math.sin(t) ** 3
            py = 13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)
            pts.append((px * w * 0.019, py * w * 0.019 * (1 if suit == "heart" else -1)))
        G.prism(pts, 0.03, col, (0, -0.075, h * 0.45), (90, 0, 0), round_=0.006).parent = holder
        if suit != "heart":
            G.prism([(-w * 0.03, 0), (w * 0.03, 0), (w * 0.09, -w * 0.24), (-w * 0.09, -w * 0.24)], 0.03, col, (0, -0.075, h * 0.4), (90, 0, 0), round_=0).parent = holder
        G.text(rank, w * 0.26, col, (-w * 0.3, -0.085, h * 0.84), (90, 0, 0), depth=0.01).parent = holder
        holder.location = (x, y, z)
        holder.rotation_euler = (math.radians(lean), 0, math.radians(yaw))
        return holder

    def clear_glass(self, tint="#e8f4ff"):
        """Thin glass without refraction: see-through in the middle, a sheen toward its edges. Real transmission is too noisy at these samples."""
        m = self.bpy.data.materials.new("clear")
        m.use_nodes = True
        nt = m.node_tree
        nt.nodes.remove(nt.nodes["Principled BSDF"])
        through = nt.nodes.new("ShaderNodeBsdfTransparent")
        shine = nt.nodes.new("ShaderNodeBsdfGlossy")
        shine.inputs["Color"].default_value = self.G.lin(tint)
        shine.inputs["Roughness"].default_value = 0.05
        weight = nt.nodes.new("ShaderNodeLayerWeight")
        weight.inputs["Blend"].default_value = 0.22
        mix = nt.nodes.new("ShaderNodeMixShader")
        nt.links.new(weight.outputs["Facing"], mix.inputs["Fac"])
        nt.links.new(through.outputs[0], mix.inputs[1])
        nt.links.new(shine.outputs[0], mix.inputs[2])
        nt.links.new(mix.outputs[0], nt.nodes["Material Output"].inputs["Surface"])
        return m

    def nope(self, x, y, z, r=0.75):
        """The red "not this" ring and slash, facing the camera."""
        G = self.G
        red = G.mat("#f01830", 0.2, coat=1.0, emit=0.55)
        G.ring(r, r * 0.13, red, (x, y, z), (58, 0, 0))
        d = r * 0.7
        self.bar((x - d, y - d * 0.5, z - d * 0.82), (x + d, y + d * 0.5, z + d * 0.82), r * 0.12, red)

    def trail(self, points, r=0.09, color="#ffc040", strength=1.3):
        """A streak of light behind a piece in the air."""
        G = self.G
        m = self.glow_mat(color, strength)
        nt = m.node_tree
        em = nt.nodes["Material Output"].inputs["Surface"].links[0].from_node
        through, mix = nt.nodes.new("ShaderNodeBsdfTransparent"), nt.nodes.new("ShaderNodeMixShader")
        mix.inputs["Fac"].default_value = 0.4  # a streak of light, not a rod
        nt.links.new(through.outputs[0], mix.inputs[1])
        nt.links.new(em.outputs[0], mix.inputs[2])
        nt.links.new(mix.outputs[0], nt.nodes["Material Output"].inputs["Surface"])
        o = G.tube(points, r, m)
        o.data.use_fill_caps = True
        sp = o.data.splines[0].bezier_points
        for i, p in enumerate(sp):
            p.radius = 0.05 + 0.95 * i / max(1, len(sp) - 1)


def render(scenes, keys, out, samples):
    bpy = __import__("bpy")
    kit = Kit(samples)
    kit.G.bpy = bpy
    os.makedirs(out, exist_ok=True)
    for key in keys:
        start = time.time()
        felt, build = scenes[key]
        kit.stage(felt, list(scenes).index(key) + 11)
        build(kit)
        bpy.context.scene.render.filepath = os.path.join(out, key + ".png")
        bpy.ops.render.render(write_still=True)
        print("RENDERED", key, round(time.time() - start), flush=True)


def main(scenes, folder, manifest):
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:]
    keys = [k for k in _opt(argv, "--only", ",".join(scenes)).split(",") if k]
    if "--finish" in argv:
        finish(_opt(argv, "--finish", "."), keys, folder, _opt(argv, "--sheet", None))
    elif "--record" in argv:
        record(list(scenes), folder, manifest)
    else:
        render(scenes, keys, _opt(argv, "--out", "/tmp/table-scenes"), int(_opt(argv, "--samples", "24")))
