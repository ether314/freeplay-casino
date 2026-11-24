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

## Standing work (take the first item that is not blocked; add new items as they turn up)

1. **Audit after every merge that touches `css/`, `js/games/` or `js/lobby.js`:** `node tools/ui/audit.cjs`. Fix every
   finding in `css/app.css` with a more specific selector (or `!important` where a game sets inline sizes). Never edit a
   game's file for layout.
2. **Screenshot review loop:** `node tools/ui/audit.cjs shots --after <cursor> --count 6 --out <scratchpad>`. Look at
   each image at phone and desktop width, fix what looks wrong (clipping, cramped text, low contrast, awkward spacing),
   then move the cursor below. A full lap over every game is one pass.
3. **Lobby and hero polish:** lighting, spacing and typography on desktop and phone, judged from screenshots.

## Section 45 backlog, 2026-11-23 (each item names its check)

1. **Review lap 46 after the cursor.** DONE 2026-11-24 (tailsevenboost, oddtotalboost, mixedcoinsboost, headshighboost, doublesboost, suithuntboost; 390 and 1280 px): clean. The review cursor is `suithuntboost`. Check, as written: `shots --after fourfacesboost --count 6`; the cursor is the last game covered.
2. **Full audit at 390 px after the face-tab gap.** DONE 2026-11-24: `all --widths 390` is clean (layout 256 screens, contrast 258, keyboard 257; exit 0).
3. **Picture spacing across the dice and coin games.** DONE 2026-11-24: `node tools/ui/picture-gap.cjs` (committed with this section) measures the gap above and below the picture on every route that has one: 100 pictures at 390 px, none closer than 10 px to a neighbour. Above a picture: 10 px under the face-tab row (facepick, fivefaces, fourfaces, threefaces, twofaces and their boosts), 12 px under the game header (84 routes), 14 px under the dp-faces and rps-hands rows (doublepick, triplepick, rps and their boosts). Below: 10 px in most games; 18 px where a picture sits above a picks row (chuckaluck, sixsymbols, twodice and their boosts). Decision: the check is a minimum of 10 px, and the extra 2 to 8 px are the header and row spacing that the other screens share, so no CSS changed. Rejected: forcing exactly 10 px above every picture, which would move 79 screens for 2 px. A positive control (`--min 11`) fails with 95 pictures and exits 1.

Review cursor: justonebig (moved by section 61 item 2; the section 45 cursor was `suithuntboost`)

## Section 46 backlog (2026-11-24: the phone lap from `suithuntboost`, the desktop lap after it, and the picture-gap check in the docs; take them in order)

1. **Review lap at 390 px from `suithuntboost`.** DONE 2026-11-24 (aceorkingboost, anypairboost, fivefacesboost, headsredboost, justonebigboost, topcardboost): clean apart from the phone gutter, which is section 47. The Top Card Boost message runs from 15 px to 375 px on a 390 px screen, and the whole game column sits 12 px from each edge. The review cursor moved to `fivefacesboost`. Check, as written: `shots --after suithuntboost --count 6 --widths 390 --out <scratchpad>/lap47`; each first screen looked at; any clipped control, misplaced button, lone item in a row, lone-word plaque or currency wording fixed with a measurement or recorded here. The review cursor moves to the last screen looked at.
2. **Review lap at 1280 px from the cursor item 1 leaves.** DONE 2026-11-24 (acehuntboost, bothhighboost, bothlowboost, eitherbigboost, hightotalboost, nosixboost): clean; every stage is centred and every screen fits. The review cursor is `eitherbigboost`. Check, as written: the same six routes at desktop width (`shots --after fivefacesboost --count 6 --out <scratchpad>/lap47d`), and any stage that looks off-centre measured with `node tools/ui/audit.cjs centre --report FILE` before a rule is written.
3. **Name the picture-gap check where the other audit modes are listed.** DONE 2026-11-24: `docs/lanes/README.md` lists `node tools/ui/picture-gap.cjs` in the layout-audit section after `keyboard`. The tool stays outside `all`: it is a measurement, not a finding list, and `all` already takes eight minutes.

## Section 47 backlog (2026-11-24: the phone gutter goes to 16 px, the goal's figure; take them in order)

1. **The phone gutter: 16 px, not 12 px.** DONE 2026-11-24 (`css/app.css`, `clamp(16px, 3vw, 28px)` on `.topbar` and `.view`). Found in lap 47: at 390 px the game column, the lobby hero and the top bar all sit 12 px from each edge (`padding: 10px clamp(12px, 3vw, 28px)` on `.topbar` and `padding: 22px clamp(12px, 3vw, 28px) 30px` on `.view`, both in `css/app.css`); the footer alone has 16 px. The lane goal says 16 px. REVIEW.md gives no figure. Decision: the floor goes to 16 px (`clamp(16px, 3vw, 28px)` on both), so every width from 533 px up is unchanged (3vw reaches 16 px there) and the desktop columns keep their 28 px. Rejected: keeping 12 px because it is the same on every screen, since the goal states the figure. Measured: the game column is 16 px from each edge at 320, 390, 480 and 533 px; 23 px at 768 px; 138 px at 1280 px (the 1060 px column is centred). No screen scrolls sideways at any of these widths.
2. **Layout audit after the gutter change.** DONE 2026-11-24: clean (256 game screens and the lobby at 320 and 390 px; exit 0). The top bar at 320 px fits on one row (crown, balance, sound, menu), read from a screenshot. Check, as written: `node tools/ui/audit.cjs --widths 320,390` exits 0 (layout: sideways scroll, tap targets, clipped dialogs); the top bar at 320 px keeps its balance, session, sound and menu buttons on one row (one screenshot, read by eye). Run in the foreground if it fits in ten minutes, otherwise in the background with `--report`.
3. **Changelog and notes.** DONE 2026-11-24: the UI entry "the phone gutter is 16px" is at the top of the UI lane in `CHANGELOG.md`. Check, as written: `CHANGELOG.md` has a UI line for the gutter under the UI heading; `grep -n "gutter" CHANGELOG.md` finds it; the log line says the audit exit code.


## Section 48 backlog (2026-11-24: the review laps from `eitherbigboost`, and a full audit after the gutter change; take them in order)

1. **Review lap at 390 px from `eitherbigboost`.** DONE 2026-11-24 (doublepick, doublepickboost, pickrank, pickrankboost, triplepick, triplepickboost): clean, no fix. The review cursor is `pickrankboost`. Check, as written: `shots --after eitherbigboost --count 6 --widths 390 --out <scratchpad>/lap48`; each first screen looked at; any clipped control, misplaced button, lone item in a row, lone-word plaque or currency wording fixed with a measurement or recorded here. The review cursor moves to the last screen looked at (the printed next cursor).
2. **Review lap at 1280 px from the cursor item 1 leaves.** DONE 2026-11-24 (pickcolor, pickcolorboost, picksuit, picksuitboost, rps, rpsboost): clean, no fix; every stage is centred. The review cursor is `rpsboost`. Check, as written: the same six routes at desktop width (`shots --after <cursor> --count 6 --out <scratchpad>/lap48d`), and any stage that looks off-centre measured with `node tools/ui/audit.cjs centre --report FILE` before a rule is written.
3. **Full audit after the gutter change.** DONE 2026-11-24: `all` run in the background (about ten minutes): `ALL: clean (layout 256 screens, contrast 516 screens, keyboard 257 screens)`, exit 0. Contrast counts the screens at both 390 and 1280 px. It ran before the gutter check below was added to the layout pass. Check, as written: `node tools/ui/audit.cjs all --report FILE` run in the foreground with a Bash timeout of 600000 ms (it takes about eight minutes, so it fits; `--report FILE` keeps the result) reports `ALL: clean` with its counts (layout, contrast, keyboard). Record the counts and the exit code in the log.

## Section 49 backlog (2026-11-24: the review laps from `rpsboost`, and a gutter check in the layout audit so a 12 px edge cannot come back; take them in order)

1. **Review lap at 390 px from `rpsboost`.** DONE 2026-11-24 (firsttail, firsttailboost, plus3, plus3boost, threecolor, threecolorboost): one fault family, fixed. The odds rows (`.ck-pays`) left a lone pill on the last row: First Tail had rows of 3, 2, 1, and 21 Plus Three Boost had 2, 3, 1. A scan of all 256 routes at 390 px found the same shape in about thirty more games and their boosts. Fixed in `css/app.css`: at 480 px and below, a `.ck-pays` with three or more pills is two columns of pills sized to their labels, centred, and an odd last pill spans both columns. Two-pill boxes keep their stacked look. Measured after: every pill inside the 16px gutter; the layout audit clean at 320 and 390 px. The scan's count of rows with a lone last pill fell from 30 to 7, and those 7 are a measurement artifact (the pills in a row are centred vertically, so pills of different heights read as different rows). Checked on screen: Red Dog, Crown Wild Triple, Star Double and Longest Run read as balanced pairs. The review cursor is `firsttailboost`. Check, as written: `shots --after rpsboost --count 6 --widths 390 --out <scratchpad>/lap49`; each first screen looked at; any clipped control, misplaced button, lone item in a row, lone-word plaque or currency wording fixed with a measurement or recorded here. The review cursor moves to the printed next cursor.
2. **Review lap at 1280 px from the cursor item 1 leaves.** DONE 2026-11-24 (coinpattern, coinpatternboost, walk, walkboost, wheel, whack): clean; the pattern and step buttons are centred, and the wheel and the Whack-a-Gem intro fit. The review cursor is `whack`. Check, as written: the same six routes at desktop width (`shots --after <cursor> --count 6 --out <scratchpad>/lap49d`), and any stage that looks off-centre measured with `node tools/ui/audit.cjs centre --report FILE` before a rule is written.
3. **A gutter check in the layout audit.** DONE 2026-11-24 (taken before items 1 and 2: it changes the audit, not the screens). The `gutter` kind is in `tools/ui/audit.cjs`: the lobby hero and the game column must sit at least 16px from each edge at 533 px and below. Result: `--widths 320,390` clean on the tree (256 screens and the lobby, exit 0); the positive control, the 12px floor put back in a scratch copy, fails with 5 gutter findings and exit 1 (lobby at 320, 360 and 390; dice and topcardboost at 390). Check, as written: `node tools/ui/audit.cjs --widths 320,390` reports no gutter finding on the current tree, and a probe copy of the tree with the old 12 px floor (`clamp(12px, 3vw, 28px)` put back on `.topbar` and `.view`) reports a gutter finding and exits 1. The check measures the game column (or the lobby's hero) and fails when either sits less than 16 px from a viewport edge at 320 and 390 px.

## Section 50 backlog (2026-11-24: the review laps from `whack`, and a lone-pill check in the layout audit so the odds rows stay fixed; take them in order)

1. **Review lap at 390 px from `whack`.** DONE 2026-11-24 (catch, echo, lockpick, reaction, stack, strike): one fault family, fixed. The BEST tile of Gem Echo, Gem Pairs (`memory`) and High Striker (`strike`) wrapped "0 of 204" onto two lines, so that tile was twice as tall as the others. Fixed in `css/app.css`: at 480 px and below, `.mg-stat strong` stays on one line and scales with the width (`clamp(1rem, 5vw, 1.5rem)`: 19.5px at 390 px, 16px at 320 px; 22px would fit at 390 px but only just, so it was not used). A scan of all 256 routes at 390 and 320 px: no arcade stat value wraps or overflows. The layout audit at 320 and 390 px is clean (exit 0). Checked on screen: the three HUD tiles are level. Gem Catch, Quick Draw, Lockpick and Gem Echo leave the Time tile empty until play starts; that is the design, not a fault. The review cursor is `lockpick`. Check, as written: `shots --after whack --count 6 --widths 390 --out <scratchpad>/lap50`; each first screen looked at; any clipped control, misplaced button, lone item in a row (the odds rows included), lone-word plaque or currency wording fixed with a measurement or recorded here. The review cursor moves to the printed next cursor.
2. **Review lap at 1280 px from the cursor item 1 leaves.** DONE 2026-11-24 (blackjack, dig, gem3d, memory, slots, vaultrush): clean; the table, the picks and the reels fit, and the footer's link is clear (a feel-lane glow passes over it; not a layout fault). The review cursor is `blackjack`. Check, as written: the same six routes at desktop width (`shots --after <cursor> --count 6 --out <scratchpad>/lap50d`), and any stage that looks off-centre measured with `node tools/ui/audit.cjs centre --report FILE` before a rule is written.
3. **A lone-pill check in the layout audit.** DONE 2026-11-24: `tools/ui/audit.cjs` has a `widow` kind (an odds row with three or more pills, at 480 px and below, whose last row is one pill under rows of two or more; the odd last pill of a two-column box is exempt). The tree is clean at `--widths 320,390` (256 game screens and the lobby, exit 0). Positive control, the rule removed in a scratch copy: `firsttail` (rows 3,2,1), `plus3boost` (2,3,1) and `reddog` (2,3,1) are reported and the run exits 1. Check, as written: `node tools/ui/audit.cjs --widths 320,390` reports no `widow` finding on the current tree; a probe copy with the 480 px `.ck-pays` rule removed (a scratch copy, as for the gutter probe) reports the odds rows of First Tail and 21 Plus Three Boost and exits 1. The check groups the pills of a `.ck-pays` row by vertical overlap, not by their `top` (pills of different heights in one row are centred, so their tops differ), and it does not count the odd last pill of a two-column box, which is the rule's own spanning pill, as a widow.

## Section 51 backlog (2026-11-24: the review laps from `blackjack`, and a stat-value check in the layout audit so the BEST tile cannot wrap again; take them in order)

1. **Review lap at 390 px from `blackjack`.** DONE 2026-11-24 (crash, crashboost, dice, roulette, rouletteboost, slotsboost): one fault, fixed. Dice Roll's readout (`.dice-readout`, two columns at 560 px and below) left Profit on win alone on the last row. The odd tile spans both columns (`css/app.css`, at 560 px and below); measured at 320, 390 and 560 px: two rows, the third tile 16px from each edge. Layout audit at 320 and 390 px clean (exit 0). Checked by eye: Crash's auto cash-out chips split 3 and 2 and read as balanced; the roulette wheels and the slot screen fit. The review cursor moved to `slotsboost` as printed. Check, as written: `shots --after blackjack --count 6 --widths 390 --out <scratchpad>/lap51`; each first screen looked at; any clipped control, misplaced button, lone item in a row (the odds rows are checked by the audit's `widow` kind now, but look anyway), lone-word plaque or currency wording fixed with a measurement or recorded here. The review cursor moves to the printed next cursor.
2. **Review lap at 1280 px from the cursor item 1 leaves.** DONE 2026-11-24 (envy, greed, pride, sloth, vaultboost, wrath): clean; the reels, titles and the Turbo and Auto spin buttons are centred. The review cursor is `sloth`. Check, as written: the same six routes at desktop width (`shots --after <cursor> --count 6 --out <scratchpad>/lap51d`), and any stage that looks off-centre measured with `node tools/ui/audit.cjs centre --report FILE` before a rule is written.
3. **A stat-value check in the layout audit.** DONE 2026-11-24: `tools/ui/audit.cjs` has a `stat` kind (an arcade stat value, `.mg-stat strong`, at 480 px and below, that is taller than 1.5 lines or wider than its tile). The tree is clean at `--widths 320,390` (256 game screens and the lobby, exit 0). Positive control, the stat rule removed in a scratch copy: `echo`, `memory` and `strike` report "0 of N" wrapping onto 2 lines and the run exits 1. Check, as written: `node tools/ui/audit.cjs --widths 320,390` reports no `stat` finding on the current tree (no `.mg-stat strong` value wraps onto a second line or overflows its tile); a scratch copy with the 480 px `.mg-stat strong` rule removed reports `echo`, `memory` and `strike` at 390 px and exits 1. The check compares each value's height with its line height (a value taller than 1.5 lines wraps) and its width with the tile's inner width.

## Section 52 backlog (2026-11-24: the review laps from `sloth`, and a full audit with the widow and stat checks in it; take them in order)

1. **Review lap at 390 px from `sloth`.** DONE 2026-11-24 (boostdice, coinflip, gemhd, girls, gluttony, lust): clean, no fix. Boost Dice's readout shows the spanned profit tile. The review cursor is `coinflip` as printed. Check, as written: `shots --after sloth --count 6 --widths 390 --out <scratchpad>/lap52`; each first screen looked at; any clipped control, misplaced button, lone item in a row, lone-word plaque or currency wording fixed with a measurement or recorded here. The review cursor moves to the printed next cursor.
2. **Review lap at 1280 px from the cursor item 1 leaves.** DONE 2026-11-24 (hilo, hiloboost, scratch, scratchboost, plinko, plinkoboost): clean; the tables, bins and grids are centred. The review cursor is `plinkoboost`. Check, as written: the same six routes at desktop width (`shots --after <cursor> --count 6 --out <scratchpad>/lap52d`), and any stage that looks off-centre measured with `node tools/ui/audit.cjs centre --report FILE` before a rule is written.
3. **A full audit with the new checks.** DONE 2026-11-24: `all` (in the background, about ten minutes) reports `ALL: clean (layout 256 screens, contrast 516 screens, keyboard 257 screens)`, exit 0. Contrast counts 390 and 1280 px. Check, as written: `node tools/ui/audit.cjs all --report FILE` run in the background (it takes more than eight minutes, so do not run it in the foreground with a ten-minute limit) reports `ALL: clean` with its counts. Start it with `--report`, and wait on the report file with a bounded loop that tests for the `DONE` line in that file, not on a process name (a `pgrep -f` pattern matches the waiting shell itself).

## Section 53 backlog (2026-11-24: the review laps from `plinkoboost`, and the two odds and stat scans in the band the phone rules do not reach, 481 to 768 px; take them in order)

1. **Review lap at 390 px from `plinkoboost`.** Check, as written: `shots --after plinkoboost --count 6 --widths 390 --out <scratchpad>/lap53`; each first screen looked at; any clipped control, misplaced button, lone item in a row, lone-word plaque or currency wording fixed with a measurement or recorded here. The review cursor moves to the printed next cursor.
2. **Review lap at 1280 px from the cursor item 1 leaves.** Check, as written: the same six routes at desktop width (`shots --after <cursor> --count 6 --out <scratchpad>/lap53d`), and any stage that looks off-centre measured with `node tools/ui/audit.cjs centre --report FILE` before a rule is written.
3. **The odds rows and the stat values between 481 and 768 px.** DONE 2026-11-24. The stat scan at 600 px: clean (0). The odds scan at 600 px: five rows left a lone pill (Five Card Deal, Twin Reels Boost, Cherry Scatter Boost, Longest Run and its boost); the two-column rule now applies up to 768 px (`css/app.css`), and the scan at 390, 600 and 768 px finds no widow in the band (the 390 entries are the known centring artifact, checked on screen). The audit's `widow` kind now runs up to 768 px; `--widths 600,768` is clean (256 game screens and the lobby each). The stat check stays at 480 px: the band's scan is clean. Check, as written: run the odds scan and the stat scan at 600 px across all routes (the scratch scripts used for sections 49 and 50, with `W=600`, or the audit's `--widths 600` once the checks cover it); a widow, a stat value that wraps, or a pill that leaves the gutter is fixed with a rule for the 481 to 768 px band, or recorded here as accepted with its reason.

## Section 54 backlog (2026-11-24: the review laps from `threecard`, and Keno's partial last row closed as a known limit; take them in order)

1. **Review lap at 390 px from `threecard`.** DONE 2026-11-24 (repeatroll, repeatrollboost, sicbo, sicboboost, threecardboost, topdie): clean, no fix. The Repeat Roll pays sit in balanced pairs, and the roll tiles pyramid as 5 and 2 by design. The review cursor is `topdie` as printed. Check, as written: `shots --after threecard --count 6 --widths 390 --out <scratchpad>/lap54`; each first screen looked at; any clipped control, misplaced button, lone item in a row (the audit's `widow` kind covers the odds rows), lone-word plaque or currency wording fixed with a measurement or recorded here. The review cursor moves to the printed next cursor.
2. **Review lap at 1280 px from the cursor item 1 leaves.** DONE 2026-11-24 (topdieboost, craps, crapsboost, gemstack, gembreaker, bingo): clean. Bingo's header looked off-centre; measured, it is not: the stat header, the caller row and the card share one centre line (640px at 1280, 512px at 1024, 195px at 390). The ball sits at the left of its row by design, with the call history to its right. The review cursor is `bingo`. Check, as written: the same six routes at desktop width (`shots --after <cursor> --count 6 --out <scratchpad>/lap54d`), and any stage that looks off-centre measured with `node tools/ui/audit.cjs centre --report FILE` before a rule is written.
3. **Keno's partial last row, closed.** DONE 2026-11-24: the Known limits line is in place; the layout audit at `--widths 320,390` is clean (256 game screens and the lobby, exit 0). Check, as written: `grep -n "Keno's last board row" docs/lanes/ui.md` finds the Known limits line; the Keno routes (`keno`, `kenoboost`) at 320 and 390 px are the only ones it names; the layout audit at `--widths 320,390` stays clean. Nothing is changed in the game or in the CSS.

## Section 55 backlog (2026-11-24: the review laps from `bingo`, and an empty Time tile in the arcade games shows a dash; take them in order)

1. **Review lap at 390 px from `bingo`.** DONE 2026-11-24 (coinpusher, gemswap, lottery, marbles, pachinko, penalty): two fixes. Lucky Numbers' six number slots sat five and one (`.lt-picks`), and Marble Race's five marbles sat four and one (`.mb-picks`). At 480 px and below they are grids: the numbers in two rows of three, the marbles in one row of five (44px, the audit's tap size), and three and two below 360 px. Measured at 320, 359, 360, 390, 600 and 1280 px. The printed cursor of this lap is `coinpusher`, where the 1280 px lap began. Check, as written: `shots --after bingo --count 6 --widths 390 --out <scratchpad>/lap55`; each first screen looked at; any clipped control, misplaced button, lone item in a row, lone-word plaque or currency wording fixed with a measurement or recorded here. The review cursor moves to the printed next cursor.
2. **Review lap at 1280 px from the cursor item 1 leaves.** DONE 2026-11-24 (fivecard, fivecardboost, pickbox, pickboxboost, triple, twodice): clean. The review cursor is `twodice`. Check, as written: the same six routes at desktop width (`shots --after <cursor> --count 6 --out <scratchpad>/lap55d`), and any stage that looks off-centre measured (the centre of the stage against the centre of the controls under it) before a rule is written.
3. **An empty Time tile shows a dash.** DONE 2026-11-24: `body .mg-stat strong.mg-time:empty::before { content: '\2013' }` in `css/app.css`. Gem Catch, Quick Draw (`reaction`) and Lockpick show the dash before Start; the three tiles are 60, 65 and 72px tall at 320, 390 and 1280 px (equal within each game); the layout audit at 320 and 390 px is clean. Before a game starts, the arcade frame's Time value is empty (`js/minigames/frame.js` sets it to ''), so the tile looks broken next to Score and Best, which show 0. Check, as written: a rule in `css/app.css`, `body .mg-time:empty::before { content: '–' }` (no game or features-lane file changes), shows a dash in the Time tile of Gem Catch, Quick Draw and Lockpick before Start, at 320, 390 and 1280 px; the tile's height matches its neighbours' (measured); the layout audit at `--widths 320,390` is clean. The Time value itself is unchanged once play starts.

## Section 56 backlog (2026-11-24: the review laps from `twodice`, and the pick rows added to the audit's widow check; take them in order)

1. **Review lap at 390 px from `twodice`.** DONE 2026-11-24 (lucky5, reddog, reddogboost, sixsymbols, sixsymbolsboost, tripleboost): clean, no fix. Red Dog's and Six Symbols' pays sit in balanced pairs, the symbol pickers are one row of six, and Triple Seven Boost's odd last pill is centred. The printed cursor is `sixsymbolsboost`. Check, as written: `shots --after twodice --count 6 --widths 390 --out <scratchpad>/lap56`; each first screen looked at; any clipped control, misplaced button, lone item in a row (the odds rows and the pick rows are checked by the audit's `widow` kind, but look anyway), lone-word plaque or currency wording fixed with a measurement or recorded here. The review cursor moves to the printed next cursor.
2. **Review lap at 1280 px from the cursor item 1 leaves.** DONE 2026-11-24 (twodiceboost, ladder, ladderboost, overunder, overunderboost, lucky5boost): clean; the ladder, reels, bet buttons and totals are centred. The review cursor is `lucky5boost` (last of the six in wrapped list order). Check, as written: the same six routes at desktop width (`shots --after <cursor> --count 6 --out <scratchpad>/lap56d`), and any stage that looks off-centre measured (the stage's centre against the controls under it) before a rule is written.
3. **The pick rows in the widow check.** DONE 2026-11-24: `widow` covers `.ck-pays`, `.lt-picks` and `.mb-picks`. The tree is clean at `--widths 320,390` (256 game screens and the lobby, exit 0). Positive control, the three pick-row grid rules removed in a scratch copy: `lottery` (5,1) and `marbles` (4,1) at 390 px are reported and the run exits 1. Check, as written: the audit's `widow` kind also looks at `.lt-picks` and `.mb-picks` (their picks are `.lt-pick` and `.mb-pick`). `node tools/ui/audit.cjs --widths 320,390` stays clean on the tree; a scratch copy with the 480 px pick-row grids removed reports `lottery` and `marbles` at 390 px and exits 1.

## Section 57 backlog (2026-11-24: the review laps from `lucky5boost`, and a contrast check after the new dash and pick grids; take them in order)

1. **Review lap at 390 px from `lucky5boost`.** DONE 2026-11-24 (coinstreak, coinstreakboost, samecolor, samecolorboost, sixcount, sixcountboost): clean, no fix. The printed cursor is `coinstreakboost`. Check, as written: `shots --after lucky5boost --count 6 --widths 390 --out <scratchpad>/lap57`; each first screen looked at; any clipped control, misplaced button, lone item in a row (the audit's `widow` kind covers the odds and pick rows, but look anyway), lone-word plaque or currency wording fixed with a measurement or recorded here. The review cursor moves to the printed next cursor.
2. **Review lap at 1280 px from the cursor item 1 leaves.** DONE 2026-11-24 (diceduel, diceduelboost, pickthree, pickthreeboost, doubles, acehunt): clean; Dice Duel's YOU and HOUSE labels and the Pick Three grids are centred. The review cursor is `acehunt` (last of the six in list order). Check, as written: the same six routes at desktop width (`shots --after <cursor> --count 6 --out <scratchpad>/lap57d`), and any stage that looks off-centre measured (the stage's centre against the controls under it) before a rule is written.
3. **Contrast after the dash and the pick grids.** DONE 2026-11-24: `contrast` is clean on 516 screens at 390 and 1280 px (exit 0), so the dash and the moved pick text pass. Check, as written: `node tools/ui/audit.cjs contrast --report FILE` run in the background (about four minutes; wait on the report file's `DONE` line with a bounded loop) reports no line for the arcade screens (`echo`, `lottery`, `marbles`, `reaction`, `catch`, `lockpick`), or any line it reports is fixed in `css/app.css` and the run is repeated.

## Section 58 backlog (2026-11-24: the review laps from `acehunt`, and the lobby read at desktop and phone widths; take them in order)

1. **Review lap at 390 px from `acehunt`.** DONE 2026-11-24 (bellbonus, rising, stardouble, stardoubleboost, suithunt, wildtriple): clean, no fix. Bell Bonus, Star Double and Crown Wild Triple show balanced pay pairs, and Suit Hunt's suit buttons are a 2×2 grid. The printed cursor is `rising`. Check, as written: `shots --after acehunt --count 6 --widths 390 --out <scratchpad>/lap58`; each first screen looked at; any clipped control, misplaced button, lone item in a row (the audit's `widow` kind covers the odds and pick rows, but look anyway), lone-word plaque or currency wording fixed with a measurement or recorded here. The review cursor moves to the printed next cursor.
2. **Review lap at 1280 px from the cursor item 1 leaves.** DONE 2026-11-24 (neighbour, risingboost, twin, twinboost, tworeel, tworeelboost): clean; Twin Reels' four pays sit on one row, and the stages are centred. The review cursor is `neighbour`. Check, as written: the same six routes at desktop width (`shots --after <cursor> --count 6 --out <scratchpad>/lap58d`), and any stage that looks off-centre measured (the stage's centre against the controls under it) before a rule is written.
3. **The lobby read at 1440 and 390 px.** DONE 2026-11-24: read by eye at 390 and 1440 px (hero, daily, progress, and the game tiles in three columns: the titles and ENTER buttons line up). The tile count per row, measured at 390, 768, 1024, 1280 and 1440 px: 1, 2, 3, 3, 3 per row; the 256 tiles end with one tile alone on the last row at 1024 to 1440 px (85 full rows and one). That is the list's remainder, like Keno's last board row, and it is recorded under Known limits, not changed. The layout audit at 320 and 390 px is clean (last run after the final CSS change). The standing lobby item (Lobby and hero polish) has had no screenshot read since the gutter change. Check, as written: `node tools/ui/audit.cjs shots --ids lobby --widths 390,1440 --out <scratchpad>/lobby58` is read by eye (the hero, the daily and progress cards, and the game tiles); any lone tile in the last row of the lobby grid, a clipped title, or a PLAY button off its row is fixed in `css/app.css` or recorded here; and `node tools/ui/audit.cjs --widths 320,390` stays clean.

## Section 59 backlog (2026-11-24: the review laps from `neighbour`, and a full audit after the pick-row and dash changes; take them in order)

1. **Review lap at 390 px from `neighbour`.** DONE 2026-11-24 (alldiff, alldiffboost, faces, facesboost, neighbourboost, redfive): clean, no fix. Face Cards' and Red Five's three pays put the odd pill centred across both columns. The printed cursor is `facesboost`. Check, as written: `shots --after neighbour --count 6 --widths 390 --out <scratchpad>/lap59`; each first screen looked at; any clipped control, misplaced button, lone item in a row (the audit's `widow` kind covers the odds and pick rows, but look anyway), lone-word plaque or currency wording fixed with a measurement or recorded here. The review cursor moves to the printed next cursor.
2. **Review lap at 1280 px from the cursor item 1 leaves.** DONE 2026-11-24 (aces5, aces5boost, hightotal, redfiveboost, thirteen, thirteenboost): clean; Five Card Aces and Red Five Boost show their three pays on one row, and the stages are centred. The review cursor is `hightotal`. Check, as written: the same six routes at desktop width (`shots --after <cursor> --count 6 --out <scratchpad>/lap59d`), and any stage that looks off-centre measured (the stage's centre against the controls under it) before a rule is written.
3. **A full audit after the pick-row and dash changes.** DONE 2026-11-24: `all` clean (layout 256 screens, contrast 516, keyboard 257; exit 0), run 07:46 to 07:55 in the background. Check, as written: `node tools/ui/audit.cjs all --report FILE` reports `ALL: clean` with its counts. It takes about ten minutes: run it in the background, and wait on the report file's `DONE` line with a bounded loop (a `--report` run writes `DONE` only at its end).

## Section 60 backlog (2026-11-24: the review laps from `hightotal`, and the Time dash checked once play starts; take them in order)

1. **Review lap at 390 px from `hightotal`.** DONE 2026-11-24 (oddthree, oddthreeboost, over14, over14boost, samesuit, samesuitboost): clean, no fix. The two-pay boxes stack on purpose. The printed cursor is `over14boost`. Check, as written: `shots --after hightotal --count 6 --widths 390 --out <scratchpad>/lap60`; each first screen looked at; any clipped control, misplaced button, lone item in a row (the audit's `widow` kind covers the odds and pick rows, but look anyway), lone-word plaque or currency wording fixed with a measurement or recorded here. The review cursor moves to the printed next cursor.
2. **Review lap at 1280 px from the cursor item 1 leaves.** DONE 2026-11-24 (lowdice, lowdiceboost, oddtotal, pairparity, pairparityboost, topcard): clean; the stages are centred and the pays read. The review cursor is `oddtotal` (last of the six in list order, entry 124). Check, as written: the same six routes at desktop width (`shots --after <cursor> --count 6 --out <scratchpad>/lap60d`), and any stage that looks off-centre measured (the stage's centre against the controls under it) before a rule is written.
3. **The Time dash and the timed games.** DONE 2026-11-24, with the check corrected. The first version expected the dash to stop once play started in Gem Catch; that was wrong. Catch, Lockpick, Echo, Dig, Memory and Reaction set the Time value to '' on purpose, because they have no timer, so the dash stays during play, and it is the right "no timer" marker. Measured at 390 px: Whack-a-Gem (`whack`, a timed game) shows 30.0s before Start (no dash), and 28.8s a moment after Start (the clock runs). The CSS comment and the changelog line now say so. Check, as corrected: the dash shows only where the game has no timer; a timed game shows its time with no dash.

## Section 61 backlog (2026-11-24: the review laps from `oddtotal`, and the arcade screens read at 320 px; take them in order)

1. **Review lap at 390 px from `oddtotal`.** DONE 2026-11-24 (luckyseven, luckysevenboost, majoritycoins, tripleheads, twinorsuit, twinorsuitboost): clean, no fix. The printed cursor is `majoritycoins`. Check, as written: `shots --after oddtotal --count 6 --widths 390 --out <scratchpad>/lap61`; each first screen looked at; any clipped control, misplaced button, lone item in a row (the audit's `widow` kind covers the odds and pick rows, but look anyway), lone-word plaque or currency wording fixed with a measurement or recorded here. The review cursor moves to the printed next cursor.
2. **Review lap at 1280 px from the cursor item 1 leaves.** DONE 2026-11-24 (doubleheads, bigdie, odddie, bothbig, eitherbig, justonebig): clean; the single-die, two-dice and coin stages are centred. The review cursor is `justonebig` (entry 136, last of the six). Check, as written: the same six routes at desktop width (`shots --after <cursor> --count 6 --out <scratchpad>/lap61d`), and any stage that looks off-centre measured (the stage's centre against the controls under it) before a rule is written.
3. **The arcade screens at 320 px.** DONE 2026-11-24: read by eye (Gem Catch, Gem Echo, Lockpick, Quick Draw, Gem Pairs, High Striker, Whack-a-Gem): the three HUD tiles are level in all seven; the untimed games show the dash in Time; Whack-a-Gem shows 30.0s; the bests ("0 of 204", "0 of 120", "0 of 150") sit on one line. Nothing to fix. The layout audit at 320 and 390 px is clean in the full `all` run that followed the last code change (07:46 to 07:55, layout 256 screens). Check, as written: `shots --ids catch,echo,lockpick,reaction,memory,strike,whack --widths 320 --out <scratchpad>/arcade61` is read by eye; any stat tile of a different height, a dash out of place, or a clipped control is fixed in `css/app.css` or recorded here; and `node tools/ui/audit.cjs --widths 320,390` stays clean.

## Section 62 backlog (2026-11-24: the review laps from `justonebig`, and a check of the lobby's search and filters at phone and tablet widths; take them in order)

1. **Review lap at 390 px from `justonebig`.** Check, as written: `shots --after justonebig --count 6 --widths 390 --out <scratchpad>/lap62`; each first screen looked at; any clipped control, misplaced button, lone item in a row (the audit's `widow` kind covers the odds and pick rows, but look anyway), lone-word plaque or currency wording fixed with a measurement or recorded here. The review cursor moves to the printed next cursor.
2. **Review lap at 1280 px from the cursor item 1 leaves.** Check, as written: the same six routes at desktop width (`shots --after <cursor> --count 6 --out <scratchpad>/lap62d`), and any stage that looks off-centre measured (the stage's centre against the controls under it) before a rule is written.
3. **The lobby's search and filter chips at 390, 768 and 1024 px.** The filter chips ("All games", "Slots", "Table games", "Player-favoured", "Free play") and the search box are the lobby's own controls and were last read by eye at 390 px. Check, as written: `shots --ids lobby --widths 390,768,1024 --out <scratchpad>/lobby62` is read by eye (no lone chip on a row, no clipped label, the search box the width of the chips' row); the filter chips' rows measured with `.filters` children (one chip per row alone is a fault); and `node tools/ui/audit.cjs --widths 320,390` stays clean.

## Casino-look backlog (2026-11-24; the items below are numbered for that work, not for the sections above)

1. **Contrast after the new palette.** DONE 2026-11-24: clean on 448 screens at 390 and 1280 px on `main` (d7974b7). The first run
   had two lines (baccarat's Player label, marble numerals); both are fixed in `css/app.css` and `css/scene.css`.
2. **Game-screen fallbacks.** `scene.css` still gives some stages a violet fallback (`.stage.gem`, the `.art-*` tile fallbacks, the
   mini-game boards). Check: `shots --ids lobby,slots,dice --widths 390,1280` shows brass and ink, not violet, around each game's own art.
   The illustrated backdrops are the art lane's; only the fallbacks are ours.
   DECIDED 2026-11-24, no change: the violet sits under `bg-gem.svg` and the `.art-*` tile art, which the art lane owns and the owner
   approved, so a fallback colour change would not be visible. Rejected: recolouring the fallbacks anyway (no visible effect, and it
   would move the games lane's stage colours for nothing).
3. **Toasts, the sound panel and "Your numbers" on phones.** DONE 2026-11-24: the three open at 320 and 390 px with no sideways scroll.
   One real fault: at 320 px a toast sat over the "Your numbers" Close button, so a tap there could land on the toast. `.toast` now has
   `pointer-events: none` (`css/app.css`). Checked: Close taps through a toast at 320 and 390 px; a negative control with the old
   behaviour blocks at 320 px, so the check can fail.

## Section 9 backlog (2026-11-24: luxury details; done, see the log)

1. **Top bar on phones.** DONE 2026-11-24. "Your numbers" is a full-width brass-trimmed strip under the balance at 560 px and
   narrower (`css/app.css`, the 560 px block). The row is kept on purpose: it keeps the button reachable, and the audit depends on it.
   Layout audit clean on 224 game screens and the lobby; the label and the 44 px tap height are unchanged.
2. **The hero coin on phones.** DECIDED 2026-11-24, no change: the sprite gems are dimmed on phones on purpose (`opacity` 0.35 at
   70 percent width, 0.2 at 480 px, `css/app.css`). The bottom coin would sit under the lede at 390 px if it were full strength. The
   3D hero is hidden behind the sprites until it loads, which is also by design. Rejected: raising the opacity, because the coin
   would overlap the text.
3. **Docs still say play money.** README and CHANGELOG (older entries) describe play money. These are documentation, not the UI.
   Check: the owner decides whether the README's opening lines change; until then nothing changes. Recorded, not blocking.

## Section 10 backlog (2026-11-24: the owner's play-money request and the lobby; take them in order)

1. **The play-money link is at the very bottom of every screen.** DONE 2026-11-24: on the lobby, a game, the blackjack table and the progress
   page at 390 and 1280 px, the footer's bottom edge is the page's bottom (gap 0 px) and its link is "Play money"; the link opens
   `#/play-money`. Checked in code, not by eye.
2. **The tile focus ring on the brass frames.** DONE 2026-11-24: Tab reaches the first tile (Gem Rush, focus-visible); its 3px white ring
   with a dark halo shows clearly on the brass frame (screenshot). The NEW and BOOSTED tiles were not sampled.
3. **Phone-width game headers.** DONE 2026-11-24: the subtitle was a narrow column that wrapped to three lines ("Single / zero / · 35:1")
   at 320 px. Under 560 px it is now its own full-width line under the title (`css/app.css`, the 560 px block). Checked at 320 px on
   roulette, dice, blackjack and keno (no sideways scroll); layout audit clean on 225 game screens and the lobby.

## Section 14 backlog (2026-11-24: focus, chips and headers at the edges; take them in order)

1. **Focus rings on the NEW and BOOSTED tiles.** DONE 2026-11-24: focus-visible on Dice Roll (NEW) and Gem Rush Boost (BOOSTED) at 1280 px;
   the 3px white ring with its dark halo shows on both frames (screenshots). No change.
2. **Filter chips at 320 px.** DONE 2026-11-24: every chip is one line (44 px tall) at 320 and 390 px; at 320 px the chips stack one per
   row, left-aligned, which the notes already accepted as the ragged wrap. Contrast audit clean. No change.
3. **Long game titles on desktop.** DONE 2026-11-24: at 1280 px "Triple Pick Boost" and "European Roulette" sit on one row with the
   back link and the subtitle; measured boxes do not overlap and the page does not scroll sideways. No change.

## Section 15 backlog (2026-11-24: copy that reads well; take them in order)

1. **No orphans in the prose.** DONE 2026-11-24: measured with a Range. The hero lede ended on "hurry." alone at 320 px; `text-wrap:
   pretty` on `.hero p`, `.claim p` and `.pm-lede` fixes it (last line "no hurry."). Every paragraph at 320, 360 and 390 px now ends with 2+ words.
2. **The play-money page at 320 px.** DONE 2026-11-24: no sideways scroll at 320 or 390 px; the back button is 70 px tall at 320 px
   (two lines) and 46 px at 390 px; "cash-out" and "top-up" never split. The button's two lines are balanced (`text-wrap: balance`),
   so "floor" no longer stands alone.
3. **The lobby heading row at 768 and 1280 px.** DONE 2026-11-24: measured. At 768 px the chips wrap onto two rows 16 px below the
   heading's hairline; at 1024 and 1280 px they share one row. No overlap in any case. No change.

## Section 16 backlog (2026-11-24: the rest of the lobby and the hero; take them in order)

1. **The hero paragraph size on 1280 px.** DONE 2026-11-24 (threshold corrected: the first draft said "40 characters or fewer", which
   is not a real line-length rule). The lede is 20 px serif italic against 16 px sans body, and sets 49 and 21 characters per line,
   inside the usual 45 to 75 range for reading. No change.
2. **The daily card's button.** DONE 2026-11-24: with a claim due (seeded `claimedDay` in `localStorage` before the first load), COLLECT
   is a brass plate 46 px tall, the full width of the card's content, on one line at 320 and 390 px, clear of the copy. No change.
3. **The tile ENTER button at 320 px.** DONE 2026-11-24: all 234 ENTER buttons were 42 px tall at 320 px (the tap audit measures at 390
   px only, so it missed them). `.tile-play { min-height: 44px }` on phones (`css/app.css`, the 560 px block). Now 44 px at 320 and 390 px,
   every one inside its tile, no title reaching a button. Layout audit clean on 234 game screens and the lobby.

## Section 17 backlog (2026-11-24: the tap audit at the narrowest phone; take them in order)

1. **Tap audit at 320 px.** DONE 2026-11-24: the audit had no lobby tap check at all, and the generic selector misses the ENTER label
   (a span). The lobby now gets the tap check at 320 and 390 px, with `.tile-play` added to the selectors (`tools/ui/audit.cjs`;
   `measureTaps` takes an optional `selectors`, the old callers are unchanged). It found the progress card's "Today's pick" link at
   39 px (320 px) and 20 px (390 px): `.pg-card a.pg-pick` is now a 44 px flex row. Negative control: without the ENTER rule the check
   reports 235 buttons at 42 px at both widths. Full layout audit clean on 235 game screens and the lobby.
2. **Tile info panels line up in a row at 320 px.** DONE 2026-11-24: measured on every row at 1280 px (79 rows, 3 tiles each in most):
   one info height and one ENTER offset per row. At 320 px each tile is its own row, so the check holds trivially. No change.
3. **Focus rings on the filter chips and the sound button at 1280 px.** DONE 2026-11-24: the selected chip's ring was the same brass as
   its border, so it did not read as focus. An older `.filter:focus-visible` rule (`css/app.css`, later in the file, same specificity)
   overrode a first attempt. It is now a 2px white ring at a 3px offset. The sound button's 3px brass ring already reads clearly.

## Section 18 backlog (2026-11-24: the copy and the small type on phones; take them in order)

1. **Small caps on the lobby labels at 320 px.** DONE 2026-11-24: the eyebrow was 10 px at 390 px (a later phone rule), now 11 px on
   one line at 390 px and two balanced lines at 320 px. "The Gaming Floor" was left with "Floor" alone at 320 px; it is 22 px and
   one line at 360 px and below. The labels are 12 px; the filter chips are one line each (44 px). `css/app.css`.
2. **Balance and bet numbers in Cinzel.** DONE 2026-11-24: at 320 px the top-bar balance is 16 px and the bet is 24 px; neither clips
   (scrollWidth against clientWidth). No change.
3. **The sound panel's text.** DONE 2026-11-24: the panel (opened from "...") is inside the 320 px screen (12 to 308 px); its labels
   are 14 px and its note 13 px. No change.

## Section 19 backlog (2026-11-24: tablet, the progress card and the game stages; take them in order)

1. **The hero at 768 px.** DONE 2026-11-24: the hero text is 326 px wide; the lede sets 45 and 25 characters per line; with a claim
   due, COLLECT is 46 px tall in a 310 px card; no overflow. No change.
2. **The progress card's buttons at 320 px.** DONE 2026-11-24: at 390 px "Achievements, chip history and settings" left "settings" alone;
   `.pg-card .btn { text-wrap: balance }` fixes it. Both buttons now end on 3 and 5 words at 320 and 390 px and are 70 px tall.
3. **The game stage plaques at 320 px.** DONE 2026-11-24, on screenshots: the plaque sits on the cabinet's top frame (the designed
   overlap) and the first row of symbols starts below it on Gem Rush; Vault Rush Boost 3D has no symbol under its plaque. A box test
   counted five symbol boxes touching the Gem Rush plaque's bounding box; the picture shows they are below it. No change.

## Section 20 backlog (2026-11-24: the rest of the lobby's prose and the tiles' small print; take them in order)

1. **Tile blurbs on phones.** DONE 2026-11-24: 55 of 240 blurbs at 320 px and 62 at 390 px ended on one word. `text-wrap: pretty` on
   `.tile-blurb` fixed most; the last two words of each blurb are now joined by a non-breaking space in `js/lobby.js`. Now 0 orphans at
   320 and 390 px; all blurbs 12.5 px. Found on the way, not fixed (the same before and after): 78 blurbs at 1280 px run to three or four
   lines (the mini-game blurbs are two lines, which is what `tools/playtest/features.cjs` checks). Decision: leave the copy; the
   rows stay aligned (see Section 17, item 2).
2. **The featured-today blurb.** DONE 2026-11-24: at 390 px it ended on "return" alone; the last two words are now joined (`js/lobby.js`).
   Now 4, 2 and 2 words on the last line at 320, 360 and 390 px; the name is one line at all three.
3. **The game note under the controls.** DONE 2026-11-24: dice (8 words), blackjack (6), crash (2), roulette (3) and gem3d (2) all end
   on two or more words at 390 px, at 13 px. No change.

## Section 21 backlog (2026-11-24: the copy's small type at 1280 px; take them in order)

1. **Blurbs on desktop at three or more lines.** BLOCKED on an owner decision (see Section 20, item 1): shorten the copy (the games
   lane's blurbs in `js/main.js`) or widen the tiles at 1280 px. Not changed. Written up in the Blocked notes below.
2. **The lobby filters' counts at 1280 px.** DONE 2026-11-24: each chip is one text run ("All games · 240"), so the count shares the
   name's baseline by construction; every chip is 38 px wider than its text (36 px padding and the 2 px border). No change.
3. **The game header subtitle at 1280 px.** DONE 2026-11-24 (reworded: the first wording compared sizes that differ by design). On
   Triple Pick Boost and European Roulette the subtitle (13 px) is vertically centred on the title (26 px) with no gap, and sits to the
   right of the title's box. No change.

## Section 22 backlog (2026-11-24: the play-money footer and the audit's coverage; take them in order)

1. **The footer's "Play money" link is a 44 px tap target.** DONE 2026-11-24: it measured 89 by 16 px (an inline link, which the tap
   audit skips). `.footer a` is now an inline block, 44 px tall and 113 px wide at 320 and 390 px, on the lobby, a game and the
   play-money page. The footer still sits at the very bottom (gap 0).
2. **The audit covers `#/play-money`.** DONE 2026-11-24: `tools/ui/audit.cjs` checks the page for sideways scroll at 320, 390, 768,
   1024 and 1280 px, and for tap targets at 320 and 390 px (the phone rule; the tablet top bar is 34 to 40 px on purpose, so it is not
   a tap finding at 768 px). Negative control: a 30 px back button is reported at both phone widths, then restored.
3. **The footer at 320 px.** DONE 2026-11-24: no sideways scroll on the lobby or the play-money page at 320 px with the 44 px link.

## Blocked

- Section 21, item 1 (blurbs at three or more lines at 1280 px, 78 of 240): blocked on the owner choosing shorter copy or wider
  tiles. Evidence: `tools/playtest/features.cjs` only checks the mini-games, and those are two lines at 1280 px.

## Section 23 backlog (2026-11-24: the tablet top bar; take them in order)

1. **The tablet top bar's tap targets at 768 px.** DECIDED 2026-11-24, by the lane: the tablet bar keeps 36 to 40 px buttons. The audit's
   44 px rule is for phones, and 24 px is the WCAG 2.2 AA minimum, which these meet. The menu button was 34 px at 1024 px; it is now a
   36 px minimum between 561 and 1100 px (`css/app.css`). Not changed to 44 px: a 44 px bar would push "Your numbers" to a third row.
2. **The brand at 768 px.** DONE 2026-11-24: the bar is two visible rows: brand, balance, Session, sound and menu on the first, and
   "Your numbers" alone at the right on the second (screenshot). Nothing clipped; no sideways scroll. The lone button at tablet width is
   left as it is (the phone strip is full-width; a full-width tablet strip would also change the one-row layout at 900 px).
3. **The top bar at 1024 px.** DONE 2026-11-24: one row (bar 61 px tall); the controls are 36, 38 and 40 px tall; no label wraps.

## Section 24 backlog (2026-11-24: motion, the stage plaque and the dialogs; done, see the log)

1. **Reduced motion stops the hero ring and the tile motion.** DONE 2026-11-24: with `reducedMotion: 'reduce'` the bulb ring's animation
   runs for about 0 s and it stays at full opacity; the tiles have no animation. No change.
2. **The Gem Rush plaque at 1280 px is centred on its cabinet.** DONE 2026-11-24: its centre is 0 px from the cabinet's centre, with
   centred text. No change.
3. **The Paytable title at 320 px breaks as well as a three-word title can.** DONE 2026-11-24: "Gem Rush paytable" breaks as "Gem Rush /
   paytable" with `text-wrap: balance` on `.modal h2` (`css/app.css`). The orphan rule is for running prose; a title of three words at
   this width has no better break. The dialog stays inside the screen with no sideways scroll.

## Section 25 backlog (2026-11-24: the full check and the desktop columns; done, see the log)

1. **`audit all` on the current tree.** DONE 2026-11-24: clean (layout 242 screens, contrast 486, keyboard 243; the report ends
   `DONE exit=0`). Ran in the background while the daily title was measured.
2. **The daily card's title at 320 px.** DECIDED, no change: "Daily tokens / collected" is the best break for a three-word title at
   that width (the same case as the Paytable title, Section 24 item 3). With a claim due it is one line.
3. **The desktop lobby at 1440 px.** DONE 2026-11-24: the hero, the daily card and the tile grid share one column of 1060 px
   (218 to 1222 px); no overflow. No change.

## Section 26 backlog (2026-11-24: the play-money page in the audits; take them in order)

1. **The contrast audit covers `#/play-money`.** DONE 2026-11-24: `tools/ui/audit.cjs` contrast mode includes the page; clean at 390
   and 1280 px. Negative control: the lede and list at #555 measure 2.45 to 2.57:1 and are reported; the stylesheet is restored.
2. **Tab reaches the play-money page's back button with a visible focus ring.** DONE 2026-11-24: Tab reaches "Back to the gaming floor"
   after 5 presses at 390 px; focus-visible, a 3px brass outline; Enter goes to `#/` (the lobby hero is shown).
3. **"Your numbers" closes with Escape and gives focus back.** DONE 2026-11-24, with a fix: Escape closed the dialog, but focus fell to
   the body. `modal()` in `js/ui.js` now records the focused control when a dialog opens and returns focus there on close (if it is
   still on the page). Before: focus on the body. After: "Your numbers". Every dialog that uses `modal()` gets this (the Paytable, the
   limit lock screen is not dismissible and is unchanged). Quick audit clean.

## Section 27 backlog (2026-11-24: focus in dialogs; done, see the log)

1. **Tab stays inside an open dialog.** DONE 2026-11-24, with a fix: "Your numbers" let focus leave the dialog (33 of 40 Tab presses
   landed on the page behind it, though it is `aria-modal`). `modal()` in `js/ui.js` is now a focus trap: Tab and Shift+Tab wrap
   between the dialog's first and last control. After: 0 of 40 Tab presses and 0 of 20 Shift+Tab presses leave it.
2. **The sound panel closes on Escape and returns focus.** DONE 2026-11-24 (measured, no change): Escape closes `.snd-panel` and focus
   returns to the "..." button.
3. **The Paytable dialog traps focus and returns it.** DONE 2026-11-24: on Slots, 0 of 40 Tab presses leave the dialog; Escape closes
   it and focus returns to the "Paytable" link.

## Section 28 backlog (2026-11-24: keyboard on the current tree; done, see the log)

1. **Keyboard audit after the dialog change.** DONE 2026-11-24: `audit keyboard` clean on 244 screens (report ends `DONE exit=0`).
2. **The brand link's focus ring at 1280 px.** DONE 2026-11-24 (measured, no change): a 3px brass outline, 3px offset, on the dark bar.
3. **The game's "Lobby" back link's focus ring.** DONE 2026-11-24 (measured, no change): the same 3px brass outline and offset.

## Section 29 backlog (2026-11-24: small type and labels on the game screens; done, see the log)

1. **Every game's note is at least 12 px at 320 px.** DONE 2026-11-24: 13 px on dice, blackjack, roulette, crash and Gem Rush Boost; last lines have 2 to 8 words. No change. Check: on five games (dice, blackjack, roulette, crash, Gem Rush Boost) the
   `p.hint` note is at least 12 px at 320 px (measured), and its last line has two or more words.
2. **The HUD labels at 320 px.** DONE 2026-11-24: 12 px on one line each (BALANCE, WIN, TOTAL BET, WIN CHANCE, MULTIPLIER, PAYOUT ON WIN,
   PROFIT ON WIN, BET). No change.
3. **The chip labels on the table games at 320 px.** DONE 2026-11-24: ₿1, ₿5, ₿10 and ₿50 are 16 px and unclipped on roulette and
   blackjack. No change.

## Section 30 backlog (2026-11-24: a visual review lap at 1280 px, then the phone lobby; take them in order)

1. **Review lap at 1280 px from `vaultboost`.** DONE 2026-11-24, first screens only: envy, gluttony, greed, pride, sloth and wrath
   (the Seven Sins machines). Each plaque is centred in its frame, the Cinzel titles and brass frames match, and nothing is clipped. The
   screens below the fold (`-2` files) were not looked at; Section 31 item 1 does that. The printed cursor is `gluttony`.
2. **The NEW and BOOSTED tile frames at 1280 px.** DONE 2026-11-24 (screenshots from Section 14): the BOOSTED frame is green with a thin
   brass edge, the same brass language as the others; the NEW badge reads on its tile art. No change.
3. **The phone lobby after every change.** DONE 2026-11-24: viewed at 390 px. The strip, the marquee ring, the eyebrow, the heading, the
   lede, the daily card and the featured line all sit where they should. No change.

## Section 31 backlog (2026-11-24: the rest of the review lap; take them in order)

1. **The screens below the fold, 1280 px.** DONE 2026-11-24: the six sins' `-2` screens (envy, gluttony, greed, pride, sloth, wrath)
   are clean: the spin panel, the hint, the footer with the play-money link. No change.
2. **The review lap at 390 px from `gluttony`.** DONE 2026-11-24 (six screens: boost dice, coin flip, Gem Rush 3D HD, pretty girls,
   high-low, lust). Two faults fixed: (a) the Gem Rush 3D HD plaque broke as "GEM RUSH 3D / HD" (a lone "HD"): `.logo` is
   `text-wrap: balance` now, giving "GEM RUSH / 3D HD"; (b) on High-Low the Deal button sat on the left of the table while the call
   buttons are hidden: `.hl-calls > .btn-primary { grid-column: 2 }` in `css/scene.css`, measured centred at 390 and 1280 px. The
   printed cursor is `hilo`.
3. **"Level 1 · Newcomer" in the progress card.** DONE 2026-11-24: decided Cinzel, like the other lobby headings (`.view .pg-card
   .pg-level` in `css/app.css`). One line at 320, 390 and 1280 px, no overflow.

## Section 32 backlog (2026-11-24: the review lap continues from `hilo`; take them in order)

1. **Review lap at 390 px from `hilo`.** DONE 2026-11-24 (six screens: high-low boost, mines, plinko, plinko boost, scratch card, scratch
   card boost). Two faults fixed: (a) Mines' three mine counts sat on a two-column grid, leaving "10 mines" alone on its row: a row of
   three choices is three columns now (`css/scene.css`, `:has`); each label is one line at 320 and 390 px; (b) the High-Low Deal row
   touched the table: 12px above it now. The rest is clean. The printed cursor was `mines`; the screens ran to `scratchboost`, so the
   review cursor is `scratchboost`.
2. **Review lap at 1280 px from `scratchboost`.** DONE 2026-11-24 (keno, keno boost, mines, mines boost, plinko, plinko boost; first
   screens). Clean, except that Plinko Boost's note still ended "Play money.": eight games that arrived on `main` after the last sweep
   carried the sentence again (hilo boost, mines boost, plinko boost and five more). Swept (one sentence each, `js/games/`). The printed
   cursor is `kenoboost`; the screens ran to `plinkoboost`, so the review cursor is `plinkoboost`.
3. **The lobby's tile blurbs at 768 and 1024 px.** Check: no blurb ends on one word (the Range measure, as in Section 20 item 1) at
   either width, and no tile's ENTER button leaves its tile (measured).

## Section 33 backlog (2026-11-24: the play-money copy is now checked by the audit; take them in order)

1. **The copy check is in every layout run.** DONE 2026-11-24: `tools/ui/audit.cjs` reports "play money" wording in the copy of the
   lobby and of every game screen (the footer and the play-money page are excluded). Full layout run clean on 246 screens, and a
   negative control (the sentence put back in one note) is reported. Check: the standing layout run keeps it (nothing to do).
2. **Review lap at 390 px from `plinkoboost`.** DONE 2026-11-24 (dragon tiger, dragon tiger boost, keno, keno boost, mines, mines
   boost): clean. The Mines three-column row reads well. The keno bulbs sit on the top edge of the first row: the marquee design, left
   as it is. The printed cursor was `dragontigerboost`; the screens ran to `minesboost`, so the review cursor is `minesboost`.
3. **Keep the copy clean as new games arrive.** STANDING: at each merge of `main`, the copy check runs in the layout audit. A new game
   that adds "Play money." fails it; the fix is the one-sentence removal in its note, as in the sweep above. Recorded so the games lane
   sees the rule when it adds games.

## Section 34 backlog (2026-11-24: the desktop lap continues from `minesboost`; take them in order)

1. **Review lap at 1280 px from `minesboost`.** DONE 2026-11-24 (chuck-a-luck, dragon tiger, dragon tiger boost, horse race, keno, keno
   boost; first screens): clean. Nothing to fix. The printed cursor was `horses`; the last screen looked at was `kenoboost`, so the review
   cursor is `kenoboost`.
2. **The `-2` screens of that lap.** DONE 2026-11-24: horse race's below-the-fold screen is clean. Chuck-a-luck and dragon tiger boost fit
   their page without scrolling (no second screen); keno's second screen is the board's lower rows, checked on the phone lap.
3. **A full `audit all` after the lap's fixes.** DONE 2026-11-24: clean (layout 246 screens, contrast 496, keyboard 247; the report
   ends `DONE exit=0`).

## Section 35 backlog (2026-11-24: the next phone lap and the lobby's small lists; take them in order)

1. **Review lap at 390 px from `kenoboost`.** DONE 2026-11-24 (baccarat, chuck-a-luck, dragon tiger, dragon tiger boost, horse race,
   horse race boost). Two faults fixed: the six number pickers (Chuck-a-luck's YOUR NUMBER, Horse Race's YOUR HORSE) wrapped four and
   then two; at phone width the label has its own line and the six numbers share one row (`css/scene.css`, scoped to rows of exactly
   six: Two Dice and Pick Three use the same row class for ten or eleven numbers, and an unscoped rule squeezed them to 26 px, which the
   audit caught). Measured at 320 px: one row, narrowest 46 px; at 390 px, 54 px. Review cursor: `horsesboost`.
2. **The "Jump back in" strip at 320 px.** DONE 2026-11-24: seeded with three recent games (`freeplay.recent`). Each chip's name is one
   line; the "Table" tag under it is a label, not a stray word, so it stays. The heading was in the sans; it is Cinzel now (`.jump > .label`,
   `css/app.css`), like TODAY'S FEATURE. No overflow.
3. **The sound panel on desktop.** DONE 2026-11-24: at 1280 px the panel sits inside the screen (848 to 1118 px); its volume slider has a
   3px brass focus ring (focus-visible). DECIDED: the panel's control labels stay in the sans (14px, easier to read in a small control);
   the brass is the frame and the slider. No change.

## Section 36 backlog (2026-11-24: the desktop lap from `horsesboost` and the tablet lobby; take them in order)

1. **Review lap at 1280 px from `horsesboost`.** DONE 2026-11-24 (baccarat, craps, gem breaker, gem stack, sic bo, three card poker;
   first screens). One fault fixed: the arcade play fields (Gem Breaker, Gem Stack and the other canvas games) are 380px wide and sat on
   the left of the page, with the right two-thirds empty. `.gs-screen, .gs-hud` have auto margins now (`css/scene.css`); measured
   centred at 390 and 1280 px. Review cursor: `threecard`.
2. **The lobby's tile blurbs and ENTER buttons at 768 and 1024 px.** DONE 2026-11-24: 247 blurbs at each width, none ending on one word;
   247 of 247 ENTER buttons inside their tiles at both widths. No change.
3. **The play-money page at 768 and 1024 px.** DONE 2026-11-24: the card is centred (384 and 512 px, its view's centre), 640 px wide; the
   back button is 298 px; the longest line is about 71 characters; no overflow. No change.

## Section 37 backlog (2026-11-24: the phone lap from `threecard` and the dialogs on tablets; take them in order)

1. **Review lap at 390 px from `threecard`.** DONE 2026-11-24 (bingo, craps, gem breaker, gem stack, marble race, sic bo; first screens):
   clean. Nothing to fix. Bingo's score wraps as "Quickest bingo – / Bingos 0", which reads. The review cursor was printed as `marbles`;
   the last screen looked at was `sicbo`, so the review cursor is `sicbo`.
2. **"Your numbers" and the Paytable at 768 px.** DONE 2026-11-24: both are 640 px wide (the `wide` dialog, on purpose; the 470 px in
   the first draft of this item was wrong), titles on one line, Close 46 px tall, no sideways scroll. No change.
3. **A full `audit all` at the end of the lap.** DONE 2026-11-24: clean (layout 247 screens, contrast 498, keyboard 248; DONE exit=0).

## Section 38 backlog (2026-11-24: the next desktop lap from `sicbo`, and the honest paragraph in "Your numbers"; take them in order)

1. **Review lap at 1280 px from `sicbo`.** DONE 2026-11-24 (bingo, craps, gem breaker, gem stack, lucky numbers, marble race). The
   arcade screens (gem breaker, gem stack) are centred now (fixed earlier in this lap of notes). Bingo, lucky numbers and marble race
   are centred and clean. Nothing new to fix. The printed cursor was `lottery`; the last screen looked at was `marbles`, so the review
   cursor is `marbles`.
2. **The "Your numbers" paragraph at 390 px.** DONE 2026-11-24: scrolled to its end (the `.modal` is the scroller, not `.modal-body`),
   the honest paragraph sits 610 px above the sticky Close row and is fully visible. No change.
3. **The Paytable's first row at 320 px.** DONE 2026-11-24, no change. The table is 276px in a 264px wrapper because an older phone rule
   gives it `width: calc(100% + 12px)` with a −6px margin, on purpose, into the dialog's 12px padding. Nothing is clipped: at 320 and
   360 px the table sits inside the dialog's edges (28 to 292 px inside 16 to 304 px) and the page does not scroll. The first draft of this
   item measured the wrapper's scrollWidth, which counts that deliberate overflow as a scroll. Several experiments to shrink the table
   were reverted; the stylesheet is back to its committed state.

## Section 39 backlog (2026-11-24: the changelog and a layout run; done, see the log)

1. **A changelog entry for the review-lap fixes.** DONE 2026-11-24: "UI lane: follow-up fixes from the review laps" in `CHANGELOG.md`.
2. **A layout audit on the current tree.** DONE 2026-11-24: clean on 249 game screens and the lobby.

## Section 40 backlog (2026-11-24: the next phone lap from `sicbo`, and the desktop lap from `marbles`; take them in order)

1. **Review lap at 390 px from `sicbo`.** DONE 2026-11-24 (bingo, craps, craps boost, gem breaker, gem stack, marble race): clean.
   The review cursor was printed as `marbles`; the last screen looked at was `marbles`.
2. **Review lap at 1280 px from `marbles`.** DONE 2026-11-24 (coin pusher, five card deal, gem swap, lucky numbers, pachinko, penalty):
   one fault: the five card deal's bet chips read **$1, $5, $10, $50**. Dollar signs on a play-money product, and 94 games' chips had the
   same. The chip label is ₿ now in all 94 (`js/games/`, one token each: cross-lane, minimal, noted in the commit); Two Dice's "FOR A $1
   STAKE" label too. The audit's copy check now reports a dollar amount on any screen as well as "play money" (it caught Two Dice
   before the fix). Layout audit clean on 250 game screens and the lobby. The printed cursor is `fivecard`; the review cursor is `penalty`.
3. **A full `audit all` after the two laps.** DONE 2026-11-24: clean (layout 251 screens, contrast 506, keyboard 252; DONE exit=0).

## Section 41 backlog (2026-11-24: the phone lap from `penalty` and the desktop lap after it; take them in order)

1. **Review lap at 390 px from `penalty`.** DONE 2026-11-24 (fivecard, fivecardboost, triple, pachinko, coinpusher, gemswap): clean.
   The review cursor is `triple`.
2. **Review lap at 1280 px from `triple`.** DONE 2026-11-24 (pickbox, pickboxboost, twodice, lucky5, tripleboost, reddog). Two faults,
   both fixed in `css/scene.css` (commit dff0eac): the Pick a Box grid sat at x 138 while the controls under it centre at x 640, and the
   pays panel of Two Dice, Dice, Coin Flip, Over or Under, Suit Hunt and Wheel did the same (measured at 1280 px). Both centre at 640 now;
   phone widths are unchanged. The review cursor is `reddog`. (The summary had said `twodice`; the shots tool's route order and its
   printed next cursor both say `reddog`, the last of the six.)
3. **Any other currency or money wording.** DONE 2026-11-24: the copy check is clean on every screen, and the Paytable and the stats
   dialog show only ₿. The source had two more kinds the copy check cannot see: the "Not enough dollar tokens for that bet." message in
   94 games (it appears on no audited screen), and three lines on the Arcade and Progress pages. They now read "Not enough ₿ for that
   bet." and "your balance" (commit dff0eac, one line per file, cross-lane). The only "dollar" words left are in code comments.

## Section 42 backlog (2026-11-24: the phone lap from `reddog`, the desktop lap after it, and two checks for the currency fix; done, see the log)

1. **Review lap at 390 px from `reddog`.** DONE 2026-11-24 (reddogboost, sixsymbols, sixsymbolsboost, twodiceboost, ladder, ladderboost).
   One fault: Two Dice's eleven totals left a lone 12 on its own row at 390 px (rows 4, 6, 1). Fixed in `css/scene.css`: the label
   takes its own line and the totals come six to a row, five on the second, centred (four, four, three at 340 px and narrower). Measured
   rows: 4, 4, 3 at 320 px; 6, 5 from 360 to 480 px. The review cursor is `ladderboost`.
2. **Review lap at 1280 px from `ladderboost`.** DONE 2026-11-24 (overunder, overunderboost, lucky5boost, samecolor, samecolorboost,
   sixcount): clean. One decorative gold particle drifts over small type on two screens (the header of Over or Under, one line of its
   rules); it is the feel lane's ambient effect, not a layout fault, so it was left. The review cursor is `sixcount`.
3. **A check for the low-balance message.** DONE 2026-11-24: `tools/playtest/low-balance-toast.cjs` (committed) takes Two Dice, Pick a Box
   and Lucky Five to a ₿2.00 balance through the store's own `placeBet` (the balance is in cents: ₿5.00 is 500), presses the bet button and
   reads the toast. All three show "Not enough ₿ for that bet." (about 16 seconds). Positive control: a scratch copy with the old wording
   fails on Two Dice and exits 1.
4. **A source check for money wording.** DONE 2026-11-24: `node tools/ui/audit.cjs source` (committed; no browser; 386 files in `js/`) is
   clean. "dollar" is flagged anywhere in a string; "play money" only outside the four strings of the disclosure (the footer link, its page
   and its route). Positive control: a scratch copy with two probe strings reports both, ignores a comment, and exits 1.

## Section 43 backlog (2026-11-24: the phone lap from `sixcount`, the desktop lap after it, and a full audit; take them in order)

1. **Review lap at 390 px from `sixcount`.** DONE 2026-11-24 (sixcountboost, coinstreak, coinstreakboost, diceduel, diceduelboost, pickthree): clean; the cursor is `pickthree`. Check, as written: `shots --after sixcount --count 6 --widths 390 --out <scratchpad>/lap31`; each first
   screen looked at; any clipped control, misplaced button, lone item in a row, lone-word plaque or currency wording fixed with a
   measurement or recorded here. The review cursor moves to the last screen looked at.
2. **Review lap at 1280 px from the cursor item 1 leaves.** DONE 2026-11-24 (pickthreeboost, doubles, acehunt, suithunt, wildtriple, bellbonus): one fault, Suit Hunt's card row came straight after its suit buttons with no gap (0px at 390 and 1280 px), so the card touched them; fixed in `css/scene.css` (14px). The cursor is `bellbonus`. Check, as written: the same bar at desktop width. Where a stage looks off-centre, measure its
   centre against the `.bj-panel` centre and fix it with a rule scoped to that game. Where a row of buttons leaves a lone item, count the
   items per row at 320, 360 and 390 px (as for Two Dice) before changing it.
3. **A full `audit all` after the Section 42 changes.** Check: start `node tools/ui/audit.cjs all --report <scratchpad>/all6.txt` in the
   background (it takes about eight minutes), do items 1 and 2 while it runs, then read the report: layout, contrast and keyboard clean,
   and `DONE exit=0`. Also `node tools/ui/audit.cjs source` and `node tools/playtest/low-balance-toast.cjs` clean. Record the counts here.

## Section 44 backlog (2026-11-24: the phone lap from `bellbonus`, the desktop lap after it, and a centring check that would have caught Section 42's faults; take them in order)

1. **Review lap at 390 px from `bellbonus`.** DONE 2026-11-24 (rising, risingboost, stardouble, stardoubleboost, twin, twinboost): clean. The review cursor is `twinboost`. Check, as written: `shots --after bellbonus --count 6 --widths 390 --out <scratchpad>/lap33`; each first
   screen looked at; any clipped control, misplaced button, lone item in a row, lone-word plaque or currency wording fixed with a
   measurement or recorded here. The review cursor moves to the last screen looked at.
2. **Review lap at 1280 px from the cursor item 1 leaves.** DONE 2026-11-24 (alldiff, alldiffboost, neighbour, neighbourboost, tworeel, tworeelboost): clean. The review cursor is `alldiffboost`. Check, as written: the same bar at desktop width, and any stage that looks off-centre measured
   against the `.bj-panel` centre before a rule is written (scoped to that game).
3. **A centring check in the audit.** DONE for the mode and its positive control on 2026-11-24 (a probe copy without the Pick a Box rule
   reports `pickbox` and `pickboxboost` and exits 1; six sample routes clean). Full tree, 2026-11-24: clean on 256 game screens at 1280 px;
   32 screens have no `.bj-panel` to measure against and are NOT checked by this mode (a later item can measure those against the viewport). Check, as written: `node tools/ui/audit.cjs centre --report FILE` (a new mode) measures each game's main stage
   (the `.dice-panel`, `.pb-grid`, `.sc-grid`, `.hl-row` and `.ck-screen` blocks, whichever are present) at 1280 px and reports any whose centre
   is more than 24 px from the `.bj-panel` centre. It is clean on the current tree; a probe copy with the Pick a Box grid's centring rule
   removed reports `pickbox` and exits 1. Record the count here. Note: a stage that is meant to sit at the left (none today) would be listed in
   the mode's own accepted list with its reason, as `KNOWN_LIMITS` does for the audit.

## Known limits (accepted, listed in `KNOWN_LIMITS` in the audit so they do not fail it)

- None at present: every tap target the audit measures at 390px is 44px or more. Add a line here and an entry in `KNOWN_LIMITS` if a future game cannot meet it.
- Keno's last board row is partial (80 cells in six columns leave "79 80" on the last row at 390px, and in seven columns three cells). It is the grid's remainder, not a lone pill: a full row would need a different number of cells. Not changed (Section 53, lap 53).
- The lobby's game grid ends with one tile alone on its last row at 1024, 1280 and 1440 px (256 tiles, three to a row: 85 full rows and one). It is the list's remainder; a 257th or 255th game changes it. Not changed (Section 58, item 3).

## What is already done

- Phone layout, 320px to 1280px: lobby, top bar, sound panel, "Your numbers" and Paytable dialogs, and all game screens (142
  at the last audit) have no sideways overflow. Tap targets are 44px or more except the known limits above.
- Fixes worth knowing when a similar problem turns up: games set sizes inline, so a stylesheet rule only wins with
  `!important` (coins, dice, card rows, lucky five, star pair); a sticky dialog button row cancels the dialog padding, so
  its negative margins must match the padding at each breakpoint; a blackjack and roulette canvas edge came from the shadow
  plane in `js/bj3d.js` and `js/wheel3d.js` (smaller gradient); the felt in `css/bj3d.css` is 16:12 so the table is not clipped.

## Log (one line per pass)

- 2026-11-24: Section 61 done: lap 61 at 390 px (luckyseven, luckysevenboost, majoritycoins, tripleheads, twinorsuit, twinorsuitboost) clean; lap 61 at 1280 px (doubleheads, bigdie, odddie, bothbig, eitherbig, justonebig) clean; the arcade screens at 320 px read by eye, nothing to fix. Review cursor is `justonebig`. Section 62 written (laps from `justonebig`, and the lobby's filters and search at 390, 768 and 1024 px).
- 2026-11-24: Section 60 done: lap 60 at 390 px (oddthree, oddthreeboost, over14, over14boost, samesuit, samesuitboost) clean; lap 60 at 1280 px (lowdice, lowdiceboost, oddtotal, pairparity, pairparityboost, topcard) clean. The Time dash check corrected: untimed games keep the dash during play (they set the value to '' on purpose); Whack-a-Gem shows 30.0s before Start and counts down after it. The CSS comment and the changelog line now say so. Review cursor is `oddtotal`. Section 61 written (laps from `oddtotal`, and the arcade screens read at 320 px).
- 2026-11-24: Section 59 done: lap 59 at 390 px (alldiff, alldiffboost, faces, facesboost, neighbourboost, redfive) clean; lap 59 at 1280 px (aces5, aces5boost, hightotal, redfiveboost, thirteen, thirteenboost) clean; the full `all` after the pick-row and dash changes is clean (layout 256, contrast 516, keyboard 257; exit 0). Review cursor is `hightotal`. Section 60 written (laps from `hightotal`, and the Time dash checked once play starts).
- 2026-11-24: Section 58 done: lap 58 at 390 px (bellbonus, rising, stardouble, stardoubleboost, suithunt, wildtriple) clean; lap 58 at 1280 px (neighbour, risingboost, twin, twinboost, tworeel, tworeelboost) clean; the lobby read at 390 and 1440 px (the lobby's grid ends with one tile alone at 1024 to 1440 px: a list remainder, a known limit). Review cursor is `neighbour`. Section 59 written (laps from `neighbour`, and a full audit).
- 2026-11-24: Section 57 done: lap 57 at 390 px (coinstreak, coinstreakboost, samecolor, samecolorboost, sixcount, sixcountboost) clean; lap 57 at 1280 px (diceduel, diceduelboost, pickthree, pickthreeboost, doubles, acehunt) clean; `contrast` clean on 516 screens at 390 and 1280 px. Review cursor is `acehunt`. Section 58 written (laps from `acehunt`, and the lobby read at 390 and 1440 px).
- 2026-11-24: Section 56 done: lap 56 at 390 px (lucky5, reddog, reddogboost, sixsymbols, sixsymbolsboost, tripleboost) clean; lap 56 at 1280 px (twodiceboost, ladder, ladderboost, overunder, overunderboost, lucky5boost) clean; the widow check covers the odds rows and the pick rows (a probe with the grid rules removed reports lottery and marbles and exits 1; the tree is clean at 320 and 390 px). Review cursor is `lucky5boost`. Section 57 written (laps from `lucky5boost`, and a contrast check).
- 2026-11-24: Section 55 done: lap 55 at 390 px (coinpusher, gemswap, lottery, marbles, pachinko, penalty): the pick rows of Lucky Numbers and Marble Race fixed (grids at 480 px and below); lap 55 at 1280 px (fivecard, fivecardboost, pickbox, pickboxboost, triple, twodice): clean; an empty Time tile in the arcade games shows a dash (CSS only). The layout audit at 320 and 390 px is clean (exit 0) after each change. Review cursor is `twodice`. Section 56 written (laps from `twodice`, and the pick rows in the widow check).
- 2026-11-24: Section 54 done: lap 54 at 390 px (repeatroll, repeatrollboost, sicbo, sicboboost, threecardboost, topdie) clean; lap 54 at 1280 px (topdieboost, craps, crapsboost, gemstack, gembreaker, bingo) clean (Bingo's header measured: its rows and card share one centre); Keno's partial last row is a known limit; the layout audit at 320 and 390 px is clean (exit 0). Review cursor is `bingo`. Section 55 written (laps from `bingo`, and a dash for an empty Time tile).
- 2026-11-24: Section 53 done: lap 53 at 390 px (dragontiger, dragontigerboost, keno, kenoboost, mines, minesboost) clean; lap 53 at 1280 px (baccarat, baccaratboost, chuckaluck, horses, horsesboost, threecard) clean. The odds scan at 600 px found five lone pills; the two-column rule now covers up to 768 px (`css/app.css`); scans at 390, 600 and 768 px clean in the band; the audit's `widow` kind runs to 768 px and `--widths 600,768` is clean (256 screens each). Keno's partial last row is a known limit. Review cursor is `threecard`. Section 54 written.
- 2026-11-24: Section 52 done: lap 52 at 390 px (boostdice, coinflip, gemhd, girls, gluttony, lust) clean; lap 52 at 1280 px (hilo, hiloboost, scratch, scratchboost, plinko, plinkoboost) clean; the full `all` with the widow and stat checks is clean (layout 256, contrast 516, keyboard 257; exit 0). Review cursor is `plinkoboost`. Section 53 written (laps from `plinkoboost`, and the odds and stat scans at 481 to 768 px).
- 2026-11-24: Section 51 done: the `stat` kind is in the layout audit (a value wrapping or wider than its tile at 480 px and below); the tree is clean at 320 and 390 px, and a probe with the stat rule removed reports three findings and exits 1. Review cursor is `sloth`. Section 52 written (laps from `sloth`, and a full audit with the widow and stat checks).
- 2026-11-24: Section 51 items 1 and 2 done: lap 51 at 390 px (crash, crashboost, dice, roulette, rouletteboost, slotsboost): Dice Roll's lone third readout tile spans the width (560 px and below); the layout audit at 320 and 390 px is clean (exit 0). Lap 51 at 1280 px (envy, greed, pride, sloth, vaultboost, wrath): clean. Review cursor is `sloth`. Item 3 (the stat-value check) is next.
- 2026-11-24: Section 50 done: the lap at 390 px from `whack` (fixed: the BEST tile's "0 of N" wrap, three games); the 1280 px lap from `lockpick` (clean); the `widow` check in the layout audit (clean on the tree; a probe with the odds rule removed reports three widows and exits 1). Review cursor is `blackjack`. Section 51 written (laps from `blackjack`, and a stat-value check).
- 2026-11-24: Section 50 item 2 done: lap 50 at 1280 px (blackjack, dig, gem3d, memory, slots, vaultrush): clean. Review cursor is `blackjack`. Item 3 (the lone-pill check in the audit) is next.
- 2026-11-24: Section 50 item 1 done: lap 50 at 390 px (catch, echo, lockpick, reaction, stack, strike) found the BEST tile of three arcade games wrapping "0 of N" onto two lines; fixed with a 480 px rule for `.mg-stat strong` in `css/app.css` (one line, scaled). Scan of 256 routes at 390 and 320 px: no stat value wraps. Layout audit at 320 and 390 px clean (exit 0). Review cursor is `lockpick`.
- 2026-11-24: Section 49 done: lap 49 at 390 px (firsttail, firsttailboost, plus3, plus3boost, threecolor, threecolorboost) found a lone pill in the odds rows of about thirty games; fixed with a 480 px rule for `.ck-pays` in `css/app.css` (two columns, the odd last pill centred across both). Every pill stays inside the 16px gutter; the layout audit at 320 and 390 px is clean (exit 0). Lap 49 at 1280 px (coinpattern, coinpatternboost, walk, walkboost, wheel, whack): clean. Review cursor is `whack`. Section 50 written (laps from `whack`, and a lone-pill check in the audit).
- 2026-11-24: Section 48 done: laps 48 at 390 px (doublepick, doublepickboost, pickrank, pickrankboost, triplepick, triplepickboost) and at 1280 px (pickcolor, pickcolorboost, picksuit, picksuitboost, rps, rpsboost): clean, no fix. The full `all` after the gutter change is clean (layout 256, contrast 516, keyboard 257; exit 0). Review cursor is `rpsboost`. Section 49 item 3 done: the layout audit has a `gutter` check (16px at 533 px and below); the tree is clean at 320 and 390 px, and a 12px probe fails with 5 findings. Items 1 and 2 of section 49 (the laps from `rpsboost`) are next.
- 2026-11-24: Section 47 done: the phone gutter is 16px (was 12px; `clamp(16px, 3vw, 28px)` on `.topbar` and `.view`). The game column measures 16px at 320 to 533 px and nothing scrolls sideways; the layout audit at 320 and 390 px is clean (256 screens and the lobby, exit 0); the top bar fits on one row at 320 px. Changelog line added. Section 48 is next: the laps from `eitherbigboost`, and a full audit after the gutter change.
- 2026-11-24: Section 46 done: lap 47 at 390 px (aceorkingboost, anypairboost, fivefacesboost, headsredboost, justonebigboost, topcardboost) and at 1280 px (acehuntboost, bothhighboost, bothlowboost, eitherbigboost, hightotalboost, nosixboost): clean, apart from the 12 px phone gutter (found on the Top Card Boost message). Picture-gap line added to `docs/lanes/README.md`. Review cursor is `eitherbigboost`. Section 47 written (the 16 px gutter).
- 2026-11-24: Section 45 done: review lap 46 (tailsevenboost, oddtotalboost, mixedcoinsboost, headshighboost, doublesboost, suithuntboost) clean; the full audit at 390 px is clean (256 layout, 258 contrast, 257 keyboard; exit 0); the picture gap is at least 10 px on all 100 pictures (`tools/ui/picture-gap.cjs`, committed; positive control at 11 px exits 1). No CSS changed. Review cursor is `suithuntboost`. Section 46 written.
- 2026-11-23: Section 44 done: the full audit at 1440 px is clean (256 layout, 258 contrast, 257 keyboard); review lap 45 (allsameboost, fourfacesboost, samehalfboost, sevenorelevenboost, threefacesboost, twofacesboost; 390 px): clean, except the face-tab row on the four face games, which sat flush on its picture (gap 0). Fixed: `body .ck-picks + .ck-screen { margin-top: 10px }` in `css/app.css` (gap 10 in fourfacesboost, threefacesboost, fivefacesboost and twofaces; audit clean on those at 320 and 390 px). Changelog line added. Cursor moved to `fourfacesboost`. Section 45 written.
- 2026-11-23: Section 43 done: 'Your numbers' at 320 by 568 is reachable (Close sticky, 476 to 522 px; the dialog covers the top bar as a modal does, and its rows scroll inside); the full audit at 1024 px is clean (256 layout, 258 contrast, 257 keyboard). Section 44 written.
- 2026-11-23: Review lap 43 (coinmatch3boost, doubleheadsboost, exactlytwoboost, fourdiceboost, longestrun, longestrunboost; 390 px): clean. Cursor moved to `doubleheadsboost`. Section 42 done: the keyboard audit at 390 px is clean (257 screens); the full audit at 320 px is clean (256 layout, 258 contrast, 257 keyboard). Section 43 written.
- 2026-11-23: Review lap 42 (cherryscatter, cherryscatterboost, fourdice, lowthreeboost, vaultkey, vaultkeyboost; 390 px): clean. Cursor moved to `fourdice`. Section 41 done: item 1 (lap 42) clean; item 2 (Gem Stack, above); item 3, the full audit at 1280 px: clean (256 layout, 258 contrast, 257 keyboard). Section 42 written.
- 2026-11-23: Section 40 item 2 done: Gem Stack's play area. A tap leaves the page put; a swipe on it panned the page by 165 px, so the screen takes no pan or zoom gesture now (scoped to `.game.gemstack`, because `.gs-screen` is shared with four other canvas games). Audit clean on the five canvas games at 320 and 390 px. Section 41 written.
- 2026-11-23: Section 39 done: item 1 (review lap 41: acefirst, acefirstboost, cardrunboost, dicerunboost, starpair, starpairboost; 390 px) clean; items 2 and 3 done (lobby search and Jump back in, measured and fixed). Cursor moved to `starpairboost`. Section 40 written.
- 2026-11-23: Section 39 items 2 and 3 done. Lobby search (REVIEW.md): 46 px tall, one scroll below the hero, the progress card and the filters (top at 1417 px at 390 by 844); position kept; evidence added, item left open. Jump back in (REVIEW.md): a lone 'Keno' chip on the last row at 320 and 390 px with four recent games; now a two-column grid on phones (`.jump-list` in `css/app.css`), two rows of two; one or three chips leave the odd one across the full row. Measured at 320, 390, 600 and 1024 px; quick lobby audit clean at 320, 390, 768 and 1024 px. Lap 41 still to take (the cursor stays at `cardrun`).
- 2026-11-23: Review lap 40 (cardrun, coinmatch3, dicerun, exactlytwo, lowthree, samehalf; 390 px): clean. Cursor moved to `cardrun`. Section 38 done: blackjack at 320, 390, 480 and 481 px (the 16:14 table to 480 px, Deal fold ok, contrast clean); the full audit at 1024 px clean (256 layout, 258 contrast, 257 keyboard). Section 39 written.
- 2026-11-23: Section 37 done. Blackjack on a phone (REVIEW.md, "could be larger"): the felt is 4:3 at 366 by 275 px at 390 px, and Deal ends at 641 px of 844 px, so there was room to grow it. `@media (max-width: 480px) { body .felt.is3d { aspect-ratio: 16 / 14 } }` (`css/app.css`): the felt is 366 by 320 px at 390 px, and Deal at 687 px. The first try (up to 560 px) put the felt at 461 px tall at 560 px and 396 px at 561 px, too sharp a step, so the rule stops at 480 px. Full audit at 390 px clean (256 layout, 258 contrast, 257 keyboard). REVIEW.md: evidence added under the blackjack item, left unticked; changelog line added. Section 38 written.
- 2026-11-23: Review lap 39 (aceorking, bothhigh, bothlow, headsred, sevenoreleven, tailseven; 390 px): clean. Cursor moved to `sevenoreleven`. Section 36 done: the full audit at 900 px is clean (256 layout, 258 contrast, 257 keyboard). Section 37 written.
- 2026-11-23: Review lap 39 not yet taken; the cursor stays at `headshigh` for the next lap. Section 35 items 2 and 3 done: Gem Swap cells 51 px square, Sic Bo bet buttons 56 px tall at 390 px. Both REVIEW.md items stay unticked, with the measurements added as evidence. Section 36 written.
- 2026-11-23: Review lap 38 (facepickboost, fivefaces, fourfaces, headshigh, threefaces, twofaces; 390 px): clean. Cursor moved to `headshigh`. Section 34 done: the full audit at 1366 px is clean (256 layout, 258 contrast, 257 keyboard). Section 35 written (REVIEW.md's Gem Swap and Sic Bo items, both measurable).
- 2026-11-23: Review lap 37 (bothblackboost, facepick, pickcard, pickcardboost, pickcoin, pickcoinboost; 390 px): clean. Cursor moved to `facepick`. Section 33 done: the lobby at 1280 by 800 (hero, daily and progress cards share their edges, nothing clipped); the full audit at 768 px is clean (256 layout, 258 contrast, 257 keyboard). REVIEW.md: the phone-width item was out of date (it cited 91 and 99 screens and a roulette, keno and lottery state from before the 44px work); it is updated to the current audit results and ticked, and the real-phone tap feel stays open. Section 34 written.
- 2026-11-23: Review lap 36 (bothblack, dicethirteen, dicethirteenboost, loneoneboost, nosix, smalldoubles; 390 px): clean. Dice Thirteen Boost's exact-13 chips sit 10 px below the picture (the picture-spacing rule covers them). Cursor moved to `bothblack`. Section 32 done: full audit at 320 px clean (256 layout, 258 contrast, 257 keyboard); full audit at the default widths clean (256 layout, 516 contrast, 257 keyboard). Section 33 written.
- 2026-11-23: Review lap 35 (doubleace, doubleaceboost, flushthree, flushthreeboost, quadheads, quadheadsboost; 390 px): clean. Chips at 320 and 360 px: rows of two or three, no single last-row chip. Full `all` at 1440 px: clean (254 layout, 256 contrast, 255 keyboard). Section 31 done. Section 32 written. The weekly usage limit reset during this section; no pause file was written, and the work resumed from the notes.
- 2026-11-23: Review lap 34 (allsame, anypair, eitherbig, justonebig, loneone, mixedcoins; 390 px): clean. Cursor moved to `allsame`. Section 30 done: the filter chips have no single chip on a last row from 390 to 1280 px (rows of 2 or 3 from 390 to 899; one row of five from 900 px); the full audit at 900 px is clean (252 layout, 254 contrast, 253 keyboard). Section 31 written.
- 2026-11-23: Review lap 33 (bigdie, bothbig, doubleheads, majoritycoins, odddie, tripleheads; 390 px): clean. Cursor moved to `bothbig`. Section 29 done. Item 2 (lobby middle widths): the tiles read as title, blurb, ENTER from 850 to 1040 px and the ENTER buttons are level. Found: the filter chips at 760 to 850 px left "Free play · 18" alone on the second row (four on the first). Fixed: from 481 to 899 px the filters are the same two-column grid as the phones, with "All games" on its own line (`@media (min-width: 481px) and (max-width: 899px)`, `css/app.css`). Measured: from 390 to 899 px every row has two or three chips and the last row is never single; from 900 px all five share one row. Section 30 written. CORRECTION, same day: the first version of the brace change broke the 560 px block (the ENTER and touch-target rules applied only from 481 to 899 px; the audit found 42 px targets at 320 and 390 px). It was committed and the ship was started, but the ship stopped on a merge conflict, so main never had it. The brace is fixed in f4d98a7, and the full audit at 390 px is clean on 252 layout, 254 contrast and 253 keyboard screens. The earlier line 'quick lobby audit clean' was wrong: the check was piped into `tail`, which hid its exit code.
- weekly figure: not visible (this session has no usage display to read, so it works as usual; the pause rule applies once the figure shows 98%).
- 2026-11-24: Section 44 items 1 and 2 done: the phone lap from bellbonus (six screens, clean; cursor twinboost) and the desktop lap from twinboost (six screens, clean; cursor alldiffboost).
- 2026-11-24: Section 44 item 3 built: `node tools/ui/audit.cjs centre` (a new mode) measures each game's stage at 1280 px against the centre of its controls. Positive control: a probe without the Pick a Box rule reports `pickbox` and `pickboxboost`, exit 1. Section 43 item 3 (the full audit) is still running in the background at the time of writing.
- 2026-11-24: Section 43 items 1 and 2 done: the phone lap from sixcount (six screens, clean; cursor pickthree) and the desktop lap from pickthree (one fault: Suit Hunt's card touched its suit buttons, 0px apart, now 14px in `css/scene.css`; cursor bellbonus). The full audit (item 3) was started in the background first.
- 2026-11-24: Section 42 done: the desktop lap from ladderboost (six screens, clean; cursor sixcount). Two checks committed: `node tools/ui/audit.cjs source` (no browser; clean on 386 files) and `tools/playtest/low-balance-toast.cjs` (Two Dice, Pick a Box and Lucky Five show "Not enough ₿ for that bet."). Both have positive controls that fail as they should. Section 43 written (the phone lap from sixcount is next).
- 2026-11-24: Section 42 item 1 done: the phone lap from reddog (six screens, five clean). Found: Two Dice's eleven totals left a lone 12 at 390 px; the label now has its own line and the totals come six to a row (four to a row at 340 px and narrower), `css/scene.css`. Audit clean on seven routes at 320, 360, 390 and 1280 px. Review cursor is ladderboost.
- 2026-11-24: Section 41 done: the phone lap from penalty (six screens, clean; cursor `triple`), then the desktop lap from `triple` (six screens; cursor `reddog`). Found: the Pick a Box grid and the dice pays panels sat in the left column at 1280 px, now centred in `css/scene.css`; the "dollar tokens" message in 94 games and three copy lines now say ₿ or "your balance" (commit dff0eac, cross-lane, one line each). Layout audit clean on 10 routes at 320, 390 and 1280 px. Section 42 written (the phone lap from `reddog` is next).

- 2026-11-23: Review lap 32 (luckyseven, luckysevenboost, oddtotal, pairparityboost, twinorsuit, twinorsuitboost; 390 px): clean. Cursor moved to `twinorsuitboost`. Section 28 item 1 done. Item 2 (tile band edges): the 12 px padding band reached only 1180 px and the tiles below 850 px are three columns of about 256 to 268 px, so the titles ran to three or four lines at 899 px (69 titles) and 900 px (26). Fixed: the lobby tile's title takes the full width and ENTER goes under the blurb from 850 to 1040 px (`@media (min-width: 850px) and (max-width: 1040px)`), with each title given two lines (`min-height: 3em`) so rows stay level; the narrower side padding now applies from 900 px at every width (one title was three lines at 1281 px). Measured 850 to 1920 px: no title past two lines, ENTER level in every row. Full `all` at 1280 px clean (251 layout, 253 contrast, 252 keyboard). Section 29 written.
- 2026-11-24: Section 40 done: the full audit all after the chip change is clean (layout 251, contrast 506, keyboard 252; DONE exit=0). Section 41 written (the phone lap from penalty, the desktop lap after it, the currency check).
- 2026-11-23: Review lap 31 (lowdice, lowdiceboost, over14, over14boost, pairparity, topcard; 390 px): clean. Cursor moved to `pairparity`. Section 27 done. Item 2 (tile titles at 768 px): clean, no title past two lines and PLAY level in every row. At 1024 px seven titles (European Roulette Boost, Over or Under Seven Boost, Cherry Scatter Boost and others) ran to three lines, because the PLAY button and the tile's side padding left the title 159 px in a 309 px tile. Fixed: in the 900 to 1180 px band, the tile's side padding is 12 px and the PLAY padding 12 px (`css/app.css`); no title is past two lines at 768 or 1024 px, and PLAY stays level. Full `all` at 1024 px after the change: clean (249 layout, 251 contrast, 250 keyboard). Section 28 written.
- 2026-11-24: Section 40 items 1 and 2 done: the phone lap from sicbo (clean) and the desktop lap from marbles. Found: dollar signs on the chips of 94 games (and one label in Two Dice); now ₿, and the audit's copy check reports dollar amounts too. Layout audit clean on 250 game screens and the lobby. Review cursor is penalty.
- 2026-11-24: Section 38 items done (see above). Section 39 done: a changelog entry for the review-lap fixes, and a layout audit clean on 249 game screens and the lobby. Section 40 written (the phone lap from sicbo, the desktop lap from marbles, a full audit).
- 2026-11-24: Section 38 done: the desktop lap from sicbo (clean); the Your numbers paragraph is fully visible when scrolled; the Paytable table sits inside its dialog at 320 and 360 px (its 12px overflow into the padding is deliberate; a scrollWidth check mistook it for a scroll; reverted the experiments). Review cursor is marbles.
- 2026-11-23: Review lap 30 (hightotal, oddthree, oddthreeboost, samesuit, samesuitboost, thirteenboost; 390 px): clean. Cursor moved to `samesuitboost`. Section 26 done: the Paytable and "Your numbers" at 768 by 1024 and 1024 by 900 px fit their screens (dialog inside, nothing clipped, Close 95 by 46 px). Section 27 written.
- 2026-11-23: Review lap 29 (aces5, aces5boost, faces, facesboost, redfiveboost, thirteen; 390 px): clean. Cursor moved to `thirteen`. Full `all` at 768 px (section 25 item 2, done): clean (248 layout, 250 contrast, 249 keyboard). The lobby's first screen (section 25 item 3, DECIDED): the first row of game tiles starts at 954 px at 1366 by 768, 1280 by 800 and 1440 by 900, because the hero, the daily card, the progress card and the filters come first. Decision: keep that order. The hero copy and the daily allowance are the lobby's identity, and the games are one scroll away; the alternatives (a compact progress card, which is the features lane's markup, or a "browse the games" link) would change the lobby's first impression, which the owner has set. Section 26 written.
- 2026-11-24: Section 37 done: the phone lap from threecard (six screens, clean); both dialogs at 768 px (640 px wide by design, titles on one line, Close 46 px); full audit all clean (layout 247, contrast 498, keyboard 248; DONE exit=0). Review cursor is sicbo. Section 38 written.
- 2026-11-23: Review lap 28 (alldiff, alldiffboost, neighbour, neighbourboost, redfive, tworeelboost; 390 px): clean, the prompts now break in balanced lines. Cursor moved to `redfive`. Section 24 done (item 1 lap 28, item 2 roulette decided, item 3 full audit clean). Section 25 written.
- 2026-11-23: Review lap 27 (rising, risingboost, stardoubleboost, twin, twinboost, tworeel; 390 px): clean except the game prompt. Twin Cards left "rank." alone on its last line, and the same happens in 45 of 220 games' prompts (`.dice-message`, shared). `.dice-message { text-wrap: balance }` in `css/app.css`: 0 of 220 after. Cursor moved to `tworeel`. Layout audit clean on twin, overunder, gemswap and dice at 320 and 390 px.
- 2026-11-24: Section 36 done: the tablet lobby (247 blurbs, none orphaned; all ENTER buttons inside their tiles at 768 and 1024 px) and the play-money card (centred, 640 px, back button 298 px). Section 37 written (the phone lap from threecard, the dialogs at 768 px, a full audit).
- 2026-11-24: Section 36 item 1 done: the desktop lap from horsesboost (six screens); the arcade play fields were left-aligned at 1280 px and are centred now (measured). Layout audit clean on 247 game screens and the lobby.
- 2026-11-24: Section 35 done (see the log line above). Section 36 written (the desktop lap from horsesboost; the tablet lobby's blurbs and ENTER buttons; the play-money page at tablet widths).
- 2026-11-24: Section 35 done: the phone lap from kenoboost (number pickers on one row; scoped after the audit caught Two Dice); the Jump back in heading is in Cinzel; the sound panel is inside the 1280 px screen with a brass slider focus ring (its labels stay sans, decided). Layout audit clean on 247 game screens and the lobby.
- 2026-11-24: Section 35 item 1 done: the phone lap from kenoboost (six screens): the six number pickers share one row at phone width (scoped to rows of exactly six after the audit caught Two Dice and Pick Three). Layout audit clean on 247 game screens and the lobby. Review cursor is horsesboost.
- 2026-11-23: Section 23 done. Dice Roll's Roll above the fold at 1366 by 768: it was 77 px below; the Roll button's bottom is now 757 px. On screens 820 px tall or less and 900 px wide or more, the roll number is 56 px and the felt and screen gaps are tighter (`@media (min-width: 900px) and (max-height: 820px)` in `css/app.css`); taller screens keep the game's sizes, and 390 px is unchanged. Picture still reads. Roulette: decided, not changed (section 24 item 2). Layout audit clean on dice and roulette at 320, 390, 1280 and 1366 px. Section 24 written.
- 2026-11-23: Review lap 26 (acehunt, bellbonus, doubles, stardouble, suithunt, wildtriple; 390 px): clean. Cursor moved to `stardouble`. Full `all` at the default widths: clean (246 layout, 496 contrast, 247 keyboard). Section 22 done (item 2 recorded as decisions, the two known limits above). Section 23 written.
- 2026-11-24: Section 34 done: the full audit all is clean (layout 246, contrast 496, keyboard 247; DONE exit=0). Section 35 written (the next phone lap from kenoboost, the Jump back in strip at 320 px, the sound panel on desktop).
- 2026-11-24: Section 34 items 1 and 2 done: the desktop lap from minesboost (six first screens, clean; the horse race's below-the-fold screen clean). Review cursor is kenoboost. A full audit all started in the background (item 3).
- 2026-11-23: Review lap 25 (coinstreak, coinstreakboost, diceduel, diceduelboost, pickthree, pickthreeboost; 390 px): clean. Cursor moved to `pickthreeboost`. The ladder's rung list sat flush on the message below it (gap 0 in coinstreak, coinstreakboost and ladder): `body .lad-rung { margin-bottom: 10px }`. Primary action at 1280 by 720 (section 21 item 2): dice, mines, roulette, dice duel and three card below the fold; at 1366 by 768: dice (77 px), roulette (232 px) and mines (68 px). Fixed: Mines, by limiting the grid width by the height left (`body .mn-grid`), so Start is at 754 px on a 768 px screen; 390 px unchanged. Recorded, not fixed (section 22 item 2): Dice Roll and European Roulette. Layout audit clean on mines, the ladder games and dice at 320, 390 and 1280 px.
- 2026-11-24: Section 33 done: the phone lap from plinkoboost (six screens) is clean; the copy check is standing in the layout audit. Review cursor is minesboost. Section 34 written (the desktop lap continues, its below-the-fold screens, and a full audit).
- 2026-11-24: Section 32 item 2 done: the 1280 px lap from scratchboost (six screens): eight games from main carried "Play money." again; swept. Audit: a copy check for "play money" in the lobby and every game screen (footer and play-money page excluded), negative control caught. Full layout audit clean on 246 game screens and the lobby. Section 33 written (the review lap from plinkoboost; the copy check stays in every run).
- 2026-11-23: Section 20 done. Review lap 24 (lucky5boost, overunderboost, samecolor, samecolorboost, sixcount, sixcountboost; 390 px): clean. Full `all` at the default widths: clean (244 layout, 492 contrast, 245 keyboard). Measured at 1024 by 900 px: the primary action of dice, coin flip, over or under, mines and dragon tiger is above the fold; blackjack's Deal was 49 px below it. Fixed: the blackjack 3D table's width is also limited by the height left for the header and bet panel (`body .felt.is3d` in `css/app.css`, 4:3 kept). Deal is at 874 px on a 900 px screen, 694 on 720 px; phones are unchanged (the table stays at full width there). Audit clean on blackjack and roulette at 320, 390 and 1024 px. Section 21 written.
- 2026-11-24: Section 32 item 1 done: the 390 px lap from hilo (six screens). Fixed: Mines' three mine counts on three columns (no lone "10 mines"), and a 12px gap above the High-Low Deal row. Layout audit clean on 246 game screens and the lobby. Review cursor is scratchboost.
- 2026-11-24: Section 31 done: the below-the-fold screens of the six sins are clean; the 390 px lap from gluttony (six screens) found two faults, both fixed: the Gem Rush 3D HD plaque's lone "HD" (now balanced) and High-Low's Deal button on the left of the table (now centred, measured). The progress card's level is in Cinzel (decided). Layout audit clean on 244 game screens and the lobby. Section 32 written (the lap continues from hilo).
- 2026-11-24: Section 30 done: a review lap of the six Seven Sins machines at 1280 px (first screens; plaques centred, nothing clipped); the tile frames and the phone lobby checked by eye. Section 31 written (the rest of the lap at 1280 and 390 px, and one decision about the progress card's heading).
- 2026-11-24: Section 29 done with no change: game notes 13 px and 2+ words on five games at 320 px; HUD labels 12 px on one line; chip values 16 px and unclipped. Section 30 written (a review lap at 1280 px from vaultboost, the tile frames, the phone lobby).
- 2026-11-24: Section 28 done: keyboard audit clean on 244 screens after the dialog change; the brand link and the game's Lobby link show a 3px brass focus ring. Section 29 written (note and HUD label sizes at 320 px, the bet chip values).
- 2026-11-23: Review lap 23 (ladder, ladderboost, overunder, sixsymbols, sixsymbolsboost, twodiceboost; 390 px): clean. Section 19 done. Mode buttons under the game picture sat flush on it (gap 0) in five games (overunder, coinflip, mines, dragontiger, dice); `body .ck-screen, .cf-screen, .mn-screen, .dt-felt, .dice-felt { margin-bottom: 10px }` in `css/app.css`. Layout audit clean on the six games at 320 and 390 px. Suit Hunt already had 12 px and is unchanged. Section 20 written.
- 2026-11-24: Section 27 done: `modal()` traps focus (Tab left "Your numbers" 33 times in 40 presses; now 0), and Escape returns focus to the opener in every dialog. The sound panel and the Paytable already returned focus correctly. Layout audit clean on 241 game screens and the lobby.
- 2026-11-23: Full `all` at 320 px: four contrast findings, all the slot taglines (`.win-lines`, 4.12 to 4.36:1 on the brass stages at 320 px: slots, slotsboost, vaultboost, vaultrush). Fixed in `css/app.css`: the tagline colour is `#fff6d6` (was the gold token), on every slot, which keeps the Envy override. Recheck clean on those routes at 320 px; the tagline reads at 390 px. The full run is repeated to confirm (section 19 item 2).
- 2026-11-24: Section 26 done: the play-money page is in the contrast audit (clean; a grey negative control is reported); Tab reaches its back button after 5 presses with a brass ring, and Enter returns to the lobby; Escape closes "Your numbers" and focus now returns to it (`js/ui.js`: `modal()` restores the opener's focus; before, focus fell to the body).
- 2026-11-24: Section 25 done: `audit all` clean on the current tree (layout 242, contrast 486, keyboard 243); the desktop lobby at 1440 px shares one 1060 px column; the daily title breaks as the best three-word break at 320 px (decided). Section 26 written: the play-money page is not in the contrast audit yet.
- 2026-11-23: Review lap 22 (lucky5, pickboxboost, reddog, reddogboost, tripleboost, twodice; 390 px): clean. Cursor moved to `reddogboost`. The lobby at 390 px after the casino look (section 19 item 2, done): the tiles, badges, ENTER buttons and hero sit inside their frames; one fault: the filter chips left "Free play · 18" alone on the last row. Fixed: on phones the chips are a two-column grid with "All games" on its own full-width line, so the other four fill two rows (`.filters` in the 480 px block, `css/app.css`), and `.filter { text-wrap: balance }`. Quick lobby audit clean at 320, 390 and 768 px. Note for the future: the grid assumes an odd number of filters with "All games" first; a sixth filter needs this rule rechecked.
- 2026-11-24: Section 23 done (see above). Section 24 done: the hero ring and tile motion stop under reduced motion; the Gem Rush plaque is centred on its cabinet at 1280 px; the Paytable title is balanced at 320 px (`.modal h2 { text-wrap: balance }`). Layout audit clean on 241 game screens and the lobby.
- 2026-11-23: Full `all` at the default widths, repeated: clean (layout 240 screens, contrast 482, keyboard 241). The Envy tagline fix (`css/scene.css`) holds. Section 18 done; section 19 written. Review cursor back at `pickbox`.
- 2026-11-24: Section 23 done: the tablet top bar keeps 36 to 40 px buttons (decided: WCAG AA is 24 px; the audit's 44 px is the phone rule), with the menu button now 36 px minimum between 561 and 1100 px; the 768 px bar is two visible rows with nothing clipped; the 1024 px bar is one row. Layout audit clean on 241 game screens and the lobby.
- 2026-11-24: Section 22 done: the footer's Play money link was 89 by 16 px (an inline link the tap audit skips); it is now 113 by 44 px. The audit covers `#/play-money` (sideways scroll at five widths, tap targets at the phone widths), with a negative control. Layout audit clean on 240 game screens and the lobby. Section 23 written (the tablet top bar).
- 2026-11-24: Section 21: item 1 blocked (owner decision, written up under Blocked); item 2 done (filter chips: one text run, 38 px beyond the text); item 3 done (subtitle centred on the title). Section 22 written: the footer's Play money link is an inline link the tap audit skips, so it is measured and fixed next.
- 2026-11-24: Section 20 done: tile blurbs (0 orphans at 320 and 390 px, from 55 and 62), the featured blurb ("return" was alone at 390 px), the five game notes (all 2+ words at 13 px). Found and left: 78 blurbs at 1280 px run to 3 or 4 lines (before and after; a copy decision for the owner). Layout audit clean on 240 game screens and the lobby. Section 21 written.
- 2026-11-23: Full `all` at the default widths: one contrast finding, the Envy tagline (4.46:1, pale gold on the green stage). Fixed: `html .stage.sin-envy .win-lines { color: #fff6d6 }` in `css/scene.css`, the sin's own stage rule. Rechecked: contrast clean on Envy, Wrath, Sloth, Pride and Greed; layout clean on those five at 320 and 390 px. The full run is to be repeated (section 18 item 2).
- 2026-11-23: Review lap 19 (bingo, gembreaker, gemstack, lottery, marbles, penalty; 390 px): clean. Review lap 20 (coinpusher, fivecard, gemswap, pachinko, pickbox, triple; 390 px): clean. Cursor moved to `pickbox`. Section 18 items 1 and 2 done (laps 19 and 20, both clean); section 18 item 3 running (the full default-width audit).
- 2026-11-24: Section 19 done: the hero at 768 px (text 326 px, COLLECT 46 px); the progress card's buttons balanced at 390 px ("settings" was alone); the stage plaques checked on screenshots at 320 px. Layout audit clean on 239 game screens and the lobby. Section 20 written (tile blurbs, the featured blurb, the game notes).
- 2026-11-24: Section 18 done: the hero eyebrow is 11 px at 390 px (was 10); "The Gaming Floor" is one line at 360 px and below ("Floor" was alone at 320 px); balance and bet numerals and the sound panel measured clean at 320 px. Layout audit clean on 237 game screens and the lobby. Section 19 written (tablet hero, the progress card's buttons, the game stage plaques).
- 2026-11-23: Review lap 18 (baccarat, craps, horses, horsesboost, sicbo, threecard; 390 px): clean, except Sic Bo's bet labels: "Small 4–10" broke after the dash (`.sb-bet { white-space: nowrap }`, `css/app.css`). Cursor moved to `craps`. Keno (section 17 item 2, done): on phones the count has its own line and Quick pick and Clear share the line below (`.kn-top > :first-child`, phone rule). Your numbers at 320 px (section 17 item 3, done): fits, nothing clipped; the session figure kept "₿0.00 · 0 rounds" on one line with a non-breaking space in the shared `js/main.js` line (one character). Section 17 done; section 18 written.
- 2026-11-24: Section 17 done: the info panels line up in every row at 1280 px; the filter chip's focus ring is now a white 2px ring at a 3px offset (an older rule later in `css/app.css` had overridden the first attempt). Layout audit clean on 236 game screens and the lobby. Section 18 written (small caps, balance numerals, the sound panel at 320 px).
- 2026-11-23: Keyboard at 1440 px clean (237 screens; section 16 item 1, done). Section 16 done; section 17 written.
- 2026-11-24: Section 17 item 1 done: the audit now checks the lobby's tap targets at 320 and 390 px (it had none). It found the Today's pick link at 20 to 39 px, now 44 px. Negative control confirmed. Layout audit clean on 235 game screens and the lobby.
- 2026-11-23: Review lap 17 (chuckaluck, dragontiger, keno, mines, plinko, scratch; 390 px): clean. Cursor moved to `chuckaluck`. Lockpick's lock digits (section 16 item 2, done): the digit boxes showed above the intro card at 390 and 1024 px; `.mg-stage:has(> .mg-overlay:not([hidden])) .lp-digit { visibility: hidden }` hides them while the card is open. Quick audit and contrast clean on Lockpick at 320 and 390 px.
- 2026-11-24: Section 16 done. The lede measured at 49 and 21 characters per line (no change). The COLLECT button is a full-width brass plate, 46 px, one line at 320 and 390 px (seeded claim). The tile ENTER buttons were 42 px at 320 px and are now 44 px on phones (`css/app.css`); the tap audit only measures at 390 px, which is why it missed them. Layout audit clean on 234 game screens and the lobby. Section 17 written (the tap audit at 320 px first).
- 2026-11-23: Review lap 16 (boostdice, coinflip, gemhd, girls, hilo, lust; 390 px): clean. Cursor moved to `hilo`. Slot taglines (section 15 item 2, done): the tagline under the reels (`.win-lines`, built in `js/games/slotkit.js`) left a single word on its last line on 9 of 14 slot screens; `.win-lines { text-wrap: balance }` in `css/app.css` leaves none. Quick audit of the slot routes at 320 and 390 px clean. Contrast at 1440 px (section 15 item 3, done): clean on 234 screens. Section 15 done; section 16 written.
- 2026-11-24: Section 15 done: orphans fixed with `text-wrap: pretty` (the hero lede ended on "hurry." alone at 320 px), the play-money back button balanced, the lobby heading row measured clean at 768, 1024 and 1280 px. Layout audit clean on 233 game screens and the lobby. Section 16 written.
- 2026-11-24: Section 14 done with no code change: the NEW and BOOSTED tiles show the focus ring; the filter chips are one line each at 320 and 390 px; the long desktop titles do not overlap their back link or subtitle. Section 15 written (orphans in the prose, the play-money page at 320 px, the lobby heading row).
- 2026-11-24: Section 13 item 3 done: `audit all` clean (layout 228 screens, contrast 458, keyboard 229). Section 14 written (focus rings on NEW and BOOSTED tiles, filter chips at 320 px, long titles on desktop).
- 2026-11-24: Section 13 items 1 and 2 done. Review lap 14 (blackjack, crash, roulette, Gem Rush Boost, Vault Rush Boost 3D, dice; 390 px): the slot title plaques were left-aligned after the font change, now centred (`.plaque`). Hero coin measured at 320 to 1280 px: clear of the words, inside the card. Cursor moved to `vaultboost`.
- 2026-11-23: Review lap 15 (envy, gluttony, greed, pride, sloth, wrath; 390 px): clean; each sin slot has its own backdrop colour, no violet fallback. Observation: the taglines leave "lines." alone on some sin slots (section 15 item 2). Cursor moved to `gluttony`. Roulette's 4px overflow (section 14 item 2): it is a transient during the 3D wheel's mount. The page is 390 px wide once settled, and the first sample after load is 394 px with no element box past 390 px. The audit now measures a third time after 3 seconds (`tools/ui/audit.cjs`, `overflowOf`), so a slow mount under load is measured settled, while a real overflow still persists and fails. Layout audit clean on 228 screens and the lobby. Intro cards at 1024 px (section 14 item 3, done): centred, legible, no board text through the card.
- 2026-11-23: `all` at the default widths: layout 1 finding, roulette at 390 px, 4px overflow. The same check run alone on roulette twice: clean both times. Recorded as the known mount flake (the 3D wheel mounts after the first paint, under load); item 2 of section 14 looks for its cause. Contrast and keyboard clean. Section 13 done; section 14 written.
- 2026-11-23: Review lap 14 (blackjack, crash, dice, roulette, slotsboost, vaultboost; 390 px): clean in the new look; the phone top bar's full-width "Your numbers" strip sits well. Cursor moved to `vaultboost`. The hero coin on phones (section 13 item 2, done): at 320 and 390 px it sits small in the top-right corner, above and clear of the eyebrow and the heading, inside the card.
- 2026-11-24: Section 10 done: the play-money link is the last thing on the lobby, a game, the blackjack table and progress at 390 and 1280 px (gap 0); the tile focus ring shows on a brass frame; game subtitles at 320 px are a full-width line under the title, not a three-line column. Layout audit clean on 225 game screens and the lobby.
- 2026-11-23: Section 12 done. Game-screen fallbacks (casino-look item 2, checked at 1280 px): Dice Roll shows the brass and ink frame on the felt; Gem Rush's purple around the reels is the game's own illustration (the art lane's), not a violet fallback. No change. Section 13 written.
- 2026-11-23: Review lap 13 (dig, gem3d, lockpick, memory, slots, vaultrush; 390 px): clean, except the intro-card leak below. Cursor moved to `vaultrush`. The leak was in the casino look's scrim, not the intro card: `css/scene.css` gives the intro overlays of the grid games a radial scrim that falls to 50% at the edges, so the board text showed through the card's top edge (Gem Dig, High Striker). The scrim edges are now 96 to 97% (`css/scene.css`, the three gradient stops), and while an intro card is open the board's own status line is hidden (`.mg-stage:has(> .mg-overlay:not([hidden])) > .mg-board > p`, `css/app.css`). Checked: Gem Dig and High Striker show no text through the card; the layout and contrast audits are clean on the five minigame routes at 320 and 390 px.
- 2026-11-24: Section 9 done. The phone top bar's "Your numbers" is a full-width brass strip at 560 px and narrower (the same tap height, label unchanged): layout audit clean on 224 game screens and the lobby. The coin dim on phones is a decision (kept, it sits under the lede otherwise). Section 10 written.
- 2026-11-23: Review lap 12 (catch, echo, reaction, stack, strike, whack; 390 px): clean in the new brass and ink look; the intro cards read. Observation for the features lane: on High Striker, the board's status line (`p.hs-status`) shows faintly through the top edge of the intro card; the intro scrim is now 97% (`.mg .mg-overlay`), and it still shows. Lucky Wheel labels (section 11 item 2, done): 4.5× and 12× read and do not touch the pointer; no change. Text floor at 1440 px (section 11 item 3, done): no visible text under 11 px on 224 routes. Quick audit of Lockpick, High Striker and Pick a Rank at 320 and 390 px: clean.
- 2026-11-24: Section 8 done. Contrast on `main` (d7974b7): clean on 448 screens at 390 and 1280 px. A run during a merge had conflict markers in the tree ("Unexpected token '<<'" on about 30 routes) and is not counted. Toast over Close at 320 px: fixed with `pointer-events: none` on `.toast`; negative control confirmed.
- 2026-11-23: `all` at 1024 px clean (layout 220 screens, contrast 221, keyboard 221). Section 10 done. Section 11 written.
- 2026-11-23: Review lap 11 (coinpattern, coinpatternboost, firsttailboost, walk, walkboost, wheel; 390 px): clean. Cursor moved to `wheel`. Observation, not changed (the wheel is the features lane's canvas art): on Lucky Wheel the labels of the two smallest segments (4.5× and 12×) are cramped where they meet the pointer. Your numbers at 390 px scrolled to the limits (section 10 item 1, done): the limit fields, the Save and Close buttons and the break buttons sit inside the dialog with no overlaps.
- 2026-11-24: The casino look (Cinzel and EB Garamond, ink and brass, a members' salon lobby, "Welcome to the House"). Play money moved to `#/play-money`, linked from the footer; the helpline is removed (owner's request). Layout audit clean (lobby and 216 game screens). Contrast: re-run after two fixes (baccarat's Player label, marble numerals); result on the next line.
- 2026-11-23: Review lap 10 (firsttail, plus3, plus3boost, rpsboost, threecolor, threecolorboost; 390 px): clean. Cursor moved to `firsttail`. Sound panel at 1024 px (section 9 item 2, done): opens under the top bar (63 px; "Your numbers" ends at 50 px), Escape closes it and focus returns to the options button. "Your numbers" dialog at 390 and 1280 px (item 3, done): fits, nothing clipped, Close is 80 by 48 px. The dialog scrolls inside itself (the note and the limits sit below the fold). One fix: the session figure read "₿0.00· 0 rounds" (a missing space in the shared `js/main.js`; minimal change, one space). Section 9 done; section 10 written.
- 2026-11-23: `all` at 1440 px clean (layout 217 screens, contrast 218, keyboard 218). Section 8 done. Section 9 written.
- 2026-11-23: Review lap 9 (pickcolor, pickcolorboost, pickrankboost, picksuit, picksuitboost, rps; 390 px): clean. Cursor moved to `rps`. Progress card at 320 px (section 8 item 2, done): the two buttons stack with their gap and nothing passes the card edge; "Today's pick" ended in a lone word ("once"), so the pick link has `text-wrap: pretty` (`css/app.css`).
- 2026-11-23: The widest desktop lobby (section 7 item 1, done): at 1440 px the content stays in its 1,000 px column, and the hero, the progress card and the games row share its edges; no stretched band. The two buttons under the progress card touched at 1440 px (inline elements, no gap); `.pg-card a.pg-open { margin: 0 10px 8px 0 }` in `css/app.css`. Section 7 done; section 8 written.
- 2026-11-23: Owner's rule, applied to every lane through the shared rules: at 98% of the weekly usage limit, stop, write the notes, create `.claude/USAGE-PAUSE`, merge to `main` and end the turn; do no work until the weekly limit resets, then delete the file and resume (`docs/lanes/README.md`, "Weekly usage limit: stop at 98%"; `CLAUDE.md`; `tools/lane-keepalive.sh` lets the turn end while the file exists).
- 2026-11-23: Review lap 8 (doublepick, doublepickboost, eitherbigboost, pickrank, triplepick, triplepickboost; 390 px): clean. Cursor moved to `pickrank`. Text floor (section 7 item 2, done): no visible text under 11 px at 390 px (216 routes) or 1280 px (216 routes) after two fixes: the top-bar "PLAY MONEY ONLY" tag was 10 px on every route (now 11 px, `.brand-tag`), and horse numbers were 10 px at desktop widths (now 12 px at every width). At 768 px the 12 px floor was already clean.
- 2026-11-23: Full `all` at the default widths: clean (layout 216 screens, contrast 434, keyboard 217). Section 6 done. Section 7 written.
- 2026-11-23: Progress card at 768 and 1280 px (section 6 item 1, done): clean; at 768 the two buttons wrap onto separate lines because the card is full width and they are wide, which is fine. The full progress page (`#/progress`) at 390 and 1024 px (item 2, done): clean; 390 is one column, 1024 is a two-by-two grid. Running now: the full `all` at the default widths (item 1).
- 2026-11-23: `all` at 320 and 768 px clean (layout 216 screens, contrast 434, keyboard 434). Section 6 item 1 done. Jump back in at 1024 px: the strip fits above the progress card with room to spare; the card's "Today's pick" link ran inline into the first action button at 1024 px (no gap), so `.pg-card a.pg-pick { display: block }` puts the link on its own line at every width (`css/app.css`, top level). Computed display confirmed as block.
- 2026-11-23: Review lap 7 (acehuntboost, bothhighboost, bothlowboost, fivefacesboost, hightotalboost, nosixboost; 390 px): clean. Cursor moved to the printed next cursor, `nosixboost`. Running: `all` at 320 and 768 px (section 6 item 1).
- 2026-11-23: Section 5 done. Contrast at 1024 px clean on 217 screens. Keyboard at 768 px clean on 217 screens. Small text at 1024 px: decided (see above). Section 6 written.
- 2026-11-23: Small text at 1024 px: the scan lists 11px desktop labels (`.label`, 207 routes) and a few 10 to 11px items (horse numbers, pachinko bin labels, dice scale, wheel headers) that are phone-sized rules now applied to 768 px and below. Decision: the 12 px floor covers phones and tablets; desktop small caps stay at 11 px. Recorded; not changed.
- 2026-11-23: Section 4 done. Contrast at 768 px: clean on 213 screens. Small text at 768 px: 11px labels (259 lines on 203 routes), horse numbers, pachinko bin labels, the dice scale and the wheel's table headers were under 12 px. The phone size rules now apply up to 768 px (`css/app.css`), and the rescan finds no visible text under 12 px on 212 routes. Layout audit at 768 and 320 px clean on 212 screens. Section 5 written.
- 2026-11-23: Review lap 6 (aceorkingboost, anypairboost, headsredboost, justonebigboost, suithuntboost, topcardboost; 390 px views): clean. Lobby PLAY buttons (section 4 item 2): they were centred over the title and blurb, so a wrapped title ("European Roulette" at 1024 px) moved its PLAY button 12 to 25 px below its row. `.tile-play { align-self: start }` in `css/app.css`: every row is level at 390, 768, 1024 and 1280 px (measured: spread 0 in every row).
- 2026-11-23: Review lap 5 (doublesboost, fourfacesboost, headshighboost, mixedcoinsboost, oddtotalboost, tailsevenboost; 390 and 1280 px): clean on the four phone views checked (Lucky Doubles Boost, Four Faces Boost, Heads and High Boost, Mixed Coins Boost). Cursor moved to the printed next cursor, `doublesboost`. The printed value is the one to pass as `--after`; copy it from the output rather than working it out.
- 2026-11-23: Minigame headers (item 5, decided): leave as they are. The minigames are the features lane's screens with their own header (a pill back button and the title on one line, no subtitle), so matching the game header would change another lane's design. Recorded here; not revisited unless the features lane asks.
- 2026-11-23: Mini-game intro card (item 6, decided): the scrim over the game is 94% (was 82%), so the controls under the card no longer show through its copy. Decision: the card keeps its transparent frame (no solid panel); the scrim does the work. `.mg .mg-overlay` in `css/app.css`. Contrast clean on Lockpick and Pick a Rank at 390 px; layout audit clean on 208 screens and the lobby.
- 2026-11-23: Sound panel keyboard path (item 7, done): Enter opens it, Tab goes through Music, Sound effects and the volume slider, each with a focus outline. Toast on phones (item 8): the toast was centred with `left: 50%` and no width, so at 320 px it had 160 px and wrapped into a tall oval over the Dice slider and stats. It now spans the screen inside the 16px gutters on phones (`.toast` in `css/app.css`). It still covers the stat boxes for a few seconds; no action button or bet row is covered.
- 2026-11-23: Sound panel on phones (item 6): opens under the top bar at 320 and 390 px, clear of "Your numbers". Escape did not close it; added one shared-file listener in `js/main.js` (Escape closes the panel and returns focus to the options button). Retested: closes at both widths.
- 2026-11-23: Section 3 items done: tile art at 320 px (clean: badges, art and PLAY inside the frames; the filter chips wrap into a ragged set of rows, which is acceptable); lobby Tab order (219 controls reached in order, no backward jumps, none missing); game headers at 1024 px (six screens, clean, except the minigame header style noted in item 5).
- 2026-11-23: Keyboard at 320 px clean on 206 screens (section 3 item 5, done). Small text at 320 px: no visible text under 12 px on any of 205 routes (item 6, done). Items renumbered: lap 5 stays item 4; the new items 5 to 7 are the tile art at 320, the lobby Tab order and the game headers at 1024.
- 2026-11-23: Contrast at 320 px: clean on 206 screens (section 3 item 8, done). Added items 5 and 6 (keyboard and small text at 320 px).
- 2026-11-23: Decisions, no code change. (a) "Your numbers" on phones stays right-aligned under the options button, so its edge lines up with the button above it; no overlap at 320 or 390 px. (b) The empty band in the desktop Daily tokens card is the hero's height; "FEATURED TODAY" is anchored to the bottom so its edge lines up with the hero's bottom edge. Both are recorded here and not revisited unless the layout changes.
- 2026-11-23: Section 3 items 4 and 5 (the "Jump back in" strip at 320, 390 and 1280 px: three chips wrap onto two rows, no sideways scroll, clean; no change needed). Progress card top row wraps on phones so "Level 1 · Newcomer" stays on one line at 320 px (`.pg-card-top`, `.pg-level` in `css/app.css`).
- 2026-11-23: Tablet lobby (768 and 1024 px) reviewed: clean layout. Found on the way: the lobby's claim card had a "GET ₿500.00 MORE" button (added by commit `ed4d431`), which adds tokens at any time with no limit or cooldown. That is an instant refill, which CLAUDE.md says stays left out, so the button and its README bullet and changelog line are removed (the lobby is this lane's file). Cross-lane, for the features lane: `grantExtraCoins` and `EXTRA_COINS` in `js/store.js` now have no caller and should be deleted there; left in place because the file is not ours.
- 2026-11-23: Review lap 4 (allsameboost, samehalfboost, sevenorelevenboost, smalldoublesboost, threefacesboost, twofacesboost at 390 and 1280 px): clean. The face pickers in the two-face and three-face games read well with the chosen faces filled gold. Section 2 is done; section 3 is items 5 to 7 above.
- 2026-11-23: `all` clean on the full set: layout 201 screens, contrast 404 (202 screens at two widths), keyboard 202. Section 2 items 5 and 6 are done. Next section below.
- 2026-11-23: The first full `all` run found 5 contrast lines. Triage: (a) three horse numbers (`.hr-horse`): the sampled box takes in the horse art's dark outline; the digit stands on gold, cyan or red (5.7:1 or more), so the class is in `CONTRAST_EXEMPT` with that reason. (b) "Try this code" on Lockpick: the game's intro card (`.mg-overlay`, an 82% scrim) is open at load, and the controls under it are covered, not usable. The audit now skips text under an open overlay or modal unless the text is inside that overlay; the overlay's own text is still measured. Retest: clean on both screens. Full `all` run repeated (see the commit).
- 2026-11-23: Keyboard pass at 390 px: clean on 202 screens (section 2 item 5, done). Added `node tools/ui/audit.cjs all --report FILE`, which runs the layout, contrast and keyboard checks in turn and exits 1 on any finding (about eight minutes; in the background). Positive controls were run for each check earlier (see their log lines); `all` was tested on two screens and is running on the full set.
- 2026-11-23: Layout audit found the Pick a Rank buttons (`pickrank`, `pickrankboost`, from main): unstyled, 26 by 30 px. Styled as tiles in `css/app.css` (`.pr-rank`, 44px, chosen rank filled gold), same pattern as the Double Pick faces. Audit clean on both screens at 320 and 390 px.
- 2026-11-23: Hero eyebrow at 320 to 360 px: 11px on two balanced lines in a rounded box (`@media (max-width: 360px)` after the phone rules in `css/app.css`), so the pill clears the coin (the coin sits behind its edge) and no word is left alone. Design choice recorded: the one-line pill was 10px because the line is wider than the card at 320 px. Lobby at 390 px unchanged. Layout audit clean (see the commit).
- 2026-11-23: Review lap 3 (bigdieboost, bothbigboost, doubleheadsboost, majoritycoinsboost, odddieboost, tripleheadsboost, at 390 and 1280 px): clean on the screens looked at (Double Heads Boost and Majority Coins Boost at 390 px in full). Fix: the game note under the controls ends with one word alone on 32 of 188 games at 390 px ("money." on its own line). `.game p.hint { text-wrap: pretty }` leaves 0 (measured with the orphan script, `SEL='.game p.hint'`).
- 2026-11-23: Section 2, item 4 done: lobby badges (NEW, BOOSTED, FREE PLAY) are 11px on phones (were 10px). Found on the way: the hero's "CRYPTO TOKENS · PLAY MONEY ONLY" pill (10px on phones) sat over the hero coin at 320 px, with the coin showing through the text. The pill background is now more opaque (rgba 20, 8, 50, 0.82). Known limit: the pill stays 10px on phones, because at 11px its one line is wider than the 320 px card; a two-line pill would fix it and is a separate decision.
- 2026-11-23: Section 2, item 4 done: no visible text under 12 px at 390 px on any of 197 routes (the scan in `$scratchpad/textsize.cjs`). Phone rules in `css/app.css` for horse numbers, baccarat odds, pachinko bin labels, the wheel's table headers and the dice scale. The audit found a real miss on new games from main: Double Pick and Triple Pick faces were unstyled 30px buttons (tap targets). They are now 52px tiles on phones (`.dp-face`), with the chosen face shown filled gold. Layout audit clean on 197 screens and the lobby.
- 2026-11-23: Section 2, item 4 (part): keno numbers on phones are 14 px (were 10 px at 390 px; the clamp in `keno.css`), and the small labels (`.label`, BET, BALANCE, TOTAL BET) are 12 px on phones (were 11 px). Keno text fits every cell at 320 to 561 px. Layout audit clean on 192 screens. Text-under-12 px scan: from 6 lines in keno and labels down to the five listed in item 4.
- 2026-11-23: Review after `cherryscatterboost` (Four Dice Boost, Longest Run, Longest Run Boost, Exactly Two Boost, Coin Match Three Boost): clean at 390 and 1280 px. Fix: the game subtitle in the header wrapped with one word alone on its last line on 90 of 170 screens at 390 px ("Single / zero · 35:1", "102% / return"). `.game-head > .small { text-wrap: balance }` leaves 2 (both two-word subtitles that cannot split better). Measured with `$scratchpad/orphan.cjs`; layout audit clean.
- 2026-11-23: Rules changed by the owner: a finished section of the backlog is merged to `main` at once and the next section starts in the same turn (`docs/lanes/README.md`, "Keep moving: merge at every section"; the Stop hook text says the same).
- 2026-11-23: Contrast re-run on the merged tree (173 routes at 390 and 1280 px, 346 screens): clean. Screenshot review after `starpair`: Vault Key, Vault Key Boost, Cherry Scatter, Cherry Scatter Boost and Lowthree Boost at 390 and 1280 px. No clipping, overflow or cramped text. Vault Key's 4 cards and 3 doors are two separate centred rows, which is the design and not a fault; the cards are small on desktop, which is left as it is.
- 2026-11-23: Reduced motion checked in the headless browser with `reducedMotion: 'reduce'`. The ambient gold dust is off (`js/fx.js` checks at start), the global rule in `css/app.css` cuts CSS animations and transitions, and the lobby tile hover still lifted 6px and swept its shine across the tile. Fixed: under reduced motion a hovered tile stays where it is and its shine stays at rest; the gold frame and glow still show the hover. Verified: normal hover unchanged (lift 6px, shine sweeps), reduced hover has no transform on the tile and the shine at -378px (off the edge).
- 2026-11-23: Keyboard audit added as `node tools/ui/audit.cjs keyboard --report FILE`: Tab through every screen, every visible control must be reached, and each focused control must show an outline. Clean on 173 screens at 1280 px. A positive control (the global focus ring removed in a scratch copy) reports 13 controls on two screens, so the check can fail. A focus test that compares the outline before and after focus was dropped: the selected roulette chip already has a gold outline, so it cannot tell the two states apart.
- 2026-11-23: Contrast audit added as `node tools/ui/audit.cjs contrast --report FILE` (see `docs/lanes/README.md`). It samples the pixels behind each line, not the CSS colour, because the lobby and most games sit on gradients and art. The first full run flagged real text and was fixed: the roulette zero (green lightened to 4.5:1), the roulette "TOTAL BET" and other muted labels (`--muted` lightened from `#b3a8dc` to `#d0c8f0`), the "NEW"/"BOOSTED"/"FREE PLAY" badges (text darkened). Card suits in the hero art are `aria-hidden` (decoration). Result: clean on 302 screens at 390 and 1280 px.
- 2026-11-23: Lobby speed tried and not kept. `.tile { content-visibility: auto; contain-intrinsic-size: auto 300px }` with 150 tiles, median of 5 loads: layout and style time fell (390px: 41 to 16 to 23 ms layout; 1280px: 45 to 22 ms), but total task time did not (390px 1783 to 1897-2126 ms; 1280px 2133-2225 to 2003-2288 ms), and the page height moved (390px 48109 to 50207 px; 1280px 16564 to 17085 px). Fails the standing rule (faster and nothing shifts), so the rule is not in `css/app.css`. Benchmark: `$scratchpad/lobby-perf.cjs`.
- 2026-11-23: Lottery numbers are 44px or more at every phone width from 320px to 480px (panel padding and gaps shrink first, so 7 columns still fit 388px and wider; 6 columns from 340px, 5 below). `.lt-num` is out of `KNOWN_LIMITS`, which is now empty.
- 2026-11-23: Roulette on phones (560px and narrower) is a vertical table: dozens left, numbers 1 2 3 in three columns, even-money bets right, 0 on top and the 2:1 bets at the bottom; all 49 spots are 44px or more at 320 to 560px, nothing overlaps, no sideways scroll. The numbers flow into the grid in page order with `grid-auto-flow: row dense` and nth-child picks the column, so a change to the order the game appends its spots (zero, 36 numbers, 3 column bets, 3 dozens, 6 even-money bets) needs the same change in `css/app.css`. `.rt-grid .spot` is out of `KNOWN_LIMITS`. The Tab order follows the page order (3, 2, 1, 6, 5, 4 ...), not the picture; keyboard audit item covers it. 561 to 700px keeps the scaled wide table.
- 2026-11-23: Keno cells are 45px or more at every phone width from 320px to 561px (7 columns from 394px, 6 from 345px, 5 below; the board scrolls down, never sideways). `.kn-cell` is out of `KNOWN_LIMITS`.
- 2026-11-23: lobby screenshot review at 390px and 1280px: the idle sound meter no longer reads as "..." (each bar rests at its own height); the phone hero coin sits whole beside the eyebrow badge instead of behind it. Audit clean.
- 2026-11-22: audit tool and ship tool added. First full audit: 142 screens, 15 findings (14 Paytable button rows 8px past the
  dialog edge at 390px; Star Pair tiles 20px past the edge at 320px). Fixed in `css/app.css`; audit clean.
- 2026-11-22: earlier sweeps of 91, 99, 122, 130, 135 and 140 screens at 320px and 390px were clean after the fixes above.
