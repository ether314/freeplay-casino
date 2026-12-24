# Pieces shared by the lobby scenes (tools/assets/lobby_scenes_*.py). G is tools/assets/game-covers.py, loaded inside Blender.
import math


def pad(G, w, d, felt, z=0.0):
    """A felt table pad with a brass edge; its top is at z + 0.2."""
    r = min(w, d) * 0.22
    G.prism(G.rounded_rect(w, d, r), 0.2, G.textured(G.mat(felt, 0.9, spec=0.1), 40, 0.25), (0, 0, z), round_=0.05)
    G.tube([(x, y, z + 0.2) for x, y in G.rounded_rect(w, d, r)], 0.07, G.brass(), cyclic=True, smooth=False)


def pips(G):
    return G.lacquer("#141418", 0.2)


def show_die(G, value, size, loc, yaw=0.0, body=None, spot=None, tilt=52):
    """A die tipped toward the camera, so that `value` (its top) is the face that reads."""
    holder = G.die(value, size, body or G.ivory(), spot or pips(G), loc, 0.0)
    holder.rotation_euler = (math.radians(tilt), 0, math.radians(yaw))
    return holder


def rod(G, a, b, r, m):
    """A straight round bar from a to b."""
    return G.tube([a, b], r, m, smooth=False)


def cone(G, at, toward, r, length, m):
    """A cone whose point faces `toward`, its middle at `at`."""
    from mathutils import Vector

    o = G.cyl(r, length, m, at, verts=40, round_=0, r2=0.001)
    o.rotation_mode = "QUATERNION"
    o.rotation_quaternion = Vector(toward).normalized().to_track_quat("Z", "Y")
    return o


def arrow(G, a, b, r, m, via=()):
    """A bar from a to b (through `via`), ending in a head at b."""
    from mathutils import Vector

    pts = [a, *via, b]
    way = (Vector(b) - Vector(pts[-2])).normalized()
    neck = tuple(Vector(b) - way * r * 3.4)
    G.tube([a, *via, neck], r, m, smooth=bool(via))
    cone(G, tuple(Vector(b) - way * r * 2.0), tuple(way), r * 2.6, r * 4.4, m)


def tile(G, label, loc, w, h, color, ink="#241406", rot=(0, 0, 0), thick=0.3, size=None):
    """An upright number tile facing the camera (-y), its middle at loc; `rot` (degrees) turns the tile and its number together."""
    holder = G.link(G.bpy.data.objects.new("tile", None))
    G.box((w, thick, h), G.lacquer(color, 0.12), (0, 0, 0), round_=min(w, h) * 0.12).parent = holder
    G.text(str(label), size or min(w, h) * 0.72, G.lacquer(ink, 0.3), (0, -thick / 2 - 0.012, 0), (90, 0, 0), depth=0.03).parent = holder
    holder.location = loc
    holder.rotation_euler = tuple(math.radians(v) for v in rot)
    return holder


def slab(G, label, loc, w, color, ink="#241406", thick=0.3, size=None, dy=0.0):
    """A number tile lying flat, its middle at loc, the number on top (moved `dy` toward the back)."""
    x, y, z = loc
    G.box((w, w, thick), G.lacquer(color, 0.12), loc, round_=w * 0.1)
    G.text(str(label), size or w * 0.66, G.lacquer(ink, 0.3), (x, y + dy, z + thick / 2 + 0.012), depth=0.03)


def outline(kind, s):
    """A flat symbol about s wide, as (x, y) points for G.prism."""
    if kind == "square":
        return [(-s * 0.4, -s * 0.4), (s * 0.4, -s * 0.4), (s * 0.4, s * 0.4), (-s * 0.4, s * 0.4)]
    if kind == "triangle":
        return [(-s * 0.52, -s * 0.38), (s * 0.52, -s * 0.38), (0, s * 0.52)]
    if kind == "diamond":
        return [(0, -s * 0.55), (s * 0.42, 0), (0, s * 0.55), (-s * 0.42, 0)]
    if kind == "heart":  # the classic heart curve, 34 units wide
        return [(s / 34 * 16 * math.sin(t) ** 3, s / 34 * (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)))
                for t in (2 * math.pi * i / 48 for i in range(48))]
    return [(s / 2 * math.cos(2 * math.pi * i / 36), s / 2 * math.sin(2 * math.pi * i / 36)) for i in range(36)]  # circle


def mark(G, kind, loc, s, m, depth=0.08):
    """A raised symbol facing the camera, its back at loc."""
    if kind == "star":
        return G.prism(G.star_points(s * 0.56, s * 0.25), depth, m, loc, (90, 0, 0), round_=0.02)
    return G.prism(outline(kind, s), depth, m, loc, (90, 0, 0), round_=0.02)


def block(G, loc, w, h, color, kind=None, label=None, ink="#1a1020", thick=0.5):
    """An upright lacquered block facing the camera, its middle at loc, wearing a symbol (above the label when it has one)."""
    x, y, z = loc
    G.box((w, thick, h), G.lacquer(color, 0.12), loc, round_=min(w, h) * 0.13)
    m = G.lacquer(ink, 0.3)
    if kind:
        mark(G, kind, (x, y - thick / 2, z + (h * 0.2 if label is not None else 0)), min(w, h) * (0.42 if label is not None else 0.62), m)
    if label is not None:
        G.text(str(label), min(w, h) * (0.5 if kind else 0.62), m, (x, y - thick / 2 - 0.012, z - (h * 0.2 if kind else 0)), (90, 0, 0), depth=0.03)


def ball(G, loc, r, color, label=None, ink="#141418"):
    """A glossy ball, with a white badge and its number on the side toward the camera."""
    x, y, z = loc
    G.sphere(r, G.lacquer(color, 0.06), loc)
    if label is not None:
        G.cyl(r * 0.64, r * 0.14, G.lacquer("#fffaf0", 0.2), (x, y - r * 0.91, z), (90, 0, 0), round_=r * 0.03)
        G.text(str(label), r * (0.95 if len(str(label)) < 2 else 0.78), G.lacquer(ink, 0.3), (x, y - r * 0.99, z), (90, 0, 0), depth=0.02)


def pawn(G, color, loc, k=1.0, tilt=0.0, label=None):
    """A turned wooden figure standing at loc (about 1.9 * k tall), leaning `tilt` degrees to the right."""
    m = G.lacquer(color, 0.14)
    holder = G.link(G.bpy.data.objects.new("pawn", None))
    G.lathe([(0.0, 0.0), (0.52, 0.0), (0.54, 0.12), (0.42, 0.28), (0.2, 0.95), (0.34, 1.05), (0.16, 1.16), (0.0, 1.16)], m, (0, 0, 0)).parent = holder
    G.sphere(0.37, m, (0, 0, 1.45)).parent = holder
    if label is not None:
        G.text(str(label), 0.44, G.lacquer("#fffaf0", 0.2), (0, -0.48, 0.34), (90, 0, 0), depth=0.04).parent = holder
    holder.location = loc
    holder.scale = (k, k, k)
    holder.rotation_euler = (0, math.radians(tilt), 0)
    return holder


def smooth_path(points, per=14):
    """A Catmull-Rom curve through the points."""
    from mathutils import Vector

    p = [Vector(v) for v in points]
    p = [p[0] * 2 - p[1], *p, p[-1] * 2 - p[-2]]
    out = []
    for a, b, c, d in zip(p, p[1:], p[2:], p[3:]):
        for i in range(per):
            t = i / per
            out.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - 3 * c + d - a) * t ** 3))
    out.append(p[-2])
    return out


def rope(G, points, r, color="#d8a860", color2="#a87838", turn=1.1):
    """Two strands twisted along the curve through `points`, `turn` units of length to each twist."""
    from mathutils import Vector

    path = smooth_path(points, 24)
    mats = (G.textured(G.mat(color, 0.7), 30, 0.3), G.textured(G.mat(color2, 0.7), 30, 0.3))
    for k, m in enumerate(mats):
        far, pts = 0.0, []
        for i, p in enumerate(path):
            way = (path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)]).normalized()
            u = way.orthogonal() if abs(way.y) > 0.99 else way.cross(Vector((0, 1, 0))).normalized()
            v = way.cross(u)
            if i:
                far += (p - path[i - 1]).length
            a = 2 * math.pi * far / turn + k * math.pi
            pts.append(tuple(p + (u * math.cos(a) + v * math.sin(a)) * r * 0.52))
        G.tube(pts, r * 0.62, m, smooth=False)
