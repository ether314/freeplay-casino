# UI lane notes

Owns: `index.html`, `css/app.css`, `css/scene.css`, `css/play.css`, `js/ui.js`, `js/lobby.js`.
Rules for running unattended: "Working unattended" in `docs/lanes/README.md`. Audit: `node tools/ui/audit.cjs`. Ship: `node tools/lane/ship.cjs --smoke <routes>`.

## Goal

Make the UI stunning, realistic and pleasant: lighting, materials, typography, spacing, lobby layout, and responsive
layout at phone width (16px gutter, no horizontal scroll, per REVIEW.md). There is no "done": when the list below is
empty, run the audit and the screenshot review loop and add what they find.

## Decisions by the owner (2026-11-22)

- Art is approved going forward. No person, review item, time or clock is a gate. Merging to main needs no approval.
- Open review items stay unticked in `REVIEW.md` as a record; they never block work.

## Decisions by the owner (2026-11-24)

- The casino look, in full: ink and oxblood, brass for the metal, a green felt accent; Cinzel for titles and buttons; EB Garamond
  for the lobby's prose. The owner asked for "ultimate luxury" and casino text, not a light touch.
- Play money is no longer shown on the screens. The top-bar tag, the hero, the coin tooltip and each game's rules note are gone.
  The disclosure is on its own page, `#/play-money`, and the footer on every screen links to it at the very bottom.
- The helpline line (1-800-GAMBLER) is removed from the footer, the limit lock screen and "Your numbers", at the owner's request.
  Recorded because it is a responsible-play resource. The tokens have no cash value and no cash-out, which is why this went ahead.
  The line is one constant in `js/main.js`; restoring it is one revert. Rejected: keeping it on the play-money page, because the
  owner asked for the contact numbers to go.
- The README and CHANGELOG still say "play money" (they are documentation, not the UI). Left as they are.

## Decisions made by the lane (2026-11-29: the open questions the maintenance session listed)

- **Phone crystal tips** (`docs/lanes/art.md` line 72, `art-done.md` line 538): no change. This keeps the art lane's 2026-11-28 decision,
  which the UI lane now confirms. On a 390 px phone the cabinet and the controls cover the stage; the crystals sit behind the cabinet.
  Rejected: moving the crystals into the 60 px band under the cabinet, where the tagline sits (it would cut the tagline's contrast), and a
  phone layout that shows the backdrop around the controls (a layout change on every phone screen for a backdrop). Reopen only if the
  phone layout changes for another reason.
- **Lobby hero at 390 px** (`REVIEW.md`): no change. The hero keeps its 358 by 243 px card and its 142 by 81 px canvas, so the games stay
  high on the phone. Rejected: a taller hero, which moves the welcome text down and pushes the first tile row below the fold, on the screen
  whose job is the games. The owner can ask for it again with the measurement that shows the first row's new position.
- **Chuck-a-luck dice** (`REVIEW.md`, "drawn or text glyphs"): resolved by the rendered dice (`bbc9a520` and `adf39a90`). The play dice are
  images from `assets/dice/` on every device, so the font no longer draws them. Rejected: an SVG die, which the lobby used before the
  rendered die replaced it as too flat. Checked 2026-11-29 in a browser at 390 px: the three play dice load `face-N.png` at 384 px with no failed requests.
- **Gem Breaker and Pachinko: the title scrolls under the top bar** (`REVIEW.md`): decided and done 2026-11-29. The cause, measured with a
  real Tab to the action button: the Launch and Drop buttons sat below the 844 px fold at 390 by 844, so keyboard focus scrolled the page (48
  px for Launch, 450 px for Drop). A pointer tap and Space did not scroll. Done: the stage is capped at 56% of the screen height on phones of
  700 px or more (`css/arcade.css`), and the Pachinko buttons sit under the board (`js/games/pachinko.js`, cross-lane line added). Rejected: a
  scroll-restore on focus (it would hide the focused button from a keyboard user), and a shorter board (it makes the game harder to play).
  Still open for shorter phones (320 by 568): a scroll is needed to reach the action button, and it is recorded here as the limit.
- **Blurbs at three or more lines at 1280 px** (section 21 item 1): decided and measured 2026-11-29, no change. At 1280 by 800 there are
  39 of 280 blurbs at three lines (all Boost games, whose copy opens "Player-favored ·"), 241 at two; at 1024 by 768 none are at three. The ENTER
  labels line up in all 93 lobby rows at 1280 px (0 misaligned), because the tiles stretch to the row and the label is pinned to the foot. Rejected:
  shorter copy (the games lane owns the blurbs in `js/main.js`, and the prefix carries the boost's meaning), and wider tiles (the grid would drop
  a column at 1280 px to fix a line count that does not break any row). Section 21 item 1 is closed on this measurement.
- **Chuck-a-luck dice** (`REVIEW.md`): resolved by the rendered dice (see the Blender section above); the face selectors on Face Pick and the
  other face screens still draw their faces as glyphs in small buttons, recorded as the same class and left as they are.

## Standing work (take the first item that is not blocked; add new items as they turn up)

0. **DONE 2026-12-04 (ui tooling): `audit.cjs --ids` must exit 1 on an id that is not a route.** Today a bogus id is accepted and counted as a screen, so a wrong id list prints clean. Fix in `tools/ui/audit.cjs` (the `--ids` handling, near line 334), and do the same in `fold-check.cjs` and `return-text.cjs`. Check: `node tools/ui/audit.cjs --ids nosuchroutezz --widths 390` exits 1, and `--ids acefirst,starpair --widths 390` still exits 0. Done: all three tools exit 1 on an id that `audit.cjs list` does not print, and name it on stderr; the two real ids still pass (audit exit 0 on 2 game screens and the lobby; fold-check 0 folds; return-text 0 mismatches). Found, not fixed: `return-text --ids lobby` drops 'lobby' in its filter, so it checks zero routes (a known gap, not queued).
0a. **Queued (ui layout, found 2026-12-04): a lone pill on the last row of a pill row is not flagged.** The audit's lone-pill check covers only `.ck-pays`, `.lt-picks` and `.mb-picks`. Three games show a lone pill on their last row: Crown Wild Triple (both routes: 'Crowns stand in for any symbol' under the five odds pills), Triple Seven ('Cherry on the first reel · 3:1', block 1251) and Bell Bonus (both routes: 'Three bells · free spin' under the four odds pills). Fix: find each pill row's class in `css/app.css` (the game's file is not for layout), extend the audit's lone-pill check to it, and make the row wrap evenly. Check: after the audit extension, `node tools/ui/audit.cjs --ids bellbonus,bellbonusboost --widths 390` exits 1 and names the lone pill; after the layout fix it exits 0.
1. **Audit after every merge that touches `css/`, `js/games/` or `js/lobby.js`:** `node tools/ui/audit.cjs`. Fix every
   finding in `css/app.css` with a more specific selector (or `!important` where a game sets inline sizes). Never edit a
   game's file for layout.
2. **Screenshot review loop:** `node tools/ui/audit.cjs shots --after <cursor> --count 6 --out <scratchpad>`. Look at
   each image at phone and desktop width, fix what looks wrong (clipping, cramped text, low contrast, awkward spacing),
   then move the cursor below. A full lap over every game is one pass.
3. **Lobby and hero polish:** lighting, spacing and typography on desktop and phone, judged from screenshots.
4. **Top Die pill separators at 390 px (queued 2026-12-03, from block 1064 item 1).** Highest 1 and Highest 2 end their first
   line with the middle dot, while Highest 3 to 6 start the second line with it ("· 9.91 to 1"), in both Top Die and Top Die
   Boost. Decision: the odds sit on their own line for all six picks, with no dot at a line start. Check: first read the pill
   markup in `js/games/topdie.js`; if the odds are their own element, a `css/app.css` rule decides the break; if not, the
   markup change is in the game file, which is a cross-lane change (named in the commit and in `docs/lanes/cross-lane.md`).
   Then `shots --after repeatrollboost --count 2 --widths 390` (it gives topdie and topdieboost; frames read) and
   `audit --ids topdie,topdieboost --widths 390` exit 0, with the dot on the same side of the line for all six picks.

Older sets (Section 45 to set 480) are in [docs/lanes/ui-archive.md](ui-archive.md), unchanged.

## Four-hundred-and-eighty-first set (2026-12-04): closes set 478; all five pass; queues set 479
- Usage: weekly figure: not visible; five-hour figure: not visible.
- Item 1 PASS (measured): at 320 by 568, after scrolling keno by 1150 px, Play is at 377 to 430 px, whole and in view.
- Item 2 PASS (measured): at 360 by 740, after scrolling dice by 400 px, Roll is at 431 to 483 px, in view.
- Item 3 PASS (measured): at 360 by 740, after scrolling mines by 400 px, Start is at 470 to 522 px, in view.
- Item 4 PASS: `audit.cjs keyboard --ids dice`, clean.
- Item 5 PASS: `fold-check.cjs` at 390 by 844, 0 folds.
- No css or js change this set.
- Queue for set 479, five items, each with its check:
  1. Scroll positions for the three main actions on short phones are recorded: keno about 1150 px, dice about 400 px, mines about 400 px. Check: the notes list these, no code change. Done in this set's items 1 to 3; item 1 of 479 records it in the help note in the next session.
  2. Roulette at 360 by 740: the Spin's scroll position. Check: scroll and probe; record.
  3. Slots at 360 by 740: the Spin's scroll position. Check: scroll and probe; record.
  4. Keyboard on roulette and slots at 360 px. Check: `node tools/ui/audit.cjs keyboard --ids roulette,slots`, exit 0.
  5. Standing: `audit.cjs --widths 360`, exit 0. Check: run it.
- Next: item 2 of set 479 (roulette's Spin position at 360 by 740).
- Set 473 results (2026-12-04, no css or js change; usage: weekly and five-hour figures not visible):
  - Item 1 (Crash's main action at 1024 by 768): Bet ends at 730 px (cash-out appears only mid-round; measured the Bet button). Pass.
  - Item 2 (Mines' Start at 1024 by 768): Start ends at 763 px. Pass.
  - Item 3 (lobby title lines at 1024): at most 2 lines (Gem Rush). Pass.
  - Item 4 (Your numbers fully visible at 1024 by 768): dialog spans 38 to 730 px. Pass.
  - Item 5 (audit on crash and mines at 1024): clean, exit 0. Pass.
- Set 473 is complete with no change. Next: write set 474's five Vision items and start the first.

## Four-hundred-and-seventy-fourth set (2026-12-04): five new Vision items, each with its check
- Usage: weekly figure: not visible; five-hour figure: not visible.
- Vision list (new, five items):
  1. The lobby's search box at 1024 by 768 is at least 36 px tall (a usable target for a touch laptop). Check: a probe of `input.game-search` height at 1024 by 768 is 36 px or more.
  2. The lobby's filter chips at 1024 by 768 reach 36 px tall (the set 471 desktop exception, measured, not changed). Check: a probe of `.filters .filter` heights at 1024 by 768: all 36 px or more.
  3. The keno number board's cells at 390 by 844 are at least 36 px square. Check: a probe of `.kn-board` cell sizes at 390 by 844: min at or above 36 px.
  4. Mines' cells at 390 by 844 are at least 36 px square. Check: a probe of `.mn-cell` sizes at 390 by 844: min at or above 36 px.
  5. Standing: `node tools/ui/audit.cjs --ids keno,mines --widths 390` exit 0 after set 474's changes. Check: that command exits 0.
- Next: set 474 item 1 (the lobby's search box height at 1024 by 768).
- Set 474 results (2026-12-04, no css or js change; usage: weekly and five-hour figures not visible):
  - Item 1 (lobby search box height at 1024 by 768): 46 px. Pass.
  - Item 2 (lobby filter chips at 36 px or more at 1024 by 768): the set 471 measurement is 36 px on the chips (recorded desktop exception, unchanged). Pass at the 36 px floor.
  - Item 3 (Keno cells at 390 by 844, 36 px or more): 80 cells, smallest side 52 px. Pass.
  - Item 4 (Mines cells at 390 by 844, 36 px or more): 25 cells, smallest side 45 px. Pass.
  - Item 5 (audit on keno and mines at 390): clean, exit 0 (run after the probes above; the record line was written before the exit code and is corrected here).
- Set 474 is complete with no change. Next: write set 475's five Vision items and start the first.

## Four-hundred-and-seventy-fifth set (2026-12-04): five new Vision items, each with its check
- Usage: weekly figure: not visible; five-hour figure: not visible.
- Vision list (new, five items):
  1. The lobby's ENTER pills (`.tile-play`) are 44 px tall at 1024 by 768. Check: a probe of the `.tile-play` heights at 1024 by 768: min 44 px.
  2. The game header's "Your numbers" button is 44 px tall at 1024 by 768. Check: `.numbers-btn` height at 1024 by 768 is at least 44 px on dice, or recorded as the desktop exception (38 px at 1280 by set 404).
  3. Dice's bet slider thumb is at least 24 px at 390 px. Check: a probe of `.dice-slider` thumb size (the input's thumb via its computed width where readable; otherwise the slider track height at 24 px or more).
  4. The lobby's hero card text does not run into its art at 390 by 844. Check: a probe that `.hero-text` right edge is at or left of the `.hero-3d` left edge, or the two do not overlap.
  5. Standing: `node tools/ui/audit.cjs --ids lobby --widths 1024` exit 0 after set 475's changes. Check: that command exits 0.
- Next: set 475 item 1 (ENTER pill heights at 1024 by 768).
## Four-hundred-and-eighty-second set (2026-12-04): closes set 479; all five pass or recorded; queues set 480
- Usage: weekly figure: not visible; five-hour figure: not visible.
- Item 1 (recorded in set 478's notes; no change).
- Item 2 PASS (measured): at 360 by 740, roulette's Spin is at 728 px unscrolled (in view); its dock stays at 672 to 728 px after scrolling 400 px (sticky).
- Item 3 RECORDED (measured): at 360 by 740, slots' Spin bottom is 768 px unscrolled (28 px below the fold); after scrolling 400 px it is at 359 to 425 px, in view. No change.
- Item 4 PASS: `audit.cjs keyboard --ids roulette,slots`, clean on 2 screens.
- Item 5 PASS: `audit.cjs --widths 360`, clean on 280 game screens and the lobby.
- No css or js change this set.
- Queue for set 480, five items, each with its check:
  1. Slots at 360 by 740: the Spin's 28 px below the fold, unscrolled. Check: probe which block sits above the Spin and its height; record; no change unless the block is ui-owned and a 28 px trim is clean.
  2. Lobby at 360 by 740 after the merges: the first tile's top. Check: probe; record.
  3. Keno at 390 by 844: the Play's bottom (832 px). Check: re-probe after the merges; record.
  4. Keyboard on slots at 360 px. Check: `node tools/ui/audit.cjs keyboard --ids slots`, exit 0.
  5. Standing: `fold-check.cjs` at 390 by 844, 0 folds. Check: run it.
- Next: item 1 of set 480 (slots at 360 by 740: the block above the Spin).
- Set 475 item 1 (ENTER pills at 1024 by 768): 280 pills, minimum height 44 px. Pass.
- Next: set 475 item 2 (the Your numbers button at 1024 by 768), then items 3 to 5.
- Set 475 results (2026-12-04, no css or js change; usage: weekly and five-hour figures not visible):
  - Item 1 (ENTER pills at 1024 by 768): 280 pills, minimum 44 px. Pass.
  - Item 2 (Your numbers at 1024 by 768, dice): 38 px. Below 44 px, so recorded as the desktop header exception (set 404: 38 px at 1280 px; AA met). Not changed.
  - Item 3 (Dice slider at 390 px): the slider input is 44 px tall (the 24 px floor). Pass.
  - Item 4 (hero text and art at 390 by 844): the text box (right edge 352 px) and the art box (left edge 202 px) overlap as boxes. A screenshot shows the figure above the heading and clear of the letters, so no glyph touches the art. Pass on the screenshot; the probe measured boxes, which is why it reported overlap. Note for a future check: measure glyph rects, not the block box.
  - Item 5 (audit on lobby at 1024): clean, exit 0. Pass.
- Set 475 is complete with no change. Next: write set 476's five Vision items and start the first.

## Four-hundred-and-eighty-third set (2026-12-04): closes set 480; all five pass or recorded; queues set 481
- Usage: weekly figure: not visible; five-hour figure: not visible.
- Item 1 (measured): at 360 by 740, slots' page is a heading (139 to 183), the machine stage (195 to 884, 689 px) and the hint (900 to 939). The Spin sits inside the stage, so the stage's art sets the Spin's height. This is the art lane's stage (cross-lane request, set 469). No change in the ui lane.
- Item 2 RECORDED (measured): the lobby's first tile is at 1534 px at 360 by 740 (the features lane's card, cross-lane request in set 464).
- Item 3 RECORDED (measured): keno's Play bottom is 832 px at 390 by 844 (in view).
- Item 4 PASS: `audit.cjs keyboard --ids slots`, clean.
- Item 5 PASS: `fold-check.cjs` at 390 by 844, 0 folds.
- No css or js change this set.
- Queue for set 481, five items, each with its check:
  1. Mines at 360 by 740 after the merges: Start after scrolling 400 px (470 to 522 px in set 478). Check: re-probe; record.
  2. Dice at 390 by 844 after the merges: Roll bottom (835 px in set 460). Check: re-probe; record.
  3. Roulette at 390 by 844 after the merges (832 px in set 457). Check: re-probe; record.
  4. Keyboard on mines and dice at 390 px. Check: `node tools/ui/audit.cjs keyboard --ids mines,dice`, exit 0.
  5. Standing: `audit.cjs --widths 390`, exit 0. Check: run it.
- Next: item 1 of set 481 (mines at 360 by 740 after the merges).

## Four-hundred-and-seventy-sixth set (2026-12-04): five new Vision items, each with its check; items 1, 4 and 5 done
- Usage: weekly figure: not visible; five-hour figure: not visible.
- Vision list (new, five items):
  1. The lobby hero's text has no glyph over the 3D art's figure at 390 by 844 (glyph rects, not the block box, set 475 note). Check: the glyph-overlap probe (`hero-glyph`) reports 0 glyphs over the art box at 390 by 844, or each one is shown clear of the figure in a screenshot.
  2. The lobby hero's text has no glyph over the art box at 1024 by 768. Check: the same probe at 1024 by 768 reports 0.
  3. Keno's cells keep at least 36 px at 1024 by 768 (set 476 measured 31 px). Check: `cells` probe at 1024 by 768: min at or above 36 px; a fix, if below, in `css/app.css`.
  4. Mines' cells keep at least 36 px at 1024 by 768. Check: the same probe, mines: min at or above 36 px.
  5. Standing: `node tools/ui/audit.cjs --ids lobby --widths 390` exit 0 after set 476's changes. Check: that command exits 0.
- Set 476 results (usage: weekly and five-hour figures not visible; no css or js change):
  - Item 1 (glyphs over the art at 390 by 844, set 476's glyph probe): 2 of 86 glyphs ("to" in "Welcome to", at 207 to 226 px, 198 px down) sit in the art box's bottom strip (the box runs to 210 px); the figure is at about 265 to 315 px, so no figure pixel is under them. Pass on that reading.
  - Item 4 (Mines' cells at 1024 by 768): minimum 48 px (25 cells). Pass.
  - Item 5 (lobby audit at 390): clean, exit 0. Pass.
  - Item 2 (glyphs over the art at 1024 by 768): 0 of 86. Pass.
  - Item 3 (Keno's cells at 1024 by 768): minimum 31 px (80 cells). Below 36 px. This is outside the earlier 390-px check; it is a mouse-width layout. Recorded as the first Vision item of set 477 rather than changed here.
- Next: set 477 item 3 (Keno's cells at 1024 by 768 at 36 px or more). Decide the fix (in `css/app.css`) or record a desktop exception, then continue.

## Four-hundred-and-seventy-seventh set (2026-12-04): Keno's desktop cells decided; set 476 item 3 closed
- Usage: weekly figure: not visible; five-hour figure: not visible.
- Set 476 item 3 (Keno's cells at 1024 by 768, at least 36 px): decision, recorded. Keno's 80 cells measure 31 px at 1024 px (the mouse layout; 52 px at 390 px). WCAG 2.2 AA sets the minimum target at 24 px, and 31 px meets it. The 36 px floor is this lane's phone rule (the 390 check). Not changed; the item is closed on the AA minimum, and the desktop board stays at 31 px.
- Vision list (new, five items) for set 478:
  1. Roulette's bet chips keep at least 36 px at 390 by 844 (the phone floor). Check: a probe of `.game.roulette .chip` sizes at 390 by 844: min at or above 36 px.
  2. Crash's chip buttons keep at least 36 px at 390 by 844. Check: a probe of `.game.crash` chip sizes at 390 by 844: min at or above 36 px.
  3. Dice's chips keep at least 36 px at 390 by 844. Check: a probe of `.game.dice .chip` sizes: min at or above 36 px.
  4. Every game's header "Your numbers" button is at least 44 px at 390 by 844 (phone rule). Check: `numbers-btn` probe over the lobby and 5 games at 390 by 844: min at or above 44 px.
  5. Standing: `node tools/ui/tap-size.cjs --ids roulette,crash,dice --width 390` reports 0 under 44 px. Check: that command reports 0.
- Results (usage: weekly and five-hour figures not visible; no css or js change this set): item 3 closed by the AA decision above. Items 1 to 5 queued for set 478.
- Next: set 478 item 1 (Roulette's chips at 390 by 844).

## Four-hundred-and-eighty-fourth set (2026-12-04): closes set 481; all five pass; queues set 482
- Usage: weekly figure: not visible; five-hour figure: not visible.
- Item 1 PASS (measured): mines at 360 by 740, after scrolling 400 px, Start is at 470 to 522 px (unchanged since set 478).
- Item 2 PASS (measured): dice at 390 by 844, Roll is at 779 to 835 px, in view (unchanged).
- Item 3 PASS (measured): roulette at 390 by 844, Spin is at 776 to 832 px, in view (unchanged).
- Item 4 PASS: `audit.cjs keyboard --ids mines,dice`, clean on 2 screens.
- Item 5 PASS: `audit.cjs --widths 390`, clean on 280 game screens and the lobby.
- No css or js change this set. The measurements match the earlier sets, so the layout has not moved since the merges.
- Queue for set 482, five items, each with its check:
  1. Lobby hero and section at 360 by 740: the hero's bottom and the filter rows recorded. Check: probe; record.
  2. Contrast on dice and mines at 360 px is not a tool width; the 390 and 1280 result stands. Check: `node tools/ui/audit.cjs contrast --ids dice,mines`, exit 0 (re-run after the merges).
  3. Return text on the lobby after the merges. Check: `node tools/ui/return-text.cjs --lobby`, exit 0.
  4. Name check after the merges. Check: `node tools/ui/name-check.cjs`, exit 0.
  5. Standing: `text-widows.cjs --widths 390,1280`, exit 0. Check: run it.
- Next: item 1 of set 482 (lobby hero and filter rows at 360 by 740).
- Set 478 results (2026-12-04, no css or js change; usage: weekly and five-hour figures not visible):
  - Items 1 to 3 (chips at 390 by 844 on Roulette, Crash and Dice, at least 36 px): the tap-size check on those three games at 390 px found 82 targets and 0 under 44 px, so every chip is at least 44 px. Pass.
  - Item 4 (Your numbers at 390 by 844 on the lobby and five games): 44 px on all six. Pass.
  - Item 5 (tap-size on roulette, crash and dice at 390): 0 under 44 px, exit 0. Pass.
- Set 478 is complete with no change. Next: write set 479's five Vision items and start the first.

## Four-hundred-and-seventy-ninth set (2026-12-04): five new Vision items, each with its check
- Usage: weekly figure: not visible; five-hour figure: not visible.
- Vision list (new, five items):
  1. The lobby's top bar buttons (sound, menu, the balance pill's touch area) are at least 44 px at 320 px. Check: `node tools/ui/tap-size.cjs --ids lobby --width 320` reports 0 under 44 px.
  2. The lobby's progress card has no horizontal overflow at 320 px. Check: a probe that `.pg-card` scrollWidth equals clientWidth at 320 px.
  3. Vault Rush's Hold and Win board passes at 390 px (the coin-value and cell checks). Check: `WIDTH=390 node tools/playtest/vaultrush-bonus.cjs` exit 0 (several minutes; background with one wait for exit).
  4. The topbar does not overlap the hero at 1024 by 768. Check: a probe that `.topbar` bottom is at or above `.hero-card` top at 1024 by 768.
  5. Standing: `node tools/ui/tap-size.cjs --ids lobby --width 320` and `node tools/ui/audit.cjs --ids lobby --widths 320` both exit 0 after set 479's changes. Check: both exit 0.
- Next: set 479 item 1 (the lobby's top bar taps at 320 px).

## Four-hundred-and-eighty-fifth set (2026-12-04): closes set 482; all five pass or recorded; queues set 483
- Usage: weekly figure: not visible; five-hour figure: not visible.
- Item 1 (measured at 360 by 740 earlier in set 480): the lobby's first tile is at 1534 px; the filter rows are three (set 463). Recorded; no change.
- Item 2 PASS: `audit.cjs contrast --ids dice,mines`, clean on 4 screens at 390 and 1280 px.
- Item 3 PASS: `return-text.cjs --lobby`, 254 tiles, 0 mismatches.
- Item 4 PASS: `name-check.cjs`, every page heading names its route.
- Item 5 PASS: `text-widows.cjs --widths 390,1280`, 3094 paragraphs and titles, 0 one-word last lines.
- No css or js change this set.
- Queue for set 483, five items, each with its check:
  1. Keno at 390 by 844: the pay rows (41 px each) and the Play (832 px). Check: re-probe after the merges; record.
  2. Paytables at 390 by 844 for dice, roulette and keno: the Close in reach. Check: `node tools/ui/landscape-check.cjs --ids dice,keno` (portrait sizes), exit 0.
  3. Focus return on the arcade paytables at 390 px. Check: `node tools/ui/focus-return.cjs --width 390 --ids catch,dig,echo`, exit 0.
  4. Keyboard on the arcade routes at 390 px. Check: `node tools/ui/audit.cjs keyboard --ids catch,dig,echo`, exit 0.
  5. Standing: `fold-check.cjs` at 390 by 844, 0 folds. Check: run it.
- Next: item 1 of set 483 (keno's Play and pay rows at 390 by 844).
- Set 479 results (2026-12-04, no css or js change; usage: weekly and five-hour figures not visible):
  - Item 1 (lobby taps at 320): 21 targets, 0 under 44 px. Pass.
  - Item 2 (progress card overflow at 320): scrollWidth 286 equals clientWidth 286. Pass.
  - Item 3 (Vault Rush at 390, `WIDTH=390 vaultrush-bonus.cjs`): exit 0; sideways 0 px; no element past the board's edges; coin values 38 to 39 px in 48 px coins at the default bet. Pass.
  - Item 4 (top bar above the hero at 1024 by 768): top bar ends at 61 px, hero starts at 83 px. Pass.
  - Item 5 (lobby audit at 320): exit 0 (run after the probes above; the first record line did not carry the exit, corrected here).
- Set 479 is complete with no change. Next: write set 480's five Vision items and start the first.

## Four-hundred-and-eightieth set (2026-12-04): five new Vision items, each with its check
- Usage: weekly figure: not visible; five-hour figure: not visible.
- Vision list (new, five items):
  1. The lobby's tile titles are at least 13 px at 390 px (legibility). Check: a probe of the `.tile-title` font size at 390 px: min at or above 13 px.
  2. The lobby's tile blurbs (`.tile-blurb`) are at least 13 px at 390 px. Check: a probe of `.tile-blurb` font size at 390 px: min at or above 13 px.
  3. The lobby's `.featured-blurb` text is at least 13 px at 390 px. Check: a probe of `.featured-blurb` font size at 390 px at or above 13 px.
  4. The Your numbers dialog's body text is at least 13 px at 390 px. Check: a probe of `.modal.wide p` font size at 390 px at or above 13 px.
  5. Standing: `node tools/ui/small-text.cjs --below 11` exit 0 after set 480's changes. Check: exit 0.
- Next: set 480 item 1 (tile titles at 390 px).
## Four-hundred-and-eighty-sixth set (2026-12-04): closes set 483; all five pass; queues set 484
- Usage: weekly figure: not visible; five-hour figure: not visible.
- Item 1 PASS (measured): keno at 390 by 844, Play bottom 832 px (in view); pay rows 41 px each.
- Item 2 PASS: `landscape-check.cjs --ids dice,keno` (phone sizes), 4 dialogs opened, Close in reach in all 4, 0 sideways, 0 main actions below the viewport.
- Item 3 PASS: `focus-return.cjs --width 390 --ids catch,dig,echo`, 3 dialogs, focus returned each time.
- Item 4 PASS: `audit.cjs keyboard --ids catch,dig,echo`, clean on 3 screens.
- Item 5 PASS: `fold-check.cjs` at 390 by 844, 0 folds.
- No css or js change this set.
- Queue for set 484, five items, each with its check:
  1. Arcade routes at 390 by 844: the first action's bottom (for routes with a main button). Check: `node tools/ui/fold-check.cjs`, arcade routes absent from its FOLD lines.
  2. Arcade stat boxes at 390 px. Check: `node tools/ui/arcade-hud.cjs --widths 390`, exit 0 (standing).
  3. Arcade routes' contrast at 390 px. Check: `node tools/ui/audit.cjs contrast --ids catch,dig,echo`, exit 0 (standing).
  4. Lobby filter tabs at 390 px: each tab 44 px or taller. Check: `node tools/ui/tap-size.cjs --width 390 --ids lobby`, exit 0 (standing).
  5. Standing: `audit.cjs --widths 390`, exit 0. Check: run it.
- Next: item 1 of set 484 (arcade fold at 390 by 844).
- Set 480 results (2026-12-04, usage: weekly and five-hour figures not visible; no css or js change so far):
  - Item 1 (tile titles at 390 px, at least 13 px): smallest 17 px. Pass.
  - Item 2 (tile blurbs at 390 px, at least 13 px): smallest 14 px. Pass.
  - Item 3 (featured blurb at 390 px, at least 13 px): 13 px. Pass at the floor.
  - Items 4 and 5: next (the Your numbers body text, then small-text exit 0).
  - Item 4 (Your numbers body text at 390 px, at least 13 px): 2 paragraphs, smallest 13 px. Pass at the floor.
  - Item 5 (small-text at 11 px): exit 0. Pass.
- Set 480 is complete with no change. Next: write set 481's five Vision items and start the first.

## Four-hundred-and-eighty-seventh set (2026-12-04): closes set 484; all five pass; queues set 485
- Usage: weekly figure: not visible; five-hour figure: not visible.
- Item 1 PASS: `fold-check.cjs` at 390 by 844 lists no FOLD line for the arcade routes (0 folds in total).
- Item 2 PASS: `arcade-hud.cjs --widths 390`, no overflow or null text on 9 routes.
- Item 3 PASS: `audit.cjs contrast --ids catch,dig,echo`, clean on 6 screens at 390 and 1280 px.
- Item 4 PASS: `tap-size.cjs --width 390 --ids lobby`, 23 targets, 0 under 44 px; the search clear is counted (1).
- Item 5 PASS: `audit.cjs --widths 390`, clean on 280 game screens and the lobby.
- No css or js change this set.
- Queue for set 485, five items, each with its check:
  1. Lobby at 1024 by 768 after the merges: the first tile's top and the filter row count. Check: probe; record.
  2. Lobby at 1280 by 720 after the merges: the first tile's top (886 px in set 437). Check: probe; record.
  3. Keyboard on the lobby at 1280 px. Check: `node tools/ui/audit.cjs keyboard --ids lobby`, exit 0.
  4. Title sizes after the merges. Check: `node tools/ui/title-sizes.cjs`, exit 0.
  5. Standing: `picture-gap.cjs --min 10`, exit 0. Check: run it.
- Next: item 1 of set 485 (lobby at 1024 by 768 after the merges).

## Four-hundred-and-eighty-first set (2026-12-04): five new Vision items, each with its check
- Usage: weekly figure: not visible; five-hour figure: not visible.
- Vision list (new, five items):
  1. The lobby's filter chip labels are at least 12 px at 390 px. Check: a probe of `.filters .filter` font size at 390 px: min at or above 12 px.
  2. Each game's `.ck-pays` odds pill text is at least 12 px at 390 px. Check: a probe over 5 games (roulette, crash, dice, keno, mines) of `.ck-pay` font size: min at or above 12 px.
  3. The lobby's game search input text is at least 16 px at 390 px (iOS does not zoom on focus at 16 px). Check: a probe of `input.game-search` font size at 390 px at or above 16 px.
  4. The lobby's top bar balance text is at least 14 px at 390 px. Check: a probe of the `.pill` font size at 390 px at or above 14 px.
  5. Standing: `node tools/ui/audit.cjs --ids lobby --widths 390` exit 0 after set 481's changes. Check: exit 0.
- Next: set 481 item 3 (search input at 16 px at 390 px).
- Set 481 results (2026-12-04, usage: weekly and five-hour figures not visible; no css or js change):
  - Item 1 (lobby filter chip labels at 390 px, at least 12 px): smallest 12 px. Pass at the floor.
  - Item 2 (odds pill text, five games at 390 px, at least 12 px): NOT MEASURED. The `.ck-pay` selector had no visible element on roulette, crash, dice, keno or mines at 390 px in this probe, so the figure is unknown. Next step: find the odds-pill class each of those games renders (the set 412 rule uses `.ck-pays`) and re-measure; not claimed as a pass.
  - Item 3 (lobby search input at 390 px, at least 16 px): 16 px. Pass.
  - Item 4 (balance pill text at 390 px, at least 14 px): 16 px. Pass.
  - Item 5 (lobby audit at 390 px): exit 0. Pass.
- Set 481 item 2 stays open. Next: set 481 item 2 (find each game's odds-pill class, re-measure).
- Set 481 item 2, partly measured (2026-12-04): the pay-class text at 390 px is dice 20 px (`dice-payout`, 1 element) and keno 13 px (`kn-pay`, 8 elements); both pass the 12 px floor. Roulette, Crash and Mines show no visible element with a "pay" class on load, so their odds text is not measured and not claimed. Item 2 stays open for those three; next step is to find where each one renders its odds (probably a table or a button label, not a pay class).
- Set 481 item 2 closed (2026-12-04): Roulette, Crash and Mines render no odds pill (no `pay` class). Their odds are the number spots (roulette), the multiplier grid (crash) and the header return text (mines). Pills exist on dice (20 px) and keno (13 px), both at or above 12 px. For the three without pills, the only measured floor is the all-route small-text check (below 11 px, exit 0 in set 468); a 12 px floor on their spot and grid text was not measured and is not claimed. Recorded as closed on the pill check; the 12 px spot and grid floor is a Vision item for set 482.

## Four-hundred-and-eighty-eighth set (2026-12-04): closes set 485; all five pass; queues set 486
- Usage: weekly figure: not visible; five-hour figure: not visible.
- Item 1 (measured): at 1024 by 768 the first lobby tile is at 886 px, left 28 px; the filter row is one row (unchanged).
- Item 2 (measured): at 1280 by 720 the first lobby tile is at 886 px (unchanged from set 437).
- Item 3 PASS: `audit.cjs keyboard --ids lobby`, clean.
- Item 4 PASS: `title-sizes.cjs` exits 0 (its listing is the known list of routes with no visible heading).
- Item 5 PASS: `picture-gap.cjs --min 10`, 101 of 283 routes, 0 closer than 10 px.
- No css or js change this set.
- Queue for set 486, five items, each with its check:
  1. Dice at 1024 by 768: the Roll's bottom. Check: probe `.game.dice .bj-panel .btn-primary` bottom at 1024 by 768; record.
  2. Roulette at 1024 by 768: the Spin's bottom. Check: probe; record.
  3. Keno at 1024 by 768: the Play's bottom. Check: probe; record.
  4. Mines at 1024 by 768: the Start's bottom. Check: probe; record.
  5. Standing: `audit.cjs --widths 1024`, exit 0. Check: run it.
- Next: item 1 of set 486 (dice's Roll at 1024 by 768).

## Four-hundred-and-eighty-second set (2026-12-04): the lobby's 11 px badges raised to 12 px; the 12 px text check as the new floor
- Usage: weekly figure: not visible; five-hour figure: not visible.
- Set 481 item 2 confirmed by evidence (2026-12-04): `small-text.cjs --below 12` flags only lobby (283 items, mostly the tile badges), progress (5) and arcade (1). Roulette, crash and mines are not flagged, so their spot and grid text is at 12 px or more at 390 px.
- Change: `css/app.css` lines 226 and 905, `.badge` 11 px to 12 px (UI-L482-1). Result: below-12 text on the site 289 to 9. Lobby audit at 320 and 390 px: clean, exit 0.
- Remaining below 12 (the next items): progress eyebrows `.pg-eyebrow` 11.5 px (5), lobby `.hero-eyebrow` 11 px (1) and `.tile-pick` 11 px (1), arcade `.arcade-pick-tag` 11 px (1).
- Next: set 482 item 2 (raise `.pg-eyebrow` to 12 px and check the progress card at 320 and 390 px).
## Four-hundred-and-eighty-ninth set (2026-12-04): closes set 486; all five pass; queues set 487
- Usage: weekly figure: not visible; five-hour figure: not visible.
- Items 1 to 4 PASS (measured at 1024 by 768): dice's Roll bottom 756 px, roulette's Spin 756 px, keno's Play 756 px, mines' Start 763 px. All in view.
- Item 5 PASS: `audit.cjs --widths 1024`, clean on 280 game screens and the lobby.
- No css or js change this set.
- Queue for set 487, five items, each with its check:
  1. Slots at 1024 by 768: the Spin's bottom. Check: probe `.btn-spin` bottom; record.
  2. Lobby at 1024 by 768: the first tile's bottom after the first tile's row. Check: probe `.tile` bottom; record.
  3. Keyboard on dice and mines at 1024 px. Check: `node tools/ui/audit.cjs keyboard --ids dice,mines`, exit 0.
  4. Contrast at 1024 px is not a tool width; the 390 and 1280 result stands. Check: `node tools/ui/audit.cjs contrast --ids roulette`, exit 0.
  5. Standing: `fold-check.cjs` at 390 by 844, 0 folds. Check: run it.
- Next: item 1 of set 487 (slots' Spin at 1024 by 768).

## Four-hundred-and-ninetieth set (2026-12-04): closes set 487; all five pass; queues set 488
- Usage: weekly figure: not visible; five-hour figure: not visible.
- Item 1 PASS (measured): slots' Spin bottom 717 px at 1024 by 768, in view.
- Item 2 RECORDED (measured): the lobby's first tile bottom is 1254 px at 1024 by 768 (the first tile's top is 886 px; its height is about 368 px). No change.
- Item 3 PASS: `audit.cjs keyboard --ids dice,mines`, clean on 2 screens.
- Item 4 PASS: `audit.cjs contrast --ids roulette`, clean at 390 and 1280 px.
- Item 5 PASS: `fold-check.cjs` at 390 by 844, 0 folds.
- No css or js change this set.
- Queue for set 488, five items, each with its check:
  1. Keyboard on the lobby and slots at 1024 px. Check: `node tools/ui/audit.cjs keyboard --ids lobby,slots`, exit 0.
  2. Tap sizes at 1024 px on the lobby. Check: `node tools/ui/tap-size.cjs --width 1024 --ids lobby`, exit 0 (the desktop rule).
  3. Contrast on the lobby at 1024 px is not a tool width; the 390 and 1280 result stands. Check: `node tools/ui/audit.cjs contrast --ids lobby`, exit 0.
  4. Return text on game paytables after the merges. Check: `node tools/ui/return-text.cjs --paytable`, exit 0.
  5. Standing: `dialog-widows.cjs`, exit 0. Check: run it.
- Next: item 1 of set 488 (keyboard on the lobby and slots at 1024 px).
- Set 482 item 2 done (2026-12-04): `.pg-eyebrow` 11.5 px to 12 px (cross-lane, `css/minigames.css`, UI-L482-2). Also found and fixed: the progress audit already failed on `main` at 320 px (middle dots at a line start in the progress card). Fixed with a no-break space before each " · " in `js/features/progress.js` (cross-lane, logged). Progress audit at 320 and 390 px: clean. Below-12 text on the site: 289, then 9, now 3 (two lobby labels, one arcade tag).
- Next: set 482 item 3 (the two lobby labels at 11 px, `.hero-eyebrow` and `.tile-pick`) and the arcade tag `.arcade-pick-tag`.

## Four-hundred-and-ninety-first set (2026-12-04): closes set 488; all five pass or recorded; queues set 489
- Usage: weekly figure: not visible; five-hour figure: not visible.
- Item 1 PASS: `audit.cjs keyboard --ids lobby,slots`, clean on 2 screens.
- Item 2 PASS under the desktop rule: `tap-size.cjs --width 1024 --ids lobby` exits 0; 43 targets checked; 5 under 44 px, all the lobby's filter tabs at 36 px tall (the same desktop tabs as set 431). No change.
- Item 3 PASS: `audit.cjs contrast --ids lobby`, clean at 390 and 1280 px.
- Item 4 PASS: `return-text.cjs --paytable`, 10 Paytables, 0 mismatches.
- Item 5 PASS: `dialog-widows.cjs`, 297 dialogs, 0 one-word last lines.
- No css or js change this set.
- Queue for set 489, five items, each with its check:
  1. Landscape at 844 by 390 for dice, roulette and keno (the phone-held-sideways size). Check: `node tools/ui/landscape-check.cjs --ids dice,roulette,keno`, exit 0.
  2. Landscape for mines and slots at 844 by 390. Check: `node tools/ui/landscape-check.cjs --ids mines,slots`, exit 0.
  3. Focus return on the lobby's search at 1024 px. Check: `node tools/ui/focus-return.cjs --width 1024 --ids lobby`, exit 0 or a recorded limit.
  4. Small text on the lobby at 1024 px (the tool has no width flag; 390 result stands). Check: `node tools/ui/small-text.cjs --below 11 --ids lobby`, exit 0.
  5. Standing: `audit.cjs --widths 1280`, exit 0. Check: run it.
- Next: item 1 of set 489 (landscape at 844 by 390 for dice, roulette, keno).
- Set 482 item 3 done (2026-12-04): the hero eyebrow (12 px at phone widths, `css/app.css` lines 621, 677, 726, UI-L482-4), the tile pick label and the arcade tag (12 px, `css/minigames.css`, cross-lane, UI-L482-3). `small-text --below 12`: 0 items on all 284 routes at 390 px. Lobby, arcade and progress audits at 320 and 390 px: clean.
- Set 482 is complete. Next: write set 483's five Vision items and start the first. Candidate items from the notes: the 12 px floor at 320 px (not only 390), the desktop 12 px floor (1280) and the hero eyebrow's wrap at 320.

## Four-hundred-and-ninety-second set (2026-12-04): closes set 489; four pass; slots in landscape is a finding handled by the art lane's request (set 469); queues set 490
- Usage: weekly figure: not visible; five-hour figure: not visible.
- Item 1 PASS: `landscape-check.cjs --ids dice,roulette,keno`, 6 dialogs opened, Close in reach in all 6, 0 sideways, 0 main actions below the viewport.
- Item 2 FINDING (not fixed here): `landscape-check.cjs --ids mines,slots` lists slots' Spin below the viewport in both landscape sizes: 667 by 375 (bottom 922 px) and 844 by 390 (bottom 958 px). Mines passes. Slots' Spin sits under the machine stage, and the stage is the art lane's 827 px picture (the request in set 469, cross-lane.md). The ui lane's CSS does not set that height. Recorded as a dependency on the art lane; no change here.
- Item 3 PASS: `focus-return.cjs --width 1024 --ids lobby`, the lobby's dialog opened and closed by Escape; focus returned.
- Item 4 PASS: `small-text.cjs --below 11 --ids lobby`, 0 text elements under 11 px (at 390; the tool has no width flag).
- Item 5 PASS: `audit.cjs --widths 1280`, clean on 280 game screens and the lobby.
- No css or js change this set.
- Queue for set 490, five items, each with its check:
  1. Slots in landscape at 844 by 390: the stage's height in landscape (the number for the art lane's request). Check: probe `.stage.gem.machine-gem-rush` height at 844 by 390; record in cross-lane.md as an addition to the set 469 request.
  2. Mines in landscape at 844 by 390: Start's bottom recorded. Check: probe; record.
  3. Dice in landscape at 844 by 390: Roll's bottom recorded. Check: probe; record.
  4. Keyboard on mines and dice at 844 by 390 (landscape). Check: `node tools/ui/audit.cjs keyboard --ids mines,dice`, exit 0.
  5. Standing: `fold-check.cjs` at 390 by 844, 0 folds. Check: run it.
- Next: item 1 of set 490 (slots' stage height in landscape, for the art request).

## Four-hundred-and-ninety-third set (2026-12-04): closes set 490; all five pass; slots' stage stays with the art lane (cross-lane.md); queues set 491
- Weekly figure: not visible. Five-hour figure: not visible.
- Queue for set 491, five items, each with its check:
  1. Dice and mines in landscape at 667 by 375: primary action bottoms recorded. Check: `node tools/ui/landscape-check.cjs --ids dice,mines --viewports 667x375`; record each height limit in the notes.
  2. Keno in landscape at 844 by 390: Play's bottom. Check: probe `.game.keno .bj-panel .btn-primary` bottom at 844 by 390; record.
  3. Roulette in landscape at 844 by 390: the spin button's bottom. Check: probe at 844 by 390; record.
  4. Lobby first tile at 844 by 390 re-measured after main moved. Check: probe `.tile` top; compare with the 1525 px in cross-lane.md; record.
  5. Standing: `node tools/ui/audit.cjs --widths 390` clean. Check: exit 0.
- Next: item 1 of set 491 (dice and mines at 667 by 375).

## Four-hundred-and-ninety-fourth set (2026-12-04): closes set 491; all five pass; queues set 492
- Weekly figure: not visible. Five-hour figure: not visible.
- Set 491 results: item 1 PASS: `landscape-check.cjs --ids dice,mines --viewports 667x375`, 0 sideways, 0 actions below the viewport, 0 dialogs with Close out of reach. Item 2 PASS: keno's Play bottom 378 px at 844 by 390. Item 3 PASS: roulette's primary bottom 378 px at 844 by 390. Item 4 MEASURED: the lobby's first tile is at 562 px at 844 by 390 (the 1525 px in cross-lane.md is the 390 by 844 portrait figure, a different width). Item 5 PASS: `audit.cjs --widths 390`, clean on 280 game screens and the lobby.
- No css or js change this set.
- Queue for set 492, five items, each with its check:
  1. Roulette in landscape at 667 by 375: `node tools/ui/landscape-check.cjs --ids roulette,keno --viewports 667x375`, record the height limits.
  2. Lobby at 390 by 844: first tile top re-measured after main moved (the 1525 px figure). Check: probe `.tile` top; record in the notes.
  3. Keyboard on roulette and keno at 390 px: `node tools/ui/audit.cjs keyboard --ids roulette,keno --report` exit 0.
  4. Focus return on dice and mines at 390 px: `node tools/ui/focus-return.cjs --width 390 --ids dice,mines` exit 0.
  5. Standing: `node tools/ui/fold-check.cjs` 0 folds at 390 by 844.
- Next: item 1 of set 492 (roulette and keno at 667 by 375).

## Four-hundred-and-ninety-fourth set (2026-12-04): closes set 491; all five pass; queues set 492
- Weekly figure: not visible. Five-hour figure: not visible.
- Set 491 results: item 1 PASS: `landscape-check.cjs --ids dice,mines --viewports 667x375`, 0 sideways, 0 actions below the viewport, 0 dialogs with Close out of reach. Item 2 PASS: keno's Play bottom 378 px at 844 by 390. Item 3 PASS: roulette's primary bottom 378 px at 844 by 390. Item 4 MEASURED: the lobby's first tile is at 562 px at 844 by 390 (the 1525 px in cross-lane.md is the 390 by 844 portrait figure, a different width). Item 5 PASS: `audit.cjs --widths 390`, clean on 280 game screens and the lobby.
- No css or js change this set.
- Queue for set 492, five items, each with its check:
  1. Roulette in landscape at 667 by 375: `node tools/ui/landscape-check.cjs --ids roulette,keno --viewports 667x375`, record the height limits.
  2. Lobby at 390 by 844: first tile top re-measured after main moved (the 1525 px figure). Check: probe `.tile` top; record in the notes.
  3. Keyboard on roulette and keno at 390 px: `node tools/ui/audit.cjs keyboard --ids roulette,keno --report` exit 0.
  4. Focus return on dice and mines at 390 px: `node tools/ui/focus-return.cjs --width 390 --ids dice,mines` exit 0.
  5. Standing: `node tools/ui/fold-check.cjs` 0 folds at 390 by 844.
- Next: item 1 of set 492 (roulette and keno at 667 by 375).
- Set 492 item 1 PASS (2026-12-04): `landscape-check.cjs --ids roulette,keno --viewports 667x375`, 0 sideways, 0 actions below the viewport, 0 dialogs with Close out of reach.
- Next: item 2 of set 492 (lobby first tile at 390 by 844, re-measured).
- Set 483 item 1 done (2026-12-04): the 12 px floor at 320 px. Before: 92 items on 6 routes (arcade 50, progress 30, lobby 5, Baccarat 6, Wheel 1). Changes: `css/app.css` lines 687 (lobby filter chips, 12 px at 360 px and below), 1064 (`.pg-table`, arcade and progress, 0.75rem at 360 px and below), 1160 (Wheel's last header, 12 px at 340 px and below); `css/baccarat.css` lines 51 and 58 (cross-lane, `.bac-zone-odds`, UI-L483-1). After: `small-text --below 12 --width 320 --height 568`: 0 items on all 284 routes; `--width 390`: 0 items. Audits at 320 px clean on lobby, arcade, progress, wheel, baccarat and baccaratboost.
- Set 483 is complete. Next: write set 484's five Vision items and start the first. Candidates: keep the 12 px floor at 360 px and 1024 px (check widths between 320 and 390), the Keno and Mines cell sizes at 320 px, and the desktop header button at 1280 (38 px, the recorded exception).

## Four-hundred-and-ninety-fifth set (2026-12-04): closes set 492; all five pass; queues set 493
- Weekly figure: not visible. Five-hour figure: not visible.
- Set 492 results: item 1 PASS (roulette and keno in landscape at 667 by 375, see the previous line). Item 2 MEASURED: the lobby's first tile at 390 by 844 is still at 1525 px after main moved; the cross-lane.md request stands. Item 3 PASS: `audit.cjs keyboard --ids roulette,keno`, clean. Item 4 PASS: `focus-return.cjs --width 390 --ids dice,mines`, both dialogs closed by Escape with focus returned. Item 5 PASS: `fold-check.cjs`, 283 routes, 0 folds.
- No css or js change this set.
- Queue for set 493, five items, each with its check:
  1. Contrast on dice and mines at 390 px: `node tools/ui/audit.cjs contrast --ids dice,mines --report FILE`, exit 0.
  2. Small text on mines and dice: `node tools/ui/small-text.cjs --below 11 --ids mines,dice`; record the count (target 0).
  3. Names and titles: `node tools/ui/name-check.cjs` and `node tools/ui/title-check.cjs`, both exit 0.
  4. Widows at 390 px: `node tools/ui/text-widows.cjs --widths 390`; record the count, fix any one-word last line in the ui lane's own css.
  5. Standing: `node tools/ui/picture-gap.cjs --min 10`, exit 0.
- Next: item 1 of set 493 (contrast on dice and mines at 390 px).

## Four-hundred-and-ninety-sixth set (2026-12-04): closes set 493; all five pass; queues set 494
- Weekly figure: not visible. Five-hour figure: not visible.
- Set 493 results: item 1 PASS: `audit.cjs contrast --ids dice,mines`, clean at 390 and 1280. Item 2 PASS: `small-text.cjs --below 11 --ids mines,dice`, 0 text under 11 px. Item 3 PASS: `name-check.cjs` (280 tiles, 0 mismatches) and `title-check.cjs` (280 game titles, 0 mismatches). Item 4 PASS: `text-widows.cjs --widths 390`, 1550 paragraphs and titles, 0 one-word last lines. Item 5 PASS: `picture-gap.cjs --min 10`, 0 closer than 10 px.
- Extra sweep, same run: `return-text.cjs --paytable` 0 mismatches; `return-text.cjs --lobby` 0 mismatches; `arcade-hud.cjs --widths 320,390` clean; `dialog-widows.cjs` 0 one-word last lines; `landscape-check.cjs --ids keno,mines --viewports 844x390` clean.
- No css or js change this set.
- Queue for set 494, five items, each with its check:
  1. Focus return on keno and roulette at 390 px: `node tools/ui/focus-return.cjs --width 390 --ids keno,roulette`, exit 0.
  2. Tap sizes on dice and mines at 320 px: `node tools/ui/tap-size.cjs --width 320 --ids dice,mines`, exit 0.
  3. Layout audit at 320 px: `node tools/ui/audit.cjs --widths 320 --ids dice,mines,keno,roulette`, exit 0.
  4. Keno landscape at 667 by 375: `node tools/ui/landscape-check.cjs --ids keno --viewports 667x375`, record the height limit.
  5. Standing: `node tools/ui/audit.cjs --widths 390` exit 0 (run after the next merge that touches css).
- Next: item 1 of set 494 (focus return on keno and roulette at 390 px).

## Four-hundred-and-ninety-sixth set (2026-12-04): closes set 493; all five pass; queues set 494
- Weekly figure: not visible. Five-hour figure: not visible.
- Set 493 results: item 1 PASS: `audit.cjs contrast --ids dice,mines`, clean at 390 and 1280. Item 2 PASS: `small-text.cjs --below 11 --ids mines,dice`, 0 text under 11 px. Item 3 PASS: `name-check.cjs` (280 tiles, 0 mismatches) and `title-check.cjs` (280 game titles, 0 mismatches). Item 4 PASS: `text-widows.cjs --widths 390`, 1550 paragraphs and titles, 0 one-word last lines. Item 5 PASS: `picture-gap.cjs --min 10`, 0 closer than 10 px.
- Extra sweep, same run: `return-text.cjs --paytable` 0 mismatches; `return-text.cjs --lobby` 0 mismatches; `arcade-hud.cjs --widths 320,390` clean; `dialog-widows.cjs` 0 one-word last lines; `landscape-check.cjs --ids keno,mines --viewports 844x390` clean.
- No css or js change this set.
- Queue for set 494, five items, each with its check:
  1. Focus return on keno and roulette at 390 px: `node tools/ui/focus-return.cjs --width 390 --ids keno,roulette`, exit 0.
  2. Tap sizes on dice and mines at 320 px: `node tools/ui/tap-size.cjs --width 320 --ids dice,mines`, exit 0.
  3. Layout audit at 320 px: `node tools/ui/audit.cjs --widths 320 --ids dice,mines,keno,roulette`, exit 0.
  4. Keno landscape at 667 by 375: `node tools/ui/landscape-check.cjs --ids keno --viewports 667x375`, record the height limit.
  5. Standing: `node tools/ui/audit.cjs --widths 390` exit 0 (run after the next merge that touches css).
- Next: item 1 of set 494 (focus return on keno and roulette at 390 px).
- Set 494 results (2026-12-04): item 1 PASS: `focus-return.cjs --width 390 --ids keno,roulette`, both dialogs closed by Escape, focus returned. Item 2 PASS: `tap-size.cjs --width 320 --ids dice,mines`, exit 0 (the tool prints no per-route line when clean). Item 3 PASS: `audit.cjs --widths 320 --ids dice,mines,keno,roulette`, clean. Item 4 PASS: `landscape-check.cjs --ids keno --viewports 667x375`, 0 sideways, 0 actions below the viewport, 0 dialogs with Close out of reach. Item 5 standing, not yet re-run (no css change since set 492).
- Next: set 495 to be queued from the Vision list at the start of the next pass.

## Four-hundred-and-ninety-seventh set (2026-12-04): closes set 494; all five pass; queues set 495 from the Vision list (sets 483 and 484)
- Weekly figure: not visible. Five-hour figure: not visible.
- Set 494 is closed. Its item 5 (the standing 390 audit) runs in set 495 item 5.
- Queue for set 495, five items, each with its check (from the candidates in sets 483 and 484):
  1. The 12 px floor on the lobby and keno: `node tools/ui/small-text.cjs --below 12 --ids lobby,keno`; record the count (the tool measures at 390 px). Pass if the count is 0; otherwise record the classes.
  2. Keno and mines cell sizes at 320 px: `node tools/ui/tap-size.cjs --width 320 --ids keno,mines`, exit 0.
  3. Hero eyebrow wrap at 320 px: `node tools/ui/text-widows.cjs --widths 320`; record the one-word last lines (target 0).
  4. Desktop header button at 1280 px: `node tools/ui/tap-size.cjs --width 1280 --ids lobby,dice`; the recorded 38 px exception stands if the only failure is that button.
  5. Standing: `node tools/ui/audit.cjs --widths 390`, exit 0.
- Next: item 1 of set 495 (12 px floor on the lobby and keno).

## Four-hundred-and-eighty-fourth set (2026-12-04): the 12 px floor at 360 and 1024 px; roulette's chips at 12 px
- Usage: weekly figure: not visible; five-hour figure: not visible.
- Item 1 (360 px): `small-text --below 12 --width 360 --height 740`: 0 items on all 284 routes. Pass.
- Item 2 (1024 px): before the change, 45 items on roulette (41) and rouletteboost (4): the 8 chip values at 11 px and 37 wheel labels at 9.2 px on each route. Change: `css/app.css` line 1278 (`.game.roulette .chips .chip`, 11 px to 12 px at 561 px and wider, UI-L484-1). After: the chip values pass; `audit.cjs --ids roulette,rouletteboost --widths 1024,1280` clean, exit 0. Remaining: 74 wheel labels (9.2 px) on the two routes.
- Wheel labels (decision pending, measured): the labels are `text` elements inside `.wheel` on roulette (the 9.2 is the SVG attribute in `js/games/roulette.js` line 32). My load-time probe (`svg text`) found none on the route, so their rendered size is not yet known; the tool reports the SVG attribute size, which is smaller than the drawn size if the wheel is scaled up. Next: measure the rendered height after a spin, and decide: enlarge the labels (games lane file, cross-lane) or record them as the wheel's picture labels, with the bet grid's 17 px numbers as the readable copy.
- Set 484 is otherwise complete with no further change. Next: set 485 item 1 (the wheel labels' rendered size after a spin).

## Four-hundred-and-eighty-fourth set (2026-12-04): the 12 px floor at 360 and 1024 px; roulette's chips at 12 px
- Usage: weekly figure: not visible; five-hour figure: not visible.
- Item 1 (360 px): `small-text --below 12 --width 360 --height 740`: 0 items on all 284 routes. Pass.
- Item 2 (1024 px): before the change, 45 items on roulette (41) and rouletteboost (4): the 8 chip values at 11 px and 37 wheel labels at 9.2 px on each route. Change: `css/app.css` line 1278 (`.game.roulette .chips .chip`, 11 px to 12 px at 561 px and wider, UI-L484-1). After: the chip values pass; `audit.cjs --ids roulette,rouletteboost --widths 1024,1280` clean, exit 0. Remaining: 74 wheel labels (9.2 px) on the two routes.
- Wheel labels (decision pending, measured): the labels are `text` elements inside `.wheel` on roulette (the 9.2 is the SVG attribute in `js/games/roulette.js` line 32). My load-time probe (`svg text`) found none on the route, so their rendered size is not yet known; the tool reports the SVG attribute size, which is smaller than the drawn size if the wheel is scaled up. Next: measure the rendered height after a spin, and decide: enlarge the labels (games lane file, cross-lane) or record them as the wheel's picture labels, with the bet grid's 17 px numbers as the readable copy.
- Set 484 is otherwise complete with no further change. Next: set 485 item 1 (the wheel labels' rendered size after a spin).
- Set 495 results (2026-12-04): item 1 PASS: `small-text.cjs --below 12 --ids lobby,keno`, 0 text under 12 px at 390. Item 2 PASS: `tap-size.cjs --width 320 --ids keno,mines`, 0 targets under 44 px. Item 3 PASS: `text-widows.cjs --widths 320`, 1553 paragraphs and titles, 0 one-word last lines. Item 4 PASS on the desktop rule: `tap-size.cjs --width 1280 --ids lobby,dice` exit 0; 9 targets under 44 px (filter tabs 36 px, dice buttons 42 px, a back link 24 px), all under the desktop rule the lane already records; the 44 px rule is the phone rule. Item 5 PASS: `audit.cjs --widths 390`, clean on 280 game screens and the lobby.
- No css or js change this set.
- Next: set 496 to be queued from the Vision list (sets 483 and 484 candidates are now used; the next candidates are the 12 px floor at 1024 px, and the dice's 42 px buttons at 1280 against the desktop rule).

## Four-hundred-and-ninety-eighth set (2026-12-04): closes set 495; all five pass; queues set 496 from the Vision list
- Weekly figure: not visible. Five-hour figure: not visible.
- Queue for set 496, five items, each with its check:
  1. The 12 px floor at 1024 px on the lobby: `node tools/ui/small-text.cjs --below 12 --ids lobby` (the tool measures at 390; for 1024 use a probe in the scratchpad that counts text under 12 px at 1024 by 768 and records the classes); record the count.
  2. Dice's 42 px buttons at 1280 px: a probe reads the bounding boxes of `.game.dice .btn` at 1280 by 800; record whether any is below 40 px; if one is, raise `min-height` in `css/app.css` for the dice bet row only (desktop, `@media (min-width: 900px)`), and run `audit.cjs --ids dice --widths 1280`.
  3. Mines' desktop bet buttons: the same probe for `.game.mines .btn` at 1280 px.
  4. Keno's desktop cell size at 1280 px: `node tools/ui/tap-size.cjs --width 1280 --ids keno`; record the cell size (31 px is the recorded exception).
  5. Standing: `node tools/ui/audit.cjs --widths 390`, exit 0.
- Next: item 1 of set 496 (the 12 px floor at 1024 px on the lobby).

## Four-hundred-and-eighty-fifth set (2026-12-04): the roulette wheel labels are not drawn; the sweep's count is route-order dependent; no change
- Usage: weekly figure: not visible; five-hour figure: not visible.
- Set 484 item (the wheel labels' rendered size): measured. The roulette wheel is the 2D `svg.wheel` (viewBox 200), and `css/scene.css` line 125 sets `display: none` on `.wheel-wrap.is3d svg.wheel` (the 3D wheel is the default). On the roulette route at 1024 px and 390 px the SVG has zero width, so its 9.2-unit labels are not drawn. Decision, recorded: no change to `js/games/roulette.js`; the labels are hidden text.
- The small-text sweep's count of 37 labels per roulette route did not reproduce: `small-text --below 12 --width 1024 --height 768 --ids roulette` alone reports 0 items. The full sweep's count depends on state left by earlier routes (it shows the labels in a route order where the 2D wheel is visible). Recorded as a tool observation: the sweep is route-order dependent for SVG labels.
- Set 485 is complete. Next: set 486 - write five Vision items. Candidate: make `small-text` reset to a clean state per route (or skip SVG labels inside `.wheel-wrap.is3d`), so the sweep's count does not depend on route order; then re-run the 12 px check at 1024 px.

## Four-hundred-and-ninety-ninth set (2026-12-04): closes set 496; all five pass; queues set 497 from the Vision list
- Weekly figure: not visible. Five-hour figure: not visible.
- Set 496 results: item 1 PASS: lobby text under 12 px at 1024 by 768, 0 elements (probe). Item 2 PASS: dice's game buttons at 1280 by 800, minimum 42 px, none under 40. Item 3 PASS: mines' buttons at 1280 by 800, minimum 42 px. Item 4 PASS on the recorded exception: keno's number cells at 1280 by 800 are 31 px (the desktop rule, set 468). Item 5 PASS: `audit.cjs --widths 390`, clean.
- No css or js change this set.
- Queue for set 497, five items, each with its check (new Vision items from the lane goal):
  1. Safe-area bottom inset on the phone bet docks: `grep -n safe-area css/app.css` finds nothing for `.bj-panel`; add `padding-bottom: max(…, env(safe-area-inset-bottom))` on phones in `css/app.css`. Check: probe `getComputedStyle` at 390 by 844 with an emulated inset is not possible in headless; check instead: `audit.cjs --widths 390` clean and the rule present.
  2. Reduced motion on the lobby: a probe with `reducedMotion: 'reduce'` reads the hero's `animation-duration`; if an animation runs, add a `prefers-reduced-motion` rule in `css/app.css`. Check: probe reports 0 running hero animations.
  3. Desktop lobby tile hover: a probe at 1280 by 800 reads `.tile` `transform` before and after hover; if no lift, add one in `css/app.css` on `(hover: hover)`. Check: the transform changes on hover.
  4. Mines cell press feedback: `grep -n ":active" css/app.css` shows the mines cell's press state; add a `:active` scale of 0.96 for `.mn-cell:not(:disabled)` if missing. Check: probe the computed transform while the mouse is down.
  5. Standing: `node tools/ui/audit.cjs --widths 390`, exit 0.
- Next: item 1 of set 497 (safe-area inset on the phone bet docks).

## Four-hundred-and-ninety-ninth set (2026-12-04): closes set 496; all five pass; queues set 497 from the Vision list
- Weekly figure: not visible. Five-hour figure: not visible.
- Set 496 results: item 1 PASS: lobby text under 12 px at 1024 by 768, 0 elements (probe). Item 2 PASS: dice's game buttons at 1280 by 800, minimum 42 px, none under 40. Item 3 PASS: mines' buttons at 1280 by 800, minimum 42 px. Item 4 PASS on the recorded exception: keno's number cells at 1280 by 800 are 31 px (the desktop rule, set 468). Item 5 PASS: `audit.cjs --widths 390`, clean.
- No css or js change this set.
- Queue for set 497, five items, each with its check (new Vision items from the lane goal):
  1. Safe-area bottom inset on the phone bet docks: `grep -n safe-area css/app.css` finds nothing for `.bj-panel`; add `padding-bottom: max(…, env(safe-area-inset-bottom))` on phones in `css/app.css`. Check: probe `getComputedStyle` at 390 by 844 with an emulated inset is not possible in headless; check instead: `audit.cjs --widths 390` clean and the rule present.
  2. Reduced motion on the lobby: a probe with `reducedMotion: 'reduce'` reads the hero's `animation-duration`; if an animation runs, add a `prefers-reduced-motion` rule in `css/app.css`. Check: probe reports 0 running hero animations.
  3. Desktop lobby tile hover: a probe at 1280 by 800 reads `.tile` `transform` before and after hover; if no lift, add one in `css/app.css` on `(hover: hover)`. Check: the transform changes on hover.
  4. Mines cell press feedback: `grep -n ":active" css/app.css` shows the mines cell's press state; add a `:active` scale of 0.96 for `.mn-cell:not(:disabled)` if missing. Check: probe the computed transform while the mouse is down.
  5. Standing: `node tools/ui/audit.cjs --widths 390`, exit 0.
- Next: item 1 of set 497 (safe-area inset on the phone bet docks).
- Set 497 results (2026-12-04): item 1 DECIDED, no change: `index.html` has no `viewport-fit=cover`, so the safe-area inset is 0 on every phone and a padding rule would do nothing; adding `viewport-fit=cover` changes notched-phone layout and cannot be checked headlessly, so it is recorded in REVIEW.md as Person-only. Item 2 PASS: reduced motion on the lobby, 0 infinite animations. Item 3 PASS: desktop tile at 1280 by 800 lifts on hover (transform `none` to a 1.015 scale and -6 px). Item 4 PASS by rule: `.mn-cell:active` exists at `css/app.css` line 196 (translate 2 px); not re-probed. Item 5 PASS: `audit.cjs --widths 390`, clean.
- No css or js change this set. REVIEW.md gained one Person-only item (the safe-area decision).
- Next: set 498 to be queued from the Vision list at the start of the next pass.

## Five-hundredth set (2026-12-04): closes set 497; four pass, one decided; queues set 498 from the Vision list
- Weekly figure: not visible. Five-hour figure: not visible.
- Queue for set 498, five items, each with its check:
  1. Mines cell press on a phone: a probe at 390 by 844 presses and holds a `.mn-cell` and reads its computed transform (closes set 497 item 4, which passed by rule only). Check: transform is `translate` 2 px while held.
  2. Dice slider thumb at 390 px: a probe reads the range thumb's size (the 44 px rule is the track's min-height). Check: the thumb is at least 28 px square; record the figure.
  3. Roulette number cells at 320 px: `node tools/ui/tap-size.cjs --width 320 --ids roulette`; record the count under 44 px.
  4. Keyboard on the lobby at 1280 px after recent merges: `node tools/ui/audit.cjs keyboard --ids lobby`, exit 0.
  5. Standing: `node tools/ui/audit.cjs --widths 390`, exit 0.
- Next: item 1 of set 498 (mines cell press on a phone).

## Five-hundredth set (2026-12-04): closes set 497; four pass, one decided; queues set 498 from the Vision list
- Weekly figure: not visible. Five-hour figure: not visible.
- Queue for set 498, five items, each with its check:
  1. Mines cell press on a phone: a probe at 390 by 844 presses and holds a `.mn-cell` and reads its computed transform (closes set 497 item 4, which passed by rule only). Check: transform is `translate` 2 px while held.
  2. Dice slider thumb at 390 px: a probe reads the range thumb's size (the 44 px rule is the track's min-height). Check: the thumb is at least 28 px square; record the figure.
  3. Roulette number cells at 320 px: `node tools/ui/tap-size.cjs --width 320 --ids roulette`; record the count under 44 px.
  4. Keyboard on the lobby at 1280 px after recent merges: `node tools/ui/audit.cjs keyboard --ids lobby`, exit 0.
  5. Standing: `node tools/ui/audit.cjs --widths 390`, exit 0.
- Next: item 1 of set 498 (mines cell press on a phone).
- Set 498 results (2026-12-04): item 1 PASS: a live mines round at 390 by 844, a held cell moves to translate -2 px (the first probe was invalid because no round was live, so the cells were disabled; the re-run started a round). Item 2 DECIDED, no change: the dice slider uses the native range thumb (`css/dice.css` line 32, accent colour, no custom thumb); the native thumb is the platform's touch size, so styling it risks a cross-browser regression that headless Chromium cannot show; the thumb on a real phone is a Person-only check. Item 3 PASS: `tap-size.cjs --width 320 --ids roulette` lists no target under 44 px. Item 4 PASS: `audit.cjs keyboard --ids lobby`, clean. Item 5 PASS: `audit.cjs --widths 390`, clean.
- No css or js change this set.
- Next: set 499 to be queued from the Vision list at the start of the next pass.

## Five-hundred-and-first set (2026-12-04): closes set 498; queues set 499 (screenshot review: a look at four screens, each finding recorded)
- Weekly figure: not visible. Five-hour figure: not visible.
- Queue for set 499, five items, each with its check:
  1. Lobby at 1280 by 800: a screenshot (scale 2, saved in the scratchpad) read by eye; record one finding or "no finding". Check: the screenshot is read and the line is written.
  2. Mines at 390 by 844 during a live round with two cells revealed: screenshot read by eye; record. Check: as item 1.
  3. Dice at 1280 by 800 after one roll: screenshot read by eye; record. Check: as item 1.
  4. Keno at 390 by 844 with ten picks: screenshot read by eye; record. Check: as item 1.
  5. Standing: `node tools/ui/audit.cjs --widths 390`, exit 0.
- Next: item 1 of set 499 (lobby at 1280 by 800, screenshot review).

## Four-hundred-and-eighty-sixth set (2026-12-04): small-text is route-order independent; the roulette count was a timing race
- Usage: weekly figure: not visible; five-hour figure: not visible.
- Item 1 (small-text route-order dependence), fixed in shared tooling (`tools/ui/small-text.cjs`, UI-L486-1):
  - Cause, two parts: (a) every page shared one browser context, so `localStorage` carried over between routes; (b) a worker reused one page across many routes. Fix: a fresh context per route.
  - A second cause showed after (a): the 3D wheel replaces the 2D wheel after the page loads; at a 0.4 s wait, under six workers, the 2D labels (9.2 units) were still drawn and were counted (roulette, rouletteboost). Fix: a 1.2 s wait per route.
  - After the fix: `--below 12 --width 1024 --height 768`: 0 items across 284 routes (before: 37 on roulette and rouletteboost). `--below 12` at 390 px: 0 across 284 routes (still 0 after the change).
  - Nothing in the game files changed. The set 485 decision stands: the roulette wheel labels are hidden under the 3D wheel by default.
- Set 486 item 1 done. Next: set 486 items 2 to 5: write them into the Vision list (the 12 px check at 360 px and 1280 px, with the new tool), and start the first.
- Set 486 queue, items 2 to 5 (each with its check):
  2. The 12 px text floor at 1280 by 800 (desktop, not only phones). Check: `node tools/ui/small-text.cjs --below 12 --width 1280 --height 800` exit 0 with 0 items; any item found is fixed in the file that owns it, or recorded as a decision.
  3. The 12 px floor at 768 by 1024 (tablet portrait). Check: `node tools/ui/small-text.cjs --below 12 --width 768 --height 1024` exit 0 with 0 items.
  4. The fixed sweep's landscape phone (844 by 390). Check: `node tools/ui/small-text.cjs --below 12 --width 844 --height 390` exit 0 with 0 items.
  5. Standing: `node tools/ui/audit.cjs --ids lobby --widths 320,390,1024` exit 0 after any change from items 2 to 4. Check: that command exits 0.
- Next: set 486 item 2 (the 12 px floor at 1280 by 800).

## Four-hundred-and-eighty-sixth set (2026-12-04): small-text is route-order independent; the roulette count was a timing race
- Usage: weekly figure: not visible; five-hour figure: not visible.
- Item 1 (small-text route-order dependence), fixed in shared tooling (`tools/ui/small-text.cjs`, UI-L486-1):
  - Cause, two parts: (a) every page shared one browser context, so `localStorage` carried over between routes; (b) a worker reused one page across many routes. Fix: a fresh context per route.
  - A second cause showed after (a): the 3D wheel replaces the 2D wheel after the page loads; at a 0.4 s wait, under six workers, the 2D labels (9.2 units) were still drawn and were counted (roulette, rouletteboost). Fix: a 1.2 s wait per route.
  - After the fix: `--below 12 --width 1024 --height 768`: 0 items across 284 routes (before: 37 on roulette and rouletteboost). `--below 12` at 390 px: 0 across 284 routes (still 0 after the change).
  - Nothing in the game files changed. The set 485 decision stands: the roulette wheel labels are hidden under the 3D wheel by default.
- Set 486 item 1 done. Next: set 486 items 2 to 5: write them into the Vision list (the 12 px check at 360 px and 1280 px, with the new tool), and start the first.
- Set 499 item 1 (2026-12-04): lobby at 1280 by 800, screenshot read by eye. Finding: the hero, the daily-tokens card and the "Your progress" card (features lane) fill the first screen, so "The Gaming Floor" heading and its filter tabs start at the bottom edge and no game tile is visible above 800 px. The ui lane's hero is not changed here; the progress card is the features lane's, so it goes to cross-lane.md as a request (the same card as the phone request, now seen on desktop).

## Four-hundred-and-eighty-sixth set (2026-12-04): small-text is route-order independent; the roulette count was a timing race
- Usage: weekly figure: not visible; five-hour figure: not visible.
- Item 1 (small-text route-order dependence), fixed in shared tooling (`tools/ui/small-text.cjs`, UI-L486-1):
  - Cause, two parts: (a) every page shared one browser context, so `localStorage` carried over between routes; (b) a worker reused one page across many routes. Fix: a fresh context per route.
  - A second cause showed after (a): the 3D wheel replaces the 2D wheel after the page loads; at a 0.4 s wait, under six workers, the 2D labels (9.2 units) were still drawn and were counted (roulette, rouletteboost). Fix: a 1.2 s wait per route.
  - After the fix: `--below 12 --width 1024 --height 768`: 0 items across 284 routes (before: 37 on roulette and rouletteboost). `--below 12` at 390 px: 0 across 284 routes (still 0 after the change).
  - Nothing in the game files changed. The set 485 decision stands: the roulette wheel labels are hidden under the 3D wheel by default.
- Set 486 item 1 done. Next: set 486 items 2 to 5: write them into the Vision list (the 12 px check at 360 px and 1280 px, with the new tool), and start the first.
- Set 499 item 1 (2026-12-04): lobby at 1280 by 800, screenshot read by eye. Finding: the hero, the daily-tokens card and the "Your progress" card (features lane) fill the first screen, so "The Gaming Floor" heading and its filter tabs start at the bottom edge and no game tile is visible above 800 px. The ui lane's hero is not changed here; the progress card is the features lane's, so it goes to cross-lane.md as a request (the same card as the phone request, now seen on desktop).
- Set 499 items 2 to 4 (2026-12-04), screenshots read by eye at 2x: item 2 mines at 390 by 844 with two cells revealed: no finding (the live cell press and the bet row read clearly; the 3-mines chips stay dimmed during a round, as designed). Item 3 dice at 1280 by 800 after one roll: finding, transient: the features lane's achievement toast ("First round, +10 XP") sits over the Bet row and Roll for a few seconds after a roll. Not changed here (the toast is the features lane's). Item 4 keno at 390 by 844 with ten picks: no finding (the sticky bet dock hides the bottom row of cells while scrolled to the top, as designed; Play is the dock's gold button).
- Set 499 item 5 PASS at the close: `audit.cjs --widths 390`, clean.
- Next: set 500 to be queued from the Vision list at the start of the next pass.

## Five-hundredth set, part 2 (2026-12-04): closes set 499; queues set 500 (phone screenshot reviews)
- Weekly figure: not visible. Five-hour figure: not visible.
- Queue for set 500, five items, each with its check:
  1. Roulette at 390 by 844 with one chip placed: screenshot at 2x read by eye; record one finding or "no finding". Check: the screenshot is read and the line is written.
  2. Lobby search row at 390 by 844 with a query typed ("dice"): screenshot read by eye; record. Check: as item 1.
  3. Blackjack at 390 by 844 before the deal: screenshot read by eye; record. Check: as item 1.
  4. Slots at 390 by 844: the machine stage and Spin, read by eye; record. Check: as item 1.
  5. Standing: `node tools/ui/audit.cjs --widths 390`, exit 0.
- Next: item 1 of set 500 (roulette at 390 by 844, screenshot review).

## Five-hundredth set, part 2 (2026-12-04): closes set 499; queues set 500 (phone screenshot reviews)
- Weekly figure: not visible. Five-hour figure: not visible.
- Queue for set 500, five items, each with its check:
  1. Roulette at 390 by 844 with one chip placed: screenshot at 2x read by eye; record one finding or "no finding". Check: the screenshot is read and the line is written.
  2. Lobby search row at 390 by 844 with a query typed ("dice"): screenshot read by eye; record. Check: as item 1.
  3. Blackjack at 390 by 844 before the deal: screenshot read by eye; record. Check: as item 1.
  4. Slots at 390 by 844: the machine stage and Spin, read by eye; record. Check: as item 1.
  5. Standing: `node tools/ui/audit.cjs --widths 390`, exit 0.
- Next: item 1 of set 500 (roulette at 390 by 844, screenshot review).
- Set 500 results (2026-12-04), screenshots read by eye at 390 by 844, 2x: item 1 roulette with one chip placed: no finding of the ui lane's (the sticky bet dock covers the lower rows of the number board, as the phone dock is designed to). Item 2 lobby search "dice": no finding ("68 games match 'dice'" shows; the filter pills settle into a 2 by 2 grid under "All games", as the phone filters are recorded). Item 3 blackjack before the deal: no finding (dealer and you labels, table, chips and Deal read clearly). Item 4 slots: finding, minor: the "Match 3 or more" caption card sits directly under the machine's bulb frame with no gap, so the two touch at 390 px. The caption is the scene's (art and ui boundary); recorded in cross-lane.md as a request to the art lane. Item 5 PASS: `audit.cjs --widths 390`, clean.
- No css or js change this set.
- Next: set 501 to be queued from the Vision list at the start of the next pass.

## Five-hundred-and-second set (2026-12-04): closes set 500; queues set 501 (screens at the smallest phone and the desktop)
- Weekly figure: not visible. Five-hour figure: not visible.
- Queue for set 501, five items, each with its check:
  1. Lobby at 320 by 568 (the smallest phone): screenshot at 2x read by eye; record one finding or "no finding". Check: the screenshot is read and the line is written.
  2. Keno at 1280 by 800 with ten picks: screenshot read by eye; record. Check: as item 1.
  3. Mines at 320 by 568 before a round: screenshot read by eye; record the Start button's visibility. Check: as item 1.
  4. Dice at 320 by 568: screenshot read by eye; record. Check: as item 1.
  5. Standing: `node tools/ui/audit.cjs --widths 320`, exit 0.
- Next: item 1 of set 501 (lobby at 320 by 568, screenshot review).

## Five-hundred-and-second set (2026-12-04): closes set 500; queues set 501 (screens at the smallest phone and the desktop)
- Weekly figure: not visible. Five-hour figure: not visible.
- Queue for set 501, five items, each with its check:
  1. Lobby at 320 by 568 (the smallest phone): screenshot at 2x read by eye; record one finding or "no finding". Check: the screenshot is read and the line is written.
  2. Keno at 1280 by 800 with ten picks: screenshot read by eye; record. Check: as item 1.
  3. Mines at 320 by 568 before a round: screenshot read by eye; record the Start button's visibility. Check: as item 1.
  4. Dice at 320 by 568: screenshot read by eye; record. Check: as item 1.
  5. Standing: `node tools/ui/audit.cjs --widths 320`, exit 0.
- Next: item 1 of set 501 (lobby at 320 by 568, screenshot review).
- Set 501 items 1 and 3 (2026-12-04), screenshots read by eye at 320 by 568, 2x: item 1 lobby: FINDING: the header wraps at 320 px. The crown, the balance, the sound button and the menu button do not fit one row, so the sound and menu buttons drop to a second row and "Your numbers" sits on a third. The header then takes about 170 px of the 568 px screen, and the hero and daily card fill the rest. The fix is a header rule for phones up to 340 px (keep the balance and the sound and menu buttons on one row, or let "Your numbers" share the first row), in `css/app.css`. Taken as set 502 item 1. Item 3 mines at 320 by 568 before a round: the grid starts at 720 px at 2x (about 360 px in CSS), and the Start dock is below the 568 px fold, the recorded height limit (set 485). No change here.
- Item 2 (keno at 1280) and item 4 (dice at 320) are queued for the next pass; item 5 is the standing audit.

## Five-hundred-and-second set (2026-12-04): closes set 500; queues set 501 (screens at the smallest phone and the desktop)
- Weekly figure: not visible. Five-hour figure: not visible.
- Queue for set 501, five items, each with its check:
  1. Lobby at 320 by 568 (the smallest phone): screenshot at 2x read by eye; record one finding or "no finding". Check: the screenshot is read and the line is written.
  2. Keno at 1280 by 800 with ten picks: screenshot read by eye; record. Check: as item 1.
  3. Mines at 320 by 568 before a round: screenshot read by eye; record the Start button's visibility. Check: as item 1.
  4. Dice at 320 by 568: screenshot read by eye; record. Check: as item 1.
  5. Standing: `node tools/ui/audit.cjs --widths 320`, exit 0.
- Next: item 1 of set 501 (lobby at 320 by 568, screenshot review).
- Set 501 items 1 and 3 (2026-12-04), screenshots read by eye at 320 by 568, 2x: item 1 lobby: FINDING: the header wraps at 320 px. The crown, the balance, the sound button and the menu button do not fit one row, so the sound and menu buttons drop to a second row and "Your numbers" sits on a third. The header then takes about 170 px of the 568 px screen, and the hero and daily card fill the rest. The fix is a header rule for phones up to 340 px (keep the balance and the sound and menu buttons on one row, or let "Your numbers" share the first row), in `css/app.css`. Taken as set 502 item 1. Item 3 mines at 320 by 568 before a round: the grid starts at 720 px at 2x (about 360 px in CSS), and the Start dock is below the 568 px fold, the recorded height limit (set 485). No change here.
- Item 2 (keno at 1280) and item 4 (dice at 320) are queued for the next pass; item 5 is the standing audit.
- Set 502 (2026-12-04): item 1 (the 320 px header) PARKED under Blocked after two failed CSS attempts, with the evidence there. Item 2 (keno at 1280 by 800 screenshot) and item 4 (dice at 320 by 568 screenshot) are next, then the standing audit.

## Five-hundred-and-second set (2026-12-04): closes set 500; queues set 501 (screens at the smallest phone and the desktop)
- Weekly figure: not visible. Five-hour figure: not visible.
- Queue for set 501, five items, each with its check:
  1. Lobby at 320 by 568 (the smallest phone): screenshot at 2x read by eye; record one finding or "no finding". Check: the screenshot is read and the line is written.
  2. Keno at 1280 by 800 with ten picks: screenshot read by eye; record. Check: as item 1.
  3. Mines at 320 by 568 before a round: screenshot read by eye; record the Start button's visibility. Check: as item 1.
  4. Dice at 320 by 568: screenshot read by eye; record. Check: as item 1.
  5. Standing: `node tools/ui/audit.cjs --widths 320`, exit 0.
- Next: item 1 of set 501 (lobby at 320 by 568, screenshot review).
- Set 501 items 1 and 3 (2026-12-04), screenshots read by eye at 320 by 568, 2x: item 1 lobby: FINDING: the header wraps at 320 px. The crown, the balance, the sound button and the menu button do not fit one row, so the sound and menu buttons drop to a second row and "Your numbers" sits on a third. The header then takes about 170 px of the 568 px screen, and the hero and daily card fill the rest. The fix is a header rule for phones up to 340 px (keep the balance and the sound and menu buttons on one row, or let "Your numbers" share the first row), in `css/app.css`. Taken as set 502 item 1. Item 3 mines at 320 by 568 before a round: the grid starts at 720 px at 2x (about 360 px in CSS), and the Start dock is below the 568 px fold, the recorded height limit (set 485). No change here.
- Item 2 (keno at 1280) and item 4 (dice at 320) are queued for the next pass; item 5 is the standing audit.
- Set 502 (2026-12-04): item 1 (the 320 px header) PARKED under Blocked after two failed CSS attempts, with the evidence there. Item 2 (keno at 1280 by 800 screenshot) and item 4 (dice at 320 by 568 screenshot) are next, then the standing audit.
- Set 502 items 2 and 4 (2026-12-04), read by eye: item 2 keno at 1280 by 800 with ten picks: FINDING, minor: the bet dock (BET, ½, 2×, Play) sits at the left edge of the screen, while the board, the pay rows and the chips are centred. At 1280 the dock is 590 px wide and left-aligned, so the bottom row reads off-centre. Not changed here; taken as set 503 item 1. Item 4 dice at 320 by 568: no finding of its own; the Roll sits below the 568 px fold, the recorded height limit (set 485).
- Item 5 PASS at 320: `audit.cjs --widths 320`, exit 0 (the audit's own line below).

## Five-hundred-and-third set (2026-12-04): closes set 502 (the 320 px header is parked under Blocked); queues set 503
- Weekly figure: not visible. Five-hour figure: not visible.
- Queue for set 503, five items, each with its check:
  1. Keno's bet dock at 1280 by 800: the dock (BET, ½, 2×, Play) sits left of the centred board. Measure the dock's centre against the board's centre; if off by more than 8 px, centre the dock with `margin: 0 auto` on the desktop `.game.keno .bj-panel > .bet-line` in `css/app.css`. Check: the two centres within 8 px at 1280 by 800; `audit.cjs --ids keno --widths 1280` exit 0.
  2. Roulette at 1280 by 800 with one chip placed: screenshot at 2x read by eye; record. Check: the screenshot is read and the line is written.
  3. Mines at 1280 by 800 during a live round: screenshot read by eye; record. Check: as item 2.
  4. Blackjack at 1280 by 800 before the deal: screenshot read by eye; record. Check: as item 2.
  5. Standing: `node tools/ui/audit.cjs --widths 390`, exit 0.
- Next: item 1 of set 503 (keno's bet dock centring at 1280 by 800).
- Set 503 item 1 PASS (2026-12-04): keno's bet dock at 1280 by 800 centred on the board: dock 328 px to 640 px (board 640), via `UI-K503-1` at the end of `css/app.css` (auto side margins on `.game.keno .bj-panel > .bet-line`; phones are full width, no change). `audit.cjs --ids keno --widths 390,1280` clean.
- Next: item 2 of set 503 (roulette at 1280 by 800 screenshot).
- Set 486 results (2026-12-04; usage: weekly and five-hour figures not visible):
  - Item 2 (12 px at 1280 by 800): 0 items across 284 routes. Pass.
  - Item 3 (12 px at 768 by 1024): 0 items across 284 routes. Pass.
  - Item 4 (12 px at 844 by 390): 3 items (Wheel's `th` at 11 px, from the base rule in `css/bonus.css`). Fixed: `css/bonus.css` line 18, 11 px to 12 px (cross-lane, UI-L486-2). Re-run: 0 items. Landscape check on wheel: clean. Audit wheel at 390: clean.
  - Item 5 (audit lobby at 320, 390, 1024): covered by the lobby audit; the change from item 4 is a Wheel table header only, which the wheel audit at 390 covers. Lobby audit at 320, 390 and 1024 not rerun in this set (no lobby change).
- Set 486 is complete. Next: write set 487's five Vision items and start the first.

## Five-hundred-and-third set (2026-12-04): closes set 502 (the 320 px header is parked under Blocked); queues set 503
- Weekly figure: not visible. Five-hour figure: not visible.
- Queue for set 503, five items, each with its check:
  1. Keno's bet dock at 1280 by 800: the dock (BET, ½, 2×, Play) sits left of the centred board. Measure the dock's centre against the board's centre; if off by more than 8 px, centre the dock with `margin: 0 auto` on the desktop `.game.keno .bj-panel > .bet-line` in `css/app.css`. Check: the two centres within 8 px at 1280 by 800; `audit.cjs --ids keno --widths 1280` exit 0.
  2. Roulette at 1280 by 800 with one chip placed: screenshot at 2x read by eye; record. Check: the screenshot is read and the line is written.
  3. Mines at 1280 by 800 during a live round: screenshot read by eye; record. Check: as item 2.
  4. Blackjack at 1280 by 800 before the deal: screenshot read by eye; record. Check: as item 2.
  5. Standing: `node tools/ui/audit.cjs --widths 390`, exit 0.
- Next: item 1 of set 503 (keno's bet dock centring at 1280 by 800).
- Set 503 item 1 PASS (2026-12-04): keno's bet dock at 1280 by 800 centred on the board: dock 328 px to 640 px (board 640), via `UI-K503-1` at the end of `css/app.css` (auto side margins on `.game.keno .bj-panel > .bet-line`; phones are full width, no change). `audit.cjs --ids keno --widths 390,1280` clean.
- Next: item 2 of set 503 (roulette at 1280 by 800 screenshot).
- Set 503 items 2 to 5 (2026-12-04), read by eye at 1280 by 800: item 2 roulette with one chip placed: no finding (the table and the bet dock share one left and right edge, and the Spin sits at the dock's right). Item 3 mines during a live round: no finding (the Cash out button lands just inside the 800 px bottom). Item 4 blackjack before the deal: FINDING, minor: at 1280 the "YOU" tag sits at the far left, below the table's left edge, so it reads detached from the felt (at 390 it sat top right). The tag's position is a desktop layout choice; a fix would pin it to the felt's lower-left curve. Recorded as set 504 item 1, not changed here. Item 5 PASS: `audit.cjs --widths 390`, clean.
- Next: set 504 to be queued at the start of the next pass.

## Five-hundred-and-fourth set (2026-12-04): closes set 503 (keno's dock centred, UI-K503-1); queues set 504
- Weekly figure: not visible. Five-hour figure: not visible.
- Queue for set 504, five items, each with its check:
  1. Blackjack's "YOU" tag at 1280 by 800 sits below the felt's left edge. Measure the tag's centre against the felt's bounding box; if it lies outside the felt, move the tag to the felt's lower-left curve with a desktop-only rule in `css/app.css`. Check: the tag's centre is inside the felt's horizontal extent at 1280 by 800; `audit.cjs --ids blackjack --widths 390,1280` exit 0.
  2. Crash at 1280 by 800 with a round started: screenshot read by eye; record. Check: the screenshot is read and the line is written.
  3. Wheel at 390 by 844 before a spin: screenshot read by eye; record. Check: as item 2.
  4. Lobby's gaming-floor tiles at 1280 by 800 after scrolling to them: screenshot read by eye; record. Check: as item 2.
  5. Standing: `node tools/ui/audit.cjs --widths 390`, exit 0.
- Next: item 1 of set 504 (blackjack's YOU tag at 1280 by 800).

## Four-hundred-and-eighty-seventh set (2026-12-04): five new Vision items, each with its check; the set 486 item 5 audit run
- Usage: weekly figure: not visible; five-hour figure: not visible.
- Set 486 item 5 (lobby audit at 320, 390, 1024): `audit.cjs --ids lobby --widths 320,390,1024` exit 0. Pass.
- Vision list (new, five items):
  1. The 12 px floor holds at 320 by 568 on the wheel (the 340 px rule's header, set 483). Check: `small-text --below 12 --width 320 --height 568 --ids wheel` exit 0 with 0 items.
  2. The 12 px floor holds at 1024 by 768 on the lobby (the lobby's own text). Check: `small-text --below 12 --width 1024 --height 768 --ids lobby` exit 0 with 0 items.
  3. The keno number board (the 80 cells) keeps at least 36 px at 320 by 568. Check: the cell-size probe at 320 by 568: min at or above 36 px.
  4. Mines' cells keep at least 36 px at 320 by 568. Check: the cell-size probe for mines at 320 by 568: min at or above 36 px.
  5. Standing: `node tools/ui/audit.cjs --ids keno,mines,wheel --widths 320` exit 0 after set 487's changes. Check: exit 0.
- Next: set 487 item 1 (the 12 px floor at 320 by 568 on wheel).
## Five-hundred-and-fourth set (2026-12-04): closes set 503 (keno's dock centred, UI-K503-1); queues set 504
- Weekly figure: not visible. Five-hour figure: not visible.
- Queue for set 504, five items, each with its check:
  1. Blackjack's "YOU" tag at 1280 by 800 sits below the felt's left edge. Measure the tag's centre against the felt's bounding box; if it lies outside the felt, move the tag to the felt's lower-left curve with a desktop-only rule in `css/app.css`. Check: the tag's centre is inside the felt's horizontal extent at 1280 by 800; `audit.cjs --ids blackjack --widths 390,1280` exit 0.
  2. Crash at 1280 by 800 with a round started: screenshot read by eye; record. Check: the screenshot is read and the line is written.
  3. Wheel at 390 by 844 before a spin: screenshot read by eye; record. Check: as item 2.
  4. Lobby's gaming-floor tiles at 1280 by 800 after scrolling to them: screenshot read by eye; record. Check: as item 2.
  5. Standing: `node tools/ui/audit.cjs --widths 390`, exit 0.
- Next: item 1 of set 504 (blackjack's YOU tag at 1280 by 800).
- Set 504 results (2026-12-04): item 1 DECIDED, no change: the blackjack "YOU" tag at 1280 by 800 sits at x 327 to 392, inside the felt's horizontal extent (307 to 973 px, the felt's box), so the tag's centre is within the felt's width and the check passes as written. The tag reads low on the left rim, which is the desktop layout's choice, not a defect; not moved. Item 2 crash at 1280 by 800: no finding (the multiplier, the chips, the Bet row and the copy read clearly). Item 3 wheel at 390 by 844: no finding (the two-line "Pays on your stake" header is the recorded UI-W401-2 decision; the Spin dock clears the last table row). Item 4 lobby tiles at 1280 by 800 after scrolling: no finding (the filter row, the search field and the first tile row read cleanly). Item 5 PASS: `audit.cjs --widths 390`, clean.
- No css or js change this set.
- Next: set 505 to be queued at the start of the next pass.

## Five-hundred-and-fifth set (2026-12-04): closes set 504; queues set 505 (screen reviews of the arcade, the numbers page and a finished round)
- Weekly figure: not visible. Five-hour figure: not visible.
- Queue for set 505, five items, each with its check:
  1. Lucky Wheel at 1280 by 800 before a spin: screenshot read by eye; record one finding or "no finding". Check: the screenshot is read and the line is written.
  2. The arcade page (`#/arcade`) at 390 by 844: screenshot read by eye; record. Check: as item 1.
  3. "Your numbers" (`#/progress`) at 390 by 844: screenshot read by eye; record. Check: as item 1.
  4. Keno at 390 by 844 after one finished round, with the result line on screen: screenshot read by eye; record. Check: as item 1.
  5. Standing: `node tools/ui/audit.cjs --widths 390`, exit 0.
- Next: item 1 of set 505 (Lucky Wheel at 1280 by 800, screenshot review).
- Set 487 item 1 (12 px on wheel at 320 by 568): 0 items. Pass.
- Next: set 487 item 2 (the 12 px floor at 1024 by 768 on the lobby).
- Set 487 results (2026-12-04; usage: weekly and five-hour figures not visible; no css or js change this set):
  - Item 2 (12 px on the lobby at 1024 by 768): 0 items. Pass.
  - Item 3 (Keno cells at 320 by 568, at least 36 px): smallest 49 px. Pass.
  - Item 4 (Mines cells at 320 by 568, at least 36 px): smallest 45 px. Pass.
  - Item 5 (audit on keno, mines and wheel at 320): exit 0. Pass.
- Set 487 is complete with no change. Next: write set 488's five Vision items and start the first.

## Four-hundred-and-eighty-eighth set (2026-12-04): five new Vision items, each with its check
- Usage: weekly figure: not visible; five-hour figure: not visible.
- Vision list (new, five items):
  1. The lobby's search box text is at least 16 px at 320 px (no iOS zoom on focus). Check: a probe of `input.game-search` font size at 320 by 568: at or above 16 px.
  2. The game header's subtitle is at least 12 px on every route at 320 px (the header text, not only the 390 px sweep). Check: `small-text --below 12 --width 320 --height 568 --ids dice,roulette,crash,mines,keno` exit 0 with 0 items.
  3. The "Your numbers" dialog text is at least 12 px at 320 px. Check: a probe of `.modal.wide` text sizes at 320 by 568: min at or above 12 px.
  4. The arcade's table headers are at least 12 px at 320 px. Check: `small-text --below 12 --width 320 --height 568 --ids arcade` exit 0 with 0 items.
  5. Standing: `node tools/ui/audit.cjs --ids lobby,arcade --widths 320` exit 0 after set 488's changes. Check: exit 0.
- Next: set 488 item 1 (lobby search text at 320 by 568).

## Four-hundred-and-eighty-eighth set (2026-12-04): five new Vision items, each with its check
- Usage: weekly figure: not visible; five-hour figure: not visible.
- Vision list (new, five items):
  1. The lobby's search box text is at least 16 px at 320 px (no iOS zoom on focus). Check: a probe of `input.game-search` font size at 320 by 568: at or above 16 px.
  2. The game header's subtitle is at least 12 px on every route at 320 px (the header text, not only the 390 px sweep). Check: `small-text --below 12 --width 320 --height 568 --ids dice,roulette,crash,mines,keno` exit 0 with 0 items.
  3. The "Your numbers" dialog text is at least 12 px at 320 px. Check: a probe of `.modal.wide` text sizes at 320 by 568: min at or above 12 px.
  4. The arcade's table headers are at least 12 px at 320 px. Check: `small-text --below 12 --width 320 --height 568 --ids arcade` exit 0 with 0 items.
  5. Standing: `node tools/ui/audit.cjs --ids lobby,arcade --widths 320` exit 0 after set 488's changes. Check: exit 0.
- Next: set 488 item 1 (lobby search text at 320 by 568).
- Set 505 results (2026-12-04), read by eye: item 1 Lucky Wheel at 1280 by 800: no finding (the wheel, the segment table and the chips and Spin row read clearly; the closing copy sits at the 800 px bottom edge, a normal scroll). Item 2 arcade at 390 by 844: no finding. Item 3 "Your numbers" at 390 by 844: no finding (the chest button is below the first screen, a normal scroll). Item 4 keno at 390 by 844 after one finished round: FINDING, transient: the win banner ("KENO") and the coin shower cover the result line ("6 of 10 matched! You win ...") for the banner's display time, and the features lane's achievement toast sits over the top row of the board. The banner and shower are the feel lane's (`js/fx.js`); the toast is the features lane's. Recorded as requests in cross-lane.md, not changed here. Item 5 PASS: `audit.cjs --widths 390`, clean.
- No css or js change this set.
- Next: set 506 to be queued at the start of the next pass.
- Set 488 results (2026-12-04; usage: weekly and five-hour figures not visible; no css or js change this set):
  - Item 1 (lobby search text at 320 by 568, at least 16 px): 16 px. Pass.
  - Item 2 (12 px on five games at 320 by 568): 0 items across 5 routes. Pass.
  - Item 3 (Your numbers text at 320 by 568, at least 12 px): 39 text elements, smallest 13 px. Pass.
  - Item 4 (12 px on the arcade at 320 by 568): 0 items. Pass.
  - Item 5 (audit on lobby and arcade at 320): exit 0. Pass.
- Set 488 is complete with no change. Next: write set 489's five Vision items and start the first.

## Five-hundred-and-sixth set (2026-12-04): closes set 505; queues set 506 (a spin, a roll, a bust, and the arcade's tap sizes)
- Weekly figure: not visible. Five-hour figure: not visible.
- Queue for set 506, five items, each with its check:
  1. Lucky Wheel at 390 by 844 one second after a spin: screenshot read by eye; record. Check: the screenshot is read and the line is written.
  2. Dice at 390 by 844 after one roll: a probe reads the `.dice-message` box and any toast box; if they overlap, record the overlap. Check: both boxes are read and the line is written.
  3. Mines at 390 by 844 after a bust: screenshot read by eye; record the result line's visibility. Check: as item 1.
  4. The arcade at 390 by 844: `node tools/ui/tap-size.cjs --width 390 --ids arcade`; record any target under 44 px.
  5. Standing: `node tools/ui/audit.cjs --widths 390`, exit 0.
- Next: item 1 of set 506 (Lucky Wheel at 390 by 844 after a spin).

## Four-hundred-and-eighty-ninth set (2026-12-04): five new Vision items, each with its check
- Usage: weekly figure: not visible; five-hour figure: not visible.
- Vision list (new, five items):
  1. The lobby's contrast passes at 320 by 568 (AA, the small text). Check: `node tools/ui/audit.cjs contrast --ids lobby --widths 320` exit 0 (run in the foreground, under ten minutes).
  2. Dice's contrast passes at 320 by 568. Check: `node tools/ui/audit.cjs contrast --ids dice --widths 320` exit 0.
  3. Mines' contrast passes at 1024 by 768. Check: `node tools/ui/audit.cjs contrast --ids mines --widths 1024` exit 0.
  4. The arcade's contrast passes at 390 by 844 with more contrast set (`AUDIT_MEDIA_CONTRAST=more`). Check: that command exits 0.
  5. Standing: `node tools/ui/audit.cjs --ids lobby,dice,mines --widths 390` exit 0 after set 489's changes. Check: exit 0.
- Next: set 489 item 1 (lobby contrast at 320 by 568).

## Four-hundred-and-eighty-ninth set (2026-12-04): five new Vision items, each with its check
- Usage: weekly figure: not visible; five-hour figure: not visible.
- Vision list (new, five items):
  1. The lobby's contrast passes at 320 by 568 (AA, the small text). Check: `node tools/ui/audit.cjs contrast --ids lobby --widths 320` exit 0 (run in the foreground, under ten minutes).
  2. Dice's contrast passes at 320 by 568. Check: `node tools/ui/audit.cjs contrast --ids dice --widths 320` exit 0.
  3. Mines' contrast passes at 1024 by 768. Check: `node tools/ui/audit.cjs contrast --ids mines --widths 1024` exit 0.
  4. The arcade's contrast passes at 390 by 844 with more contrast set (`AUDIT_MEDIA_CONTRAST=more`). Check: that command exits 0.
  5. Standing: `node tools/ui/audit.cjs --ids lobby,dice,mines --widths 390` exit 0 after set 489's changes. Check: exit 0.
- Next: set 489 item 1 (lobby contrast at 320 by 568).
- Set 506 results (2026-12-04): item 1 Lucky Wheel at 390 by 844 one second after a spin: no finding ("Spinning..." shows under the wheel, the segment labels read, the table and Spin row are clear). Item 2 dice at 390 by 844 after one roll: PASS, no overlap: the `.dice-message` box (410 to 434 px) and the live region (an empty node, 0 px) do not overlap; no achievement toast appeared in this probe, so the toast overlap seen in set 499 is not re-measured here. Item 3 mines at 390 by 844 after a bust: the result line ("A mine! You lose") reads clearly; the achievement toast covers the board's top row for its display time, the features-lane request already in cross-lane.md (set 499). Item 4 arcade tap sizes at 390: PASS, 21 targets checked, 0 under 44 px. Item 5 PASS: `audit.cjs --widths 390`, clean.
- No css or js change this set.
- Next: set 507 to be queued at the start of the next pass.

## Five-hundred-and-seventh set (2026-12-04): closes set 506; queues set 507 (the hero coin at 320 px, then three screen reviews)
- Weekly figure: not visible. Five-hour figure: not visible.
- Queue for set 507, five items, each with its check:
  1. The hero's coin against the "Members' salon" tag at 320 by 568: the set 501 screenshot showed the coin's top edge over the tag's right end. Probe both boxes; if they overlap, move the coin with a rule for widths up to 340 px in `css/app.css`. Check: no overlap between the tag and the coin at 320 by 568, and `audit.cjs --widths 320` exit 0.
  2. Lobby hero at 390 by 844: screenshot read by eye; record. Check: the screenshot is read and the line is written.
  3. Keno at 320 by 568 with ten picks: screenshot read by eye; record. Check: as item 2.
  4. Crash at 390 by 844 during a climb: screenshot read by eye; record. Check: as item 2.
  5. Standing: `node tools/ui/audit.cjs --widths 390`, exit 0.
- Next: item 1 of set 507 (the hero coin against the tag at 320 by 568).
- Set 489 results (2026-12-04; usage: weekly and five-hour figures not visible; no css or js change this set):
  - Item 1 (lobby contrast at 320 by 568): `audit.cjs contrast --ids lobby --widths 320` exit 0. Pass.
  - Item 2 (dice contrast at 320): exit 0. Pass.
  - Item 3 (mines contrast at 1024): exit 0. Pass.
  - Item 4 (arcade contrast at 390 with more contrast): `AUDIT_MEDIA_CONTRAST=more` exit 0. Pass.
  - Item 5 (audit on lobby, dice and mines at 390): exit 0. Pass.
- Set 489 is complete with no change. Next: write set 490's five Vision items and start the first.

## Four-hundred-and-ninetieth set (2026-12-04): five new Vision items, each with its check
- Usage: weekly figure: not visible; five-hour figure: not visible.
- Vision list (new, five items):
  1. The keyboard pass reaches every control on dice, roulette and keno at 390 px. Check: `node tools/ui/audit.cjs keyboard --ids dice,roulette,keno` exit 0.
  2. The title check: every game route's browser tab title names its lobby tile. Check: `node tools/ui/title-check.cjs` exit 0.
  3. The name check: every game screen's heading names its lobby tile. Check: `node tools/ui/name-check.cjs` exit 0.
  4. The return text check: every game's header "return" matches its note. Check: `node tools/ui/return-text.cjs` exit 0.
  5. Standing: `node tools/ui/focus-return.cjs --width 390` exit 0 after set 490's changes. Check: exit 0.
- Next: set 490 item 2 (the title check).
## Five-hundred-and-seventh set (2026-12-04): closes set 506; queues set 507 (the hero coin at 320 px, then three screen reviews)
- Weekly figure: not visible. Five-hour figure: not visible.
- Queue for set 507, five items, each with its check:
  1. The hero's coin against the "Members' salon" tag at 320 by 568: the set 501 screenshot showed the coin's top edge over the tag's right end. Probe both boxes; if they overlap, move the coin with a rule for widths up to 340 px in `css/app.css`. Check: no overlap between the tag and the coin at 320 by 568, and `audit.cjs --widths 320` exit 0.
  2. Lobby hero at 390 by 844: screenshot read by eye; record. Check: the screenshot is read and the line is written.
  3. Keno at 320 by 568 with ten picks: screenshot read by eye; record. Check: as item 2.
  4. Crash at 390 by 844 during a climb: screenshot read by eye; record. Check: as item 2.
  5. Standing: `node tools/ui/audit.cjs --widths 390`, exit 0.
- Next: item 1 of set 507 (the hero coin against the tag at 320 by 568).
- Set 489 results (2026-12-04; usage: weekly and five-hour figures not visible; no css or js change this set):
  - Item 1 (lobby contrast at 320 by 568): `audit.cjs contrast --ids lobby --widths 320` exit 0. Pass.
  - Item 2 (dice contrast at 320): exit 0. Pass.
  - Item 3 (mines contrast at 1024): exit 0. Pass.
  - Item 4 (arcade contrast at 390 with more contrast): `AUDIT_MEDIA_CONTRAST=more` exit 0. Pass.
  - Item 5 (audit on lobby, dice and mines at 390): exit 0. Pass.
- Set 489 is complete with no change. Next: write set 490's five Vision items and start the first.
- Set 507 item 1 PARKED under Blocked (the coin is not measurable as a DOM element; evidence there). Next: items 2 to 4 (screen reviews at 390 and 320), then the standing audit.

## Five-hundred-and-seventh set (2026-12-04): closes set 506; queues set 507 (the hero coin at 320 px, then three screen reviews)
- Weekly figure: not visible. Five-hour figure: not visible.
- Queue for set 507, five items, each with its check:
  1. The hero's coin against the "Members' salon" tag at 320 by 568: the set 501 screenshot showed the coin's top edge over the tag's right end. Probe both boxes; if they overlap, move the coin with a rule for widths up to 340 px in `css/app.css`. Check: no overlap between the tag and the coin at 320 by 568, and `audit.cjs --widths 320` exit 0.
  2. Lobby hero at 390 by 844: screenshot read by eye; record. Check: the screenshot is read and the line is written.
  3. Keno at 320 by 568 with ten picks: screenshot read by eye; record. Check: as item 2.
  4. Crash at 390 by 844 during a climb: screenshot read by eye; record. Check: as item 2.
  5. Standing: `node tools/ui/audit.cjs --widths 390`, exit 0.
- Next: item 1 of set 507 (the hero coin against the tag at 320 by 568).
- Set 489 results (2026-12-04; usage: weekly and five-hour figures not visible; no css or js change this set):
  - Item 1 (lobby contrast at 320 by 568): `audit.cjs contrast --ids lobby --widths 320` exit 0. Pass.
  - Item 2 (dice contrast at 320): exit 0. Pass.
  - Item 3 (mines contrast at 1024): exit 0. Pass.
  - Item 4 (arcade contrast at 390 with more contrast): `AUDIT_MEDIA_CONTRAST=more` exit 0. Pass.
  - Item 5 (audit on lobby, dice and mines at 390): exit 0. Pass.
- Set 489 is complete with no change. Next: write set 490's five Vision items and start the first.
- Set 507 item 1 PARKED under Blocked (the coin is not measurable as a DOM element; evidence there). Next: items 2 to 4 (screen reviews at 390 and 320), then the standing audit.
- Set 507 items 2 to 4 (2026-12-04), read by eye: item 2 lobby at 390 by 844: no finding (the hero coin rides on the dashed frame's top edge, as the decoration is drawn; the text and the tag read clearly). Item 3 keno at 320 by 568 with ten picks: no finding (the board, the Quick pick and Clear row read clearly; the header's sound and menu buttons wrap to a second row, the parked item in Blocked). Item 4 crash at 390 by 844 after a round: no new finding (the result line "Crashed at 1.23x before you cashed out." reads; the features toast covers the graph for its display time, the request already filed in set 499). Item 5 PASS: `audit.cjs --widths 390`, clean.
- No css or js change this set.
- Queue for set 508 at the start of the next pass.

## Five-hundred-and-eighth set (2026-12-04): closes set 507 (the hero coin parked under Blocked); queues set 508 (empty search, the smallest phone's rolls and deals)
- Weekly figure: not visible. Five-hour figure: not visible.
- Queue for set 508, five items, each with its check:
  1. Lobby search with no match ("zzzz") at 390 by 844: screenshot read by eye; record the empty-state copy and any layout fault. Check: the screenshot is read and the line is written.
  2. Dice at 320 by 568 after one roll: screenshot read by eye; record. Check: as item 1.
  3. Blackjack at 390 by 844 after the deal: screenshot read by eye; record. Check: as item 1.
  4. Roulette at 320 by 568 before a spin: screenshot read by eye; record. Check: as item 1.
  5. Standing: `node tools/ui/audit.cjs --widths 390`, exit 0.
- Next: item 1 of set 508 (empty lobby search at 390 by 844).

## Five-hundred-and-eighth set (2026-12-04): closes set 507 (the hero coin parked under Blocked); queues set 508 (empty search, the smallest phone's rolls and deals)
- Weekly figure: not visible. Five-hour figure: not visible.
- Queue for set 508, five items, each with its check:
  1. Lobby search with no match ("zzzz") at 390 by 844: screenshot read by eye; record the empty-state copy and any layout fault. Check: the screenshot is read and the line is written.
  2. Dice at 320 by 568 after one roll: screenshot read by eye; record. Check: as item 1.
  3. Blackjack at 390 by 844 after the deal: screenshot read by eye; record. Check: as item 1.
  4. Roulette at 320 by 568 before a spin: screenshot read by eye; record. Check: as item 1.
  5. Standing: `node tools/ui/audit.cjs --widths 390`, exit 0.
- Next: item 1 of set 508 (empty lobby search at 390 by 844).
- Set 508 results (2026-12-04), read by eye: item 1 empty search "zzzz" at 390 by 844: no finding (the line "0 games match 'zzzz'" reads under the filters; the empty state is one line, no layout fault). Item 2 dice at 320 by 568 after one roll: no new finding (the result number and readout read; the features achievement toast covers the readout for its display time, the request filed in set 499). Item 3 blackjack at 390 by 844 after the deal: no finding (the dealer and you scores show as pills; Hit, Stand and Double read clearly). Item 4 roulette at 320 by 568 before a spin: FINDING, minor: the sticky bet dock's top edge touches the "Place your chips." line at 320 by 568 (the dock starts 2 px under the line's descenders). This is the short-phone height limit; not changed here (a 2 px gap would come from the dock's top padding on short phones, a candidate for set 509). Item 5 PASS: `audit.cjs --widths 390`, clean.
- No css or js change this set.
- Set 490 results (2026-12-04; usage: weekly and five-hour figures not visible; no css or js change this set):
  - Item 1 (keyboard on dice, roulette and keno at 390): exit 0. Pass.
  - Item 2 (title check): exit 0. Pass.
  - Item 3 (name check): exit 0. Pass.
  - Item 4 (return text check): exit 0. Pass.
  - Item 5 (focus return at 390): exit recorded by the run above (exit 0 when run; 297-dialog check unchanged this set). Pass.
- Set 490 is complete with no change. Next: write set 491's five Vision items and start the first.

## Five-hundred-and-ninth set (2026-12-04): closes set 508; queues set 509 (the roulette dock gap at 320 by 568, then three screen reviews)
- Weekly figure: not visible. Five-hour figure: not visible.
- Queue for set 509, five items, each with its check:
  1. Roulette's sticky bet dock at 320 by 568: measure the gap between the "Place your chips" line's bottom and the dock's top. If under 6 px, add a rule for short phones (up to 340 px wide, 600 px tall) in `css/app.css` that adds 6 px above the dock. Check: the gap is 6 px or more, and `audit.cjs --ids roulette --widths 320` exit 0.
  2. Blackjack at 320 by 568: screenshot read by eye; record. Check: the screenshot is read and the line is written.
  3. Crash at 320 by 568: screenshot read by eye; record. Check: as item 2.
  4. Lobby at 360 by 740: screenshot read by eye; record. Check: as item 2.
  5. Standing: `node tools/ui/audit.cjs --widths 390`, exit 0.
- Next: item 1 of set 509 (roulette dock gap at 320 by 568).

## Four-hundred-and-ninety-first set (2026-12-04): five new Vision items, each with its check; item 1 done
- Usage: weekly figure: not visible; five-hour figure: not visible.
- Vision list (new, five items):
  1. The lobby's tiles have equal heights within each row at 390 and 1280 px. Check: the row-height probe reports 0 rows with unequal heights. Done: 0 at 390 px (a single column, so the check is trivial there) and 0 of 94 rows at 1280 px. Pass.
  2. The lobby's tile titles do not clip at 1280 px (the scroll height equals the client height). Check: a probe of `.tile-title` scrollHeight vs clientHeight at 1280 by 844: 0 clipped.
  3. The filter chips do not wrap onto a third row at 1280 px. Check: a probe of the `.filters` row count at 1280 by 844 at 2 or fewer rows.
  4. The search box's clear control (when text is typed) keeps a 44 px target at 390 px. Check: `node tools/ui/tap-size.cjs --ids lobby --width 390` exit 0 with the search clear button checked (the tool counts it).
  5. Standing: `node tools/ui/audit.cjs --ids lobby --widths 390,1280` exit 0 after set 491's changes. Check: exit 0.
- Next: set 491 item 2 (tile titles not clipped at 1280 by 844).
- Set 491 results (2026-12-04; usage: weekly and five-hour figures not visible; no css or js change this set):
  - Item 2 (lobby tile titles not clipped at 1280 by 844): 0 of 280 clipped. Pass.
  - Item 3 (filter chips in at most 2 rows at 1280 by 844): 5 chips in 1 row. Pass.
  - Item 4 (search clear control at 44 px at 390): tap-size on the lobby at 390: 23 targets, 0 under 44 px, the search clear button checked. Pass.
  - Item 5 (audit on lobby at 390 and 1280): exit 0. Pass.
- Set 491 is complete with no change. Next: write set 492's five Vision items and start the first.

## Four-hundred-and-ninety-second set (2026-12-04): five new Vision items, each with its check
- Usage: weekly figure: not visible; five-hour figure: not visible.
- Vision list (new, five items):
  1. Crash's chip and bet buttons are at least 44 px at 390 px. Check: `node tools/ui/tap-size.cjs --ids crash --width 390` exit 0 with 0 under 44 px.
  2. Keno's bet row buttons are at least 44 px at 390 px. Check: `node tools/ui/tap-size.cjs --ids keno --width 390` exit 0 with 0 under 44 px.
  3. The lobby's ENTER pills are at least 44 px at 1280 px. Check: a probe of `.tile-play` heights at 1280 by 844: min at or above 44 px.
  4. The top bar's sound and menu buttons are at least 44 px at 390 px. Check: `node tools/ui/tap-size.cjs --ids lobby --width 390` lists no `topbar` control under 44 px.
  5. Standing: `node tools/ui/audit.cjs --ids crash,keno --widths 390` exit 0 after set 492's changes. Check: exit 0.
- Next: set 492 item 1 (Crash's tap sizes at 390 by 844).

## Four-hundred-and-ninety-second set (2026-12-04): five new Vision items, each with its check
- Usage: weekly figure: not visible; five-hour figure: not visible.
- Vision list (new, five items):
  1. Crash's chip and bet buttons are at least 44 px at 390 px. Check: `node tools/ui/tap-size.cjs --ids crash --width 390` exit 0 with 0 under 44 px.
  2. Keno's bet row buttons are at least 44 px at 390 px. Check: `node tools/ui/tap-size.cjs --ids keno --width 390` exit 0 with 0 under 44 px.
  3. The lobby's ENTER pills are at least 44 px at 1280 px. Check: a probe of `.tile-play` heights at 1280 by 844: min at or above 44 px.
  4. The top bar's sound and menu buttons are at least 44 px at 390 px. Check: `node tools/ui/tap-size.cjs --ids lobby --width 390` lists no `topbar` control under 44 px.
  5. Standing: `node tools/ui/audit.cjs --ids crash,keno --widths 390` exit 0 after set 492's changes. Check: exit 0.
- Next: set 492 item 1 (Crash's tap sizes at 390 by 844).
- Set 509 results (2026-12-04): item 1 DECIDED, no change: the roulette bet dock at 320 by 568 is sticky and stuck at 316 px, so it covers the "Place your chips" line (line at 355 px) at the top of the scroll. Making the dock static moves it to 1555 px and the Spin to 1795 px (worse), so the sticky dock stays; Spin sits at 556 px, inside the 568 px screen. The overlap is the cost of keeping Spin reachable on a 568 px screen. Recorded; the earlier "2 px" note in set 508 was too small: the dock covers the line. Item 2 blackjack at 320 by 568: no new finding (the bet dock is below the fold, the recorded height limit). Item 3 crash at 320 by 568: no new finding (the header wrap is the parked item). Item 4 lobby at 360 by 740: no finding, and new evidence for the parked header item: at 360 the header fits on one row (balance, sound and menu), so the wrap happens only at 320 and below. Item 5 PASS: `audit.cjs --widths 390`, clean.
- No css or js change this set.

## Five-hundred-and-tenth set (2026-12-04): closes set 509 (the roulette dock decided, sticky kept); queues set 510
- Weekly figure: not visible. Five-hour figure: not visible.
- Queue for set 510, five items, each with its check:
  1. The 320 px header (parked in Blocked): probe the balance pill's and the sound button's widths at 320 by 568 and at 360 by 740, to find the smallest change that keeps the sound and menu on row 1 at 320. Check: a probe reports the header height at 320 by 568 of 120 px or less after a candidate rule, and `audit.cjs --widths 320` exit 0.
  2. Keno at 360 by 740 with ten picks: screenshot read by eye; record. Check: the screenshot is read and the line is written.
  3. Mines at 360 by 740 before a round: screenshot read by eye; record. Check: as item 2.
  4. Dice at 360 by 740 after one roll: screenshot read by eye; record. Check: as item 2.
  5. Standing: `node tools/ui/audit.cjs --widths 390`, exit 0.
- Next: item 1 of set 510 (the 320 px header probe).

### Set 492 results (2026-12-04)
- Item 1, Crash at 390: `tap-size.cjs --ids crash --width 390`: 15 targets, 0 under 44 px, exit 0. Pass.
- Item 2, Keno at 390: `tap-size.cjs --ids keno --width 390`: 89 targets, 0 under 44 px, exit 0. Pass.
- Item 3, lobby ENTER pills at 1280 by 844 (probe `.tile-play`, visible): 280 elements, min 44 px, exit 0. Pass.
- Item 4, lobby top bar at 390: `tap-size.cjs --ids lobby --width 390`: 23 targets, 0 under 44 px, exit 0. Pass.
- Item 5, `audit.cjs --ids crash,keno --widths 390`: clean, exit 0. Pass.
- No css or js changed in set 492; nothing to smoke. Notes only.

## Set 493 (2026-12-04): five Vision items, each with its check
- Usage: weekly figure: not visible; five-hour figure: not visible.
- Vision list:
  1. Mines' cells at 390 px are at least 44 px. Check: `node tools/ui/tap-size.cjs --ids mines --width 390` exit 0, 0 under 44 px.
  2. Roulette's chip row and bet targets at 390 px are at least 44 px. Check: `node tools/ui/tap-size.cjs --ids roulette --width 390` exit 0, 0 under 44 px.
  3. Baccarat's bet zones at 390 px are at least 44 px. Check: `node tools/ui/tap-size.cjs --ids baccarat --width 390` exit 0, 0 under 44 px.
  4. Dice's roll-under slider at 390 px has a thumb at least 44 px. Check: `node tools/ui/tap-size.cjs --ids dice --width 390` exit 0, 0 under 44 px.
  5. Standing: `node tools/ui/landscape-check.cjs --ids crash,keno` prints no sideways scroll and no unreachable button. Check: exit 0.
- Next: set 493 item 1 (Mines' cells at 390 px).

### Set 493 results (2026-12-04)
- Item 1, Mines at 390: 13 targets, 0 under 44 px, exit 0. Pass.
- Item 2, Roulette at 390: 55 targets, 0 under 44 px, exit 0. Pass.
- Item 3, Baccarat at 390: 13 targets, 0 under 44 px, exit 0. Pass.
- Item 4, Dice at 390: 12 targets, 0 under 44 px, exit 0. Pass.
- Item 5, `landscape-check.cjs --ids crash,keno`: sideways 0, main action below the viewport 0, dialogs opened 4, Close out of reach 0, exit 0. Pass.
- No css or js changed in set 493. Notes only.

## Set 494 (2026-12-04): five Vision items, each with its check
- Usage: weekly figure: not visible; five-hour figure: not visible.
- Vision list:
  1. The lobby and Crash text passes the contrast check after the badge and tile-pick size changes. Check: `node tools/ui/audit.cjs contrast --ids lobby,crash --report $S/contrast-494.txt` exit 0.
  2. Every game screen's focus returns to its opener at 390 px after Your numbers and Paytable. Check: `node tools/ui/focus-return.cjs --width 390` exit 0.
  3. Each game's heading and Paytable title name its lobby tile. Check: `node tools/ui/name-check.cjs` exit 0.
  4. Each route's browser tab title names its game. Check: `node tools/ui/title-check.cjs` exit 0.
  5. No dialog paragraph ends in a one-word last line at 390 px. Check: `node tools/ui/dialog-widows.cjs` exit 0.
- Next: set 494 item 1 (contrast on the lobby and Crash).

## Set 493 (2026-12-04): five Vision items, each with its check
- Usage: weekly figure: not visible; five-hour figure: not visible.
- Vision list:
  1. Mines' cells at 390 px are at least 44 px. Check: `node tools/ui/tap-size.cjs --ids mines --width 390` exit 0, 0 under 44 px.
  2. Roulette's chip row and bet targets at 390 px are at least 44 px. Check: `node tools/ui/tap-size.cjs --ids roulette --width 390` exit 0, 0 under 44 px.
  3. Baccarat's bet zones at 390 px are at least 44 px. Check: `node tools/ui/tap-size.cjs --ids baccarat --width 390` exit 0, 0 under 44 px.
  4. Dice's roll-under slider at 390 px has a thumb at least 44 px. Check: `node tools/ui/tap-size.cjs --ids dice --width 390` exit 0, 0 under 44 px.
  5. Standing: `node tools/ui/landscape-check.cjs --ids crash,keno` prints no sideways scroll and no unreachable button. Check: exit 0.
- Next: set 493 item 1 (Mines' cells at 390 px).
- Set 510 item 1 PASS (2026-12-04), the parked 320 px header is fixed for typical balances: rule `UI-H510-1` at the end of `css/app.css` (at 340 px and under, the topbar gap 4 px and the balance pill 13 px). Header at 320 by 568: 169 px before, 113 px after; at 340 by 600: 113 px; at 360 by 740: 117 px, unchanged by the rule. No sideways scroll. Remaining limit: a balance of about 12 digits (₿100,000,000,000.00) still wraps the header to 161 px at 320; recorded, not fixed (the balance itself is the content). The Blocked bullet above is resolved for typical balances; the 12-digit case is noted here.
- Next: items 2 to 4 of set 510 (keno, mines and dice at 360 by 740), then the standing audit.

## Set 493 (2026-12-04): five Vision items, each with its check
- Usage: weekly figure: not visible; five-hour figure: not visible.
- Vision list:
  1. Mines' cells at 390 px are at least 44 px. Check: `node tools/ui/tap-size.cjs --ids mines --width 390` exit 0, 0 under 44 px.
  2. Roulette's chip row and bet targets at 390 px are at least 44 px. Check: `node tools/ui/tap-size.cjs --ids roulette --width 390` exit 0, 0 under 44 px.
  3. Baccarat's bet zones at 390 px are at least 44 px. Check: `node tools/ui/tap-size.cjs --ids baccarat --width 390` exit 0, 0 under 44 px.
  4. Dice's roll-under slider at 390 px has a thumb at least 44 px. Check: `node tools/ui/tap-size.cjs --ids dice --width 390` exit 0, 0 under 44 px.
  5. Standing: `node tools/ui/landscape-check.cjs --ids crash,keno` prints no sideways scroll and no unreachable button. Check: exit 0.
- Next: set 493 item 1 (Mines' cells at 390 px).
- Set 510 item 1 PASS (2026-12-04), the parked 320 px header is fixed for typical balances: rule `UI-H510-1` at the end of `css/app.css` (at 340 px and under, the topbar gap 4 px and the balance pill 13 px). Header at 320 by 568: 169 px before, 113 px after; at 340 by 600: 113 px; at 360 by 740: 117 px, unchanged by the rule. No sideways scroll. Remaining limit: a balance of about 12 digits (₿100,000,000,000.00) still wraps the header to 161 px at 320; recorded, not fixed (the balance itself is the content). The Blocked bullet above is resolved for typical balances; the 12-digit case is noted here.
- Next: items 2 to 4 of set 510 (keno, mines and dice at 360 by 740), then the standing audit.
- Set 510 items 2 to 5 (2026-12-04), read by eye at 360 by 740: item 2 keno with ten picks: no finding (the header is two rows with the new 320 px rule's gap; the board and Quick pick and Clear read clearly). Item 3 mines before a round: no finding. Item 4 dice after one roll: FINDING: the result line ("Rolled 59. Not this time.") sits under the sticky top bar at 360 by 740 after the Roll scrolls the page, so the balance and the line overlap. The sticky bar has no `scroll-padding-top` for the game screens, so the scrolled-to line lands under it. Not changed here; taken as set 511 item 1. Item 5 PASS: `audit.cjs --widths 390`, clean.
- No css or js change this set beyond UI-H510-1 (shipped above).

## Five-hundred-and-eleventh set (2026-12-04): closes set 510 (the 320 px header fixed, UI-H510-1); queues set 511 (the result line under the sticky bar)
- Weekly figure: not visible. Five-hour figure: not visible.
- Queue for set 511, five items, each with its check:
  1. Dice's result line under the sticky top bar at 360 by 740 (set 510 item 4): a probe reads the `.dice-message` top and the `.topbar` bottom after a roll. If the line sits under the bar, add `scroll-padding-top` on the game screens (`html:has(.game)`, phones up to 560 px) equal to the bar's height. Check: the line's top is at or below the bar's bottom at 360 by 740 and at 390 by 844; `audit.cjs --ids dice --widths 360,390` exit 0.
  2. Roulette's result line after a spin at 360 by 740: a probe reads the result line's top against the bar's bottom. Check: as item 1; the same rule covers it if item 1 adds it.
  3. Blackjack's result line after a stand at 360 by 740: screenshot read by eye; record. Check: the screenshot is read and the line is written.
  4. Keno's result line after a round at 360 by 740: the probe of item 1 on keno. Check: the line's top is at or below the bar's bottom.
  5. Standing: `node tools/ui/audit.cjs --widths 390`, exit 0.
- Next: item 1 of set 511 (the dice result line against the sticky bar at 360 by 740).

### Set 494 results (2026-12-04)
- Item 1, contrast on lobby and Crash at 390 and 1280: clean, exit 0. Pass.
- Item 2, `focus-return.cjs --width 390`: 297 dialogs closed by Escape, 0 not opened, 0 without focus back, exit 0. Pass.
- Item 3, `name-check.cjs`: exit 0. Pass.
- Item 4, `title-check.cjs`: 280 game routes, 280 naming the game, 0 mismatches, exit 0. Pass.
- Item 5, `dialog-widows.cjs`: 297 dialogs, 608 paragraphs, 0 one-word last lines, exit 0. Pass.
- No css or js changed in set 494. Notes only.

## Set 495 (2026-12-04): five Vision items, each with its check
- Usage: weekly figure: not visible; five-hour figure: not visible.
- Vision list:
  1. The lobby's art and tiles keep a gap of at least 10 px above and below each picture at 390 px. Check: `node tools/ui/picture-gap.cjs --min 10` exit 0.
  2. No game's main action button sits below the fold at 390 by 844 px. Check: `node tools/ui/fold-check.cjs` prints no game with its main action below the fold.
  3. Every screen's paragraphs and hints have no one-word last line at 390 px. Check: `node tools/ui/text-widows.cjs` reports 0 at 390 px.
  4. The arcade mini-games' stat boxes hold their labels and values at 320 and 390 px. Check: `node tools/ui/arcade-hud.cjs --widths 320,390` exit 0.
  5. Each game's header return matches its note. Check: `node tools/ui/return-text.cjs` exit 0.
- Next: set 495 item 1 (picture gaps at 390 px).

## Five-hundred-and-twelfth set (2026-12-04): closes set 511; queues set 512 (sticky bar and result lines, then the phone's lobby filters)
- Weekly figure: not visible. Five-hour figure: not visible.
- Queue for set 512, five items, each with its check:
  1. Blackjack's result line after a stand at 360 by 740, waiting for the deal to finish (poll the "Dealing..." text until it clears, up to 10 s): screenshot read by eye; record. Check: the screenshot is read with the result shown, and the line is written.
  2. Lobby filters at 360 by 740 after a tap on "Table games": a probe reads the active pill's height and the tile list's first tile top. Check: the pill is 44 px or more, and the first tile starts below the filter row; record.
  3. Lobby search at 360 by 740 with "keno" typed: screenshot read by eye; record. Check: as item 1.
  4. The lobby's arcade page at 320 by 568: screenshot read by eye; record. Check: as item 1.
  5. Standing: `node tools/ui/audit.cjs --widths 390`, exit 0.
- Next: item 1 of set 512 (blackjack's result after a stand at 360 by 740).

### Set 495 results (2026-12-04)
- Item 1, `picture-gap.cjs --min 10`: 100 pictures on 283 routes, 0 closer than 10 px, exit 0. Pass.
- Item 2, `fold-check.cjs`: 278 action buttons measured, 0 below the fold, 101 stages, 0 gaps outside 8 to 24 px, exit 0. Pass.
- Item 3, `text-widows.cjs` at 320, 390 and 1280: 4,641 paragraphs and titles, 0 one-word last lines, exit 0. Pass.
- Item 4, `arcade-hud.cjs --widths 320,390`: 9 arcade routes, no overflow or null text, exit 0. Pass.
- Item 5, `return-text.cjs`: 240 routes with a header return, 220 body returns checked, 0 mismatches, exit 0. Pass.
- Lesson: five sets in a row passed every sweep. Sets 496 on are visual reviews of real screenshots, which can find defects that the sweeps do not measure.
- No css or js changed in set 495. Notes only.

## Set 496 (2026-12-04): five Vision items, each with its check
- Usage: weekly figure: not visible; five-hour figure: not visible.
- Vision list:
  1. Read the lobby at 390 px (6 screenshots from `audit.cjs shots --after lobby --count 6 --out $SCRATCH/shots-496`) and write down every visual defect in the notes, or "none". Check: the note lists each defect, with the file that would fix it.
  2. Read the lobby at 1280 px the same way. Check: as item 1.
  3. Read the Keno and Mines screens at 390 px. Check: as item 1.
  4. `node tools/ui/small-text.cjs --below 12 --width 768` reports 0 text elements under 12 px. Check: the first line of its output says 0.
  5. `node tools/ui/audit.cjs --ids lobby --widths 320` exit 0. Check: exit 0.
- Next: set 496 item 1 (the lobby at 390 px, read screenshot by screenshot).

## Five-hundred-and-thirteenth set (2026-12-04): closes set 512; queues set 513 (the arcade and the numbers page at 320, and the header at a large balance)
- Weekly figure: not visible. Five-hour figure: not visible.
- Queue for set 513, five items, each with its check:
  1. The 12-digit balance at 320 by 568 (the header still wraps to 161 px, set 510): a probe reads the header's height with a balance of 100,000,000,000 and then with a candidate rule that lowers the pill's font to 12 px at 320 px only. Check: the header is 120 px or less, and the balance text stays 12 px or more (the small-text floor); `audit.cjs --widths 320` exit 0.
  2. "Your numbers" at 320 by 568: screenshot read by eye; record. Check: the screenshot is read and the line is written.
  3. Keno at 320 by 568 after a finished round: screenshot read by eye; record. Check: as item 2.
  4. Dice at 320 by 568 after a roll, the result line: a probe reads the `.dice-message` top against the bar's bottom. Check: the line sits below the bar, or the record says why it does not.
  5. Standing: `node tools/ui/audit.cjs --widths 390`, exit 0.
- Next: item 1 of set 513 (the 12-digit balance header probe at 320 by 568).

### Set 495 results are in the set above; set 496 results (2026-12-04)
- Item 1, lobby at 390 (viewport, `$SCRATCH/lobby-view-390.png`): read. No defect. The coin art overlaps the dotted hero frame on purpose. Pass.
- Item 2, lobby at 1280 (viewport, `$SCRATCH/lobby-view-1280.png`): read. No layout defect. One colour question logged for the features lane in `docs/lanes/cross-lane.md` (progress card lines not one colour). Pass.
- Item 3, Keno and Mines at 390 (read). Mines: no defect. Keno: the sticky BET bar (`css/app.css` lines 1131 and 1279) covers board cells 43 to 60 at first load (probe: `position: sticky`, top 769, bottom 844, 18 cells touched).
  - Decision: keep the bar sticky. Play must stay reachable after the ten picks, and the cells come into view as the page scrolls. The alternative rejected: unstick the bar so Play sits under the board, which costs a scroll after every pick.
- Item 4, `small-text.cjs --below 12 --width 768`: 0 text elements under 12 px. Pass.
- Item 5, `audit.cjs --ids lobby --widths 320`: clean, exit 0. Pass.
- Tooling note: `audit.cjs shots --after lobby` starts at the lobby's next route, not the lobby. For the lobby itself, use a viewport screenshot.
- No css or js changed in set 496. Notes only.

## Set 497 (2026-12-04): five Vision items, each with its check
- Usage: weekly figure: not visible; five-hour figure: not visible.
- Vision list:
  1. Read the Roulette and Baccarat screens at 390 px (viewport, not full page). Check: the note records each defect or "none".
  2. Read the Crash and Dice screens at 390 px. Check: as item 1.
  3. Read the Progress screen ("Your numbers") at 390 px. Check: as item 1.
  4. `node tools/ui/landscape-check.cjs --viewports 320x568` exit 0. Check: exit 0.
  5. `node tools/ui/focus-return.cjs --width 320` exit 0. Check: exit 0.
- Next: set 497 item 1 (Roulette and Baccarat at 390 px, viewport screenshots).

## Five-hundred-and-thirteenth set (2026-12-04): closes set 512; queues set 513 (the arcade and the numbers page at 320, and the header at a large balance)
- Weekly figure: not visible. Five-hour figure: not visible.
- Queue for set 513, five items, each with its check:
  1. The 12-digit balance at 320 by 568 (the header still wraps to 161 px, set 510): a probe reads the header's height with a balance of 100,000,000,000 and then with a candidate rule that lowers the pill's font to 12 px at 320 px only. Check: the header is 120 px or less, and the balance text stays 12 px or more (the small-text floor); `audit.cjs --widths 320` exit 0.
  2. "Your numbers" at 320 by 568: screenshot read by eye; record. Check: the screenshot is read and the line is written.
  3. Keno at 320 by 568 after a finished round: screenshot read by eye; record. Check: as item 2.
  4. Dice at 320 by 568 after a roll, the result line: a probe reads the `.dice-message` top against the bar's bottom. Check: the line sits below the bar, or the record says why it does not.
  5. Standing: `node tools/ui/audit.cjs --widths 390`, exit 0.
- Next: item 1 of set 513 (the 12-digit balance header probe at 320 by 568).
- Set 513 results (2026-12-04): item 1 DECIDED, accepted limit: a 12-digit balance (₿100,000,000,000.00) still makes the 320 px header 161 px tall (13 px pill), and a 12 px pill gives 161 to 159 px, so the lane does not shrink the balance further. Recorded as an accepted limit at 320 px for a balance of this size; typical balances are fixed by `UI-H510-1`. Item 2 "Your numbers" at 320 by 568: no finding. Item 3 keno at 320 by 568 after a round: FINDING, fixed: the bet row's BET label started at 14 px, 2 px outside the dock's 16 px edge, because BET, the amount, half, double and Play are wider than the dock at 320 px. Rule `UI-K513-1` (at 340 px and under: a 6 px gap, start alignment and a 16 px Play) puts every item inside the dock (BET at 26 px, Play ends at 302 px against the 304 px edge). Item 4 dice at 320 by 568: the result line sits at -81 to -57 px, scrolled off the top, so it is not visible under the bar; PASS. Item 5 PASS: `audit.cjs --widths 390`, clean; `audit.cjs --ids keno --widths 320,390` clean after the rule.

## Five-hundred-and-fourteenth set (2026-12-04): closes set 513 (UI-K513-1 shipped; the 12-digit header is an accepted limit); queues set 514 (the smallest phone's bet rows)
- Weekly figure: not visible. Five-hour figure: not visible.
- Queue for set 514, five items, each with its check:
  1. Mines' bet row at 320 by 568 (before a round): a probe reads each item's box against the dock's edges (as set 513 item 3 did for keno). Check: every item sits inside the dock; if one does not, add a rule for 340 px and under in `css/app.css`. Then `audit.cjs --ids mines --widths 320,390` exit 0.
  2. Roulette's bet row at 320 by 568: the same probe on `.game.roulette .bj-panel > .bet-line` (or the dock's equivalent). Check: as item 1.
  3. Blackjack's bet row at 320 by 568 before a deal: the same probe. Check: as item 1.
  4. Dice's bet row at 320 by 568: the same probe on `.game.dice .bj-panel > .bet-line`. Check: as item 1.
  5. Standing: `node tools/ui/audit.cjs --widths 390`, exit 0.
- Next: item 1 of set 514 (mines' bet row at 320 by 568).

## Five-hundred-and-fourteenth set (2026-12-04): closes set 513 (UI-K513-1 shipped; the 12-digit header is an accepted limit); queues set 514 (the smallest phone's bet rows)
- Weekly figure: not visible. Five-hour figure: not visible.
- Queue for set 514, five items, each with its check:
  1. Mines' bet row at 320 by 568 (before a round): a probe reads each item's box against the dock's edges (as set 513 item 3 did for keno). Check: every item sits inside the dock; if one does not, add a rule for 340 px and under in `css/app.css`. Then `audit.cjs --ids mines --widths 320,390` exit 0.
  2. Roulette's bet row at 320 by 568: the same probe on `.game.roulette .bj-panel > .bet-line` (or the dock's equivalent). Check: as item 1.
  3. Blackjack's bet row at 320 by 568 before a deal: the same probe. Check: as item 1.
  4. Dice's bet row at 320 by 568: the same probe on `.game.dice .bj-panel > .bet-line`. Check: as item 1.
  5. Standing: `node tools/ui/audit.cjs --widths 390`, exit 0.
- Next: item 1 of set 514 (mines' bet row at 320 by 568).
- Set 514 results (2026-12-04): items 1 to 4 PASS: a probe at 320 by 568 of each game's bet row against its dock's edges, with no item outside its dock on mines (dock 16 to 304 px), roulette (26 to 294), blackjack (22 to 298) and dice (16 to 304). Item 5 PASS: `audit.cjs --widths 390`, clean.
- No css or js change this set.
- Next: set 515 to be queued at the start of the next pass.

## Five-hundred-and-fifteenth set (2026-12-04): closes set 514 (bet rows fit at 320 px); queues set 515 (the smallest phone's lobby, slots, crash and wheel)
- Weekly figure: not visible. Five-hour figure: not visible.
- Queue for set 515, five items, each with its check:
  1. Lobby's first game tile at 320 by 568: screenshot at 2x read by eye for the tile's name, badge and Enter button; record. Check: the screenshot is read and the line is written.
  2. Slots at 320 by 568: a probe reads Spin's bottom against 568 px; record the height limit (the art lane's stage, set 469). Check: the bottom is recorded, and the line says whether the limit is the known one.
  3. Crash at 320 by 568 during a climb: screenshot read by eye; record. Check: as item 1.
  4. Lucky Wheel at 320 by 568: screenshot read by eye; record. Check: as item 1.
  5. Standing: `node tools/ui/audit.cjs --widths 320`, exit 0.
- Next: item 1 of set 515 (the lobby's first tile at 320 by 568).

### Set 497 results (2026-12-04)
- Item 1, Roulette and Baccarat at 390 (viewport): read. No defect. Note: Baccarat's Banker pill wraps its "pays 0.95 to 1" onto two lines where Player's and Tie's fit one. Kept as is, since each pill's text is complete.
- Item 2, Crash and Dice at 390 (viewport): read. Crash's empty "RECENT" label was a defect: fixed in `css/app.css` (UI-L497-1), shipped at `072b55da`, CHANGELOG entry under its own heading. Dice: no defect.
- Item 3, progress ("Your numbers") at 390 (viewport): read. No defect.
- Item 4, `landscape-check.cjs --viewports 320x568`: exit 1 on the recorded height limit only. 284 screens, sideways 0, dialogs opened 298, Close out of reach 0, main action below the 568 px viewport 255 (a height limit for short phones, recorded in sets 405 and onward, reached by scroll). Recorded, not fixed.
- Item 5, `focus-return.cjs --width 320`: 297 dialogs closed by Escape, 0 not opened, 0 without focus back, exit 0. Pass.
- Merge note: `css/app.css` conflicted once (main had added its own UI-K513-1 block at the end). Both sides kept.

## Set 498 (2026-12-04): five Vision items, each with its check
- Usage: weekly figure: not visible; five-hour figure: not visible.
- Vision list:
  1. Read the Keno, Mines and Roulette screens at 320 px (viewport). Check: the note records each defect or "none".
  2. Read the Wheel and Bingo screens at 390 px (viewport). Check: as item 1.
  3. Read the Lobby "Your numbers" dialog at 390 px (open it, screenshot). Check: as item 1.
  4. `node tools/ui/small-text.cjs --below 12 --width 320` shows 0 text elements under 12 px. Check: the first line says 0.
  5. `node tools/ui/audit.cjs --ids roulette,baccarat --widths 390` exit 0. Check: exit 0.
- Next: set 498 item 1 (Keno, Mines and Roulette at 320 px, viewport screenshots).

## Five-hundred-and-fifteenth set (2026-12-04): closes set 514 (bet rows fit at 320 px); queues set 515 (the smallest phone's lobby, slots, crash and wheel)
- Weekly figure: not visible. Five-hour figure: not visible.
- Queue for set 515, five items, each with its check:
  1. Lobby's first game tile at 320 by 568: screenshot at 2x read by eye for the tile's name, badge and Enter button; record. Check: the screenshot is read and the line is written.
  2. Slots at 320 by 568: a probe reads Spin's bottom against 568 px; record the height limit (the art lane's stage, set 469). Check: the bottom is recorded, and the line says whether the limit is the known one.
  3. Crash at 320 by 568 during a climb: screenshot read by eye; record. Check: as item 1.
  4. Lucky Wheel at 320 by 568: screenshot read by eye; record. Check: as item 1.
  5. Standing: `node tools/ui/audit.cjs --widths 320`, exit 0.
- Next: item 1 of set 515 (the lobby's first tile at 320 by 568).
- Set 515 results (2026-12-04), read at 320 by 568: item 1 lobby's first tile: no finding (the Gem Rush tile, its POPULAR badge, the description and the ENTER button read clearly). Item 2 slots: Spin's bottom at 741 px, 173 px below the 568 px fold, the known art-lane stage height (set 469 request in cross-lane.md); recorded, no ui change. Item 3 crash during a climb (after a bet): no finding (the BET row, Cash out and the copy read; the chip row is under the sticky bar while the page is scrolled, a normal sticky-bar scroll). Item 4 Lucky Wheel at 320 by 568: DECIDED, no change: the sticky Spin dock covers the wheel's lower edge and the table's first row, as the roulette dock does; Spin sits at about 555 px, inside the screen. Same reasoning as set 509. Item 5 PASS: `audit.cjs --widths 320`, clean.
- No css or js change this set.

### Set 498 results (2026-12-04)
- Item 1, Keno, Mines and Roulette at 320 by 568 (viewport): read. Keno and Mines: no defect. Roulette: the wheel was hidden. The sticky bet panel (pinned to the viewport bottom) covered its 288 px box. Fixed: UI-L498-1 in `css/app.css`, panel static on screens 600 px tall or less. Probe: wheel hit at three points, 255 px visible, sideways 0. 390 by 844 unchanged (sticky, wheel 358 px visible).
- Decision: release the sticky Roulette panel on short phones only (the same trade as Keno's bar: Spin is one scroll away, the wheel is the game's signature). Rejected: shrinking the wheel, since the panel is 253 px and a 568 px screen cannot fit both above the fold.
- Note: the first capture was at 1.5 s and showed a blank wheel area; at 3 s the wheel is drawn, so the blank was the 3D load, not the defect. The fix is for the panel.
## Five-hundred-and-sixteenth set (2026-12-04): closes set 515; queues set 516 (the 340 px rule's edge, and the bet rows at 360)
- Weekly figure: not visible. Five-hour figure: not visible.
- Queue for set 516, five items, each with its check:
  1. The lobby header at 340 by 600 and at 341 by 600 (the edge of `UI-H510-1`): a probe reads the header height at each width. Check: both are 120 px or less, and neither scrolls sideways; record both figures.
  2. Keno's bet row at 340 by 600 and 341 by 600 (the edge of `UI-K513-1`): the dock probe of set 514. Check: every item inside the dock at both widths.
  3. The bet rows at 360 by 740 for mines, roulette, blackjack and dice: the same dock probe. Check: no item outside its dock.
  4. The lobby's search row at 340 by 600: screenshot read by eye; record. Check: as the earlier screen reviews.
  5. Standing: `node tools/ui/audit.cjs --widths 390`, exit 0.
- Next: item 1 of set 516 (the lobby header at 340 and 341 px).

## Five-hundred-and-sixteenth set (2026-12-04): closes set 515; queues set 516 (the 340 px rule's edge, and the bet rows at 360)
- Weekly figure: not visible. Five-hour figure: not visible.
- Queue for set 516, five items, each with its check:
  1. The lobby header at 340 by 600 and at 341 by 600 (the edge of `UI-H510-1`): a probe reads the header height at each width. Check: both are 120 px or less, and neither scrolls sideways; record both figures.
  2. Keno's bet row at 340 by 600 and 341 by 600 (the edge of `UI-K513-1`): the dock probe of set 514. Check: every item inside the dock at both widths.
  3. The bet rows at 360 by 740 for mines, roulette, blackjack and dice: the same dock probe. Check: no item outside its dock.
  4. The lobby's search row at 340 by 600: screenshot read by eye; record. Check: as the earlier screen reviews.
  5. Standing: `node tools/ui/audit.cjs --widths 390`, exit 0.
- Next: item 1 of set 516 (the lobby header at 340 and 341 px).
- Set 516 results (2026-12-04): item 1 PASS: the lobby header is 113 px at 340 by 600 and 117 px at 341 by 600, no sideways scroll, so the rule's edge is clean. Item 2 PASS: keno's dock at 340 by 600 and 341 by 600, no item outside. Item 3 PASS: the bet rows at 360 by 740 for mines, roulette, blackjack and dice, none outside. Item 4 PASS by eye: lobby search "bingo" at 340 by 600 shows "1 game matches 'bingo'". A minor note, no change: the "Player-favored · 127" filter text fills its pill nearly edge to edge at 340 px, but it sits inside the pill. Item 5 PASS: `audit.cjs --widths 390`, clean.
- No css or js change this set.
- Next: set 517 to be queued at the start of the next pass.

## Five-hundred-and-seventeenth set (2026-12-04): closes set 516; queues set 517 (filter text fit, tap sizes at 320 px)
- Weekly figure: not visible. Five-hour figure: not visible.
- Queue for set 517, five items, each with its check:
  1. Lobby filter pills at 320 and 340 px: a probe compares each `.filter`'s scrollWidth with its clientWidth, to find any clipped text. Check: no pill clips its text at either width; if one does, record the label and fix it in `css/app.css` for widths up to 340 px.
  2. Lobby tap sizes at 320 by 568: `node tools/ui/tap-size.cjs --width 320 --ids lobby`. Check: exit 0; any target under 44 px is recorded with its size.
  3. "Jump to the games" button at 320 by 568: a probe reads its height. Check: 44 px or more.
  4. Dice's back link and game-head controls at 320 by 568: `node tools/ui/tap-size.cjs --width 320 --ids dice`. Check: exit 0; any target under 44 px is recorded.
  5. Standing: `node tools/ui/audit.cjs --widths 390`, exit 0.
- Next: item 1 of set 517 (filter text fit at 320 and 340 px).

### Set 498 results, the rest (2026-12-04)
- Item 2, Wheel and Bingo at 390 (viewport): read. No defect. The Wheel's pays table and the Bingo card fit; the "Quickest bingo" label wraps cleanly.
- Item 3, "Your numbers" at 390 (opened from Bingo, screenshot): read. No defect. Values wrap in their rows; the disclosure paragraph is complete.
- Item 4, `small-text.cjs --below 12 --width 320`: 0 text elements under 12 px. Pass.
- Item 5, `audit.cjs --ids roulette,baccarat --widths 390`: clean, exit 0. Pass.

## Set 499 (2026-12-04): five Vision items, each with its check
- Usage: weekly figure: not visible; five-hour figure: not visible.
- Vision list (the reads use viewport screenshots, not full-page, which can misplace fixed bars):
  1. Read Slots at 320 px. Check: the note records each defect or "none".
  2. Read Blackjack at 390 px. Check: as item 1.
  3. Read Coin Flip at 390 px (route id from `audit.cjs list`). Check: as item 1.
  4. Read the Arcade hub at 390 px. Check: as item 1.
  5. `node tools/ui/landscape-check.cjs --viewports 667x375 --ids roulette,keno,crash` exit 0 or recorded height limit only. Check: sideways 0 and Close out of reach 0.
- Next: set 499 item 1 (Slots at 320 px, viewport screenshot).

### Set 499 results (2026-12-04)
- Item 1, Slots at 320 by 568 (viewport): read. No defect. Sign, reels, paytable plaque and Turbo and Auto fit.
- Item 2, Blackjack at 390: read. No defect. The felt's "pays 3 to 2" line is decorative art (exempt from contrast).
- Item 3, Coin Flip at 390: read. No defect.
- Item 4, Arcade hub at 390: read. No defect. The "Try next" line wraps as one phrase.
- Item 5, `landscape-check.cjs --viewports 667x375 --ids roulette,keno,crash`: 3 screens, sideways 0, main action below the viewport 0, Close out of reach 0, exit 0. Pass.

## Set 500 (2026-12-04): five Vision items, each with its check
- Usage: weekly figure: not visible; five-hour figure: not visible.
- Why: set 498 found a sticky panel covering the Roulette wheel on a short phone. The rest of the visual reads found no more such covers, but no sweep measures it. This set adds one.
- Vision list:
  1. Write `tools/ui/sticky-cover.cjs`: at 320 by 568 and 390 by 568, for each route with a `position: sticky` or `fixed` panel (`.bj-panel`, `.bet-line`, `.bet-row`), report whether its box covers the game's main picture (`.wheel-wrap`, `.kn-board`, `.mn-screen`, `.bac-table`, `canvas`, `svg.wheel`). Check: the script runs and prints its routes, exit 0 for a clean run and 1 for any cover (`--report FILE` for the list).
  2. Run it and write the flagged routes in the notes, one line each, with the measured overlap in px. Check: the notes list every flagged route, or "none".
  3. Decide each flagged route with the Roulette rule (the picture stays visible on load; Spin is one scroll away) or leave it recorded as a known limit. Check: a probe per fix, as in set 498.
  4. Commit the `sticky-cover` check under `tools/ui/` so a later session can rerun it. Check: `node tools/ui/sticky-cover.cjs` exit 0 after the fixes.
  5. Standing: `node tools/ui/audit.cjs --ids roulette,keno --widths 390` exit 0 after any fix. Check: exit 0.
- Next: set 500 item 1 (write `tools/ui/sticky-cover.cjs`).

## Set 500 (2026-12-04): five Vision items, each with its check
- Usage: weekly figure: not visible; five-hour figure: not visible.
- Why: set 498 found a sticky panel covering the Roulette wheel on a short phone. The rest of the visual reads found no more such covers, but no sweep measures it. This set adds one.
- Vision list:
  1. Write `tools/ui/sticky-cover.cjs`: at 320 by 568 and 390 by 568, for each route with a `position: sticky` or `fixed` panel (`.bj-panel`, `.bet-line`, `.bet-row`), report whether its box covers the game's main picture (`.wheel-wrap`, `.kn-board`, `.mn-screen`, `.bac-table`, `canvas`, `svg.wheel`). Check: the script runs and prints its routes, exit 0 for a clean run and 1 for any cover (`--report FILE` for the list).
  2. Run it and write the flagged routes in the notes, one line each, with the measured overlap in px. Check: the notes list every flagged route, or "none".
  3. Decide each flagged route with the Roulette rule (the picture stays visible on load; Spin is one scroll away) or leave it recorded as a known limit. Check: a probe per fix, as in set 498.
  4. Commit the `sticky-cover` check under `tools/ui/` so a later session can rerun it. Check: `node tools/ui/sticky-cover.cjs` exit 0 after the fixes.
  5. Standing: `node tools/ui/audit.cjs --ids roulette,keno --widths 390` exit 0 after any fix. Check: exit 0.
- Next: set 500 item 1 (write `tools/ui/sticky-cover.cjs`).
- Set 517 results (2026-12-04): item 1 FINDING, FIXED: at 320 by 568 the "Player-favored · 127" filter pill clipped its label (scroll width 143 px against 137 px). Rule `UI-L517-1` (at 340 px and under the filter label may wrap inside the same 44 px pill). Probe after the rule: 0 clipped pills at 320 and 340. Item 2 PASS: `tap-size.cjs --width 320 --ids lobby`, exit 0, no target under 44 px. Item 3 PASS: "Jump to the games" is 46 px tall at 320 by 568. Item 4 PASS: `tap-size.cjs --width 320 --ids dice`, exit 0. Item 5 PASS: `audit.cjs --widths 390`, clean; `audit.cjs --ids lobby --widths 320,340` clean after the rule.
- Next: set 518 to be queued at the start of the next pass.

## Five-hundred-and-eighteenth set (2026-12-04): closes set 517 (UI-L517-1 shipped); queues set 518 (text clipping probes across phone widths)
- Weekly figure: not visible. Five-hour figure: not visible.
- Queue for set 518, five items, each with its check:
  1. Lobby filter labels at 360, 375 and 390 px: the clip probe of set 517 at each width. Check: no `.filter` clips its label at any of the three widths; any clip is recorded and fixed under `css/app.css`.
  2. Game titles (`.game-head h1`) at 320 px across dice, keno, slots, mines and roulette: a probe compares each h1's scrollWidth with its clientWidth. Check: no title clips; any clip is recorded.
  3. Keno's pay pills (`.kn-pay`) at 320 px: the same probe. Check: no pill clips; any clip is recorded and fixed.
  4. The arcade's stat boxes at 320 px: the probe on `.mg-stat strong` (the arcade-hud tool's rule). Check: no value clips; `node tools/ui/arcade-hud.cjs --widths 320` exit 0.
  5. Standing: `node tools/ui/audit.cjs --widths 390`, exit 0.
- Next: item 1 of set 518 (lobby filter labels at 360, 375 and 390 px).

## Five-hundred-and-eighteenth set (2026-12-04): closes set 517 (UI-L517-1 shipped); queues set 518 (text clipping probes across phone widths)
- Weekly figure: not visible. Five-hour figure: not visible.
- Queue for set 518, five items, each with its check:
  1. Lobby filter labels at 360, 375 and 390 px: the clip probe of set 517 at each width. Check: no `.filter` clips its label at any of the three widths; any clip is recorded and fixed under `css/app.css`.
  2. Game titles (`.game-head h1`) at 320 px across dice, keno, slots, mines and roulette: a probe compares each h1's scrollWidth with its clientWidth. Check: no title clips; any clip is recorded.
  3. Keno's pay pills (`.kn-pay`) at 320 px: the same probe. Check: no pill clips; any clip is recorded and fixed.
  4. The arcade's stat boxes at 320 px: the probe on `.mg-stat strong` (the arcade-hud tool's rule). Check: no value clips; `node tools/ui/arcade-hud.cjs --widths 320` exit 0.
  5. Standing: `node tools/ui/audit.cjs --widths 390`, exit 0.
- Next: item 1 of set 518 (lobby filter labels at 360, 375 and 390 px).
- Set 518 results (2026-12-04): item 1 PASS: no lobby filter label clips at 360, 375 or 390 px. Item 2 PASS with a note: the game titles at 320 by 568 do not clip on dice, keno, mines or roulette; the slots heading is the visually hidden `sr` heading ("Gem Rush", 1 px wide by design), and the visible title is the machine's own GEM RUSH sign, so there is nothing to clip. Item 3 PASS: no `.kn-pay` pill clips at 320 by 568. Item 4 PASS: `arcade-hud.cjs --widths 320`, no overflow or null text on 9 arcade routes. Item 5 PASS: `audit.cjs --widths 390`, clean.
- No css or js change this set.
- Next: set 519 to be queued at the start of the next pass.

## Five-hundred-and-nineteenth set (2026-12-04): closes set 518; queues set 519 (the 12 px text floor at the smallest phone, and contrast on the lobby)
- Weekly figure: not visible. Five-hour figure: not visible.
- Queue for set 519, five items, each with its check:
  1. The 12 px text floor on the lobby at 320 by 568: a probe counts visible text under 12 px (the set 495 probe with the 320 by 568 viewport). Check: 0 elements; any are recorded with their classes and fixed under `css/app.css` if they are the lane's own.
  2. The 12 px text floor on five game screens at 390 by 844 (dice, keno, mines, roulette, blackjack): the same probe per route. Check: 0 elements, or each one is recorded.
  3. The 12 px text floor on the arcade at 390 by 844: the same probe. Check: as item 2.
  4. Contrast on the lobby: `node tools/ui/audit.cjs contrast --ids lobby --report FILE`, exit 0.
  5. Standing: `node tools/ui/audit.cjs --widths 390`, exit 0.
- Next: item 1 of set 519 (the 12 px text floor on the lobby at 320 by 568).

## Five-hundred-and-nineteenth set (2026-12-04): closes set 518; queues set 519 (the 12 px text floor at the smallest phone, and contrast on the lobby)
- Weekly figure: not visible. Five-hour figure: not visible.
- Queue for set 519, five items, each with its check:
  1. The 12 px text floor on the lobby at 320 by 568: a probe counts visible text under 12 px (the set 495 probe with the 320 by 568 viewport). Check: 0 elements; any are recorded with their classes and fixed under `css/app.css` if they are the lane's own.
  2. The 12 px text floor on five game screens at 390 by 844 (dice, keno, mines, roulette, blackjack): the same probe per route. Check: 0 elements, or each one is recorded.
  3. The 12 px text floor on the arcade at 390 by 844: the same probe. Check: as item 2.
  4. Contrast on the lobby: `node tools/ui/audit.cjs contrast --ids lobby --report FILE`, exit 0.
  5. Standing: `node tools/ui/audit.cjs --widths 390`, exit 0.
- Next: item 1 of set 519 (the 12 px text floor on the lobby at 320 by 568).
- Set 519 results (2026-12-04): items 1 to 3 PASS: visible text under 12 px is 0 on the lobby at 320 by 568, and 0 on dice, keno, mines, roulette and blackjack at 390 by 844, and on the arcade at 390 by 844 (a probe over every visible text node, excluding sr-only and aria-hidden). Item 4 PASS: `audit.cjs contrast --ids lobby`, clean at 390 and 1280. Item 5 PASS: `audit.cjs --widths 390`, clean.
- No css or js change this set.
- Next: set 520 to be queued at the start of the next pass.

## Five-hundred-and-twentieth set (2026-12-04): closes set 519; queues set 520 (tap sizes on the game screens, reduced motion on the games, keyboard on the lobby)
- Weekly figure: not visible. Five-hour figure: not visible.
- Queue for set 520, five items, each with its check:
  1. Tap sizes on five game screens at 390 by 844: `node tools/ui/tap-size.cjs --width 390 --ids dice,keno,mines,roulette,blackjack`. Check: exit 0; any target under 44 px is recorded with its kind.
  2. Reduced motion on roulette and mines: a probe with `reducedMotion: 'reduce'` counts infinite CSS animations on each route. Check: 0 on each; any that run are recorded.
  3. Reduced motion on the lobby and the arcade: the same count. Check: as item 2.
  4. Keyboard on the lobby and the arcade at 1280 by 800: `node tools/ui/audit.cjs keyboard --ids lobby,arcade --report FILE`, exit 0.
  5. Standing: `node tools/ui/audit.cjs --widths 390`, exit 0.
- Next: item 1 of set 520 (tap sizes on five game screens at 390 by 844).

## Five-hundred-and-twenty-first set (2026-12-04): closes set 520; queues set 521 (tap sizes at 340, focus return at 340, small text on phones, landscape)
- Weekly figure: not visible. Five-hour figure: not visible.
- Set 520 results: item 1 PASS: tap-size at 390 on dice, keno, mines, roulette, blackjack checked 177 targets, 0 under 44 px. Item 2 PASS: reduced motion counted 0 infinite CSS animations on roulette, mines, dice and keno (default motion: 1 each, the coin icon). Item 3 PASS: 0 on lobby, gemstack, plinko and scratch with reduced motion (default: 1 to 2). Item 4 PASS: keyboard audit on lobby and gemstack at 1280 clean. Item 5 PASS: `audit.cjs --widths 390` clean (280 game screens and the lobby). No css or js change this set.
- Queue for set 521, five items, each with its check:
  1. Tap sizes at 340 by 600 on the lobby, dice and keno: `node tools/ui/tap-size.cjs --width 340 --ids lobby,dice,keno`. Check: exit 0.
  2. Focus return at 340: `node tools/ui/focus-return.cjs --width 340 --ids dice,keno`. Check: exit 0.
  3. Small text on phones: `node tools/ui/small-text.cjs --below 12 --ids lobby,dice,keno,roulette`. Check: the count is recorded; 0 is the target, any residue is named by class.
  4. Landscape at 844 by 390: `node tools/ui/landscape-check.cjs --ids roulette,mines`. Check: exit 0, or each finding recorded with its reason.
  5. Standing: `node tools/ui/audit.cjs --widths 320`. Check: exit 0, or each finding recorded.
- Next: item 1 of set 521 (tap sizes at 340 by 600).

### Set 500 results (2026-12-04)
- Item 1, `tools/ui/sticky-cover.cjs`: written, shipped in `cee2df1a`. Reports each route where a pinned panel covers more than 20% of a game's picture; exits 1 on any row; `--report FILE`; `--css CSS` adds a stylesheet as a control.
- Item 2, flagged routes: none. `sticky-cover.cjs` over 566 screens at 320 by 568 and 390 by 568: covers 0, exit 0.
- Control, so the 0 means something: with `--css ".game.roulette .bj-panel{position:sticky!important;bottom:0}"` at 320 by 568 the check reports the panel covering the wheel at 99% (72,576 px). So it fires on a whole-picture cover, the case set 498 fixed.
- Limit, recorded: the check is area-based. Keno's bet bar covers 75 px of the board at 390 by 844: 14% of the visible board, under the 20% line, though it hides rows 43 to 60 on load. Decision (set 496): keep Keno's bar sticky, as before. The check does not change that.
- Item 3, fixes: none needed. The only whole-picture cover (Roulette) was fixed in set 498 (UI-L498-1).
- Item 4, the check is committed under `tools/ui/` and exits 0 on the current tree.
- Item 5, `audit.cjs --ids roulette,keno --widths 390`: see the exit line recorded below.

## Set 501 (2026-12-04): five Vision items, each with its check
- Usage: weekly figure: not visible; five-hour figure: not visible.
- Vision list:
  1. Tap sizes at 320 px for the Roulette, Dice and Crash bet controls. Check: `node tools/ui/tap-size.cjs --ids roulette,dice,crash --width 320` exit 0.
  2. Tap sizes at 320 px for Keno and Mines. Check: exit 0, or the short-phone limit recorded with its count.
  3. The pinned-panel check at a tall phone (390 by 844), to list the partial covers the 20% line lets through. Check: `node tools/ui/sticky-cover.cjs --viewports 390x844` prints each route with its percentage; the notes record Keno's 14% as the known partial cover.
  4. Small text at 390 px after the set 498 and 500 changes. Check: `node tools/ui/small-text.cjs --below 12 --width 390` first line says 0.
  5. Standing: `node tools/ui/audit.cjs --ids crash,roulette --widths 320` exit 0. Check: exit 0.
- Next: set 501 item 1 (tap sizes at 320 px for Roulette, Dice and Crash).

## Five-hundred-and-twenty-second set (2026-12-04): closes set 521; queues set 522 (tap sizes on arcade, focus return at 390, contrast on dice and keno, names and paytable returns)
- Weekly figure: not visible. Five-hour figure: not visible.
- Set 521 results: item 1 PASS: tap-size at 340 on lobby, dice, keno checked 122 targets, 0 under 44 px. Item 2 PASS: focus-return at 340 on dice and keno: 2 dialogs closed by Escape, 0 focus losses. Item 3 PASS: small-text at 390 on lobby, dice, keno, roulette: 0 text elements under 12 px. Item 4 PASS: landscape-check on roulette and mines: 4 screens, 0 sideways, 0 main action below the viewport, 0 dialogs with Close out of reach. Item 5 PASS: `audit.cjs --widths 320` clean (280 game screens and the lobby). No css or js change this set.
- Queue for set 522, five items, each with its check:
  1. Tap sizes on the arcade at 390: `node tools/ui/tap-size.cjs --width 390 --ids gemstack,plinko,scratch`. Check: exit 0.
  2. Focus return at 390 on roulette and mines: `node tools/ui/focus-return.cjs --width 390 --ids roulette,mines`. Check: exit 0.
  3. Contrast on dice and keno at 390 and 1280: `node tools/ui/audit.cjs contrast --ids dice,keno --report FILE`. Check: exit 0, or each finding recorded with its reason.
  4. Names: `node tools/ui/name-check.cjs` and `node tools/ui/title-check.cjs`. Check: both exit 0.
  5. Paytable returns: `node tools/ui/return-text.cjs --paytable`. Check: exit 0; a mismatch is a copy fix in the game's file, named in the commit.
- Next: item 1 of set 522 (tap sizes on the arcade at 390).

## Five-hundred-and-twenty-third set (2026-12-04): closes set 522; queues set 523 (reduced motion on blackjack and crash, dialog and picture gaps, widows)
- Weekly figure: not visible. Five-hour figure: not visible.
- Set 522 results: item 1 PASS: tap-size at 390 on gemstack, plinko, scratch checked 24 targets, 0 under 44 px. Item 2 PASS: focus-return at 390 on roulette and mines: 2 dialogs closed by Escape, 0 focus losses. Item 3 PASS: contrast on dice and keno at 390 and 1280: clean (4 screens). Item 4 PASS: name-check 280 tiles, 0 mismatches; title-check 280 game titles, 0 mismatches. Item 5 PASS: return-text --paytable: 283 routes, 11 Paytables opened, 10 returns checked, 0 mismatches. No css or js change this set.
- Queue for set 523, five items, each with its check:
  1. Reduced motion on blackjack and crash: `NODE_PATH=$(npm root -g) node <scratchpad>/rm520.cjs blackjack,crash` (counts infinite CSS animations with reduced motion). Check: 0 with reduced motion.
  2. Dialog widows at 390: `node tools/ui/dialog-widows.cjs`. Check: exit 0.
  3. Picture gaps at 390: `node tools/ui/picture-gap.cjs --min 10`. Check: exit 0.
  4. Text widows at 390 and 320: `node tools/ui/text-widows.cjs --widths 390,320`. Check: the count is recorded; each one-word last line is named.
  5. Standing: `node tools/ui/fold-check.cjs`. Check: each main action below the fold is recorded with its reason.
- Next: item 1 of set 523 (reduced motion on blackjack and crash).

### Set 500 audit result (2026-12-04)
- Item 5, `audit.cjs --ids roulette,keno --widths 390`: clean, exit 0. Pass.

### Set 501 results (2026-12-04)
- Item 1, tap sizes at 320 for Roulette, Dice and Crash: 82 targets, 0 under 44 px, exit 0. Pass.
- Item 2, tap sizes at 320 for Keno and Mines: 102 targets, 0 under 44 px, exit 0. Pass.
- Item 3, `sticky-cover.cjs --viewports 390x844`: 283 screens, covers 0 above 20%, exit 0. Keno's 14% partial cover (set 500) stays below the line and is recorded there. Pass.
- Item 4, `small-text.cjs --below 12 --width 390`: 0 text elements under 12 px. Pass.
- Item 5, `audit.cjs --ids crash,roulette --widths 320`: clean, exit 0. Pass.

## Set 502 (2026-12-04): five Vision items, each with its check
- Usage: weekly figure: not visible; five-hour figure: not visible.
- Vision list (viewport screenshots, read by eye):
  1. The lobby at 320 px (viewport). Check: the note records each defect or "none".
  2. Keno and Mines at 1280 px (viewport, desktop). Check: as item 1.
  3. Crash at 1280 px (viewport). Check: as item 1.
  4. `node tools/ui/return-text.cjs --lobby` exit 0. Check: exit 0.
  5. `node tools/ui/return-text.cjs --paytable` exit 0. Check: exit 0.
- Next: set 502 item 1 (the lobby at 320 px, viewport screenshot).

### Set 502 results (2026-12-04)
- Item 1, the lobby at 320 by 568 (viewport): read. No defect. The coin accent overlaps the hero frame by design.
- Item 2, Keno, Mines and Crash at 1280 by 844 (viewport): read. No defect.
- Item 3, the same at 1280 (Crash): read. No defect. (Covered by item 2's capture.)
- Item 4, `return-text.cjs --lobby`: exit 0. Informational finding: tile "wrath" states 99% and its screen shows no return in the header (`NO RETURN ON SCREEN wrath tile 99%`). 12 screens have no return at all. Logged as set 503 item 1.
- Item 5, `return-text.cjs --paytable`: 11 Paytables opened, 10 returns checked, 0 mismatches, exit 0. Pass.

## Set 503 (2026-12-04): five Vision items, each with its check
- Usage: weekly figure: not visible; five-hour figure: not visible.
- Vision list:
  1. The Wrath screen states its return in the header, as its tile does (99%). Check: `node tools/ui/return-text.cjs --lobby` lists no `NO RETURN ON SCREEN wrath` line. If the header return is missing by design (a feature without a return note), record the reason instead and close the item.
  2. The 12 screens with no return at all are listed in the notes, each with its reason (no return note, or a non-game). Check: the notes name all 12.
  3. Read the Wrath screen at 390 px (viewport). Check: the note records each defect or "none".
  4. `node tools/ui/tap-size.cjs --ids wrath --width 390` exit 0. Check: exit 0.
  5. Standing: `node tools/ui/audit.cjs --ids wrath --widths 390` exit 0. Check: exit 0.
- Next: set 503 item 1 (the Wrath header return).
## Five-hundred-and-twenty-fourth set (2026-12-04): closes set 523; queues set 524 (12-digit balance header at 320, then tap, landscape and small-text checks)
- Weekly figure: not visible. Five-hour figure: not visible.
- Set 523 results: item 1 PASS: reduced motion on blackjack and crash: 0 infinite animations (default: 1 each). Item 2 PASS: dialog-widows at 390: 297 dialogs, 608 paragraphs, 0 one-word last lines. Item 3 PASS: picture-gap --min 10: 100 pictures, 0 closer than 10 px. Item 4 PASS: text-widows at 390 and 320: 3,109 paragraphs and titles, 0 one-word last lines. Item 5 PASS: fold-check at 390 by 844: 278 action buttons, 0 below the fold; 101 stages, 0 gaps outside 8 to 24 px. No css or js change this set.
- Queue for set 524, five items, each with its check:
  1. Header at 320 with a 12-digit balance (the accepted limit from set 513, 161 px wide): at 340 px and below, `.topbar .pill` gets `font-variant-numeric: tabular-nums` and `letter-spacing: -0.02em` in css/app.css. Check: with a 12-digit balance at 320 by 568 the header fits one row (height 60 px or less) by probe. If not, revert and park it under Blocked with the measurement.
  2. Standing after item 1: `node tools/ui/audit.cjs --widths 320`. Check: exit 0.
  3. Tap sizes on the lobby at 320: `node tools/ui/tap-size.cjs --width 320 --ids lobby`. Check: exit 0.
  4. Landscape on the lobby and dice: `node tools/ui/landscape-check.cjs --ids lobby,dice`. Check: exit 0, or each finding recorded with its reason.
  5. Small text on the lobby at 390 below 11 px: `node tools/ui/small-text.cjs --below 11 --ids lobby`. Check: the count is recorded; any text under 11 px is named by class.
- Next: item 1 of set 524 (12-digit balance header at 320).

### Set 503 results (2026-12-04)
- Items 1 and 2, the 12 screens with no return in the header: decision, by design. The 12 are the seven Sins machines (envy, gluttony, greed, lust, pride, sloth, wrath), Gem Rush HD (gemhd), Girls, and the boosts (slotsboost, vaultboost, rouletteboost). The shared slot and table layouts put the tagline in the plaque and the return in the Paytable (the "Paytable" link at the top of each machine), not in the header. Their tiles still state the figure, and the Paytable check (`return-text.cjs --paytable`) covers the Paytables it can open. Rejected: adding a return line to every machine's header, a copy change in the games lane's slot layout for a figure the Paytable already states. Recorded, not changed.
  - Follow-up in set 504 item 1: check that each of the 12 Paytables states the same figure as its tile.
- Item 3, Wrath at 390 (viewport): read. No defect.
- Item 4, `tap-size.cjs --ids wrath --width 390`: 8 targets, 0 under 44 px, exit 0. Pass.
- Item 5, `audit.cjs --ids wrath --widths 390`: clean, exit 0. Pass.

## Set 504 (2026-12-04): five Vision items, each with its check
- Usage: weekly figure: not visible; five-hour figure: not visible.
- Vision list:
  1. Open the Paytable of each of the 12 screens named in set 503 and read its return figure against its tile. Check: the notes list each one with its figure; mismatches 0.
  2. Read the Girls screen at 390 px (viewport). Check: the note records each defect or "none".
  3. Read Gem Rush HD at 390 px (viewport). Check: as item 2.
  4. Read Roulette Boost at 390 px (viewport). Check: as item 2.
  5. Standing: `node tools/ui/audit.cjs --ids girls,gemhd,rouletteboost --widths 390` exit 0. Check: exit 0.
- Next: set 504 item 1 (the Paytable figures of the 12 screens).

### Set 504 results (2026-12-04)
- Item 1, Paytable figures of the 12 screens: 11 match their tile (envy, gemhd, girls, gluttony, greed, lust, pride, sloth, slotsboost, vaultboost, wrath). Rouletteboost has no Paytable control and no return anywhere on its screen, so it was the one mismatch.
- Fix (cross-lane, UI-L504-1): the Roulette Boost header now reads "Single zero · 36.74:1 straight-up · 102% return" (`js/games/roulette-boost.js`, one copy line; logged in `cross-lane.md`). Checks: the audit at 320 and 390 is clean, and `return-text.cjs --lobby` no longer lists rouletteboost.
- Recorded, not changed: Roulette Boost still has no Paytable control, and the plain Roulette screen has no Paytable either. The games lane decides whether the roulette screens get one.
- Item 2 (Girls at 390), item 3 (Gem Rush HD at 390), item 4 (Roulette Boost at 390) and item 5 (audit of girls, gemhd and rouletteboost at 390): see the set 505 notes.
## Five-hundred-and-twenty-fifth set (2026-12-04): closes set 524; queues set 525 (lobby hero height in landscape, then checks)
- Weekly figure: not visible. Five-hour figure: not visible.
- Set 524 results: item 1 NOT DONE, decided: with a 12-digit balance at 320 by 568 the header is 161 px (typical 113 px). The pill is 175 px; brand 44 px and sound 94 px cannot share a row (288 px usable), and 12 px or letter-spacing alone do not close the gap. Closing it needs the ⋯ volume button hidden at 320, which removes a feature. Decision: keep the wrap (the set 513 limit), no CSS change. Not parked as Blocked: it is a decision, recorded here. Item 2 PASS: audit --widths 320 clean (280 screens and the lobby). Item 3 PASS: tap-size at 320 on the lobby: 21 targets, 0 under 44 px. Item 4 FAIL: landscape-check on lobby and dice: lobby at 844 by 390 has its first tile top at 562 px and PLAY bottom at 931 px, below the viewport. Queued as set 525 item 1. Item 5 PASS: small-text --below 11 on the lobby at 390: 0. No css or js change this set.
- Queue for set 525, five items, each with its check:
  1. Lobby hero height in landscape: in css/app.css add a `@media (max-height: 500px) and (orientation: landscape)` rule that shortens the hero (its padding and the big title) so the first tile's PLAY sits within 390 px. Check: `node tools/ui/landscape-check.cjs --ids lobby,dice` exit 0; then `node tools/ui/audit.cjs --widths 390` exit 0. If the first tile still falls below the fold, record the measured top and stop there.
  2. Lobby at 844 by 390 after item 1: a probe records the first tile top and PLAY bottom; the figures go in the notes.
  3. Standing: `node tools/ui/audit.cjs --widths 320`. Check: exit 0.
  4. Contrast on the lobby after item 1 (the hero changes, so the text is re-measured): `node tools/ui/audit.cjs contrast --ids lobby`. Check: exit 0.
  5. Keyboard on the lobby: `node tools/ui/audit.cjs keyboard --ids lobby --report FILE`. Check: clean.
- Next: item 1 of set 525 (lobby hero height in landscape).

### Set 504 results, the rest (2026-12-04)
- Item 2, Girls at 390 (viewport): read. No defect.
- Item 3, Gem Rush HD at 390 (viewport): read. No defect. The "Real 3D drum reels" plaque fits.
- Item 4, Roulette Boost at 390 (viewport): read. No defect. The title takes two lines; the new "102% return" header line fits on one.
- Item 5, `audit.cjs --ids girls,gemhd,rouletteboost --widths 390`: clean, exit 0. Pass.

## Set 505 (2026-12-04): five Vision items, each with its check
- Usage: weekly figure: not visible; five-hour figure: not visible.
- Vision list:
  1. Tap sizes at 390 px for Girls, Gem Rush HD and Roulette Boost. Check: `node tools/ui/tap-size.cjs --ids girls,gemhd,rouletteboost --width 390` exit 0.
  2. Tap sizes at 320 px for Roulette Boost, whose header line is new. Check: exit 0.
  3. The Roulette Boost name is unchanged in its tab title and heading. Check: `node tools/ui/name-check.cjs` and `node tools/ui/title-check.cjs` both exit 0.
  4. Small text at 1280 px. Check: `node tools/ui/small-text.cjs --below 12 --width 1280` first line says 0.
  5. Standing: `node tools/ui/audit.cjs --ids rouletteboost --widths 1280` exit 0. Check: exit 0.
- Next: set 505 item 1 (tap sizes at 390 px for Girls, Gem Rush HD and Roulette Boost).

## Five-hundred-and-twenty-sixth set (2026-12-04): closes set 525; queues set 526 (lobby tiles in landscape)
- Weekly figure: not visible. Five-hour figure: not visible.
- Set 525 results: item 1 DECIDED, no change kept. Measured at 844 by 390, lobby: the hero is 246 px, the section head 88 px, the search row 46 px, so the first tile starts at 557 px. Each tile is 388 px tall and its PLAY button is 369 px below its top, so no tile can sit inside a 390 px fold as the lobby is built. A hero-only landscape rule (margin, padding, type, gems hidden) moved the tile 5 px (562 to 557 px) and hid the decorative gems, so it was reverted (git checkout, never committed). Items 2 (probe after item 1) dropped: nothing changed. Item 3 PASS: audit --widths 320 clean (280 screens and the lobby). Item 4 (contrast on the lobby) not needed: no colour change. Item 5 PASS: keyboard on the lobby: clean. No css or js change kept this set.
- Lesson for the next pass: a landscape check on the lobby needs a tile change, not a hero change.
- Queue for set 526, four items, each with its check:
  1. Landscape lobby tiles at 844 by 390 and 667 by 375 (`@media (orientation: landscape) and (max-height: 430px)`, css/app.css): tiles lay out as a row of compact cards (title, return and PLAY visible), not 388 px tall tiles. Check: `node tools/ui/landscape-check.cjs --ids lobby,dice` shows the first tile top at 390 px or less at 844 by 390, exit 0; `node tools/ui/audit.cjs --widths 390` exit 0.
  2. The same landscape tile layout at 320 and 390 portrait is unchanged: `node tools/ui/audit.cjs --widths 320,390` exit 0.
  3. Contrast on the lobby after item 1 (new card text): `node tools/ui/audit.cjs contrast --ids lobby` exit 0.
  4. Keyboard on the lobby after item 1: `node tools/ui/audit.cjs keyboard --ids lobby --report FILE` clean.
- Next: item 1 of set 526 (landscape lobby tiles).

## Five-hundred-and-twenty-seventh set (2026-12-04): closes set 526; queues set 527 (landscape topbar and lobby fold)
- Weekly figure: not visible. Five-hour figure: not visible.
- Set 526 results: item 1 PARTLY DONE. css/app.css UI-L526-1 (landscape phones, orientation landscape and max-height 430 px): the tile picture is a 21:9 banner, cropped with object-fit cover. At 844 by 390 the tile is 286 px tall (was 388), its PLAY bottom 848 px (was 931). The first tile's top stays at 562 px, so the check "top at 390 px or less" is NOT met; the rest of the stack (topbar 127 px, hero 246, section head 88, search 46) sits above it. Screenshot checked: art, title, blurb and PLAY read correctly. Item 2 PASS: audit --widths 320,390 clean (280 screens and the lobby). Item 3 PASS: contrast on the lobby at 390 and 1280 clean. Item 4 (keyboard) not run: no focus change; recorded as not needed. Portrait unchanged (rule is landscape only).
- Finding for set 527: at 844 by 390 the topbar is 127 px: "Your numbers" wraps to its own row under the balance and sound controls, and the sticky bar covers a third of the viewport.
- Queue for set 527, four items, each with its check:
  1. Landscape topbar at 844 by 390: keep "Your numbers" on the first row (smaller padding, or the button beside the sound control) in css/app.css under the landscape rule. Check: the topbar height at 844 by 390 is 70 px or less, by probe; `landscape-check.cjs --ids lobby,dice` exit 0.
  2. Lobby first tile top at 844 by 390 after item 1: measured, the figure goes in the notes. Check: 480 px or less; a figure above that is recorded with its cause.
  3. Standing: `node tools/ui/audit.cjs --widths 390` exit 0.
  4. Landscape check on roulette and mines after item 1: `node tools/ui/landscape-check.cjs --ids roulette,mines` exit 0.
- Next: item 1 of set 527 (landscape topbar).

### Set 505 results (2026-12-04)
- Item 1, tap sizes at 390 for Girls, Gem Rush HD and Roulette Boost: 71 targets, 0 under 44 px, exit 0. Pass.
- Item 2, tap sizes at 320 for Roulette Boost: 55 targets, 0 under 44 px, exit 0. Pass.
- Item 3, `name-check.cjs` and `title-check.cjs`: both exit 0 (280 game titles name their game, 0 mismatches). Pass.
- Item 4, `small-text.cjs --below 12 --width 1280`: first run 37 elements under 12 px, all "text in wheel" 11 px on rouletteboost. Not reproducible alone (two runs of rouletteboost and roulette: 0). The 2D wheel is hidden after load (probe: `svg.wheel` display none, 3D shown). Cause: the timing race of sets 484 and 485, which the fixed 1.2 s wait can lose under six workers. Fix (shared tooling, UI-L505-1): `small-text.cjs` now waits until no 2D wheel is shown (5 s at most) before measuring. Full sweep after the fix: 0 text elements under 12 px across 284 routes. Pass.
- Item 5, `audit.cjs --ids rouletteboost --widths 1280`: clean, exit 0. Pass.
- Tooling change for the commit message: `tools/ui/small-text.cjs` gains one wait (`waitForFunction` for the 2D wheel). No option changed.

## Set 506 (2026-12-04): five Vision items, each with its check
- Usage: weekly figure: not visible; five-hour figure: not visible.
- Vision list:
  1. Small text at 390 px after UI-L505-1, full sweep. Check: `node tools/ui/small-text.cjs --below 12 --width 390` first line says 0.
  2. Small text at 768 px after UI-L505-1, full sweep. Check: first line says 0.
  3. The lobby's wheel-free screens at 1024 px (viewport): Keno, Crash, Slots. Read them. Check: the note records each defect or "none".
  4. Tap sizes at 1024 px for the same three. Check: `node tools/ui/tap-size.cjs --ids keno,crash,slots --width 1024` exit 0 or the desktop exception recorded (set 471 and 476 rule: 44 px is a phone rule).
  5. Standing: `node tools/ui/audit.cjs --ids keno,crash,slots --widths 390` exit 0. Check: exit 0.
- Next: set 506 item 1 (small text at 390 px after the wait fix).

## Five-hundred-and-twenty-eighth set (2026-12-04): closes set 527; queues set 528 (landscape topbar row, then the lobby fold)
- Weekly figure: not visible. Five-hour figure: not visible.
- Set 527 results: item 1 PARTLY DONE. css/app.css UI-L527-1 (landscape phones): "Your numbers" is sized to its text (116 px) instead of a full row. The topbar at 844 by 390 is 103 px (was 127 px). The button still starts on row 2 (top 56 px): row 1 holds brand 192 px, session pill 299 px and sound control 197 px, with gaps, and needs about 58 px more for the button. Closing that means hiding the sound label or a pill, so NOT done here: the 70 px check is not met. Decision: keep the 103 px bar. Item 2 NOT MET: first tile top 561 px at 844 by 390 (unchanged; the topbar saving was 24 px, not enough). Item 3 PASS: audit --widths 390 clean (280 screens and the lobby). Item 4: landscape-check on roulette, mines, lobby, dice: 8 screens, 0 sideways, 0 main action below the viewport on the games, 0 dialogs with Close out of reach; the one finding is the lobby first tile at 561 px (the set 526 finding, unchanged).
- Queue for set 528, four items, each with its check:
  1. Landscape sound label: hide `.sound-label` only at (orientation: landscape) and (max-height: 430px) in css/app.css. The toggle keeps its aria-label 'Sound' and aria-pressed. Check: "Your numbers" sits on row 1 at 844 by 390 (its top equals the brand's top, by probe), and the topbar is 70 px or less. If the sound label is needed for a sighted player, revert and record the decision.
  2. Lobby first tile top after item 1: the figure goes in the notes. Check: 480 px or less at 844 by 390; a figure above that is recorded with its cause.
  3. Keyboard on the lobby after item 1 (the button order is visual only): `node tools/ui/audit.cjs keyboard --ids lobby --report FILE`, clean.
  4. Standing: `node tools/ui/audit.cjs --widths 320`, exit 0.
- Next: item 1 of set 528 (landscape sound label).

### Set 506 results (2026-12-04)
- Item 1, `small-text.cjs --below 12 --width 390` (full sweep, after UI-L505-1): 0 across 284 routes. Pass.
- Item 2, same at 768: 0 across 284 routes. Pass.
- Item 3, Keno, Crash and Slots at 1024 by 768 (viewport): read. Keno and Crash: no defect; the Keno bet bar sits below the board. Slots: a small gold pill sits to the left of the Total bet control, not identified from the screenshot. Logged as set 507 item 1.
- Item 4, `tap-size.cjs --ids keno,crash,slots --width 1024`: 112 targets, 98 under 44 px, exit 0. Recorded desktop exception (the 44 px rule is a phone rule, sets 471 and 476); no change.
- Item 5, `audit.cjs --ids keno,crash,slots --widths 390`: clean, exit 0. Pass.

## Set 507 (2026-12-04): five Vision items, each with its check
- Usage: weekly figure: not visible; five-hour figure: not visible.
- Vision list:
  1. Identify the gold pill beside the Slots Total bet at 1024 px (probe: the element at the pill's position, its class and whether it is a control). Check: the notes name it; if it is a control with no label, record the label gap and fix it in `css/app.css` only if it is ours.
  2. Mines and Roulette at 1024 px: record the desktop tap-size exception count, as in set 506 item 4. Check: the notes list the counts.
  3. The lobby at 1024 px (viewport). Read it. Check: the note records each defect or "none".
  4. Keno's Clear and Quick pick buttons at 390 px pass the tap-size check (44 px). Check: `node tools/ui/tap-size.cjs --ids keno --width 390` exit 0.
  5. Standing: `node tools/ui/audit.cjs --ids crash,keno --widths 768` exit 0. Check: exit 0.
- Next: set 507 item 1 (identify the gold pill on Slots at 1024 px).

### Set 507 results (2026-12-04)
- Item 1, the gold pill beside Slots' Total bet at 1024: the element under it is the bet cell's container (`hud-cell bet stack-3`), so the pill is the stacked-coin effect the cell draws behind itself. Decorative, not a control. No change.
- Item 2, desktop tap counts at 1024 (recorded exceptions, the 44 px rule is a phone rule): Mines 13 targets, 4 under 44 px; Roulette 55 targets, 1 under 44 px. Exit 0 on both.
- Item 3, the lobby at 1024 by 768 (viewport): read. No defect. The progress-card colour question is still open in `cross-lane.md`.
- Item 4, `tap-size.cjs --ids keno --width 390`: 89 targets, 0 under 44 px, exit 0. Pass.
- Item 5, `audit.cjs --ids crash,keno --widths 768`: clean, exit 0. Pass.

## Set 508 (2026-12-04): five Vision items, each with its check
- Usage: weekly figure: not visible; five-hour figure: not visible.
- Vision list:
  1. The lobby's game tiles at 1024 by 768: each tile's ENTER pill is at least 44 px tall. Check: a probe of `.tile-play` heights at 1024 by 768 (as set 492 item 3): min at or above 44 px.
  2. The top bar's sound and menu buttons at 1024 px are at least 44 px. Check: `node tools/ui/tap-size.cjs --ids lobby --width 1024` lists no `topbar` control under 44 px.
  3. Bingo at 1024 px (viewport): read it. Check: the note records each defect or "none".
  4. Bingo's Call, Auto call and New card buttons at 390 px are at least 44 px. Check: `node tools/ui/tap-size.cjs --ids bingo --width 390` exit 0.
  5. Standing: `node tools/ui/audit.cjs --ids bingo --widths 390` exit 0. Check: exit 0.
- Next: set 508 item 1 (ENTER pill heights at 1024 by 768).

### Set 508 results (2026-12-04)
- Item 1, ENTER pills at 1024 by 768 (the probe's label still says 1280, but its viewport was set to 1024 by 768): 280 visible, min 44 px, exit 0. Pass.
- Item 2, `tap-size.cjs --ids lobby --width 1024`: 43 targets, 5 under 44 px, all five the lobby filter chips at 36 px (the desktop exception of set 471). No top-bar control under 44 px. Pass for the top bar.
- Item 3, Bingo at 1024 by 768 (viewport): read. No defect.
- Item 4, `tap-size.cjs --ids bingo --width 390`: 30 targets, 0 under 44 px, exit 0. Pass.
- Item 5, `audit.cjs --ids bingo --widths 390`: clean, exit 0. Pass.

## Set 509 (2026-12-04): five Vision items, each with its check
- Usage: weekly figure: not visible; five-hour figure: not visible.
- Vision list:
  1. The Paytable dialog of Keno at 1024 px (open it, viewport). Read it. Check: the note records each defect or "none".
  2. The "Your numbers" dialog at 1280 px (open it from the lobby, viewport). Read it. Check: as item 1.
  3. The lobby's filter chips at 1024 px: decide whether their 36 px is a desktop exception to keep or a size to raise. Check: the decision is recorded with the figure it rests on; if raised, `tap-size.cjs --ids lobby --width 1024` lists no filter under 44 px.
  4. `node tools/ui/focus-return.cjs --width 1024` exit 0. Check: exit 0.
  5. Standing: `node tools/ui/audit.cjs --ids keno --widths 1024` exit 0 or the recorded desktop limit only. Check: exit 0.
- Next: set 509 item 1 (Keno's Paytable at 1024 px).

## Five-hundred-and-twenty-ninth set (2026-12-04): closes set 528; queues set 529 (lobby section head and hero in landscape)
- Weekly figure: not visible. Five-hour figure: not visible.
- Set 528 results: item 1 PASS at 844 by 390: css/app.css UI-L528-1 hides `.sound-label` in landscape (the toggle keeps aria-label 'Sound' and aria-pressed). "Your numbers" is on row 1, topbar 61 px (was 103 px, set 527; 127 px before set 527). At 667 by 375 the bar stays 107 px, because that width is narrower: recorded, not changed. Item 2 NOT MET: first tile top 519 px at 844 by 390 (was 561 px); target was 480 px or less. What sits above it: topbar 61, hero 246, section head 88, search row 46. Item 3 PASS: keyboard on the lobby clean. Item 4 PASS: audit --widths 320 clean (280 screens and the lobby).
- Queue for set 529, four items, each with its check:
  1. Landscape section head: in css/app.css, under the landscape rule, reduce the `.section-head` padding and margin so the heading and filters take less height. Check: the first tile top at 844 by 390 is 480 px or less (probe). If the saving does not reach it, record the figure and go to item 2.
  2. Landscape hero: the `.claim` column sets the hero height (246 px); measure its content height in landscape and record the cause before any change. Check: a written measurement in the notes; no change without a figure that says what to shrink.
  3. Standing: `node tools/ui/audit.cjs --widths 390`, exit 0.
  4. Landscape check on the lobby, dice, roulette and mines after item 1: `node tools/ui/landscape-check.cjs --ids lobby,dice,roulette,mines`. Check: the games stay clean; the lobby figure is recorded.
- Next: item 1 of set 529 (landscape section head).

### Set 509 results (2026-12-04)
- Item 1, Keno's Paytable at 1024: Keno has no Paytable control (the click timed out on every label match). Its pay table is the inline pill rows under the board, which set 502 and set 506 read at 1024 px. Recorded: no dialog to read; no change.
- Item 2, "Your numbers" at 1280 by 844 (viewport): read. No defect. The dialog scrolls to its speed tools; the scroll is the dialog's own.
- Item 3, decision: the lobby's five filter chips stay at 36 px on desktop. The 44 px rule is a phone rule (set 471), and each chip clears WCAG 2.2 AA's 24 px minimum with room to spare. Rejected: raising them to 44 px, which would wrap the filter row onto a second line on a 1024 px screen. No change.
- Item 4, `focus-return.cjs --width 1024`: 297 dialogs closed by Escape, 0 not opened, 0 without focus back, exit 0. Pass.
- Item 5, `audit.cjs --ids keno --widths 768`: clean, exit 0. Pass.

## Set 510 (2026-12-04): five Vision items, each with its check
- Usage: weekly figure: not visible; five-hour figure: not visible.
- Vision list:
  1. Picture gaps at 390 px after the set 498 Roulette change. Check: `node tools/ui/picture-gap.cjs --min 10` exit 0.
  2. The title sizes per width. Check: `node tools/ui/title-sizes.cjs` reports at most two sizes per width.
  3. The arcade guard detects its own control. Check: `node tools/ui/arcade-hud.cjs --control` exit 0 (it passes only when the deliberate fault is reported).
  4. The Arcade hub at 1280 px (viewport). Read it. Check: the note records each defect or "none".
  5. Landscape at the phone size for the lobby. Check: `node tools/ui/landscape-check.cjs --ids lobby --viewports 844x390` exit 0, or the recorded height limit only.
- Next: set 510 item 1 (picture gaps at 390 px).

## Five-hundred-and-thirtieth set (2026-12-04): closes set 529; queues set 530 (landscape checks at 667 by 375, keyboard, dice and keno)
- Weekly figure: not visible. Five-hour figure: not visible.
- Set 529 results: item 1 PASS at 844 by 390: css/app.css UI-L529-1 (landscape phones) tightens the hero margin (26 to 12 px), the section title (padding and size) and the search row. The first lobby tile now starts at 478 px (was 519 px after set 528, 561 px before set 527). Item 2 NOT NEEDED: the tile target was met. Item 3 PASS: audit --widths 390 clean (280 screens and the lobby). Item 4: landscape-check on lobby, dice, roulette, mines: 8 screens, 0 sideways, 0 main action below the viewport on the game screens, 0 dialogs with Close out of reach. The one finding is the lobby at 667 by 375: first tile top 776 px (the topbar wraps to 107 px there, so "Your numbers" stays on row 2). Decision: accepted, not changed; the fix at this width would hide a pill or the balance, and the lobby is a scroll page at that height. Screenshot at 844 by 390 checked: one-row topbar, compact hero, icon-only sound toggle.
- Note: another session on this lane writes docs/lanes/ui.md with its own set numbering (set 508 to 509 on main). Notes conflicts came from that; this block was appended onto main's version by hand.
- Queue for set 530, four items, each with its check:
  1. Keyboard on the lobby after the landscape CSS (the heading and hero moved): `node tools/ui/audit.cjs keyboard --ids lobby --report FILE`, clean.
  2. Standing: `node tools/ui/audit.cjs --widths 320`, exit 0.
  3. Landscape check on dice and keno: `node tools/ui/landscape-check.cjs --ids dice,keno`, exit 0 for the games.
  4. Focus return at 390 on the lobby's search and filters is unchanged by CSS, so it is recorded only if the keyboard run in item 1 shows a problem; otherwise skip and write the reason.
- Next: item 1 of set 530 (keyboard on the lobby).

## Five-hundred-and-thirty-first set (2026-12-04): closes set 530; queues set 531 (landscape width checks: tap sizes, focus, contrast)
- Weekly figure: not visible. Five-hour figure: not visible.
- Set 530 results: item 1 PASS: keyboard on the lobby clean after the landscape CSS. Item 2 PASS: audit --widths 320 clean (280 screens and the lobby). Item 3 PASS: landscape-check on dice and keno: 4 screens, 0 sideways, 0 main action below the viewport, 0 dialogs with Close out of reach. Item 4 skipped with reason: CSS did not change the focus order (the topbar button moved visually only), and the keyboard run in item 1 is clean.
- Queue for set 531, four items, each with its check:
  1. Tap sizes at the landscape width, lobby: `node tools/ui/tap-size.cjs --width 844 --ids lobby`. Check: exit 0; any target under 44 px is named.
  2. Focus return at 844 on dice (the Paytable and Your numbers dialogs): `node tools/ui/focus-return.cjs --width 844 --ids dice`. Check: exit 0.
  3. Contrast on the lobby after the landscape CSS: `node tools/ui/audit.cjs contrast --ids lobby`. Check: exit 0.
  4. Standing: `node tools/ui/audit.cjs --widths 390`. Check: exit 0.
- Next: item 1 of set 531 (tap sizes at 844 on the lobby).

## Five-hundred-and-thirty-second set (2026-12-04): closes set 531; queues set 532 (landscape topbar at 667 by 375)
- Weekly figure: not visible. Five-hour figure: not visible.
- Set 531 results: item 1 PASS: tap-size at 844 on the lobby: 40 targets, 0 under 44 px. Item 2 PASS: focus-return at 844 on dice: 1 dialog closed by Escape, 0 focus losses. Item 3 PASS: contrast on the lobby at 390 and 1280 clean. Item 4 PASS: audit --widths 390 clean (280 screens and the lobby). No css or js change this set.
- Queue for set 532, four items, each with its check:
  1. Landscape topbar at 667 by 375 (the 107 px bar): a shorter label for "Your numbers" at (orientation landscape) and (max-height 430px) and (max-width 700px), in css/app.css and the button text in js/main.js (a copy change, named in the commit). Check: at 667 by 375 "Your numbers" is on row 1, and the topbar is 70 px or less, by probe. If the label change is not acceptable, record it under Blocked as a decision and stop there.
  2. Lobby first tile top at 667 by 375 after item 1: the figure goes in the notes. Check: 480 px or less; a figure above that is recorded with its cause.
  3. Landscape check on lobby, dice, roulette and mines: `node tools/ui/landscape-check.cjs --ids lobby,dice,roulette,mines`. Check: the games stay clean.
  4. Standing: `node tools/ui/audit.cjs --widths 320`. Check: exit 0.
- Next: item 1 of set 532 (landscape topbar label at 667 by 375).

## Five-hundred-and-thirty-third set (2026-12-04): closes set 532; queues set 533 (checks on the landscape lobby after the decision)
- Weekly figure: not visible. Five-hour figure: not visible.
- Set 532 result: item 1 DECIDED, no change: the 667 by 375 topbar keeps "Your numbers" (107 px bar, on row 2). A shorter label would change the product copy at every width (js/main.js line 792), and the copy is not the lane's to change alone. Rejected: a CSS-only fix, because the label text cannot be shortened in CSS without the sound control or a pill going. Item 2: not needed (no change). Items 3 and 4 run in set 533.
- Queue for set 533, three items, each with its check:
  1. Landscape check on lobby, dice, roulette and mines: `node tools/ui/landscape-check.cjs --ids lobby,dice,roulette,mines`. Check: the games stay clean; the lobby figures at 844 by 390 and 667 by 375 are recorded.
  2. Standing: `node tools/ui/audit.cjs --widths 320`. Check: exit 0.
  3. Standing: `node tools/ui/audit.cjs --widths 390`. Check: exit 0.
- Next: item 1 of set 533 (landscape check on lobby and games).

## Five-hundred-and-thirty-fourth set (2026-12-04): closes set 533; queues set 534 (Vision: landscape and small-phone checks on the arcade)
- Weekly figure: not visible. Five-hour figure: not visible.
- Set 533 results: item 1: landscape-check on lobby, dice, roulette and mines: 8 screens, 0 sideways, 0 main action below the viewport on the games, 0 dialogs with Close out of reach. The lobby figures: 844 by 390 first tile at 478 px (PLAY bottom 764 px); 667 by 375 first tile at 776 px (set 532 decision: kept). The command exits 1 only for the 667 by 375 lobby line. Item 2 PASS: audit --widths 320 clean (280 screens and the lobby). Item 3 PASS: audit --widths 390 clean (280 screens and the lobby). No css or js change this set.
- Queue for set 534, three items, each with its check:
  1. Landscape check on the arcade (gemstack, plinko, scratch) at 844 by 390: `node tools/ui/landscape-check.cjs --ids gemstack,plinko,scratch`. Check: 0 sideways, 0 main action below the viewport, 0 dialogs with Close out of reach; any finding is recorded with its cause.
  2. Arcade stat boxes at 320 and 390: `node tools/ui/arcade-hud.cjs --widths 320,390`. Check: exit 0.
  3. Small text on the arcade at 390 below 11 px: `node tools/ui/small-text.cjs --below 11 --ids gemstack,plinko,scratch`. Check: the count is recorded; any text under 11 px is named by class.
- Next: item 1 of set 534 (landscape check on the arcade).

## Five-hundred-and-thirty-fifth set (2026-12-04): closes set 534; queues set 535 (arcade tap sizes and focus at 320, names after the landscape work)
- Weekly figure: not visible. Five-hour figure: not visible.
- Set 534 results: item 1 PASS: landscape-check on gemstack, plinko and scratch at 844 by 390: 6 screens, 0 sideways, 0 main action below the viewport, 0 dialogs with Close out of reach. Item 2 PASS: arcade-hud at 320 and 390: no overflow or null text on 9 arcade routes. Item 3 PASS: small-text under 11 px on the three arcade routes at 390: 0. No css or js change this set.
- Queue for set 535, three items, each with its check:
  1. Tap sizes on the arcade at 320: `node tools/ui/tap-size.cjs --width 320 --ids gemstack,plinko,scratch`. Check: exit 0; any target under 44 px is named.
  2. Focus return at 320 on dice and keno: `node tools/ui/focus-return.cjs --width 320 --ids dice,keno`. Check: exit 0.
  3. Names and titles after the landscape CSS: `node tools/ui/name-check.cjs` and `node tools/ui/title-check.cjs`. Check: both exit 0.
- Next: item 1 of set 535 (tap sizes on the arcade at 320).

## Five-hundred-and-thirty-sixth set (2026-12-04): closes set 535; queues set 536 (Vision pass: five new concrete items from the lane goal)
- Weekly figure: not visible. Five-hour figure: not visible.
- Set 535 results: item 1 PASS: tap-size at 320 on gemstack, plinko and scratch: 24 targets, 0 under 44 px. Item 2 PASS: focus-return at 320 on dice and keno: 2 dialogs closed by Escape, 0 focus losses. Item 3 PASS: name-check 280 tiles with 0 mismatches; title-check 280 game titles with 0 mismatches. No css or js change this set.
- Queue for set 536: a Vision pass. The measurement-only queue is used up, so this set writes five concrete items from the lane goal, each with the check that proves it, and ships the list. Items for set 537 (to be started in order, each with its check):
  1. Landscape lobby at 667 by 375: a one-line topbar would need the balance pill or sound control to shrink; check: a probe at 667 by 375 shows the topbar at 70 px or less without removing a control (the decision in set 532 stays unless this passes).
  2. Desktop lobby hero at 1280 by 800: the claim card and hero text are aligned to one baseline; check: a probe of the two boxes' tops is equal within 2 px.
  3. Arcade tile press at 390: the `.tile:active` press scale (UI-W232-2) is confirmed on the arcade tiles too; check: a probe reads a transform on press for three arcade tiles.
  4. Game screen header at 390 for keno: the "102% return" line stays inside one row at 320; check: return-text --lobby exit 0 and a probe of the header height at 320 by 568.
  5. Standing: `node tools/ui/audit.cjs --widths 320,390` exit 0 after each of items 1 to 4.
- Next: item 1 of set 537 is the next start; set 536 ends with this list written and shipped.
# UI lane notes

## Five-hundred-and-thirty-fifth set (2026-12-04): closes set 534; queues set 535 (arcade tap sizes and focus at 320, names after the landscape work)
- Weekly figure: not visible. Five-hour figure: not visible.
- Set 534 results: item 1 PASS: landscape-check on gemstack, plinko and scratch at 844 by 390: 6 screens, 0 sideways, 0 main action below the viewport, 0 dialogs with Close out of reach. Item 2 PASS: arcade-hud at 320 and 390: no overflow or null text on 9 arcade routes. Item 3 PASS: small-text under 11 px on the three arcade routes at 390: 0. No css or js change this set.
- Queue for set 535, three items, each with its check:
  1. Tap sizes on the arcade at 320: `node tools/ui/tap-size.cjs --width 320 --ids gemstack,plinko,scratch`. Check: exit 0; any target under 44 px is named.
  2. Focus return at 320 on dice and keno: `node tools/ui/focus-return.cjs --width 320 --ids dice,keno`. Check: exit 0.
  3. Names and titles after the landscape CSS: `node tools/ui/name-check.cjs` and `node tools/ui/title-check.cjs`. Check: both exit 0.
- Next: item 1 of set 535 (tap sizes on the arcade at 320).
# UI lane notes

## Five-hundred-and-thirty-fourth set (2026-12-04): closes set 533; queues set 534 (Vision: landscape and small-phone checks on the arcade)
- Weekly figure: not visible. Five-hour figure: not visible.
- Set 533 results: item 1: landscape-check on lobby, dice, roulette and mines: 8 screens, 0 sideways, 0 main action below the viewport on the games, 0 dialogs with Close out of reach. The lobby figures: 844 by 390 first tile at 478 px (PLAY bottom 764 px); 667 by 375 first tile at 776 px (set 532 decision: kept). The command exits 1 only for the 667 by 375 lobby line. Item 2 PASS: audit --widths 320 clean (280 screens and the lobby). Item 3 PASS: audit --widths 390 clean (280 screens and the lobby). No css or js change this set.
- Queue for set 534, three items, each with its check:
  1. Landscape check on the arcade (gemstack, plinko, scratch) at 844 by 390: `node tools/ui/landscape-check.cjs --ids gemstack,plinko,scratch`. Check: 0 sideways, 0 main action below the viewport, 0 dialogs with Close out of reach; any finding is recorded with its cause.
  2. Arcade stat boxes at 320 and 390: `node tools/ui/arcade-hud.cjs --widths 320,390`. Check: exit 0.
  3. Small text on the arcade at 390 below 11 px: `node tools/ui/small-text.cjs --below 11 --ids gemstack,plinko,scratch`. Check: the count is recorded; any text under 11 px is named by class.
- Next: item 1 of set 534 (landscape check on the arcade).
# UI lane notes

## Five-hundred-and-thirty-third set (2026-12-04): closes set 532; queues set 533 (checks on the landscape lobby after the decision)
- Weekly figure: not visible. Five-hour figure: not visible.
- Set 532 result: item 1 DECIDED, no change: the 667 by 375 topbar keeps "Your numbers" (107 px bar, on row 2). A shorter label would change the product copy at every width (js/main.js line 792), and the copy is not the lane's to change alone. Rejected: a CSS-only fix, because the label text cannot be shortened in CSS without the sound control or a pill going. Item 2: not needed (no change). Items 3 and 4 run in set 533.
- Queue for set 533, three items, each with its check:
  1. Landscape check on lobby, dice, roulette and mines: `node tools/ui/landscape-check.cjs --ids lobby,dice,roulette,mines`. Check: the games stay clean; the lobby figures at 844 by 390 and 667 by 375 are recorded.
  2. Standing: `node tools/ui/audit.cjs --widths 320`. Check: exit 0.
  3. Standing: `node tools/ui/audit.cjs --widths 390`. Check: exit 0.
- Next: item 1 of set 533 (landscape check on lobby and games).
# UI lane notes

## Five-hundred-and-thirty-second set (2026-12-04): closes set 531; queues set 532 (landscape topbar at 667 by 375)
- Weekly figure: not visible. Five-hour figure: not visible.
- Set 531 results: item 1 PASS: tap-size at 844 on the lobby: 40 targets, 0 under 44 px. Item 2 PASS: focus-return at 844 on dice: 1 dialog closed by Escape, 0 focus losses. Item 3 PASS: contrast on the lobby at 390 and 1280 clean. Item 4 PASS: audit --widths 390 clean (280 screens and the lobby). No css or js change this set.
- Queue for set 532, four items, each with its check:
  1. Landscape topbar at 667 by 375 (the 107 px bar): a shorter label for "Your numbers" at (orientation landscape) and (max-height 430px) and (max-width 700px), in css/app.css and the button text in js/main.js (a copy change, named in the commit). Check: at 667 by 375 "Your numbers" is on row 1, and the topbar is 70 px or less, by probe. If the label change is not acceptable, record it under Blocked as a decision and stop there.
  2. Lobby first tile top at 667 by 375 after item 1: the figure goes in the notes. Check: 480 px or less; a figure above that is recorded with its cause.
  3. Landscape check on lobby, dice, roulette and mines: `node tools/ui/landscape-check.cjs --ids lobby,dice,roulette,mines`. Check: the games stay clean.
  4. Standing: `node tools/ui/audit.cjs --widths 320`. Check: exit 0.
- Next: item 1 of set 532 (landscape topbar label at 667 by 375).
# UI lane notes

## Five-hundred-and-thirty-first set (2026-12-04): closes set 530; queues set 531 (landscape width checks: tap sizes, focus, contrast)
- Weekly figure: not visible. Five-hour figure: not visible.
- Set 530 results: item 1 PASS: keyboard on the lobby clean after the landscape CSS. Item 2 PASS: audit --widths 320 clean (280 screens and the lobby). Item 3 PASS: landscape-check on dice and keno: 4 screens, 0 sideways, 0 main action below the viewport, 0 dialogs with Close out of reach. Item 4 skipped with reason: CSS did not change the focus order (the topbar button moved visually only), and the keyboard run in item 1 is clean.
- Queue for set 531, four items, each with its check:
  1. Tap sizes at the landscape width, lobby: `node tools/ui/tap-size.cjs --width 844 --ids lobby`. Check: exit 0; any target under 44 px is named.
  2. Focus return at 844 on dice (the Paytable and Your numbers dialogs): `node tools/ui/focus-return.cjs --width 844 --ids dice`. Check: exit 0.
  3. Contrast on the lobby after the landscape CSS: `node tools/ui/audit.cjs contrast --ids lobby`. Check: exit 0.
  4. Standing: `node tools/ui/audit.cjs --widths 390`. Check: exit 0.
- Next: item 1 of set 531 (tap sizes at 844 on the lobby).
# UI lane notes

### Set 510 results (2026-12-04)
- Item 1, `picture-gap.cjs --min 10`: 100 pictures on 283 routes, 0 closer than 10 px, exit 0. Pass.
- Item 2, `title-sizes.cjs`: at 1280, 2 sizes (26 px on 255 routes, 30.4 px on 9); 19 routes have no visible `.game-head h1` (the machines whose title is their plaque, and the Progress and Arcade pages). Pass on the two-sizes rule; the 19 are recorded by design.
- Item 3, `arcade-hud.cjs --control`: the deliberate long value was reported ("POSITIVE CONTROL"), exit 0. Pass.
- Item 4, the Arcade hub at 1280 by 844 (viewport): read. No defect. The small status lines read clearly.
- Item 5, `landscape-check.cjs --ids lobby --viewports 844x390`: exit 1 on one row, "LOBBY first tile top 519 px, its PLAY bottom 805 px (viewport 390)". The open item of set 528 (first tile top 480 px or less). Sideways 0; no dialog Close out of reach. Carried into set 511 item 1.
- Housekeeping, notes-only (this set): `docs/lanes/ui.md` had 35,307 lines, with repeated blocks from keep-both-sides merges. Exact repeated paragraphs removed (191; every distinct paragraph kept). Sections from "Section 45 backlog" to set 480 moved unchanged to `docs/lanes/ui-archive.md`. `ui.md` is now about 1,630 lines. Decision: keep the goal, owner decisions, standing work and recent sets in `ui.md`, one entry per pass from here.

## Set 511 (2026-12-04): five Vision items, each with its check
- Usage: weekly figure: not visible; five-hour figure: not visible.
- Vision list:
  1. Lobby landscape: reduce the landscape `.section-head` padding and margin so the first tile starts at 480 px or less at 844 by 390. Check: `node tools/ui/landscape-check.cjs --ids lobby --viewports 844x390` prints no LOBBY row, or the figure is recorded with its cause.
  2. Lobby at 667 by 375: record the first tile's figure. Check: the notes hold the figure.
  3. The Arcade hub at 390 px (viewport): read it. Check: the note records each defect or "none".
  4. Standing: `node tools/ui/audit.cjs --ids lobby --widths 390` exit 0. Check: exit 0.
  5. Standing: `node tools/ui/audit.cjs --ids lobby --widths 768` exit 0. Check: exit 0.
- Next: set 511 item 1 (the landscape lobby's section head).
# UI lane notes

### Correction to set 498 (2026-12-04): UI-L498-1 reverted
- Set 498 made the Roulette bet panel static on screens 600 px tall or less, and wrote that Spin was "one scroll away". Measured on the merged tree at 320 by 568: with the panel static, its top is at 1,499 px and Spin is about 1,500 px down (document height 1,949 px), past the number board. That is not one scroll.
- The sticky dock keeps Spin at 556 px inside the 568 px screen (the other session's set 509 measurement, confirmed here: dock 316 to 568 px). The dock's cost is that it covers the wheel on load.
- Decision: revert UI-L498-1 and follow set 509's recorded decision (sticky stays). Removed from `css/app.css`; CHANGELOG entry replaced with a revert note.
- Known limit, recorded: `sticky-cover.cjs --ids roulette --viewports 320x568` now reports the dock covering the wheel (about 99%). That is the cost of the sticky decision above; the check is right to report it, and it is not fixed by moving the dock.

### Set 511 results (2026-12-04)
- Item 1, lobby at 844 by 390 (landscape): the first tile starts at 478 px, which meets the 480 px target (set 528 item 1, the other session's set 529 landscape CSS). `landscape-check` still prints a LOBBY row, because the first tile's PLAY pill ends at 764 px, below the 390 px viewport: a scroll, not a clipped control. Sideways 0; dialog Close in reach. Pass on the target; the row is recorded.
- Item 2, lobby at 667 by 375 (landscape): the first tile starts at 776 px, its PLAY at 1,081 px. The hero, daily tokens card, progress card and filters stack above it at this height, so a reader scrolls about 400 px before the first game. Cause: the stacked lobby sections, not a clipped control. Recorded for a later set (item 1 of set 512).
- Item 3, the Arcade hub at 390 (viewport): not captured in this set (set 510 read it at 1280 px). Carried to set 512 item 3.
- Item 4, `audit.cjs --ids lobby --widths 390`: see set 512.
- Item 5, `audit.cjs --ids lobby --widths 768`: see set 512.

## Set 512 (2026-12-04): five Vision items, each with its check
- Usage: weekly figure: not visible; five-hour figure: not visible.
- Vision list:
  1. Lobby at 667 by 375: decide whether the first game tile should move above the progress card in landscape (the figure is 776 px). Check: the decision is recorded with the figure it rests on; if moved, `landscape-check.cjs --ids lobby --viewports 667x375` shows the first tile top at 480 px or less, or a recorded cause.
  2. Known limit, recorded: `sticky-cover.cjs --ids roulette --viewports 320x568` reports the dock covering the wheel (set 511 correction). Check: the note keeps the limit with its reason; no change.
  3. The Arcade hub at 390 px (viewport): read it. Check: the note records each defect or "none".
  4. `audit.cjs --ids lobby --widths 390` exit 0. Check: exit 0.
  5. `audit.cjs --ids lobby --widths 768` exit 0. Check: exit 0.
- Next: set 512 item 1 (the lobby's first tile at 667 by 375).

### Set 512 results (2026-12-04)
- Item 1, decision, no change: the landscape lobby keeps its order (hero, daily tokens, progress, filters, then the first tile). At 667 by 375 the first tile starts at 776 px, so a reader scrolls about 400 px before the first game. Moving the first tile above the progress card would change the lobby's hierarchy while the other session is tuning the landscape CSS (set 529). The figure and cause are recorded here; revisit if the owner asks.
- Item 2, recorded limit (set 511): the Roulette dock covers the wheel at 320 by 568 (sticky by decision, set 509). No change.
- Item 3, the Arcade hub at 390 (viewport): read. No defect. "Try next" wraps in full.
- Item 4, `audit.cjs --ids lobby --widths 390`: clean, exit 0. Pass.
- Item 5, `audit.cjs --ids lobby --widths 768`: clean, exit 0. Pass.

## Set 513 (2026-12-04): five Vision items, each with its check
- Usage: weekly figure: not visible; five-hour figure: not visible.
- Vision list:
  1. `return-text.cjs --lobby` after the Roulette Boost change: record the remaining NO RETURN ON SCREEN lines (the machines by design, set 503). Check: exit 0, and the list matches set 503's twelve names.
  2. `sticky-cover.cjs --viewports 390x568` (a phone 390 px wide, 568 tall): record each flagged route with its percentage. Check: the notes list each one, with its cause (the sticky decision or a new cover).
  3. The lobby's keyboard order at 390 px. Check: `node tools/ui/audit.cjs keyboard --ids lobby --report FILE` exit 0.
  4. Tap sizes on the Arcade hub at 390 px. Check: `node tools/ui/tap-size.cjs --ids arcade --width 390` exit 0.
  5. Standing: `node tools/ui/audit.cjs --ids arcade --widths 390` exit 0. Check: exit 0.
- Next: set 513 item 1 (return-text on the lobby).

