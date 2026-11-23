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
   tools/playtest/smoke.cjs` before every push.
8. **Record it.** A screenshot in `screenshots/` (`convert in.png -strip -colors 192 PNG8:out.png` keeps it small), a `CHANGELOG.md` entry that says what
   changed for a player, how it was checked and what was not, the lane notes, and `REVIEW.md` if it settles an item. Announce any change to another
   lane's file in the commit message.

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
| Believing the checker | It gave false failures for five different reasons (a chip's ring, gradient text, SVG `fill`, tilted glyphs, drifting dust) | Compare its output with the page, and test it against code it must fail on |
| Quoting numbers from memory | An entry said 25 then 17 failures; the true figures were 23 then 0 | Re-run, then write |

## Habits that paid off

- **Measure, don't assume.** Draw calls with the scene out of view, frames over an orbit, contrast ratios, gzip sizes: each turned a guess into a number,
  and twice the number overturned the guess.
- **Test a check against code it should fail on** (remove a file, ignore the forced RNG, restore the old CSS) before trusting a pass.
- **Compare against the code from before your change** (`git archive <commit> | tar -x -C /tmp/x`) to separate what you caused from what was already there.
- **Say what a fix did not do.** The crown file is 761 KB, not the 500 KB aimed for, because 349 KB looked worse; the notes say so.
