# Renders a PNG preview of a .glb on the Gem Rush stage colour, with the shared studio rig (rig.py), for screenshots/.
# Run: python tools/assets/preview.py assets/3d/gem-ruby.glb screenshots/asset-gem-ruby.png
# Needs the `bpy` package. build.py runs this for every model.
import os, sys, bpy
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import rig

src, out = os.path.abspath(sys.argv[-2]), os.path.abspath(sys.argv[-1])
rig.new_scene(src)
objs = rig.import_glb(src)
rig.normalise(objs, size=2.0)
rig.studio_lights(gem=os.path.basename(src).startswith("gem"))
elev, az = rig.view_for(os.path.basename(src))
rig.frame_camera(size_radius=1.42, elevation_deg=elev, azimuth_deg=az)
rig.cycles_settings(size=900, samples=120, transparent=False)
os.makedirs(os.path.dirname(out), exist_ok=True)
bpy.context.scene.render.filepath = out
bpy.ops.render.render(write_still=True)
print("PREVIEW", out)
