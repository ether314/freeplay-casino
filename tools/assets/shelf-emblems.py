# The small emblems beside the lobby's shelf titles (css/theme.css, .shelf-title::before): one original enamel piece per shelf, a gold rim
# around an enamel face in the shelf's colour, lit from the upper left.
#
#   python3 tools/assets/shelf-emblems.py [--only new,dice]      (writes assets/ui/shelf-<id>.webp, 96 px square with alpha)
#
# A small signed-distance ray marcher in NumPy rather than a Blender scene: it needs only NumPy and Pillow, takes a few seconds for all
# seven, and gives the same pixels on every run. Each is rendered at four times its size and shrunk. The page draws them at 32 px at most,
# so 96 px covers a 3x screen.
import os
import sys

import numpy as np
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
OUT = os.path.join(ROOT, "assets", "ui")
SIZE = 96
SS = 4


def rgb(h):
    return np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)])


GOLD = rgb("f2b92e")
IVORY = rgb("fff6e0")
INK = rgb("2a1650")


# ---- 2D shapes (x, y arrays; negative inside)
def circle(x, y, cx, cy, r):
    return np.hypot(x - cx, y - cy) - r


def polygon(x, y, pts):
    d = np.full(x.shape, np.inf)
    inside = np.zeros(x.shape, bool)
    for i in range(len(pts)):
        ax, ay = pts[i]
        bx, by = pts[i - 1]
        ex, ey = bx - ax, by - ay
        wx, wy = x - ax, y - ay
        t = np.clip((wx * ex + wy * ey) / (ex * ex + ey * ey), 0, 1)
        d = np.minimum(d, np.hypot(wx - ex * t, wy - ey * t))
        cross = ex * wy - ey * wx
        c1, c2, c3 = y >= ay, y < by, cross > 0
        inside ^= (c1 & c2 & c3) | (~c1 & ~c2 & ~c3)
    return np.where(inside, -d, d)


def heart(x, y):
    """A heart about 1.7 wide, point down, centred on the origin."""
    x = np.abs(x) / 1.45
    y = y / 1.45 + 0.55
    upper = np.hypot(x - 0.25, y - 0.75) - np.sqrt(2) / 4
    m = 0.5 * np.maximum(x + y, 0)
    lower = np.sqrt(np.minimum(x ** 2 + (y - 1) ** 2, (x - m) ** 2 + (y - m) ** 2)) * np.sign(x - y)
    return np.where(y + x > 1, upper, lower) * 1.45


def star(x, y):
    pts = []
    for i in range(10):
        a = np.pi / 2 + i * np.pi / 5
        r = 0.98 if i % 2 == 0 else 0.47
        pts.append((r * np.cos(a), r * np.sin(a) - 0.06))
    return polygon(x, y, pts)


def crown(x, y):
    body = polygon(x, y, [(-0.72, -0.55), (-0.88, 0.45), (-0.38, 0.08), (0.0, 0.7), (0.38, 0.08), (0.88, 0.45), (0.72, -0.55)])
    for cx, cy in ((-0.86, 0.48), (0.0, 0.72), (0.86, 0.48)):
        body = np.minimum(body, circle(x, y, cx, cy, 0.13))
    return body


def seven(x, y):
    return polygon(x, y, [(-0.68, 0.82), (0.72, 0.82), (0.72, 0.46), (0.14, -0.84), (-0.36, -0.84), (0.2, 0.4), (-0.68, 0.4)])


def spade(x, y):
    leaf = heart(x, -(y - 0.14))
    stem = polygon(x, y, [(-0.1, -0.1), (0.1, -0.1), (0.34, -0.84), (-0.34, -0.84)])
    return np.minimum(leaf, stem)


def clover(x, y):
    d = np.full(x.shape, np.inf)
    for a in (np.pi / 4, 3 * np.pi / 4, 5 * np.pi / 4, 7 * np.pi / 4):
        # turn so this leaf points along +y, its point at the middle
        u = x * np.sin(a) - y * np.cos(a)
        v = x * np.cos(a) + y * np.sin(a)
        d = np.minimum(d, heart(u / 0.56, (v - 0.54) / 0.56) * 0.56)
    return d


# ---- 3D pieces: each returns (distance, material index)
def extrude(d2, z, half, bevel):
    wx = d2 + bevel
    wz = np.abs(z) - half + bevel
    return np.minimum(np.maximum(wx, wz), 0) + np.hypot(np.maximum(wx, 0), np.maximum(wz, 0)) - bevel


def union(*parts):
    d, m = parts[0]
    for d2, m2 in parts[1:]:
        m = np.where(d2 < d, m2, m)
        d = np.minimum(d, d2)
    return d, m


def pin(shape2d):
    """An enamel pin: the gold body is the shape grown a little, the enamel face sits proud of it inside a gold lip."""
    def scene(x, y, z):
        d2 = shape2d(x, y)
        body = extrude(d2 - 0.08, z, 0.17, 0.09)
        face = extrude(d2 + 0.07, z - 0.13, 0.12, 0.1)
        return union((body, np.zeros(x.shape, int)), (face, np.ones(x.shape, int)))
    return scene


def die(x, y, z):
    # turned so the front, the top and one side show
    cy, sy, cx, sx = np.cos(0.62), np.sin(0.62), np.cos(0.45), -np.sin(0.45)
    x, y, z = x / 1.1, y / 1.1, z / 1.1
    y1, z1 = y * cx - z * sx, y * sx + z * cx
    x2, z2 = x * cy - z1 * sy, x * sy + z1 * cy
    p = np.stack([x2, y1, z2])
    q = np.abs(p) - (0.6 - 0.16)
    box = np.linalg.norm(np.maximum(q, 0), axis=0) + np.minimum(q.max(axis=0), 0) - 0.16
    pips = np.full(x.shape, np.inf)
    o = 0.28
    for axis, side, spots in ((2, 1, [(-o, -o), (0, 0), (o, o)]), (1, 1, [(0, 0)]), (0, 1, [(-o, o), (o, -o)]),
                              (0, -1, [(-o, -o), (o, o)]), (1, -1, [(-o, o), (o, -o)])):
        others = [i for i in range(3) if i != axis]
        for a, b in spots:
            c = [0.0, 0.0, 0.0]
            c[axis], c[others[0]], c[others[1]] = side * 0.6, a, b
            pips = np.minimum(pips, np.sqrt((p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2 + (p[2] - c[2]) ** 2) - 0.14)
    mat = np.where(pips < 0.012, 2, 1)
    return np.maximum(box, -(pips + 0.07)) * 1.1, mat


def joystick(x, y, z):
    base = extrude(polygon(x, y, [(-0.86, -0.82), (0.86, -0.82), (0.7, -0.34), (-0.7, -0.34)]), z, 0.45, 0.14)
    collar = extrude(polygon(x, y, [(-0.34, -0.38), (0.34, -0.38), (0.24, -0.2), (-0.24, -0.2)]), z, 0.26, 0.07)
    t = np.clip((y + 0.3) / 0.62, 0, 1)
    stick = np.sqrt(x ** 2 + (y + 0.3 - 0.62 * t) ** 2 + z ** 2) - 0.13
    ball = np.sqrt(x ** 2 + (y - 0.48) ** 2 + z ** 2) - 0.45
    one = np.ones(x.shape, int)
    return union((base, one), (collar, one * 0), (stick, one * 0), (ball, one * 3))


# id: (scene, materials: 0 gold, 1 the shelf's enamel, 2 ivory, 3 a second colour)
EMBLEMS = {
    "new": (pin(star), "e6327f", "ffffff"),
    "picks": (pin(crown), "d92d55", "ffffff"),
    "slots": (pin(seven), "6a35ff", "ffffff"),
    "table": (pin(spade), "0e9c70", "ffffff"),
    "dice": (die, "1aa7ec", "ffffff"),
    "bonus": (pin(clover), "ff7a3d", "ffffff"),
    "arcade": (joystick, "9a3cf5", "ff4f6d"),
}


def render(scene, enamel, second):
    colours = np.stack([GOLD, rgb(enamel), IVORY, rgb(second)])
    n = SIZE * SS
    half = 1.16
    g = (np.arange(n) + 0.5) / n * 2 * half - half
    sx, sy = np.meshgrid(g, -g)
    sx, sy = sx.ravel(), sy.ravel()
    # an orthographic camera a little above and to the right
    yaw, pitch = 0.22, 0.24
    fwd = np.array([-np.sin(yaw) * np.cos(pitch), -np.sin(pitch), -np.cos(yaw) * np.cos(pitch)])
    right = np.array([np.cos(yaw), 0, -np.sin(yaw)])
    up = np.cross(right, fwd)
    origin = right[:, None] * sx + up[:, None] * sy - fwd[:, None] * 4

    t = np.zeros(sx.shape)
    hit = np.zeros(sx.shape, bool)
    live = np.arange(sx.size)
    for _ in range(160):
        p = origin[:, live] + fwd[:, None] * t[live]
        d, _m = scene(*p)
        t[live] += d * 0.7
        done = d < 0.0015
        hit[live[done]] = True
        live = live[~done & (t[live] < 8)]
        if not live.size:
            break

    p = origin[:, hit] + fwd[:, None] * t[hit]
    _d, mat = scene(*p)
    e = 0.002
    normal = np.stack([scene(*(p + np.eye(3)[i][:, None] * e))[0] - scene(*(p - np.eye(3)[i][:, None] * e))[0] for i in range(3)])
    normal /= np.linalg.norm(normal, axis=0) + 1e-9

    def unit(v):
        v = np.array(v, float)
        return v / np.linalg.norm(v)

    key, fill = unit([-0.55, 0.7, 0.62]), unit([0.8, -0.1, 0.5])
    occlusion = np.ones(p.shape[1])
    for k, step in enumerate((0.05, 0.11, 0.2)):
        occlusion -= np.maximum(step - scene(*(p + normal * step))[0], 0) * (1.5 / (k + 1))
    occlusion = np.clip(occlusion, 0.35, 1)
    diffuse = 0.55 + 0.52 * np.maximum(key @ normal, 0) + 0.18 * np.maximum(fill @ normal, 0)
    view = -fwd
    bounce = 2 * (normal.T @ view) * normal - view[:, None]
    gloss = np.maximum(key @ bounce, 0)
    base = colours[mat].T
    colour = base * diffuse * occlusion
    metal = mat == 0
    # gold mirrors a bright sky and a warm floor; enamel and ivory keep a white glint
    sky = np.clip(bounce[1] * 0.9 + 0.45, 0, 1)
    colour = np.where(metal, colour * (0.68 + 0.5 * sky) + base * gloss ** 8 * 0.45, colour)
    colour = colour + np.where(metal, 0.55, 0.7) * gloss ** 40
    # a darker edge, so the piece holds its outline on the cream page
    edge = np.clip(np.abs(normal.T @ view) * 2.2, 0, 1)
    colour = colour * edge + INK[:, None] * (1 - edge) * 0.8

    image = np.zeros((n * n, 4))
    image[hit, :3] = np.clip(colour.T, 0, 1)
    image[hit, 3] = 1
    # shrink with the colour weighted by the coverage (the empty pixels are black)
    block = image.reshape(SIZE, SS, SIZE, SS, 4).mean(axis=(1, 3))
    alpha = block[..., 3:]
    block[..., :3] = np.where(alpha > 0, block[..., :3] / np.maximum(alpha, 1e-6), 0)
    return Image.fromarray((np.clip(block, 0, 1) * 255 + 0.5).astype(np.uint8), "RGBA")


def main(argv):
    only = argv[argv.index("--only") + 1].split(",") if "--only" in argv else list(EMBLEMS)
    for name in only:
        path = os.path.join(OUT, "shelf-%s.webp" % name)
        render(*EMBLEMS[name]).save(path, "WEBP", quality=88, method=6)
        print(path, os.path.getsize(path), "bytes")


if __name__ == "__main__":
    main(sys.argv[1:])
