# The walnut dice box round Shut the Box and Yacht, path-traced (art lane, 2026-12-24; the owner: "keep generating hyper realistic blender assets
# for the casino").
#
# Both stages had a flat brown CSS border. This is a crowned walnut wall, seen from straight above, with a brass bead at the cloth and a screwed
# brass plate on each corner. It is cut nine ways by css/diceboxskin.css (`border-image`), so it reuses table-rail.py's sweep, lights and camera:
# the grain repeats exactly with the middle piece, and the felt side is a shadow catcher.
#
#   blender -b --python tools/assets/dice-box.py -- [--samples 96] [--out assets/table]
# Writes dicebox.webp (384 px, slice 96). Blender 4.0 (apt), Cycles on the CPU; needs python3-pil for the WebP.
import importlib.util
import math
import os
import sys

import bpy

# table-rail.py renders its own rails when it is loaded; `--only dicebox` matches neither, so loading it only gives us its parts
if '--' not in sys.argv:
    sys.argv.append('--')
sys.argv += ['--only', 'dicebox']
spec = importlib.util.spec_from_file_location('rail', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'table-rail.py'))
rail = importlib.util.module_from_spec(spec)
spec.loader.exec_module(rail)

rail.SIZE, rail.SLICE, rail.MIDDLE = 384, 96, 192
rail.INSET, rail.OUTER = 2.0, 80.0
WALL = 76  # how far the box reaches in from its outer edge, in picture pixels


def walnut():
    m, nt, b = rail.material('walnut', rail.rgb('#4a2a15'), 0.36, coat=1.0, coat_rough=0.05)
    grain = rail.noise(nt, rail.coords_node(nt, (0.45, 0.45, 8.0)), 2.6, 4.0, 0.55)
    nt.links.new(rail.ramp(nt, grain, [(0.30, rail.rgb('#24120a')), (0.44, rail.rgb('#6b3d1d')), (0.52, rail.rgb('#3b2010')),
                                       (0.60, rail.rgb('#8f5a2c')), (0.72, rail.rgb('#41220f'))]), b.inputs['Base Color'])
    rail.bump(nt, b, rail.noise(nt, rail.coords_node(nt, (2.0, 2.0, 24.0)), 6.0), 0.08, 0.004)
    return m


def profile(t, s):
    if t < 64:
        return rail.dome(t, 0, 64, 6, 22, 2.6), 0
    if t < 66:
        return 5.0, 0
    return rail.dome(t, 66, WALL, 2, 9), 1


def plate(corner, mat, dark):
    """A brass corner plate: an L along two walls, rounded like the box, with a screw near the end of each arm."""
    arm, deep, r = 94.0, 60.0, rail.OUTER - rail.INSET
    pts = [(arm, 2.0), (arm, deep), (deep, deep), (deep, arm), (2.0, arm)]
    pts += [(2.0 + r - r * math.cos(a), 2.0 + r - r * math.sin(a)) for a in (math.pi / 2 * i / 24 for i in range(25))]
    pts.append((arm, 2.0))
    pts = pts[:-1]
    fx, fy = corner
    at = lambda x, y, z: rail.world(rail.SIZE - x if fx else x, rail.SIZE - y if fy else y, z)
    n = len(pts)
    verts = [at(x, y, 4) for x, y in pts] + [at(x, y, 33) for x, y in pts]
    faces = [tuple(range(n)), tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    me = bpy.data.meshes.new('plate')
    me.from_pydata(verts, [], faces)
    me.update()
    import bmesh
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    me.materials.append(mat)
    me.attributes.new('uvp', 'FLOAT_VECTOR', 'POINT').data.foreach_set('vector', [c for v in verts for c in v])
    o = bpy.data.objects.new('plate', me)
    bpy.context.collection.objects.link(o)
    bev = o.modifiers.new('bevel', 'BEVEL')
    bev.width, bev.segments, bev.limit_method, bev.angle_limit = 5 * rail.U, 4, 'ANGLE', math.radians(40)
    bev.use_clamp_overlap = False
    for k, (x, y) in enumerate(((76.0, 30.0), (30.0, 76.0))):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=10 * rail.U, location=at(x, y, 33), segments=32, ring_count=16)
        head = bpy.context.object
        head.scale = (1, 1, 0.45)
        head.data.materials.append(mat)
        bpy.ops.object.shade_smooth()
        bpy.ops.mesh.primitive_cube_add(size=1, location=at(x, y, 37.5))
        slot = bpy.context.object
        slot.scale = (15 * rail.U, 3 * rail.U, 2 * rail.U)
        slot.rotation_euler = (0, 0, math.radians(30 + 55 * k + 40 * fx + 70 * fy))
        slot.data.materials.append(dark)


def build():
    brass = rail.brass()
    rail.sweep(WALL, profile, [walnut(), brass], smooth={0, 1})
    dark = rail.material('slot', (0.05, 0.03, 0.01, 1), 0.6, metal=1.0)[0]
    for corner in ((0, 0), (1, 0), (0, 1), (1, 1)):
        plate(corner, brass, dark)


rail.render('dicebox', build)

# the shadow catcher also darkens what lies outside the box's rounded corners: cut the picture to the box's own outline
import subprocess
subprocess.run(['/usr/bin/python3', '-I', '-c', (
    'from PIL import Image, ImageChops, ImageDraw; import sys\n'
    'im = Image.open(sys.argv[1]).convert("RGBA")\n'
    'mask = Image.new("L", (im.width * 4,) * 2, 0)\n'
    'ImageDraw.Draw(mask).rounded_rectangle([8, 8, im.width * 4 - 9, im.width * 4 - 9], radius=320, fill=255)\n'
    'im.putalpha(ImageChops.multiply(im.getchannel("A"), mask.resize(im.size, Image.LANCZOS)))\n'
    'im.save(sys.argv[1], "WEBP", quality=90, alpha_quality=100, method=6)\n'), os.path.join(rail.OUT, 'dicebox.webp')], check=True)
