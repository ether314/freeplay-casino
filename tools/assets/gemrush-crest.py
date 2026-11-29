# Gem Rush big-win crest (art lane, video target 1, 2026-11-29): an original winged emblem for the MEGA / SUPERB card.
# A faceted ruby set in a gold ring, with nine white lacquer feathers on each side. It is not the emblem of any other game.
# Rendered with the shared studio (tools/assets/studio.py), so its gold, lacquer and gem match the reel symbols.
#
# Run from the repo root (Blender 4.0 with bpy):
#   blender -b --python tools/assets/gemrush-crest.py -- assets/machine/crest-gem.png
#   SAMPLES=128 blender -b --python ... -- <preview.png>      (a quick preview; the studio reads SAMPLES)
# The sprite is 384 x 384 (studio.FINAL), transparent. The WebP copy is written by the art notes' step (quality 95, method 6).
# Deterministic: fixed positions, no random numbers.
import math
import os
import sys

import bpy

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__))))
import studio  # noqa: E402

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
OUT = argv[0] if argv else os.path.join(studio.ASSETS, "machine", "crest-gem.png")

studio.reset()

objs = []


def add(kind, **kw):
    if kind == "torus":
        bpy.ops.mesh.primitive_torus_add(major_radius=kw["major"], minor_radius=kw["minor"], location=kw["loc"])
    elif kind == "ico":
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=kw["r"], location=kw["loc"])
    elif kind == "ellipsoid":
        bpy.ops.mesh.primitive_uv_sphere_add(segments=18, ring_count=10, radius=1.0, location=kw["loc"])
    o = bpy.context.active_object
    if "scale" in kw:
        o.scale = kw["scale"]
    if "rot" in kw:
        o.rotation_euler = kw["rot"]
    bpy.ops.object.shade_flat() if kind == "ico" else bpy.ops.object.shade_smooth()
    objs.append(o)
    return o


gold = studio.gold("CrestGold")
ruby = studio.gem("CrestRuby", (0.72, 0.02, 0.06))
feather = studio.lacquer("CrestFeather", (0.93, 0.95, 1.0))

# the gold ring that holds the stone, and a gold cup under it
ring = add("torus", major=0.5, minor=0.09, loc=(0.0, 0.0, -0.12))
ring.data.materials.append(gold)
ring.scale = (1.0, 1.0, 0.82)
cup = add("ellipsoid", loc=(0.0, 0.0, -0.34), scale=(0.42, 0.42, 0.14))
cup.data.materials.append(gold)

# the ruby: a small faceted stone set in the ring
stone = add("ico", r=0.27, loc=(0.0, 0.0, 0.10))
stone.scale = (1.0, 1.0, 0.86)
stone.data.materials.append(ruby)

# the wings: nine feathers on each side, standing in the picture plane (XZ, facing the camera) so they read face-on:
# the base sits on an arc at the ring's side and the feather fans out from horizontal (low) to near vertical (high)
from mathutils import Matrix, Vector  # noqa: E402

FEATHERS = 9
for side in (1, -1):
    for i in range(FEATHERS):
        t = i / (FEATHERS - 1)
        base_ang = math.radians(12 + 70 * t)
        base = Vector((side * 0.36 * math.cos(base_ang), 0.0, -0.05 + 0.36 * math.sin(base_ang)))
        dir_ang = math.radians(10 + 75 * t)
        d = Vector((side * math.cos(dir_ang), 0.0, math.sin(dir_ang))).normalized()
        length = 0.56 - 0.2 * t
        centre = base + d * (length * 0.5)
        f = add("ellipsoid", loc=tuple(centre), scale=(0.10, length * 0.5, 0.03))
        # local Y (the long axis) along the feather's direction, local Z (the thin axis) along the world Y, so the vane faces the camera
        y_axis = d
        z_axis = Vector((0.0, 1.0, 0.0))
        x_axis = y_axis.cross(z_axis).normalized()
        f.rotation_mode = 'QUATERNION'
        f.rotation_quaternion = Matrix((x_axis, y_axis, z_axis)).transposed().to_quaternion()
        f.data.materials.append(feather)

studio.normalise_and_frame(objs, size=2.3, eye=(0.0, -4.4, 1.7))
studio.render(OUT)
