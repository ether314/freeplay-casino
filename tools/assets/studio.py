# Shared render studio for the 3D reel symbols: a high-quality Cycles setup (supersampled, denoised, with caustics through
# glass), a warm studio room and soft boxes so metal has real reflections, and physically based materials for gold, lacquer
# and gemstones. Imported by the build scripts. Run them with the bpy package installed.
import os
import subprocess

import bpy
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
ASSETS = os.environ.get("ASSETS_OUT", os.path.join(HERE, "..", "..", "assets"))  # ASSETS_OUT writes the sprites elsewhere (a scratch folder for a test render)
INTER_BOLD = os.environ.get("COIN_FONT", "/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf")
FINAL = int(os.environ.get("FINAL", "384"))  # the reel sprite size (FINAL=444 is a test of a larger sprite; the default is the reel's)
SUPER = 3 * FINAL  # rendered at 3x and downscaled, so edges and facets are anti-aliased (1152 for the 384 sprite)
SAMPLES = int(os.environ.get("SAMPLES", "1024"))


def reset():
    """An empty scene: Cycles at high quality, a transparent background, and the studio lights."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    c = scene.cycles
    c.device = "CPU"
    c.samples = SAMPLES
    c.seed = int(os.environ.get("SEED", "0"))  # Blender's default seed is 0; another seed gives another noise pattern (a noise-floor test)
    # OpenImageDenoise is not in every Blender build (the apt build of 4.0 lacks it): without it the render keeps its samples and skips the denoiser
    try:
        c.use_denoising = True
        c.denoiser = "OPENIMAGEDENOISE"
    except TypeError:
        c.use_denoising = False
    c.max_bounces = 32
    c.diffuse_bounces = 8
    c.glossy_bounces = 24
    c.transmission_bounces = 32
    c.transparent_max_bounces = 16
    c.caustics_reflective = True
    c.caustics_refractive = True  # light focused through the gems
    c.sample_clamp_indirect = 4.0  # keeps the caustics from fireflies
    scene.render.resolution_x = scene.render.resolution_y = SUPER
    scene.render.resolution_percentage = 100
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.image_settings.color_depth = "16"
    scene.view_settings.view_transform = "Standard"  # true colour: AgX pulls gold toward cream and red toward brick
    scene.view_settings.look = "None"
    scene.view_settings.exposure = -0.35  # a touch darker: the highlights on gold stop clipping to cream
    world = bpy.data.worlds.new("Studio")
    world.use_nodes = True
    bg = world.node_tree.nodes["Background"]
    # a warm, lit studio: metal mirrors this, so it must be bright and warm, not black
    bg.inputs["Color"].default_value = (0.66, 0.62, 0.58, 1)  # a neutral warm grey: gold reflects gold, not copper
    bg.inputs["Strength"].default_value = 0.9
    scene.world = world
    # soft boxes: a large key, a cool fill, a top light and a warm rim, all big so the highlights are soft and long
    boxes = [
        ("Key", (2.8, -3.6, 3.4), 4.0, 700, (1.0, 0.93, 0.82)),
        ("Fill", (-3.8, -1.4, 1.6), 5.5, 150, (0.78, 0.86, 1.0)),
        ("Top", (0.0, 0.4, 4.6), 5.0, 280, (1.0, 0.96, 0.88)),
        ("Rim", (1.6, 3.8, 2.4), 3.2, 480, (1.0, 0.82, 0.60)),
    ]
    for name, loc, size, energy, colour in boxes:
        ld = bpy.data.lights.new(name, "AREA")
        ld.energy = energy
        ld.size = size
        ld.color = colour
        o = bpy.data.objects.new(name, ld)
        o.location = loc
        o.rotation_euler = (Vector((0, 0, 0)) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
        bpy.context.collection.objects.link(o)


def _linear(srgb):
    """An sRGB colour as the linear values Blender's shader nodes expect."""
    out = []
    for v in srgb:
        out.append(v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4)
    return tuple(out)


def _micro_detail(m, principled, bump=0.012, scale=60.0, rough_lo=0.10, rough_hi=0.26):
    """Fine surface variation: a noise map drives the roughness (so light breaks up the way it does on real metal) and a bump
    adds a faint grain. Without it, polished metal looks like a plastic toy."""
    nt = m.node_tree
    tex = nt.nodes.new("ShaderNodeTexNoise")
    tex.inputs["Scale"].default_value = scale
    tex.inputs["Detail"].default_value = 8.0
    tex.inputs["Roughness"].default_value = 0.6
    ramp = nt.nodes.new("ShaderNodeMapRange")
    ramp.inputs["From Min"].default_value = 0.2
    ramp.inputs["From Max"].default_value = 0.8
    ramp.inputs["To Min"].default_value = rough_lo
    ramp.inputs["To Max"].default_value = rough_hi
    nt.links.new(tex.outputs["Fac"], ramp.inputs["Value"])
    nt.links.new(ramp.outputs["Result"], principled.inputs["Roughness"])
    b = nt.nodes.new("ShaderNodeBump")
    b.inputs["Strength"].default_value = bump
    b.inputs["Distance"].default_value = 0.01
    nt.links.new(tex.outputs["Fac"], b.inputs["Height"])
    nt.links.new(b.outputs["Normal"], principled.inputs["Normal"])


def _principled(name, colour_srgb, metallic=0.0, roughness=0.3, coat=0.0, transmission=0.0, ior=1.45):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*_linear(colour_srgb), 1)
    b.inputs["Metallic"].default_value = metallic
    b.inputs["Roughness"].default_value = roughness
    b.inputs["IOR"].default_value = ior
    if "Coat Weight" in b.inputs:
        b.inputs["Coat Weight"].default_value = coat
        b.inputs["Coat Roughness"].default_value = 0.04
    if transmission and "Transmission Weight" in b.inputs:
        b.inputs["Transmission Weight"].default_value = transmission
    return m, b


def gold(name="Gold", bright=False):
    """Polished 24-carat gold: the real reflectance of gold (F0 0.95, 0.64, 0.54 in linear light), with a clear coat and grain."""
    m, b = _principled(name, (1.0, 0.766, 0.336) if not bright else (1.0, 0.82, 0.44), metallic=1.0, roughness=0.18, coat=0.05)
    b.inputs["Base Color"].default_value = (1.0, 0.71, 0.29, 1)  # linear F0 of gold
    _micro_detail(m, b, bump=0.008, scale=80.0, rough_lo=0.08, rough_hi=0.22)
    return m


def lacquer(name, colour_srgb):
    """Glossy lacquer: a dielectric base under a thin clear coat, so the highlight is sharp and white over the colour."""
    m, b = _principled(name, colour_srgb, metallic=0.0, roughness=0.32, coat=0.6)
    _micro_detail(m, b, bump=0.004, scale=40.0, rough_lo=0.22, rough_hi=0.34)
    return m


# Refractive indices of the stones (real values), and a tint for each.
GEM_IOR = {"Ruby": 1.77, "Emerald": 1.58, "Topaz": 1.62, "Diamond": 2.42, "Amethyst": 1.54}


def gem(name, colour_srgb):
    """A faceted-stone glass: the stone's own refractive index and a colour that tints the light passing through it."""
    m, b = _principled(name, colour_srgb, metallic=0.0, roughness=0.0, transmission=1.0, ior=GEM_IOR.get(name, 1.6))
    b.inputs["Roughness"].default_value = 0.0
    if "Transmission Weight" in b.inputs:
        b.inputs["Transmission Weight"].default_value = 1.0
    return m


def normalise_and_frame(objects, size=2.0, eye=(3.0, -3.8, 2.6)):
    """Scales the group so its largest side is `size` units, centres it, and points the camera from `eye` at it.
    Flat symbols (a 7, a star) want a near-frontal eye; round ones read best from the default three-quarter view."""
    bpy.ops.object.select_all(action="DESELECT")
    for o in objects:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    bpy.ops.object.origin_set(type="ORIGIN_GEOMETRY", center="BOUNDS")
    lo = Vector((1e9, 1e9, 1e9))
    hi = Vector((-1e9, -1e9, -1e9))
    for o in objects:
        for c in o.bound_box:
            w = o.matrix_world @ Vector(c)
            lo = Vector((min(lo.x, w.x), min(lo.y, w.y), min(lo.z, w.z)))
            hi = Vector((max(hi.x, w.x), max(hi.y, w.y), max(hi.z, w.z)))
    extent = max(hi.x - lo.x, hi.y - lo.y, hi.z - lo.z)
    k = size / extent
    centre = (lo + hi) / 2
    for o in objects:
        o.scale = o.scale * k
        o.location = (o.location - centre) * k
    bpy.context.view_layer.update()
    cam = bpy.data.objects.new("Cam", bpy.data.cameras.new("Cam"))
    cam.data.lens = 50
    bpy.context.collection.objects.link(cam)
    cam.location = eye
    cam.rotation_euler = (Vector((0, 0, 0)) - cam.location).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.camera = cam


def render(out):
    """Renders at SUPER pixels, then downscales to FINAL with Lanczos, so the sprite is anti-aliased."""
    os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
    out = os.path.abspath(out)
    raw = out + ".raw.png"
    bpy.context.scene.render.filepath = raw
    bpy.ops.render.render(write_still=True)
    subprocess.run(["convert", raw, "-filter", "Lanczos", "-resize", f"{FINAL}x{FINAL}", "-define", "png:color-type=6", out], check=True)
    os.remove(raw)
    print("SPRITE", out)


def export_glb(objects, path, max_tris=None):
    """Exports the objects to a GLB. With `max_tris`, a throwaway decimated copy is exported when the mesh has more triangles than that, so the file
    stays small while the objects the sprite is rendered from keep their full detail. The glTF exporter only carries image textures, so a procedural roughness (the noise
    in _micro_detail) would be lost and every metal would export at roughness 1.0 (matte). For the export only, that link
    is replaced by its mean value; the procedural links are restored afterwards, so the renders are unchanged."""
    copies = []
    if max_tris:
        tris = sum(len(p.vertices) - 2 for o in objects for p in o.data.polygons)
        if tris > max_tris:
            ratio = max_tris / tris
            for o in objects:
                c = o.copy()
                c.data = o.data.copy()
                c.name = o.name + " (export)"
                bpy.context.collection.objects.link(c)
                m = c.modifiers.new("ExportDecimate", "DECIMATE")
                m.decimate_type = "COLLAPSE"
                m.ratio = ratio
                copies.append(c)
            print(f"export_glb: {os.path.basename(path)} decimated from {tris} to about {max_tris} triangles (ratio {ratio:.3f})")
    export_objects = copies or objects
    restore = []
    for o in objects:
        for slot in o.material_slots:
            m = slot.material
            if not m or not m.use_nodes:
                continue
            nt = m.node_tree
            b = next((n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"), None)
            if b is None:
                continue
            for link in [l for l in nt.links if l.to_socket == b.inputs["Roughness"] and l.from_node.type != "TEX_IMAGE"]:
                src = link.from_socket
                mapr = link.from_node
                if mapr.type == "MAP_RANGE":
                    mean = 0.5 * (mapr.inputs["To Min"].default_value + mapr.inputs["To Max"].default_value)
                else:
                    mean = 0.2
                restore.append((nt, src, b.inputs["Roughness"]))
                nt.links.remove(link)
                b.inputs["Roughness"].default_value = mean
    bpy.ops.object.select_all(action="DESELECT")
    for o in export_objects:
        o.select_set(True)
    bpy.context.view_layer.objects.active = export_objects[0]
    os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
    try:
        bpy.ops.export_scene.gltf(filepath=os.path.abspath(path), export_format="GLB", use_selection=True, export_apply=bool(copies))  # apply the decimate modifier on the copies
    finally:
        for nt, src, dst in restore:
            nt.links.new(src, dst)
        for c in copies:
            mesh = c.data
            bpy.data.objects.remove(c, do_unlink=True)
            bpy.data.meshes.remove(mesh)


def join(objects, name):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objects:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    bpy.ops.object.join()
    o = bpy.context.active_object
    o.name = name
    return o


def smooth(obj, levels=2):
    """Subdivision surface: round, smooth geometry from the low-poly build, applied so the GLB keeps the smooth shape."""
    bpy.context.view_layer.objects.active = obj
    if levels > 0:
        mod = obj.modifiers.new("Subsurf", "SUBSURF")
        mod.levels = levels
        mod.render_levels = levels
        bpy.ops.object.modifier_apply(modifier="Subsurf")
    bpy.ops.object.shade_smooth()  # levels 0 just smooths the shading


def text_glyph(body, name, extrude, bevel, font_path=None):
    """A bevelled glyph as a mesh, from a bold font. extrude is per side (Blender splits it), so keep it small for thin shapes."""
    font = bpy.data.fonts.load(font_path or INTER_BOLD)
    bpy.ops.object.text_add(location=(0, 0, 0))
    t = bpy.context.active_object
    t.name = name
    t.data.body = body
    t.data.font = font
    t.data.extrude = extrude
    t.data.bevel_depth = bevel
    t.data.bevel_resolution = 6
    t.data.align_x = "CENTER"
    t.data.align_y = "CENTER"
    bpy.ops.object.convert(target="MESH")
    bpy.ops.object.shade_smooth()
    return bpy.context.active_object
