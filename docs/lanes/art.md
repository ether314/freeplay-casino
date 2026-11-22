# Lane: art

## Goal

Make the 3D and 2D assets stunning: Blender models, GIMP-polished symbols, backdrops, with the whole pipeline kept
in `tools/assets/`.

## Done when

- New or improved assets are referenced by the games.
- Each asset has a screenshot under `screenshots/` (named `asset-<name>.png`).
- Every model's source script is in `tools/assets/`.

Status (2026-11-21): every goal item is done: the HD symbols, the lobby coin, the backdrops, the girls and the GIMP pass. The open items below are design judgements, not missing pieces.

## Tools (checked 2026-11-21)

- **Blender:** not on PATH. `apt-get install blender` (4.0.2 in the apt index) was denied by the auto-mode classifier,
  so it was not installed, and nothing was retried. Instead, `bpy` 5.0.1 runs in a scratch venv (Python 3.11), which is
  the README's documented route. Any `python` with `bpy` runs `tools/assets/build.py`.
- **GIMP:** installed (2.10.36) with the owner's approval. `tools/assets/gimp/polish.sh` polishes one sprite;
  `polish-all.sh` polishes every reel sprite in place.
- **Vendored three.js addons:** GLTFLoader and its two utilities, from three@0.187.0 (npm), in
  `assets/vendor/three/addons/`. Outside this lane's owned paths; added so the lobby hero can load the Blender coin.

## Pipeline

- **Symbols and the coin:** `tools/assets/studio.py` (shared studio) and `symbols-studio.py` on main. They build
  the gems, seven, crown, star, bars and coin as GLB files and render the reel sprites. Main owns this; the older
  `gem.py`, `coin.py`, `sprite.py` and `preview.py` are kept for reference.
- **Backdrops:** `python tools/assets/backdrops.py` writes `assets/bg-gem.svg` and `assets/bg-vault.svg`. Seeded, so the
  output is stable.
- **Previews:** `node tools/assets/render-svg.cjs <w> <h> <out-dir> <file.svg>...` renders SVG to PNG with the
  Playwright Chromium (ImageMagick here has no SVG renderer).

An earlier `build.py` and `rig.py` were removed in favour of main's studio pipeline, so there is one art pipeline.

## Backlog

- [x] GIMP: judged by the art lane against the pre-polish sprites at reel size. The sharpen and +8 saturation stay (see REVIEW.md).
- [x] Gem glass: the white patches are softened (overhead strip dimmed for gems, table roughness 0.06). Still worth an artist's eye.
- [x] Coin: 130 KB down to 86 KB on this branch. Main has since replaced the coin with its own design (a raised ₿), so this is moot.
- [x] Lobby hero: the coin was dim and violet. `js/hero3d.js` now has its own warm studio environment (heroEnvironment), so the coin reads as gold. The shared `makeEnvironment` in `js/three-kit.js` is untouched.
- [x] Backdrops: both redrawn from `backdrops.py`.
- [x] Girls: all eight redrawn from `tools/assets/girls.py` (see `screenshots/girls-busts.png`).
- [x] Currency: the owner approved ₿. The coin, the reels, the README and the app copy all use ₿ now.
- [x] Crown: rebuilt with slimmer, taller spikes and sharper tips (about 3 MB).
- [x] Crown GLB export: fixed in `studio.export_glb`, which bakes the procedural roughness for the export only. The four studio GLBs are re-exported.
- [x] GIMP polish: GIMP 2.10.36 installed with your approval. All ten reel sprites are polished with `polish-all.sh`.
- [x] GLB sizes against the lobby: only `js/hero3d.js` loads GLBs (coin-gold, gem-diamond and gem-ruby, about 180 KB together).
  The crown (3.0 MB), star (526 KB), bars (246 KB) and seven (16 KB) are source exports for the reel sprites, and no game loads
  them, so they don't affect lobby load time. Trimming the crown would only save repo size, so it is left as it is.
- [x] Sapphire: kept in `gem.py` as an unused option for the pipeline. No game ships it.
- [x] Gem sprites on the studio: ruby, emerald, topaz, amethyst and diamond were re-rendered by `symbols-studio.py` in `57f1956`, so the REVIEW.md item was stale. The script's header now lists the gems.

## Done this session

- Rebuilt the gems with a 16-facet brilliant cut.
- Rebuilt the coin with a raised rim and a `$` on both faces.
- Stood the seven, star and crown upright (they had been built flat), and centred each model on its whole bounds.
- Added `rig.py` and `build.py`, and a screenshot for each model.
- Gem glints softened and the coin file cut to 86 KB.
- Redrew both stage backdrops from `backdrops.py`.
- Merged main, which had its own art track; main's versions of the shared art files were kept.
- Fixed the GLB roughness export (`studio.export_glb`), re-exported seven, crown, star and bars, and regenerated their screenshots.
- Rebuilt the crown (`symbols-studio.py -- crown`), re-polished its sprite, and made its screenshot from that sprite.
- Installed GIMP (with your approval), added a saturation lift to `polish.scm`, and polished all ten reel sprites.
- Redrew the eight girls from `girls.py`, and regenerated the model screenshots from main's GLBs.
- The lobby hero loads the Blender coin, with the old flat coin as a fallback.

## Goal changes

- 2026-11-21: initial lane goal set.

## Autonomous run

- Scheduled task `trig_015AKVFJ6EgMuizr9fKE1PvV` ("Freeplay art lane: hourly autonomous check"), cron `7 * * * *`, fires into
  session `session_012jwT7oYTCVv7iYkiXCHSfQ`. It was created on 2026-11-22 to carry the art lane with no human input. It has
  no end date: it runs until the usage budget is spent, and nothing in the lane stops it on a date. Turn it off only with
  `update_trigger` (enabled false) if someone asks.
- Each run follows the prompt stored on the task: fetch, merge the lane branch to main, smoke test, decide review items
  in these notes and REVIEW.md, log in CHANGELOG.md, and never ask the user.
