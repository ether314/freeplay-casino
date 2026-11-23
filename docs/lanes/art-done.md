# Art lane: what has been done

The finished entries of `docs/lanes/art.md`, moved here unchanged on 2026-11-23 so the notes every run reads stay short. `art.md` keeps the goal, the open queue, the asset index, the tools
and the pipeline, and an index of these entries (one line each). Add new finished entries to the end of `## Done log` here, then add their one-line title to the index in `art.md`.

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
- Added the table felt backdrop (`assets/bg-table.svg`) for the card and table games.
- Added backdrops for Plinko (`bg-pegs.svg`) and Crash (`bg-crash.svg`).
- Added backdrops for Pachinko and Coin Pusher, drawn into their canvases through the new `js/backdrop.js`.
- Added a turf track with a finish line for the Horse Race lanes (`bg-track.svg`).
- Gave Penalty Shootout a stadium, a perspective pitch and a goalkeeper that dives (`js/keeperart.js`).
- Redrew the Girls scatter star as a medallion that matches the busts (`girls.py`).
- Added a toy-run backdrop for Marble Race (`bg-marbles.svg`, through `paintBackdrop`).
- Drew the Coin Flip coin faces (`coinfaces.py`) and fixed the tails face never showing.
- Fixed Gem Pairs matched cards flipping back to their backs (a filter flattening the 3D card).
- Gave each of the seven Sins machines its own illustrated backdrop.
- Put the new game backdrops behind six lobby tiles, measured the canvas backdrop cost, and wrote the asset index.
- Redrew the Lucky Wheel's face (`js/wheelart.js`, driven by the game's `SEGMENTS`) with a bulb rim, hub and labels that no longer collide.
- Merged main, which had its own art track; main's versions of the shared art files were kept.
- Fixed the GLB roughness export (`studio.export_glb`), re-exported seven, crown, star and bars, and regenerated their screenshots.
- Rebuilt the crown (`symbols-studio.py -- crown`), re-polished its sprite, and made its screenshot from that sprite.
- Installed GIMP (with your approval), added a saturation lift to `polish.scm`, and polished all ten reel sprites.
- Redrew the eight girls from `girls.py`, and regenerated the model screenshots from main's GLBs.
- The lobby hero loads the Blender coin, with the old flat coin as a fallback.

## Done log (the standing queue, oldest first)

Finished items with their evidence. The open items are at the top of this file.

- [x] Table backdrop: `assets/bg-table.svg` (woven felt, a lamp pool, faint gold arcs, vignette) from `backdrops.py`, wired to `.felt` in
  `css/scene.css`. Shows on Baccarat, Craps, Dragon Tiger, Three Card Poker, Sic Bo, Dice, Hi-Lo and the roulette board (`.rt-grid`); the 3D
  blackjack table clears it. See `screenshots/stage-table.png` and `stage-table-craps.png`. Left out on purpose: card spots (every game places its
  cards differently).
- [x] Flat symbols: decided to leave them. The ten `assets/symbols/*.svg` are the hand-authored sources and already match the HD set
  (gradient body, rim shine, sparkle; checked on a contact sheet), so a generator would not change what players see.
- [x] Plinko backdrop: `assets/bg-pegs.svg` (a spotlight cone, bokeh, a warm pool behind the bins) wired to `svg.pl-board` in `css/scene.css`.
  See `screenshots/stage-plinko.png`. Checked at 1280 px and 390 px.
- [x] Crash backdrop: `assets/bg-crash.svg` (starfield, nebula, the lit limb of a planet) wired to `.crash .crash-view`. See
  `screenshots/stage-crash.png`. Checked at 1280 px and 390 px. The multiplier and the chart line keep their contrast.
- [x] Pachinko backdrop: the board is a canvas that paints its own opaque background, so CSS cannot show one. The new `js/backdrop.js`
  (`paintBackdrop`) rasterizes an SVG once per canvas size and copies it each frame, with the game's own gradient as the fallback until it loads.
  Pachinko reuses `assets/bg-pegs.svg`. A small hook in `js/games/pachinko.js` (games lane, announced). See `screenshots/stage-pachinko.png`.
- [x] Coin Pusher backdrop: `assets/bg-pusher.svg` (bronze vault panels with rivets, a lamp, a light pool where the shelf sits), drawn through
  the same helper. See `screenshots/stage-pusher.png`; real play checked (balls landed, coins sat on the shelf).
- [x] Horse Race track: `assets/bg-track.svg` (turf with mown stripes, lane rails, a start line and a checkered finish at 94%) wired to
  `.hr-track .hr-lane` in `css/scene.css`, stretched to the lane so the finish keeps its share of the width. See
  `screenshots/stage-horses.png`; a real race was run and the horses read on the turf.
- [x] Penalty Shootout: `assets/bg-stadium.svg` (floodlights, a crowd and ad boards, seen through the net; 49 KB) and `assets/bg-pitch.svg`
  (perspective stripes, goal line, six-yard and penalty boxes) wired in `css/scene.css`; a new keeper in `js/keeperart.js` (kit, gloves, hair)
  that tilts into the dive through a `--dive` variable. See `screenshots/stage-penalty.png` (idle, and a dive) at 1280 px and 390 px; four
  real kicks run, the keeper dived both ways, no page errors.
- [x] Coin Flip faces: drawn as SVG instead of studio renders (`tools/assets/coinfaces.py` writes `assets/coin-face-gold.svg` and
  `coin-face-cyan.svg`: a milled edge of beads, a beveled rim, a recessed field and a shine, with the game's own "H" or "T" still real text
  on top, engraved). Wired in `css/scene.css`. See `screenshots/stage-coinflip.png` (heads, mid-flip, tails).
  Found while checking: the tails face never showed. `bonus.css` puts `filter: drop-shadow` on `.coin3d:not(.is-flip)` and the game never adds
  `.is-flip`, and any filter flattens `preserve-3d`, so a tails result showed the heads face upside down (an H looks the same). The glow now
  sits on the faces, and a tails result shows the cyan T.
- [x] Audit of `transform-style: preserve-3d`: the Coin Flip coin (fixed above) and the Gem Pairs cards (`css/minigames.css`, features lane)
  had a `filter` on the same element, which flattens it. In Gem Pairs a matched pair flipped back to showing its striped backs, so found
  pairs could not be seen. The dimming now sits on the card's front face. Checked by matching two pairs in the live game (computed filter on
  the card is none, and the symbols stay up): `screenshots/gem-pairs-matched.png`. The DOM playing cards in Dragon Tiger, Baccarat, Three Card
  Poker and Hi-Lo were dealt and show the right faces.
- [x] Table label: Hi-Low and Dice printed the Blackjack label "BLACKJACK PAYS 3 TO 2" over their own message (the shared `.felt::before`).
  The other felt games each switch it off; these two had been missed. One line each in `css/hilo.css` and `css/dice.css` (games lane), the
  same convention. See `screenshots/table-label-fix.png` (before left, after right).
- [x] Play-through audit, batch 1 (2026-11-22): played in the headless browser, with screenshots read: roulette (a spin to its result: the
  number highlights), plinko (a ball dropped into a highlighted bin), keno (quick pick, drawn numbers and hits), mines (a gem, then a mine,
  with the other mines revealed), sicbo (a roll), slots (a spin with a payline drawn), crash (cashed out at 2.08x) and bingo (fourteen balls,
  auto-dab). No page errors and no visual defects. Observed, not changed (not art): after a lost Mines round the readout still shows
  "Profit +B0.91", the profit held before the mine; it may be intended, so a games or features lane owner should decide.
- [x] Play-through audit, batch 2 (2026-11-22): played whack (gems tapped), stack (six slabs dropped), reaction (a time recorded), catch (a gem
  basket), gemstack (four drops), gembreaker (a launch and bricks), lottery (quick pick and a draw) and the Pride sin machine (a spin with a
  payline). No page errors and no visual defects.
- [x] Sins stages: each of the seven machines now has its own illustrated backdrop, `assets/bg-sin-<name>.svg` from `backdrops.py`
  (`SIN_THEMES` and one motif each): grand columns and rays (pride), coin stacks and drifting coins (greed), flames and embers (wrath), vines
  (envy), a moonlit hillside (sloth), warm bokeh and fruit (gluttony) and falling petals (lust). Nothing occult, as before. Wired in
  `css/scene.css` over each machine's own gradient (the fallback). See `screenshots/stage-sins.png`; checked at 1280 px and 390 px. This
  answers the REVIEW.md "Sins machines share symbols" item from the other side: the symbols stay shared by design, and the machines now
  differ by look, not just by colour.
- [x] 320 px check (2026-11-22): 22 routes (the table felts, roulette, plinko, crash, pachinko, coin pusher, marbles, horses, penalty, coin flip, the
  wheel and the seven sins) measured at 320 px wide: no horizontal overflow on any (`scrollWidth` equals 320), and the screenshots show the backdrops
  scaling cleanly with no clipping or stretching.
- [x] Canvas backdrop frame cost (2026-11-22), measured in headless Chromium (software rendering, so a phone's GPU will differ):
  Pachinko, Coin Pusher and Marble Race run at a locked 60 fps (16.7 ms median, 16.7 to 16.8 ms at the 95th percentile) both before the
  hook and after it. Timed directly with a forced flush, `paintBackdrop` costs 0.05 ms per frame at pixel ratio 1, 0.28 ms at 2 and 0.60 ms
  at 3, which is less than the gradient fill it replaces (0.25, 0.84 and 2.14 ms). The one-off rasterization of the SVG costs 0.4 to 2.3 ms,
  and only the first frame uses the fallback. (A first attempt without the flush read 0.002 ms, which was only the cost of queuing the
  call, so it was discarded.)
- [x] Asset index: see the table in the "Asset index" section below.
- [x] Lobby tiles for the upgraded games: the Penalty, Marbles, Pachinko, Plinko, Coin Pusher and Crash tiles were plain gradients behind drawn shapes,
  so they lagged the games behind them. Each now has the game's own backdrop under its shapes (`.art.art-<game>` rules in `css/scene.css`), with
  the old gradient as the fallback. Horse Race is left alone: its lane strip does not suit a tile. See `screenshots/lobby-tiles.png`.
- [x] Ball shading: Plinko's ball is a lit gold sphere (a radial gradient defined in `js/games/plinko.js`, pointed to by a `.pl-ball` rule in
  `css/scene.css`, with the old flat gold as the CSS fallback), and each Pachinko ball gets a highlight and a shaded edge in its draw loop
  (`js/games/pachinko.js`). See `screenshots/balls-shaded.png` (3x pixel density, real drops: Pachinko left, Plinko right).
- [x] Blackjack card shoe (`js/bj3d.js`): the plain box under a gold slab is now a modelled shoe: a beveled wedge (tall at the back, low at the
  exit), a stack of nine cards lying on the slope, gold trim at the exit and the back and along the slope, facing the middle of the table. The
  trim uses its own warmer, less metallic gold because the table's fully metallic gold reflects the dark room and read as black on something
  this small. The cards still fly from the same `SHOE` point. See `screenshots/asset-blackjack-shoe.png` (idle, mid-deal, dealt).
- [x] Horse Race horses: the runners are now a galloping horse and jockey (`tools/assets/horses.py` writes `assets/horse-1.svg` to `horse-6.svg`: six coats,
  with silks matching the lane colours in `horses.js`, in the same order). Wired in `css/scene.css` per lane with `!important`, because `horses.js` sets each
  horse's colour as an inline background; the lane number is still real text, drawn on the saddlecloth. See `screenshots/asset-horses.png` (the six figures)
  and `stage-horses.png` (a real race mid-way); checked at 320 px (no overflow, the winner reaches the finish with its number readable).
- [x] Lobby weight of the new tile backdrops (2026-11-22): the lobby now fetches five more SVGs for the tiles (stadium 49 KB, crash 14 KB, marbles 11 KB,
  pusher 11 KB, pegs 4 KB: 90 KB raw). `nginx.conf` gzips `image/svg+xml`, and they compress to 13.6 KB together (the stadium to 6 KB), so no trimming is
  needed. (The plain `python3 -m http.server` route does not gzip, so it sends the 90 KB raw.)
- [x] Horse Race lobby tile: the tile drew four coloured bars in the first four runners' colours; they are now those four horses (`.art.art-horses .hr-tile` rules
  in `css/scene.css`, with the specificity raised because `horses.css` loads later and kept the old 16 px height). See `screenshots/lobby-tile-horses.png`.
- [x] Regression guard for flattened 3D: `tools/assets/check-3d-flat.cjs` visits every route (146) and lists any `preserve-3d` element that also has a flattening
  property. Its first run found that the Coin Flip fix was too narrow: ten more games share `.coin3d` and had the same filter (quadheads, tripleheads,
  majoritycoins, exactlytwo, coinmatch3, mixedcoins, doubleheads, tailseven, headsred, headshigh), so every tails coin in them showed the heads face. The coin
  rules in `css/scene.css` are now scoped to `.coin3d`, not `.cf-screen` (`html .coin3d:not(.is-flip)` breaks a specificity tie with `bonus.css`). On its first run the guard flagged
  23 elements in those ten games; after the fix it reports 0 flattened on all 146 routes. Checked in the live games: Triple Heads shows three cyan T coins for "T T T", and Exactly Two shows H, T, H
  (`screenshots/coins-tails-fixed.png`). Run it after any change to a 3D flip: `node tools/assets/check-3d-flat.cjs [routeId ...]`.
- [x] Play-through audit, batch 3 (2026-11-22): one round each of tworeel, sixsymbols, lucky5, ladder, overunder, samecolor, coinstreak, acehunt, bellbonus and
  stardouble. No page errors and no defects. A faint dash on some reels (Twin Reels, Bell Bonus, Star Double) looked like a bug but is deliberate: the reel strip
  contains blank stops (`null`), which the odds depend on.
- [x] Play-through audit, batch 4 (2026-11-22): one round each of slotsboost, vaultboost, boostdice, pickboxboost, tripleboost, pickbox, triple, reddog, fivecard
  and twodice. No page errors and no defects. (Boost Dice's active mode button looked dark in one capture; that was the hover state after the script's click, and
  at load it matches Dice exactly.) Four batches, 36 games, found no further defects.
- [x] Asset link check: `tools/assets/check-assets.cjs` (static pass: every literal `assets/...` path in js, css and index.html exists, with template and folder
  prefixes treated as references to the whole folder; crawl pass: every route plus the lobby, reporting any 4xx or failed request; and a report of unreferenced files).
  On main it finds nothing wrong: 36 literal paths exist, 146 routes plus the lobby load with no failing request, and the only unreferenced files are the two font
  licence texts, which should stay. Proven both ways: with `assets/bg-pitch.svg` removed it reports MISSING and a 404 on the penalty route (exit 1), and with it restored
  it is clean (exit 0). Its first version had two bugs of its own (it read `tools/assets/horses.py` in a comment as a missing asset, and a bare `assets/` in a comment made
  every file look referenced), both fixed before this entry. `--static` skips the crawl; `--routes=a,b` limits it.
- [x] App icon set: the favicon was a flat two-shape crown, and there was no touch icon, theme colour or manifest. `tools/assets/icons.py` now draws a jeweled gold crown with a
  glow on the brand violet (`assets/favicon.svg`, rounded) and a full-bleed `assets/icon-maskable.svg` with the crown inside the safe zone. The PNGs are rendered from them
  with `render-svg.cjs` and ImageMagick: `icon-192.png`, `icon-512.png`, `icon-maskable-512.png` and `apple-touch-icon.png` (180). `assets/manifest.webmanifest` lists them
  (in `assets/`, not the repo root, because the Dockerfile copies only `index.html`, `css`, `js` and `assets`), and `index.html` gains a `theme-color` meta and the touch-icon
  and manifest links. Chrome's own manifest parser reports no errors and resolves all four icons. See `screenshots/asset-icon.png` (both versions, and the icon at 16, 32 and
  64 px). To regenerate the PNGs: `python3 tools/assets/icons.py`, then `node tools/assets/render-svg.cjs 512 512 <dir> assets/favicon.svg assets/icon-maskable.svg` and resize.
- [x] Reproducible screenshots: `tools/assets/shot.cjs <out-dir> <width> <height> [--prefix=stage-] [routeId ...]` screenshots each route as it loads (every route linked from
  the lobby when none are named) and prints any page error. Used here for a full sweep of all 146 routes at 800 px, read on seven contact sheets: no broken layouts and no
  defects. It serves the working directory itself, so run it from the repo root.
- [x] Reduced-motion audit (2026-11-22): with `prefers-reduced-motion: reduce` emulated, a round each in Penalty Shootout, Coin Flip, Horse Race and Pachinko completed
  correctly with no page errors; the keeper, coin and horses showed near-zero transition durations (1e-05s) and no running animations, and the canvas backdrop is static.
  The site's global reduced-motion rule already covers them, so the explicit keeper rule added earlier is redundant but harmless.
- [x] Lit pegs: Plinko's pegs use a radial gradient defined in `js/games/plinko.js` (flat gold kept as the fallback in the same `fill`), and Pachinko's pins are drawn from one
  pre-rendered stud sprite per pixel ratio instead of a path each (so it is cheaper per frame, not dearer). See `screenshots/pegs-lit.png`. Frame rate is unchanged (below).
- [x] Scratch foil: a glitter layer (four tile sizes of pin-prick sparkles, so the pattern does not visibly repeat) and a soft diagonal sheen, on `.sc-cell .sc-foil::before` in
  `css/scene.css` (scratch.css uses `::after`, so `::before` was free). It lives on the foil, so it goes when the foil is scratched. See `screenshots/scratch-foil.png` (a live
  card before and after scratching three cells); no overflow at 320 px.
- [x] Chip and coin art audit: the coin icon beside the balance is the studio's raised-₿ coin and needs nothing. The bet chips had a bug: `app.css` meant each chip to have white
  edge spots (`.chip::before`) but masked them with `radial-gradient(circle, ...)`, and a bare `circle` sizes to the farthest corner, so the mask's 74% mark sat about 31 px from
  the centre of a 30 px chip and hid the whole layer. One rule in `css/scene.css` uses `closest-side` and moves the band to the outer 12%, outside the white ring, so the spots
  show on every chip in every game. Only bet chips use `.chip` (`st-chip` and `jump-chip` are other classes). See `screenshots/chips-edge-spots.png` (before above, after below);
  checked at desktop and 320 px width, and the selected chip's gold outline is intact.
- [x] Lobby hero gems: the hero's 3D ruby and diamond and the Gem Rush tile's sprites agree on colour (deep red, white-lilac) and relative size. Checking found a real defect
  instead: at desktop widths the hero canvas is portrait and the card clips it, and the diamond's orbit (`cos(t*0.8)*1.4 + 0.2`) swung it past the visible edge, so it was cut
  off by the card's right edge in 11 of 40 frames sampled across its 7.9 s orbit (1280 px). At 800 px and 390 px the old orbit was never clipped (the canvas is wider there), so
  it was a desktop-only problem. The orbit is now `cos(t*0.8)*0.95 - 0.05`: 0 of 40 frames touch any visible edge at 1280, 800 and 390 px. The visible limit is about +-1.47
  world units at the coin's depth and less toward the camera, and the diamond is about 0.95 wide, hence the new amplitude. See `screenshots/hero-orbit.png` (six frames across the
  orbit). The measurement is now a guard: `node tools/assets/check-hero-orbit.cjs [width ...]` (default 1280, 800 and 390) samples 40 frames over the orbit, analyses them in the page,
  and exits 1 if model-coloured pixels touch a visible card edge. It reports 13 of 40 frames cut off on the old code (11 in my first run: sampling timing varies) and 0 on the fix.
- [x] Card-game lobby tiles: the 28 tiles that use `.art-rl` (card games, the roulette tile) were a plain green gradient while the games they open have the lamp-lit felt. One rule in
  `css/scene.css` lays `assets/bg-table.svg` under their cards, with the old gradient as the fallback. See `screenshots/lobby-tiles-felt.png`.
- [x] Dice lobby tiles: the 32 `.art-dice` tiles are now on a quilted crimson velvet tray with a gold rim line and a pool of light (`assets/bg-dice.svg` from `backdrops.py`, 50 KB raw and
  5.7 KB gzipped, wired in `css/scene.css` with the old violet gradient as the fallback), so the cream dice pop. See `screenshots/lobby-tiles-dice.png`.
  Cost, measured: scrolling the Table games list (9,664 px in 4 s, headless software rendering, so a worst case) gave a mean of 113 frames with no tile backdrops, 104 without the
  felt and dice rules and 99 with everything, four interleaved runs each with overlapping ranges: about 12% fewer frames at that extreme, on a page whose 95th-percentile frame was already
  about 100 ms before any of this. The lobby tile backdrops total about 20 KB gzipped. Not measured on a phone or a real GPU. If it ever matters, the lever is `content-visibility: auto` on
  the tiles (a ui-lane change) or pre-rasterized images in place of the SVGs' filters.
- [x] 3D reel motion check (2026-11-22): `tools/assets/check-reels.cjs` forces a known spin (the five stops queued as the next RNG draws), computes the expected grid and wins with the game's own
  `gridAt` and `evaluate`, spins Gem Rush 3D, Gem Rush 3D HD and Vault Rush 3D (a win and a no-win each), and asserts that the win line names every expected count (or says "No win"),
  and that the reels moved mid-spin and were at rest afterwards. It also writes the drums at rest beside the expected symbols for a person or agent to read: I read the pairs for all six spins: 60 of 60 cells matched across Gem Rush 3D and the HD game (two spins each), 15 of 15 in Vault Rush's no-win spin, and every cell the win lines
  left visible in its win spin (the glow hides a few). See `screenshots/reels-landing-check.png`. The assertions pass on main and fail (11 failures, exit 1) when the game ignores the
  forced RNG, so a pass means something. The motion rule first used one pair of frames and a random starting grid made it flaky (a short-travel spin read 10.9), so it now uses the largest
  change between any two mid-spin frames. Not covered: a person watching the spin for feel, and the flat DOM-reel machines (Gem Rush, the seven sins and the girls machine all mount `slots.js`, not these drums), which
  are next in the queue. (An earlier draft of this entry said the sin machines share the 3D engine: they do not.)
- [x] Flat reel landing check: `node tools/assets/check-reels.cjs --flat` runs the same forced spin on the ten machines that mount `slots.js`: Gem Rush, Gem Rush Boost, the girls machine and the
  seven sins (a win and a no-win each, 20 spins). Their reels are DOM `<img>` strips, so it reads the landed `src` of all 15 cells from the page and compares them with the expected grid
  through each machine's file map (the sins' star and crown are their own seal and halo), checks the balance moved by exactly the win minus the bet, that reels were marked spinning
  300 ms in and none at rest, and that there were no page errors. Result on main: 300 of 300 cells match and every balance is exact (the boosted win of 566.5 cents is paid as 567).
  Negative control: with the forced RNG ignored it reports 278 failures (exit 1). Two bugs of my own had to be fixed first (a closure variable lost when the file-map function was sent to the
  page, and a float expected win): both were in the tool, not the games. `--3d` and `--flat` select one half.
- [x] One command for the guards: `node tools/assets/check-all.cjs [--quick]` runs `check-assets.cjs`, `check-3d-flat.cjs`, `check-hero-orbit.cjs` and `check-reels.cjs` in turn, prints one line each and a
  verdict, shows the tail of any that fail, and exits 1 if any do. `--quick` (about 3 minutes: the static asset check, the 3D-flip check on the 14 routes that have one, the hero at 1280 px and the
  3D reels) passes on main; the full run is about 11 minutes. With `assets/bg-pitch.svg` removed it reports `FAIL assets ... 1 missing asset path(s)` and exits 1. `check-assets.cjs` gained a
  one-line verdict so the runner has something to show. Run it after changing any art, a 3D flip, the hero or a reel game.
- [x] Hero rendering off-screen (2026-11-22): measured by counting WebGL draw calls over 3 s (headless Chromium, 1280 px): 328 with the hero in view and 288 with it scrolled out of view, so it
  did about 88% of the visible work for a scene nobody could see. `js/hero3d.js` now watches its container with an `IntersectionObserver` (80 px margin) and skips drawing when it is out of
  view: 0 draw calls scrolled away, 328 in view (unchanged) and 312 right after returning. The orbit clock is `performance.now()`, so it carries on with no jump. Checked: the orbit guard still
  passes at 1280 and 390 px, three lobby-to-game round trips leave exactly one canvas in the lobby and none in a game with no errors, and the smoke test. Not measured on a real phone
  (battery or heat); the gain is in the work not done.
- [x] Contrast of text over the new backdrops (2026-11-22): `node tools/assets/check-contrast.cjs [--width=1280] [--json] [routeId ...]` lists every visible text element (its own text lines, not the element's
  box), screenshots the page in a tall viewport with the text made transparent, and computes the WCAG ratio between each text colour and the pixels actually behind it; an element fails if its
  10th-percentile ratio is under 4.5 (3 for large text). Disabled controls are skipped (WCAG exempts them). Its first versions had four bugs of their own, found by checking its output against the page:
  it sampled a chip's whole box (its white ring read as white text on white), it measured gradient-painted text (transparent by design), it read the CSS `color` of SVG text instead of its `fill`, and it
  sampled slivers of text cut by the viewport edge. The figures below are from the corrected tool; an earlier version of this entry quoted overcounts (25 failing before, 17 after).
  Over 28 routes and 696 text elements at 1280 px: **23 elements failed on the code from before this session's art, and 0 fail now**, none new or worse at any point. Mine to fix were the felt's lamp pool
  lightening the cloth behind light labels (a dimmer felt, lamp and betting arcs in `backdrops.py`) and horse numbers spilling off the saddlecloth (a larger cloth and a smaller number in `horses.py`).
  The rest were already failing and are fixed here too, each with one small change: `--muted` and `--gold2` lightened inside `.felt` only (Dragon Tiger's VS and labels, Three Card Poker's labels, Dice's caption
  and scale), dark labels on the amber, green and pink Plinko bins (`plinko.js`), dark numbers on the Marble Race picks (`marbles.css`), and a darker brown on gold buttons (Hi-Lo's Deal). See
  `screenshots/felt-text-contrast.png`. Now in `check-all.cjs`. At 390 px it still finds the "TOTAL BET" label on the 3D slots at 2.6 to 3.2:1; that fails identically before this session's art, so it is queued below.
- [x] Phone-width contrast (2026-11-22): `check-contrast.cjs --width=390` and `--width=320` over all 28 routes. At 390 px the "TOTAL BET" label on the 3D slots measured 2.6 to 3.2:1, identical before this session's
  art: the SPIN button's gold glow spills onto it, so the HUD labels (`.hud .label`, in `css/scene.css`) are a lighter lavender, which clears it. At 320 px two more of mine showed: Dragon Tiger's TIGER label (the felt's
  centre is its brightest part and `cover` puts it behind the label on a tall narrow felt; the cloth's centre is darker, the lamp dimmer still) and the Envy tagline (bokeh and leaf sheen behind it, dimmed in `backdrops.py`).
  Result: 0 failing at 320, 390 and 1280 px over 28 routes. The full `check-all.cjs` now includes a 320 px contrast pass. See `screenshots/felt-text-contrast.png` (Baccarat and Dragon Tiger at desktop width, Dragon Tiger at 320 px).
- [x] 3D game scenes off-screen (2026-11-22): counting WebGL draw calls over 3 s (headless, 1000x600), a scene scrolled fully out of view drew exactly as much as one in view: Gem Rush 3D 1920 in view and 2016
  away, Blackjack 512 and 512, Roulette 3180 and 3180. `js/three-kit.js` has a new `trackOnScreen(el)` helper (an `IntersectionObserver` with an 80 px margin; reports on screen where the API is missing), and `gem3d.js`
  (so Gem Rush 3D, the HD game and Vault Rush 3D), `bj3d.js` and `wheel3d.js` now skip only `renderer.render` while off-screen: 0 draw calls scrolled away in all three, in-view rates unchanged. The hero uses the same helper
  instead of its own copy. The logic and animations deliberately keep running: the games await them (a card flight, a spinning reel, the wheel tween), so freezing them would hang a round if someone scrolled away mid-deal.
  Tested exactly that: a round started and the scene scrolled away at once finished in all three (a 3D spin ended with the balance moved, Blackjack reached "Hit, stand or double?" / paid a blackjack, Roulette gave
  "0 green. No win this time."), the same as on the code from before the change, and the scenes look right after scrolling back (`screenshots/scenes-after-scroll.png`). The 3D reel guard and the hero orbit guard still pass.
  Not measured on a real phone (battery, heat).
- [x] Crown GLB weight (2026-11-22): **3.0 MB to 761 KB (75% smaller), not the under-500-KB I aimed for, because that cost visible quality.** `studio.export_glb` has a new `max_tris` option that exports a throwaway decimated
  copy of the mesh when it is over budget, so the sprite is still rendered from the full model (an export-only run leaves `assets/symbols-3d/crown.png` byte-identical); `symbols-studio.py` sets `GLB_MAX_TRIS = {"crown": 30000}`
  (the crown is 134,144 triangles: about 25 subdivided parts). I tried budgets of 12,000, 30,000 and 50,000 and rendered each beside the original in one three.js scene with the same light and view
  (`screenshots/asset-crown-glb-budget.png`: original, 50k, 30k, 12k): 12k is 349 KB but the gold band shows blotchy flat panels (5.9% mean pixel difference from the original), 30k is 761 KB and looks the same as the original (2.9%),
  50k is 1.2 MB and no better (2.8%). The shipped file was re-rendered and is 0.05% from the 30k test. A first comparison put the two crowns at opposite sides of a perspective camera, which made them look rotated
  differently, so the test was redone with both at the same position. The GLB exporter is not byte-deterministic (two exports of the same budget are the same size but differ in a few bytes), so re-exporting changes
  the file without changing what it draws. Nothing loads the crown GLB, so this only saves repository weight.
- [x] Lobby contrast and overflow (2026-11-22): `check-contrast.cjs` takes `--height=` and `-` for the lobby (about 9,700 px tall, so a 12,000 px viewport sees it all). At 1280, 390 and 320 px the lobby has 568, 178 and 177
  text elements; 3 failed, and the same 3 failed identically on the code from before this session's art, so none of my 60 tile backdrops caused a failure. Two were false positives: the Chuck-a-luck tile's tilted dice glyphs are
  dark on cream (verified by eye), but the tool sampled the tilted glyph's axis-aligned box, which takes in the tile behind it, so **the tool now skips text inside rotated elements and counts them** (104 of the lobby's 568
  at 1280 px are tile art text such as card ranks and dice, not measured, and read fine by eye). The third was real: white 14px text on the light end of the active filter chip's gradient measured 4.15:1, so `.filter.on` in
  `css/scene.css` starts a little deeper (`#8655f2`). The lobby now passes at all three widths, and has no horizontal overflow at 320, 390, 768 or 1280 px. Re-running the 28 game routes after the skip: still 0 failing at
  1280 px, and the only text skipped as rotated is one element on Coin Flip. At 320 px the Envy tagline measured 4.48:1 on one run (the twinkling sparkles move it by a hair); Envy's centre is now a touch darker, and four repeated
  runs plus 390 and 1280 px all pass. The lobby is in `check-all.cjs` (1280 px in the quick run, 1280 and 320 px in the full one).
- [x] Tidy this file (2026-11-23): the standing queue was 205 lines of finished entries with the open items buried in them. `## Open queue` is now at the top, the finished entries moved unchanged to `## Done log` at the end (a script checked
  that every one of the 52 items' text survived: 48 finished and 4 open), and the asset index, tools and pipeline sections are untouched.
- [x] README: `README.md`'s Asset tools section now lists the plain-Python generators and the guards (`check-all.cjs --quick` and what each guard catches), five lines, after a pull.
- [x] Girls scatter: the ninth file, `assets/girls/star.svg`, is the Girls machine's scatter, not a bust, and was a plain gold star that did not
  match the rim-lit medallions. `girls.py` now draws it too: a faceted gold star with sparkles on the same medallion. The eight busts regenerate
  byte for byte the same. See `screenshots/girls-busts.png` (all nine) and `girls-reels-scatter.png` (two scatters landed on the reels).
- [x] Contrast of every route (2026-11-23): `check-contrast.cjs --all` takes every route linked from the lobby (146). First run at 1280 px: 3,949 text elements, 19 failing, all one pattern: the pale-lavender "—" placeholder in the cream reel
  cells of the single-line slots (Triple Seven, Wild Triple, Bell Bonus, Star Double, Twin Reels and their boosts) at 2.1:1. Their games draw those cells with an inline `background:#fff8e6`, so one attribute-selector rule in `css/scene.css`
  (`[style*="background:#fff8e6"] .muted`, a deeper violet at about 5:1) fixes all seven without editing seven games-lane files. At 320 px one more appeared once (Star Pair Boost's pay chip at 3.95:1) and then passed in isolation, before
  and after this session's art: the ambient floating-dust canvas puts a bright speck behind a letter at random, so **the checker now hides it while measuring** (three repeated runs of that route pass). Final: **0 failing on all 146
  routes, at 1280 px (3,949 elements, 29 in rotated art skipped) and at 320 px (3,445 elements)**. The full `check-all.cjs` measures every route at 1280 px (now about 20 minutes); the quick run measures eight routes and the lobby.
- [x] How to add art for a new game (2026-11-23): `docs/lanes/art-howto.md` is a two-page guide for the next agent: the steps (look, draw with a generator, wire a DOM game, a canvas game and a lobby tile, keep text readable, 3D rules, guards,
  recording), a table of the nine mistakes made this session with how each showed and what now catches it, and four habits (measure rather than assume, test a check against code it should fail on, compare with the code from before your change,
  say what a fix did not do). It is linked from this file's Goal section and the README's Asset tools. While writing it I re-read my own entries and corrected two overstatements: "overcounted twice" (it was five different causes) and the
  hero diamond's "a quarter of its orbit" (11 to 13 of 40 frames, so a quarter to a third).
- [x] Lobby first-load weight (2026-11-23): measured with a gzip server that mirrors `nginx.conf` (html, css, js and svg compressed, counting the bytes sent), a cold 390 px load of the lobby: **2.44 MB in 313 requests before this session's art,
  2.48 MB in 329 after it (+37 KB: 20 KB of backdrops, 4 KB css, 10 KB js), and 1.46 MB in 329 with the change below (-41%)**. The cost was never the backdrops: six sprite PNGs were 1.33 MB, 54% of the page, at 384 px and 150 to 260 KB each, drawn at 92 to 129
  CSS px. Two things I tried first did not work, and I reverted them: `loading="lazy"` on the tile images and building the hero's fallback gems only when WebGL fails changed nothing, because the tiles use those same sprites near the top of the page, so
  they were never wasted downloads; my hypothesis that 0.8 MB of hidden hero sprites were pure waste was wrong. A 256 px resize of the PNGs saved only 48% and softened the largest sprite at 3x density. What worked: `tools/assets/tile-sprites.sh` writes
  lossless WebP copies at the full 384 px (`assets/symbols-3d/webp/<name>.webp`, 1.33 MB to 0.32 MB for the six the lobby loads; all ten 2.17 MB to 0.52 MB), and `js/lobby.js` (ui lane, one line) points `sym3` at them. The PNGs are 16-bit and WebP is 8-bit, so
  they are not bit-identical: as 8-bit images they differ by an RMSE of about 0.1%; and the lobby tiles captured with animations frozen differ by 0.06% at both 2x and 3x density (an earlier 5% was just the floating sprites, which move between captures).
  See `screenshots/lobby-sprites-webp.png` (PNG above, WebP below, at 3x). All 22 sprite images decode at 384 px with no failed request. The 3D games were switched to them next: see the "WebP sprites in the 3D games" entry.
- [x] WebP sprites in the 3D games (2026-11-23): `gem3d.js` (which Gem Rush 3D HD and Vault Rush 3D and its boost mount) now loads its reel textures from `assets/symbols-3d/webp/*.webp` through `symbolTexture`'s existing extension argument, and the paytable icons in
  `gem3d.js` and `vault3d.js` use them too: three references in two games-lane files. Cold-load weight at 1280 px: **Gem Rush 3D HD 2,832,656 to 1,361,912 bytes (-52%), Vault Rush 3D 2,896,174 to 1,379,346 (-52%)**, the nine sprites 1.94 MB to 0.47 MB. The classic
  Gem Rush 3D uses flat SVGs and is unchanged (0.9 MB). Proof: the forced-spin reel check passes on all three games (a texture that failed to load would hang the game, not pass), I read the drums against the expected grid for both a HD and a Vault spin
  (all 15 cells match: `screenshots/games-webp-reels.png`), and the paytable icons decode at 384 px with no failed request in Gem Rush 3D HD, Vault Rush and Vault Rush Boost (9, 8 and 8 icons).
- [x] A minified three.js: measured, not applied, parked for the owner (2026-11-23). In a scratch folder esbuild shrinks the two files from 292 KB and 130 KB gzipped to 106 KB and 92 KB (223 KB less on every 3D load, all 448 and 443 exports and the import intact). The step that would overwrite
  the vendored files was blocked by the permission system ("Undermining Oversight"): a locally built minified copy of third-party code is harder to review than the official files. I did not look for another way to make the change. The finding, the saving and the exact
  commands are in `REVIEW.md` under Art (open), unticked, for the owner to approve or decline; nothing in the lane waits on it.
- [x] Route weight sweep (2026-11-23): `node tools/assets/weight.cjs [--width=390] [--json] [--budget=...] [routeId ...]` loads each route in a fresh browser context through a server that gzips html, css, js and svg as `nginx.conf` does and counts the bytes it sends. All 147 pages (the lobby and 146 routes) at 390 px, 4 s each:
  the median and the lightest route are 455 KB, 135 routes are under 470 KB, and only seven are over 600 KB: the lobby 1,428 KB, Vault Rush and Vault Rush Boost 1,347, Gem Rush 3D HD 1,330, Gem Rush 3D 876, Blackjack 3D and Roulette 3D 867. Those seven are the ones this session's earlier items already cut or knew about (reel sprites, tile sprites, three.js 412 KB).
  The floor is the same everywhere: 396 to 398 KB of gzipped JS in 282 to 329 requests, 47 KB of CSS, 10 KB of fonts. `js/main.js` has 148 static imports (140 of them game and minigame modules) and no dynamic `import()`, so opening Dice loads the code of all 140 games: core `js/*.js` 57 KB gzipped, `js/games/` 326 KB, minigames and features 15 KB.
  That is the largest saving left (about 340 KB, 75% of a typical route) and it needs a router change in `js/main.js`, which the ui and games lanes own; I did not make it. The finding and a design (import a game's module when its route is first opened, behind the existing router) are in `REVIEW.md`. A hypothesis that lazy or conditional hero sprites would save lobby bytes was wrong
  (no gain measured) and was reverted. Guard: `check-all.cjs` now runs `weight.cjs` on the lobby, Vault Rush, Gem Rush 3D HD, Gem Rush 3D, Blackjack 3D and Dice with limits about 10% above what they measured (1600, 1500, 1500, 960, 960, 520 KB). Negative control: a 1,000 KB limit on the lobby exits 1 with `OVER BUDGET (lobby): 1428 KB`; the real limits pass.
- [x] Layout fingerprints (2026-11-23): `node tools/assets/fingerprint.cjs --update | --check [routeId ...]` stores, for each of the 147 pages at 390 x 844 (Math.random seeded, ambient dust hidden, CSS animations finished or cancelled, the lobby every 3,000 px of its 46,000 px), an 8 x 16 grayscale thumbnail
  of one byte a cell as 256 hex characters plus the page's scroll height, in `tools/assets/fingerprints.json` (52 KB, 16 KB gzipped, no images). `--check` loads every route again and lists the ones that moved beyond that route's tolerance, most changed first (exit code 1; `--json` also gives every route's distances).
  Tolerances are measured, not guessed: `--update` loads each route three times and sets the limit to three times its own drift between loads, with floors of 0.6% mean picture, 8% for one block and 6 px of height. 132 routes sit on the floors; the 15 animated ones (the seven Sins machines, Gem Rush 3D and HD, Slots and Slots Boost, Vault Rush and Boost,
  Girls, Gem Swap) got up to 3.7% and 49%. Two full checks in a row on unchanged `main`: 147 of 147 match, twice (about 2 min 40 s each; an update takes about 8 min).
  What it sees, from changes made to a scratch copy and checked on 12 routes: `box-sizing: content-box` everywhere 12/12 (+60 to +94 px, 4 to 17%); every button's font raised to 22px 12/12; 30 px of margin on `.btn-primary` 9/12; the felt backdrop `bg-table.svg` deleted 4/12 (the lobby, Baccarat, Hilo, Dice: 1.0 to 1.6%);
  6 px of margin on the same buttons 3/12. What it does not see: text colour (0/12 for black `.hud .label` text: that is `check-contrast.cjs`'s job), most 6 px nudges, anything below the first screen except in the lobby. A first version with 4-bit cells missed the deleted backdrop (all four under its 4% floor);
  8-bit cells and the lower floors fixed it, and I re-ran every control afterwards. In `check-all.cjs` (full run only) it is a `note` step: moved routes are listed but do not fail the run, because any lane's change can move a screen and a stale baseline must not block someone else's merge. After you change a screen on purpose:
  `fingerprint.cjs --update <routeId ...>` and commit `fingerprints.json` with the change. The baseline was taken at `main` 5819fe0.
- [x] Arcade boards (2026-11-23): a screenshot sweep of the nine plain-panel arcade routes at 390 and 1280 px (`/tmp` contact sheet, not kept) put Gem Catch and Stack Tower last: an empty dark stage with a button on it. Gem Catch is now a crystal cave (`assets/bg-catch.svg`: stalactites across the top,
  two soft shafts of light, crystal clusters low at the sides, the middle lane left dark so gems, crowns and bombs read) and Stack Tower a city at dusk with a tower crane and a moon (`assets/bg-stack.svg`). Both are drawn by `backdrops.py` at 900 x 600 (24 KB and 26 KB raw, 4.4 KB and 4.0 KB gzipped), so one picture covers
  a phone's tall stage (the middle 55%) and a desktop's wide one (nearly all); the first version, 600 x 700, lost its stalactites and crystals on the desktop stage and was redrawn after I saw that. Wiring is one block at the end of `css/scene.css`: the picture sits on `.mg-stage`, chosen with `.mg:has(.gc-field)` and `.mg:has(.st-board)`
  (a browser without `:has()` keeps the old panel), Gem Catch's opaque field gradient is cleared, and the start overlay is lightened at its edges. No game file changed. Checked: `check-contrast.cjs` on both routes at 1280, 390 and 320 px (0 of 16 to 19 text elements under the threshold, each width), the static asset check,
  the smoke test on the two games and ten more (12 of 12, no page errors), and played a few seconds of each (`screenshots/arcade-boards.png` idle and in play at 390 px, `arcade-boards-desktop.png` at 1280 px). The fingerprint tool's first real use: a full check before refreshing the baseline flagged exactly one route, `catch`
  (0.89% against 0.60%); `stack` did not move past its limit because the start overlay hides most of the new picture, which is the tool's stated blind spot. I refreshed both fingerprints. Not done: the other seven arcade routes (queued above).
- [x] Fonts and the page shell (2026-11-23): `node tools/assets/css-coverage.cjs` (Chromium's CSS coverage over all 147 routes at 390 and 1280 px, `--unused=<file>` for the biggest unused rules) and `node tools/assets/paint.cjs` (first paint and "on screen" on a throttled connection). Findings: the font is one 10.4 KB woff2 (`lilita-one.woff2`,
  `font-display: swap`, fetched by 147 of 147 routes, so nothing is fetched and unused; Inter appears only in the README's Blender note); of 155.7 KB raw (47.5 KB gzipped) of CSS in 29 files, 25 of the sheets are 0% used by the median route, and 58.5 KB (38%) is used by no route at either width, mostly later state (the bonus wheel, modal, toast,
  card backs, win keyframes), not dead code. On Fast 3G (1.6 Mbit/s, 150 ms, HTTP/1.1) first paint of Dice is 8,276 ms with the 29 sheets, 7,548 ms with one concatenated file and 7,628 ms with only Dice's four: CSS costs about 0.7 s of it. The larger finding, from the same tool: the 8.2 s is almost all JavaScript. A scratch copy of `main` with game modules loaded on first visit
  has Dice on screen at 2,135 ms (-74%), 283 requests down to 55, all 147 routes matching their fingerprints and 18 spread routes passing the smoke test; `tools/assets/lazy-games.py` makes that change (a dry run by default) and was run on a scratch copy only, because `js/main.js` is shared and the diff is 266 lines. Both findings, with the numbers and the commands to verify, are two unticked
  `REVIEW.md` items for the ui and games lanes, who read it at the start of each run. A first version of the paint probe polled `#view`, which does not exist (the app renders into `#main`): it timed out instead of giving a wrong number, and was fixed.
- [x] Girls and backdrops at 1x (2026-11-23): the premise (a soft, heavy portrait or backdrop) did not hold. The nine girls are 200 x 200 SVG at 2.7 to 3.7 KB each, drawn at 62 to 64 px, and the 30 backdrops are SVG of 1.7 to 6.0 KB gzipped, so both are sharp at any pixel ratio; the Pretty Girls reels look crisp in a 2x screenshot
  (`screenshots/girls-2x-check.png`). What I built instead is the check that answers the question for all future art: `node tools/assets/check-sharpness.cjs [--width=390] [--dpr=2] [--all] [routeId ...]` loads every route on a 2x screen and measures each raster `<img>` (file pixels against the screen pixels it covers; SVG skipped): under 0.9 is SOFT (exit code 1),
  over 4 at its largest draw is HEAVY (listed with its size, not a failure). Over all 147 routes at 390 px and at 1280 px, both at 2x: six raster images in all, the lobby's WebP sprites at 1.5 to 1.8 file pixels per screen pixel (sharp, and not wasteful); everything else is vector, canvas or WebGL. Controls: shrinking `ruby.webp` to 96 px gives
  `SOFT ... 0.45` and exit code 1; forcing every sprite to 30 px gives three HEAVY lines at 5.4 to 6.4 and exit code 0. In `check-all.cjs` (the lobby in the quick run, every route in the full one; about 2 minutes). It sees `<img>` elements only: the canvas games are the next item.
- [x] Routes added since the last sweep, and the plainest boards (2026-11-23): the games added since 2026-11-22 (Vault Key, Star Pair and its Boost, Ace First and its Boost, Low Three Boost) are card or dice tables that already sit on the felt or velvet, so none was plain. Instead I ranked all 146 routes at 390 px by how flat their game area is
  (the standard deviation of the grayscale pixels, `convert shot.png -crop 390x500+0+260 -format "%[fx:standard_deviation]" info:`): Gem Stack 0.07 was the flattest of all, then Mines, Keno, Baccarat (already felt), Pachinko (already a backdrop), Gem Breaker 0.13, Lucky Numbers. Gem Stack is now a night sky with an aurora and snowy peaks (`assets/bg-gemstack.svg`)
  and Gem Breaker a synthwave horizon with a striped sun and a perspective grid (`assets/bg-breaker.svg`); both are 360 x 540, the canvas's own size, 2.5 KB and 2.0 KB gzipped, drawn by `backdrops.py`, and painted by `paintBackdrop` after each game's old gradient fill, which stays underneath as the fallback and as the fill for Gem Stack's screen-shake margin.
  Each game file gets one import line and one call (`js/games/gemstack.js`, `js/games/gembreaker.js`, games lane files: announced in the commit message). Checked: contrast on both routes at 1280, 390 and 320 px (0 under the threshold, 12 to 15 text elements each); the static asset check; each game played for a few seconds at 2x (`screenshots/arcade-canvas-boards.png`,
  idle and in play, bricks and the ball and paddle read clearly on the sun and the grid, stacked gems on the peaks); a full fingerprint check flagged exactly the two routes I changed (5.45% and 4.92% against a 0.60% limit) and nothing else, so I refreshed those two. Not checked: a real phone, or a full game to its end. Next: the mini-game stage trio and the grids (queued).
- [x] The mini-game stage trio (2026-11-23): Whack-a-Gem, Gem Pairs and Quick Draw share `.mg-stage`, so each got a 900 x 600 scene picked with `:has()` like Gem Catch and Stack Tower: `assets/bg-whack.svg` (a fairground booth: striped scalloped canopy, a string of coloured bulbs, blurred festival lights, a plank counter; 2.7 KB gzipped),
  `assets/bg-pairs.svg` (a burgundy velvet table with a gold damask lattice, a pool of light and a gold inset frame; 3.8 KB; the first draft's lattice was 6.5 KB and I opened it up) and `assets/bg-draw.svg` (a desert dusk with mesas and cactus, the sun off to the right so the middle stays violet: Quick Draw's red and green signal circle must not sit on an orange sky; 2.2 KB).
  The rules are in the same `scene.css` block, and the start overlay's lightened edges now apply to all five boards. No game file changed. Checked: contrast on the three routes at 1280, 390 and 320 px (0 under the threshold; 15 to 19 text elements each), the static asset check (49 paths), each game played at 390 and 1280 px (`screenshots/arcade-boards-minigames.png` idle and in play,
  `arcade-boards-minigames-desktop.png`), and a full fingerprint check that moved exactly Whack-a-Gem and Gem Pairs (1.02% and 0.84% against 0.60%); Quick Draw's round pad covers its stage, so its picture stayed inside the limit, which is the tool's stated blind spot. I refreshed all three. Remaining plain boards: Mines, Keno, Lucky Numbers (queued).
- [x] The grids (2026-11-23): Mines, Keno and Lucky Numbers were plain violet panels of tiles. Mines now has a rock face with wavy strata, glowing ore veins and set gems behind its opaque tiles (`assets/bg-mines.svg`; it shows in the 8 px gaps and the frame, 4.8 KB gzipped), Keno a marquee (a starburst and a frame of gold bulbs around the board;
  `assets/bg-keno.svg`, 2.5 KB) and Lucky Numbers a field of four-leaf clovers with coins (`assets/bg-lucky.svg`, 2.8 KB, on the whole `.lt-panel`). Three rules at the end of `scene.css`, each with the old gradient as the fallback and a longer selector (`.mn-screen .mn-grid`, `.kn-screen .kn-board`, `.lottery .lt-panel`) to beat the games' own sheets. No game file changed.
  A contrast failure caught a real mistake: the first Keno picture had gold sparkles, and one behind the digits of cell 68 took it to 3.24:1 at 1280 px (needs 4.5); the sparkles are gone and all three routes pass at 1280, 1024, 768, 600, 390 and 320 px (25 to 108 text elements each, 0 under the threshold). Played at 390 and 1280 px: Mines live with two tiles revealed, picks made in Keno and Lucky Numbers
  (`screenshots/arcade-boards-grids.png`, `arcade-boards-grids-desktop.png`); a full fingerprint check moved exactly the three routes (4.0%, 2.3% and 2.0% against 0.6%), refreshed. Not checked: a mine hit and the cash-out screens, Keno's draw animation, Lucky Numbers' draw.
- [x] Lobby tiles that preview the scenes (2026-11-23): the seven games with new scenes (Gem Catch, Stack Tower, Whack-a-Gem, Gem Pairs, Quick Draw, Gem Stack, Gem Breaker) now have tiles that show their backdrop: seven `.art.art-*` rules at the end of `scene.css`, each `url(bg-*.svg) ... cover` with a dark radial gradient as the fallback and a
  `background-position` that picks the band with the landmark (the 3:2 scenes sit nearly whole in the 1.7:1 tile; the portrait canvas scenes are cropped to the peaks and to the sun and grid). The tile foregrounds are untouched. `screenshots/lobby-tiles-arcade-scenes.png` has before (top row, gold rays and plain violet) and after (bottom row).
  Checked: the lobby's contrast at 1280, 390 and 320 px (464, 162 and 161 text elements, 0 under the threshold), the static asset check, and a full fingerprint check in which the lobby moved (13.6%) as it should and nothing else did; one route, Vault Rush, sat exactly on its cell limit (9% against 9%), which exposed a weakness in the tool:
  the limit was twice the drift for one block and three times for the picture. `fingerprint.cjs` now stores the raw drift per route and `--check` applies a single factor of 3 to all three measures (a factor in `fingerprints.json`'s meta), I re-baselined all 147 routes (7 min 46 s), and two full checks in a row on unchanged `main` match 147 of 147.
- [x] Canvas sharpness (2026-11-23): `check-sharpness.cjs` now also measures every visible `<canvas>`: backing-store width against the device pixels its box covers (the ambient dust canvas is skipped). Over all 147 routes at 390 px and 1280 px, both at 2x, there are only twelve canvases (the lobby hero, the WebGL scenes for Gem Rush 3D, Gem Rush 3D HD,
  Vault Rush and Boost, Blackjack 3D and Roulette 3D, and the five matter.js boards: Gem Stack, Gem Breaker, Marble Race, Pachinko and Coin Pusher), and every one renders at the screen's own pixel ratio: 1.00 for all of them at 390 px, and 0.96 for the five 360 px boards at 1280 px (they are stretched to 374 px by their CSS, four per cent, not visible).
  So `js/three-kit.js` and the games already do what the item would have set, and nothing needed changing there. Control: stretching Pachinko's 720 x 1080 canvas to 560 x 840 CSS px in a scratch copy gives `SOFT canvas.gs-canvas ... 0.64` and exit code 1. The two other items below are new.
- [x] Lobby tiles for Mines, Keno and Lucky Numbers (2026-11-23): three more `.art.art-*` rules in `scene.css` give their tiles the game's own scene (the rock face with ore veins, the marquee, the clover field), the old gradients kept as fallbacks. The Keno tile used to be green while its game is a violet marquee; it now matches the game, and as the 1:1.7 tile crops the 5:4 marquee
  to its middle band, what shows is the starburst and the two side columns of bulbs. `screenshots/lobby-tiles-grids-scenes.png` has before (top) and after (bottom). Checked: the lobby's contrast at 1280, 390 and 320 px (0 under the threshold in 464, 162 and 161 text elements), a fingerprint check in which only the lobby moved (2.2%), refreshed.
- [x] The 3D hero waits for the page, and skips slow connections (2026-11-23, found by re-measuring the lobby after the tile scenes: 1,428 KB became 1,460 KB, +32 KB for ten more backdrops, still inside its 1,600 KB budget). The lobby started the hero (three.js, GLTFLoader and three models, about 450 KB gzipped) the moment it mounted, in competition with the tiles' sprites for the connection.
  `js/three-kit.js` (art) gets two helpers, `canAffordHero3D()` (false when `navigator.connection.saveData` is set or `effectiveType` is `2g` or `slow-2g`) and `whenIdle(fn)` (after `load`, then `requestIdleCallback`, at the latest 2.5 s later, with a cancel), and the hero block of `js/lobby.js` (shared, 15 lines re-indented, announced) uses them: the hero starts once the page has loaded and the browser is idle, never on Save-Data or 2g,
  and an unmount cancels a start that has not happened yet. Measured on Fast 3G with `paint.cjs --runs=5 -` (new "pictures decoded" metric: every tile image in `#main` decoded): 10,927 ms before and 10,475 ms after, so about 0.45 s sooner, and the hero is no later on an unthrottled connection (median 3.0 s to 3D against 3.5 s before, within noise). Behaviour per connection, tested with a stubbed `navigator.connection`:
  normal, 3g: three.js fetched and the hero in 3D; `saveData`, `2g`, `slow-2g`: three.js not fetched (450 KB saved), the sprite gems stay, no page errors. `check-hero-orbit.cjs` passes at 1280 and 390 px and the lobby fingerprint is unchanged. The honest size of it: modest on 3G (the lobby's real cost is the 398 KB of JavaScript in `main.js`, see `REVIEW.md`), large only for visitors who ask to save data.
- [x] Split the notes (2026-11-23): `docs/lanes/art.md` had grown back to 69 KB (429 lines, 78 finished entries) that every run reads before it starts. The Backlog, Done this session and Done log sections moved unchanged to this file (checked: every moved section is verbatim in it, and all 81 item titles of the old file are present in the two files together),
  and `art.md` is now 13 KB: the goal, the open queue, the asset index, the tools, the pipeline, and a one-line index of the finished entries. The heading is `## Open queue (the standing queue)` because the hourly scheduled task still calls it "the Standing queue".
- [x] A share card: declined (2026-11-23). The idea was a 1200 x 630 preview image and Open Graph tags for pasted links. `index.html` describes the app as "A private, local, play-money casino floor", the repo names no public address, and `og:image` needs an absolute URL to work in most chat and social previews, so there is nothing for a preview to be attached to and no way to write a correct tag without a deployment address the owner has not given. Nothing was built. If the site is ever published,
  the card is an hour's work with `render-svg.cjs`; the tags go in `index.html` with the real address.
- [x] The hero's fallback face (2026-11-23): after the hero change, a lobby visit with Save-Data, a 2g connection or no WebGL keeps the sprite gems and never shows the 3D coin. A screenshot with `navigator.connection` stubbed at 1280 px showed what that visitor sees: the four gems at 0.2 opacity behind the copy, like ghosts, because the narrow-card rule in `app.css`
  (`@container (max-width: 620px) { .hero-gems { opacity: 0.2; width: 80% } }`) fades them as a stand-in for the 3D coin, not as the art itself. `js/lobby.js` now puts `flat-hero` on the hero card when no 3D is coming (one `else` branch, shared file, announced), and a `scene.css` rule for cards of 421 to 620 px gives `.flat-hero` gems full opacity in the right 40%
  with smaller sizes (diamond 96, crown 82, coin 84, seven 72 px) so they sit clear of the copy, as the 3D coin's column does. Phones are unchanged (the rule starts at 421 px) and so is every visit that gets the 3D hero (no class). Checked at 1280 px, stubbed and normal, side by side. Not checked: a real device with Save-Data on.
- [x] A full guard run on `main` (2026-11-23, working tree at `0b1898f` plus the hero fallback change): `node tools/assets/check-all.cjs` end to end, all 11 guards passed in 1,463 s (24 min): assets (52 paths, the lobby and 146 routes load with no failed request, 191 s), 3D flip (146 routes, 11 with `preserve-3d`, 0 flattened, 170 s), hero orbit (0 of 40 frames touching an edge, 78 s), reels (219 s),
  fingerprint (all 147 match, 178 s), sharpness (no soft raster images or canvases, 119 s), weight (the six budgeted routes within budget, 24 s), contrast on all 146 routes at 1280 px (397 s) and at 320 px (73 s), and the lobby at both widths (13 s). This is the first complete run since the sweeps began that includes every scene and tile added this session; nothing failed, so nothing needed fixing.
  The run takes about 24 minutes, not the 35 I estimated.
- [x] Tile variety (2026-11-23): reviewed and closed without a change. The count behind the item (103 of 145 tiles share five `art-*` classes) overstated the sameness: the class is only the backdrop. Contact sheets of the dice and card tiles (`screenshots/lobby-tiles-dice-and-cards.png`, the first 20 of each of the 39 and 32) show that `js/lobby.js` already draws each tile from its game's own data: the number of dice (one, two or three),
  the pips on them (a Six Count tile shows two sixes, Dice Duel a five and a two, Over or Under Seven a three and a four), the cards (Ace Hunt two aces, Twin Cards two eights, Rising Three a three-card fan, the roulette wheel for the classic), the slot-symbol trio for Six Symbols, plus the NEW, BOOSTED or CLASSIC badge. What is shared is the velvet tray or the felt, which is the family's identity and which earlier tile items chose on purpose.
  Tinting each family would trade that identity for variety nobody asked for, so I left it. One real gap was noticed: a base game and its Boost variant (Two Dice Total and Two Dice Total Boost, Lone One and Lone One Boost) show the same picture and are told apart only by the badge; that became the "Player-favoured tiles stand out" item.
- [x] Tablet widths (2026-11-23): screenshots of the lobby (top and 3,200 px down) and twelve scene routes (Gem Catch, Stack Tower, Whack-a-Gem, Gem Pairs, Quick Draw, Mines, Keno, Lucky Numbers, Plinko, Crash, Horse Race, Baccarat) at 768 x 1024 and 1024 x 768 px (contact sheets in `/tmp`, not kept). No `cover` backdrop was cropped badly, the lobby hero and tiles keep clear of their copy at both widths
  (the hero is in 3D at 1024 and 768), and the Gem Pairs and Quick Draw scenes are mostly hidden by the start overlay at both, as at every width, and show in play. `check-contrast.cjs` on the scene routes and on the lobby at 768 and at 1024 px: 0 under the threshold. `check-all.cjs` (full run) now has `contrast-768` (14 scene routes) and `lobby-768`; each takes seconds.
- [x] Player-favoured tiles stand out (2026-11-23): the 22 Boost games (`cat: 'bonus'`, the lobby's "Player-favoured · 22" filter) showed the same picture as their base game and differed only by the BOOSTED badge. `js/lobby.js` gives each tile `data-cat` (one attribute, shared file, announced) and `scene.css` gives `.tile[data-cat='bonus']` an emerald ring (3 px, 75%) and glow (34 px) round the gold frame, stronger on hover. The first
  version (a 1 px ring and a 26 px glow) was too faint against the gold frame in a screenshot and was strengthened before shipping. `screenshots/lobby-boost-tiles-glow.png` shows Gem Rush Boost and Vault Rush Boost beside ordinary tiles. Checked: the count (22 `bonus` tiles of 145, the same at 390 and 1280 px), the filter still shows exactly those 22 and a tile click still navigates (`#/slotsboost`, no page errors), the lobby's contrast at 1280, 390, 320 and 768 px
  (0 under the threshold), the lobby fingerprint moved (1.5%) and was refreshed, smoke on seven routes (7 of 7). Not checked: whether the glow reads on a real phone in sunlight.
- [x] Two sizes of the lobby sprites (2026-11-23): `tile-sprites.sh` also writes `<name>-288.webp` (lossless, Lanczos, 288 px: 348 KB for the ten against 522 KB at 384 px), and `sym3` in `js/lobby.js` (shared, announced) gives each image `srcset="<name>-288.webp 288w, <name>.webp 384w"` with `sizes="130px"`, the widest a tile or the hero's fallback gems draw it. Lobby first load,
  `weight.cjs --dpr=N` (a new flag): 1,461 KB at pixel ratios 1 and 2 before, 1,358 KB after (-103 KB, -7%; the six sprites go from 309 to 206 KB); at ratio 3 the browser picks the 384 px file and nothing changes (1,461 KB), which keeps 3x phones sharp. Two mistakes on the way, both caught by measuring. First, giving the hero's gems their own `sizes` (160px) made a 2x screen fetch both files for
  four sprites and the lobby heavier (1,543 KB); one `sizes` for every use fixed it (the hero's fallback gems are drawn up to 158 px from a 288 px file at 2x, a ratio of 0.9, which is the price). Second, `check-sharpness.cjs` read `naturalWidth` of a `w`-descriptor image, which is the file's width divided by its density (130, not 288) and reported six false SOFT results; it now loads the chosen file on its own and counts its real pixels. The corrected check reads
  the file pixels per screen pixel as 2.2 to 2.7 at 1x, 1.13 to 1.35 at 2x and 0.99 to 1.2 at 3x (the 384 px file); a control with `ruby-288.webp` shrunk to 96 px gives `SOFT 0.45` and exit code 1. The lobby budget in `check-all.cjs` drops from 1,600 to 1,500 KB. Also seen with `--dpr=3`: the lobby's 3D hero canvas renders at 2x (0.67 of a 3x screen), by design (`createStageRenderer` caps the ratio at 2 to save the GPU), so the sharpness guard is run at 2x.
  Checked: static assets, the lobby's fingerprint (unchanged) and contrast at 1280 and 390, the six budgeted routes within budget, smoke on six routes (6 of 6).
- [x] A scene recipe for the how-to (2026-11-23): `docs/lanes/art-howto.md` has a "Scene recipe" section (rank by flatness and look, draw a seeded 900 x 600 function in `backdrops.py`, wire it with `:has()` or `paintBackdrop`, keep it dark behind small text and run the contrast check at 1280, 768, 390 and 320 px, play it, then fingerprint and weigh it), and three new rows in its table of mistakes (a sparkle behind small text, `naturalWidth` of a `srcset` image, a second `sizes` for the same sprite).
- [x] Dice and coin games: the velvet tray (2026-11-23): the 50 routes that draw their dice or coins in `.ck-screen` (43 games and seven Boost or shared-factory variants, found in the DOM, not by grep) sat on the page with no backdrop, while the lobby tile for the same game has the velvet. `scene.css` now gives `.game .ck-screen` the lobby's velvet picture (`bg-dice.svg`) under a 38% dark scrim, in a gold-rimmed panel like the Mines and Keno boards. The scrim and the muted colour are there because the small HOUSE and YOU labels measured 2.1:1 on the plain velvet at 320 px; with them every route passes.
  Checked: contrast on all routes at 320 px and at 390 px (all pass), Dice Duel at 320, 390 and 1280 px, the fingerprint check (50 moved, exactly the tray routes, refreshed; the other 97 unchanged), smoke on twelve routes (12 of 12), and a screenshot (`screenshots/dice-coin-tray.png`). Not checked: contrast at 1280 px on all routes (the last full 1280 run predates this change), a real phone.
- [x] Gem Swap reef (2026-11-23, from the second flatness sweep, re-ranked on 146 routes at 390 px: Gem Swap was the flattest game area of the ones not yet themed after the tray): a reef seen from just under the surface, teal water fading to deep blue, light caustics from above, rising bubbles, kelp and coral on a sandy floor (`assets/bg-swap.svg`, 900 x 600, 2.0 KB gzipped). `html .gw-board` takes it over the game's own gradient (which stays as the fallback; `html` is there because `gemswap.css` loads after `scene.css`), and `.art.art-gemswap` gives the lobby tile the same picture.
  Checked: the gems read clearly on the water, both states (idle, and after a swap, `screenshots/` not kept), contrast on Gem Swap at 1280, 768, 390 and 320 px and on the lobby at 1280 and 390 px (all pass), smoke on nine routes (9 of 9). The fingerprint check moved five routes and thirteen were new: Gem Swap is the intended change; the lobby grew by about 4,000 px from the games lane's new tiles; Keno's board went from eight columns to six at phone width from a ui-lane rule in `app.css` that narrows the grid on small screens; Progress (features lane) and Roulette (its new 3D wheel) changed in main. I looked at each one and refreshed the eighteen baselines; the check now reads 160 of 160.
- [x] Plain boards among the newest games (2026-11-23): the games lane's newest routes were checked in the DOM, not by grep (the grep for `.ck-screen` missed the Boost variants, which build their boards through a shared factory). Of the 20 new routes, 17 already had the velvet tray behind their dice or coins. Five plain boards and two single-card boards now have a picture, each scoped to its own game's root class:
  Vault Key and its Boost get the vault (`bg-vault.svg`) behind the card and door rows, each in a gold frame (`.game.vaultkey .vk-cards, .vk-doors`); Cherry Scatter and its Boost the gem backdrop of the slots behind the reel window (`.game.cherryscatter .cs-reels`); Longest Run and its Boost the velvet tray behind the four coins (`.game.longestrun .lr-coins`). The blank coins' question marks are set inline (`#6a648e` on `#2a2740`, 2.6:1 over the picture), so one attribute rule lightens them to `#9d96c9` (5:1, still dim).
  Suit Hunt, Suit Hunt Boost, Ace or King and Ace or King Boost (one card each, on a bare page) get the card family's green felt (`bg-table.svg`) behind the card slot (`.game.suithunt .hl-slot`, `.game.aceorking .hl-slot`).
  Checked: contrast on all six changed families at 1280, 768, 390 and 320 px (all pass after the blank-coin fix; the first run failed eight "?" marks at 2.6:1), phone screenshots of the three new picture boxes (`screenshots/newest-boards-scenes.png`), the fingerprint check (180 routes; the new games' boards and the lobby's 13 new tiles from the games lane are refreshed, and I looked at `progress` (the features lane's challenge and bonus cards) and the new `arcade` hub: both render cleanly), and smoke on twelve routes (12 of 12). Not checked: a full-run contrast at 1280 px across all 180 routes, a real phone.

