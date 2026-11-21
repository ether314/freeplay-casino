# Renders a transparent square PNG of a .glb for use as a reel symbol, with the shared studio rig (rig.py). Run:
#   python tools/assets/sprite.py assets/3d/gem-ruby.glb assets/symbols-3d/ruby.png
# Needs the `bpy` package. build.py runs this for every symbol.
import os, sys, bpy
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import rig

src, out = os.path.abspath(sys.argv[-2]), os.path.abspath(sys.argv[-1])
rig.new_scene(src)
objs = rig.import_glb(src)
rig.normalise(objs, size=2.0)
rig.studio_lights(gem=os.path.basename(src).startswith("gem"))
elev, az = rig.view_for(os.path.basename(out))
rig.frame_camera(size_radius=1.42, elevation_deg=elev, azimuth_deg=az)
rig.cycles_settings(size=512, samples=160, transparent=True)
os.makedirs(os.path.dirname(out), exist_ok=True)
bpy.context.scene.render.filepath = out
bpy.ops.render.render(write_still=True)
print("SPRITE", out)
