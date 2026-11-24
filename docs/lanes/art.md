# Lane: art

## Goal

Make the 3D and 2D assets stunning: Blender models, GIMP-polished symbols, backdrops, with the whole pipeline kept
in `tools/assets/`. How to add art for a game, with the mistakes already made: `docs/lanes/art-howto.md`.

## Done when

- New or improved assets are referenced by the games.
- Each asset has a screenshot under `screenshots/` (named `asset-<name>.png`).
- Every model's source script is in `tools/assets/`.

Status (2026-11-24): all three "Done when" rules are checked: new assets are referenced by the games; every lane asset has a screenshot named `asset-<name>.png` (`tools/playtest/asset-shots.cjs` made the 35 missing ones); every model's source script is in `tools/assets/`. Status (2026-11-22): the "Done when" floor was met: the HD symbols, the lobby coin, the backdrops, the girls and the GIMP
pass. That is a floor, not a finish line. The lane keeps going from the standing queue below (see `CLAUDE.md`).

## Open queue (the standing queue)

Each run takes the first open item, ships it with its check, and ticks it here. Keep at least three open items: when
there are fewer, add concrete ones before starting work.

- [ ] After lazy loading lands (if the ui or games lane applies `tools/assets/lazy-games.py`, see `REVIEW.md`): re-run `weight.cjs` and `paint.cjs`, lower the budgets in `check-all.cjs` to about 10% over the new figures (Dice from 520 KB to about 130 KB), re-baseline `fingerprint.cjs` for any route that moved, and note the before and after in the changelog.
  If nothing has changed in `js/main.js` by the time this item comes up, re-measure and take the next open item instead of waiting.
  Checked 2026-11-24 (eighth pass): still blocked: `js/main.js` has 260 static game imports and no dynamic `import()`.
  Checked 2026-11-23: still blocked. `js/main.js` has 175 static game imports and no dynamic `import()` (it had 134 when the item was written), so the item waits on the ui and games lanes and is not the art lane's to take.
- [ ] Newest-game tiles, as a standing check each run: list the game ids added on main since the last tile review (`git show <last review commit>:js/main.js` against `js/main.js`, the `{ id: '...'` lines), screenshot each new tile at 390 px, read each tile against its game's blurb (the dice count, the card count, the coin count), and fix any tile that does not match. Last review: 2026-11-24, twelfth pass on `main` at `f529af7`: the six ids added after `e29db6f` (repeatroll, repeatrollboost, sicboboost, threecardboost, topdie, topdieboost) read right (`repeatroll`, `repeatrollboost`, `sicboboost`, `threecardboost`, `topdie`, `topdieboost`) read right against their blurbs (the PLAY or BOOSTED badge, the dice, the cards). Two captures were first taken under the sticky header and the feature hero; re-shot centred, they read right. Before that, eleventh pass on `main` at `35e6438` (no game id added since `86749c1`, so no new tile to read); tenth pass on `main` at `e5039fa` (no game id added since `86749c1`, so no new tile to read); ninth pass on `main` at `86749c1` (no game id added since `1f0e9cc`, so no new tile to read); eighth pass on `main` at `1f0e9cc` (no game id added since `55c1b8c`, so no new tile to read); seventh pass on `main` at `55c1b8c` (no game id added since `1cc1126`); sixth pass on `main` at `1cc1126` (no game id added since `eefe00d`, so no new tile to read this pass); fifth pass on `main` at `eefe00d`: the six new ids since the fourth pass, `repeatroll`, `repeatrollboost`, `sicboboost`, `threecardboost`, `topdie` and `topdieboost`. Sic Bo Boost's tile was blank and Top Die Boost showed two dice for a game of three; both are fixed (see the done log). Before that, fourth pass on `main` at `e29db6f`: the three new ids since the third pass, `baccaratboost`, `crapsboost` and `rouletteboost`, read right (the BOOSTED badge, the emerald edge, and each blurb matches the game: two cards, two dice, the wheel). The Gem Rush tile was also checked, see the entry below. Before that, third pass on `main` at `5f58417`: the one new id since the second pass, `crashboost`, reads right (the BOOSTED badge, the emerald edge, and the blurb's 102% match; the tile art is the Crash picture). Before that, second pass on `main` at `fb4fcab` (the 28 boost games of the first pass, then Mines Boost and Keno Boost; the Mines tile fixed to five by five; see the done log). Record the date and commit of each review here, so the next run starts from there.
- [x] (done 2026-11-24: `dice-counts.cjs` and `badge-overlap.cjs` exit 0; `tile-art.cjs` exits 0 at 320, 390, 600, 849, 1024 and 1280 px after the fix below) Standing tile sweep after a ui-lane layout commit (2026-11-24; with it, `node tools/playtest/dice-counts.cjs` and `node tools/playtest/badge-overlap.cjs` must exit 0): the lobby's tile widths change with the ui lane's grid commits (481 to 849 px in particular, where the art is about 254 px wide). Check: after such a commit, `tile-art.cjs` exits 0 at 600, 849 and 1024 px as well as 320, 390 and 1280; a finding is fixed in `css/scene.css` (the `.art` container cap at the end of the file) and recorded here.
- [x] (done 2026-11-24: `tile-art.cjs` exits 0 at 481, 520, 560, 640, 680, 720, 760, 800 and 849 px, 256 tiles each, after the fix below) Standing sweep across the grid's range (2026-11-24): the lobby's tile widths change in steps between 481 and 849 px as the ui lane's grid commits land. Check: after such a commit, `tile-art.cjs` exits 0 at 481, 520, 560, 640, 680, 720, 760, 800 and 849 px (0 findings on 256 tiles each), and any finding is fixed by the cap in `css/scene.css` (or a new breakpoint there) and recorded in the done log.
- [ ] (blocked, see the Blocked section below) Phone crystal tips: the crystals above the dark band are barely visible on a phone, so brighten the tips of the portrait picture (a re-render with a stronger emission on the tips, `tools/assets/gemrush-stage.py portrait`) without lifting the lower band. Check: a 390 px screenshot shows the crystal tips clearly, and the contrast audit stays clean.
- [x] (done 2026-11-24: mid-draw and end-of-draw screenshots at 390 px show the hits clearly, green balls for Keno's hits and gold cells and a gold ball for Lucky Numbers; `check-contrast.cjs --width=390 keno lottery` finds 0 of 177 under the threshold) Keno and Lucky Numbers draws (2026-11-24): the draw screens were never looked at. Check: a mid-draw screenshot of `keno` and `lottery` at 390 px shows the hit numbers clearly against the board (the pop-in green on `.kn-cell.drawn.hit`, the drawn balls on `.lt-*`), and `node tools/assets/check-contrast.cjs --width=390 keno lottery` passes.
- [x] (done 2026-11-24: 768 x 1024 and 1024 x 768 screenshots read as the phone view does; `node tools/ui/audit.cjs --ids slots --widths 768,1024` is clean; `check-contrast.cjs --width=768 slots` finds 0 of 19 under the threshold) Gem Rush machine at tablet widths (2026-11-24): the machine was checked at 390 and 1280 px only. Check: a 768 x 1024 and a 1024 x 768 screenshot of `slots` (the frame, plaque, velvet reels and crystal stage) read as the phone view does, `node tools/ui/audit.cjs --ids slots --widths 768,1024` is clean, and `node tools/assets/check-contrast.cjs --width=768 slots` passes.
- [x] (done 2026-11-24, `tools/assets/gemrush-pile.py`, `assets/machine/coin-pile.webp`, on the WIN counter at its bottom right on a big win) Coin heap on a big win: a heap of gold coins with rubies on top, rendered in Blender, sits in the WIN cell's corner (at 24% of the cell so it stays clear of the amount); the playtest reads it on a big win; the contrast audit is clean across 498 screens.
- [x] (done 2026-11-24: `node tools/playtest/draws-check.cjs --width=1280` passes every measurement, Keno and Lucky Numbers, and the 1280 px mid-draw board reads as the phone one does) Keno and Lucky Numbers draws at desktop width (2026-11-24): the draw check ran at 390 px only. Check: `node tools/playtest/draws-check.cjs --width=1280` passes every measurement (the hit numbers at 4.5:1 or more), and the 1280 px screens read as the phone ones do.
- [x] (done 2026-11-24: `draws-check.cjs` at 390 and 1280 px measures the lost-round and cash-out rows on `minesboost`; every line and digit passes, the lowest 9.4:1 on the cash line) Mines Boost round states (2026-11-24): `tools/playtest/draws-check.cjs` measures the Mines round states on `mines` only. Check: the same lost-round and cash-out measurement runs on `minesboost` at 390 px (the route is a parameter of the Mines section), and each result line and mine mark reaches 4.5:1 or more.
- [x] (done 2026-11-24, forced big win at 320 px) Coin heap at the narrowest width: the heap sits clear of the WIN amount at 320 px.
- [x] (done 2026-11-24: the WIN cell with the big-win state forced at 768 px keeps the heap clear of the amount, and `node tools/ui/audit.cjs --ids slots --widths 768,1024` is clean; the bezel flash is a short animation and was not captured as a still) Big-win state at tablet width: with the big-win state forced, the WIN cell's coin heap and the bezel flash read at 768 px and 1024 px. Check: a 768 px and a 1024 px screenshot of the WIN cell and the window show the heap clear of the amount, and `node tools/ui/audit.cjs --ids slots --widths 768,1024` is clean.
- [x] (done 2026-11-24: a forced three-sevens win on Pride at 390 px shows each winning mirror whole with its violet glow inside its cell; the audit for pride and sloth at 320 and 390 px is clean) Sin win pictures at phone width: the seven sins' winning glow pictures keep their cells whole at 390 px. Check: a forced three-sevens win on `pride` at 390 px shows each winning cell whole, and `node tools/ui/audit.cjs --ids pride,sloth --widths 320,390` is clean.
- [x] (done 2026-11-24: a forced three-star scatter at 320 px, after the celebration, shows four whole stars, each with its burst inside its cell; the star is clear under the reels) Burst at the narrowest width: the star burst on a winning star keeps the star whole at 320 px. Check: a forced three-star win (scatter) at 320 px, screenshot of the reels, the star whole and its burst inside its cell.
- [x] (done 2026-11-24: `check-contrast.cjs --width=320 lottery` finds 0 of 72 under the threshold; the 320 px end-of-draw frame shows the gold hits against the white balls) Lucky Numbers hit cells at 320 px: the gold hit cells and their numbers stay readable. Check: `node tools/assets/check-contrast.cjs --width=320 lottery` passes, and a mid-draw screenshot at 320 px shows the hits clearly.
- [x] (done 2026-11-24: `check-contrast.cjs --width=320 keno` finds 0 of 105 under the threshold; the 320 px end-of-draw frame shows the green hit balls distinct from the white) Keno hit balls at 320 px: the green hit balls stay distinct from the white ones. Check: `node tools/assets/check-contrast.cjs --width=320 keno` passes, and an end-of-draw screenshot at 320 px shows the hit balls clearly.
- [x] (done 2026-11-24: `draws-check.cjs` measures the board states at 390 and 1280 px (`.lt-num.on`, `.lt-num.drawn:not(.on)` and `.lt-num:not(.on):not(.drawn)`, from main's selectors): every state passes at 4.5:1, lowest 7.9:1 at 390 px and 8.5:1 at 1280 px) Lucky Numbers board cells (2026-11-24): the grid's drawn and matched numbers (`.lt-num`) are not in `tools/playtest/draws-check.cjs`. Check: the drawn and matched states are measured at 390 and 1280 px, and each reaches 4.5:1 (or the colour is raised in `css/scene.css`, and the measurement is repeated).
- [x] (decided 2026-11-24, kept at 3:1: the ◆ is a letterless mark that carries the safe state beside the word-free cell, so it is a graphic under WCAG 1.4.11, and the tool holds letterless marks to 3:1. Measured 3.93:1 on both Mines routes at 1280 px, and the 390 px run passes) Mines safe gem at desktop width (2026-11-24): the gem mark (◆) on a safe cell measures 3.9:1 at 1280 px and 5.8:1 at 390 px, held to the 3:1 graphic rule. Check: `node tools/playtest/draws-check.cjs --width=1280` shows the mark at 4.5:1 or more on the two Mines routes, or the 3:1 decision is recorded here as kept, with the reason the hover and the cell's brightness change it.
- Superseded (2026-11-24, the safe gem's dark ink in `css/scene.css`): the gem now measures 9.2:1 at 1280 px and 5.9:1 at 390 px, and the 3:1 decision above no longer applies to it; see the Mines safe gem entry in `art-done.md`.
- [x] (done 2026-11-24, see the entry above: heap clear at 768 px, audit clean) Big-win state at tablet width: with the big-win state forced, the WIN cell's coin heap and the bezel flash read at 768 px and 1024 px. Check: a 768 px and a 1024 px screenshot of the WIN cell and the window show the heap clear of the amount, and `node tools/ui/audit.cjs --ids slots --widths 768,1024` is clean.
- [x] (done 2026-11-24, see the entry above: each winning mirror whole at 390 px, audit clean) Sin win pictures at phone width: the seven sins' winning glow pictures keep their cells whole at 390 px. Check: a forced three-sevens win on `pride` at 390 px shows each winning cell whole, and `node tools/ui/audit.cjs --ids pride,sloth --widths 320,390` is clean.
- Decision (2026-11-24): the big-win banner and its coin shower cover the reels for a few seconds. They are the feel lane's overlay (`winBanner` in `js/fx.js`, appended to the body), so the art lane does not restyle them. The machine's own win state (the flare, the rumble, the halo) runs underneath and is clear once the overlay closes. Checked at 320 px: the reels are whole after the celebration.
- Shared tooling (2026-11-24, `tools/playtest/draws-check.cjs`): a number with no letters was held to 3:1 as a graphic, so the Keno and Lucky Numbers digits were under-tested. Main had made the same fix (digits are text) and the same board measurements; the merge kept main's version. Digits are now held to 4.5:1 and pass (lowest 5.45:1, a Keno miss cell). Only a mark with no letters or digits stays at 3:1.
- [x] (done 2026-11-24: `node tools/playtest/draws-check.cjs --width=768` passes all 24 measurements, and the 768 px Keno mid-draw frame reads as the phone one does: green hit balls, pink misses on the board) Draw check at tablet width (2026-11-24): `tools/playtest/draws-check.cjs` ran at 390 and 1280 px only. Check: `node tools/playtest/draws-check.cjs --width=768` passes every measurement, and the 768 px Keno and Lucky Numbers screens read as the phone ones do. Any mark under its threshold is fixed in `css/scene.css` and measured again.
- [x] (done 2026-11-24: the Gem Rush and Gem Rush Boost lobby tiles sit on the machine's velvet, `.art.art-slots.art-machine` in `css/scene.css` and the `art-machine` class in `artSlots`, `js/lobby.js`; the three gems and the badges read on the cloth; the lobby audit at 320 and 390 px is clean and the contrast audit is clean across 504 screens) Gem Rush lobby tile on the velvet.
- [x] (done 2026-11-24: a 320 px tile screenshot shows the three gems whole, with the POPULAR badge clear of them) Gem Rush tile at 320 px.
- [x] (done 2026-11-24, see the entry below) Roulette wheel in 3D: the Roulette tiles show a flat wheel. Render a Blender wheel (`tools/assets/roulette-wheel.py`, `assets/machine/roulette-wheel.webp`) and use it in `artRoulette` in `js/lobby.js` (a minimal change, announced in the commit). Check: a 390 px tile screenshot of Roulette reads as a 3D wheel, `node tools/ui/audit.cjs --ids roulette,rouletteboost --widths 320,390` is clean, and the contrast audit is clean.
- [x] (done 2026-11-24: the 1280 px lobby shows the Gem Rush tile at 321 x 287, the same as its row neighbours Gem Rush 3D and Vault Rush, and `node tools/ui/audit.cjs --ids slots --widths 1280` is clean) Gem Rush row in the lobby grid at 1280 px: the Gem Rush tile keeps its size beside its neighbours on desktop. Check: a 1280 px lobby screenshot shows the Gem Rush tile and its row neighbours at the same size, and `node tools/ui/audit.cjs --ids slots --widths 1280` is clean.
- [x] (done 2026-11-24, `tools/assets/roulette-wheel.py`, `assets/machine/roulette-wheel.webp`, `.mini-wheel.mini-wheel-3d` in `css/scene.css`, the class in `artRoulette`, `js/lobby.js`) Roulette wheel in 3D: a European wheel of 37 pockets in the real order, gold rim and hub, on both Roulette tiles at 180 px; `--ids roulette,rouletteboost --widths 320,390` is clean and the contrast audit is clean across 506 screens.
- [x] (done 2026-11-24: a 390 px screenshot of the Roulette tile on hover shows the 3D wheel turned and whole inside the art; `--ids roulette --widths 390` is clean) Roulette tile hover spin at 390 px: the 3D wheel turns 240 degrees on hover and does not clip the tile's edge. Check: a 390 px screenshot of the Roulette tile mid-hover (the hover transition done) shows the wheel whole inside the art, and `node tools/ui/audit.cjs --ids roulette --widths 390` is clean.
- [x] (done 2026-11-24: the 320 px Gem Rush 3D tile shows the crown, the diamond and the seven whole, and the text fits; `--ids gem3d --widths 320` is clean) Gem Rush 3D tile symbols at 320 px: the crown, the diamond and the seven stay whole and the tile's text fits. Check: a 320 px screenshot of the Gem Rush 3D tile shows its three symbols whole, and `node tools/ui/audit.cjs --ids gem3d --widths 320` is clean.
- [x] (done 2026-11-24: at 1280 px the Roulette and Blackjack tiles measure the same, 321 x 316; `--ids roulette --widths 1280` is clean) Roulette wheel in the lobby grid at 1280 px: the wheel keeps its size beside the Blackjack tile in the same row. Check: a 1280 px lobby screenshot shows the Roulette wheel and the Blackjack cards at the same tile size, and `node tools/ui/audit.cjs --ids roulette --widths 1280` is clean.
- [x] (done 2026-11-24: `draws-check.cjs --width=320` passes all 24 measurements; the 320 px Lucky Numbers end screen reads, with the matched ball gold. The tool scrolls to the top before the balls are measured, so `.lt-ball` reports none on the screen at 320 px; the screenshot is the check for that row) Draw and round check at 320 px (2026-11-24): `tools/playtest/draws-check.cjs` ran at 390, 768 and 1280 px. Check: `node tools/playtest/draws-check.cjs --width=320` passes every measurement on Keno, Lucky Numbers, Mines and Mines Boost (the inactive cells excepted, as the tool says), and the 320 px end screens read.
- [x] (decided 2026-11-24, kept: the open cells are disabled buttons once six numbers are picked, and WCAG 1.4.3 exempts inactive user-interface components from the contrast rule. Measured at 2.6:1 and read by eye at 390 px: the faded digits stay legible, and the two picked gold cells stand out) Faded open numbers, read by eye (2026-11-24): after six picks the open Lucky Numbers cells are disabled and fade to 40%, measured at 2.6:1, and the tool reports them as inactive rather than failing them. Check: a 390 px screenshot of the grid after six picks (`page.locator('.lt-panel')`) is read, and a decision is written here: keep the fade (as the WCAG 1.4.3 exemption for inactive controls allows) or raise the open cells to 0.6, measured again.
- [x] (decided 2026-11-24, not a Blender render: the cards are text (the rank and the suit in the DOM), and Blender's default font has no suit glyphs, so a render would blur or lose the rank. The depth is CSS instead: a three-layer stacked edge and a sheen on `.art-bj .mini-card` in `css/scene.css`. Checked: `--ids blackjack --widths 320,390` clean; the contrast audit clean across 508 screens; the 320 px tile reads with its edge) Blackjack tile cards in 3D: the Blackjack tile shows two flat cards. Render two playing cards with a soft shadow (`tools/assets/blackjack-cards.py`, `assets/machine/blackjack-cards.webp`) and use them in `artBlackjack` in `js/lobby.js` (a minimal, announced change). Check: a 390 px tile screenshot reads as two 3D cards, `node tools/ui/audit.cjs --ids blackjack --widths 320,390` is clean, and the contrast audit is clean.
- [x] (done 2026-11-24, see the Craps entry below) Craps tile dice at 390 px: the Craps and Craps Boost tiles show two dice that match the game's dice. Check: a 390 px screenshot of both tiles reads as two dice with their pips, and `node tools/ui/audit.cjs --ids craps,crapsboost --widths 320,390` is clean.
- [x] (done 2026-11-24, see the Mines entry below) Mines tile at 320 px: the Mines tile's art keeps its gem mark whole and its badge clear. Check: a 320 px screenshot of the Mines tile shows the art whole, and `node tools/ui/audit.cjs --ids mines --widths 320` is clean.
- [x] (done 2026-11-24: the 390 px Craps tile and Craps Boost tile show two dice with their pips, and `--ids craps,crapsboost --widths 320,390` is clean) Craps tile dice at 390 px.
- [x] (done 2026-11-24: the 320 px Mines tile shows its grid whole with the NEW badge clear of it, and `--ids mines --widths 320` is clean) Mines tile at 320 px.
- [x] (done 2026-11-24, `draws-check.cjs` at 390 and 1280 px: after a forced win and the celebration, the win line measures 14:1, and the WIN amount's gold stops measure 4.51:1 at 390 px and 4.52:1 at 1280 px on the dark backdrop behind it; the screen is in `gemrush-win-<width>.png`. The WIN amount was 1.3:1 on the glow's gold centre, so `css/scene.css` puts a near-black centre behind it, and the glow stays on the outside) Gem Rush machine readouts after a win (2026-11-24): the WIN counter's amount and the line-win text are not in `draws-check.cjs`, and the machine's results are measured only at rest. Check: a forced win on `gem3d` (or `slots`) at 390 px, after the celebration, measures the WIN amount and the line text at 4.5:1 or more, and the screen is read.
- [x] (done 2026-11-24, `node tools/playtest/tile-states.cjs --check=row --row-width=768`, `--row-width=1024` and `--check=tile --tile-width=768`: at 768 px the Roulette tiles measure 351 x 377 beside each other; at 1024 px the Blackjack and both Roulette tiles measure 309 x 360; at 768 px the Gem Rush 3D symbols are inside the tile, with no overhang) Lobby 3D tiles at tablet width (2026-11-24): `tile-states.cjs` checks the Roulette row at 1280 px only. Check: its row check takes `--width` (768 and 1024), the Roulette row keeps its size at both, and the Gem Rush 3D tile holds at 768 px.
- Shared tooling (2026-11-24, `tools/playtest/draws-check.cjs`): two measurement fixes. (1) The Lucky Numbers picks were sampled mid-transition after a draw, and read 1.3 to 1.9:1 while the screen shows gold; the check now waits 1.5 s for them to settle, and they read 10.6:1 in two runs. (2) Gradient-filled text (the WIN amount) is painted inside its glyphs even when its colour is transparent, so the sampler averaged gold into the background; the amount is now hidden while the backdrop is sampled, and its gold stops are scored against that backdrop. The bottom gold stop is at its ceiling on near-black (about 4.6:1), so the 4.5:1 pass is tight.
- [x] (done 2026-11-24, `tools/playtest/bulb-ring.cjs`: 11 widths from 390 to 1280 px pass; the bulbs sit outside the frame and read lit) Gem Rush bulb ring: the ring was about 20 px inside the gold (its inset ignored the 24 px border), its picture was letterboxed, and the narrow picture ran up to 600 px, where its bulbs slipped inside. Fixed in `css/motion.css` and `tools/assets/gemrush-ring.py`; see the changelog and the done log.
- [x] (done 2026-11-24, `bulb-ring.cjs` holds both states at 390 and 1280 px: 96 to 98 % of the bulbs in view lit; the big-win rumble is held still for its screenshot; the 1280 px big-win shot read by eye) Bulb ring in the winning and big-win states.
- [x] (done 2026-11-24: wide 35,993 to 22,911 bytes (-36 %), narrow 15,940 to 10,299 (-35 %); `bulb-ring.cjs` passes; the old and new pictures are not pixel-equal as the item asked: they differ in anti-aliasing only, up to 2 levels per channel at 363 x 249 px and up to 37 on a few edge pixels at other sizes; see the done log) Bulb ring weight: each part is one circle in `<defs>`, placed with `<use>`.
- [x] (done 2026-11-24: `check-all.cjs` runs `bulb-ring.cjs` as the step `bulb-ring` after `reels`, on the quick run and the full run; `node tools/assets/check-all.cjs --quick` passes all 9 guards in 319 s, the ring step 18 s; the check now covers 15 widths, 320 px and 1024 to 1920 px as well) Bulb ring in the guard run.
- [x] (done 2026-11-24: `fingerprint.cjs --check slots` reported it moved (picture 1.91 %, limit 1.26 %); the 390 px screen was read by eye (the ring runs round the frame, the plaque covers its top row by design, the bottom row clears the tagline); `--update slots` changed one line of `tools/assets/fingerprints.json`, and `--check slots` now matches) Bulb ring and the fingerprint.
- [x] (done 2026-11-24: kept, with the wide picture from 510 px. The middle picture (447 x 300) has a stretch of 1.7, 1.3, 0.9 and 0.0 % at 410, 420, 430 and 480 px (under 2 % at all four, as the item asked), and its bulbs sit 4.4, 4.4, 3.8 and 2.8 px outside. At 520 px its bulbs reach 1.97 px, under the 2 px rule, so the switch to the wide picture comes at 510 px. `bulb-ring.cjs` passes all 17 widths) The wide ring between 410 and 520 px: a third, middle picture.
- [x] (done 2026-11-24, read by eye: the plaque sits in front of the ring's top row, the ring's top bulbs show at the plaque's sides, and the bottom row stays clear of the tagline by about 20 px; nothing crowds) The Gem Rush screen at 390 by eye, first screen.
- [x] (done 2026-11-24, `tools/playtest/machine-pixels.cjs` (new), at 390 px and 3x: frame 1.57, window bezel 0.77, plaque 0.95, reel velvet 1.67, spin button 1.61, logo 0.43, stage 1.83; the velvet, the spin button and the stage are over 1.25 and are the next items) Gem Rush machine pictures at 3x, measured first: for each picture of the base Gem Rush cabinet, the device pixels per image pixel on a 390 px screen with device pixel ratio 3: the frame (`gemrush-frame.webp`, slice 46 drawn at 24 px), the plaque (`gemrush-plaque.webp`, slice 57 at 18 px), the window bezel (`window-bezel.webp`, slice 35 at 9 px), the reel glass, the velvet (`reel-velvet.webp` on a phone), the spin button and the stage. A border-image's ratio is its CSS border width times 3, over its slice. Check: a table of the ratios in the done log; any above 1.25 is named here for the next item. Use the page's own computed styles, not the file sizes.
- [x] (done 2026-11-24: the frame re-rendered at 624 px, polished, WebP at quality 95 (51 KB, was 36 KB), border-image slice 46 to 60 in `css/scene.css`: 1.20 device px per image px at 3x; slots first load 1,279 KB, budget 1,360. The item's "about 1.6 times the pixels" was 1.3 times the size, 1.7 times the pixels, which is enough for 1.25) Gem Rush frame at 3x, if the measurement above puts it over 1.25: re-render `tools/assets/gemrush-frame.py` at a larger source, with the slice scaled to hold 1.25 device px per image px at 3x (about 1.6 times the present pixels), polish it with `polish-machine.sh`, and commit the webp. Check: the ratio is 1.25 or less at 3x, `gem-rush-machine.cjs` passes, `bulb-ring.cjs` passes, and the slots first-load weight stays under its 1,360 KB limit (`weight.cjs`).
- [x] (done 2026-11-24: a 768 px copy, `reel-velvet-768.webp` (68 KB, quality 95, from the velvet generator at `VELVET_RES=768` with the same grain pass), is served from `@media (min-resolution: 2.5dppx)` below 600 px in `css/scene.css`. At 390 px: 3x reads 1.11 (was 1.67), 2x keeps the 512 px file at 1.11, and 1x is 0.56. Chosen over the 1024 px copy the item named: 768 gives 1.11 at 3x, and the 1024 copy would add about 120 KB. `image-set()` was tried first and rejected: Chrome drops the duplicate 512 px candidate, so 2x phones were given the 768 px file. The slots first load is 1,258 KB at 1x and 1,273 KB at 3x, budget 1,360 KB) Gem Rush reel velvet at 3x on a phone.
- [x] (done 2026-11-24: kept the 1024 px copy. A 2048 px copy would be about four times the 122 KB of the 1024 file, so about 490 KB, which takes the desktop first load over its budget. By eye at 2x on 1280 px the velvet is a smooth sheen with no visible softness; the weave is too fine to show at that scale. 3x not read by eye, since a 3x desktop is rare) Gem Rush reel velvet on a desktop screen: at 1280 px the 1024 px copy is drawn 732 CSS px wide, which is 1.43 device pixels per image pixel on a 2x laptop and 2.14 on a 3x screen (`tools/playtest/machine-pixels.cjs --width=1280 --dpr=2`). Decide and record: (a) a 2048 px copy for 2x and 3x desktop screens, served from a `min-resolution` query (it would be about 4 times the bytes of the 1024 copy, so check the desktop first load with `weight.cjs --dpr=2`), (b) keep 1024 and record the softness by eye on a 2x screen. Check: the table reads 1.25 or less at 2x, or the decision is recorded with the bytes and the by-eye read.
- [x] (done 2026-11-24: `tools/assets/gemrush-spin.py` takes `SPIN_RES` (560 by default); `SPIN_RES=784` gives `spin-gem-784.webp` (75 KB, quality 95, method 6; its PNG source beside it), served from `@media (min-resolution: 2.5dppx)` in `css/scene.css`. At 3x the button reads 1.15 (was 1.61); 2x unchanged at 1.07. The 1x and 2x files are not re-rendered: the committed 560 px PNG matches a fresh render pixel for pixel, so the pipeline is the same. `gem-rush-machine.cjs` passes, `unused-assets.cjs` checks 213 and finds 0 unmentioned. The slots first load at 3x is 1,327 KB, budget 1,360 KB: 33 KB of headroom at 3x, which is the number to watch) Gem Rush spin button at 3x.
- [x] (done 2026-11-24, by eye at 3x on a 390 px phone, two crops: the left edge, and a teal crystal at the side. The crystal facets are soft glows by design; the diagonal rays and the dark band show no stepping, and the tagline and bulbs are crisp. Not visible, so the picture stays) Gem Rush portrait stage at 3x (1.83 device px per image px: `stage-gem-portrait.webp` at 780 x 1200 covers a 358 x 731 box on a 390 px phone): look at it at 3x by eye first, since it is a backdrop of crystals and glows and the softness may not show. If it does, re-render `tools/assets/gemrush-stage.py portrait` at about 1.5 times the size. Check: `machine-pixels.cjs --dpr=3` reads 1.25 or less, or the by-eye read is recorded here as not visible, with the crop.
- [x] (done 2026-11-24: from 2.5 device pixels per CSS pixel the tile uses `reel-velvet-1024.webp` (`@media (min-resolution: 2.5dppx)` in `css/scene.css`): 1.03 at 3x on a 390 px phone (was 2.06), 0.92 at 3x on 1280 px, and 2x unchanged at 1.38. The lobby's first load at 1x is 1,656 KB, within its 1,680 KB limit, unchanged. At 3x it is 1,849 KB, 90 KB more than the 1,759 KB it was before this change, and the 3x lobby was already over the 1x limit before it (1,759 KB). Accepted: the extra 90 KB falls only on 3x phones, and the limit is a 1x number. The 3x lobby's own budget is a separate decision, not made here) The Gem Rush lobby velvet tile at 3x (2.06 device px per image pixel: the tile's own `reel-velvet.webp` at 512 px is drawn 352 x 188 on a 390 px phone; 1.38 at 2x and 1.23 at 1280 px, 2x, which the 512 px choice accepted for its weight): from 2.5 device pixels per CSS pixel, use the 1024 px copy on the tile (`@media (min-resolution: 2.5dppx)` in `css/scene.css`, `.art.art-slots.art-machine`), which gives about 1.03 at 3x. 2x stays at 512. Check: `tools/playtest/machine-pixels.cjs --route=- --dpr=3` reads 1.25 or less, `--route=- --dpr=2` is unchanged, and the lobby's first load at 3x is measured with `weight.cjs --dpr=3` against its 1,680 KB limit (the 1024 copy adds about 92 KB at 3x).
- [x] (done 2026-11-24, by eye at 3x on a 390 px phone: a crop of the reels with the crown and the seven. The glare is a smooth band over crisp symbols, and the scratches are too faint to show at that scale; not visible, so the picture stays) The Gem Rush reel glass at 3x (1.78: `reel-glass.webp`, a 480 px glare and scratch overlay drawn 285 x 171 CSS px on a 390 px phone; 1.19 at 2x): read the scratches by eye on a 3x phone, the same way as the stage. If they look soft, re-render `tools/assets/gimp/glass.sh`'s source at about 1.5 times the size and check the table reads 1.25 or less at 3x. If they do not, record the crop as not visible.
- [x] (done 2026-11-24: `check-all.cjs` runs `weight.cjs --dpr=3` on the lobby as the step `weight-3x`, with a 2,040 KB limit: about 10% above the 1,849 KB measured with the 1024 px tile copy. The lobby passes at 5 s, and the quick run passes all 10 guards) The lobby's 3x budget, which was a separate decision: now a guard, with the number recorded.
- [x] (done 2026-11-24, by eye at 3x on a 390 px phone, four crops: the frame's top-left corner (624 px render), the velvet beside the gold ingots and the seven (768 px), the SPIN pill and its label (784 px), and the lobby's Gem Rush tile (1024 px velvet). All four read crisp, with no stepping or blur in the velvet's sheen) The four changed 3x copies, read by eye.
- [x] (done 2026-11-24: `check-sharpness.cjs --dpr=3` across all 260 routes flagged seven 3D table canvases at 0.67 backing pixels per screen pixel. Their stage is 333 x 228 CSS px, about 683,000 device px at 3x, and the stage limit was 300,000, so they were drawn at 2x. The limit is 700,000 now (`js/three-kit.js`): Gem Rush 3D, Vault Rush, Vault Rush Boost and HD Gem Rush are sharp at 3x. Roulette, Roulette Boost and Blackjack are 358 px tables (about 1.0 to 1.15 million device px at 3x) and stay at 2x: a 3x render there costs about 2.25 times the fill rate of the others, so it is an accepted trade, reversible by changing the one number. The cost on an old 3x phone is not measured here, since headless rendering cannot say) The 3D tables at 3x.
- [x] (done 2026-11-24: `check-all.cjs` runs `check-sharpness.cjs --dpr=3` on `roulette`, `blackjack`, `rouletteboost` and `gem3d` as the soft step `sharp-3x`; the quick run prints a note naming its three accepted canvases, and it exits 0 with all 11 guards passing) The 3x sharpness sweep as a soft step in `check-all.cjs`.
- [ ] The Blackjack table at 3x, by eye: the 358 x 313 px felt is at 0.67 backing pixels per screen pixel. Crop the felt, the card edges and the card text at 3x on a 390 px phone and read them. If they look soft, write the crop and the decision here (the one number, `SMALL_STAGE_DEVICE_PX`, would give the table 3x for about 1.0 million device pixels); if not, record the crop as not visible.
- [x] (done 2026-11-24: `check-hero-orbit.cjs --dpr=3 390 1280` passes, 0 frames touching an edge at either width, and the 1x run is unchanged. The first 3x run showed 8 right and 7 bottom touches at 1280 px: the guard scaled its CSS-pixel edge bounds into device-pixel frames, so at 3x its bands sat inside the card. The bounds are now scaled by the device pixel ratio, and the hero itself is not changed) The lobby hero at 3x through the orbit guard: `check-hero-orbit.cjs` reads frames at the default density, so run it at a device pixel ratio of 3 at 390 and 1280 px (add the option if it has none), and fix any frame the card's edge cuts off. Check: the guard passes at 3x and the numbers go in the done log.
- [x] (done 2026-11-24: by eye it was soft at 3x, the felt lettering and the chip's value; the stage limit is 1,200,000 now, so all seven tables draw at 3x, and `fitToContainer` in `js/three-kit.js` sets the ratio at each resize, since Blackjack's renderer was made before its container had a size and kept 2x. After the fix the crop reads crisp, and `check-sharpness.cjs --dpr=3` finds nothing soft on 260 routes) The Blackjack table at 3x, by eye: the 358 x 313 px felt is at 0.67 backing pixels per screen pixel. Crop the felt, the card edges and the card text at 3x on a 390 px phone and read them. If they look soft, write the crop and the decision here (the one number, `SMALL_STAGE_DEVICE_PX`, would give the table 3x for about 1.0 million device pixels); if not, record the crop as not visible.
- [x] (done 2026-11-24, `check-sharpness.cjs --dpr=3 --width=390 --all slots gem3d vaultrush pride sloth`. The table: Gem Rush's nine symbols are the 288 px sprites, drawn at 57 CSS px, so 1.69 sprite pixels per device pixel (sharp, but heavier than needed). The 3D canvases of Vault Rush and Gem Rush 3D are at 1.00 backing pixels per screen pixel. The sins draw SVG, which the tool skips. Nothing is soft. The one above 1.25 is Gem Rush's symbols: named for the next item below) The reel sprites at 3x: `tools/playtest/reel-sharp`-style measurement for the 3D reel games (Gem Rush 3D, Vault Rush, the sins) on a 390 px phone at a device pixel ratio of 3: the reel symbols are the `symbols-3d` WebP sprites at 288 and 384 px, and a symbol drawn larger than its sprite's pixels is soft. Check: a table of each reel game's symbol ratio at 3x in the done log; any above 1.25 is named here for the next item. Use `tools/ui` or `tools/assets/check-reels.cjs` if they take a density, else write the measurement the same way as `machine-pixels.cjs`.
- [ ] A full guard run on `main` after the 3D stage change (`node tools/assets/check-all.cjs`, about 20 minutes): start it in the background with its output in the session scratchpad, do not wait on it, and read the verdict at the start of the next run. Check: every guard passes (the soft notes are read, not gated), and any failure is fixed or recorded here with its numbers.
- Decision (2026-11-24, tile art): at 320 px the coin tiles (coinmatch3 and its kin) had three symbols of 92, 112 and 92 px in a 282 px art box, overhanging by 7 px; at 481 to 849 px the art is about 254 px and the overhang was 14 px. The symbols are now capped in the art box's own units (`29cqi`, and `34cqi` for the centre), in the narrow-container rule at the end of `css/scene.css`. Result: `tile-art.cjs` exits 0 at all fourteen widths (320 to 1280 px). Checked by eye at 320 px: the three coins are whole, the centre one the largest.
- Decision (2026-11-24, Cherry Scatter tile): the tile's cherry is the game's own picture (`assets/symbols/cherry.svg`, the one the reels draw), so it matches the blurb. The 7 and the bars come from the shared Triple Seven art (`artTriple`). Left as is; a cherry-only tile would be a new art piece.
- [ ] Gem Rush symbol sprites at 192 px for 3x phones: the reel symbols are 288 px sprites drawn at 57 CSS px, which is 1.69 sprite pixels per device pixel at 3x. Render a 192 px copy of each Gem Rush sprite (`tools/assets/tile-sprites.sh` already makes the 288 and 384 copies; add the 192 px one there, as `webp/<name>-192.webp`), and give the reel cells a `srcset` with 192 px, so a 3x phone takes it. Check: `check-sharpness.cjs --dpr=3 --width=390 --all slots` reports the symbol ratio at 1.0 to 1.25, and the reels still read sharp at 2x.
- [ ] Listen and look (person only, in `REVIEW.md`): the sounds and the five tunes, the plaque and the velvet on a bright screen. Not ticked by the lane.

Done so far on Gem Rush: sprites, drum shading, slab, Blender frame, plaque, bezel, spin button and velvet reel window, GIMP polish and glass, five tunes, ten sounds, a dozen motion effects, anticipation and the coin flight (`tools/playtest/gem-rush-machine.cjs`).
## Blocked (2026-11-24)

- Phone crystal tips: on a 390 px phone the cabinet covers the upper half of the stage and the dark band covers the lower part, so brighter crystals do not show. A brighter render (emission 0.8) also pushed the tagline to 3.91:1 and was reverted (the audit is clean on the committed picture). What would unblock it: a phone layout where the stage shows the backdrop around the controls, a ui-lane decision.

### Note for the next session (2026-11-24, ninth and later passes)

- Shipped this stretch: the Gem Rush bulb ring (two pictures, `tools/assets/gemrush-ring.py`, unblocked from Blocked), the badge check, the dice, coin and card counts, the unused-asset check, and the game screens read at 390, 768 and 1280 px.
- What runs next, in order: the three standing checks in the queue. The newest-game and grid-range checks run on each pass; the tile sweep after a ui-lane layout commit runs whenever `css` or `js` changes from the ui lane (none has landed since `21fd3a9`).
- Still blocked: the phone crystal tips (a ui-lane decision on the phone stage, unchanged on `21fd3a9`) and the bulb ring's visual check by a person.
- Not the art lane's to take: lazy loading and per-game stylesheets (ui and games lanes), minifying three.js (the permission system refused it; leave it refused), and the REVIEW.md items for the features and feel lanes.
- If the next pass finds nothing triggered, it records the standing pass and the pointer, and does not invent work.
- Fidelity surfaces checked at 2x and 3x (2026-11-24, later passes): lobby tile `<img>` pictures (`tile-sharp.cjs`), lobby tile backgrounds (`tile-bg.cjs`; the velvet tile is 0.73 on purpose), the Gem Rush reel symbols (`reel-sharp.cjs`), the cabinet's nine-slice borders, the cabinet's reel velvet (1024 px from 600 px), the bulb ring (two sizes, switch at 600 px), the lobby hero canvas (3x on a 3x phone, `pixelRatioFor` in `js/three-kit.js`), and the 2D backdrops (rasterised at full device density, no cap). Nothing else on these surfaces is known to be soft.

- The bulb ring was wrong on the cabinet until this pass: its bulbs sat inside the gold at every width (about 20 px at 390 px), and the narrow picture's bulbs slipped further in above 410 px. Fixed and measured by `tools/playtest/bulb-ring.cjs` (11 widths pass). The open queue now holds its next three items: the winning and big-win states, the ring's weight, and the guard run.
- Main now serves the machine pictures as WebP (another lane converted them and rewrote the CSS url() to .webp). The machine check reads either format, matching the basename with a dot, and fetches gemrush-frame.webp.
- A stray file may sit at the filesystem root, /machine-run10.log, from a shell redirect with an unset variable. Removing it was refused by the safety check, so a person should delete it.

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
| `gemrush-ring.py` | Python | `assets/machine/bulb-ring.svg` (363 x 249, 93 bulbs) and `bulb-ring-wide.svg` (810 x 517, 212 bulbs): the Gem Rush bulb ring, plain SVG text with `preserveAspectRatio="none"`, so the picture fills its box (`css/motion.css`). Deterministic; `tools/playtest/bulb-ring.cjs` checks where the bulbs land |
| `blackjack-cards.py` | Blender 4.0 (`blender -b --python tools/assets/blackjack-cards.py -- assets/machine/blackjack-card.png`) | `assets/machine/blackjack-card.png` (the source) and `blackjack-card.webp` (3x, 330 x 438): one ivory card body with a soft shadow in an 18 px margin (22 px below), behind the rank and suit of the Blackjack tile (`css/scene.css`). Deterministic, about 20 seconds |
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

weekly figure: not visible (2026-11-24: the usage figure could not be read from this session, so the lane works as usual and stops at 98% once the figure is visible)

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
- Gem Rush machine pictures on the slots route (2026-11-24): WebP copies, the slots route 3,860 KB to 1,237 KB on first load, with a budget (1,360 KB)
- Gem Rush machine at 1280 px (2026-11-24): screenshot reviewed (crystal stage at the sides, gold frame, plaque, velvet reels: right); contrast passes on slots, slots boost and Gem Rush 3D at 1280 and 390 px
- Velvet grain at 2x (2026-11-24): the reel window reads as cloth at 2x; contrast clean
- Newest-game tiles, second pass (2026-11-24): Mines Boost and Keno Boost checked; Keno's sample kept, Mines fixed
- Mines tile (2026-11-24): five by five, like the board; layout and contrast audits clean
- Mines after a round (2026-11-24): `tools/playtest/mines-rounds.cjs` plays a lost round and a cash-out on both Mines routes at 390 and 1280 px; 16 checks pass; the end screens read
- Keno and Lucky Numbers draws (2026-11-24): Keno's hit numbers take dark green ink (6.2:1, from 2.7:1); Lucky Numbers passes; `tools/playtest/draws-check.cjs`
- Keno and Lucky Numbers draws (2026-11-24, from main): mid-draw and end screens at 390 px; the start-state contrast check (0 of 177)
- Mines result lines and the lost mine (2026-11-24): the exploded mine's mark now dark ink on its burst (6.7:1, from 2.4:1); result lines above 9:1; `tools/playtest/draws-check.cjs`
- Keno and Lucky Numbers draws at desktop width (2026-11-24): `draws-check.cjs --width=1280`, all pass; screens read
- Mines Boost round states (2026-11-24): the same Mines measurement on `minesboost` at 390 px, all pass
- Lucky Numbers board cells (2026-11-24): the picks, drawn and open numbers measured at 390 and 1280 px, all at 4.5:1 or more; `draws-check.cjs`
- Mines safe gem at desktop width (2026-11-24): the gem's contrast measured 9.2:1 at 1280 px and 5.9:1 at 390 px once the fade is measured as it renders; the fix is the dark ink and the full-brightness safe cell (`css/scene.css`)
- Draw and round check at 320 px (2026-11-24): every active state measured (none covered) and every one at 4.5:1 or more; `draws-check.cjs --width=320`
- Lobby 3D tiles (2026-11-24): the Roulette row keeps its size at 1280 px (321 x 316 beside its neighbours), the Roulette hover at 390 px keeps the wheel inside the tile, the Gem Rush 3D symbols sit within 3.3 px of the tile (the transparent margin); `tools/playtest/tile-states.cjs`
- Lobby 3D tiles, the rest (2026-11-24): the Roulette Boost hover keeps the wheel inside the tile at 390 px; the Roulette hover and its badge read at 320 px; `tile-states.cjs --route=rouletteboost` and `--hover-width=320`
- Faded open numbers (2026-11-24): read by eye at 390 px after the draw; kept faded as the inactive cue (WCAG 1.4.3 exempts it), the drawn and picked numbers at full brightness
- Gem Rush row at 1280 px and the Roulette wheel (2026-11-24, from main): the done entries in the log
- Draw check at tablet width (2026-11-24): `draws-check.cjs --width=768` passes; the 768 px Keno and Lucky Numbers screens read
- Nine items from main (2026-11-24): the coin heap at 320, 768 and on a big win, the Pride and star scatter bursts at 320 and 390 px, Lucky Numbers and Keno hit balls at 320 px, the draws at 320 px; see their entries in the done log
- Coin heap on a big win (2026-11-24, from main): `gemrush-pile.py`, `assets/machine/coin-pile.webp`, at the WIN counter
- Coin heap at 320 px (2026-11-24, from main): the heap clear of the WIN amount
- Gem Rush machine at tablet widths (2026-11-24, from main): 768 x 1024 and 1024 x 768 screens; contrast clean on `slots` at 768 px (0 of 19)
- Landing flare on the WIN counter (2026-11-24, from main): `flyCoins` adds `.landed`; `gr-land` in `css/motion.css`
- Crown tint on the window bezel (2026-11-24, from main): `gr-bezel-crown` in `css/motion.css`, checked by `gem-rush-machine.cjs`
- Crown tint on the WIN counter (2026-11-24, from main): a violet glow on `.hud-cell.win`; contrast clean across 492 screens
- Gem Rush bulb ring (2026-11-24): the bulbs sit round the outside of the cabinet at 390 to 1280 px (`tools/playtest/bulb-ring.cjs`); the ring's edge sat 9 px inside the gold, the picture was letterboxed, and the narrow picture ran to 600 px
