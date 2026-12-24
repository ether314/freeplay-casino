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
