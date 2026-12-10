> **Retired 2026-12-10.** The SVG generator `tools/assets/backdrops.py` and the flat `assets/bg-*.svg` files are gone. Stage backdrops are now rendered in Blender, one script per ship (`tools/assets/<name>-backdrop.py`), and converted to WebP by its `-webp.py`. The SVG steps below are kept for history only.

# Adding art for a game (art lane how-to)

Written from the 2026-11-22 session, in which every mistake below was made once and a guard now catches it. The lane's goal, open items and
the asset index are in `docs/lanes/art.md`, the finished entries with their evidence in `docs/lanes/art-done.md`; the generators and what they write are in its Asset index.

## The steps

1. **Look first.** `node tools/assets/shot.cjs /tmp/shots 1280 800 <routeId>`, then again at 390 and 320 wide. Play a round too: three real bugs
   this session were invisible on an idle screen and obvious once the game was played.
2. **Draw the asset with a generator, not by hand.** A backdrop is a `<thing>_svg()` function in `tools/assets/backdrops.py` returning an SVG string
   (give it an explicit `width` and `height` if a canvas will draw it), registered in `main()`. Run `python3 tools/assets/backdrops.py`; the other
   backdrops must regenerate byte for byte (`git status assets/` shows only your file). A model goes in `symbols-studio.py`, a drawing that is not a
   backdrop gets its own script (see `horses.py`, `coinfaces.py`, `icons.py`) and a line in the Asset index.
3. **Wire it in.**
   - A DOM game: one rule in `css/scene.css`, `background: url('../assets/bg-x.svg') center / cover no-repeat, <the old gradient>`, so the old
     look is the fallback. The game's own stylesheet loads after `scene.css`, so a rule of equal specificity loses: use a longer selector (`.a .b`,
     `html .x`, `svg.pl-board`). An inline style beats any sheet: match it with an attribute selector (`[style*="background:#fff8e6"]`) or `!important`.
   - A canvas game paints an opaque background every frame, so CSS cannot show through. Use `paintBackdrop(g, url, W, H, fallback)` from
     `js/backdrop.js` in place of the fill, with the old fill as `fallback`.
   - The lobby tile: a `.art.art-<game>` rule in `scene.css`.
4. **Keep the text readable.** A lamp pool or bokeh behind a label lowers its contrast. `node tools/assets/check-contrast.cjs <routeId>`, and with
   `--width=320`; `--all` for every route; `-` is the lobby (use `--height=12000`).
5. **3D.** Never put a `filter`, an `opacity` below 1, an `overflow`, a `clip-path` or a `mask` on a `preserve-3d` element or between it and its faces:
   it flattens, and a flipped coin or card shows the wrong face. A WebGL scene should gate only `renderer.render` on `trackOnScreen` (`js/three-kit.js`),
   never its logic or animations, which the game awaits.
6. **See what else moved.** `node tools/assets/fingerprint.cjs --check` lists every route whose first screen at 390 px (or its height) differs from `tools/assets/fingerprints.json`.
   A route you did not touch on that list is the point of the tool: open it (`shot.cjs`), decide whether the change is intended, and if it is run `--update <routeId ...>` for it. Commit the
   file with your change, so the next person's check starts from what you left. It cannot tell a wanted change from a broken one, only that something changed.
7. **Run the guards and the smoke test.** `node tools/assets/check-all.cjs --quick`, then `GAMES=<your games>,gemhd,vaultrush,gem3d,girls,blackjack node
   tools/playtest/smoke.cjs` before every push. Also `node tools/assets/ref-check.cjs` (exit 0): it checks from the source that every literal `assets/`
   path exists, and every Gem Rush sprite and win-picture copy `js/games/slots.js` can request; the runtime-built names it cannot read are listed with
   `--verbose`. Run it after you add or rename any art file.
   The runtime-built names (`${name}` families, 32 of them) are not resolvable from source: a probe of the tokens next to them gave 2,468 candidate paths,
   almost all not names (2026-12-03). The check for them is the rendered sweep: `node tools/ui/audit.cjs list` for the route ids, then
   `node tools/playtest/broken-images.cjs <ids>` (280 routes at 320 and 390 px, 2x, about ten minutes, run it in the background with one wait; exit 0 on
   2026-12-03, 560 checks).
8. **Record it.** A screenshot in `screenshots/` (`convert in.png -strip -colors 192 PNG8:out.png` keeps it small), a `CHANGELOG.md` entry that says what
   changed for a player, how it was checked and what was not, the lane notes, and `REVIEW.md` if it settles an item. Announce any change to another
   lane's file in the commit message.

## Scene recipe (a backdrop for a game's board)

Used eight times on 2026-11-23 (Gem Catch, Stack Tower, Whack-a-Gem, Gem Pairs, Quick Draw, Mines, Keno, Lucky Numbers) and twice for canvases (Gem Stack, Gem Breaker). In order:

1. **Look at the weakest.** Rank routes by how flat their game area is: `convert shot.png -colorspace Gray -crop 390x500+0+260 +repage -format '%[fx:standard_deviation]' info:` over `shot.cjs` output at 390 px, lowest first, then look at the lowest few; a number alone picks the wrong ones.
2. **Draw it as a function in `backdrops.py`**, with a seeded `random.Random`, and register it in `main()`. Size it **900 x 600 (3:2)** for a DOM stage: with `background-size: cover` one picture then covers a phone's tall stage (the middle 55%) and a desktop's wide one (nearly all). Put landmarks (a skyline, a counter, a sun) at the bottom or across the full
   width, keep the middle plain for the game's own pieces, and for a canvas use the canvas's own size (360 x 540). Render it (`render-svg.cjs`) and look before wiring it in.
3. **Wire it in** (see step 3 above). A stage shared by several games is picked with `:has()`: `.mg:has(.gc-field) .mg-stage { background: url(...) center / cover no-repeat, <the old gradient>; }`. A canvas gets `paintBackdrop(...)` after its own gradient fill, which stays underneath as the fallback.
4. **Keep it dark where there is small text.** Translucent cells with light text sit on the picture: no sparkle, bright shape or bokeh behind them. Run `check-contrast.cjs <ids>` at 1280, 768, 390 and 320 px; the 80 Keno numbers found the one bright spot that a screenshot did not show.
5. **Play it.** A screenshot at 390 and 1280 px with the game started (an idle screen is mostly the start overlay), and confirm the game's own signals still read (Quick Draw's red and green circle must not sit on an orange sky).
6. **`fingerprint.cjs --check`**: exactly the routes you changed should move, then `--update` for them. **Weight**: a scene costs 2 to 5 KB gzipped, only on its route (a lobby tile that reuses it adds that to the lobby, about 30 KB for ten).

## Mistakes already made (and what caught them)

| Mistake | How it showed | The guard or the fix |
|---|---|---|
| A CSS `filter` on a `preserve-3d` coin or card | Tails coins showed heads in 11 games; matched Gem Pairs cards flipped back to their backs | `check-3d-flat.cjs` |
| `mask: radial-gradient(circle, ...)` with percentages | A bare `circle` sizes to the farthest corner, so the chips' edge spots were masked away | `circle closest-side` |
| A rule that lost to a later stylesheet or an inline style | A backdrop or fix that "did nothing" | A longer selector, an attribute selector or `!important` |
| An asset path typo or a deleted file | No page error, nothing for the smoke test to see | `check-assets.cjs` |
| A model swinging out of a clipped card | A diamond cut off for a quarter to a third of its orbit (11 to 13 of 40 frames) | `check-hero-orbit.cjs` |
| Trusting a scene to land where the maths says | Nothing visible | `check-reels.cjs` forces the RNG and reads the result |
| A bright backdrop behind small text | A label at 2:1 | `check-contrast.cjs` |
| A raster sprite or a canvas shown larger than its pixels | A soft, blurry symbol or board on a 2x phone | `check-sharpness.cjs` (an `<img>` whose file, or a `<canvas>` whose backing store, has fewer pixels than the screen shows) |
| A bright sparkle behind small text | One Keno number at 3.24:1 on a picture that looked fine | `check-contrast.cjs` on every width; no sparkles behind translucent cells |
| Reading `naturalWidth` of a `srcset` image | Six false SOFT results: with width descriptors it is the file's width divided by its density | Load the chosen file on its own and count its pixels |
| A second `sizes` for the same sprite | A 2x screen fetched both files and the lobby got heavier (1,543 KB against 1,461) | Measure bytes at each pixel ratio (`weight.cjs --dpr=2`), use one `sizes` |
| Believing the checker | It gave false failures for five different reasons (a chip's ring, gradient text, SVG `fill`, tilted glyphs, drifting dust) | Compare its output with the page, and test it against code it must fail on |
| Quoting numbers from memory | An entry said 25 then 17 failures; the true figures were 23 then 0 | Re-run, then write |
| A tile check that measures image boxes | 19 tiles failed at 320 px on the transparent margin of symbols, though every drawn symbol was whole (0.0 px drawn overhang) | Measure a picture's drawn pixels (its alpha bounds): `tile-art.cjs`, `tile-sharp.cjs` |
| A screenshot tool edit that drops the drawing step | Nine per-asset shots came out as blank white pages (49 by 49 after trimming); the file existed, so only the pixels showed it | `asset-shots.cjs` now refuses a picture that did not draw; after any edit to a shot tool, count the pixels, not the files |
| A screenshot taken before the asset was re-rendered | `asset-star.png` showed a dark brown star after the sprite had been re-rendered gold; `asset-bars.png` and `asset-crown.png` were dull from older lighting | Compare the shot's last commit with its asset family's (`git log` dates), then look at both |
| A glass model previewed on a dark backdrop | `asset-gem-*.png` read near-black: transmission shows what is behind the gem, and the preview's backdrop is near black. Four times the light changed nothing | Shoot the gem as the game shows it (the studio sprite), and do not judge a glass material by a dark preview |
| A Blender build without the denoiser | `preview.py` failed with "Build without OpenImageDenoiser" (the apt build of 4.0 lacks it) | Fall back to no denoising, as `studio.py` does |
| A desktop reel window drawn from a 512 px texture | Drawn at 2.4 to 2.9 times the file's size at 768 and 1280 px; the phone case was fine (0.9x) | Measure the drawn size at each width (`reel-sharp.cjs`, `tile-bg.cjs`); a larger copy from a width breakpoint |
| A hidden button tested by its opacity | Lockpick's "Try this code" looked fine by opacity (1); it is `visibility: hidden` under the start overlay | Check `visibility` and the element at the button's centre (`elementFromPoint`) |
| A lit hero canvas capped at 2x | On a 3x phone the hero's gems were drawn at two-thirds of the density, then scaled up | `pixelRatioFor` in `js/three-kit.js`: a small stage up to 3, the 3D tables at 2 |
| A test expectation that names a file that changed by design | The Gem Rush velvet checks failed when the cabinet switched to the 1024 px copy | Accept either file when the width decides it, and say so in the commit |
| A narrow lobby tile whose picture sits under a badge | The BOOSTED pill covered the top-left card's rank at 320 px and the Lucky Wheel's rim at 849 px | Check the picture under each badge (`badge-overlap.cjs`); a 10 px drop on narrow tiles |
| A ring of bulbs that sits inside its frame | A positioned pseudo-element's `inset` is measured from the padding box, which a 24 px border sits inside: `-15px` put the ring 9 px inside the gold and the bulbs about 20 px in | Read the box from the page (`clientWidth` and the computed `::before` inset) and the bulbs' pixels, as `tools/playtest/bulb-ring.cjs` does; the CSS number is not where it is drawn |
| An SVG background that is letterboxed, not stretched | `background-size: 100% 100%` still keeps an SVG's own aspect when its `preserveAspectRatio` is the default ("meet"), so the picture was centred and the bulbs moved in at other widths | Set `preserveAspectRatio="none"` on the SVG root when it must fill its box; find where the picture really is with a count of the cream pixels by column |

## Habits that paid off

- **Measure, don't assume.** Draw calls with the scene out of view, frames over an orbit, contrast ratios, gzip sizes: each turned a guess into a number,
  and twice the number overturned the guess.
- **Test a check against code it should fail on** (remove a file, ignore the forced RNG, restore the old CSS) before trusting a pass.
- **Compare against the code from before your change** (`git archive <commit> | tar -x -C /tmp/x`) to separate what you caused from what was already there.
- **Say what a fix did not do.** The crown file is 761 KB, not the 500 KB aimed for, because 349 KB looked worse; the notes say so.
