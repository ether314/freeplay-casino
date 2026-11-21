# Lane: art

## Goal

Make the 3D and 2D assets stunning: Blender models, GIMP-polished symbols, backdrops, with the whole pipeline kept
in `tools/assets/`.

## Done when

- New or improved assets are referenced by the games.
- Each asset has a screenshot under `screenshots/` (named `asset-<name>.png`).
- Every model's source script is in `tools/assets/`.

Status (2026-11-21): the first two are met for the nine Gem Rush HD symbols and the lobby coin. Not met: the GIMP pass,
and the girls and backdrops, which have not been touched yet.

## Tools (checked 2026-11-21)

- **Blender:** not on PATH. `apt-get install blender` (4.0.2 in the apt index) was denied by the auto-mode classifier,
  so it was not installed, and nothing was retried. Instead, `bpy` 5.0.1 runs in a scratch venv (Python 3.11), which is
  the README's documented route. Any `python` with `bpy` runs `tools/assets/build.py`.
- **GIMP:** not installed; the apt install was denied with Blender. `tools/assets/gimp/polish.sh` is kept, and
  `build.py` runs it on each sprite when `gimp` is on the PATH.
- **Vendored three.js addons:** GLTFLoader and its two utilities, from three@0.187.0 (npm), in
  `assets/vendor/three/addons/`. Outside this lane's owned paths; added so the lobby hero can load the Blender coin.

## Pipeline

`python tools/assets/build.py` rebuilds:

1. `assets/3d/`: gem-{ruby,topaz,amethyst,emerald,diamond}.glb (`gem.py`), coin-gold.glb (`coin.py`), star, seven,
   crown, bars (`symbols3d.py`).
2. `assets/symbols-3d/`: one transparent 512px sprite per glb (`sprite.py`).
3. `screenshots/asset-<name>.png`: one preview per model (`preview.py`).
4. GIMP polish on each sprite, when GIMP is installed.

`rig.py` is the shared studio rig. It has soft-box lights, the Cycles settings, and a camera per model (`VIEWS`).
Gems get a dark violet backdrop, so the glass shows a deep colour; metal gets a lit one, so gold does not read brown.

## Backlog

- [ ] GIMP: install it where possible, run the polish pass, and judge the sharpen against a stronger brief.
- [x] Gem glass: the white patches are softened (overhead strip dimmed for gems, table roughness 0.06). Still worth an artist's eye.
- [x] Coin: 130 KB down to 86 KB by simplifying the `$` glyph and the rim.
- [ ] Lobby hero: the coin is dim and violet behind the banner text. The tint comes from `makeEnvironment` in
      `js/three-kit.js`, which the other 3D games share, so changing it needs a check of every 3D game.
- [ ] Girls (`assets/girls/`) and backdrops (`assets/bg-*.svg`): no pass yet.
- [ ] Sapphire is in `gem.py` but no game uses it.

## Done this session

- Rebuilt the gems with a 16-facet brilliant cut.
- Rebuilt the coin with a raised rim and a `$` on both faces.
- Stood the seven, star and crown upright (they had been built flat), and centred each model on its whole bounds.
- Added `rig.py` and `build.py`, and a screenshot for each model.
- Gem glints softened and the coin file cut to 86 KB.
- The lobby hero loads the Blender coin, with the old flat coin as a fallback.

## Goal changes

- 2026-11-21: initial lane goal set.
