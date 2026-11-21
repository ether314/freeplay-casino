# Rebuilds every art-lane asset in one go, from the scripts in this folder:
#   1. the 3D models in assets/3d/ (gem.py, coin.py, symbols3d.py)
#   2. the transparent reel sprites in assets/symbols-3d/ (sprite.py), one per Gem Rush HD symbol, plus the coin
#   3. a screenshot of every model in screenshots/asset-<name>.png (preview.py)
#   4. the GIMP polish pass on each sprite, when GIMP is installed (gimp/polish.sh)
# Run with a Python that has bpy:   python tools/assets/build.py   (see the README's asset section)
import os, subprocess, shutil, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
PY = sys.executable

MODELS = [  # (glb name, source script arguments)
    ("gem-ruby", ["gem.py", "ruby"]), ("gem-topaz", ["gem.py", "topaz"]), ("gem-amethyst", ["gem.py", "amethyst"]),
    ("gem-emerald", ["gem.py", "emerald"]), ("gem-diamond", ["gem.py", "diamond"]), ("coin-gold", ["coin.py"]),
]
SYMBOLS3D = ["symbols3d.py"]  # writes star, seven, crown and bars .glb files itself
SPRITES = {  # glb name -> sprite name the game loads (js/games/gem-hd.js HD_SPRITES, plus the coin)
    "gem-ruby": "ruby", "gem-topaz": "topaz", "gem-amethyst": "amethyst", "gem-emerald": "emerald",
    "gem-diamond": "diamond", "bars": "bars", "seven": "seven", "star": "star", "crown": "crown", "coin-gold": "coin",
}
ALL_GLB = list(SPRITES)


def run(*args):
    print("+", " ".join(os.path.relpath(a, ROOT) if os.path.isabs(a) else a for a in args), flush=True)
    subprocess.run([PY, *args], check=True, cwd=ROOT, env={**os.environ, "PYTHONDONTWRITEBYTECODE": "1"})


def main():
    for _, args in MODELS:
        run(os.path.join(HERE, args[0]), *args[1:])
    run(os.path.join(HERE, SYMBOLS3D[0]))
    for glb, sprite in SPRITES.items():
        run(os.path.join(HERE, "sprite.py"), os.path.join(ROOT, "assets", "3d", f"{glb}.glb"), os.path.join(ROOT, "assets", "symbols-3d", f"{sprite}.png"))
    for glb in ALL_GLB:
        run(os.path.join(HERE, "preview.py"), os.path.join(ROOT, "assets", "3d", f"{glb}.glb"), os.path.join(ROOT, "screenshots", f"asset-{glb}.png"))
    if shutil.which("gimp"):
        for sprite in set(SPRITES.values()):
            subprocess.run([os.path.join(HERE, "gimp", "polish.sh"), os.path.join(ROOT, "assets", "symbols-3d", f"{sprite}.png"),
                            os.path.join(ROOT, "assets", "symbols-3d", f"{sprite}.png")], check=True)
    else:
        print("GIMP not found: skipped the polish pass (install gimp, then run tools/assets/gimp/polish.sh on each sprite)")


if __name__ == "__main__":
    main()
