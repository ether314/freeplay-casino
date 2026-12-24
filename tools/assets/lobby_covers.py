#!/usr/bin/env python3
# Rendered lobby covers for the tiles that were a snapshot of the game's own panel (tiny text or a few small dice on a dark box): each is now a few
# large pieces that show the game's idea, built and lit in the studio of tools/assets/game-covers.py and set on a sunburst of its own.
# The scenes live in tools/assets/lobby_scenes_*.py (SCENES = {id: (sunburst inner, sunburst outer, build(G))}).
#
#   node tools/assets/card-faces.cjs DIR/faces                                                      (once, for Andar Bahar's cards)
#   flock /tmp/hive-blender.lock blender -b -t 2 -P tools/assets/lobby_covers.py -- --out DIR --faces DIR/faces [--only yacht,fantan] [--samples 48]
#   python3 -I tools/assets/lobby_covers.py --finish DIR [--only a,b] [--sheet OUT.png]
#
# --finish writes assets/tables/cover-<id>.webp (510 by 312) and records each file's hash in tools/assets/lobby-covers.json. The ids listed there are
# left alone by tools/assets/puzzle-covers.py, so a new round of board snapshots cannot put the old pictures back (node tools/check-covers.mjs).
import glob
import hashlib
import importlib.util
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
MANIFEST = os.path.join(HERE, "lobby-covers.json")
argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:]


def opt(name, default):
    return argv[argv.index(name) + 1] if name in argv else default


def load(name, path):
    spec = importlib.util.spec_from_file_location(name, path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def scenes():
    if HERE not in sys.path:  # the scene modules import lobby_common, and Blender and `python3 -I` leave this folder off the path
        sys.path.append(HERE)
    every = {}
    for path in sorted(glob.glob(os.path.join(HERE, "lobby_scenes_*.py"))):
        every.update(load(os.path.basename(path)[:-3], path).SCENES)
    return every


def finish(src, keys, every):
    from PIL import Image

    D = load("dice_covers", os.path.join(HERE, "dice-covers.py"))
    manifest = json.load(open(MANIFEST)) if os.path.exists(MANIFEST) else {}
    made = []
    for key in keys:
        path = os.path.join(src, key + ".png")
        if not os.path.exists(path):
            continue
        inner, outer, _ = every[key]
        im = D.backdrop(inner, outer, 26)
        shot = Image.open(path).convert("RGBA").convert("RGBa").resize((D.W, D.H), Image.LANCZOS).convert("RGBA")
        im.alpha_composite(shot)
        small = im.convert("RGB").resize((510, 312), Image.LANCZOS)
        dst = os.path.join(ROOT, "assets", "tables", f"cover-{key}.webp")
        small.save(dst, "WEBP", quality=90, method=6, use_sharp_yuv=True)
        with open(dst, "rb") as f:
            manifest[key] = hashlib.sha256(f.read()).hexdigest()
        print(f"cover-{key}.webp", os.path.getsize(dst), "bytes")
        made.append(small)
    with open(MANIFEST, "w") as f:
        json.dump(manifest, f, indent=1, sort_keys=True)
        f.write("\n")
    if "--sheet" in argv and made:
        sheet = Image.new("RGB", (4 * 344, ((len(made) + 3) // 4) * 212), (255, 255, 255))
        for i, im in enumerate(made):
            sheet.paste(im.resize((340, 208), Image.LANCZOS), ((i % 4) * 344 + 2, (i // 4) * 212 + 2))
        sheet.save(opt("--sheet", "sheet.png"))


def render(keys, every):
    import bpy

    G = load("game_covers", os.path.join(HERE, "game-covers.py"))
    G.SAMPLES = int(opt("--samples", "48"))
    G.FACES = opt("--faces", "")
    G.bpy = bpy  # for the scene modules, which stay free of Blender imports so that --finish can read their colors
    out = opt("--out", "/tmp/lobby-covers")
    os.makedirs(out, exist_ok=True)
    for key in keys:
        every[key][2](G)
        bpy.context.scene.render.filepath = os.path.join(out, key + ".png")
        bpy.ops.render.render(write_still=True)
        print("RENDERED", key, flush=True)


def main():
    every = scenes()
    keys = [k for k in opt("--only", ",".join(every)).split(",") if k]
    if "--finish" in argv:
        finish(opt("--finish", "."), keys, every)
    else:
        render(keys, every)


if __name__ == "__main__":
    main()
