# Lane: art

## Goal

Make the 3D and 2D assets stunning: Blender models, GIMP-polished symbols, backdrops, with the whole pipeline kept
in `tools/assets/`. How to add art for a game, with the mistakes already made: `docs/lanes/art-howto.md`.

## Done when

- New or improved assets are referenced by the games.
- Each asset has a screenshot under `screenshots/` (named `asset-<name>.png`).
- Every model's source script is in `tools/assets/`.

Status (2026-11-22): the "Done when" floor is met: the HD symbols, the lobby coin, the backdrops, the girls and the GIMP
pass. That is a floor, not a finish line. The lane keeps going from the standing queue below (see `CLAUDE.md`).

## Open queue (the standing queue)

Each run takes the first open item, ships it with its check, and ticks it here. Keep at least three open items: when
there are fewer, add concrete ones before starting work.

- [ ] After lazy loading lands (if the ui or games lane applies `tools/assets/lazy-games.py`, see `REVIEW.md`): re-run `weight.cjs` and `paint.cjs`, lower the budgets in `check-all.cjs` to about 10% over the new figures (Dice from 520 KB to about 130 KB), re-baseline `fingerprint.cjs` for any route that moved, and note the before and after in the changelog.
  If nothing has changed in `js/main.js` by the time this item comes up, re-measure and take the next open item instead of waiting.
- [ ] A second flatness sweep: after this run's backdrops, rank all routes again at 390 px (`convert shot.png -crop 390x500+0+260 -format "%[fx:standard_deviation]" info:`, the lowest first, in `/tmp`) and take the five flattest that are not already a themed scene. Candidates from the first sweep that were not done: Three Card Poker (felt, but a plain slab), High-Low,
  the Boost dice games, Pick Three, Big Die. Pick the two or three that are weakest to look at, not just lowest by number, and give each a scene and the checks.
- [ ] A share card: when the site's address is pasted into a chat the preview is blank. Generate `assets/share-card.png` (1200 x 630: the Freeplay crown and wordmark over the hero scene, "play money only" in the corner) from a script in `tools/assets/` (Playwright can render an SVG to PNG: see `render-svg.cjs`), and add the Open Graph and Twitter
  `<meta>` tags to `index.html` (a ui-lane file: one line each, announced). Keep the PNG under 150 KB.
- [ ] A full guard run on `main`: `node tools/assets/check-all.cjs` end to end (about 35 minutes now: assets, 3D flip, hero orbit, reels, fingerprint note, sharpness, weight, contrast on all 146 routes at 1280 px and at 320 px, lobby at both). This session checked each new backdrop on its own routes at three or six widths but has not run the whole suite since the
  Mines, Keno and Lucky Numbers scenes, the tile rules and the hero change. Record the result in the done log; if anything fails, fixing it is the next item.
- [ ] The hero's fallback face: with Save-Data or 2g the lobby keeps the rendered sprite gems and never shows the 3D coin. Screenshot the lobby top with `navigator.connection` stubbed (see the test in the done log) at 390 and 1280 px, and judge it as a first impression: if the gems alone look bare next to the 3D version, draw a coin and a glint into the sprite hero (`.hero-gems`
  in `scene.css`, `sym3('coin', ...)` in `js/lobby.js` is the owner of the markup: ask for nothing, make the smallest change and announce it).

## Asset index

Every generator in `tools/assets/` and the files it writes. Regenerating is deterministic (seeded) for the plain-Python ones.

| Generator | Needs | Writes |
|---|---|---|
| `backdrops.py` | Python | `assets/bg-gem.svg`, `bg-vault.svg`, `bg-table.svg`, `bg-pegs.svg`, `bg-crash.svg`, `bg-pusher.svg`, `bg-track.svg`, `bg-stadium.svg`, `bg-pitch.svg`, `bg-marbles.svg`, `bg-catch.svg`, `bg-stack.svg`, `bg-gemstack.svg`, `bg-breaker.svg`, `bg-whack.svg`, `bg-pairs.svg`, `bg-draw.svg`, `bg-mines.svg`, `bg-keno.svg`, `bg-lucky.svg`, and `bg-sin-<name>.svg` for the seven sins |
| `girls.py` | Python | `assets/girls/*.svg`: the eight busts and the scatter `star.svg` |
| `coinfaces.py` | Python | `assets/coin-face-gold.svg` and `coin-face-cyan.svg` (Coin Flip) |
| `horses.py` | Python | `assets/horse-1.svg` to `horse-6.svg` (the Horse Race runners) |
| `icons.py` | Python | `assets/favicon.svg` and `icon-maskable.svg`; the PNGs `icon-192`, `icon-512`, `icon-maskable-512` and `apple-touch-icon` are rendered from them (see the App icon set entry) |
| `symbols-studio.py` (with `studio.py`) | `bpy` | `assets/3d/{seven,crown,star,bars,coin-gold,gem-*}.glb` and the reel sprites `assets/symbols-3d/*.png` (pass names after `--`; `--export-only` skips the render) |
| `coin.py`, `gem.py`, `symbols3d.py`, `sprite.py`, `preview.py` | `bpy` | The earlier per-model builders, kept for reference; main's studio pipeline above is the one in use |
| `gimp/polish-all.sh` (`polish.sh`, `polish.scm`) | GIMP 2.10 | Re-polishes `assets/symbols-3d/*.png` in place (sharpen and a saturation lift) |
| `tile-sprites.sh` | ImageMagick with WebP | `assets/symbols-3d/webp/<name>.webp`: lossless copies of the polished sprites (the lobby uses them; re-run after re-polishing) |
| `check-assets.cjs` | Playwright | Nothing: it reports missing or failing asset references (static and crawl) and unreferenced files (exit code 1 on a failure) |
| `shot.cjs` | Playwright | PNG screenshots of routes as they load: `node tools/assets/shot.cjs <out-dir> <width> <height> [--prefix=stage-] [routeId ...]` |
| `check-hero-orbit.cjs` | Playwright | Nothing: it reports lobby hero frames in which a model is cut off by the card's edge (exit code 1 if any) |
| `check-reels.cjs` | Playwright (and ImageMagick for the images) | Nothing in the repo: it forces a spin on each 3D reel game, asserts the result text and the reel motion, and writes comparison images to a folder |
| `check-all.cjs` | Playwright | Runs the guards in turn (assets, 3D flat, hero orbit, reels, contrast, weight) and gives one verdict (`--quick` for about 3 minutes) |
| `check-contrast.cjs` | Playwright | Nothing: it reports text whose contrast against the real pixels behind it is under 4.5:1 (3:1 for large text), per route (`--width=390` for a phone) |
| `weight.cjs` | Playwright | Nothing: it loads each route cold through a gzip server that mirrors `nginx.conf` and prints the bytes sent, heaviest first (`--budget=-:1600,gemhd:1500` fails over a limit; `check-all.cjs` runs it on six routes) |
| `fingerprint.cjs` | Playwright and ImageMagick | `tools/assets/fingerprints.json` with `--update` (an 8 x 16 grayscale thumbnail and the scroll height of each route at 390 px, as hex); `--check` reports the routes that look different from it (exit code 1), most changed first |
| `css-coverage.cjs` | Playwright | Nothing: per stylesheet, the share of its bytes a typical route uses and the share no route uses, at 390 and 1280 px (`--unused=css/app.css` lists the biggest rules nobody used) |
| `paint.cjs` | Playwright | Nothing: first paint, "content on screen" and "pictures decoded" for a route on a throttled connection (`--profile=fast3g`), from a gzip server like nginx; `--dir=<copy of the repo>` compares versions |
| `lazy-games.py` | Python | Nothing unless `--apply`: rewrites `js/main.js` so game modules load when their route is first opened (see `REVIEW.md`; the art lane has not applied it) |
| `check-sharpness.cjs` | Playwright | Nothing: it reports raster `<img>`s and `<canvas>`es drawn soft (under 0.9 file or backing pixels per screen pixel; exit code 1) and `<img>`s that are heavy (over 4: listed, not a failure) at 390 px with a pixel ratio of 2 (`--width`, `--dpr`, `--all` to list everything measured) |
| `check-3d-flat.cjs` | Playwright | Nothing: it reports `preserve-3d` elements that something flattened, on every route (exit code 1 if any) |
| `render-svg.cjs` | Playwright | A PNG preview of any SVG (`node tools/assets/render-svg.cjs <w> <h> <out-dir> <file.svg>...`) |

Runtime art modules (not generated, they draw at load): `js/wheelart.js` (the Lucky Wheel face, from the game's own `SEGMENTS`),
`js/keeperart.js` (the Penalty keeper), `js/backdrop.js` (`paintBackdrop`, which draws an SVG as a canvas game's background),
`js/hero3d.js` and `js/three-kit.js` (the lobby coin and the shared 3D helpers).

Screenshots live in `screenshots/`: `asset-*.png` for the 3D models, `stage-*.png` for the backdrops in the live games, and
`girls-*.png`, `gem-*.png`, `table-label-fix.png` for the specific changes they document.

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
- **Backdrops:** `python tools/assets/backdrops.py` writes `assets/bg-gem.svg`, `assets/bg-vault.svg`, `assets/bg-table.svg`, `assets/bg-pegs.svg`, `assets/bg-crash.svg`, `assets/bg-pusher.svg`, `assets/bg-track.svg`, `assets/bg-stadium.svg`, `assets/bg-pitch.svg`, `assets/bg-marbles.svg` and the seven `assets/bg-sin-<name>.svg`. Seeded, so the
  output is stable.
- **Previews:** `node tools/assets/render-svg.cjs <w> <h> <out-dir> <file.svg>...` renders SVG to PNG with the
  Playwright Chromium (ImageMagick here has no SVG renderer).

An earlier `build.py` and `rig.py` were removed in favour of main's studio pipeline, so there is one art pipeline.

## Goal changes

- 2026-11-21: initial lane goal set.
- 2026-11-22: the owner said the lane waited too long between pieces of work. The lane no longer treats "Done when" as
  the end: it works from the standing queue above, and every run ships an improvement (see `CLAUDE.md`).

## Autonomous run

- Scheduled task `trig_015AKVFJ6EgMuizr9fKE1PvV` ("Freeplay art lane: hourly autonomous work"), cron `7 * * * *`, fires into
  session `session_012jwT7oYTCVv7iYkiXCHSfQ`. It was created on 2026-11-22 to carry the art lane with no human input. It has
  no end date: it runs until the usage budget is spent, and nothing in the lane stops it on a date. Turn it off only with
  `update_trigger` (enabled false) if someone asks.
- Each run takes the first open item in the standing queue, ships it, merges it to `main` after the smoke test, ticks
  it, and refills the queue. It never asks the user.
- What went wrong on 2026-11-22: from 04:07 to 16:07 UTC the hourly runs only fetched and reported "no new work",
  because the task's prompt said to merge "when it has new work" and these notes said every goal item was done. The
  only work in that time came when the owner typed "continue". The prompt and these notes are changed so a run cannot
  end that way.

## Done log (index; the full entries are in `docs/lanes/art-done.md`)

65 finished entries, oldest first, one line each. Open `art-done.md` for the details, the measurements and what was not checked. When you ship an item, move it from the Open queue
to the end of `## Done log` in `art-done.md` and add a line here.

- Table backdrop
- Flat symbols
- Plinko backdrop
- Crash backdrop
- Pachinko backdrop
- Coin Pusher backdrop
- Horse Race track
- Penalty Shootout
- Coin Flip faces
- Audit of `transform-style
- Table label: Hi-Low and Dice printed the Blackjack label "BLACKJACK PAYS 3 TO 2" over their own mess
- Play-through audit, batch 1
- Play-through audit, batch 2
- Sins stages: each of the seven machines now has its own illustrated backdrop, `assets/bg-sin-<name>
- 320 px check
- Canvas backdrop frame cost (2026-11-22), measured in headless Chromium (software rendering, so a pho
- Asset index: see the table in the "Asset index" section below
- Lobby tiles for the upgraded games
- Ball shading
- Blackjack card shoe (`js/bj3d.js`)
- Horse Race horses
- Lobby weight of the new tile backdrops
- Horse Race lobby tile
- Regression guard for flattened 3D
- Play-through audit, batch 3
- Play-through audit, batch 4
- Asset link check
- App icon set
- Reproducible screenshots
- Reduced-motion audit
- Lit pegs: Plinko's pegs use a radial gradient defined in `js/games/plinko.js` (flat gold kept as the
- Scratch foil
- Chip and coin art audit
- Lobby hero gems
- Card-game lobby tiles
- Dice lobby tiles
- 3D reel motion check
- Flat reel landing check
- One command for the guards
- Hero rendering off-screen
- Contrast of text over the new backdrops
- Phone-width contrast
- 3D game scenes off-screen
- Crown GLB weight
- Lobby contrast and overflow
- Tidy this file
- README: `README.md`'s Asset tools section now lists the plain-Python generators and the guards (`che
- Girls scatter
- Contrast of every route
- How to add art for a new game
- Lobby first-load weight
- WebP sprites in the 3D games
- A minified three.js
- Route weight sweep
- Layout fingerprints
- Arcade boards
- Fonts and the page shell
- Girls and backdrops at 1x
- Routes added since the last sweep, and the plainest boards
- The mini-game stage trio
- The grids (2026-11-23)
- Lobby tiles that preview the scenes
- Canvas sharpness
- Lobby tiles for Mines, Keno and Lucky Numbers
- The 3D hero waits for the page, and skips slow connections (2026-11-23, found by re-measuring the lo
- Notes split (2026-11-23): finished entries moved to `art-done.md`, this file keeps the queue, the index of tools and a one-line index of what is done
