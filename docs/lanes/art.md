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
  Checked 2026-11-23: still blocked. `js/main.js` has 175 static game imports and no dynamic `import()` (it had 134 when the item was written), so the item waits on the ui and games lanes and is not the art lane's to take.
- [ ] Newest-game tiles, as a standing check each run: list the game ids added on main since the last tile review (`git log --since=<date> --name-only -- js/main.js` and the `id:` lines), screenshot each new tile at 390 px with the snippet in the done log, and fix any tile whose picture does not match its game. Record the date of the review in the notes so the next run starts from there.


- [ ] Gem Rush machine pictures on the slots route: `assets/machine/stage-gem.png` (1.2 MB), `stage-gem-portrait.png` (1.4 MB), `reel-velvet.png` (345 KB), the frame, plaque and bezel PNGs (about 0.2 MB each) load on the base Gem Rush route only. Export lossless WebP copies of each (ImageMagick, as `tile-sprites.sh` does for the sprites), point the `url()`s in `scene.css` at them, check that they look the same (contrast of the reel text and a screenshot at 390 and 1280 px), and measure the slots route with `weight.cjs --budget=slots:<KB>` before and after. Add the slots route to the weight budgets in `check-all.cjs`.
- [ ] Gem Rush machine at 1280 px: the machine's stage, frame and reel window are reviewed at phone width only. Take screenshots of `slots` and `slotsboost` (and `gem3d` beside it) at 1280 px, check the stage's crop, the plaque and the reel text, fix what is off in `scene.css` (the machine's rules are the last blocks), and run the contrast check at 1280 px on the three.

## Gem Rush machine (owner goal, 2026-11-23): open items

Each item names the check that proves it. Take the first open one; the others wait in order.

- [x] (done 2026-11-23, `tools/assets/gimp/glass.sh`, `assets/machine/reel-glass.png`) GIMP glass front: paint a reel-glass overlay (faint scratches and a soft diagonal glare, transparent elsewhere) as `assets/machine/reel-glass.png` with a new GIMP script next to `polish-machine.scm`, and use it as the `.reels-wrap::after` background for the base Gem Rush. Check: `tools/playtest/gem-rush-machine.cjs` reads the overlay, and `node tools/ui/audit.cjs --ids slots` is clean at 320 and 390 px.
- [x] (done 2026-11-23, `tools/assets/gemrush-spin.py`, `assets/machine/spin-gem.png`) Blender spin button: render a faceted gem-shaped spin button face (`tools/assets/gemrush-spin.py`, `assets/machine/spin-gem.png`) and use it on `.machine-gem-rush .btn-spin`. Check: the button still reads at 320 px in the audit, and the contrast audit (`node tools/ui/audit.cjs contrast`) passes on the button's label.
- [x] (done 2026-11-23, `tools/assets/gemrush-bezel.py`, `assets/machine/window-bezel.png`) Window bezel: a thin Blender-rendered gold ring framing the reel window, on the frame's `::after`. Check: `tools/playtest/gem-rush-machine.cjs` reads the bezel.
- [x] (done 2026-11-23, `tools/assets/gemrush-stage.py`, `assets/machine/stage-gem.png`) Blender stage backdrop: a dark crystal cave with faceted glass quartz prisms at the edges and a dark centre, behind the base Gem Rush (`.stage.machine-gem-rush`). The first version (plain cones) was tried and reverted: it read as party hats. Check: `tools/playtest/gem-rush-machine.cjs` reads the backdrop, the layout audit is clean, and the contrast audit is clean.
- [x] (done 2026-11-23, 320 samples in `tools/assets/gemrush-stage.py`, the render takes about two and a half minutes) Backdrop grain: the crystal backdrop shows sampling noise on the glass. Raise the samples or add a denoise pass in `tools/assets/gemrush-stage.py`, re-render, and check: the screenshot at 1280 px is free of grain on the glass, and the contrast audit is clean.
- [x] (done 2026-11-23, `css/motion.css`, `gr-halo`) Plaque halo on a win: a warm halo behind the title plaque (`box-shadow` in `css/motion.css`, on `.machine-gem-rush .plaque`) that brightens for a win of ten times the bet or more, the same trigger as the rumble. Check: `tools/playtest/gem-rush-machine.cjs` reads the halo's animation on a big win, and the layout audit is clean at 320 and 390 px.
- [x] (done 2026-11-23, `tools/assets/gimp/stage-grade.sh`, applied in place to `assets/machine/stage-gem.png`; a saturation lift and a gamma of 0.96, no vignette) GIMP stage grade: a warm vignette and a gentle saturation lift on `assets/machine/stage-gem.png`, in place, with a `tools/assets/gimp/stage-grade.sh` (GIMP batch, like `velvet-grain.sh`). Check: the contrast audit (`node tools/ui/audit.cjs contrast`) stays clean, and `tools/playtest/gem-rush-machine.cjs` still reads the backdrop.
- [x] (done 2026-11-23: the audit is clean at 320 and 390 px, and a 320 px screenshot shows every outer symbol whole) Bezel clearance QA: confirm the window bezel (`frame::after`) does not cover the outer symbols at 320, 390 and 1280 px. Check: `node tools/ui/audit.cjs --ids slots --widths 320,390` is clean, and a screenshot at each width shows the outer symbols whole.
- [x] (done 2026-11-23, `tools/assets/gimp/velvet-grain.sh`, applied in place to `assets/machine/reel-velvet.png`) GIMP velvet grain: add a fine grain and a warm vignette to `assets/machine/reel-velvet.png` in place (a `polish-machine` variant or a new script), so the velvet reads as cloth at 2x. Check: `tools/playtest/gem-rush-machine.cjs` still reads the velvet, and the contrast audit is clean on the reel symbols.
- [x] (done 2026-11-24, `tools/assets/gemrush-coin.py`, `assets/machine/coin-gold.png`, used by `flyCoins` in `js/games/slots.js`) Gold win coin: a bevelled gold coin with a ruby in its face replaces the flat lobby coin in the coin flight. Check: `tools/playtest/gem-rush-machine.cjs` reads the coin picture on a win.
- [x] (done 2026-11-24, `tools/assets/gemrush-glow.py`, `assets/machine/glow-ring.png`, behind `.hud-cell.win`) WIN counter glow: a Blender-rendered soft gold glow ring (`tools/assets/gemrush-glow.py`, `assets/machine/glow-ring.png`) behind the WIN counter, flaring as the coins land. Check: `tools/playtest/gem-rush-machine.cjs` reads the glow picture on the WIN counter, and `node tools/ui/audit.cjs --ids slots --widths 320,390` is clean.
- [x] (done 2026-11-24, `tools/assets/gemrush-crown.sh`, `assets/symbols-3d/webp/crown-halo*.webp`, used on a winning crown cell) Crown wild halo: re-render the crown symbol with a soft gold halo baked around it (`tools/assets/gemrush-crown.py`, `assets/symbols-3d/webp/crown-halo.webp`), used on a winning crown cell through `data-sym="crown"`. Check: `tools/playtest/gem-rush-machine.cjs` reads the halo picture on a crown win, and the layout audit is clean at 390 px.

### Blocked (2026-11-24)

- Phone crystal tips: the crystals show only at the cabinet's base on a 390 px phone. The cabinet covers the upper half of the stage and the dark band covers the lower part, so brighter crystals did not show. The brighter render (emission 0.8) also pushed the tagline to 3.91:1, so it was reverted (the audit is clean again on the committed picture). What would unblock it: a phone layout where the stage shows the backdrop around the controls, which is a ui-lane decision.
## Blocked

- Bulb sprite on the frame ring: a repeated bulb picture cannot follow the rounded corners of the 24 px gold ring without seams, and the earlier baked-bulb version showed the same problem (see the changelog entry for the bezel). What would unblock it: a corner-aware ring of bulbs drawn as one picture, which needs the frame to be a fixed size. The dotted border in `css/motion.css` stays until then.
- [x] (done 2026-11-24, `tools/assets/gemrush-burst.sh`, `assets/symbols-3d/webp/star-burst*.webp`, used on a winning star scatter) Star burst: a gold glow with four sparkle rays behind a winning star. Check: `tools/playtest/gem-rush-machine.cjs` forces three stars and reads the burst.
- [x] (done 2026-11-24, `tools/assets/gemrush-seven.sh`, `assets/symbols-3d/webp/seven-halo*.webp`, used on winning sevens) Lucky Seven halo: the same treatment for a winning seven (`tools/assets/gemrush-seven.sh`, `assets/symbols-3d/webp/seven-halo*.webp`), on `data-sym="seven"` cells in a line win. Check: `tools/playtest/gem-rush-machine.cjs` forces three sevens across the middle line and reads the halo on the winning sevens.
- [x] (done 2026-11-24: at rest the 1280 px screenshot shows every symbol whole, and after a forced win the glare leaves the three sevens and the win line readable; the audit is clean) Glare QA at 1280 px: the reel glass and its glare must leave the outer symbols readable on a wide screen as well as on a phone. Check: a 1280 px screenshot after a forced win shows every symbol whole and the win line readable, and `node tools/ui/audit.cjs --ids slots` is clean.
- [x] (done 2026-11-24, `tools/assets/gemrush-halos.sh`, `assets/symbols-3d/webp/<gem>-halo*.webp`; the win map covers the cherry, lemon, grape, bell, bar and diamond) Gem halos for the rest of the paying symbols: generalise `tools/assets/gemrush-crown.sh` into one recipe that builds a halo for each symbol, tinted to its sprite (`tools/assets/gemrush-halos.sh`, `assets/symbols-3d/webp/<sym>-halo*.webp`), and extend the win map in `js/games/slots.js` to the four gems and the diamond and the bars. Check: `tools/playtest/gem-rush-machine.cjs` forces a win of rubies (cherries) and reads a halo on the winning cells, and the same for diamonds.
- [x] (done 2026-11-24: `node tools/ui/audit.cjs --ids slots --widths 320,390` is clean, and a 390 px screenshot of a forced three-sevens win keeps each halo inside its cell) Halo QA at 390 px.
- [x] (done 2026-11-24: the contrast audit is clean across 452 screens, and a 1280 px forced win shows the win line and the WIN amount legible over the halo) Lit-cell contrast.
- [x] (done 2026-11-24: `node tools/assets/check-sharpness.cjs --width 390 --dpr 2` reports no soft raster images) Sharpness at 2x.
- [x] (done 2026-11-24, `js/games/slots.js` gate: the base Gem Rush and its Boost) Gem Rush Boost, the same look: the Boost is the first machine's player-favoured variant (`slotsboost`, title GEM RUSH BOOST), so it takes the velvet reel window, the bezel, the frame and the stage backdrop it shares with the base game, but keeps its own title and its boosted paytable. Check: `tools/playtest/gem-rush-machine.cjs` (with a Boost route added) reads the velvet on the Boost's reels, and `node tools/ui/audit.cjs --ids slotsboost` is clean at 320 and 390 px.
- [x] (done 2026-11-24, `tools/assets/sins-halos.sh`, `assets/sins/win/<sin>-win*.webp`, given to the sin machines through `winPictures` in `js/games/sins.js`) Seven Sins win halos: each sin symbol shows its own glow in the sin colour on a win; the check reads Pride's winning sevens.
- [x] (done 2026-11-24, `tools/assets/gemrush-logo.py`, `assets/machine/logo-gem-rush.png`, the `.logo` background; the text is aria-hidden, the h1 names the game) Blender 3D logo: render "GEM RUSH" as beveled gold lettering (`tools/assets/gemrush-logo.py`, `assets/machine/logo-gem-rush.png`), and use it as the background of the base Gem Rush's `.logo`, with the text kept in the DOM for screen readers (the `h1` stays). Check: `tools/playtest/gem-rush-machine.cjs` reads the logo picture, `node tools/ui/audit.cjs contrast` stays clean, and `node tools/ui/audit.cjs --ids slots --widths 320,390` is clean.
- [x] (decided 2026-11-24, not built: see the decision line below) Reel-top lip: a thin gold lip along the top edge of the reel window, Blender-rendered as a strip (`tools/assets/gemrush-lip.py`, `assets/machine/reel-lip.png`), drawn on `.machine-gem-rush .reels`' background so the symbols sit over it. Check: a 390 px screenshot shows every top-row symbol whole, and `node tools/ui/audit.cjs --ids slots --widths 320,390` is clean.
- [x] (done 2026-11-24: at 390 px the table shows every symbol whole, with its HD sprite; the Close button overlaps the last line of the honest-return note, which is a ui-lane modal finding, recorded in REVIEW.md) Paytable at phone width: the paytable modal shows the HD gem sprites and the symbols' names. Check: a 390 px screenshot of the open paytable shows the table whole, and `node tools/ui/audit.cjs --ids slots --widths 320,390` is clean.
- Decision (2026-11-24): the Seven Sins keep their flat illustrated look and their own backdrops. The goal is the first machine (Gem Rush); restyling the sins would be a new goal, so it is not started. Pride was checked at 1280 px: its win glow works (sins/win), and its layout is clean.
- [x] (done 2026-11-24, `tools/assets/gemrush-stage.py portrait`, `assets/machine/stage-gem-portrait.png`, `css/scene.css` at 600 px and below) Phone stage: a tall crystal backdrop for phone widths, with a darker lower band so the tagline keeps its contrast (4.5:1 and up; the contrast audit is clean across 474 screens). The crystals are quieter on a phone than on the desktop, which is the trade for readability. Check: `tools/playtest/gem-rush-machine.cjs` reads the tall backdrop at 390 px.
- Decision (2026-11-24): the reel-top lip is not built. The window bezel already frames the reels, and a lip inside the bezel would cover the top row of symbols, so it adds nothing a player would see.
- [x] (done 2026-11-24, `css/motion.css`, `gr-bezel`, the same trigger as the rumble) Bezel flash on a big win: the window bezel brightens for a win of ten times the bet or more, the same trigger as the rumble (`css/motion.css`, `.machine-gem-rush .cabinet.big-win .frame::after`). Check: `tools/playtest/gem-rush-machine.cjs` reads the bezel's animation on a big win, and `node tools/ui/audit.cjs --ids slots --widths 320,390` is clean.
- [x] (done 2026-11-24: a close 2x screenshot of the SPIN pill at 320 px shows the label whole, and the contrast audit is clean) SPIN label at 320 px: the gold SPIN pill keeps its label whole and legible at 320 px. Check: a 320 px screenshot shows SPIN whole, and the contrast audit stays clean.
- [ ] (blocked, see the Blocked section below) Phone crystal tips: the crystals above the dark band are barely visible on a phone, so brighten the tips of the portrait picture (a re-render with a stronger emission on the tips, `tools/assets/gemrush-stage.py portrait`) without lifting the lower band. Check: a 390 px screenshot shows the crystal tips clearly, and the contrast audit stays clean.
- [x] (done 2026-11-24: a 2x screenshot of the reel window reads as cloth, a fine even weave behind the symbols, not noise) Velvet grain at 2x: a 2x screenshot of the reel window shows the grain as cloth rather than as noise behind the symbols. Check: the screenshot is reviewed, and `node tools/ui/audit.cjs contrast` stays clean.
- [x] (done 2026-11-24, `css/motion.css`, `gr-bezel-crown`; the check reads it after a forced crown win) Crown tint on the window bezel: on a crown line win the bezel takes the violet tint too, the same trigger as the plaque tint. Check: `tools/playtest/gem-rush-machine.cjs` reads the bezel's animation after a forced crown win, and the layout audit is clean at 320 and 390 px.
- [x] (done 2026-11-24, a violet glow on `.hud-cell.win`; the contrast audit is clean across 492 screens) Crown tint on the WIN counter: on a crown line win the WIN glow takes the same violet tint. Check: `tools/playtest/gem-rush-machine.cjs` reads the WIN cell's background after a forced crown win, and the contrast audit stays clean.
- [ ] Listen and look (person only, in `REVIEW.md`): the sounds and the five tunes, the plaque and the velvet on a bright screen. Not ticked by the lane.

Done so far on Gem Rush: sprites, drum shading, slab, Blender frame, plaque, bezel, spin button and velvet reel window, GIMP polish and glass, five tunes, ten sounds, a dozen motion effects, anticipation and the coin flight (`tools/playtest/gem-rush-machine.cjs`).
## Asset index

Every generator in `tools/assets/` and the files it writes. Regenerating is deterministic (seeded) for the plain-Python ones.

| Generator | Needs | Writes |
|---|---|---|
| `backdrops.py` | Python | `assets/bg-gem.svg`, `bg-vault.svg`, `bg-table.svg`, `bg-pegs.svg`, `bg-crash.svg`, `bg-pusher.svg`, `bg-track.svg`, `bg-stadium.svg`, `bg-pitch.svg`, `bg-marbles.svg`, `bg-catch.svg`, `bg-stack.svg`, `bg-gemstack.svg`, `bg-breaker.svg`, `bg-whack.svg`, `bg-pairs.svg`, `bg-draw.svg`, `bg-mines.svg`, `bg-keno.svg`, `bg-lucky.svg`, `bg-swap.svg`, and `bg-sin-<name>.svg` (the slots' reel rows and the card spots also draw from `bg-gem.svg`, `bg-vault.svg`, `bg-dice.svg` and `bg-table.svg`, scoped by game class in the last blocks of `scene.css`) for the seven sins |
| `girls.py` | Python | `assets/girls/*.svg`: the eight busts and the scatter `star.svg` |
| `coinfaces.py` | Python | `assets/coin-face-gold.svg` and `coin-face-cyan.svg` (Coin Flip) |
| `horses.py` | Python | `assets/horse-1.svg` to `horse-6.svg` (the Horse Race runners) |
| `icons.py` | Python | `assets/favicon.svg` and `icon-maskable.svg`; the PNGs `icon-192`, `icon-512`, `icon-maskable-512` and `apple-touch-icon` are rendered from them (see the App icon set entry) |
| `symbols-studio.py` (with `studio.py`) | `bpy` | `assets/3d/{seven,crown,star,bars,coin-gold,gem-*}.glb` and the reel sprites `assets/symbols-3d/*.png` (pass names after `--`; `--export-only` skips the render) |
| `gemrush-frame.py` | Blender 4.0 (`blender -b --python tools/assets/gemrush-frame.py -- assets/machine/gemrush-frame.png`) | `assets/machine/gemrush-frame.png`: the Gem Rush cabinet frame, a gold 3D ring with a rounded profile and no baked bulbs (the bulbs are a dotted border in `css/motion.css`), a 9-slice `border-image` in `css/scene.css`. Polish it after with `polish-machine.sh`; deterministic, about six seconds |
| `gemrush-velvet.py` | Blender 4.0 (`blender -b --python tools/assets/gemrush-velvet.py -- assets/machine/reel-velvet.png`) | `assets/machine/reel-velvet.png`: the Gem Rush reel window, a violet velvet panel (a sheen shader, a fine weave bump and a spotlight), used as the `.reels` background (`css/scene.css`). Standard view transform, not AgX |
| `gemrush-plaque.py` | Blender 4.0 (`blender -b --python tools/assets/gemrush-plaque.py -- assets/machine/gemrush-plaque.png`) | `assets/machine/gemrush-plaque.png`: the Gem Rush title plaque, a gold 9-slice ring with four gem bezels in the corners (`css/scene.css`). Polish it after with `polish-machine.sh` |
| `polish-machine.sh` (with `polish-machine.scm`) | GIMP 2.10 | Polishes `assets/machine/*.png` in place: unsharp mask and a warm saturation lift (`tools/assets/gimp/polish-machine.sh <in> [out]`) |
| `coin.py`, `gem.py`, `symbols3d.py`, `sprite.py`, `preview.py` | `bpy` | The earlier per-model builders, kept for reference; main's studio pipeline above is the one in use |
| `gimp/polish-all.sh` (`polish.sh`, `polish.scm`) | GIMP 2.10 | Re-polishes `assets/symbols-3d/*.png` in place (sharpen and a saturation lift) |
| `tile-sprites.sh` | ImageMagick with WebP | `assets/symbols-3d/webp/<name>.webp` and `<name>-288.webp`: lossless copies of the polished sprites at 384 and 288 px (the lobby picks one by `srcset`; re-run after re-polishing) |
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
| `check-boards.cjs` | Playwright | Nothing: lists the routes whose game boards (the dice and card spots, reel rows, grids, stages) sit on a bare page with no picture behind them; a soft note in `check-all.cjs` (`--strict` exits 1 when any is bare; `--dir=<copy>` runs it on an older commit) |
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
- A share card: declined, the app is private and local and has no public address
- The hero's fallback face (2026-11-23): with Save-Data, 2g or no WebGL the sprite gems are now vivid in their own column
- A full guard run on main (2026-11-23): all 11 guards pass in 24 minutes
- Tile variety (2026-11-23): reviewed, already varied by each game's own data; no change made
- Tablet widths (2026-11-23): nothing wrong at 768 or 1024 px; two steps added to the full guard run
- Player-favoured tiles stand out (2026-11-23): an emerald ring and glow on the 22 Boost tiles
- Two sizes of the lobby sprites (2026-11-23): a 288 px copy for 1x and 2x screens, -103 KB on the lobby
- A scene recipe for the how-to (2026-11-23): six steps and three new rows in the mistakes table
- Dice and coin games: the velvet tray (2026-11-23)
- Gem Swap reef and the flatness sweep's Gem Swap pick (2026-11-23): `bg-swap.svg` on the board and the lobby tile
- Plain boards among the newest games (2026-11-23): 20 newest routes checked in the DOM; 17 already had the tray, five plain games and two single-card games now have a picture
- Three Card Poker and High-Low felts (2026-11-23): reviewed, no change (both are designed felts with a pattern and a gold rim; the flatness score read the empty placeholders)
- Lobby first load after the games lane's new games (2026-11-23): 1,405 KB at 1x and 2x, inside the 1,500 KB budget. The growth is JavaScript (398 to 442 KB, from the games lane's modules that `main.js` imports statically), not tile art (the six sprites are 206 KB, unchanged); the fix is the lazy-loading item, so no budget change
- Card placeholders on the new felt (2026-11-23): the empty card spots of the one- and two-card games (Suit Hunt, Ace or King, Top Card, Both Low, Both High, Ace Hunt, and their Boosts) now show a gold dash on the felt
- A full guard run on main (2026-11-23): all 13 guards pass in 1,898 s on the 192-route main
- Star Double and its Boost reel row (2026-11-23, found by the newest-routes check): the gem backdrop behind the reels, in the family of Cherry Scatter's window
- Progress page backdrop (2026-11-23): tried a faint gold light above the page; reverted (the section's top edge showed as a box), so no change
- Gem Rush as a machine (2026-11-23, owner goal "make the first slot more stunning"): HD sprites on curved drums in a gold slab, base Gem Rush only (`js/games/slots.js`, `css/scene.css`). Check: `tools/playtest/gem-rush-machine.cjs`. Next: sound and motion for the same machine (see the goal note below)

- Bare-board audit (2026-11-23): `check-boards.cjs` written and tested against the commits before each of today's fixes (it flagged exactly those routes); 24 bare routes found on the current 204-route main, in the queue
- Gem Rush: five tunes, sounds and motion (2026-11-23): `js/audio.js`, `css/motion.css`, `js/games/slots.js` (cross-lane, owner goal). Blender 4.0.2 installed from apt (2026-11-23) and used for the frame: `tools/assets/gemrush-frame.py` renders `assets/machine/gemrush-frame.png` (9-slice border). Check: `tools/playtest/gem-rush-machine.cjs`. Next: a second Blender piece for the plaque, and a person's listen (REVIEW.md)
- Gem Rush plaque and the GIMP pass (2026-11-23): `gemrush-plaque.py` (Blender) renders the gold title plaque with four gem bezels; `polish-machine.sh` (GIMP 2.10.36, batch) polishes both machine pieces. The cream top-edge patch was the plaque's gold gradient, not a seam; the frame's 9-slice is `stretch` (round made seams), and its bulbs are a CSS dotted border. Check: `tools/playtest/gem-rush-machine.cjs`
- Card spots on the bare page (2026-11-23): the twenty card games from the board audit now have the card family's felt and a gold dash on the empty card, one rule scoped to `.game .hl-slot:not(.felt .hl-slot)`. High-Low keeps its own table. Checked: contrast at 320, 390 and 1280 px (all twenty pass), the audit (the twenty are gone; four remain), the fingerprint check (all 208 routes match, after refreshing the twenty and the routes the lanes changed), and smoke on ten routes
- Mini-game stages (2026-11-23): Gem Echo, High Striker, Lockpick and Gem Dig (new on main) have a picture now, and Horse Race was a false positive (its lanes draw the turf; the audit now looks inside a surface). `check-boards.cjs` lists none of the 217 routes' surfaces as bare. Recorded in REVIEW.md for the features lane
- Lobby tiles for the newest games (2026-11-23): Triple Pick shows three dice, Pick a Suit two hearts, Pick a Colour two black cards, Rock Paper Scissors three hands on gold tokens, and Gem Echo's tile is a centred, full-strength square of pads
- A full guard run on the 219-route main (2026-11-24): all 14 guards pass in 2,265 s after three fixes (reels, weight, contrast), recorded in the done log
- Gem Rush tile against the Gem Rush machine (2026-11-24): the base tile now has the machine's violet and gold ring, in CSS only (the machine's pictures are too heavy for a tile)
