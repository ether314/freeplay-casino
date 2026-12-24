# Dial Window's sector buttons, path-traced (art lane, 2026-12-24): enamel discs in brass bezels from tools/assets/horse-picks.py, one face for each
# state: waiting (violet), lit (gold), won (green) and lost (iron).
#
#   blender -b --python tools/assets/sector-discs.py -- [--samples 128] [--out assets/pieces]
# Writes sector-discs.webp (384 x 96, in that order). Blender 4.0 (apt), Cycles on the CPU; needs python3-pil.
import importlib.util
import os

spec = importlib.util.spec_from_file_location('picks', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'horse-picks.py'))
picks = importlib.util.module_from_spec(spec)
spec.loader.exec_module(picks)

# (colour, whether the face has a little light of its own)
FACES = (('#3f2c7a', False), ('#f2bd3c', True), ('#35c977', True), ('#2b2636', False))


def disc(x, y, color, lit):
    before = set(picks.bpy.data.objects)
    enamel = picks.mat(color, 0.22, 0.2, 1.0)
    if lit:
        b = enamel.node_tree.nodes['Principled BSDF']
        b.inputs['Emission Color'].default_value = picks.rgb(color)
        b.inputs['Emission Strength'].default_value = 0.22
    picks.bpy.ops.mesh.primitive_uv_sphere_add(radius=0.82, segments=96, ring_count=48)
    face = picks.bpy.context.object
    face.scale = (1, 1, 0.34)
    face.data.materials.append(enamel)
    picks.bpy.ops.object.shade_smooth()
    picks.ring(0.86, 0.11, 0.02, picks.mat('#e2b24e', 0.16, 1.0))
    for o in set(picks.bpy.data.objects) - before:
        o.location.x += x
        o.location.y += y


picks.disc = disc
picks.sheet('sector-discs', 384, 96, [(i, 0, c, lit) for i, (c, lit) in enumerate(FACES)])
