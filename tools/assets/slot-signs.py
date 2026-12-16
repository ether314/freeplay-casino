# Title signs for the nine small slots, one per world: a backing plate and the game's name in extruded letters of the world's own material
# (red enamel and gold bulbs, neon tubes, gilt on claret, painted planks, titanium and blue light, coral and pearl, gold and jade,
# rose porcelain, hot iron). The art lane, 2026-12-14, the owner's "same visual quality as the candy game" and "diversity is key".
#
#   blender -b --python tools/assets/slot-signs.py -- <out dir> --fonts <dir with LilitaOne.ttf and Cinzel700.ttf> [--only vegas,neon] [--samples 128]
#
# The two web faces are OFL (assets/fonts/*.woff2); Blender reads TTF, so unpack them once:
#   python3 -c "from fontTools.ttLib import TTFont; f = TTFont('assets/fonts/lilita-one.woff2'); f.flavor = None; f.save('<dir>/LilitaOne.ttf')"
#   (and the same for cinzel-700.woff2 -> Cinzel700.ttf). The other faces are the system's (URW and Nimbus, DejaVu, Inter).
# The finisher is tools/assets/slot-signs-finish.py (900 px wide renders -> 600 px webp, assets/slotscenes/sign-<world>.webp).
import importlib.util
import math
import os
import random

import bmesh  # noqa: F401  (kept so the module loads the same way as its siblings)
import bpy

HERE = os.path.dirname(os.path.abspath(__file__))


def load(name, file):
    spec = importlib.util.spec_from_file_location(name, os.path.join(HERE, file))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


SY = load('slot_syms', 'slot-syms.py')
F = SY.F
S = F.S
K = F.K
mat, glow = S.mat, S.glow
F.H = 150.0            # half the picture's width, in CSS px (the sign is 300 px wide)
F.SCALE = 3
F.RES = int(2 * F.H * F.SCALE)
HH = 36.0              # half its height
FONTS = F.arg('--fonts', '')
SYS = {
    'inter': '/usr/share/fonts/opentype/inter/Inter-SemiBold.otf',
    'interb': '/usr/share/fonts/opentype/inter/Inter-Bold.otf',
    'serifb': '/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf',
    'bookman': '/usr/share/fonts/opentype/urw-base35/URWBookman-Demi.otf',
    'palatino': '/usr/share/fonts/opentype/urw-base35/P052-Bold.otf',
    'timesb': '/usr/share/fonts/truetype/liberation/LiberationSerif-Bold.ttf',
    'narrow': '/usr/share/fonts/opentype/urw-base35/NimbusSansNarrow-Bold.otf',
}


def font(key):
    if key == 'lilita':
        path = os.path.join(FONTS, 'LilitaOne.ttf')
    elif key == 'cinzel':
        path = os.path.join(FONTS, 'Cinzel700.ttf')
    else:
        path = SYS[key]
    if not os.path.exists(path):
        raise SystemExit(f'font missing: {path} (see the top of this file)')
    return bpy.data.fonts.load(path)


# ---------------------------------------------------------------------------------------------
# pieces
# ---------------------------------------------------------------------------------------------
def lettering(body, fkey, m, max_w=236.0, max_h=38.0, depth=6.0, bevel=1.4, dy=0.0, dz=0.0, y0=-3.6, tube=None):
    """The name as extruded letters (or, with `tube`, as a glass tube along each outline), fitted into max_w by max_h px."""
    cu = bpy.data.curves.new('Name', 'FONT')
    cu.body = body
    cu.font = font(fkey)
    cu.align_x = 'CENTER'
    cu.align_y = 'CENTER'
    cu.size = 1.0
    cu.space_character = 1.05
    ob = bpy.data.objects.new('Name', cu)
    bpy.context.scene.collection.objects.link(ob)
    ob.rotation_euler = (math.pi / 2, 0, 0)
    bpy.context.view_layer.update()
    w, h = ob.dimensions.x, ob.dimensions.z
    s = min(max_w * K / w, max_h * K / max(h, 1e-6))
    cu.size = s
    if tube:
        cu.extrude = 0.0
        cu.bevel_depth = tube * K
        cu.bevel_resolution = 5
        cu.fill_mode = 'NONE'
    else:
        cu.extrude = depth * K
        cu.bevel_depth = bevel * K
        cu.bevel_resolution = 3
    ob.location = (0, (y0 - (0 if tube else depth)) * K + dy * K, dz * K)
    cu.materials.append(m)
    bpy.context.view_layer.update()
    return ob


def plate(m, rim_m, w=288.0, h=66.0, d=8.0, rim=4.0, bevel=2.2):
    F.bar(rim_m, 0, d * 0.5 - 1.0, 0, w + 2 * rim, d + 1.6, h + 2 * rim, bevel=bevel + 1.0)
    F.bar(m, 0, 0.0, 0, w, d, h, bevel=bevel)


def rrect(w, h, r, y, n=10):
    pts = []
    for cx, cz, a0 in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
        for i in range(n + 1):
            a = math.radians(a0 + 90.0 * i / n)
            pts.append((cx + r * math.cos(a), y, cz + r * math.sin(a)))
    pts.append(pts[0])
    return pts


def studs(m, xs, zs, r=2.2, y=-5.0):
    for x in xs:
        for z in zs:
            F.ball(m, x, y, z, r, r, r * 0.6, seg=16, ring=8)


def sign_vegas():
    red = mat('Enamel', '#a80f18', rough=0.2, coat=1.0, spec=0.6)
    gold = mat('Brass', '#e8b830', rough=0.2, metal=1.0)
    plate(red, gold)
    lit = glow('Lit', '#ffd773', 16.0)
    off = mat('OffBulb', '#f2e6c4', rough=0.06, coat=1.0, emit=0.06, spec=0.8)
    for j, x in enumerate(range(-126, 127, 18)):
        for z in (-27.5, 27.5):
            F.cyl(gold, x, -6.2, z, 3.8, 2.0, 3.4, seg=20)
            F.ball(lit if (j % 2 == 0) == (z > 0) else off, x, -7.0, z, 3.0, 3.0, 2.8, seg=20, ring=12)
    lettering('TRIPLE SEVEN', 'lilita', gold, max_w=230, max_h=34, depth=6.5, bevel=1.5)


def sign_neon():
    ink = mat('Ink', '#07071c', rough=0.3, coat=1.0)
    chrome = mat('Chrome', '#cfd6e6', rough=0.14, metal=1.0)
    plate(ink, chrome, rim=3.0)
    F.tube(neon('Frame', '#ff3cd8', 3.4), rrect(276, 54, 12, -5.0), 1.6)
    lettering('NUDGE REELS', 'inter', neon('Cyan', '#00e5ff', 3.6), max_w=222, max_h=30, tube=1.7, y0=-5.0)
    F.tube(neon('Under', '#ff3cd8', 3.4), [(-62, -5.0, -19.5), (62, -5.0, -19.5)], 1.2)


def neon(name, color, strength):
    return F.neon_mat(name, color, strength)


def sign_royal():
    claret = SY.gloss('#7a1634', 0.22, 1.0, sheen=0.6)
    gold = SY.metal('#dca52a', 0.2)
    plate(claret, gold, rim=4.5)
    studs(gold, (-131, 131), (-25, 25), 2.6)
    F.tube(gold, rrect(262, 50, 8, -4.6), 0.9)
    lettering('CROWN WILD', 'timesb', gold, max_w=206, max_h=34, depth=5.0, bevel=0.9)
    for x in (-144, 144):
        F.ball(SY.jewel('#e0183c'), x, -6.0, 0, 5.0, 4.0, 7.0, seg=24, ring=14)


def sign_saloon():
    wood = F.wood_mat('Plank', '#7a4a22', '#5a3418', '#9a6a38')
    iron = SY.metal('#3a3a40', 0.5, 0.4)
    plate(wood, iron, rim=3.0, bevel=1.4)
    for x in (-108, 108):
        F.bar(iron, x, -4.4, 0, 6.0, 1.4, 66.0, bevel=0.5)
        studs(iron, (x,), (-24, 24), 2.4, -5.6)
    paint = SY.gloss('#f0e2bc', 0.55, 0.15)
    lettering('BELL BONUS', 'serifb', paint, max_w=196, max_h=34, depth=3.2, bevel=0.8, y0=-3.8)


def sign_cosmos():
    glass = SY.gloss('#0a1034', 0.08, 1.0)
    ti = SY.metal('#aab6d8', 0.18)
    plate(glass, ti, rim=3.4)
    rnd = random.Random(21)
    for _ in range(26):
        x, z = rnd.uniform(-136, 136), rnd.uniform(-28, 28)
        r = rnd.uniform(0.7, 1.8)
        F.ball(glow('Star', '#9ad1ff', 6.0), x, -4.4, z, r, r, r, seg=10, ring=6)
    lettering('STAR DOUBLE', 'interb', SY.metal('#f2f6ff', 0.14), max_w=224, max_h=32, depth=5.0, bevel=1.1)
    F.tube(neon('Under', '#6aa8ff', 3.2), [(-96, -5.0, -24.5), (96, -5.0, -24.5)], 1.0)


def sign_deepsea():
    teal = SY.gloss('#06505e', 0.1, 1.0)
    pearl = SY.gloss('#fff6ee', 0.15, 1.0, sheen=1.0)
    plate(teal, pearl, rim=3.6, bevel=2.8)
    rnd = random.Random(9)
    for _ in range(16):
        x, z = rnd.choice((-1, 1)) * rnd.uniform(110, 140), rnd.uniform(-28, 28)
        r = rnd.uniform(1.6, 4.2)
        F.ball(pearl, x, -5.4, z, r, r, r, seg=16, ring=10)
    lettering('TWIN REELS', 'lilita', SY.rough_stuff('#ff6a55', 0.5, 0.35, 22.0), max_w=212, max_h=34, depth=6.0, bevel=1.6)


def sign_emerald():
    jade = SY.gloss('#0f5a36', 0.12, 1.0)
    gold = SY.metal('#e8c23a', 0.2)
    plate(jade, gold, rim=4.0)
    F.tube(gold, rrect(264, 52, 10, -4.6), 0.9)
    lettering('LUCKY FIVE', 'bookman', gold, max_w=214, max_h=33, depth=5.6, bevel=1.2)
    for x in (-143, 143):
        F.ball(SY.jewel('#25d27a'), x, -6.0, 0, 5.0, 4.0, 7.0, seg=24, ring=14)


def sign_blossom():
    pink = SY.gloss('#ee5f8c', 0.06, 1.0, 0.8)
    rose = SY.metal('#e3a08c', 0.2)
    plate(pink, rose, rim=3.6, bevel=3.0)
    rnd = random.Random(5)
    petal = SY.gloss('#ffd7e4', 0.3, 0.6)
    for _ in range(14):
        x, z = rnd.choice((-1, 1)) * rnd.uniform(112, 140), rnd.uniform(-28, 28)
        F.ball(petal, x, -5.4, z, rnd.uniform(3, 5), 1.6, rnd.uniform(2, 3.4), rot=(0, rnd.uniform(0, 180), 0), seg=14, ring=8)
    lettering('CHERRY SCATTER', 'palatino', SY.gloss('#fff3f6', 0.1, 1.0, 0.8), max_w=222, max_h=30, depth=5.0, bevel=1.2)


def sign_forge():
    iron = SY.metal('#2c2c34', 0.5, 0.4)
    edge = SY.metal('#5a5a66', 0.4, 0.3)
    plate(iron, edge, rim=4.0, bevel=1.8)
    studs(edge, (-130, 130), (-24, 24), 2.8, -5.0)
    studs(edge, (-130, 130), (0,), 2.8, -5.0)
    lettering('CLUSTER POP', 'narrow', glow('Hot', '#ff7a14', 2.4), max_w=214, max_h=34, depth=5.5, bevel=1.4)
    F.bar(glow('Ember', '#ff7a1a', 4.0), 0, -4.6, -24.5, 150, 1.2, 1.6, bevel=0.4)


def sign_boost():
    """The small plaque a Boost route hangs on its world's sign: red enamel, a gold rim and lit bulbs, BOOST in gold."""
    red = mat('Enamel', '#c4121c', rough=0.2, coat=1.0, spec=0.6)
    gold = mat('Brass', '#e8b830', rough=0.2, metal=1.0)
    plate(red, gold, w=88.0, h=30.0, rim=3.0, bevel=1.8)
    lit = glow('Lit', '#ffd773', 16.0)
    for x in (-38, 38):
        F.ball(lit, x, -5.6, 0, 2.6, 2.6, 2.4, seg=16, ring=10)
    lettering('BOOST', 'lilita', gold, max_w=62, max_h=19, depth=3.4, bevel=0.9, y0=-3.6)


SIGNS = {'boost': sign_boost, 'vegas': sign_vegas, 'neon': sign_neon, 'royal': sign_royal, 'saloon': sign_saloon, 'cosmos': sign_cosmos, 'deepsea': sign_deepsea,
         'emerald': sign_emerald, 'blossom': sign_blossom, 'forge': sign_forge}


if __name__ == '__main__':
    os.makedirs(F.OUT, exist_ok=True)
    DIMS = {'boost': (50.0, 20.0)}   # half width and half height, in CSS px; every other sign is 300 by 72
    for key in (F.ONLY or list(SIGNS)):
        F.H, hh = DIMS.get(key, (150.0, HH))
        F.RES = int(2 * F.H * F.SCALE)
        sc = F.setup()
        sc.render.resolution_y = int(2 * hh * F.SCALE)
        SIGNS[key]()
        sc.render.filepath = os.path.join(F.OUT, key + '.png')
        bpy.ops.render.render(write_still=True)
        print('rendered', key)
