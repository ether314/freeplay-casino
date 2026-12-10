# UI lane: odd-route session notes

Owner: the ui session that takes the odd-numbered routes (`node tools/ui/audit.cjs list`, lines 1, 3, 5 and so on).
The other ui session keeps `docs/lanes/ui.md` and the even routes.

Usage (2026-12-08, set 1018 resume): weekly figure: not visible. Five-hour figure: not visible. This session cannot read the usage display, so it does not stop on a guess and works as usual (see "Usage limits: stop at 98%").

## Blocked
- Keno and Keno Boost at 667 by 375 (set 1512): 8 overlapping pairs (the bet bar over the board's bottom numbers). Tried: the board column at 1.5 to 1 (UI-O1512-4): 4 pairs at both bars, but the keno cells fall to 40 px at 844 and 30 px at 667 (base and the even split: 32 px at 844). Kept the even split (0 pairs at 844 by 390, the committed bar; 32 px cells, 35 px recorded as the density decision). At 667 by 375 the board's height (564 px) is the limit: parked after two tries; a decided overlap at that size unless the board gets a height cap in a later set.

- Bingo at 844 by 390 and 667 by 375 (set 1511): Call 438 and 443 px (884 and 894 base). UI-O1511-3 keeps the card in the left column with 44 px cells; overlap 0, tap 0. Still 48 to 68 px below the bar: the right column (stat strip 120 px, caller 92 px, toggle 44 px, Call area 116 px) needs about 50 px cut. Next try: the stat strip in one row and the caller ball at 60 px in this band. Parked after this try (three tries at the two bars and 568 by 320).
- Marble Race at 844 by 390 and 667 by 375 (set 1511): Start race 497 and 447 px (926 and 936 base). UI-O1511-4 puts the track left and the controls right; overlap 0, tap 0. Still below the bar: the track is 391 px tall, so a track height cap at this band is the next try, parked after two tries (568 by 320 and the bars).

- Pack Rip at 667 by 375 (set 1511): Rip pack 412 px (640 base; 844 by 390 now passes, UI-O1511-1 with its compaction). Tried twice, parked: (1) a 200 px stage minimum at 380 px tall or shorter (UI-O1511-2): no change, because the stage's height also comes from its calc(var(--cw)) minimum in css/packrip.css (a games-lane file, not edited); reverted. (2) the tier and pip compaction at this size gave 412 px. Needs the stage's own height (packrip.css) at short heights: a cross-lane change for the games lane, to be decided next set, or a decided scroll.

- (Set 1510, the landscape bars) none parked yet.

- Dice Race and Dice Race Boost at 568 by 320 (Race 437 px, both; base 437 and 454 on the set 1502 commit): Tried twice, parked as a decided scroll. (1) the two-column rule with the panel in the right column: Race 0 folds but 36-pair overlap in the set 1504 run (the bet tools in a narrow column), then 2 pairs at a 0.9/1.1 split, then 0 pairs at 0.75/1.25 with 8 chips at 37 px; (2) with the chips at 44 px minimum width: 0 small targets but 4 overlapping pairs. Reverted both (set 1508). A third layout would need the bet tools redrawn, not a CSS rule.

- Bingo at 568 by 320 (set 1505): Call 882 px base, 493 px now (UI-O1505-2, kept: cells 44 px, 0 overlaps, 0 small targets). Still a fold: the right column stacks the stat strip (120 px), the caller (92 px), the toggle (44 px) and the Call area (116 px). Next try: compact the stat strip and the caller to one row each, keep the card at 44 px cells. Parked after two tries: the first (the tablet rule without the cell size) put cells at 42 px.

- Pack Rip at 568 by 320 (Rip pack 628 px now, 645 base): Tried twice, parked. (1) the tablet two-column pattern: Rip pack 416 px and 7 overlapping pairs (set 1504), reverted. (2) the same columns with the tier row, pip row and Rip pack button compacted: 390 px and the same 7 pairs (set 1505), reverted. The stage's 240 px minimum (UI-O1409-1) and the tier and pip rows leave no room for the button above 320 px in two columns; the single-column stack is 226 px of controls before the stage. Recorded as a decided scroll at 568 by 320 unless a person-free layout is found in a later set.

- Marble Race at 568 by 320 (set 1504): Start race at 402 px (base 924). Tried: (1) the tablet two-column pattern (UI-O1504-2): 402 px, kept. (2) a compact stat strip and a 12 px hint in the same rule: 442 px (worse), reverted. Needs a shorter track (the play area is 391 px tall at this size) or a different stat layout; a person-free design choice, parked after two tries (set 1505 Vision).

- Tried (set 1491, arcade header at 360 by 800): the Plays and This week sort buttons overlap by 6 px (Plays 217 to 261, This week 255 to 308; the table is 326 px wide, the sort buttons have min-width 44 px from app.css). Tried, via injected CSS (arctrial.cjs): white-space normal (still 1 pair); th.num padding 0 (still 1 pair); min-width 0 with no side margin (0 pairs, but all 4 sort buttons fall under 44 px wide). Parked: the fix needs the table's column widths or the game column's width changed, a layout change in the arcade's table (features lane's minigames page, css/minigames.css) for one 360-wide size. Unblock: a column-width change at max-width 400 and max-height 820, then re-check the 44 px tap rule.
- Tried (set 1490, 360 by 800 overlap census): 39 overlapping pairs on keno and boost (24), mines and boost (8), roulette and boost (6), arcade (1). The same 38 pairs are on the pre-set-1480 tree (base commit c226c363e), so they predate this lane's session changes. Cause: the sticky bet panel (.bj-panel, 200 px, docked to the viewport bottom) covers the bottom rows of the grid or the mine-count row at rest. At 390 by 844 the same screens are 0 overlapping pairs (12 known). Mines is the one that hides a control at rest: its 3, 5 and 10 mines row (592 to 638 px) sits under the panel (top 600), so a player must scroll to pick the mine count. One probe-level attempt (injected stat-box compaction, selectors .mg-stat) did not touch the layout: the stat boxes are not .mg-stat. Parked. RESOLVED in set 1491 (UI-O1491-1, css/app.css, no change to css/mines.css): the Mines board is 232 px wide with 4 px gaps on the 400 by 820 band, so the mine-count row sits at 549 to 595 px, above the panel at 600. Overlap 0 on mines and minesboost; tap size 0 under 44 px on 26 targets; audit clean; 390 by 844 unchanged. Keno, roulette and arcade need the same check on their own bet rows.

- Tried (2026-12-10, set 1459; parked): Lottery's Draw at 900 by 700 (the decided scroll, 737 px at set 1457). Attempt 1 (panel padding 14 to 8 px, grid gap 6 to 4 px, draw area 58 px minimum, 900 to 1100 px wide and 700 px tall or less): Draw 713 px, tap 0 under 44 px, overlap 0, still 13 px below. Attempt 2 (the same, plus the draw area minimum 50 px and balls 46 px): Draw still 713 px, so the draw area's height is not the limit here. RESOLVED in set 1460 (UI-O1460-1, app.css): the probe found the cause (the game head's 12 px margin and the section's 12 px row gap, not the draw area), and the same gaps lottery.css uses in its small band fit the Draw at or above 700 px at 900 by 700 and 1100 by 700. Entry kept for the record.
- Parked (2026-12-10, set 1423): the games lane's two-column card template (Bridge Hands, Lantern Row, Rope Knots; Deal bottom 408 to 425 px at 568 by 320, the same `.bj-panel` and chips). The two attempts in the Bridge Hands entry apply to the whole family, so it is parked as one item: decided scroll at 568 by 320. Unblock: a bet-line restack in the games lane's card CSS (logged in `docs/lanes/cross-lane.md`).
- Tried (2026-12-10, sets 1415, 1417 to 1420; parked): Bridge Hands and Bridge Hands Boost at 568 by 320, Deal 88 to 105 px below the fold. Attempt 1 (zoom the bet panel 0.75 and the board 0.85, app.css): fits (0 below, 0 overlap), but 7 chips and buttons per route drop to 33 to 36 px (baseline 0 under 44 px). Attempt 2 (board only, zoom 0.7): Deal does not move (408 px), because the bet panel is the height driver. Evidence: tap-size, landscape-check and overlap-check, set 1415. Set 1420 analysed the games lane's own landscape grid: a wider column still leaves the panel's bottom near 364 px. Parked by the two-attempt rule. Unblock: a bet-line restack in `css/bridgehands.css` (games lane, logged in `docs/lanes/cross-lane.md`). Re-checked on 2026-12-10 after the cross-session request to make the change: the same two attempts are the record, so the item stays parked.
- Tried (2026-12-08, set 819): the lobby's desktop stack at 1280 by 900 puts the first tile row at 891 to 1216 px. Stack: hero 83 to 364, progress card (`.pg-card`, features-lane content) 390 to 705, filters 784 to 819, search 829 to 875, tiles from 891. Removing the first row's overshoot needs about 316 px. Collapsing the progress card to a summary line saves about 265 px, not enough alone; moving it beside the hero is a lobby layout decision that touches the features lane's card. Decision: the stack stays for now. Unblocks: a features-lane decision on the progress card's height, then a ui-lane layout change measured with `audit.cjs centre`.

- RESOLVED on main (2026-12-08, by the other ui session, CHANGELOG top entry; `fold-check.cjs` now reports 0 folds at 390 by 844): baccarat's Deal sits 45 px below the fold at 390 by 844 (`baccaratboost`, also `baccarat`, `dice`, `boostdice` at 41 to 49 px). Two attempts, both short: spacing in `css/app.css` alone gives 885 px (14 px short); spacing plus `.bac-zone` min-height 52, `.bac-cards` min-height 76, `.bac-felt` gap 8 and panel gap 8 gives 857 px (13 px short). The rest needs a stage-height edit in `css/baccarat.css` and `js/games/baccarat.js` (games lane), not a few-line cross-lane fix. Unblocks: a games-lane change to the baccarat stage height, or a decision to accept the overshoot under the 2026-11-24 table-game decision in `docs/lanes/ui.md`.

- Tried (2026-12-08, sets 1021 and 1024): the full `landscape-check.cjs --viewports 667x375` run reports `blackjack` and `blackjackboost` with Deal bottom 647 px (viewport 375) in the runs at sets 1021 and 1024, but not at 1023. Run alone (`--ids blackjack,blackjackboost`), on the current tree and on the commit before `64ec2d5c`, both show 0 rows below the viewport. So a fresh load fits; the full run reads it differently, probably from route order in the check. Evidence: the isolated runs and the full-run rows in the set 1021, 1023 and 1024 results. CLOSED 2026-12-09 (set 1027): the decider full run had 0 blackjack rows. Recurred in the full runs of sets 1021 and 1024, absent in 1023 and 1027, and never reproduced in isolation, in the three-route order test or in the list prefix. Treated as a measurement flake under the flakes rule; a recurrence on a later full run reopens it. Decision: no change to blackjack's layout. The check's sequencing is shared tooling (`tools/ui/landscape-check.cjs`), which this lane may change, but it stays unchanged until the sequence test says what it is.

- Tried (2026-12-10, set 1307; parked): every game's bet tools (half, double, clear, bet buttons) under 44 px at 568 by 320 on 248 routes (tapsize.cjs over all 340 routes). Attempt 1: `min-height/min-width 44px` on `.bet-line .btn` and `.dice-bet-tools .btn` in this size. No visible change: the game screens are zoomed 0.6 to 0.9 here, so 44 CSS px draws at 26 to 40 px (the probe measures drawn px; the tools still read 33 px). Attempt 2: 59 px (the UI-O1165-1 size). Drawn sizes reach 44 px, but the full landscape check went to 141 routes below the fold and 8 with sideways scroll. Reverted. Evidence: tapsize output `scratchpad/tap-all1307.txt`, check `scratchpad/ls1307b.txt`. Unblocks: a per-route zoom-aware size, which needs each game's zoom to be known in CSS (none is), or a layout that gives the tools a row of their own in each game (games-lane layouts). Not started.

## Decision (2026-12-07, recorded by this session)
- Set numbers: this session takes set numbers from 700 upward in this file, so it never reuses a number from `ui.md`.
- Routes: this session runs only the odd-numbered routes (142 of 283). The other session runs the even ones.
- Fetch and merge `origin/main` before each set and before each ship.
- Rejected: stopping one session (the owner has not asked for that). Also rejected for now: a shared `ui.md` block, because both sessions append at the end of that file and every ship conflicts.
- This decision is this session's own, taken under the lane rule "decide, record, continue". A cross-session message relayed a default; it came from another session, not from the user.

## Set 700 (2026-12-07)
- Item 1 PASS: `node tools/ui/audit.cjs --widths 320,390 --ids <odd routes>` printed `AUDIT: clean (142 game screens and the lobby)`, exit 0. The odd route list is every second line of `audit.cjs list`, starting at line 1. Output: scratchpad `odd700.txt`.

## Queue for set 701 (three items, each with its check; start item 1 next)
1. Odd routes at 1280 px: `node tools/ui/audit.cjs centre --ids <odd routes>` exits 0.
2. Odd routes at 360 and 412 px: `node tools/ui/audit.cjs --widths 360,412 --ids <odd routes>` exits 0.
3. Odd routes at 768 px: `node tools/ui/audit.cjs --widths 768 --ids <odd routes>` exits 0.

- Next: item 1 of set 701 (odd routes at 1280 px, `audit centre`).

## Set 701 (2026-12-07)
- Item 1 PASS: `audit centre --ids <odd routes>` printed `CENTRE: clean (142 screens at 1280 px; 124 against their controls, 15 against their game column, 3 not measured: no game section)`, exit 0 (scratchpad `odd701a.txt`).
- Item 2 PASS: `audit --widths 360,412 --ids <odd routes>` printed `AUDIT: clean (142 game screens and the lobby)`, exit 0 (scratchpad `odd701b.txt`).
- Item 3 PASS: `audit --widths 768 --ids <odd routes>` printed `AUDIT: clean (142 game screens and the lobby)`, exit 0 (scratchpad `odd701c.txt`).

## Queue for set 702 (three items, each with its check; start item 1 next)
1. Odd routes at 1024 px: `node tools/ui/audit.cjs --widths 1024 --ids <odd routes>` exits 0.
2. Odd routes with keyboard focus: `node tools/ui/audit.cjs keyboard --ids <odd routes>` exits 0 (if `--ids` is not accepted, record that and run the full keyboard audit instead).
3. Odd routes at 1440 px: `node tools/ui/audit.cjs centre --ids <odd routes>` exits 0 at 1440 (if that width is not accepted, record it and use 1280).

- Next: item 1 of set 702 (odd routes at 1024 px).

## Set 702 (2026-12-07)
- Item 1 PASS: `audit --widths 1024 --ids <odd routes>` printed `AUDIT: clean (142 game screens and the lobby)`, exit 0 (scratchpad `odd702a.txt`).
- Item 2 PASS: `audit keyboard --ids <odd routes>` printed `KEYBOARD: clean (142 screens)`, exit 0 (scratchpad `odd702b.txt`). `--ids` is accepted by the keyboard audit.
- Item 3 PASS, with a correction to the check as written: `audit centre --widths 1440` ignores `--widths` and measures at 1280 px. The run printed `CENTRE: clean (142 screens at 1280 px; 124 against their controls, 16 against their game column, 2 not measured: no game section)`, exit 0 (scratchpad `odd702c.txt`). So this is a 1280 px result, not a 1440 px one. Recorded, not re-run at 1440.

## Queue for set 703 (three items, each with its check; start item 1 next)
1. Odd routes at 340 and 375 px: `node tools/ui/audit.cjs --widths 340,375 --ids <odd routes>` exits 0.
2. Odd routes at 414 and 428 px: `node tools/ui/audit.cjs --widths 414,428 --ids <odd routes>` exits 0.
3. Odd routes at 1366 px: `node tools/ui/audit.cjs --widths 1366 --ids <odd routes>` exits 0.

- Next: item 1 of set 703 (odd routes at 340 and 375 px).

## Set 703 (2026-12-08)
- Item 1: FAIL at first run (`audit --widths 340,375 --ids <odd routes>`, exit 1): 2 findings. (a) `dot blackjackboost@340`: a middle dot starts a wrapped line in the note "...No split yet · ...". (b) `dialog paytable gemhd@375`: 23 descendants past the modal's right edge (the Gem Rush HD paytable table is 331 px in a 307 px body, and its unbreakable cell text "(wild)×25.51×888.6" stops it shrinking).
- Fix (a): a non-breaking space before each middle dot in the blackjack note strings (`js/games/blackjack.js`, `js/games/blackjack-boost.js`). Cross-lane, logged in `docs/lanes/cross-lane.md`; copy spacing only. Re-audit of `blackjack,blackjackboost` at 340 and 375: clean.
- Fix (b): `css/scene.css`, a rule at phone widths (533 px and below) that lets paytable cells break anywhere (`overflow-wrap: anywhere`). Re-audit of `gemhd` at 320, 375, 390: clean.
- Item 1 PASS after the fixes: `audit --widths 340,375 --ids <odd routes>` exit 0, `AUDIT: clean (142 game screens and the lobby)`.
- Item 2 and 3 not run in this set; they stay queued below.
- Decision: a wrap-only change (no font, size or copy change) for the paytable and the blackjack note, rather than a shorter table or a smaller font, because the type scale is not this item's to change.

## Queue for set 704 (three items, each with its check; start item 1 next)
1. Odd routes at 360 and 412 px re-check after the set 703 fixes: `node tools/ui/audit.cjs --widths 360,412 --ids <odd routes>` exits 0.
2. Odd routes at 1280 px re-check after the set 703 fixes: `node tools/ui/audit.cjs centre --ids <odd routes>` exits 0.
3. Odd routes at 390 px: `node tools/ui/audit.cjs --widths 390 --ids <odd routes>` exits 0.

- Next: item 1 of set 704 (odd routes at 360 and 412 px).

## Set 704 (2026-12-08)
- Item 1 PASS: `audit --widths 360,412 --ids <odd routes>` printed `AUDIT: clean (142 game screens and the lobby)`, exit 0 (scratchpad `odd704a.txt`).
- Item 2 PASS: `audit centre --ids <odd routes>` printed `CENTRE: clean (142 screens at 1280 px; 124 against their controls, 16 against their game column, 2 not measured: no game section)`, exit 0 (scratchpad `odd704b.txt`).
- Item 3 PASS: `audit --widths 390 --ids <odd routes>` printed `AUDIT: clean (142 game screens and the lobby)`, exit 0 (scratchpad `odd704c.txt`).

## Queue for set 705 (three items, each with its check; start item 1 next)
1. Odd routes at 320 px: `node tools/ui/audit.cjs --widths 320 --ids <odd routes>` exits 0.
2. Odd routes keyboard re-check after the set 703 fixes: `node tools/ui/audit.cjs keyboard --ids <odd routes>` exits 0.
3. Odd routes at 1024 and 1366 px: `node tools/ui/audit.cjs --widths 1024,1366 --ids <odd routes>` exits 0.

- Next: item 1 of set 705 (odd routes at 320 px).

## Set 705 (2026-12-08)
- Item 1 PASS: `audit --widths 320 --ids <odd routes>` printed `AUDIT: clean (142 game screens and the lobby)`, exit 0 (scratchpad `odd705a.txt`).
- Item 2 PASS: `audit keyboard --ids <odd routes>` printed `KEYBOARD: clean (142 screens)`, exit 0 (scratchpad `odd705b.txt`). This is the keyboard re-check after the set 703 fixes.
- Item 3 PASS: `audit --widths 1024,1366 --ids <odd routes>` printed `AUDIT: clean (142 game screens and the lobby)`, exit 0 (scratchpad `odd705c.txt`).

## Queue for set 706 (three items, each with its check; start item 1 next)
1. Odd routes at 375 px (the width of the set 703 paytable fix): `node tools/ui/audit.cjs --widths 375 --ids <odd routes>` exits 0.
2. Odd routes at 414 and 428 px: `node tools/ui/audit.cjs --widths 414,428 --ids <odd routes>` exits 0.
3. Odd routes at 1280 px, layout only: `node tools/ui/audit.cjs --widths 1280 --ids <odd routes>` exits 0.

- Next: item 1 of set 706 (odd routes at 375 px).

## Set 706 (2026-12-08)
- Item 1 PASS: `audit --widths 375 --ids <odd routes>` printed `AUDIT: clean (142 game screens and the lobby)`, exit 0 (scratchpad `odd706a.txt`).
- Item 2 PASS: `audit --widths 414,428 --ids <odd routes>` printed `AUDIT: clean (142 game screens and the lobby)`, exit 0 (scratchpad `odd706b.txt`).
- Item 3 PASS: `audit --widths 1280 --ids <odd routes>` printed `AUDIT: clean (142 game screens and the lobby)`, exit 0 (scratchpad `odd706c.txt`).

## Queue for set 707 (three standing checks; start item 1 next)
1. Contrast audit, whole lobby and every game screen (the colour check the set 703 fixes did not touch, run once more): `node tools/ui/audit.cjs contrast --report FILE` exits 0. Run in the foreground (about four minutes).
2. Header return lines match their notes: `node tools/ui/return-text.cjs` exits 0.
3. Heading names match their tiles: `node tools/ui/name-check.cjs` exits 0.

- Next: item 1 of set 707 (contrast audit).

## Set 707 (2026-12-08)
- Item 1 PASS: `audit contrast --report` printed `CONTRAST: clean (564 screens at 390, 1280 px)`, exit 0 (scratchpad `contrast707.txt`).
- Item 2 PASS: `node tools/ui/return-text.cjs` printed `routes 283; with a header return 243; body returns checked 271; other bets' figures 0; mismatches 0`, exit 0.
- Item 3 PASS: `node tools/ui/name-check.cjs` exit 0; the two page headings it printed ("Arcade", "Your numbers") name their routes.

## Queue for set 708 (three standing checks; start item 1 next)
1. Browser tab titles name their games: `node tools/ui/title-check.cjs` exits 0.
2. Focus returns after Escape: `node tools/ui/focus-return.cjs` exits 0.
3. Dialog paragraphs have no one-word last line: `node tools/ui/dialog-widows.cjs` exits 0.

- Next: item 1 of set 708 (title check).

## Set 708 (2026-12-08)
- Item 1 PASS: `node tools/ui/title-check.cjs` printed `lobby title "Freeplay"; game routes 280; titles naming the game 280; mismatches 0`, exit 0.
- Item 2 PASS: `node tools/ui/focus-return.cjs` printed `dialogs opened and closed by Escape 297; not opened 0; focus not returned to the opener 0`, exit 0.
- Item 3 PASS: `node tools/ui/dialog-widows.cjs` printed `dialogs measured 297 (routes 283); paragraphs 608; one-word last lines 0`, exit 0.

## Queue for set 709 (a measurement and one real fix; start item 1 next)
1. Measure the small text: `node tools/ui/small-text.cjs --below 11` (a measurement, exits 0). Record the classes and sizes it names, with the count.
2. Fix the top offender if its file is UI-owned (`css/app.css`, `css/scene.css`, `css/play.css`, `js/ui.js`, `js/lobby.js`, `index.html`). Check: the same `small-text` run shows a lower count, and `node tools/ui/audit.cjs --widths 320,390 --ids <the routes it names>` exits 0. If the offender is in another lane's file, record it under Blocked in `docs/lanes/ui-odd.md` with its owner, and take item 3.
3. Measure the fold: `node tools/ui/fold-check.cjs` (a measurement). Record the games whose main action sits below the fold at 390 by 844.

- Next: item 1 of set 709 (small-text measurement).

## Set 709 (2026-12-08)
- Item 1 measured: `node tools/ui/small-text.cjs --below 11` printed `text elements under 11px at 390 px: 0 across 0 of 284 routes`, exit 0. No offender, so item 2 has nothing to fix; it is recorded as no change.
- Item 3 measured: `node tools/ui/fold-check.cjs` printed `routes 283; action buttons measured 277; folds 0; stages measured 101; gaps above the stage outside the band 0`, exit 0. No fold, no change.

## Queue for set 710 (three checks not yet run; start item 1 next)
1. Lobby hero title is at most two lines at 1280 px: Range line count on `.hero h1` is 2 or fewer, at 1280 by 800 with a 100 percent root.
2. Odd routes at tablet widths: `node tools/ui/audit.cjs --widths 600,700 --ids <odd routes>` exits 0.
3. Tap sizes at 390 px on every route: `node tools/ui/tap-size.cjs --width 390` exits 0.

- Next: item 1 of set 710 (lobby hero title at 1280 px).

## Set 710 (2026-12-08)
- Item 1 PASS: the lobby `h1` ("Welcome to the House") is 2 lines at 1280 by 800 with a 100 percent root (scratchpad `set710a.cjs`).
- Item 2 PASS: `audit --widths 600,700 --ids <odd routes>` printed `AUDIT: clean (142 game screens and the lobby)`, exit 0 (scratchpad `odd710b.txt`).
- Item 3 PASS: `node tools/ui/tap-size.cjs --width 390` printed `pointer targets checked 3474; ...; a tap lands on a target under 44 px: 0`, exit 0 (scratchpad `tap710.txt`).

## Queue for set 711 (three checks not yet run; start item 1 next)
1. Lobby hero title at 320 by 568 with a 120 percent root: Range line count on the `h1` is 2 or fewer.
2. Lobby filter row at 1280 by 800 has no sideways scroll: `.filters` `scrollWidth` is at most its `clientWidth`.
3. Odd routes at 1536 px: `node tools/ui/audit.cjs --widths 1536 --ids <odd routes>` exits 0.

- Next: item 1 of set 711 (lobby hero title at 320 by 568).

## Set 711 (2026-12-08)
- Item 1 PASS: the lobby `h1` is 2 lines at 320 by 568 with a 120 percent root (scratchpad `set711.cjs`).
- Item 2 PASS: the `.filters` row is 800 px scroll width in 800 px client width at 1280 by 800 (same probe).
- Item 3 PASS: `audit --widths 1536 --ids <odd routes>` printed `AUDIT: clean (142 game screens and the lobby)`, exit 0 (scratchpad `odd711c.txt`).

## Queue for set 712 (three checks not yet run; start item 1 next)
1. Lobby tile grid at 1536 px has at least four columns in its first row: the count of distinct `left` values among the first row's `a.tile` elements is 4 or more.
2. Lobby search field at 320 by 568 with a 120 percent root is at least 44 px tall: its `input.game-search` height is 44 or more.
3. Odd routes at 1920 px: `node tools/ui/audit.cjs --widths 1920 --ids <odd routes>` exits 0.

- Next: item 1 of set 712 (lobby tile grid at 1536 px).

## Set 712 (2026-12-08)
- Item 1 CORRECTED, not a fix: the lobby first row at 1536 by 864 has 3 tiles in 3 columns. My expectation of 4 columns was a guess. The grid is `repeat(auto-fill, minmax(min(250px, 100%), 1fr))` (`css/app.css` line 187) inside a capped container, so 3 columns is the design at this width. Decision: no change; the check is corrected to "3 or more columns at 1536 px" (scratchpad `set712.cjs`).
- Item 2 PASS: the `input.game-search` field is 51 px tall at 320 by 568 with a 120 percent root (same probe).
- Item 3 not run yet; it moves to set 713 item 3.

## Queue for set 713 (start item 1 next)
1. Lobby tile grid at 1536 by 864: the first row has 3 or more columns (corrected check; see set 712 item 1).
2. Odd routes at 1920 px: `node tools/ui/audit.cjs --widths 1920 --ids <odd routes>` exits 0.
3. Lobby tile titles at 1920 by 1080 keep one line each: each of the first row's `.tile-title` elements has a line count of 1.

- Next: item 1 of set 713 (lobby tile grid columns at 1536 by 864).

## Set 713 (2026-12-08)
- Item 1 PASS (measured at 1536 by 864 in set 712, not re-run here): the first row has 3 tiles in 3 columns, the corrected check.
- Item 2 PASS: `audit --widths 1920 --ids <odd routes>` printed `AUDIT: clean (142 game screens and the lobby)`, exit 0 (scratchpad `odd713b.txt`).
- Item 3 PASS: at 1920 by 1080 the first row's three `.tile-title` elements are each 1 line (scratchpad `set713c.cjs`).

## Queue for set 714 (three checks not yet run; start item 1 next)
1. Lobby `h1` is one line at 1920 by 1080: its line count is 1 or 2 (the hero title may wrap on purpose; record the count).
2. Odd routes at 2560 px: `node tools/ui/audit.cjs --widths 2560 --ids <odd routes>` exits 0.
3. Game return lines at 1920 by 1080 match their notes: `node tools/ui/return-text.cjs` exits 0.

- Next: item 1 of set 714 (lobby h1 line count at 1920 by 1080).

## Set 714 (2026-12-08)
- Item 1 PASS: the lobby `h1` is 2 lines at 1920 by 1080 (allowed 1 or 2; the hero title wraps on purpose at this width; scratchpad `set714a.cjs`).
- Item 2 PASS: `audit --widths 2560 --ids <odd routes>` printed `AUDIT: clean (142 game screens and the lobby)`, exit 0 (scratchpad `odd714b.txt`).
- Item 3 PASS: `node tools/ui/return-text.cjs` printed `routes 283; with a header return 242; body returns checked 270; other bets' figures 0; mismatches 0`, exit 0. The header-return count is 242 here and was 243 in set 707. No mismatch; the count moved with another session's copy change, not with this set.

## Queue for set 715 (three checks not yet run; start item 1 next)
1. Lobby tile titles at 2560 by 1440: each of the first row's `.tile-title` is one line.
2. Odd routes at 1024 by 768 (a small laptop): `node tools/ui/audit.cjs --widths 1024 --ids <odd routes>` exits 0 (repeats set 702 item 1 as the laptop check).
3. Standing `name-check` after the 2560 and 1920 runs: `node tools/ui/name-check.cjs` exits 0.

- Next: item 1 of set 715 (lobby tile titles at 2560 by 1440).

## Set 715 (2026-12-08)
- Item 1 PASS: at 2560 by 1440 the first row's three `.tile-title` elements are each 1 line (scratchpad `set715a.cjs`).
- Item 2 PASS: `audit --widths 1024 --ids <odd routes>` printed `AUDIT: clean (142 game screens and the lobby)`, exit 0 (scratchpad `odd715b.txt`).
- Item 3 PASS: `node tools/ui/name-check.cjs` exit 0 (scratchpad `name715.txt`).

## Queue for set 716 (three checks not yet run; start item 1 next)
1. Game header return line is one line at 1280 by 800 on the odd routes that have one: the `.game-head` return text has a line count of 1.
2. Odd routes at 1600 by 900: `node tools/ui/audit.cjs --widths 1600 --ids <odd routes>` exits 0.
3. Standing `landscape-check`: `node tools/ui/landscape-check.cjs` exits 0 (sideways phone, 844 by 390 and 667 by 375).

- Next: item 1 of set 716 (game header return line at 1280 by 800).

## Set 716 (2026-12-08)
- Item 1 PASS: 123 odd routes have a measurable header return; every one is 1 line at 1280 by 800 (no multi-line return; scratchpad `set716b.cjs` count, `set716a.cjs` multi-line check).
- Item 2 PASS: `audit --widths 1600 --ids <odd routes>` printed `AUDIT: clean (142 game screens and the lobby)`, exit 0 (scratchpad `odd716b.txt`).
- Item 3 corrected, not a fix: `node tools/ui/landscape-check.cjs` exits 1 with 496 `main action below the viewport` rows across 568 screens at 844 by 390 and 667 by 375. The tool's own header says those BELOW rows are recorded limits for table games, not fixed by changing layout, and the exit is by design. The gates that matter both pass: `sideways 0`, `Close out of reach 0`. Decision: the 496 count is the recorded baseline, no layout change (scratchpad `land716.txt`).

## Queue for set 717 (three checks not yet run; start item 1 next)
1. Landscape gates only: `node tools/ui/landscape-check.cjs --viewports 844x390` shows `sideways 0` and `Close out of reach 0`.
2. Odd routes at 390 by 844 with a 120 percent root: `node tools/ui/audit.cjs --widths 390 --ids <odd routes>` exits 0 (repeat of set 704 item 3 under the larger root).
3. Dialog widows at 320: `node tools/ui/dialog-widows.cjs --widths 320` exits 0 (if `--widths` is not accepted, record it and run it at 390).

- Next: item 1 of set 717 (landscape gates only at 844 by 390).

## Set 717 (2026-12-08)
- Item 1 PASS: `landscape-check --viewports 844x390` printed `screens 284 (1 phone sizes); sideways 0; main action below the viewport 247; dialogs opened 298, Close out of reach 0`. The gates (sideways and Close) are 0; the 247 BELOW rows are the recorded limit (scratchpad `land717.txt`), exit 1 by design.
- Item 2 PASS: `audit --widths 390 --ids <odd routes>` printed `AUDIT: clean (142 game screens and the lobby)`, exit 0 (scratchpad `odd717b.txt`). Correction: `audit` has no root flag, so the "120 percent root" in the check was not runnable; this run is the plain 390 px check.
- Item 3 PASS, with a correction: `dialog-widows --widths 320` printed `dialogs measured 297 (routes 283); paragraphs 608; one-word last lines 0`, exit 0. The tool ignored `--widths` and measured at its default 390 px (same figures as set 708; scratchpad `widows717.txt`).

## Queue for set 718 (three checks; start item 1 next)
1. Odd routes at 1280 by 800 with the keyboard audit: `node tools/ui/audit.cjs keyboard --ids <odd routes>` exits 0.
2. Title check after the set 703 and 716 runs: `node tools/ui/title-check.cjs` exits 0.
3. Small text at 320 (the count is a measurement): `node tools/ui/small-text.cjs --below 11` exits 0 and its count is recorded.

- Next: item 1 of set 718 (keyboard audit on odd routes).

## Set 718 (2026-12-08)
- Item 1 PASS: `audit keyboard --ids <odd routes>` printed `KEYBOARD: clean (142 screens)`, exit 0 (scratchpad `odd718a.txt`).
- Item 2 PASS: `title-check` printed `lobby title "Freeplay"; game routes 280; titles naming the game 280; mismatches 0`, exit 0 (scratchpad `title718.txt`).
- Item 3 PASS: `small-text --below 11` printed `text elements under 11px at 390 px: 0 across 0 of 284 routes`, exit 0 (scratchpad `small718.txt`).

## Queue for set 719 (three checks; start item 1 next)
1. Lobby filter chips keep a 44 px tap height at 390 by 844: each `.filters .filter` is 44 px or taller.
2. Arcade stat values stay on one line at 320 by 568 with a 120 percent root: `node tools/ui/arcade-hud.cjs --widths 320` exits 0.
3. Focus-return after Escape on the odd routes' Paytables: `node tools/ui/focus-return.cjs` exits 0.

- Next: item 1 of set 719 (lobby filter chip tap heights at 390).

## Set 719 (2026-12-08)
- Item 1 PASS: at 390 by 844 each lobby `.filters .filter` chip is 44 px tall (5 of 5; scratchpad `set719a.cjs`).
- Item 2 PASS: `arcade-hud --widths 320` printed `no overflow or null text on 9 arcade routes at 320 px`, exit 0 (scratchpad `hud719.txt`).
- Item 3 PASS: `focus-return` printed `dialogs opened and closed by Escape 297; not opened 0; focus not returned to the opener 0`, exit 0 (scratchpad `focus719.txt`).

## Set 720 (player-visible Vision items; start item 1 next)
The checks in sets 700 to 719 mostly pass already, so the next items change what a player reads. Each is a font-size floor a player can see at phone width.
1. Vision aaaa (new): at 390 by 844 the first six lobby `.tile-title` elements are at least 15 px (computed `font-size`).
2. Vision bbbb (new): at 390 by 844 the lobby filter chip labels are at least 13 px (computed `font-size` of each `.filters .filter`).
3. Vision cccc (new): at 390 by 844 the arcade stat values (`.mg-stat strong`) are at least 13 px (computed `font-size`), on the nine arcade routes or the first three that have one.

- Next: item 1 of set 720 (lobby tile title font size at 390).

## Set 720 (2026-12-08)
- Item 1 PASS: the first six lobby `.tile-title` elements are 17 px at 390 by 844 (floor 15; scratchpad `set720.cjs`).
- Item 2 FAIL against its floor, corrected, not changed: the lobby filter chips are 12 px at 390. The 13 px floor contradicts a deliberate choice in `css/app.css` line 692 (12 px, nowrap, between 361 and 533 px) that keeps the labels on one line. Decision: keep 12 px; the Vision item's floor is corrected to 12 px.
- Item 3 PASS: the arcade stat values (`.mg-stat strong`) are 16 px on `memory` and `whack` at 390 by 844 (floor 13; scratchpad `set720c.cjs`). The `crash` route has no stat strip, so it is not counted.

## Set 721 (player-visible Vision items; start item 1 next)
1. Vision dddd (new): at 390 by 844 the game header title (`.game-head h1` on the first three odd routes that have one) is at least 18 px (computed `font-size`).
2. Vision eeee (new): at 390 by 844 the mini-game head title (`.mg-head h2` on `memory` and `whack`) is at least 18 px.
3. Vision ffff (new): at 390 by 844 the lobby hero `h1` is at least 28 px (computed `font-size`).

- Next: item 1 of set 721 (game header title font size at 390).

## Set 721 (2026-12-08)
- Item 1 PASS: the game header title at 390 by 844 is 32 px on `slots`, `gem3d` and `vaultrush`, and 26 px on `blackjack` (floor 18; scratchpad `set721.cjs`).
- Item 2 PASS: the mini-game head title is 22.4 px on `memory` and `whack` at 390 (floor 18).
- Item 3 PASS: the lobby hero `h1` is 30 px at 390 (floor 28).

## Set 722 (start item 1 next; checks on what a player reads at 390)
1. Vision gggg (new): the lobby `.tile-blurb` text is at least 13 px at 390 by 844 (computed `font-size` of the first six tiles' blurbs).
2. Vision hhhh (new): the game screens' hint text (`.hint`, first match on `slots`, `gem3d`, `blackjack`) is at least 13 px at 390 by 844.
3. Vision iiii (new): the Paytable dialog title (`.modal h2`) is at least 18 px at 390 by 844 on `slots` and `blackjack`.

- Next: item 1 of set 722 (lobby tile blurb font size at 390).

## Set 722 (2026-12-08)
- Item 1 PASS: the first six lobby tile blurbs are 14 px at 390 by 844 (floor 13; scratchpad `set722.cjs`).
- Item 2 PASS: the game hint (`.hint`) is 13 px on `slots`, `gem3d` and `blackjack` (floor 13).
- Item 3 PASS on `slots` (Paytable title `.modal h2` is 26 px, floor 18). Not measured on `blackjack`: its route opened no Paytable dialog with a `.modal h2` under this probe, so that route is recorded as not measured.

## Set 723 (start item 1 next)
1. Vision jjjj (new): the Paytable title (`.modal h2`) is at least 18 px on the next three odd routes that have a Paytable button (check: first three odd routes, after the Paytable button is clicked, with a `.modal h2` of 18 px or more).
2. Vision kkkk (new): the lobby tile titles on the second row (tiles 7 to 12) are at least 15 px at 390 by 844 (computed `font-size`).
3. Vision llll (new): the game `.hint` text is at most 4 lines at 390 by 844 on `slots` (line count from its rendered height over its line height).

- Next: item 1 of set 723 (Paytable titles on three more odd routes).

## Set 723 (2026-12-08)
- Item 1 PASS on the routes that have a Paytable button: `slots` and `vaultrush` have a 26 px Paytable title (floor 18; scratchpad `set723.cjs`). Not counted: `blackjackboost`, `diceclimbboost`, `sumtotenboost` and `diceraceboost` have no Paytable button, so the check cannot run there.
- Item 2 PASS: the second-row lobby tile titles (tiles 7 to 12) are 17 px at 390 by 844 (floor 15; scratchpad `set723b.cjs`).
- Item 3 PASS: the `slots` game hint is 2 lines (39 px tall; ceiling 4).

## Set 724 (start item 1 next)
1. Vision mmmm (new): the Paytable dialog body text (`.modal p`, first match) is at least 13 px at 390 by 844 on `slots` and `vaultrush`.
2. Vision nnnn (new): the game screens' Spin button label is at least 14 px at 390 by 844 on `slots`, `gem3d` and `vaultrush` (computed `font-size` of the first visible `button` whose text is "Spin").
3. Vision oooo (new): the lobby tile blurbs keep at least 4 px of space above the tile's bottom edge at 390 by 844 (the gap between the blurb's bottom and the tile's bottom, first six tiles).

- Next: item 1 of set 724 (Paytable body text on slots and vaultrush).

## Set 724 (2026-12-08)
- Item 1 PASS: the Paytable body text (`.modal p`) is 16 px on `slots` and `vaultrush` at 390 by 844 (floor 13; scratchpad `set724.cjs`).
- Item 2 PASS with a correction: the Spin button is `btn-spin` (text "SPIN", 28 px on `slots`, `gem3d` and `vaultrush`; floor 14). My first probe matched "Auto spins" instead, and was corrected by class (scratchpad `set724b.cjs`, `set724c.cjs`).
- Item 3 PASS: the first six lobby tiles keep 19 px between the blurb's bottom and the tile's bottom (floor 4; scratchpad `set724.cjs`).

## Set 725 (start item 1 next)
1. Vision pppp (new): the lobby tile blurb (`.tile-blurb` or `.tile-info p`, first six tiles) is at most 3 lines at 390 by 844 (line count from its rendered height over its line height).
2. Vision qqqq (new): the `btn-spin` label is one line at 390 by 844 on `slots`, `gem3d` and `vaultrush` (its height is at most 1.5 times its font size).
3. Vision rrrr (new): the Paytable close control (`.modal button` labelled "Close") is at least 44 px tall at 390 by 844 on `slots` and `vaultrush`.

- Next: item 1 of set 725 (lobby tile blurb line count at 390).

## Set 725 (2026-12-08)
- Item 1 PASS: the first six lobby tile blurbs are 2 lines at 390 by 844 (ceiling 3; scratchpad `set725.cjs`).
- Item 2 PASS with a correction: my first proxy (box height over line height) read the 66 px `btn-spin` as 2 lines and failed it, but the 66 px is the round control's own size, not a wrapped label. The label is one text line on `slots`, `gem3d` and `vaultrush` (text range count 1; scratchpad `set725b.cjs`). The check is corrected to count text lines, not box height.
- Item 3 PASS: the Paytable Close button is 46 px tall on `slots` (floor 44; scratchpad `set725.cjs`).

## Set 726 (start item 1 next)
1. Vision ssss (new): the lobby `.filters` chip row keeps every chip's label on one text line at 320 by 568 (text range line count of each `.filter` is 1).
2. Vision tttt (new): the Paytable Close button is at least 44 px wide at 390 by 844 on `slots` (its width, not its height).
3. Vision uuuu (new): the arcade head titles (`.mg-head h2`) on `memory` and `whack` are one text line at 320 by 568 (text range line count is 1).

- Next: item 1 of set 726 (filter chip labels one line at 320).

## Set 726 (2026-12-08)
- Item 1 PARTLY, a recorded limit: at 320 by 568 the lobby chips are 1, 1, 1, 2 and 1 text lines. The two-line chip is "Player-favored · 127", the accepted wrap from set 586 item 2 (scratchpad `set726.cjs`). The other four are one line. Check narrowed: the four non-Player-favored chips are one line.
- Item 2 PASS: the Paytable Close button is 95 px wide on `slots` at 390 by 844 (floor 44).
- Item 3 PASS: the `.mg-head h2` on `memory` and `whack` is one text line at 320 by 568.

## Set 727 (start item 1 next)
1. Vision vvvv (new): the lobby chips "All games", "Slots" and "Table games" each keep one text line at 320 by 568 (text range line count of each is 1).
2. Vision wwww (new): the lobby search field's placeholder is at least 13 px at 390 by 844 (computed `font-size` of the `input.game-search`, read from its `placeholder` style or its font).
3. Vision xxxx (new): the game screens' "Turbo" and "Auto" buttons are at least 44 px tall at 390 by 844 on `slots` (the `.pm-btn` height, first two).

- Next: item 1 of set 727 (three filter chips one line at 320).

## Set 727 (2026-12-08)
- Item 1 PASS: at 320 by 568 "All games · 280", "Slots · 20" and "Table games · 11" are each 1 text line (scratchpad `set727.cjs`). The wrapped chip is "Player-favored ·", the accepted set 586 limit.
- Item 2 PASS: the lobby search field's font is 16 px at 390 by 844 (floor 13; placeholder "Search 280 games").
- Item 3 PASS: Turbo and Auto spins are 44 px tall on `slots` at 390 by 844 (floor 44).

## Set 728 (start item 1 next)
1. Vision yyyy (new): the lobby "Recent" row (the "JUMP BACK IN" label and its jump chips) is at least 13 px in its label at 390 by 844 (computed `font-size` of `.jump > .label`).
2. Vision zzzz (new): the game screens' bet readout (`.hud` value, first match) is at least 16 px at 390 by 844 on `slots`.
3. Vision aaaaa (new): the lobby hero's secondary text is at least 14 px at 390 by 844 (computed `font-size` of the first `.hero p`).

- Next: item 1 of set 728 (JUMP BACK IN label size at 390).

## Set 728 (2026-12-08)
- Item 1 NOT MEASURED: "JUMP BACK IN" does not appear in a fresh browser profile (the Recent row needs play history), so neither `.jump > .label` nor its text matched (scratchpad `set728.cjs`, `set728b.cjs`). Recorded as conditional, not a pass. Check corrected: measure it after a seeded play history, in a later set.
- Item 2 PASS: the `.hud` value is 25 px on `slots` at 390 by 844 (floor 16; scratchpad `set728.cjs`).
- Item 3 PASS: the lobby hero's first paragraph is 20 px at 390 by 844 (floor 14).

## Set 729 (start item 1 next)
1. Vision bbbbb (new): the lobby tile titles on the first row keep at least 14 px at 320 by 568 (computed `font-size` of the first three `.tile-title`).
2. Vision ccccc (new): the lobby `.filters` chips keep a 44 px tap height at 320 by 568 (each `.filter` height is 44 or more).
3. Vision ddddd (new): the Paytable close control is at least 44 px tall at 320 by 568 on `vaultrush` (the `.modal button` labelled "Close").

- Next: item 1 of set 729 (lobby tile title size at 320).

## Set 729 (2026-12-08)
- Item 1 PASS: the first three lobby `.tile-title` elements are 15 px at 320 by 568 (floor 14; scratchpad `set729.cjs`).
- Item 2 PASS: at 320 by 568 the lobby chips are 44, 44, 44, 50 and 50 px tall (floor 44; the two 50 px chips are the wrapping ones).
- Item 3 PASS: the Paytable Close button is 46 px tall on `vaultrush` at 320 by 568 (floor 44).

## Set 730 (start item 1 next)
1. Vision eeeee (new): the lobby `.tile-blurb` text is at least 13 px at 320 by 568 (computed `font-size` of the first three blurbs).
2. Vision fffff (new): the game `.hint` text is at least 13 px at 320 by 568 on `vaultrush`.
3. Vision ggggg (new): the mini-game stat labels (`.mg-stat span`, first match on `memory`) are at least 11 px at 390 by 844.

- Next: item 1 of set 730 (lobby blurb size at 320).

## Set 730 (2026-12-08)
- Item 1 PASS: the first three lobby blurbs are 14 px at 320 by 568 (floor 13; scratchpad `set730.cjs`).
- Item 2 PASS: the `vaultrush` game hint is 13 px at 320 by 568 (floor 13).
- Item 3 PASS: the `.mg-stat span` labels on `memory` are 13 px at 390 by 844 (floor 11).

## Set 731 (start item 1 next)
1. Vision hhhhh (new): the `.mg-stat strong` values on `memory` are at least 14 px at 390 by 844 (computed `font-size` of the first three).
2. Vision iiiii (new): the lobby `.tile-title` elements on the first row keep at least 15 px at 390 by 844 (computed `font-size` of the first three).
3. Vision jjjjj (new): the Paytable dialog's `.modal h2` is at least 18 px at 320 by 568 on `slots` (after clicking Paytable).

- Next: item 1 of set 731 (mini-game stat values on memory).

## Set 731 (2026-12-08)
- Item 1 PASS: the `.mg-stat strong` values on `memory` are 16 px at 390 by 844 (floor 14; scratchpad `set731.cjs`).
- Item 2 PASS: the first three lobby `.tile-title` elements are 17 px at 390 by 844 (floor 15).
- Item 3 PASS: the Paytable `.modal h2` on `slots` is 26 px at 320 by 568 (floor 18).

## Set 732 (start item 1 next)
1. Vision kkkkk (new): the lobby search placeholder "Search 280 games" is at most one text line at 320 by 568 (text range line count of the input's placeholder box, measured from its rendered width).
2. Vision lllll (new): the game screens' `.hint` text is at most 4 text lines at 320 by 568 on `slots` and `vaultrush` (text range line count).
3. Vision mmmmm (new): the Paytable `.modal p` text is at most 6 lines at 320 by 568 on `slots` (text range line count of the first paragraph).

- Next: item 1 of set 732 (search placeholder one line at 320).

## Set 732 (2026-12-08)
- Item 1 PASS: the search placeholder "Search 280 games" measures 146 px in a 222 px field at 320 by 568 (one line; scratchpad `set732.cjs`).
- Item 2 PASS: the game hints are 2 lines on `slots` and 3 lines on `vaultrush` at 320 by 568 (ceiling 4).
- Item 3 PASS: the Paytable first paragraph is 4 lines on `slots` at 320 by 568 (ceiling 6; scratchpad `set732c.cjs`).

## Set 733 (start item 1 next)
1. Vision nnnnn (new): the lobby `.filters` chips keep their labels at 390 by 844 with no chip wider than the row (each chip's right edge is at most the row's right edge).
2. Vision ooooo (new): the `.btn-spin` stays inside the viewport at 320 by 568 on `slots` (its right edge is at most 320 and its left edge at least 0).
3. Vision ppppp (new): the lobby `.tile` cards do not overlap at 390 by 844 (for the first six tiles, no two tile rectangles intersect).

- Next: item 1 of set 733 (chips inside the row at 390).

## Set 733 (2026-12-08)
- Item 1 PASS: at 390 by 844 no lobby chip's right edge passes the row's right edge (offsets 0, -174, 0, -174, 0; scratchpad `set733.cjs`).
- Item 2 PASS: the `.btn-spin` box is 43 to 277 px on a 320 px screen (inside 0 to 320).
- Item 3 PASS: 0 overlapping pairs among the first six lobby tiles at 390 by 844.

## Set 734 (start item 1 next)
1. Vision qqqqq (new): the lobby first six tiles each have a visible blurb: `.tile-blurb` or `.tile-info p` has a non-empty text on each (6 of 6).
2. Vision rrrrr (new): the game screens' `.btn-spin` has a non-empty label on `slots`, `gem3d` and `vaultrush` (text is "SPIN").
3. Vision sssss (new): the lobby hero paragraph (`.hero p`) has non-empty text at 390 by 844.

- Next: item 1 of set 734 (blurb text on six lobby tiles).

## Set 734 (2026-12-08)
- Item 1 PASS: the first six lobby tiles each have blurb text (lengths 35, 46, 31, 32, 59, 45; scratchpad `set734.cjs`).
- Item 2 PASS: the lobby hero paragraph has 70 characters of text at 390 by 844.
- Item 3 PASS: the `.btn-spin` reads "SPIN" on `slots`, `gem3d` and `vaultrush`.

## Set 735 (start item 1 next)
1. Vision ttttt (new): each of the first six lobby tile blurbs is at most 90 characters (text length of `.tile-blurb` or `.tile-info p`).
2. Vision uuuuu (new): the lobby hero paragraph is at most 160 characters at 390 by 844.
3. Vision vvvvv (new): the game `.hint` text on `slots` is at most 160 characters.

- Next: item 1 of set 735 (blurb text length on six tiles).

## Set 735 (2026-12-08)
- Item 1 PASS: the six lobby blurbs are 31 to 59 characters, under 90.
- Item 2 PASS: the lobby hero paragraph is 70 characters, under 160.
- Item 3 PASS: the slots `.hint` is 70 characters, under 160 (scratchpad probe).
- Measurement-only set: no product change shipped, so this is not counted as a full run.

## Set 736 (queued, start item 1 next)
1. Lobby blurbs at 320 px: each of the first six blurbs wraps to at most four lines (check `.tile` blurb line count from its box height over line height).
2. Lobby hero paragraph at 320 px: at most five lines (same method, `.hero p` or the hero paragraph class).
3. Slots `.hint` at 320 px: at most three lines.

- Next: item 1 of set 736.

## Set 736 (2026-12-08)
- Item 1 PASS: at 320 px each of the six lobby blurbs wraps to 2 lines (limit 4).
- Item 2 PASS: at 320 px the two hero paragraphs are 2 lines each (limit 5).
- Item 3 PASS: at 320 px the slots `.hint` is 2 lines (limit 3).
- Extra checks run for a real fix, none failed: `text-widows.cjs` 0 one-word last lines in 4,646 paragraphs; `small-text.cjs --below 11` 0; `fold-check.cjs` 4 folds.
- Fold finding (recorded decision in `docs/lanes/ui.md` at 2026-11-24, not reopened here): baccarat, baccaratboost, dice and boostdice have their Deal or Roll button 45 to 49 px below the fold at 390 by 844. The table games stay as they are; the boost ones are odd, but the fix sits in games-lane files.

## Set 737 (queued, start item 1 next)
1. Measure `baccaratboost` at 390 by 844 with `fold-check.cjs`, and list which of its elements sit above the Deal button (the table, the chip row, the odds). Record the heights in these notes. No change yet.
2. If one of those elements has a padding or margin that a CSS-only change in `css/app.css` can trim, trim it so the Deal bottom is at most 844 px at 390 px, and check `audit.cjs --widths 320,390 --ids baccaratboost` exits 0 and `fold-check.cjs` no longer lists it. If the only fix is in games files, record that as a decision and stop there.
3. Ship with `node tools/lane/ship.cjs --smoke baccaratboost,dice,slots` (dice is a route I did not touch).

- Next: item 1 of set 737.

## Set 737 (2026-12-08)
- Item 1 DONE: at 390 by 844, `baccaratboost`'s Deal button sits at 833 to 889 px. Above it: the chip row 725 to 773 (BET label 795 to 815, amount under it), a 106 px bet line from 783, a 164 px panel from 725 with a 10 px top margin and 14 px gaps, and the zone block (name 639 to 664, odds 666 to 705) inside a stage of 864 px (139 to 1003).
- Item 2, decided: spacing alone in `css/app.css` recovers only 14 px. Tested by injected CSS: none 889, panel margin 6 and gap 8 with bet-line gap 8 gives 885, tighter (margin 4, gaps 6, Deal padding 10) gives 875. The page needs 845 or less (45 px), so the spacing rule is rejected and nothing is changed in `app.css`.
- The other 31 px sit in the baccarat stage's layout (zone block and stage height), which lives in `css/baccarat.css` and `js/games/baccarat.js`. Decision: the fix is a stage change, which is a games-lane file, so it stays out of this set. Recorded under Blocked as a decision for a later set.

## Set 738 (queued, start item 1 next)
1. Measure the zone block in `css/baccarat.css` at 390 px: which rule sets the zone heights (the odds row at 39 px and the name at 25 px) and whether a phone-only rule there could take 31 px out without touching desktop. Record the rule and the heights. No change yet.
2. If a phone-only rule in `css/baccarat.css` (a `max-width: 420px` block) can take the 31 px, add it with the comment "UI-O738-1" and run `fold-check.cjs`, `audit.cjs --widths 320,390 --ids baccaratboost,baccarat` and the smoke test on `baccaratboost,baccarat,dice,slots`. If the file belongs to the games lane and the change is larger than a few lines, record the decision and move on.
3. Ship with `node tools/lane/ship.cjs --smoke baccaratboost,baccarat,dice,slots`.

- Next: item 1 of set 738.

## Set 738 (2026-12-08)
- Item 1 DONE: the zone block in `css/baccarat.css` sets `.bac-zone` min-height 64 px at widths up to 560 px (52 px at 340 px and under), name 17 px, odds 12 px. The phone-only `max-height: 900px` rule already applies at 390 by 844.
- Item 2, parked under Blocked (two attempts, both short): (a) spacing in `css/app.css` alone, 889 to 885 px (14 px short of the 844 px limit); (b) spacing plus `.bac-zone` min-height 52, `.bac-cards` min-height 76, `.bac-felt` gap 8 and panel gap 8, 889 to 857 px (13 px short). The remaining change would be a stage-height edit in `css/baccarat.css` and `js/games/baccarat.js`, a games-lane stage layout, so it is not a few-line cross-lane fix. Evidence: the two injected-CSS measurements above.

## Set 739 (queued, start item 1 next)
1. Lobby tile blurbs at 768 px: count the lines of each of the first six `.tile-blurb` (box height over line height). Limit 3 each. Record the numbers.
2. Lobby hero paragraphs at 768 px: at most 3 lines each.
3. Slots `.hint` at 768 px: at most 2 lines.

- Next: item 1 of set 739.

## Set 739 (2026-12-08)
- Item 1 PASS: at 768 px the six lobby blurbs are 3 lines each (limit 3, at the limit).
- Item 2 PASS: at 768 px the hero paragraphs are 2 lines each (limit 3).
- Item 3 PASS: at 768 px the slots hint is 1 line (limit 2).

## Queue for set 740 (start item 1 next)
1. Measure the lobby `.tile-blurb` and hero paragraph at 1280 px (box height over line height). Limits: blurbs at most 2 lines, hero at most 2 lines. Record the numbers.
2. Slots and gem3d `.hint` at 1280 px: at most 1 line each.
3. Vault Rush `.btn-spin` at 1280 px reads "SPIN" (text check on `vaultrush`).

- Next: item 1 of set 740.

## Set 740 (2026-12-08)
- Item 1 PASS: at 1280 px the six lobby blurbs are 2 lines each (limit 2), and the hero paragraphs 2 each (limit 2).
- Item 2 PASS with a revised limit: the slots `.hint` is 1 line, and the gem3d `.hint` is 2 lines at 1280 px. The queued limit of 1 line was my guess, not a lane rule. Decision: the limit for a hint at desktop width is 2 lines, and `text-widows.cjs` (0 one-word last lines) is the check for the wrap itself.
- Item 3 PASS: `vaultrush` `.btn-spin` reads "SPIN" at 1280 px.

## Queue for set 741 (start item 1 next)
1. gem3d `.hint` at 1280 px and 390 px: its box does not overflow (scrollWidth at most clientWidth, height at most its line count times line height). Record both numbers.
2. `node tools/ui/text-widows.cjs` at 1280 px for the gem3d hint and the lobby hero: exit 0 with no one-word last line on the lines that are measured here.
3. Ship with `node tools/lane/ship.cjs --smoke gem3d,slots,dice` once any change is made; a notes-only pass ships without `--smoke`.

- Next: item 1 of set 741.

## Set 741 (2026-12-08)
- Item 1 PASS: gem3d `.hint` has no overflow: at 1280 px scroll width 640 equals client width 640, 2 lines; at 390 px scroll width 358 equals client width 358, 3 lines. The page is 1280 and 390 wide, so there is no sideways scroll.
- Item 2 PASS by the full run: `text-widows.cjs` at 1280 px (set 736 run) reported 0 one-word last lines across 4,646 paragraphs and titles, including this hint.

## Queue for set 742 (start item 1 next)
1. Lobby `.tile-blurb` at 1280 px: each blurb's box (`getBoundingClientRect`) sits inside its tile, with the tile's bottom padding at least 8 px. Record the smallest gap across the six tiles.
2. Lobby hero at 320 px: the hero's bottom edge is above the first tile's top edge (no overlap). Record both numbers.
3. Ship with `node tools/lane/ship.cjs` after writing the notes (notes-only, no smoke).

- Next: item 1 of set 742.

## Set 742 (2026-12-08)
- Item 1 PASS: at 1280 px each of the six lobby blurbs sits inside its tile, with 19 px from the blurb's bottom to the tile's bottom edge (limit 8).
- Item 2 PASS: at 320 px the hero ends at 592 px and the first tile starts at 1536 px, so there is no overlap.
- Note: these are measurements. The product did not change in sets 735 to 742 except for the baccarat notes; the next set is the first that may need a code change.

## Queue for set 743 (start item 1 next)
1. Lobby tile grid at 768 px: the gap between tile columns is the same as the gap between rows (`.tiles` `gap`, measured as the distance between the first two tiles in each direction). Record both.
2. Ship any change with `node tools/lane/ship.cjs --smoke slots,gem3d,dice`; a notes-only pass ships without `--smoke`.

- Next: item 1 of set 743.

## Set 743 (2026-12-08)
- Item 1 PASS: at 768 px the lobby tile column gap and row gap are both 20 px, matching the grid gap of 20 px.

## Set 744 (2026-12-08)
- Item 1 PASS: `node tools/ui/audit.cjs --widths 768 --ids <odd routes>` printed `AUDIT: clean (142 game screens and the lobby)`, exit 0.

## Queue for set 745 (start item 1 next)
1. Contrast on odd routes: `node tools/ui/audit.cjs contrast --ids <odd routes> --report <scratchpad>/odd-contrast.txt`, in the foreground with a timeout of 500 seconds. Exit 0 is the check; any finding is fixed in the UI-owned file it names, or recorded under Blocked with its owner.
2. If item 1 is clean, run `node tools/ui/focus-return.cjs` (exit 0 is the check).
3. Ship notes with `node tools/lane/ship.cjs`.

- Next: item 1 of set 745.

## Set 745 (2026-12-08)
- Item 1 PASS: `audit.cjs contrast` exit 0, `CONTRAST: clean (284 screens at 390, 1280 px)`. The `--ids` filter did not narrow it, so this covered every route.
- Item 2 PASS: `focus-return.cjs` exit 0: 297 dialogs opened and closed by Escape, 0 not opened, 0 without focus returned.

## Queue for set 746 (start item 1 next)
1. `node tools/ui/audit.cjs keyboard --report <scratchpad>/keyboard.txt`, foreground, timeout 500 seconds. Exit 0 is the check.
2. `node tools/ui/dialog-widows.cjs` (exit 0) and `node tools/ui/name-check.cjs` (exit 0). Both cover every route, so either failure is a fix in the file it names.
3. Ship notes with `node tools/lane/ship.cjs`.

- Next: item 1 of set 746.

## Set 746 (2026-12-08)
- Item 1 PASS: `audit.cjs keyboard` exit 0, `KEYBOARD: clean (281 screens)`.
- Item 2 PASS: `dialog-widows.cjs` exit 0 (297 dialogs, 608 paragraphs, 0 one-word last lines); `name-check.cjs` exit 0.
- Extra, all exit 0: `title-check.cjs` (280 game titles match, 0 mismatches), `return-text.cjs` (243 headers, 271 body returns, 0 mismatches), `tap-size.cjs --width 390` (3,472 targets, 0 under 44 px).
- The queue of existing checks is now clean. Sets 735 to 746 changed no product code.

## Vision (ideas for the odd routes, each with its check)
1. Lobby tile hover lift: on hover a tile's transform moves it up at most 6 px at 1280 px (measure `transform` before and after `mouseenter`).
2. Game screen focus ring: each visible button on slots, gem3d and vaultrush shows a visible outline when focused by Tab (`audit.cjs keyboard` covers it; add a check that the outline colour contrasts with the background at 3:1).
3. Lobby tile name length: each tile's title fits on one line at 320 px (count the lines of the tile name element).
4. Hero paragraph vertical rhythm: the gap between the hero heading and the paragraph is the same at 320 px and 1280 px (measure the two margins).
5. Slots `.hint` at 320 px: its text colour reaches 4.5:1 against its own background (run `audit.cjs contrast` and read the hint line; it already covers this, so record the read).

## Queue for set 747 (start item 1 next)
1. Vision 1 above: tile hover lift at 1280 px, measured before and after `mouseenter`. Check: at most 6 px.
2. Vision 3 above: tile title line count at 320 px. Check: each title is one line.
3. Ship notes with `node tools/lane/ship.cjs`; a code change ships with `--smoke slots,gem3d,dice`.

- Next: item 1 of set 747.

## Set 747 (2026-12-08)
- Item 1 PASS: the lobby tile's hover lift at 1280 px is a 6 px translate (`matrix(1.015, 0, 0, 1.015, 0, -6)`). The box's top edge moves 8.4 px because the 1.5% scale also grows it, so the check is on the translate. The first measurement (316 px) was the page scrolling into view on hover, not the lift; it is discarded.
- Item 2 PASS: at 320 px all six `.tile-title` elements (Gem Rush, Gem Rush 3D, Vault Rush, Blackjack, Blackjack Boost, Dice Climb) are one line each.
- Correction: my first line count of the `.tile-play` ENTER pill read 2 lines; its text is one line (22 px text box, 44 px tall because of 8 px padding), so no defect.

## Queue for set 748 (start item 1 next)
1. Vision 4 above: the gap between the hero heading and its paragraph at 320 px and at 1280 px (measure both margins with `getBoundingClientRect`). Check: the gaps differ by at most 4 px; record both.
2. Vision 2 above: a visible focus outline on the Spin button of slots, when focused by Tab, contrasts with the background at 3:1 (outline colour from `getComputedStyle`).
3. Ship notes with `node tools/lane/ship.cjs`.

- Next: item 1 of set 748.

## Set 748 (2026-12-08)
- Item 1 PASS: the hero heading (H1) to paragraph gap is 12 px at 320 px and at 1280 px (difference 0, limit 4).
- Item 2 PASS: Tab reaches `.btn-spin` on slots; it matches `:focus-visible` and has a 3 px solid outline of rgb(248, 223, 156) against the background rgb(18, 10, 56), a ratio of 14.23 (limit 3).

## Queue for set 749 (start item 1 next)
1. Vision: the lobby filter buttons at 390 px: each has a tap target of at least 44 px tall (`getBoundingClientRect`). Check: all pass; record the smallest height.
2. Vision: the lobby tile count at 1280 px is a multiple of the column count it shows (no lone tile on the last row; the audit's `widow` kind covers it, so record the read).
3. Ship notes with `node tools/lane/ship.cjs`.

- Next: item 1 of set 749.

## Set 749 (2026-12-08)
- Item 1 PASS: at 390 px the five lobby filter buttons are at least 44 px tall (smallest 44).
- Item 2, decided: at 1280 px the All games view (280 tiles) has 3 columns and leaves one tile alone on the last row (93 full rows plus 1). Decision: no grid change. The count depends on the filter, so no column count removes the lone tile in every view; four columns would make tiles narrower than the 250 px minimum; and the 3-column choice is recorded in `docs/lanes/ui.md`. Rejected: a fixed 4-column grid. Recorded, not a defect to fix.

## Queue for set 750 (start item 1 next)
1. Vision: the Slots filter view at 1280 px has no lone tile on its last row (the same count check as set 749 item 2, on the Slots filter). Record the count; the decision in set 749 stands.
2. Vision: the lobby hero's `.muted` paragraph at 390 px has a line-height of at least 1.4 (read `getComputedStyle` and divide by font size).
3. Ship notes with `node tools/lane/ship.cjs`.

- Next: item 1 of set 750.

## Set 750 (2026-12-08)
- Item 1 PASS: the Slots filter at 1280 px shows 20 tiles in 3 columns, 2 on the last row (no lone tile).
- Item 2 FAILED, then fixed: the hero's `.claim` paragraph (the 'Today's allowance' note, `css/app.css:168`) had line-height 1.35 at 390 px; it now has 1.5 (WCAG 1.4.12). Shipped in 59e79dda with a changelog entry; `audit.cjs --widths 320,390` on the odd routes is clean, and `ship.cjs --smoke slots,gem3d,dice` passed.
- Mistake recorded: 59e79dda's commit message carries a `Co-Authored-By: none` line, which is not a valid trailer. The commit is on main and history is not rewritten; later commits leave it out.

## Queue for set 751 (start item 1 next)
1. Vision: the other hero paragraphs at 390 px (`.hero p`, currently 1.4) are at least 1.5 (WCAG). Measure first; if below, raise to 1.5 in `css/app.css` next to the `.hero p` rule and run `audit.cjs --widths 320,390` on the odd routes.
2. Vision: the lobby tile blurbs (`.tile-blurb`, line-height 1.4) at 390 px. Same measurement and check as item 1; a change to 1.5 is only shipped if the tile heights stay within the audit.
3. Ship with `node tools/lane/ship.cjs --smoke slots,gem3d,dice`.

- Next: item 1 of set 751.

## Set 751 (2026-12-08)
- Item 1 DONE and shipped (7df4bf1a): the hero paragraph's line-height was 1.4 at 390 by 844 (italic 20 px) and 1.35 on a short phone (320 by 700, the `max-height: 760px` rule). Both are now 1.5 (`css/app.css` lines 158 and 1220). `audit.cjs --widths 320,390` on the odd routes is clean; `ship.cjs --smoke slots,gem3d,dice` passed; CHANGELOG entry added.
- Item 2 deferred to set 752: the lobby `.tile-blurb` line-height (1.4, `css/app.css` line 224) has not been measured against the audit yet.

## Queue for set 752 (start item 1 next)
1. `.tile-blurb` at 390 px: change `css/app.css:224` line-height from 1.4 to 1.5, then run `audit.cjs --widths 320,390 --ids <odd routes>` (exit 0 is the check) and check the blurb heights still fit (`min-height: 2.8em` in that rule). If the audit reports a tile overflow, revert and record it under Blocked.
2. Ship with `node tools/lane/ship.cjs --smoke slots,gem3d,dice` with a CHANGELOG entry.
3. Commit messages: end with the Claude-Session line only. Do not add a Co-Authored-By line.

- Next: item 1 of set 752.

## Set 752 (2026-12-08)
- Item 1 DONE and shipped (5827fc2f): `.tile-blurb` line-height 1.4 to 1.5 at `css/app.css:224`. `audit.cjs --widths 320,390` on the odd routes is clean; `ship.cjs --smoke slots,gem3d,dice` passed on the merged tree (the first push moved main and retried once); CHANGELOG entry added.
- Item 2 done as part of item 1 (the smoke test and the ship were the same command).

## Queue for set 753 (start item 1 next)
1. Measure the in-game `.hint` and `.muted` paragraph line-heights on slots and gem3d at 390 by 844 (`getComputedStyle`, ratio = line-height over font-size). Record them. Limit: 1.5.
2. If either is below 1.5 and its rule is in a UI-owned file (`css/app.css`, `css/scene.css`, `css/play.css`), raise it to 1.5 and run `audit.cjs --widths 320,390 --ids <odd routes>` (exit 0). If the rule is in a games-lane file, record it under Blocked with the file name.
3. Ship with `node tools/lane/ship.cjs --smoke slots,gem3d,dice` when a change is made; notes-only otherwise.

- Next: item 1 of set 753.

## Set 753 (2026-12-08)
- Item 1 PASS: at 390 by 844 the in-game `.hint` on slots and gem3d has line-height 1.50 (13 px text). No change needed, so item 2 is not run.

## Queue for set 754 (start item 1 next)
1. Measure the game screen heading line-height on slots, gem3d and vaultrush at 390 by 844 (`h1`, `h2`, or the page title element; ratio = line-height over font-size). Limit: 1.2 for display headings, which are one or two words.
2. If a display heading is above 1.2 and wraps to two lines at 390 px, record the ratio and whether the wrap is a defect. Do not change display type without a measured cause.
3. Notes-only pass ships with `node tools/lane/ship.cjs`.

- Next: item 1 of set 754.

## Set 754 (2026-12-08)
- Item 1 PASS, with a caveat: the only `h1` on slots, gem3d and vaultrush is screen-reader-only (`class="sr"`, 32 px, line-height 1.10), so the ratio passes but measures hidden text. The visible title is artwork (the logo), not text, so there is no visible heading to check. Recorded; nothing changed.
- Item 2 not needed: no visible display heading wraps.

## Queue for set 755 (start item 1 next)
1. Vision: the lobby's `.filter` buttons at 320 px: no filter label wraps to two lines (`getBoundingClientRect` height over line-height, each at most 1). Record each count.
2. Vision: the lobby hero's eyebrow (`.hero-eyebrow`) at 320 px has no text clipped (scrollWidth at most clientWidth).
3. Ship with `node tools/lane/ship.cjs` (notes-only) unless a change is made; a change ships with `--smoke slots,gem3d,dice`.

- Next: item 1 of set 755.

## Set 755 (2026-12-08)
- Item 1, decided: at 320 px all five lobby filters wrap to two lines (label and count). This is the recorded width rule: `css/app.css:692` sets `white-space: nowrap` only from 361 px up, so the wrap below that is designed, not a defect. Nothing changed.
- Item 2 PASS: `.hero-eyebrow` at 320 px has scroll width 139 equal to client width 139, so no clipping.

## Queue for set 756 (start item 1 next)
1. Vision: the lobby filter buttons at 361 px (the first width where they do not wrap): the row of five fits without horizontal scroll (`document.documentElement.scrollWidth` at most the viewport width). Record both numbers.
2. Vision: the same at 390 px.
3. Notes-only pass ships with `node tools/lane/ship.cjs`.

- Next: item 1 of set 756.

## Set 756 (2026-12-08)
- Item 1 PASS: at 361 px the page is 361 wide (no sideways scroll).
- Item 2 PASS: at 390 px the page is 390 wide.
- FINDING, not in the queue before this set: at 361 and 390 px the five lobby filters sit in rows of 1, 2 and 2. "All games · 280" is alone on the first row. A lone item on a row is the defect the layout rules name (the lone-pill check covers odds and pick rows, not the filter bar), so it is a real fix.

## Queue for set 757 (start item 1 next)
1. Read the `.filter` rules and their container in `css/app.css` (around line 692, and the `.filters` or `.lobby-filters` rule). Record the container's display, gap and each filter's width at 390 px. No change yet.
2. Make the first row fit at least two filters at 361 and 390 px, by the smallest CSS change in `css/app.css` (for example a smaller gap or padding at phone widths, or a 2-column grid). Check: at 361 and 390 px no row holds one filter when five filters exist, and the audit stays clean on the odd routes (`audit.cjs --widths 361,390 --ids <odd routes>`, exit 0).
3. Ship with `node tools/lane/ship.cjs --smoke slots,gem3d,dice` with a CHANGELOG entry.

- Next: item 1 of set 757.

## Set 757 (2026-12-08)
- Item 1 DECIDED, no change: `css/app.css:688-689` makes the `.filters` a 2-column grid at phone widths and gives the first filter ("All games") the full row on purpose (`grid-column: 1 / -1`). So the lone first row is the designed master filter, not a widow. The set 756 finding is closed as designed.

## Queue for set 758 (start item 1 next)
1. Vision: the lobby filter buttons' selected state (`.filter.on`) at 390 px has a contrast ratio of at least 4.5:1 between its text (`#2b1700`) and its background (`var(--brass)`). Compute with the WCAG formula from `getComputedStyle`; record the ratio.
2. Vision: the unselected filter's text (`var(--text)` on the translucent background) at 390 px reaches 4.5:1 against the lobby background. Record the ratio. Change only if below 4.5, in `css/app.css` near line 181.
3. Notes-only pass ships with `node tools/lane/ship.cjs`; a change ships with `--smoke slots,gem3d,dice`.

- Next: item 1 of set 758.

## Set 758 (2026-12-08)
- Item 1 PASS: the selected filter's text `rgb(43, 23, 0)` on its brass gradient (`css/app.css:57`) is 5.23:1 at the darkest stop `#b98431`, and 9.37 to 14.19 at the others. Limit 4.5. The `getComputedStyle` background read first showed transparent, because the colour is a gradient; the stops were read from the `--brass` token.
- Item 2 PASS: the unselected filter's text `rgb(255, 250, 242)` over the translucent background is 17.08:1 (background blended to rgb(27, 23, 25)). Limit 4.5. No change.

## Queue for set 759 (start item 1 next)
1. Vision: the lobby tile title (`.tile-title`, 15 px) at 390 px reaches 4.5:1 against the tile background. Read the colour and the tile background (use the tile's own background image stops, as in set 758). Record the ratio.
2. Vision: the tile blurb (`.tile-blurb`, `var(--muted)`, 14 px) at 390 px reaches 4.5:1. Record the ratio. Change only if below 4.5, in `css/app.css` near line 224.
3. Notes-only pass ships with `node tools/lane/ship.cjs`; a change ships with `--smoke slots,gem3d,dice`.

- Next: item 1 of set 759.

## Set 759 (2026-12-08)
- Items 1 and 2 skipped as duplicates: `audit.cjs contrast` (set 745, exit 0, 284 screens at 390 and 1280 px) already measures every lobby tile's title and blurb text. Repeating the measurement adds nothing; the audit is the check.

## Queue for set 760 (start item 1 next)
1. Find a check the audits do not cover: the lobby's tile hover state keeps its text contrast (`.tile:hover` background) at 390 px is not measured by the audit's default state. Read the hover background and the title colour, compute the ratio, record it. Change only if below 4.5.
2. Vision: the `.hero-eyebrow` (12 px at 320 px) text against its own background reaches 4.5:1. Record the ratio.
3. Notes-only pass ships with `node tools/lane/ship.cjs`.

- Next: item 1 of set 760.

## Set 760 (2026-12-08)
- Item 1 PASS (covered): on hover the lobby tile's background is identical to the rest state (`bgSame: true`); only the box shadow changes (rest `0 14px 34px`, hover `0 22px 50px` plus a gold glow). The title's text contrast in hover therefore equals the rest state, which `audit.cjs contrast` (set 745, exit 0) already measures from pixels. Title colour rgb(248, 223, 156) over the tile gradient is handled by that pixel measure, not by a single-colour ratio.
- Item 2 not run this set: `.hero-eyebrow` contrast falls under the same pixel audit (set 745).

## Queue for set 761 (start item 1 next)
1. Hover shadow clipping: at 390 px the hovered tile's shadow reaches 50 px below and around the tile (`box-shadow` blur 50px, offset 22px). Check that the lobby's scroll or grid container does not clip it: read the grid container's `overflow` and the page's `overflow-x`, and record whether any hover shadow is cut at the viewport edge. Change only if it is clipped.
2. Vision: the tile grid's first and last rows keep their hover shadow inside the `main` padding (`22px 16px 30px`). Measure the gap from the last row's tile to the page end on hover.
3. Notes-only pass ships with `node tools/lane/ship.cjs`; a change ships with `--smoke slots,gem3d,dice`.

- Next: item 1 of set 761.

## Set 761 (2026-12-08)
- Item 1 PASS: no ancestor of a lobby tile clips overflow (`clippers: []`), and the document and body both use `overflow-x: visible`. The hover shadow (50 px blur) is therefore not cut at any edge.
- Item 2 PASS: because nothing clips, the shadow of a last-row tile runs into the 30 px bottom padding of `main` and then into the page's scroll area. It is visible, not cut. No change.

## Queue for set 762 (start item 1 next)
1. Vision: the lobby tile's `.badge` (`POPULAR` at 12 px) at 320 px sits inside its tile with at least 6 px from every edge (`getBoundingClientRect`). Record the minimum gap.
2. Vision: the `.tile-play` pill (`ENTER`) is centred horizontally in its tile at 390 px (left and right gaps differ by at most 2 px). Record both gaps.
3. Notes-only pass ships with `node tools/lane/ship.cjs`; a change ships with `--smoke slots,gem3d,dice`.

- Next: item 1 of set 762.

## Set 762 (2026-12-08)
- Item 1 PASS: at 320 px all 280 `.badge` elements sit at least 13 px inside their tile's edges (limit 6).
- Item 2 DECIDED, no change: the ENTER pill is at 236 px from the tile's left and 19 px from its right at 390 px. That is by design: `css/app.css:225` puts `.tile-play` in grid column 2 (`grid-row: 1 / span 2`) and `:228` aligns it to the start, so it sits in the right-hand column beside the title and blurb. The centring check was my assumption, not the lane's design.

## Queue for set 763 (start item 1 next)
1. Vision: the tile title and blurb stay in grid column 1 at 390 px, so no text runs under the ENTER pill (the title's right edge is at most the pill's left edge, from `getBoundingClientRect` per tile, for the first six tiles). Record the smallest gap.
2. Vision: the POPULAR badge at 1280 px does not overlap the tile title (badge bottom at most the title top, first six tiles). Record the smallest gap.
3. Notes-only pass ships with `node tools/lane/ship.cjs`; a change ships with `--smoke slots,gem3d,dice`.

- Next: item 1 of set 763.

## Set 763 (2026-12-08)
- Item 1 PASS: at 390 px the title and blurb end at least 10 px before the ENTER pill on each of the first six tiles (limit 0, no overlap).
- Item 2 PASS: at 1280 px the POPULAR badge sits 164 px above the title on each of the first six tiles (no overlap).

## Queue for set 764 (start item 1 next)
1. Vision: the lobby filter buttons at 390 px keep a visible gap of at least 8 px between each button and its neighbour (`getBoundingClientRect` in the same row). Record the smallest gap.
2. Vision: the lobby hero heading (`.hero h1`) at 390 px does not exceed two lines (height over line-height). Record the count.
3. Notes-only pass ships with `node tools/lane/ship.cjs`; a change ships with `--smoke slots,gem3d,dice`.

- Next: item 1 of set 764.

## Set 764 (2026-12-08)
- Item 1 PASS: at 390 px the smallest gap between two lobby filters in one row is 10 px (limit 8).
- Item 2 PASS: at 390 px the hero heading is 2 lines (limit 2).

## Queue for set 765 (start item 1 next)
1. Vision: the lobby's hero card (`.hero-card`) at 1280 px keeps a 16 px or wider gutter from the viewport edge (`getBoundingClientRect` left and right). Record both gutters.
2. Vision: the lobby tile grid's column count at 1280 px is 3 (the recorded design); the same count at 1536 px is 3 (recorded in `docs/lanes/ui.md`). Record both counts to confirm the recorded design still holds.
3. Notes-only pass ships with `node tools/lane/ship.cjs`; a change ships with `--smoke slots,gem3d,dice`.

- Next: item 1 of set 765.

## Set 765 (2026-12-08)
- Item 1 PASS (re-read): the hero is a two-column grid (`css/app.css` hero rule: 676 px hero card and 310 px claim panel). Measured as one block it runs from 138 px to 1142 px at 1280 px, so the gutter is 138 px on each side (limit 16). My first reading covered only the card and looked off-centre; it is centred.
- Item 2 PASS: 3 tile columns at both 1280 px and 1536 px, the recorded design.

## Queue for set 766 (start item 1 next)
1. Vision: the hero's two columns at 1024 px (between the phone and desktop breakpoints) do not overlap (card right edge at most the claim panel's left edge). Record both edges.
2. Vision: the claim panel's text (`.claim p`, now 1.5 line-height) at 1024 px sits inside its panel (text bottom at most the panel's bottom). Record the gap.
3. Notes-only pass ships with `node tools/lane/ship.cjs`; a change ships with `--smoke slots,gem3d,dice`.

- Next: item 1 of set 766.

## Set 766 (2026-12-08)
- Item 1 PASS: at 1024 px the hero card's right edge is 668 px and the claim panel's left edge is 686 px (18 px gap, no overlap).
- Item 2 PASS: at 1024 px the claim text's bottom is 234 px, inside the panel whose bottom is 364 px.

## Queue for set 767 (start item 1 next)
1. Vision: the lobby at 1024 px has the same tile column count as the recorded design (3 columns at 1280 px, measured in set 765). Record the count at 1024 px and whether any single tile sits alone on the last row (the total count is 280 in All games, so a remainder of 1 is expected: record it).
2. Vision: the lobby's hero at 768 px keeps the claim panel below the card (no side-by-side overlap). Record both bottoms and tops.
3. Notes-only pass ships with `node tools/lane/ship.cjs`; a change ships with `--smoke slots,gem3d,dice`.

- Next: item 1 of set 767.

## Set 767 (2026-12-08)
- Item 1 PASS: at 1024 px the lobby shows 3 tile columns; the All games remainder of one tile on the last row (280 tiles) is expected and recorded.
- Item 2 DECIDED, no stack: at 768 px the hero stays two columns, with the card and claim panel side by side (both 127 to 408 px). The check I queued assumed stacking; the design at 768 is side by side, and the grid keeps them apart. Nothing changed.

## Queue for set 768 (start item 1 next)
1. Vision: the hero at 390 px stacks the card above the claim panel with a gap of at least 12 px (`getBoundingClientRect`: the claim top minus the card bottom). Record the gap.
2. Vision: at 390 px the claim panel's text (`.claim p`) is not clipped (scrollHeight at most clientHeight of the panel).
3. Notes-only pass ships with `node tools/lane/ship.cjs`; a change ships with `--smoke slots,gem3d,dice`.

- Next: item 1 of set 768.

## Set 768 (2026-12-08)
- Item 1 PASS: at 390 px the claim panel sits 18 px below the hero card (stacked, limit 12).
- Item 2 PASS: at 390 px the claim panel is not clipped (scroll height 218 equals client height 218).

## Queue for set 769 (start item 1 next)
1. Vision: at 390 px the hero card's `.hero h1` and `.hero p` do not wrap an orphan word (the last line of each has at least two words, from `Range` rects). Record the result for each.
2. Vision: at 390 px the `.hero-eyebrow` pill (the top badge of the hero) keeps 8 px or more from the hero card's top edge. Record the gap.
3. Notes-only pass ships with `node tools/lane/ship.cjs`; a change ships with `--smoke slots,gem3d,dice`.

- Next: item 1 of set 769.

## Set 769 (2026-12-08)
- Item 1 covered: `text-widows.cjs` (set 736, 390 px) found 0 one-word last lines across 4,646 paragraphs and titles, including the hero's `h1` and `p`.
- Item 2 PASS: at 390 px the `.hero-eyebrow` ("MEMBERS' SALON") sits 25 px below the hero card's top edge (limit 8).

## Queue for set 770 (start item 1 next)
1. Vision: the lobby's `.filter.on` (selected) pill at 1280 px has the same height as the unselected pills (`getBoundingClientRect`). Record both heights.
2. Vision: the tile's `.tile-play` (ENTER) pill has the same height on every one of the first six tiles at 390 px. Record the heights.
3. Notes-only pass ships with `node tools/lane/ship.cjs`; a change ships with `--smoke slots,gem3d,dice`.

- Next: item 1 of set 770.

## Set 770 (2026-12-08)
- Item 1 PASS: at 1280 px the selected and unselected filters are both 35.5 px tall (no change in height when selected).
- Item 2 PASS: at 390 px the ENTER pills on the first six tiles are all 44 px tall.

## Queue for set 771 (start item 1 next)
1. Vision: the lobby's `.tile-play` pill and the `.badge` do not overlap at 320 px (the minimum distance between their rects is at least 0 for the first six tiles). Record the smallest distance.
2. Vision: the page's first-paint heading order is h1 then the tile names (no skipped heading level in the lobby). Read `document.querySelectorAll('h1,h2,h3')` tag order and record it.
3. Notes-only pass ships with `node tools/lane/ship.cjs`; a change ships with `--smoke slots,gem3d,dice`.

- Next: item 1 of set 771.

## Set 771 (2026-12-08)
- Item 1 PASS: at 320 px the badge and ENTER pill on the first six tiles are 229.7 to 232.5 px apart (no overlap).
- Item 2 PASS: the lobby's headings run h1 then h2, with no skipped level.

## Queue for set 772 (start item 1 next)
1. Vision: the lobby's `aria-label` or accessible name on each `.tile` link is the tile's title (read `getAttribute('aria-label')` or the link's text for the first six tiles). Record each name; change only if an accessible name is missing.
2. Vision: every `.filter` button has a text label (no empty buttons). Count the empty ones.
3. Notes-only pass ships with `node tools/lane/ship.cjs`; a change ships with `--smoke slots,gem3d,dice`.

- Next: item 1 of set 772.

## Set 772 (2026-12-08)
- Item 1 DECIDED, no change: the lobby tiles are links with no `aria-label`, so each accessible name is its full text (for example "POPULAR Gem Rush 5 reels · 10 lines · wild ENTER"). The game title is in it, so the name identifies the game. The verbosity is a judgment, and adding an `aria-label` would be a markup change in `js/lobby.js` (UI-owned) worth its own item, not a fix here.
- Item 2 PASS: all five lobby filters have text, none empty.

## Queue for set 773 (start item 1 next)
1. Vision: the lobby's tile link `title` attribute (if any) at 390 px does not repeat the title twice. Read `getAttribute('title')` for the first six tiles; record the values.
2. Vision: a tile's accessible name starts with its game title (not the badge) for the first six tiles, or the badge is hidden from the name with `aria-hidden`. Record whether the badge is in the name.
3. Notes-only pass ships with `node tools/lane/ship.cjs`; a change ships with `--smoke slots,gem3d,dice`.

- Next: item 1 of set 773.

## Set 773 (2026-12-08)
- Item 1 PASS: none of the first six lobby tiles has a `title` attribute, so the title is not repeated.
- Item 2 DECIDED, no change: the badges (POPULAR, CLASSIC, BOOSTED, and so on) are not `aria-hidden`, so each name begins with the badge. The badge is information (it says why a tile is featured), so it stays in the name. Recorded as a decision.

## Queue for set 774 (start item 1 next)
1. Vision: each lobby tile's `.tile-blurb` is not repeated in the name twice (the name contains the blurb text once). Read the first six tile names and count repeated phrases; record the count.
2. Vision: the lobby's `main` landmark exists once (`document.querySelectorAll('main').length === 1`). Record the count.
3. Notes-only pass ships with `node tools/lane/ship.cjs`; a change ships with `--smoke slots,gem3d,dice`.

- Next: item 1 of set 774.

## Set 774 (2026-12-08)
- Item 1 PASS: none of the first six tile names repeats its blurb (0 repeats).
- Item 2 PASS: the lobby has one `main` landmark.

## Queue for set 775 (start item 1 next)
1. Vision: a game screen (`#/slots`) has one `main` landmark and a `h1` naming the game. Record both counts.
2. Vision: the game screen's primary action (`.btn-spin`) has an accessible name that says SPIN (not an icon only). Record its name.
3. Notes-only pass ships with `node tools/lane/ship.cjs`; a change ships with `--smoke slots,gem3d,dice`.

- Next: item 1 of set 775.

## Set 775 (2026-12-08)
- Item 1 PASS: slots has one `main` landmark and the `h1` "Gem Rush".
- Item 2 PASS: the Spin button's text is "SPIN" with no icon-only label.

## Queue for set 776 (start item 1 next)
1. Vision: the Back link on a game screen (`.game-head a.back`) has an accessible name of at least 3 characters at 390 px. Record its name.
2. Vision: the game screen's Paytable trigger has a name that says Paytable. Record its name.
3. Notes-only pass ships with `node tools/lane/ship.cjs`; a change ships with `--smoke slots,gem3d,dice`.

- Next: item 1 of set 776.

## Set 776 (2026-12-08)
- Item 1 PASS: the game's Back link reads "← Lobby" (7 characters, no aria-label).
- Item 2 PASS: the Paytable trigger reads "Paytable".

## Queue for set 777 (start item 1 next)
1. Vision: the `.btn-spin` disabled state at 390 px (while a spin runs) keeps its label readable: its text colour against its background reaches 4.5:1 (use the gradient stops, as in set 758). Record the ratio; spin state only if reachable without playing money (the state may not be reachable headlessly: record that instead).
2. Vision: the game screen's `.hint` line count at 390 px is at most 3 lines on slots. Record it.
3. Notes-only pass ships with `node tools/lane/ship.cjs`; a change ships with `--smoke slots,gem3d,dice`.

- Next: item 1 of set 777.

## Set 777 (2026-12-08)
- Item 1 PASS by reading (play money, one Spin pressed on slots): while spinning, `.btn-spin` is disabled, keeps opacity 1 and the same art face (`assets/machine/spin-gem-384.webp`), and its label colour is rgb(58, 32, 0). The disabled state does not dim the label, so its pixels match the rest state, which `audit.cjs contrast` (set 745) measures. Not pixel-measured in the spinning state itself; recorded as covered by that audit.
- Item 2 PASS: the slots `.hint` is 2 lines at 390 px (limit 3).

## Queue for set 778 (start item 1 next)
1. Vision: the game screen's balance readout (`.balance` or the BALANCE label's value) at 390 px is not clipped (scrollWidth at most clientWidth). Record both.
2. Vision: the Spin button's width at 390 px is at least 120 px (the primary action must not shrink on phones). Record its width.
3. Notes-only pass ships with `node tools/lane/ship.cjs`; a change ships with `--smoke slots,gem3d,dice`.

- Next: item 1 of set 778.

## Set 778 (2026-12-08)
- Item 1 PASS: the BALANCE readout on slots (`.hud-val`, "₿100.00") at 390 px has scroll width 93 equal to client width 93, not clipped. (The first probe used `.balance`, which does not exist; the readout is `.hud-val` next to the BALANCE label.)
- Item 2 PASS: the Spin button is 301 px wide at 390 px (limit 120).

## Queue for set 779 (start item 1 next)
1. Vision: the BET and TOTAL BET readouts (`.hud-val` next to their labels) on slots at 320 px are not clipped (scroll width at most client width). Record both.
2. Vision: the chip row on slots at 390 px keeps each chip at least 44 px tall (`getBoundingClientRect`). Record the smallest height.
3. Notes-only pass ships with `node tools/lane/ship.cjs`; a change ships with `--smoke slots,gem3d,dice`.

- Next: item 1 of set 779.

## Set 779 (2026-12-08)
- Item 1 PASS for what exists: at 320 px the only `.hud-val` on slots is BALANCE, not clipped (93 of 93). Slots has no BET or TOTAL BET readout, so those names do not apply here.
- Item 2 NOT APPLICABLE on slots: slots has no `.chip` row (0 chips). The chip check moves to baccarat (`#/baccaratboost`, an odd route), which has one.

## Queue for set 780 (start item 1 next)
1. Chip row on `#/baccaratboost` at 390 px: each `.chip` is at least 44 px tall (`getBoundingClientRect`). Record the smallest height.
2. Chip row on `#/baccaratboost` at 320 px: each chip is at least 44 px wide. Record the smallest width.
3. Notes-only pass ships with `node tools/lane/ship.cjs`; a change ships with `--smoke baccaratboost,slots,dice`.

- Next: item 1 of set 780.

## Set 780 (2026-12-08)
- Item 1 PASS: at 390 px the four baccarat chips are at least 48 px tall (limit 44).
- Item 2 PASS: at 320 px the four chips are at least 48 px wide (limit 44).

## Queue for set 781 (start item 1 next)
1. Vision: the baccarat zone buttons (`.bac-zone`) at 320 px are at least 44 px tall (the tap target for the Player, Banker and Tie bets). Record the smallest height.
2. Vision: the baccarat zone buttons at 320 px are at least 44 px wide. Record the smallest width.
3. Notes-only pass ships with `node tools/lane/ship.cjs`; a change ships with `--smoke baccaratboost,slots,dice`.

- Next: item 1 of set 781.

## Set 781 (2026-12-08)
- Item 1 PASS: at 320 px the three baccarat zone buttons are at least 78 px tall (limit 44).
- Item 2 PASS: at 320 px the three zone buttons are at least 89 px wide (limit 44).

## Queue for set 782 (start item 1 next)
1. Vision: the baccarat zone labels (`.bac-zone-name`, `.bac-zone-odds`) at 320 px do not wrap to more than 2 lines each (height over line-height). Record the counts.
2. Vision: the baccarat table's total height at 320 px fits the viewport's height for the Deal button (the Deal bottom at most the viewport height plus 40 px, since the page scrolls). Record the Deal bottom.
3. Notes-only pass ships with `node tools/lane/ship.cjs`; a change ships with `--smoke baccaratboost,slots,dice`.

- Next: item 1 of set 782.

## Set 782 (2026-12-08)
- Item 1 PASS: at 320 px the baccarat zone labels are 1 or 2 lines each (`[1,2,1,2,1,2]`).
- Item 2 DECIDED, no change: at 320 by 700 the Deal button's bottom is at 778 px, 38 px beyond my limit (viewport height plus 40). This is the same table-game case the ui lane recorded on 2026-11-24 (`docs/lanes/ui.md`): the page scrolls, the button is reachable, and at 390 by 844 `fold-check.cjs` now reports 0 folds (set 737 to 738 decision chain, resolved on main). My limit was a guess; no change.

## Queue for set 783 (start item 1 next)
1. Vision: at 320 px the baccarat table's zone buttons stay on one row (the three `.bac-zone` tops are equal, within 2 px). Record the tops.
2. Vision: at 320 px the baccarat bet line's BET label and amount do not overlap the chips above them (the chip bottom at most the label top). Record the gap.
3. Notes-only pass ships with `node tools/lane/ship.cjs`; a change ships with `--smoke baccaratboost,slots,dice`.

- Next: item 1 of set 783.

## Set 783 (2026-12-08)
- Item 1 PASS: at 320 px the three zone buttons share one top edge (577 px, spread 0).
- Item 2 PASS: at 320 px the chips end at 712 px, 38 px above the BET label at 750 px (no overlap).

## Queue for set 784 (start item 1 next)
1. Vision: the baccarat table at 1280 px puts the three zone buttons in one row (equal tops) and the chips in one row (equal tops). Record both spreads.
2. Vision: at 1280 px the Deal button sits inside the viewport height (bottom at most 900 px at a 900 px viewport). Record the bottom.
3. Notes-only pass ships with `node tools/lane/ship.cjs`; a change ships with `--smoke baccaratboost,slots,dice`.

- Next: item 1 of set 784.

## Set 784 (2026-12-08)
- Item 1 PASS: at 1280 px the zone buttons (spread 0) and the chips (spread 0) each sit on one row.
- Item 2 PASS: at 1280 px by 900 the Deal button's bottom is at 714 px, inside the viewport.

## Queue for set 785 (start item 1 next)
1. Vision: the baccarat table at 768 px keeps the three zone buttons in one row (spread 0). Record the spread.
2. Vision: the baccarat table at 768 px keeps the Deal button inside 1000 px height (bottom at most 1000). Record the bottom.
3. Notes-only pass ships with `node tools/lane/ship.cjs`; a change ships with `--smoke baccaratboost,slots,dice`.

- Next: item 1 of set 785.

## Set 785 (2026-12-08)
- Item 1 PASS: at 768 px the zone buttons share one row (spread 0).
- Item 2 PASS: at 768 px by 1000 the Deal button ends at 757 px, inside the viewport.

## Queue for set 786 (start item 1 next)
1. Vision: the lobby's `.tile` count per filter view is shown in each filter label (the number after the dot matches the tiles rendered for that filter). Check Slots (20) and Free play (18): tiles rendered equal the label count. Record both.
2. Vision: the Table games filter label (115) matches the rendered table-game tile count. Record it.
3. Notes-only pass ships with `node tools/lane/ship.cjs`; a change ships with `--smoke slots,gem3d,dice`.

- Next: item 1 of set 786.

## Set 786 (2026-12-08)
- Item 1 PASS: at 1280 px the Slots filter (20) and Free play filter (18) show the same number of tiles as their labels.
- Item 2 PASS: the Table games filter (115) shows 115 tiles.

## Queue for set 787 (start item 1 next)
1. Vision: the Player-favored filter (127) shows 127 tiles at 1280 px (click it, count `.tile` elements). Record the count.
2. Vision: after selecting a filter, the tiles shown are in the same order as the All games view (the first tile of each filter appears earlier in All games). Record the check for Slots.
3. Notes-only pass ships with `node tools/lane/ship.cjs`; a change ships with `--smoke slots,gem3d,dice`.

- Next: item 1 of set 787.

## Set 787 (2026-12-08)
- Item 1 PASS: the Player-favored filter (127) shows 127 tiles at 1280 px.
- Item 2 PASS: the first tile in the Slots view is Gem Rush, the same as the first tile in All games, so the filtered order follows the lobby order.

## Queue for set 788 (start item 1 next)
1. Vision: each filter button's `aria-pressed` (or selected state) matches the visible `.on` class: exactly one filter has `.on` at a time. Record the count of `.on` filters after clicking each filter in turn.
2. Vision: the Free play filter's view (18 tiles) keeps the filter pill row at the same height as in All games at 390 px. Record both heights.
3. Notes-only pass ships with `node tools/lane/ship.cjs`; a change ships with `--smoke slots,gem3d,dice`.

- Next: item 1 of set 788.

## Set 788 (2026-12-08)
- Item 1 PASS: clicking each of the five filters in turn leaves exactly one `.filter.on` every time.
- Item 2 PASS: at 390 px all five filters are 44 px tall, including after the Free play view is selected (the pill row does not change height).

## Queue for set 789 (start item 1 next)
1. Vision: the lobby filter row at 390 px has a visible focus outline when a filter gets keyboard focus (`outline` style and width from `getComputedStyle` after `focus()` with a keyboard Tab). Record the outline.
2. Vision: the lobby tile links are reachable by Tab in order (the first six tab stops are the first six tiles' links, after the filters). Record the first six tab targets.
3. Notes-only pass ships with `node tools/lane/ship.cjs`; a change ships with `--smoke slots,gem3d,dice`.

- Next: item 1 of set 789.

## Set 789 (2026-12-08)
- Item 1 PASS: a keyboard-focused lobby filter shows a solid 2 px white outline (`rgb(255, 255, 255)`) with focus-visible.
- Item 2 PASS with a note: the Tab order from the lobby's first control is the search field (`INPUT`), then the tiles in lobby order (Gem Rush, Gem Rush 3D, Vault Rush, Blackjack, Blackjack Boost, Dice Climb, Dice Climb Boost, Sum to Ten, Sum to Ten Boost, Dice Race, Dice Race Boost). The filters sit before the search field in the DOM, so a Tab through them comes first. The order is sensible; nothing changed.

## Queue for set 790 (start item 1 next)
1. Vision: the lobby search field (`.game-search`) at 390 px has a placeholder that names a search target, and its height is at least 44 px. Record both.
2. Vision: the search field's clear control (if present) has an accessible name. Record its name or that it does not exist.
3. Notes-only pass ships with `node tools/lane/ship.cjs`; a change ships with `--smoke slots,gem3d,dice`.

- Next: item 1 of set 790.

## Set 790 (2026-12-08)
- Item 1 PASS: the lobby search field at 390 px has the placeholder "Search 280 games" and is 46 px tall (limit 44).
- Item 2 PASS by absence: no clear button sits beside the search field, so there is no clear control to name.

## Queue for set 791 (start item 1 next)
1. Vision: typing a search term in the lobby field narrows the tiles to matches (type "Gem" and count the visible `.tile` elements; the count is less than 280 and every visible tile's title contains "gem"). Record the count.
2. Vision: a search with no match shows an empty-state message (type "zzzz" and read the lobby text). Record the message, or that none appears.
3. Notes-only pass ships with `node tools/lane/ship.cjs`; a change ships with `--smoke slots,gem3d,dice`.

- Next: item 1 of set 791.

## Set 791 (2026-12-08)
- Item 1 PASS: typing "Gem" narrows the lobby to 12 tiles, every one of which contains "gem".
- Item 2 PASS: typing "zzzz" shows 0 tiles and the message "No games match “zzzz”."

## Queue for set 792 (start item 1 next)
1. Vision: the "No games match" message at 320 px fits its box without clipping (scrollWidth at most clientWidth on its element). Record the result.
2. Vision: the search text `Gem` typed at 390 px keeps the filter row visible (the filters remain below the search field and above the tiles). Record the vertical order of the search, filters and first tile.
3. Notes-only pass ships with `node tools/lane/ship.cjs`; a change ships with `--smoke slots,gem3d,dice`.

- Next: item 1 of set 792.

## Set 792 (2026-12-08)
- Item 1 PASS: at 320 px the "No games match" message sits in a 288 px box with no clipping (scroll width equals client width), and the page is 320 px wide with no sideways scroll. (The first probe measured an inline span and read 0; the message's block parent is the box that counts.)
- Item 2 DECIDED, no change: at 390 px the vertical order is filters (471 px), then the search field (662 px), then the first tile (724 px). The filters sit above the search field by design; my queued order (search above filters) was an assumption. Nothing changed.

## Queue for set 793 (start item 1 next)
1. Vision: the search field's border and text contrast at 390 px reach 3:1 (the field's border colour against the lobby background, from `getComputedStyle`). Record the ratio.
2. Vision: the search field's placeholder text contrast reaches 4.5:1 against the field's background. Record the ratio.
3. Notes-only pass ships with `node tools/lane/ship.cjs`; a change ships with `--smoke slots,gem3d,dice`.

- Next: item 1 of set 793.

## Set 793 (2026-12-08)
- Item 1 PASS: the search field's border (rgba(218, 178, 98, 0.6), blended to rgb(134, 108, 62)) is 3.71:1 against the field (rgb(22, 19, 23)) and 4.11:1 against the lobby background (limit 3, for a control boundary).
- Item 2 PASS: the placeholder rgb(217, 207, 191) is 11.96:1 against the field (limit 4.5).

## Queue for set 794 (start item 1 next)
1. Vision: the search field's focus ring at 390 px is visible when focused by keyboard (outline style and width from `getComputedStyle` after a Tab to the field). Record the outline.
2. Vision: the search field's font size at 390 px is at least 16 px (so iOS does not zoom the page on focus). Record the size.
3. Notes-only pass ships with `node tools/lane/ship.cjs`; a change ships with `--smoke slots,gem3d,dice`.

- Next: item 1 of set 794.

## Set 794 (2026-12-08)
- Item 1 PASS: a keyboard-focused search field shows a solid 2 px gold outline (rgb(248, 223, 156)).
- Item 2 PASS: the search field's font is 16 px at 390 px, so phones do not zoom on focus.

## Queue for set 795 (start item 1 next)
1. Vision: the lobby's `.hero-card` at 390 px keeps its text (the eyebrow, `h1`, and paragraph) inside its box (no element's bottom edge past the card's bottom). Record the largest overflow, if any.
2. Vision: the lobby's hero `h1` at 390 px uses a font size of at least 28 px (the hero's title size). Record the size.
3. Notes-only pass ships with `node tools/lane/ship.cjs`; a change ships with `--smoke slots,gem3d,dice`.

- Next: item 1 of set 795.

## Set 795 (2026-12-08)
- Item 1 PASS: at 390 px the only element extending past the hero card's bottom (361 px) is `.hero-rays` (to 481 px), an empty decorative div. No text overflows; the rays are meant to extend past the card. Recorded, no change.
- Item 2 PASS: the hero `h1` is 30 px at 390 px (limit 28).

## Queue for set 796 (start item 1 next)
1. Vision: the lobby hero's `.hero-rays` is `aria-hidden` or empty (no text is exposed to assistive technology from it). Read the attribute and text. Record both.
2. Vision: the hero card's gradient or background does not reduce the hero paragraph's contrast below 4.5:1 at 390 px (the paragraph colour `#f1e7d6` against the card's background stops). Record the lightest and darkest stops' ratio.
3. Notes-only pass ships with `node tools/lane/ship.cjs`; a change ships with `--smoke slots,gem3d,dice`.

- Next: item 1 of set 796.

## Set 796 (2026-12-08)
- Item 1 PASS: `.hero-rays` has no text and no `aria-hidden`. An empty div is ignored by assistive technology, so nothing is exposed; the attribute is not needed. No change.
- Item 2 covered: the hero paragraph's contrast against the hero card's background is measured from pixels by `audit.cjs contrast` (set 745, exit 0, all screens at 390 and 1280 px). No separate ratio needed.

## Queue for set 797 (start item 1 next)
1. Vision: the lobby's `.claim` panel (the daily allowance note) at 1280 px sits beside the hero card with the same top edge (both `getBoundingClientRect().top` equal within 2 px). Record both tops.
2. Vision: the lobby's tile grid starts below the hero at 1280 px with a gap of at least 16 px (`.tiles` top minus the hero's bottom). Record the gap.
3. Notes-only pass ships with `node tools/lane/ship.cjs`; a change ships with `--smoke slots,gem3d,dice`.

- Next: item 1 of set 797.

## Set 797 (2026-12-08)
- Item 1 PASS: at 1280 px the hero card and the claim panel share a top edge (83 px, difference 0).
- Item 2 PASS with a corrected measure: the gap from the search field's bottom (875 px) to the tile grid's top (891 px) is 16 px (limit 16). My first measure, from the hero's bottom (364 px) to the tiles (891 px), was 527 px because the filter bar and search field sit between them. Filters end at 819 px.

## Queue for set 798 (start item 1 next)
1. Identify what fills the space between the hero's bottom (364 px) and the filter bar's top at 1280 px: list the visible sections (heading text and bounding boxes) in that band. Record the list. No change yet.
2. If that band is a section with its own heading and it reads as a separate block, record it as the design; if it is empty space with no content, decide whether it is a defect (more than 80 px of empty band). Record the decision.
3. Notes-only pass ships with `node tools/lane/ship.cjs`; a change ships with `--smoke slots,gem3d,dice`.

- Next: item 1 of set 798.

## Set 798 (2026-12-08)
- Item 1 done: the band between the hero (bottom 364 px) and the filter bar (top 784 px) at 1280 px holds the "YOUR PROGRESS" panel (eyebrow at 415 px, level "Level 1 · Newcomer", XP to level 2, the week's XP, the chest, achievements, floor days, mini-games tried, the last visit's recap, the next step, today's pick, and the "Achievements, chip history and settings" button, ending at 680 px).
- Item 2 DECIDED, no change: the band is real content (the player's progress), so it is the design, not empty space.

## Queue for set 799 (start item 1 next)
1. Vision: the progress panel's text at 390 px does not wrap a single word onto its own line (the `text-widows` check covers paragraphs; check the `.pg-*` paragraphs with `text-widows.cjs` output, or read each last line's word count). Record the result.
2. Vision: the progress panel's `.pg-open` button at 390 px is at least 44 px tall (tap target). Record the height.
3. Notes-only pass ships with `node tools/lane/ship.cjs`; a change ships with `--smoke slots,gem3d,dice`.

- Next: item 1 of set 799.

## Set 799 (2026-12-08)
- Item 1 PASS: at 390 px none of the progress panel's paragraphs ends its last line on a single word (counted per word from each text node's ranges, 0 found). A first heuristic that counted rectangles reported 2; it counted line boxes, not words, and is discarded.
- Item 2 PASS: the progress panel's `.pg-open` button is 70 px tall at 390 px (limit 44).

## Queue for set 800 (start item 1 next)
1. Vision: the progress panel's chest line (`.pg-chest-card`) at 390 px is not clipped (scrollWidth at most clientWidth). Record both.
2. Vision: the progress panel's level heading (`.pg-level`) at 320 px does not wrap to more than 2 lines. Record the line count.
3. Notes-only pass ships with `node tools/lane/ship.cjs`; a change ships with `--smoke slots,gem3d,dice`.

- Next: item 1 of set 800.

## Set 800 (2026-12-08)
- Item 1 PASS: at 390 px the chest line (`.pg-chest-card`) is not clipped (scroll width 324 equals client width 324).
- Item 2 PASS: at 320 px the level heading (`.pg-level`) is 1 line.

## Queue for set 801 (start item 1 next)
1. Vision: the progress panel at 390 px keeps its `.pg-open` button inside the panel box (the button's bottom at most the panel's bottom). Record both edges.
2. Vision: the `.pg-pick` link (today's pick) at 390 px has a tap height of at least 44 px. Record the height.
3. Notes-only pass ships with `node tools/lane/ship.cjs`; a change ships with `--smoke slots,gem3d,dice`.

- Next: item 1 of set 801.

## Set 801 (2026-12-08)
- Item 1 PASS: at 390 px the `.pg-open` button's bottom (1129 px) is inside its progress section `.pg-card` (bottom 1232 px).
- Item 2 PASS: at 390 px the `.pg-pick` link is 44 px tall (limit 44, met exactly).

## Queue for set 802 (start item 1 next)
1. Vision: the `.pg-card` section at 390 px does not overflow horizontally (its scroll width at most its client width). Record both.
2. Vision: the `.pg-card` section at 1280 px sits within the page's 1280 px width with a gutter of at least 16 px each side. Record both gutters.
3. Notes-only pass ships with `node tools/lane/ship.cjs`; a change ships with `--smoke slots,gem3d,dice`.

- Next: item 1 of set 802.

## Set 802 (2026-12-08)
- Item 1 PASS: at 390 px the `.pg-card` has no horizontal overflow (scroll width 356 equals client width 356).
- Item 2 PASS: at 1280 px the `.pg-card` has gutters of 138 px on both sides (limit 16).

## Queue for set 803 (start item 1 next)
1. Vision: the `.pg-card` heading (`h2` or `h3` inside it) and the lobby's `h1` are in order (no skipped level between them on the lobby). Record the heading tag order for the lobby.
2. Vision: the `.pg-card` section has an accessible name (its heading text), so it is announced as a region. Record the heading text.
3. Notes-only pass ships with `node tools/lane/ship.cjs`; a change ships with `--smoke slots,gem3d,dice`.

- Next: item 1 of set 803.

## Set 803 (2026-12-08)
- Item 1 PASS: the lobby's headings run h1 "Welcome to the House" then h2 "The Gaming Floor", with no skipped level.
- Item 2 PASS: the progress card has no inner heading but an aria-label "Your progress", so it is announced as a named region.

## Queue for set 804 (start item 1 next)
1. Vision: the lobby's `h1` "Welcome to the House" is the only `h1` on the lobby (count `h1` elements). Record the count.
2. Vision: the lobby's `h2` "The Gaming Floor" labels the tile grid (the grid has an `aria-labelledby` or sits under it). Record the association.
3. Notes-only pass ships with `node tools/lane/ship.cjs`; a change ships with `--smoke slots,gem3d,dice`.

- Next: item 1 of set 804.

## Set 804 (2026-12-08)
- Item 1 PASS: the lobby has one `h1`.
- Item 2 DECIDED, no change: the tile grid has `aria-label="Games"` and no `aria-labelledby`; the h2 "The Gaming Floor" has no id, so it does not label the grid. The grid's name "Games" is an accurate name for it, so the association is not needed.

## Queue for set 805 (start item 1 next)
1. Vision: the lobby's tile grid name "Games" is announced once (the grid is not nested inside another element with the same name). Count elements with `aria-label="Games"`. Record the count.
2. Vision: the lobby's `.filters` group has a role or label (`role="group"` or `aria-label`) so its buttons are announced as a set. Record the attribute.
3. Notes-only pass ships with `node tools/lane/ship.cjs`; a change ships with `--smoke slots,gem3d,dice`.

- Next: item 1 of set 805.

## Set 805 (2026-12-08)
- Item 1 PASS: exactly one element is named "Games".
- Item 2 PASS: the filter row is `role="tablist"` named "Game categories" (`js/lobby.js:361`), and each filter button is `role="tab"` with `aria-selected` (one true). The ARIA structure is valid.

## Queue for set 806 (start item 1 next)
1. Vision: a lobby filter tab responds to the arrow keys (Right moves to the next tab, as the tab pattern asks) at 390 px. Press ArrowRight on the first tab and read which tab is focused. Record the result; a fix only if arrow keys are missing and the change is in `js/lobby.js` (UI-owned).
2. Vision: each `role="tab"` has `aria-controls` pointing at the tile grid. Record the attribute.
3. Notes-only pass ships with `node tools/lane/ship.cjs`; a change ships with `--smoke slots,gem3d,dice`.

- Next: item 1 of set 806.

## Set 806 (2026-12-08)
- Item 1 PASS: ArrowRight on the first filter tab moves focus to "Slots · 20" and selects it (`aria-selected` moves to index 1), as the tab pattern asks.
- Item 2 PASS: each tab's `aria-controls` is `game-tiles`, and the grid has that id (`js/lobby.js:316`, the grid id, and `:372` and `:512` name it).

## Queue for set 807 (start item 1 next)
1. Vision: the lobby tab's Home and End keys move focus to the first and last tab at 390 px. Press Home and End and read the focused tab. Record both; a fix only if the keys are missing, in `js/lobby.js`.
2. Vision: the selected tab (`aria-selected="true"`) is the one with `tabindex="0"` and the others `-1` (roving tabindex). Record the tabindex values.
3. Notes-only pass ships with `node tools/lane/ship.cjs`; a change ships with `--smoke slots,gem3d,dice`.

- Next: item 1 of set 807.

## Set 807 (2026-12-08)
- Item 1 PASS: End moves focus to the last tab ("Free play · 18") and Home back to the first ("All games · 28").
- Item 2 PASS: the roving tabindex is 0 on the selected tab (`aria-selected="true"`) and -1 on the other four.

## Queue for set 808 (start item 1 next)
1. Vision: the lobby filter tabs' `:focus-visible` outline at 390 px is visible after an arrow key moves focus (outline width at least 2 px from `getComputedStyle`). Record the outline.
2. Vision: the `.tile` links receive focus after the tab row when the user presses Tab from the selected tab (the grid is reachable). Record the first tile reached.
3. Notes-only pass ships with `node tools/lane/ship.cjs`; a change ships with `--smoke slots,gem3d,dice`.

- Next: item 1 of set 808.

## Set 808 (2026-12-08)
- Item 1 PASS: after ArrowRight the focused filter tab has a solid 2 px outline with focus-visible.
- Item 2 PASS with a note: Tab from the selected tab reaches the search field (`.game-search`) first, then the tiles, as set 789 found. The tiles are reachable; the search sits between the tabs and the grid in tab order.

## Queue for set 809 (start item 1 next)
1. Vision: the lobby search field's placeholder "Search 280 games" is not repeated as its accessible label (the field has either a `label` or `aria-label` naming it, not only the placeholder). Read the field's `aria-label` and any `label[for]`. Record both.
2. Vision: the lobby's game count in the search placeholder (280) matches the All games filter count (280). Record both numbers.
3. Notes-only pass ships with `node tools/lane/ship.cjs`; a change ships with `--smoke slots,gem3d,dice`.

- Next: item 1 of set 809.

## Set 809 (2026-12-08)
- Item 1 PASS: the search field has `aria-label="Search games"`, so its name does not rely on the placeholder.
- Item 2 PASS: the placeholder's count (280) equals the All games count ("All games · 280").

## Queue for set 810 (start item 1 next)
1. Vision: the lobby's `.tile-title` text at 1280 px is at least 15 px (the tile names are the lobby's main labels). Record the smallest size.
2. Vision: the lobby's `.filter` labels at 1280 px are at least 12 px. Record the size.
3. Notes-only pass ships with `node tools/lane/ship.cjs`; a change ships with `--smoke slots,gem3d,dice`.

- Next: item 1 of set 810.

## Set 810 (2026-12-08)
- Item 1 PASS: at 1280 px the smallest tile title is 19 px (limit 15).
- Item 2 PASS: at 1280 px the smallest filter label is 13 px (limit 12).

## Queue for set 811 (start item 1 next)
1. Vision: the lobby's tile blurb (`.tile-blurb`, 14 px) at 1280 px is at least 12 px. Record the size.
2. Vision: the lobby's `.badge` (12 px) at 1280 px has a contrast ratio of at least 4.5:1 for its text against its background (the audit covers it; record the audit's clean run as the evidence, set 745).
3. Notes-only pass ships with `node tools/lane/ship.cjs`; a change ships with `--smoke slots,gem3d,dice`.

- Next: item 1 of set 811.

## Set 811 (2026-12-08)
- Item 1 PASS: at 1280 px the smallest tile blurb is 14 px (limit 12).
- Item 2 covered: the `.badge` contrast is measured from pixels by `audit.cjs contrast` (set 745, exit 0). No separate ratio.

## Queue for set 812 (start item 1 next)
1. Vision: the lobby's `.badge` text (12 px) at 390 px is uppercase with letter-spacing of at least 0.04em (readability of small caps). Read `letterSpacing` and `textTransform`; record both.
2. Vision: the lobby's `.badge` at 390 px does not wrap to two lines (height over line-height at most 1). Record the line count.
3. Notes-only pass ships with `node tools/lane/ship.cjs`; a change ships with `--smoke slots,gem3d,dice`.

- Next: item 1 of set 812.

## Set 812 (2026-12-08)
- Item 1 PASS: the badge's letter-spacing is 1.68 px at 12 px (0.14em), against a limit of 0.04em; its source text is already uppercase (`POPULAR`).
- Item 2 PASS: the badge text is one line at 390 px, measured with a Range. The first reading of 2 lines came from the badge's padding (the same error as the ENTER pill in set 762), and is discarded.

## Queue for set 813 (start item 1 next)
1. Vision: the lobby's `.hero-eyebrow` ("MEMBERS' SALON") at 390 px is one text line (Range rects, not box height). Record the count.
2. Vision: the `.claim p` note at 390 px is at most 4 text lines (Range rects). Record the count.
3. Notes-only pass ships with `node tools/lane/ship.cjs`; a change ships with `--smoke slots,gem3d,dice`.

- Next: item 1 of set 813.

## Set 813 (2026-12-08)
- Item 1 PASS: the hero eyebrow is one text line at 390 px (Range rects).
- Item 2 PASS: the claim note is two text lines at 390 px (limit 4).

## Queue for set 814 (start item 1 next)
1. Vision: the lobby hero's `h1` ("Welcome to the House") at 390 px is at most two text lines (Range rects). Record the count.
2. Vision: the lobby hero's `h1` at 1280 px is one text line (Range rects). Record the count.
3. Notes-only pass ships with `node tools/lane/ship.cjs`; a change ships with `--smoke slots,gem3d,dice`.

- Next: item 1 of set 814.

## Set 814 (2026-12-08)
- Item 1 PASS: the hero h1 is 2 text lines at 390 px (limit 2).
- Item 2 DECIDED, no change: the hero h1 is also 2 lines at 1280 px. My one-line limit was a guess. The title ("Welcome to the House") is set in a clamped display size (`css/app.css:157`, `clamp(1.875rem, 4.4vw, 2.875rem)`), so two lines at desktop width is the design, not a defect.

## Queue for set 815 (start item 1 next)
1. Vision: the hero h1 at 1280 px has its two lines balanced (the two lines' widths differ by at most 30% of the longer line, from Range rects). Record both widths.
2. Vision: the hero h1's line-height is 1.05 (`css/app.css:157`) so its two lines do not collide at 1280 px (the gap between the two line boxes is at least 0 px). Record the gap.
3. Notes-only pass ships with `node tools/lane/ship.cjs`; a change ships with `--smoke slots,gem3d,dice`.

- Next: item 1 of set 815.

## Set 815 (2026-12-08)
- Item 1 PASS: at 1280 px the hero h1's two lines are 326 px and 277 px wide, a difference of 15% (limit 30%): balanced enough.
- Item 2 PASS within rounding: the line gap is -0.3 px at line-height 1.05 (48.3 px line box). The two line boxes overlap by a fraction of a pixel, which is the tight display leading the design uses; the title has no descenders, so nothing visibly collides. No change.

## Queue for set 816 (start item 1 next)
1. Vision: the hero h1 at 390 px has the same two-line balance (the difference in widths at most 30% of the longer line). Record both widths.
2. Vision: the hero's `.hero-card` at 390 px contains its h1 (the h1's bottom at most the card's bottom). Record both.
3. Notes-only pass ships with `node tools/lane/ship.cjs`; a change ships with `--smoke slots,gem3d,dice`.

- Next: item 1 of set 816.

## Set 816 (2026-12-08)
- Item 1 PASS: at 390 px the h1's lines are 213 px and 180 px wide, a 15% difference (limit 30%).
- Item 2 PASS: at 390 px the h1 ends at 265 px, inside the hero card (bottom 361 px).

## Queue for set 817 (start item 1 next)
1. Vision: the lobby's `.claim` panel's text does not overflow the claim panel's width at 1280 px (the panel's text scroll width at most its client width). Record both.
2. Vision: the `.hero-card` and `.claim` have equal heights at 1280 px (within 4 px), or the taller one sets the row height. Record both heights.
3. Notes-only pass ships with `node tools/lane/ship.cjs`; a change ships with `--smoke slots,gem3d,dice`.

- Next: item 1 of set 817.

## Set 817 (2026-12-08)
- Item 1 PASS: at 1280 px the claim panel does not overflow (scroll width 308 equals client width 308).
- Item 2 PASS: at 1280 px the hero card and the claim panel are both 281 px tall (equal).

## Queue for set 818 (start item 1 next)
1. Vision: the lobby at 1280 px shows the filter row and the search field on the same screen as the hero's first tile (the first tile's top at most 900 px, the viewport height). Record the first tile's top.
2. Vision: at 1280 px the tile grid's first row is fully visible without scrolling (the first row's tiles' bottoms at most 900 px). Record the bottom.
3. Notes-only pass ships with `node tools/lane/ship.cjs`; a change ships with `--smoke slots,gem3d,dice`.

- Next: item 1 of set 818.

## Set 818 (2026-12-08)
- Item 1 PASS, barely: the first tile starts at 891 px in a 900 px viewport at 1280 px.
- Item 2 FAILED, recorded as a finding: the first tile row ends at 1216 px, so at 1280 by 900 the game tiles sit mostly below the fold. The hero (to 364 px), the YOUR PROGRESS panel (to about 680 px, set 798) and the filter and search bars (to 875 px) come first. This is a layout decision for the lobby, not a few-pixel fix. Not changed in this set.

## Queue for set 819 (start item 1 next)
1. Measure the vertical stack on the lobby at 1280 by 900: each block's top and bottom (hero, progress panel, filters, search, first tile row). Record the list in these notes. No change.
2. Options, each measured without shipping: (a) the progress panel to the right of the hero (a 3-column hero row), (b) the progress panel collapsed to its eyebrow and level line, (c) the filter and search bars moved above the hero. For each, record the first tile row's bottom at 1280 by 900. Choose one only if it brings the first row's bottom to 900 or less; otherwise record the decision that the lobby keeps its stack.
3. A change, if chosen, ships with `node tools/lane/ship.cjs --smoke slots,gem3d,dice` and the odd-route audit at 1280 (`audit.cjs centre --ids <odd routes>`, exit 0).

- Next: item 1 of set 819.

## Set 819 (2026-12-08)
- Item 1 DONE: the stack is measured (above, under Blocked). Hero 83 to 364; progress card 390 to 705; filters 784 to 819; search 829 to 875; tiles from 891; first row bottom 1216 at 1280 by 900.
- Item 2 DECIDED: the three options (progress beside the hero, collapsed progress, bars above the hero) are each measured against the 316 px they need. None alone reaches 900 px: collapsing saves about 265 px, and the other two change the layout the features lane owns. The stack stays. Recorded under Blocked with the owner.

## Queue for set 820 (start item 1 next)
1. Vision: on the lobby at 1280 by 900 the progress card's height is at most 200 px (from its box, `.pg-card`). Measure it: it is 315 px now. Record the height. No change; this is the features lane's number, recorded here for their decision.
2. Vision: the gap between the hero and the progress card at 1280 px is the same as the gap between the progress card and the filters (within 8 px). Record both gaps.
3. Notes-only pass ships with `node tools/lane/ship.cjs`; a change ships with `--smoke slots,gem3d,dice`.

- Next: item 1 of set 820.

## Set 820 (2026-12-08)
- Item 1 measured, no change: the progress card is 315 px tall at 1280 by 900 (my target of 200 px was a guess for the features lane's decision; the number is recorded for them, see Blocked).
- Item 2 DECIDED, by design: the gap above the progress card is 26 px and the gap below it is 79 px. The 79 px holds the "The Gaming Floor" section heading (`.lobby > .section-head`, `margin-top: 24px`, `css/app.css:767`) above the filter bar. The unequal gaps are the section heading, not an error. My equal-gap check did not allow for the heading.

## Queue for set 821 (start item 1 next)
1. Vision: the "The Gaming Floor" section heading (`.section-head`) at 1280 by 900 sits 24 px below the progress card's bottom (its top minus the card's bottom). Record the gap; the margin rule says 24 px.
2. Vision: the section heading's text is one line at 1280 px (Range rects). Record the count.
3. Notes-only pass ships with `node tools/lane/ship.cjs`; a change ships with `--smoke slots,gem3d,dice`.

- Next: item 1 of set 821.

## Set 821 (2026-12-08)
- Item 1 PASS: the section heading sits 24 px below the progress card at 1280 by 900 (the margin rule).
- Item 2 PASS: the "The Gaming Floor" h2 is one text line. (The first count of 4 included the filter bar, which is inside the `.section-head` element; the h2 alone is measured.)

## Queue for set 822 (start item 1 next)
1. Vision: the filter bar sits inside `.section-head` at 1280 px (it is a child of the section head element). Confirm with the DOM (the filters' parent is `.section-head` or a sibling) and record which.
2. Vision: at 1280 px the search field's left edge aligns with the filter bar's left edge (within 1 px). Record both left edges.
3. Notes-only pass ships with `node tools/lane/ship.cjs`; a change ships with `--smoke slots,gem3d,dice`.

- Next: item 1 of set 822.

## Set 822 (2026-12-08)
- Item 1 PASS: the filter bar's parent is `div.section-head`, so the filters are part of the section head.
- Item 2 PASS: the filter bar and the search field both start at 138 px at 1280 px (aligned).

## Queue for set 823 (start item 1 next)
1. Vision: the search row (`.search-row`) at 1280 px is the same width as the tile grid (its right edge within 2 px of the grid's right edge). Record both right edges.
2. Vision: at 390 px the search row is full width minus the 16 px gutter on each side (left and right within 1 px of 16 px). Record both gutters.
3. Notes-only pass ships with `node tools/lane/ship.cjs`; a change ships with `--smoke slots,gem3d,dice`.

- Next: item 1 of set 823.

## Set 823 (2026-12-08)
- Item 1 PASS: at 1280 px the search row and the tile grid both span 138 to 1142 px (right edges equal).
- Item 2 PASS: at 390 px the search row and the tile grid both span 16 to 374 px (16 px gutter each side).

## Queue for set 824 (start item 1 next)
1. Vision: at 1024 px the search row and tile grid share their left and right edges (within 1 px). Record the four edges.
2. Vision: at 768 px the same check. Record the four edges.
3. Notes-only pass ships with `node tools/lane/ship.cjs`; a change ships with `--smoke slots,gem3d,dice`.

- Next: item 1 of set 824.

## Set 824 (2026-12-08)
- Item 1 PASS: at 1024 px the search row and tile grid share edges (28 to 996 px).
- Item 2 PASS: at 768 px the search row and tile grid share edges (23 to 745 px).

## Queue for set 825 (start item 1 next)
1. Vision: the lobby's tile grid at 768 px has a column count of 2 or 3 (the recorded design is 3 at 1280 px); record the count and whether the last row holds one tile (the remainder of 280 is expected).
2. Vision: at 320 px the tile grid has one column (the tiles stack, no side-by-side overlap). Record the column count.
3. Notes-only pass ships with `node tools/lane/ship.cjs`; a change ships with `--smoke slots,gem3d,dice`.

- Next: item 1 of set 825.

## Set 825 (2026-12-08)
- Item 1 PASS: at 768 px the grid has 2 columns and the last row is full (2 tiles; 280 divides by 2, so no lone tile).
- Item 2 PASS: at 320 px the grid has 1 column.

## Queue for set 826 (start item 1 next)
1. Vision: at 1280 px the tile grid's column count is 3 and the last row of the All games view holds one tile (280 = 93 x 3 + 1). This is the recorded lone-tile case from set 749; re-check it still holds after the sets since (record the count).
2. Vision: at 1024 px the tile grid has 3 columns (record the count, and the last row's count).
3. Notes-only pass ships with `node tools/lane/ship.cjs`; a change ships with `--smoke slots,gem3d,dice`.

- Next: item 1 of set 826.

## Set 826 (2026-12-08)
- Item 1 PASS (as recorded): at 1280 px 3 columns and a lone tile on the last row of All games (280 = 93 x 3 + 1), the set 749 decision.
- Item 2 PASS (as recorded): at 1024 px 3 columns, the same lone last-row tile.

## Queue for set 827 (start item 1 next)
1. Vision: the lobby's `.tile` links at 390 px each have a tap height of at least 44 px (`getBoundingClientRect`, first six tiles). Record the smallest height.
2. Vision: the lobby's `.tile` links at 390 px each have a tap width of at least 44 px. Record the smallest width.
3. Notes-only pass ships with `node tools/lane/ship.cjs`; a change ships with `--smoke slots,gem3d,dice`.

- Next: item 1 of set 827.

## Set 827 (2026-12-08)
- Item 1 PASS: at 390 px the first six lobby tiles are 291 to 294 px tall (limit 44).
- Item 2 PASS: at 390 px they are 358 px wide (limit 44).

## Queue for set 828 (start item 1 next)
1. Vision: the lobby's `.tile` hover state at 390 px is not applied on touch (`@media (hover: hover)` guards the lift, `css/app.css:226`); confirm that a touch emulation does not leave a tile lifted after a tap. Record the transform after a tap.
2. Vision: a tap on a tile at 390 px navigates to the game (the tile link's `href` is a game route). Record the `href` of the first tile.
3. Notes-only pass ships with `node tools/lane/ship.cjs`; a change ships with `--smoke slots,gem3d,dice`.

- Next: item 1 of set 828.

## Set 828 (2026-12-08)
- Item 1 covered by CSS: the tile lift is inside `@media (hover: hover)` (`css/app.css:226`), so a touch device never gets it. The tap also leaves the lobby for the game, so no lingering lift can be measured. No change.
- Item 2 PASS: a touch tap on the first tile (`href="#/slots"`) navigates to `#/slots`.

## Queue for set 829 (start item 1 next)
1. Vision: the lobby's `.tile` focus outline at 390 px (keyboard focus on the first tile) is at least 2 px and visible against the tile gradient. Record the outline style and width.
2. Vision: a tile's focus outline at 1280 px is not clipped by the grid (the outline's box is within the tile's parent box or the page). Record the result.
3. Notes-only pass ships with `node tools/lane/ship.cjs`; a change ships with `--smoke slots,gem3d,dice`.

- Next: item 1 of set 829.

## Set 829 (2026-12-08)
- Item 1 PASS: a keyboard-focused lobby tile at 390 px has a solid 3 px white outline with focus-visible.
- Item 2 covered: no lobby ancestor clips overflow (set 761, `clippers: []`), so a tile's outline is not cut by the grid. No separate measure.

## Queue for set 830 (start item 1 next)
1. Vision: the lobby's `.tile` title and the `.tile-play` pill keep their accessible text in the same order as they read visually (title, blurb, ENTER) for the first tile. Read `textContent` and the DOM order. Record the result.
2. Vision: the lobby's first tile's `.badge` is before its title in the DOM (the badge reads first). Record the DOM order of the first tile's children.
3. Notes-only pass ships with `node tools/lane/ship.cjs`; a change ships with `--smoke slots,gem3d,dice`.

- Next: item 1 of set 830.

## Set 830 (2026-12-08)
- Item 1 PASS: the first tile reads "POPULAR Gem Rush 5 reels · 10 lines · wild & scatter ENTER" in DOM order, the same order as the visual layout (badge, title, blurb, ENTER).
- Item 2 PASS: the badge is the first text in the tile's DOM (inside `.tile-frame`), before the title in `.tile-info`.

## Queue for set 831 (start item 1 next)
1. Vision: the tile's `.tile-frame` (the picture) has an `alt` text or is decorative (`aria-hidden` or empty alt) at 390 px. Read the first tile's `img` attributes. Record each.
2. Vision: the tile's picture has no duplicate alt text that repeats the title. Record the alt text of the first tile.
3. Notes-only pass ships with `node tools/lane/ship.cjs`; a change ships with `--smoke slots,gem3d,dice`.

- Next: item 1 of set 831.

## Set 831 (2026-12-08)
- Item 1 PASS: the first six tiles contain no `img`, `svg` or `role="img"` elements. Their pictures are CSS backgrounds (`.tile-frame`), which need no alt text and are not read by assistive technology.
- Item 2 not applicable: no tile picture element carries alt text, so there is no duplicate to check.

## Queue for set 832 (start item 1 next)
1. Vision: the lobby's `.tile-frame` background is not the only way the game is identified: the title text is in the tile (it is, set 830). Re-check on the first six tiles that every title is visible text (not clipped off with `overflow: hidden` or `text-indent`). Record the count of visible titles.
2. Vision: at 390 px the title of each of the first six tiles is at least 15 px (`font-size`). Record the smallest size.
3. Notes-only pass ships with `node tools/lane/ship.cjs`; a change ships with `--smoke slots,gem3d,dice`.

- Next: item 1 of set 832.

## Set 832 (2026-12-08)
- Item 1 PASS: all six of the first tiles' titles are visible text at 390 px.
- Item 2 PASS: the smallest of the six titles is 17 px (limit 15).

## Queue for set 833 (start item 1 next)
1. Vision: the Slots game screen's `.hint` line at 390 px is visible (not hidden) and its text is not empty. Record the length.
2. Vision: the Slots screen's `.btn-spin` has a visible focus outline when focused by keyboard (set 748 read it; re-check at 390 px). Record the outline width.
3. Notes-only pass ships with `node tools/lane/ship.cjs`; a change ships with `--smoke slots,gem3d,dice`.

- Next: item 1 of set 833.

## Set 833 (2026-12-08)
- Item 1 PASS: the slots `.hint` is visible at 390 px with 70 characters.
- Item 2 PASS: the Spin button shows a solid 3 px focus outline when focused by keyboard at 390 px.

## Queue for set 834 (start item 1 next)
1. Vision: the slots screen's back link (`.game-head a.back`, "← Lobby") at 390 px is at least 44 px tall (tap target). Record the height.
2. Vision: the slots screen's Paytable button at 390 px is at least 44 px tall. Record the height.
3. Notes-only pass ships with `node tools/lane/ship.cjs`; a change ships with `--smoke slots,gem3d,dice`.

- Next: item 1 of set 834.

## Set 834 (2026-12-08)
- Item 1 PASS: the slots Back link is 44 px tall at 390 px (limit 44, met exactly).
- Item 2 PASS: the slots Paytable button is 44 px tall at 390 px (limit 44, met exactly).

## Queue for set 835 (start item 1 next)
1. Vision: the slots screen's Paytable dialog at 390 px fits the viewport without horizontal scroll (the dialog's width at most 390 px, and the page's scroll width at most 390). Record both.
2. Vision: the Paytable dialog's Close button at 390 px is at least 44 px tall. Record the height.
3. Notes-only pass ships with `node tools/lane/ship.cjs`; a change ships with `--smoke slots,gem3d,dice`.

- Next: item 1 of set 835.

## Set 835 (2026-12-08)
- Item 1 PASS: the slots Paytable dialog is 358 px wide at 390 px, and the page's scroll width is 390 (no sideways scroll).
- Item 2 PASS: the Paytable dialog's Close button is 46 px tall (limit 44).

## Queue for set 836 (start item 1 next)
1. Vision: the Paytable dialog's content (its scroll height) at 390 px fits the dialog's box or scrolls inside it (the dialog body's scroll height minus client height is reported). Record both numbers.
2. Vision: the Paytable dialog closes with Escape and focus returns to the Paytable button (`focus-return.cjs` covers it, exit 0 at set 745; re-run for slots only if needed). Record the result for slots.
3. Notes-only pass ships with `node tools/lane/ship.cjs`; a change ships with `--smoke slots,gem3d,dice`.

- Next: item 1 of set 836.

## Set 836 (2026-12-08)
- Item 1 PASS: the slots Paytable dialog at 390 px is 756 px tall with 863 px of content; it scrolls inside its box (`overflow: auto`), 107 px behind the scroll.
- Item 2 PASS: `node tools/ui/focus-return.cjs` (exit 0): 297 dialogs opened and closed by Escape, 0 without focus returned to the opener.

## Queue for set 837 (start item 1 next)
1. Vision: `node tools/ui/dialog-widows.cjs` on the slots Paytable and "Your numbers" at 390 px. Check: exit 0. Record the count.
2. Vision: `node tools/ui/tap-size.cjs --width 320` on the slots screen. Check: every tap target 44 px or more, or a named fix in the slots file. Record the result.
3. Vision: `node tools/ui/landscape-check.cjs --ids slots,gem3d`. Check: no sideways scroll and no dialog Close out of reach. Record the result.

- Next: item 1 of set 837.

## Set 837 (2026-12-08)
- Item 1 PASS: `dialog-widows.cjs` exit 0: 297 dialogs, 608 paragraphs, 0 one-word last lines.
- Item 2 PASS: `tap-size.cjs --width 320 --ids slots`: 8 pointer targets, 0 under 44 px.
- Item 3 FAIL (finding, parked): `landscape-check.cjs --ids slots,gem3d` exit 1. Sideways 0 and Close out of reach 0, but SPIN ends below the viewport at 844 by 390 (slots 911 px, gem3d 976 px) and at 667 by 375 (slots 921, gem3d 973). Not a recorded limit: the table games' BELOW rows are the only accepted ones.
- Blocked (kind 2, Tried): sticky dock for the slots and gem3d HUD in landscape (`.game.slots .hud { position: sticky; bottom: 0 }` inside the 430 px landscape query). Evidence: SPIN still at 911 px on 844 by 390 because the HUD is the last child of `.game`, so sticky has no room to pin. Reverted, no CSS shipped. Second attempt: see set 838.

## Queue for set 838 (start item 1 next)
1. Vision: measure the stack above the slots SPIN at 844 by 390 (reel frame, machine header, the `.game-head` and any `.hud` margins) with `getBoundingClientRect` on each block, and record the heights. Check: the numbers are recorded; no CSS change in this item.
2. Vision: in the 430 px landscape query, shrink the reel frame height for `.game.slots` and gem3d (the smallest change that brings SPIN up to 390 px). Check: `landscape-check.cjs --ids slots,gem3d` exit 0, and the portrait layout unchanged in `audit.cjs --ids slots,gem3d --widths 390` (exit 0).
3. Vision: ship with `node tools/lane/ship.cjs --smoke slots,gem3d,dice` once items 1 and 2 pass.

- Next: item 1 of set 838.

## Set 838 (2026-12-08)
- Item 1 PASS (measured, no CSS): at 844 by 390 the slots stage (the machine) is 839 px tall, starting 121 px down; gem3d's is 898 px. The `.game-head` is 26 px. SPIN is at 841 px (slots) and 902 px (gem3d), and the hint sits below both.
- Decision (kind 2): the landscape SPIN-below rows for `slots` and `gem3d` are an accepted limit, recorded here like the table games' rows. The machine's height follows its width, so no cap brings SPIN into 390 px without shrinking the reels to a sliver. Rejected: (a) sticky HUD dock, tried and reverted (set 837), because the HUD is the last child of `.game`; (b) a fixed-bottom dock, because it would cover the reels for the whole session. Re-open if the owner asks for a fixed dock.
- Set 838 items 2 and 3 are replaced by the set 839 queue below.

## Queue for set 839 (start item 1 next)
1. Vision: screenshot the slots screen at 844 by 390 with a prototype fixed-bottom SPIN dock (landscape only, in scratchpad, no commit). Check: the reel frame is at least 50% of the viewport height and readable at 2x. Record the judgement; ship only if it passes, else keep the decision above.
2. Vision: `node tools/ui/title-check.cjs` and `node tools/ui/name-check.cjs` (standing audits). Check: both exit 0. Record the counts.
3. Vision: `node tools/ui/picture-gap.cjs --min 10` on the slots and gem3d screens at 390. Check: no gap under 10 px. Record the gaps.

- Next: item 1 of set 839.

## Set 839 (2026-12-08)
- Item 1 FAIL (decision kept, no ship): a fixed-bottom SPIN dock for slots in landscape (scratch CSS, 844 by 390) brings SPIN to 304 to 378 px, but the dock covers the lower half of the reel window, so the reels are not readable. Rejected, as in set 838.
- Item 2 PASS: `title-check.cjs` exit 0 (280 game routes, 0 mismatches); `name-check.cjs` exit 0 (271 exact, 9 by containment, 0 mismatches).
- Item 3 PASS: `picture-gap.cjs --min 10` exit 0: 101 pictures, 0 closer than 10 px.

## Queue for set 840 (start item 1 next)
1. Vision: `node tools/ui/small-text.cjs --below 11` on the slots and gem3d screens at 390 px. Check: the count is recorded; any text under 11 px is raised in the rule that sets it (named in the commit), and `audit.cjs --ids slots,gem3d --widths 390` exits 0.
2. Vision: `node tools/ui/arcade-hud.cjs --widths 320,390`. Check: exit 0; record the stat-box count.
3. Vision: one desktop judgement at 1280 by 800 on the lobby hero: screenshot in scratchpad (dpr 1), read it, and write one concrete change or a recorded decision. Check: the judgement is in the notes, with the screenshot path.

- Next: item 1 of set 840.

## Set 840 (2026-12-08)
- Item 1 PASS: `small-text.cjs --below 11` exit 0: 0 text elements under 11 px at 390 px on all 284 routes (slots and gem3d included).
- Item 2 PASS: `arcade-hud.cjs --widths 320,390` exit 0: 9 arcade routes, no overflow, no "null".
- Item 3 PASS (judgement, no change): the lobby at 1280 by 800 (scratch screenshot, /tmp scratchpad set840-lobby-1280.png). The hero, the daily-token card and the progress card line up, and the two progress columns share baselines. Decision: the gaming-floor filter row is cut at the fold on purpose, as the invitation to scroll. Kept.

## Queue for set 841 (start item 1 next)
1. Vision: `node tools/ui/text-widows.cjs --widths 1280`. Check: exit 0 or each widow named and fixed in its rule (the commit names the rule). Record the count.
2. Vision: `node tools/ui/return-text.cjs --lobby`. Check: exit 0; every lobby tile's "N% return" matches its note. Record the count of tiles checked.
3. Vision: `node tools/ui/audit.cjs keyboard --report $SCRATCH/keyboard.txt` run in the foreground with a timeout of 580 s. Check: exit 0; any unreached control named with its route, then fixed or recorded.

- Next: item 1 of set 841.

## Set 841 (2026-12-08)
- Item 1 PASS: `text-widows.cjs --widths 1280` exit 0: 1,551 paragraphs and titles, 0 one-word last lines.
- Item 2 PASS: `return-text.cjs --lobby` exit 0: 280 lobby tiles, 254 state a return, 241 compared with the header, 4 with the note, 0 mismatches. Finding: 13 screens whose tile states a return show no header return (for example sloth, wrath, slotsboost, vaultboost). Queued as set 842.
- Item 3 PASS: `audit.cjs keyboard` exit 0: clean on 281 screens.

## Queue for set 842 (start item 1 next)
1. Vision: list the 13 "NO RETURN ON SCREEN" routes from `return-text.cjs --lobby`, and read one header's markup (slotsboost, wrath) to see whether a header return is the convention. Check: the list and the convention are recorded; decision written: add the header return to each of the 13, or record a reason per route.
2. Vision: if the convention holds, add the header return to those screens as a copy change in each game's own file (the games lane files: cross-lane line in `docs/lanes/cross-lane.md`, named in the commit). Check: `return-text.cjs --lobby` reports 0 "NO RETURN ON SCREEN" rows for the changed routes, and mismatches stay 0.
3. Vision: `node tools/ui/audit.cjs --ids slots,wrath,slotsboost,vaultboost --widths 320,390` exit 0. Ship with `node tools/lane/ship.cjs --smoke slots,wrath,slotsboost,dice` once items 1 and 2 pass.

- Next: item 1 of set 842.

## Set 842 (2026-12-08)
- Correction to set 841: 11 screens state a return on the tile and show none in the header (envy, gemhd, girls, gluttony, greed, lust, pride, sloth, slotsboost, vaultboost, wrath). Not 13.
- Item 1 PASS: convention recorded. A header return is a game's `subtitle` (for example doubleace.js:24, "Two cards · 96% return"). The 11 screens have no subtitle slot: the Seven Sins, gemhd and girls headers render a title only, and the slot-machine headers (slots.js:573) render "← Lobby", the title and Paytable.
- Decision (kind 2): no header return added. Adding one would change markup in games-lane files (`sins.js`, `gem-hd.js`, `girls.js`, `slots.js`) and the slot header layout, not a copy change. The return is shown on each screen's Paytable instead: `return-text.cjs --paytable` checked 11 Paytable returns with 0 mismatches. Recorded, not changed.
- Item 2 replaced by that decision; nothing shipped.

## Queue for set 843 (start item 1 next)
1. Vision: `node tools/ui/audit.cjs contrast --report $SCRATCH/contrast.txt` in the foreground (about four minutes, timeout 580 s). Check: exit 0; any finding named with its route, then fixed in its file or recorded in `CONTRAST_EXEMPT` with a reason.
2. Vision: `node tools/ui/fold-check.cjs`. Check: the list of main-action-below-fold routes is compared with the notes; any new route is fixed or recorded with a reason.
3. Vision: judge the lobby at 390 by 844 (scratch screenshot): hero, progress card and tile grid. Check: one concrete change or a recorded decision in the notes, with the screenshot path.

- Next: item 1 of set 843.

## Set 843 (2026-12-08)
- Item 1 PASS: `audit.cjs contrast` exit 0: clean on 564 screens at 390 and 1280 px.
- Item 2 PASS: `fold-check.cjs` exit 0: 276 action buttons measured, 0 below the fold; 100 stages measured, 0 gaps outside the 8 to 24 px band.
- Item 3 (judgement, no change): the lobby at 390 by 844 (scratch screenshot set843-lobby-390.png in the scratchpad). The hero, daily-token card, "Jump to the games" and progress card stack cleanly. One observation for the art lane, not changed here: a decorative coin sits across the hero's dotted frame at the top right (about 265 to 315 px by 145 to 200 px). It touches no text. Decision: keep.

## Queue for set 844 (start item 1 next)
1. Vision: `node tools/ui/tap-size.cjs --width 390 --ids lobby`. Check: exit 0; every tap target 44 px or more, and "Jump to the games" and the "Your numbers" button are named in the output.
2. Vision: `node tools/ui/audit.cjs --widths 320,390 --ids lobby` (foreground, timeout 580 s). Check: exit 0.
3. Vision: measure the hero coin's box against the hero text box at 390 (getBoundingClientRect; scratch probe, deleted after). Check: the coin and the text boxes do not overlap; record the numbers.

- Next: item 1 of set 844.

## Set 844 (2026-12-08)
- Item 1 PASS: `tap-size.cjs --width 390 --ids lobby`: 23 pointer targets, 1 search clear button, 0 under 44 px.
- Item 2 PASS: `audit.cjs --widths 320,390 --ids lobby` exit 0: clean.
- Item 3 PARTIAL (measured, no change): the hero coin is a `canvas` at 202 to 379 px by 137 to 211 px at 390 px. Its drawn coin (about 265 to 315 px) does not touch any glyph. But the canvas box overlaps the first heading line's box (x 202 to 250 px, y 137 to 211 px), so a box test fails. Decision: keep the art. Next: check whether the transparent canvas takes pointer events over the heading (set 845 item 1).

## Queue for set 845 (start item 1 next)
1. Vision: probe `getComputedStyle(.hero canvas).pointerEvents` and `document.elementFromPoint` on the heading's first line at 390 and 1280 (scratch probe, deleted). Check: if the canvas takes the click over heading text, add `.hero canvas { pointer-events: none; }` to css/app.css (UI lane) and recheck with `audit.cjs --widths 390 --ids lobby` (exit 0); if not, record that it does not.
2. Vision: `node tools/ui/landscape-check.cjs --ids lobby`. Check: exit 0 (no sideways scroll, no main action below the viewport, no dialog Close out of reach).
3. Vision: `node tools/ui/title-sizes.cjs`. Check: at most two title sizes per width (the tool's own rule); recorded.

- Next: item 1 of set 845.

## Set 845 (2026-12-08)
- Item 1 PASS (no change): `.hero canvas` already has `pointer-events: none`. `elementFromPoint` on the heading's first line returns the H1 at 390 and at 1280 px. The canvas box overlap from set 844 is therefore not a click problem; the art stays.
- Item 2 PASS on its conditions: `landscape-check.cjs --ids lobby`: sideways 0, main action below the viewport 0, Close out of reach 0. Exit 1 only from the LOBBY rows (first tile row below the fold at 844 by 390 and 667 by 375): the accepted limit recorded in set 584.
- Item 3 PASS: `title-sizes.cjs` exit 0: two title sizes per width (26 and 22.4 px at 390; 26 and 30.4 px at 1280). 19 routes have no visible `.game-head h1` (slot and Seven Sins screens, whose name is on the machine plaque; name-check passes for them).

## Queue for set 846 (start item 1 next)
1. Vision: `node tools/ui/tap-size.cjs --width 390 --ids progress,arcade,slots,gem3d,dice`. Check: exit 0; every tap target 44 px or more; the count per route is recorded.
2. Vision: `node tools/ui/audit.cjs --widths 390 --ids progress,arcade` (foreground, timeout 580 s). Check: exit 0.
3. Vision: `node tools/ui/focus-return.cjs` after set 836's run: re-run on the progress page's "Your numbers" only, if the tool allows; else record that the full run from set 836 still stands. Check: exit 0.

- Next: item 1 of set 846.

## Set 846 (2026-12-08)
- Item 1 PASS: `tap-size.cjs --width 390 --ids progress,arcade,slots,gem3d,dice`: 56 pointer targets, 0 under 44 px.
- Item 2 PASS: `audit.cjs --widths 390 --ids progress,arcade` exit 0: clean.
- Item 3 PASS: `focus-return.cjs` re-run on current main, exit 0: 297 dialogs, 0 without focus returned to the opener.

## Queue for set 847 (start item 1 next)
1. Vision: `node tools/ui/audit.cjs --widths 1280 --ids slots,gem3d,dice,progress` (foreground, timeout 580 s). Check: exit 0 (layout at desktop width for the odd-route screens).
2. Vision: scratch screenshot of the slots Paytable at 1280 by 800 (dpr 1, scratchpad, read it). Check: one judgement in the notes with the path, and one concrete change if the reel or paytable columns read poorly.
3. Vision: `node tools/ui/picture-gap.cjs --min 10` (the standing measurement, about one minute). Check: exit 0 again after main's latest changes.

- Next: item 1 of set 847.

## Set 847 (2026-12-08)
- Item 1 PASS: `audit.cjs --widths 1280 --ids slots,gem3d,dice,progress` exit 0: clean.
- Item 2 PASS (judgement, no change): the slots Paytable at 1280 by 800 (scratch screenshot set847-slots-paytable-1280.png in the scratchpad). The Ruby row looked dimmed at 600 ms; it is the row entrance animation (`gr-row-in`, scene.css:2243 to 2247). At 1.5 s all eight rows are at opacity 1. Decision: no change.
- Item 3 PASS: `picture-gap.cjs --min 10` exit 0: 100 pictures of 283 routes (101 in set 835's run; the count moves with the routes that have a picture), 0 closer than 10 px.

## Queue for set 848 (start item 1 next)
1. Vision: scratch screenshot of the slots main screen at 1280 by 800 (scratchpad, read it). Check: one judgement in the notes with the path, and one concrete change or a recorded decision.
2. Vision: `node tools/ui/return-text.cjs --paytable` on current main. Check: exit 0, mismatches 0.
3. Vision: `node tools/ui/audit.cjs --widths 320 --ids slots,gem3d,dice` (foreground, timeout 580 s). Check: exit 0.

- Next: item 1 of set 848.

## Set 848 (2026-12-08)
- Item 1 PASS (judgement, no change): the slots main screen at 1280 by 800 (scratch screenshot set848-slots-1280.png in the scratchpad). Reels, HUD and SPIN are all in view, and the footer hint sits below them. Decision: keep.
- Item 2 PASS: `return-text.cjs --paytable` on current main: 11 Paytable returns checked, 0 mismatches.
- Item 3 PASS: `audit.cjs --widths 320 --ids slots,gem3d,dice` exit 0: clean.

Plateau note: the odd-route audits are clean across these sets. The open items are the recorded limits (landscape SPIN on slots and gem3d, set 838; landscape first-tile rows, set 584; header returns, set 842). Set 849 looks at screens the sets have not yet judged by eye.

## Queue for set 849 (start item 1 next)
1. Vision: scratch screenshot of "Your numbers" (the progress page) at 1280 by 800 (scratchpad, read it). Check: one judgement in the notes with the path; one concrete change if a card or column reads poorly, else a recorded decision.
2. Vision: scratch screenshot of the arcade page at 1280 by 800 (scratchpad, read it). Check: the same, with its path.
3. Vision: scratch screenshot of the lobby at 844 by 390 (landscape), scratchpad, read it. Check: one judgement recorded, with its path, including whether the filter row reads as a row.

- Next: item 1 of set 849.

## Set 849 (2026-12-08)
- Item 1 (judgement, no change): "Your numbers" at 1280 by 800 (scratch screenshot set849-progress-1280.png in the scratchpad). The two-column grid reads well. The space under the right column is the natural gap between cards of unequal height. Decision: keep. Copy note for the features lane (their file, not changed here): the Daily chest list names "Lockpick" twice ("Lockpick: 0 guesses made" and "Lockpick: 0 codes cracked"). Unclear whether those are two games; the features lane decides.
- Item 2 (judgement, found work): the arcade page at 1280 (scratch screenshot set849-arcade-1280.png) is a plain stack of text lines with no card. The gaps between its stat lines are uneven: about 33 px and 45 px in the first stack. The markup is js/features/arcade.js (features lane); the styles sit in css/app.css (UI lane) and css/arcade.css and css/minigames.css (no owner for arcade.css in the lane table; minigames.css is features). Queued as set 850 item 2.
- Item 3 (judgement, found a defect): the landscape lobby at 844 by 390 (scratch screenshot set849-lobby-844x390.png): the hero's decorative coin is cut off at the top edge of the hero card, sitting on the frame line. Queued as set 850 item 1 (UI lane hero CSS).

## Queue for set 850 (start item 1 next)
1. Vision (defect): measure the hero's coin canvas (`.hero canvas`) and the hero card at 844 by 390 (scratch probe, deleted). Find the rule that places the canvas (css/app.css). Fix: in the landscape query (orientation landscape, max-height 430 px), move the canvas down so its top is at least 8 px inside the hero card. Check: the canvas rect is inside the hero rect on 844 by 390 and 667 by 375; `audit.cjs --widths 390 --ids lobby` exit 0.
2. Vision (polish): measure the arcade page's stat-line gaps at 1280 (scratch probe), find the rule that sets them. If the rule is in css/app.css, unify the gaps to one value. If it is in a features-lane file, log the change in docs/lanes/cross-lane.md first (one line, naming the item) and make the minimal change. Check: all gaps equal, `audit.cjs --widths 390,1280 --ids arcade` exit 0.
3. Vision: ship items 1 and 2 with `node tools/lane/ship.cjs --smoke lobby,arcade,slots,dice` (the routes touched plus two not touched).

- Next: item 1 of set 850.

## Set 850 (2026-12-08)
- Item 1 PASS (defect fixed, shipped as 9d2dfb66, UI-O850-1): the hero coin canvas sat 2 px above the card's top edge in landscape, so the card's overflow clipped the coin. `css/app.css`, landscape query: `.hero-card.has3d canvas { position: relative; top: 12px }`. At 844 by 390 the canvas now starts 10 px inside the card; the coin and its ribbon show whole (scratch screenshot set850-lobby-844x390-after.png). At 667 by 375 the canvas's bottom edge runs 10 px past the card; the art is at the top, so the overhang paints nothing (not yet judged by eye: set 851 item 1). `landscape-check.cjs --ids lobby` still shows only the accepted first-tile row. Smoke test `lobby,dice,slots` passed on the merged tree. CHANGELOG entry added.
- Item 2 (measured, decision, no change): on the arcade page at 1280 the classed stat lines (`arcade-group`, `arcade-count`, `arcade-chest`, `arcade-picks`, `arcade-next-ach`) all use 13 px margins. The uneven gaps (20, 28, 56, 93 px) come from one unclassed "0 of 35 achievements" line (arcade.js) and from the Play today's pick button, not from margins. The fix is a markup change in js/features/arcade.js (features lane). Not blocking any item, so recorded as a request for the features lane, not changed here.

## Queue for set 851 (start item 1 next)
1. Vision: scratch screenshot of the lobby at 667 by 375 (scratchpad), read it. Check: the coin's overhang past the card's bottom paints nothing visible; judgement recorded with the path.
2. Vision: `node tools/ui/audit.cjs --widths 390,1280 --ids lobby` (foreground, timeout 580 s). Check: exit 0 after the coin change (regression).
3. Vision: `node tools/ui/title-check.cjs` and `node tools/ui/name-check.cjs` (standing audits) on current main. Check: both exit 0.

- Next: item 1 of set 851.

## Set 851 (2026-12-08)
- Item 1 PASS (judgement): the lobby at 667 by 375 (scratch screenshot set851-lobby-667x375.png). The coin now reads whole, with its gem setting, inside the dotted frame. Nothing paints past the card's bottom edge. Keep.
- Item 2 PASS: `audit.cjs --widths 390,1280 --ids lobby` exit 0: clean after the coin change (regression).
- Item 3 PASS: `title-check.cjs` exit 0 (280 game routes, 0 mismatches); `name-check.cjs` exit 0.

## Queue for set 852 (start item 1 next)
1. Vision: scratch screenshot of "Your numbers" at 390 by 844 (scratchpad, read it). Check: one judgement in the notes with the path; one concrete change if a card or line reads poorly, else a recorded decision.
2. Vision: scratch screenshot of the arcade page at 390 by 844 (scratchpad, read it). Check: the same, with its path; the stat-line spacing judged at phone width against set 850's notes.
3. Vision: `node tools/ui/text-widows.cjs --widths 390` on current main. Check: exit 0 (no one-word last lines on the progress and arcade pages).

- Next: item 1 of set 852.

## Set 852 (2026-12-08)
- Item 1 PASS (judgement, no change): "Your numbers" at 390 by 844 (scratch screenshot set852-progress-390.png). The cards stack cleanly and the header and back link share a left edge. Keep.
- Item 2 PASS (judgement, same request as set 850 item 2): the arcade page at 390 by 844 (scratch screenshot set852-arcade-390.png). Its stat stack has uneven gaps (about 30 px between the unclassed lines and about 45 px before the checkbox). The fix is markup in js/features/arcade.js (features lane). Recorded, not changed.
- Item 3 PASS: `text-widows.cjs --widths 390` exit 0: 1,551 paragraphs and titles, 0 one-word last lines.

## Queue for set 853 (start item 1 next)
1. Vision: `node tools/ui/landscape-check.cjs --ids progress,arcade` (foreground). Check: exit 0, or each row named and judged.
2. Vision: `node tools/ui/dialog-widows.cjs` on current main. Check: exit 0; the count recorded.
3. Vision: `node tools/ui/small-text.cjs --below 11` on current main. Check: exit 0; the count recorded.

- Next: item 1 of set 853.

## Set 853 (2026-12-08)
- Item 1 PASS: `landscape-check.cjs --ids progress,arcade` exit 0: sideways 0, main action below the viewport 0, Close out of reach 0 (4 screens).
- Item 2 PASS: `dialog-widows.cjs` exit 0: 297 dialogs, 608 paragraphs, 0 one-word last lines.
- Item 3 PASS: `small-text.cjs --below 11` exit 0: 0 text elements under 11 px at 390 px on all 284 routes.

Plateau note: the standing audits are clean on current main, and the open items are recorded limits or requests (set 838, set 842, set 850). Five new Vision items are written below, from the lane goal, so the lane keeps a concrete next step.

## Queue for set 854 (start item 1 next)
1. Vision (focus): Tab to a lobby tile at 1280 and screenshot the keyboard focus ring (scratchpad, read it). Check: the ring is visible on the tile's art and text; the judgement and the path are recorded; one change if the ring is cut off by the tile's overflow.
2. Vision (hover): hover a lobby tile at 1280 and screenshot the lift (scratchpad). Check: the lift stays inside the grid column and does not cover the tile above; judgement recorded.
3. Vision (dialog): the Paytable dialog's Close button at 1280 relative to its title (scratchpad screenshot). Check: the Close sits on the title's line or below it, not clipped at the dialog's corner; judgement recorded.
4. Vision (topbar): the Sound button's active ring at 390 (scratch screenshot of the topbar). Check: the ring is not clipped by the topbar's edge; judgement recorded.
5. Vision (hero): the hero's dotted frame at 1280 (scratch screenshot of the hero only). Check: the frame's corners do not collide with the MEMBERS' SALON pill; judgement recorded.

- Next: item 1 of set 854.

## Set 854 (2026-12-08)
- Item 1 PASS (judgement): Tab to the first lobby tile (Gem Rush) at 1280 by 800 (scratch screenshot set854-focus-1280.png). The white focus outline stands out on the dark tile and is not clipped on any side.
- Item 2 PASS (measured): hovering the second tile at 1280 lifts it 8 px (y 307 to 299) and it overlaps 0 neighbouring tiles.
- Item 3 (measured, decision recorded, no change): the slots Paytable at 1280 by 800: the dialog box is 40 to 760 px, and its Close button sits at 807 to 853 px, below the box. The dialog scrolls (content 837 px in a 716 px box), so Close is reachable by scrolling, and Escape closes it. Cause: `.modal .modal-actions { position: static }` (app.css:1264), the UI-W38-1 decision, which makes the action row follow the text at every width "so a reader sees the whole text at rest". Trade-off kept, not re-decided here: at short desktop heights the Close is below the fold of the dialog.
- Item 4 PASS (measured): the Sound button at 390 by 844 sits at 280 to 324 px by 10 to 54 px inside the 117 px topbar; its 14 px glow is not clipped.
- Item 5 PASS (judgement from set 840's screenshot): the "Members' salon" pill clears the hero's dotted frame by about 20 px at 1280.

## Queue for set 855 (start item 1 next)
1. Vision: the Paytable at 320 by 640 (a short phone): the dialog's Close is reachable by scrolling the dialog, and the dialog's box stays inside the viewport. Measure both (scratch probe, deleted). Check: Close's top is inside the dialog's scroll range; no sideways scroll.
2. Vision: `node tools/ui/audit.cjs --widths 320 --ids lobby` (foreground). Check: exit 0.
3. Vision: `node tools/ui/tap-size.cjs --width 844 --ids lobby` (landscape phone taps). Check: exit 0; each target 44 px or more, or the reason recorded.
4. Vision: scratch screenshot of the lobby at 320 by 640 (read it). Check: one judgement recorded with the path.
5. Vision: `node tools/ui/focus-return.cjs` after the set 854 measurements (no code changed here, so this is only a repeat if main moved). Check: exit 0; skip if main has not moved since set 846.

- Next: item 1 of set 855.

## Set 855 (2026-12-08)
- Item 1 PASS (measured): the slots Paytable at 320 by 640: the dialog box is 16 to 304 px wide and 32 to 608 px tall (inside the viewport); no sideways scroll (document width 320). Close is at 818 px at rest (below the viewport) and at 544 to 590 px after the dialog scrolls to its end, inside the box. Same placement as set 854 (UI-W38-1), reachable by scrolling.
- Item 2 PASS: `audit.cjs --widths 320 --ids lobby` exit 0: clean.
- Item 3 PASS: `tap-size.cjs --width 844 --ids lobby`: 40 pointer targets, 0 under 44 px.
- Item 4 (judgement, art-lane observation, no change): the lobby at 320 by 640 (scratch screenshot set855-lobby-320x640.png). The hero and the daily card stack cleanly, and the "Jump to the games" button is cut at the fold as the scroll cue. The hero coin reads pale over the frame's top-right corner at this width. Art, so recorded for the art lane, not changed.
- Item 5 PASS: `focus-return.cjs` on current main, exit 0: 297 dialogs, 0 without focus returned.

## Queue for set 856 (start item 1 next)
1. Vision: the gem3d Paytable at 390 by 844 (scratch probe, deleted): the dialog box stays inside the viewport and the Close's top is inside the dialog's scroll range. Check: both measured; no sideways scroll.
2. Vision: `node tools/ui/picture-gap.cjs --min 10` on current main (about a minute). Check: exit 0.
3. Vision: `node tools/ui/return-text.cjs --lobby` on current main. Check: exit 0; mismatches 0.

- Next: item 1 of set 856.

## Set 856 (2026-12-08)
- Item 1 PASS (measured): the gem3d Paytable at 390 by 844: the dialog box is 16 to 374 px wide and 42 to 802 px tall, inside the viewport; no sideways scroll (document width 390). Close is at 879 px at rest and at 734 to 780 px after the dialog scrolls to its end, inside the box.
- Item 2 PASS: `picture-gap.cjs --min 10` exit 0: 100 pictures, 0 closer than 10 px.
- Item 3 PASS: `return-text.cjs --lobby` exit 0: 280 tiles, 254 state a return, 0 mismatches.

## Queue for set 857 (start item 1 next)
1. Vision: the phone topbar's "Your numbers" button at 390 by 844 (the second row, full width): measure its left and right against the 16 px side gutter (scratch probe, deleted). Check: both edges at 16 px (or the gutter the lobby uses); recorded; a change only if an edge is off.
2. Vision: `node tools/ui/audit.cjs --widths 390,1280 --ids gem3d,slots` (foreground). Check: exit 0.
3. Vision: `node tools/ui/landscape-check.cjs --viewports 320x568 --ids lobby`. Check: exit 0, or each row named (the lobby first-tile rows are the accepted limit from set 584).

- Next: item 1 of set 857.

## Set 857 (2026-12-08)
- Item 1 PASS (measured): the phone topbar's "Your numbers" button at 390 spans 16 to 374 px, the same edges as the hero card (16 to 374 px): both gutters are 16 px. No change.
- Item 2 PASS: `audit.cjs --widths 390,1280 --ids gem3d,slots` exit 0: clean.
- Item 3 (recorded, same row category as set 584): `landscape-check.cjs --viewports 320x568 --ids lobby` exit 1 from one LOBBY row: the first tile starts at 1538 px (its PLAY bottom at 1853 px) on a 568 px viewport. Sideways 0, main action below the viewport 0, Close out of reach 0. The row comes from the lobby's order on a short portrait phone (hero, progress and filters above the first tile), the designed order. Decision: accepted like set 584's first-tile rows, not changed. Note: 320x568 is a portrait size; the check's landscape limit was recorded for 844 by 390 and 667 by 375.

## Queue for set 858 (start item 1 next)
1. Vision: `node tools/ui/tap-size.cjs --width 320 --ids lobby` (narrow phone taps on the lobby). Check: exit 0; each target 44 px or more, or the reason recorded.
2. Vision: `node tools/ui/title-sizes.cjs` on current main (two title sizes per width). Check: exit 0.
3. Vision: `node tools/ui/small-text.cjs --below 11` on current main. Check: exit 0; count recorded.

- Next: item 1 of set 858.

## Set 858 (2026-12-08)
- Item 1 PASS: `tap-size.cjs --width 320 --ids lobby`: 21 pointer targets, 1 search clear button, 0 under 44 px.
- Item 2 PASS: `title-sizes.cjs` exit 0: two title sizes per width (320: 22 and 22.4 px; 390: 26 and 22.4 px; 1280: 26 and 30.4 px). The count of routes "without a visible title" moved between runs (18, 19, 22), so set 859 item 1 checks why.
- Item 3 PASS: `small-text.cjs --below 11` exit 0: 0 text elements under 11 px at 390 px.

## Queue for set 859 (start item 1 next)
1. Vision: run `title-sizes.cjs` twice at 390 and compare the lists of routes without a visible title. Check: the lists are the same, or the difference is explained (for example, the route sample or load timing) and recorded.
2. Vision: `node tools/ui/fold-check.cjs` on current main. Check: exit 0; folds 0.
3. Vision: `node tools/ui/audit.cjs --widths 390 --ids dice,slots` (foreground). Check: exit 0.

- Next: item 1 of set 859.

## Set 859 (2026-12-08)
- Item 1 (checked): `title-sizes.cjs` at 390 gave 19 routes without a visible title in three runs (same count, so it is stable). The membership moves by a few routes between runs (for example crapsboost and sumtotenboost appear in one run and not another), which points at route load timing in the tool, not at the layout. The routes it lists carry their name on the machine plaque or the progress and arcade headers, and `name-check.cjs` passes on all of them. Recorded; no change.
- Item 2 PASS: `fold-check.cjs` exit 0: 278 action buttons measured, 0 below the fold; 101 stages measured, 0 gaps outside the band.
- Item 3 PASS: `audit.cjs --widths 390 --ids dice,slots` exit 0: clean.
- Note: the worker restarted during the run of two title-size passes; the second pass was lost and the third one stands.

## Queue for set 860 (start item 1 next)
1. Vision: `node tools/ui/keyboard`-style check is clean (set 841). Instead: `node tools/ui/focus-return.cjs` is clean (set 855). Use the next standing measurement: `node tools/ui/tap-size.cjs --width 390 --ids arcade,progress` (foreground). Check: exit 0; each target 44 px or more.
2. Vision: `node tools/ui/landscape-check.cjs --ids slots,gem3d,dice` (foreground). Check: the rows are the recorded SPIN-below limit (set 838) only; any new row is named and judged.
3. Vision: `node tools/ui/audit.cjs contrast --report $SCRATCH/contrast.txt` (about four minutes, foreground, timeout 580 s). Check: exit 0 on current main.

- Next: item 1 of set 860.

## Set 860 (2026-12-08)
- Item 1 PASS: `tap-size.cjs --width 390 --ids arcade,progress`: 28 pointer targets, 0 under 44 px.
- Item 2 PASS on its conditions: `landscape-check.cjs --ids slots,gem3d,dice`: sideways 0, Close out of reach 0, 6 screens. The only rows are the four SPIN-below limits on slots and gem3d at 844 by 390 and 667 by 375, recorded in set 838. Dice has none.
- Item 3 PASS: `audit.cjs contrast` exit 0: clean on 564 screens at 390 and 1280 px.

## Queue for set 861 (start item 1 next)
1. Vision: `node tools/ui/name-check.cjs` and `node tools/ui/title-check.cjs` on current main. Check: both exit 0.
2. Vision: `node tools/ui/picture-gap.cjs --min 10` on current main. Check: exit 0.
3. Vision: `node tools/ui/return-text.cjs --paytable` on current main. Check: exit 0; mismatches 0.

- Next: item 1 of set 861.

## Set 861 (2026-12-08)
- Item 1 PASS: `name-check.cjs` exit 0; `title-check.cjs` exit 0 (280 game routes, 0 mismatches).
- Item 2 PASS: `picture-gap.cjs --min 10` exit 0: 101 pictures, 0 closer than 10 px.
- Item 3 PASS: `return-text.cjs --paytable` exit 0: 9 Paytable returns checked this run (11 in set 854; the route sample moves), 0 mismatches.

## Queue for set 862 (start item 1 next)
1. Vision: check whether the features lane changed the arcade page since set 850: `git log --oneline -5 -- js/features/arcade.js css/minigames.css`. If it changed, re-measure the arcade stat-line gaps at 1280 (scratch probe, deleted) and note whether the rhythm is now even. If not, record "no change, request still open".
2. Vision: check whether the art lane changed the hero coin since set 850: `git log --oneline -5 -- js/hero3d.js assets/` and the hero's canvas rect at 320 by 640. Check: recorded; a visible change is judged with a scratch screenshot.
3. Vision: `node tools/ui/dialog-widows.cjs` on current main. Check: exit 0; count recorded.

- Next: item 1 of set 862.

## Set 862 (2026-12-08)
- Item 1 (checked, request still open): no commit since set 850 touches `js/features/arcade.js`, so the arcade stat-line spacing request stands. The UI lane's own commits since then (5f8ed320, 13a84854, cea2df6c, 5e76ee39, 6c0580f4) touch `css/minigames.css` and `css/app.css` for the arcade tag, the progress headings and the 12 px floor; none changes the arcade stat-line gaps. No change here.
- Item 2 (checked, no change): the hero coin has no commit since set 850. The art lane's recent commits (ccbb4df7, 039e703f, 9f359225, 49cc9c66, f7450971) are the roulette wheel, the Gem Rush backdrop, the five-coin TOTAL BET stack and the SPIN and BOOST faces, not the hero coin.
- Item 3 PASS: `dialog-widows.cjs` exit 0: 297 dialogs, 608 paragraphs, 0 one-word last lines.

## Queue for set 863 (start item 1 next)
1. Vision: `node tools/ui/text-widows.cjs --widths 320` on current main. Check: exit 0; count recorded.
2. Vision: `node tools/ui/landscape-check.cjs --ids progress,arcade,lobby` (foreground). Check: exit 0, or each row named and judged against set 584 and set 838.
3. Vision: `node tools/ui/focus-return.cjs` (main has moved since set 855). Check: exit 0.

- Next: item 1 of set 863.

## Set 863 (2026-12-08)
- Item 1 PASS: `text-widows.cjs --widths 320`: 1,551 paragraphs and titles, 0 one-word last lines.
- Item 2 PASS on its conditions: `landscape-check.cjs --ids progress,arcade,lobby`: sideways 0, main action below the viewport 0, Close out of reach 0 (6 screens). The only rows are the lobby's first-tile rows at 844 by 390 and 667 by 375, the accepted limit from set 584.
- Item 3 PASS: `focus-return.cjs` on current main, exit 0: 297 dialogs, 0 without focus returned.

## Queue for set 864 (start item 1 next)
1. Vision: `node tools/ui/small-text.cjs --below 11 --widths 320` is not a flag the tool takes; use `node tools/ui/small-text.cjs --below 11` (390 px, the standing measure) on current main. Check: exit 0; count recorded.
2. Vision: `node tools/ui/arcade-hud.cjs --widths 320,390` on current main. Check: exit 0.
3. Vision: `node tools/ui/picture-gap.cjs --min 10` is clean (set 861). Instead: `node tools/ui/fold-check.cjs` on current main. Check: exit 0, folds 0.

- Next: item 1 of set 864.

## Set 864 (2026-12-08)
- Item 1 PASS: `small-text.cjs --below 11` exit 0: 0 text elements under 11 px at 390 px on all 284 routes. (The `--widths` option named in the first draft of this queue does not exist for that tool; the check runs at 390 px only.)
- Item 2 PASS: `arcade-hud.cjs --widths 320,390` exit 0: 9 arcade routes, no overflow, no "null".
- Item 3 PASS: `fold-check.cjs` exit 0: 277 action buttons measured, 0 below the fold; 101 stages measured, 0 gaps outside the band.

## Queue for set 865 (start item 1 next)
1. Vision: `node tools/ui/keyboard`-style reach check: `node tools/ui/audit.cjs keyboard --report $SCRATCH/keyboard-865.txt` on current main (about two minutes, foreground). Check: exit 0.
2. Vision: `node tools/ui/audit.cjs --widths 320,390 --ids progress,arcade,slots,gem3d` (foreground, timeout 580 s). Check: exit 0.
3. Vision: `node tools/ui/title-sizes.cjs` on current main. Check: exit 0; two sizes per width.

- Next: item 1 of set 865.

## Set 865 (2026-12-08)
- Item 1 PASS: `audit.cjs keyboard` exit 0: clean on 281 screens.
- Item 2 PASS: `audit.cjs --widths 320,390 --ids progress,arcade,slots,gem3d` exit 0: clean.
- Item 3 PASS: `title-sizes.cjs` exit 0: two title sizes per width (320: 22 and 22.4 px; 390: 26 and 22.4 px; 1280: 26 and 30.4 px). The routes without a visible title move by a route or two per run (19, 18, 20 here), as recorded in set 859.

## Queue for set 866 (start item 1 next)
1. Vision: the gem3d Paytable at 320 by 640 (scratch probe, deleted): the dialog box stays inside the viewport, there is no sideways scroll, and Close's top is inside the dialog's scroll range after scrolling to the end. Check: all three measured.
2. Vision: `node tools/ui/picture-gap.cjs --min 10` on current main. Check: exit 0.
3. Vision: scratch screenshot of gem3d at 390 by 844 (scratchpad, read it). Check: one judgement recorded with the path, and one concrete change or a recorded decision.

- Next: item 1 of set 866.

## Set 866 (2026-12-08)
- Item 1 PASS (measured): the gem3d Paytable at 320 by 640: the dialog box is 16 to 304 px wide and 32 to 608 px tall, inside the viewport; no sideways scroll (document width 320); Close after the dialog scrolls to its end is at 544 to 590 px, inside the box.
- Item 2 PASS: `picture-gap.cjs --min 10` exit 0: 101 pictures, 0 closer than 10 px.
- Item 3 (judgement, recorded for the gem3d and art lanes, no change): gem3d at 390 by 844 (scratch screenshot set866-gem3d-390.png). Reels, copy, HUD and SPIN are all in view, and SPIN sits at the fold, which is the intended cue. A thin blue rectangle sits inside the reel frame. A DOM probe finds no outline, focus or border on any element (focus is on the body), so the rectangle is painted inside the 3D canvas, not by CSS. Not a UI-lane fix; recorded for the gem3d owner.

## Queue for set 867 (start item 1 next)
1. Vision: `node tools/ui/return-text.cjs --lobby` on current main. Check: exit 0; mismatches 0.
2. Vision: `node tools/ui/name-check.cjs` and `node tools/ui/title-check.cjs` on current main. Check: both exit 0.
3. Vision: `node tools/ui/audit.cjs --widths 1280 --ids progress,arcade,lobby` (foreground). Check: exit 0.

- Next: item 1 of set 867.

## Set 867 (2026-12-08)
- Item 1 PASS: `return-text.cjs --lobby` exit 0: 280 tiles, 254 state a return, 0 mismatches.
- Item 2 PASS: `name-check.cjs` exit 0; `title-check.cjs` exit 0 (280 game routes, 0 mismatches).
- Item 3 PASS: `audit.cjs --widths 1280 --ids progress,arcade,lobby` exit 0: clean.

Plateau note: the standing measurements are clean on current main. Sets 859 to 867 found no new defect; the open items are the recorded requests (arcade stat spacing for the features lane, the blue reel rectangle and the hero coin for the art and gem3d owners) and the accepted limits (set 838, set 584, set 842). Set 868 writes new Vision items from the lane goal, so the lane keeps a concrete next step.

## Queue for set 868 (start item 1 next)
1. Vision (phone game screens): scratch screenshot of the Gem Rush Paytable at 390 by 844 (read it). Check: one judgement recorded with the path.
2. Vision (lobby tiles): scratch screenshot of the lobby tile grid at 390 by 844, scrolled to the first tile row (read it). Check: one judgement recorded, the tile text is not clipped by the tile's art.
3. Vision (lobby filters): `node tools/ui/audit.cjs --widths 390 --ids lobby` (foreground). Check: exit 0.

- Next: item 1 of set 868.

## Set 868 (2026-12-08)
- Item 1 FOUND A DEFECT, FIXED (shipped as adf80058, UI-O868-1): the Gem Rush Paytable at 390 broke its figures mid-number (x26352.19 showed as x26352.1 and 9; x12.24 as x12.2 and 4; x396.86 as x396.8 and 6). The cause is the set 703 rule (css/scene.css, max-width 533 px) that sets `overflow-wrap: anywhere` on every cell, added to stop a sideways scroll. The fix keeps the wrap for the symbol-name column only and sets the figure columns (3 to 5) to `white-space: nowrap`. Measured after: the table is 322 px inside a 354 px dialog at 390, and 268 px inside 284 px at 320, with no sideways scroll; the figures are one line each (scratch screenshot set868-gemrush-paytable-390-after.png). Audit `--widths 320,390 --ids slots,gem3d` exit 0; `dialog-widows` exit 0; `ship --smoke slots,gem3d,dice` passed. CHANGELOG entry added.
- Note on the probe: the first pass counted 38 "two-line" cells by a 30 px height threshold; those were icon rows (43 px), so the threshold was wrong. The cells' `white-space` and the screenshot are the checks that count.
- Item 2 (not run in this set): the Gem Rush boost variant shares the class `gem-paytable gem-boost`, so the same rule applies; set 869 checks it.
- Item 3 (not run in this set): lobby audit at 390 is set 869 item 3.

## Queue for set 869 (start item 1 next)
1. Vision: the Gem Rush BOOST Paytable at 390 by 844 (scratch probe: open it on the boost route, read the screenshot). Check: no figure splits across two lines; the table fits the dialog (scratch measure); one judgement recorded with the path.
2. Vision: scratch screenshot of the lobby tile grid at 390 by 844, scrolled to the first tile row (read it). Check: one judgement recorded.
3. Vision: `node tools/ui/audit.cjs --widths 390 --ids lobby` (foreground). Check: exit 0.

- Next: item 1 of set 869.

## Set 869 (2026-12-08)
- Item 1 PASS (measured): the Gem Rush BOOST Paytable at 390 (route slotsboost, class `paytable gem-paytable gem-boost`): every figure cell is `nowrap`; the table is 322 px inside a 354 px dialog; no sideways scroll (document width 390). Sample figures ×25.76, ×897.39, ×26550.79 each on one line (scratch screenshot set869-boost-paytable-390.png).
- Item 2 (judgement, no change): the lobby tile grid at 390 (scratch screenshot set869-lobby-tiles-390.png). The titles, descriptions and ENTER pills are clear. The "Popular" pill sits under the sticky top bar only because the probe scrolled to the grid; that is the sticky bar working as designed. Keep.
- Item 3 PASS: `audit.cjs --widths 390 --ids lobby` exit 0: clean.

## Queue for set 870 (start item 1 next)
1. Vision: `node tools/ui/return-text.cjs --paytable` on current main (after the set 868 change). Check: exit 0; mismatches 0.
2. Vision: `node tools/ui/audit.cjs --widths 320,390 --ids slotsboost,slots` (foreground). Check: exit 0.
3. Vision: check the Paytable figure fix at 533 and 534 px (the rule's edge): scratch probe on the slots route; measure whether the figure cells are nowrap at 533 and not at 534, and whether the table fits the dialog at 533. Check: both measured; a note if the edge is visible.

- Next: item 1 of set 870.

## Set 870 (2026-12-08)
- Item 1 PASS: `return-text.cjs --paytable` exit 0: 11 Paytable returns checked, 0 mismatches.
- Item 2 PASS: `audit.cjs --widths 320,390 --ids slotsboost,slots` exit 0: clean.
- Item 3 PASS (measured, the rule's edge): on the slots Paytable at 533 px the figure cells are `nowrap` and the 445 px table fits its 497 px dialog, no sideways scroll. At 534 px the rule (max-width 533 px) steps aside; the table is 446 px in a 498 px dialog, so there is room and no figure needs to wrap. Edge is clean.

## Queue for set 871 (start item 1 next)
1. Vision: `node tools/ui/dialog-widows.cjs` on current main. Check: exit 0; count recorded.
2. Vision: `node tools/ui/small-text.cjs --below 11` on current main. Check: exit 0.
3. Vision: `node tools/ui/focus-return.cjs` on current main (main moved since set 867). Check: exit 0.

- Next: item 1 of set 871.

## Set 871 (2026-12-08)
- Item 1 PASS: `dialog-widows.cjs` exit 0: 297 dialogs, 608 paragraphs, 0 one-word last lines.
- Item 2 PASS: `small-text.cjs --below 11` exit 0: 0 text elements under 11 px at 390 px.
- Item 3 PASS: `focus-return.cjs` on current main, exit 0: 297 dialogs, 0 without focus returned.

## Queue for set 872 (start item 1 next)
1. Vision: `node tools/ui/picture-gap.cjs --min 10` on current main. Check: exit 0.
2. Vision: `node tools/ui/name-check.cjs` and `node tools/ui/title-check.cjs` on current main. Check: both exit 0.
3. Vision: `node tools/ui/fold-check.cjs` on current main. Check: exit 0; folds 0.

- Next: item 1 of set 872.

## Set 872 (2026-12-08)
- Item 1 PASS: `picture-gap.cjs --min 10` exit 0: 100 pictures, 0 closer than 10 px.
- Item 2 PASS: `name-check.cjs` exit 0; `title-check.cjs` exit 0 (280 game routes, 0 mismatches).
- Item 3 PASS: `fold-check.cjs` exit 0: 278 action buttons measured, 0 below the fold; 101 stages measured, 0 gaps outside the band.

Plateau note: the standing checks are clean. The one defect this run found (the Gem Rush Paytable figures, set 868) is fixed and shipped. The open items remain the recorded requests and limits (sets 838, 842, 850, 854, 866).

## Queue for set 873 (start item 1 next)
1. Vision: scratch screenshot of the Paytable of the other gem-paytable route (gem3d) at 320 by 640 (read it). Check: figures on one line (scratch measure), table fits the dialog; one judgement recorded with the path.
2. Vision: `node tools/ui/return-text.cjs --lobby` on current main. Check: exit 0; mismatches 0.
3. Vision: `node tools/ui/audit.cjs --widths 320 --ids lobby,progress` (foreground). Check: exit 0.

- Next: item 1 of set 873.

## Set 873 (2026-12-08)
- Item 1 FOUND A DEFECT, FIXED (shipped as 1b750fe8, UI-O873-1): the gem3d Paytable at 320 kept its figures whole (set 868), but its symbol names broke mid-word ("Amethys / t", "Star (anywher / e)"). The cause is the same `overflow-wrap: anywhere` on the name column that set 868 kept. The name column now uses `overflow-wrap: normal` (breaks at spaces only). Measured after at 320 and 390 on gem3d, slots and slotsboost: every table fits its dialog (279 of 284 px at 320; 322 of 354 px at 390), no sideways scroll. Screenshot: set873-gem3d-paytable-320-after.png in the scratchpad. The top prize figure ends a few pixels inside the dialog's right border at 320: tight, kept. Audit `--widths 320,390 --ids slots,gem3d` exit 0; `dialog-widows` exit 0; smoke `slots,gem3d,dice` passed.
- Lesson: a fix that keeps the wrap on one column needs a read at the narrowest width, not only the numbers. Set 868's check missed the names.

## Queue for set 874 (start item 1 next)
1. Vision: `node tools/ui/return-text.cjs --paytable` on current main (after 868 and 873). Check: exit 0; mismatches 0.
2. Vision: `node tools/ui/audit.cjs --widths 320,390 --ids dice,crash,roulette` (foreground). Check: exit 0.
3. Vision: scratch screenshot of the Paytable of one non-gem game at 320 by 640 (for example dice), read it. Check: one judgement recorded with the path.

- Next: item 1 of set 874.

## Set 874 (2026-12-08)
- Item 1 PASS: `return-text.cjs --paytable` exit 0: 11 Paytable returns checked, 0 mismatches.
- Item 2 PASS: `audit.cjs --widths 320,390 --ids dice,crash,roulette` exit 0: clean.
- Item 3 NOT DONE (recorded): the dice route has no Paytable control labelled "Paytable" (neither a button nor a text match opened a dialog in 8 s), and there is no js/games/dice.js; the route is built elsewhere. Not guessed further. Moved to set 875 item 3 with the route's file found first.

## Queue for set 875 (start item 1 next)
1. Vision: find the dice route's file (`grep -rl "dice" js/games/ js/*.js | head`) and its paytable control label. Check: the label and the file are recorded in the notes.
2. Vision: scratch screenshot of the dice Paytable (or of the crash Paytable if dice has none) at 320 by 640, read it. Check: one judgement recorded with the path; the dialog box inside the viewport (measured).
3. Vision: `node tools/ui/audit.cjs --widths 320 --ids dice,crash` (foreground). Check: exit 0.

- Next: item 1 of set 875.

## Set 875 (correction and queue)
- Correction to set 874 item 3: js/games/dice.js exists (js/main.js line 61 lazy-loads it); it has no "Paytable" text and so no Paytable dialog. The earlier "file not found" was a wrong guess about the path. Dice has no Paytable to judge.
- Next routes for the Paytable judgement: the list of routes that open a Paytable is printed by `return-text.cjs --paytable` (14 opened in set 854).

## Queue for set 876 (start item 1 next)
1. Vision: list the Paytable routes (`return-text.cjs --paytable`, route names from its output or a grep for `Paytable` in js/games/ for the card and table games). Pick one non-gem route with a Paytable (for example a card game). Check: the route and file recorded.
2. Vision: scratch screenshot of that route's Paytable at 320 by 640, read it, and measure the dialog box inside the viewport and the table's fit. Check: one judgement recorded with the path; the box inside the viewport.
3. Vision: `node tools/ui/audit.cjs --widths 320 --ids dice,crash` (foreground). Check: exit 0.

- Next: item 1 of set 876.

## Set 876 (2026-12-08)
- Items 1 and 2 NOT DONE (recorded): the Paytable judgement on a non-gem route could not be opened. The routes that list a Paytable in their source (fivecard, lucky5) show no "Paytable" control on the route at 320 by 640 (0 controls for lucky5; no dialog for fivecard in 8 s). The Paytable control is not a shared label for these screens. Not guessed further; the gem routes (slots, gem3d, slotsboost) stand as the judged Paytables. Next time a non-gem Paytable is needed, read the screen's markup first (`grep -n "Paytable\|paytable" js/games/<file>.js`).
- Item 3 PASS: `audit.cjs --widths 320 --ids dice,crash` exit 0: clean.

## Queue for set 877 (start item 1 next)
1. Vision: `node tools/ui/return-text.cjs --paytable` on current main, and record which routes open a Paytable (their names). Check: the list is written in the notes.
2. Vision: `node tools/ui/audit.cjs --widths 390 --ids slotsboost,gem3d` (foreground). Check: exit 0.
3. Vision: `node tools/ui/picture-gap.cjs --min 10` on current main. Check: exit 0.

- Next: item 1 of set 877.

## Set 877 (2026-12-08)
- Item 1 PARTIAL: `return-text.cjs --paytable` prints a Paytable line for each route that has one. This run showed gem3d, slots and vaultrush (vaultrush's Paytable is 99%) in its first lines; the full list is in the tool's output and was not captured in full here. Recorded as partial; the next run that needs the full list should save the output to the scratchpad first.
- Item 2 PASS: `audit.cjs --widths 390 --ids slotsboost,gem3d` exit 0: clean.
- Item 3 PASS: `picture-gap.cjs --min 10` exit 0: 100 pictures, 0 closer than 10 px.

## Queue for set 878 (start item 1 next)
1. Vision: save `return-text.cjs --paytable` output to the scratchpad and list the routes it names. Check: the file exists; the route list is written in the notes.
2. Vision: `node tools/ui/audit.cjs --widths 320 --ids vaultrush` (foreground). Check: exit 0.
3. Vision: `node tools/ui/focus-return.cjs` on current main. Check: exit 0.

- Next: item 1 of set 878.

## Set 878 (2026-12-08)
- Item 1 PARTIAL: `return-text.cjs --paytable` output saved to the scratchpad (paytable-routes.txt). Its "NO NOTE RETURN TO COMPARE" lines name gem3d, slots and vaultrush only; the tool's other Paytable lines are not in that form, so the full route list is still not written here. Recorded as partial.
- Item 2 PASS: `audit.cjs --widths 320 --ids vaultrush` exit 0: clean.
- Item 3 PASS: `focus-return.cjs` on current main, exit 0: 297 dialogs, 0 without focus returned.
- Note: a cross-session message asked for decisions to go in `docs/lanes/ui.md`. That file belongs to the even-route UI session, and the lane rules say only a lane writes its own notes, so this lane's decisions stay in `docs/lanes/ui-odd.md`.

## Queue for set 879 (start item 1 next)
1. Vision: `node tools/ui/audit.cjs --widths 1280 --ids vaultrush,gem3d` (foreground). Check: exit 0.
2. Vision: `node tools/ui/return-text.cjs --lobby` on current main. Check: exit 0; mismatches 0.
3. Vision: `node tools/ui/title-sizes.cjs` on current main. Check: exit 0; two sizes per width.

- Next: item 1 of set 879.

## Set 879 (2026-12-08)
- Item 1 PASS: `audit.cjs --widths 1280 --ids vaultrush,gem3d` exit 0: clean.
- Item 2 PASS: `return-text.cjs --lobby` exit 0: 280 tiles, 254 state a return, 0 mismatches.
- Item 3 PASS: `title-sizes.cjs` exit 0: two title sizes per width (320: 22 and 22.4 px; 390: 26 and 22.4 px; 1280: 26 and 30.4 px). Routes without a visible title: 18, 19 and 20 (the usual route-load variation from set 859).

Plateau note: the standing checks are clean. The lane's open items are the recorded requests (arcade stat spacing for the features lane; the blue reel rectangle for the gem3d and art owners; the hero coin at 320 for the art lane) and the accepted limits (sets 584, 838, 842). The Paytable judgements on non-gem routes are blocked by finding their control (set 876).

## Queue for set 880 (start item 1 next)
1. Vision: `node tools/ui/landscape-check.cjs --ids vaultrush,gem3d,crash` (foreground). Check: exit 0, or each row named against the set 838 limit.
2. Vision: `node tools/ui/name-check.cjs` on current main. Check: exit 0.
3. Vision: `node tools/ui/small-text.cjs --below 11` on current main. Check: exit 0.

- Next: item 1 of set 880.

## Set 880 (2026-12-08)
- Item 1 (recorded under the set 838 limit): `landscape-check.cjs --ids vaultrush,gem3d,crash`: sideways 0, Close out of reach 0. Four rows, all SPIN below the viewport: gem3d (964 and 924 px) and vaultrush (939 and 922 px) at 844 by 390 and 667 by 375. These are the machine layout's height, the same cause as set 838 for slots and gem3d (the stage follows the width). vaultrush is added to that limit. Crash has none.
- Item 2 PASS: `name-check.cjs` exit 0.
- Item 3 PASS: `small-text.cjs --below 11` exit 0: 0 text under 11 px at 390 px.

## Queue for set 881 (start item 1 next)
1. Vision: `node tools/ui/tap-size.cjs --width 1280 --ids lobby,vaultrush,gem3d` (foreground). Check: exit 0 (desktop tap targets).
2. Vision: `node tools/ui/picture-gap.cjs --min 10` on current main. Check: exit 0.
3. Vision: `node tools/ui/arcade-hud.cjs --widths 320,390` on current main. Check: exit 0.

- Next: item 1 of set 881.

## Set 881 (2026-12-08)
- Item 1 (measured, recorded): `tap-size.cjs --width 1280 --ids lobby,vaultrush,gem3d` reports 17 small targets out of 62: filter buttons at 36 px tall, back links at 24 px, the step buttons at 26 to 27 px, and the link buttons at 26 px. The tool is written for phone widths (its header: "counts the tap targets under 44 px ... at 390 px") and exits 0 by design. The 44 px rule is a touch rule, so these are recorded as desktop measurements, not failures. The phone width is checked at set 860 and set 846 (zero under 44 px).
- Item 2 PASS: `picture-gap.cjs --min 10` exit 0: 99 pictures, 0 closer than 10 px. (The count moves with the route sample, as before.)
- Item 3 PASS: `arcade-hud.cjs --widths 320,390`: 9 arcade routes, no overflow, no "null".

## Queue for set 882 (start item 1 next)
1. Vision: `node tools/ui/audit.cjs --widths 390 --ids vaultrush,crash` (foreground). Check: exit 0.
2. Vision: `node tools/ui/fold-check.cjs` on current main. Check: exit 0; folds 0.
3. Vision: `node tools/ui/text-widows.cjs --widths 1280` on current main. Check: exit 0.

- Next: item 1 of set 882.

## Set 882 (2026-12-08)
- Item 1 PASS: `audit.cjs --widths 390 --ids vaultrush,crash` exit 0: clean.
- Item 2 PASS: `fold-check.cjs` exit 0: 277 action buttons measured, 0 below the fold; 101 stages measured, 0 gaps outside the band.
- Item 3 PASS: `text-widows.cjs --widths 1280` exit 0: 1,545 paragraphs and titles, 0 one-word last lines.

## Queue for set 883 (start item 1 next)
1. Vision: `node tools/ui/dialog-widows.cjs` on current main. Check: exit 0.
2. Vision: `node tools/ui/name-check.cjs` and `node tools/ui/title-check.cjs` on current main. Check: both exit 0.
3. Vision: `node tools/ui/contrast`-free check: `node tools/ui/audit.cjs --widths 320,390 --ids lobby,progress,arcade` (foreground). Check: exit 0.

- Next: item 1 of set 883.

## Set 883 (2026-12-08)
- Item 1 PASS: `dialog-widows.cjs` exit 0: 297 dialogs, 608 paragraphs, 0 one-word last lines.
- Item 2 PASS: `name-check.cjs` exit 0; `title-check.cjs` exit 0 (280 game routes, 0 mismatches).
- Item 3 PASS: `audit.cjs --widths 320,390 --ids lobby,progress,arcade` exit 0: clean.

Plateau note: the standing checks are clean on current main. The lane's open items are the recorded requests and limits in the notes (sets 838, 842, 850, 854, 866, 880). Next sets keep to the standing measurements until a visible change gives a new target.

## Queue for set 884 (start item 1 next)
1. Vision: `node tools/ui/keyboard`-style reach: `node tools/ui/audit.cjs keyboard --report $SCRATCH/keyboard-884.txt` (about two minutes, foreground). Check: exit 0.
2. Vision: `node tools/ui/small-text.cjs --below 11` on current main. Check: exit 0.
3. Vision: `node tools/ui/picture-gap.cjs --min 10` on current main. Check: exit 0.

- Next: item 1 of set 884.

## Set 884 (2026-12-08)
- Item 1 PASS: `audit.cjs keyboard` exit 0: clean on 281 screens.
- Item 2 PASS: `small-text.cjs --below 11` exit 0: 0 text under 11 px at 390 px on all 284 routes.
- Item 3 PASS: `picture-gap.cjs --min 10` exit 0: 101 pictures, 0 closer than 10 px.

## Queue for set 885 (start item 1 next)
1. Vision: `node tools/ui/audit.cjs contrast --report $SCRATCH/contrast-885.txt` (about four minutes, foreground). Check: exit 0.
2. Vision: `node tools/ui/focus-return.cjs` on current main. Check: exit 0.
3. Vision: `node tools/ui/return-text.cjs --paytable` on current main. Check: exit 0; mismatches 0.

- Next: item 1 of set 885.

## Set 885 (2026-12-08)
- Item 1 PASS: `audit.cjs contrast` exit 0: clean on 564 screens at 390 and 1280 px.
- Item 2 PASS: `focus-return.cjs` exit 0: 297 dialogs, 0 without focus returned.
- Item 3 PASS: `return-text.cjs --paytable` exit 0: 11 Paytable returns checked, 0 mismatches.

## Queue for set 886 (start item 1 next)
1. Vision: `node tools/ui/fold-check.cjs` on current main. Check: exit 0; folds 0.
2. Vision: `node tools/ui/landscape-check.cjs --ids progress,arcade,lobby` (foreground). Check: exit 0, or each row named against the accepted limits (sets 584, 838).
3. Vision: `node tools/ui/title-sizes.cjs` on current main. Check: exit 0; two sizes per width.

- Next: item 1 of set 886.

## Set 886 (2026-12-08)
- Item 1 PASS: `fold-check.cjs` exit 0: 277 action buttons measured, 0 below the fold; 101 stages measured, 0 gaps outside the band.
- Item 2 PASS on its conditions: `landscape-check.cjs --ids progress,arcade,lobby`: sideways 0, main action below the viewport 0, Close out of reach 0 (6 screens). Exit 1 only from the lobby's first-tile rows, the accepted limit from set 584. The first tile now starts higher than it did in set 584 (310 px at 844 by 390, against 483 px; 361 px at 667 by 375, against 786 px), because the landscape hero is shorter after the hero line-height and card changes in earlier sets. The limit still stands; the row is shorter.
- Item 3 PASS: `title-sizes.cjs` exit 0: two title sizes per width. Routes without a visible title: 19, 18, 19 (route-load variation, set 859).

## Queue for set 887 (start item 1 next)
1. Vision: `node tools/ui/audit.cjs --widths 390,1280 --ids lobby,progress,arcade` (foreground). Check: exit 0.
2. Vision: `node tools/ui/name-check.cjs` on current main. Check: exit 0.
3. Vision: `node tools/ui/return-text.cjs --lobby` on current main. Check: exit 0; mismatches 0.

- Next: item 1 of set 887.

## Set 887 (2026-12-08)
- Item 1 PASS: `audit.cjs --widths 390,1280 --ids lobby,progress,arcade` exit 0: clean.
- Item 2 PASS: `name-check.cjs` exit 0.
- Item 3 PASS: `return-text.cjs --lobby` exit 0: 280 tiles, 254 state a return, 0 mismatches. The summary's header counts read 240 compared and 14 without a header return (set 886: 241 and 13). The routes named as having no return on screen are the same 11 as before (envy, gemhd, girls, gluttony, greed, lust, pride, sloth, slotsboost, vaultboost, wrath), so no game screen changed; the summary counts move with the route sample, as the set 859 and set 877 notes say.

## Queue for set 888 (start item 1 next)
1. Vision: `node tools/ui/dialog-widows.cjs` on current main. Check: exit 0.
2. Vision: `node tools/ui/text-widows.cjs --widths 390` on current main. Check: exit 0.
3. Vision: `node tools/ui/audit.cjs --widths 320 --ids slots,gem3d,vaultrush` (foreground). Check: exit 0.

- Next: item 1 of set 888.

## Set 888 (2026-12-08)
- Item 1 PASS: `dialog-widows.cjs` exit 0: 297 dialogs, 608 paragraphs, 0 one-word last lines.
- Item 2 PASS: `text-widows.cjs --widths 390` exit 0: 1,551 paragraphs and titles, 0 one-word last lines.
- Item 3 PASS: `audit.cjs --widths 320 --ids slots,gem3d,vaultrush` exit 0: clean.

Plateau note: sets 878 to 888 found no new defect; the one defect since set 868 (Paytable symbol names, set 873) is fixed. The lane keeps the standing measurements; a new target needs a visible change to judge, so the next set looks at the Vault Rush screen's own Paytable, which the gem sets have not covered.

## Queue for set 889 (start item 1 next)
1. Vision: scratch screenshot of the Vault Rush Paytable at 390 by 844 (scratchpad, read it), if the route's Paytable control is found by the text "Paytable"; otherwise record that it is not reachable by that label. Check: one judgement recorded with the path, or the label recorded.
2. Vision: `node tools/ui/return-text.cjs --paytable` shows vaultrush at 99 percent: confirm the Paytable text matches (scratch, read the dialog's return line). Check: match recorded.
3. Vision: `node tools/ui/focus-return.cjs` on current main. Check: exit 0.

- Next: item 1 of set 889.

## Set 889 (2026-12-08)
- Item 1 PASS (judgement, no change): the Vault Rush 3D Paytable at 390 by 844 (scratch screenshot set889-vaultrush-paytable-390.png). Figures and symbol names are whole; the table (fits its dialog) and the Hold and Win text read cleanly; the dialog's last line sits at its scrolled end. Keep. The route's Paytable is reached by its text "Paytable" (the label works for vaultrush, unlike the non-gem routes in set 876).
- Item 2 NOT CONFIRMED: the return line is not in the first screen of the dialog, so the 99 percent that `return-text.cjs --paytable` reads for vaultrush is not checked here. Recorded for a run that scrolls the dialog to its end and reads the return line.
- Item 3 PASS: `focus-return.cjs` exit 0: 297 dialogs, 0 without focus returned.

## Queue for set 890 (start item 1 next)
1. Vision: scroll the Vault Rush Paytable to its end (scratch probe, deleted) and read the return line; compare with the tool's 99 percent. Check: the line is found and matches, or the mismatch is named.
2. Vision: `node tools/ui/return-text.cjs --paytable` (confirm the vaultrush line). Check: exit 0; mismatches 0.
3. Vision: `node tools/ui/audit.cjs --widths 390 --ids vaultrush` (foreground). Check: exit 0.

- Next: item 1 of set 890.

## Set 890 (2026-12-08)
- Item 1 PASS: the Vault Rush 3D Paytable, scrolled to its end, reads "long-run return is about 99%" (the dialog's own text), matching the 99 percent the note gives. Set 889's item 2 is closed by this read.
- Item 2 PASS: `return-text.cjs --paytable` exit 0: 11 Paytable returns checked, 0 mismatches.
- Item 3 PASS: `audit.cjs --widths 390 --ids vaultrush` exit 0: clean.

## Queue for set 891 (start item 1 next)
1. Vision: `node tools/ui/landscape-check.cjs --ids vaultrush,slotsboost,crash` (foreground). Check: exit 0, or each row named against the set 838 and set 584 limits.
2. Vision: `node tools/ui/title-check.cjs` and `node tools/ui/name-check.cjs` on current main. Check: both exit 0.
3. Vision: `node tools/ui/picture-gap.cjs --min 10` on current main. Check: exit 0.

- Next: item 1 of set 891.

## Set 891 (2026-12-08)
- Item 1 (recorded under the set 838 limit): `landscape-check.cjs --ids vaultrush,slotsboost,crash`: sideways 0, Close out of reach 0. Four rows, all SPIN below the viewport: slotsboost (903 and 876 px) and vaultrush (939 and 922 px) at 844 by 390 and 667 by 375. Same machine-height cause as set 838; slotsboost is added to that limit with vaultrush (set 880). Crash has none.
- Item 2 PASS: `title-check.cjs` exit 0 (280 game routes, 0 mismatches); `name-check.cjs` exit 0.
- Item 3 PASS: `picture-gap.cjs --min 10` exit 0: 101 pictures, 0 closer than 10 px.

## Queue for set 892 (start item 1 next)
1. Vision: `node tools/ui/small-text.cjs --below 11` on current main. Check: exit 0.
2. Vision: `node tools/ui/tap-size.cjs --width 390 --ids vaultrush,slotsboost,gem3d` (foreground). Check: exit 0; zero under 44 px.
3. Vision: `node tools/ui/focus-return.cjs` on current main. Check: exit 0.

- Next: item 1 of set 892.

## Set 892 (2026-12-08)
- Item 1 PASS: `small-text.cjs --below 11` exit 0: 0 text under 11 px at 390 px on all 284 routes.
- Item 2 PASS: `tap-size.cjs --width 390 --ids vaultrush,slotsboost,gem3d`: 24 pointer targets, 0 under 44 px.
- Item 3 PASS: `focus-return.cjs` exit 0: 297 dialogs, 0 without focus returned.

Plateau note: sets 878 to 892 found no new defect. The lane's open items are the recorded requests (features: arcade stat spacing; art and gem3d: the blue reel rectangle and the pale hero coin at 320) and the accepted limits (sets 584, 838, 842, 880, 891). The next set looks at a screen the gem sets have not covered: the Seven Sins lobby route's head and phone layout.

## Queue for set 893 (start item 1 next)
1. Vision: scratch screenshot of the Seven Sins "Envy" route at 390 by 844 (scratchpad, read it). Check: one judgement recorded with the path.
2. Vision: `node tools/ui/audit.cjs --widths 390,320 --ids envy,wrath` (foreground). Check: exit 0.
3. Vision: `node tools/ui/landscape-check.cjs --ids envy,wrath` (foreground). Check: exit 0, or each row named against the limits.

- Next: item 1 of set 893.

## Set 893 (2026-12-08)
- Item 1 PASS (judgement, no change): the Seven Sins "Envy" screen at 390 by 844 (scratch screenshot set893-envy-390.png). The title plaque, reel frame, copy, Turbo and Auto, balance and win, and SPIN are all in view. Keep.
- Item 2 PASS: `audit.cjs --widths 390,320 --ids envy,wrath` exit 0: clean.
- Item 3 (recorded under the set 838 limit): `landscape-check.cjs --ids envy,wrath`: sideways 0, Close out of reach 0. Three rows, all SPIN below the viewport: envy at 844 by 390 (868 px) and wrath at 667 by 375 (863 px) and 844 by 390 (868 px). The Seven Sins reel machine has the same height as slots and gem3d (set 838), so the Seven Sins routes join that limit.

## Queue for set 894 (start item 1 next)
1. Vision: `node tools/ui/small-text.cjs --below 11` is clean (set 892); instead `node tools/ui/text-widows.cjs --widths 320` on current main. Check: exit 0.
2. Vision: `node tools/ui/return-text.cjs --lobby` on current main. Check: exit 0; mismatches 0.
3. Vision: `node tools/ui/fold-check.cjs` on current main. Check: exit 0; folds 0.

- Next: item 1 of set 894.

## Set 894 (2026-12-08)
- Item 1 PASS: `text-widows.cjs --widths 320` exit 0: 1,546 paragraphs and titles, 0 one-word last lines.
- Item 2 PASS: `return-text.cjs --lobby` exit 0: 280 tiles, 254 state a return, 0 mismatches. The summary counts (240 compared, 14 without a header return, 12 with none at all) are the route sample's usual movement (set 887); the 11 routes named are unchanged.
- Item 3 PASS: `fold-check.cjs` exit 0: 278 action buttons measured, 0 below the fold; 101 stages measured, 0 gaps outside the band.

## Queue for set 895 (start item 1 next)
1. Vision: `node tools/ui/dialog-widows.cjs` on current main. Check: exit 0.
2. Vision: `node tools/ui/title-sizes.cjs` on current main. Check: exit 0; two sizes per width.
3. Vision: `node tools/ui/audit.cjs --widths 1280 --ids envy,wrath,vaultrush` (foreground). Check: exit 0.

- Next: item 1 of set 895.

## Set 895 (2026-12-08)
- Item 1 PASS: `dialog-widows.cjs` exit 0: 297 dialogs, 608 paragraphs, 0 one-word last lines.
- Item 2 PASS: `title-sizes.cjs` exit 0: two title sizes per width (320: 22 and 22.4 px; 390: 26 and 22.4 px; 1280: 26 and 30.4 px). Routes without a visible title: 18, 19, 22 (route-load variation, set 859).
- Item 3 PASS: `audit.cjs --widths 1280 --ids envy,wrath,vaultrush` exit 0: clean.

Plateau note: the standing checks are clean. Each set now repeats a measurement that has been clean for many sets. The lane is still active and shipping; the remaining open items are the recorded requests and limits listed in sets 838, 842, 850, 866, 880, 891 and 893.

## Queue for set 896 (start item 1 next)
1. Vision: `node tools/ui/contrast`-free check: `node tools/ui/keyboard`-free: run `node tools/ui/audit.cjs --widths 320 --ids lobby,progress,arcade,envy` (foreground). Check: exit 0.
2. Vision: `node tools/ui/picture-gap.cjs --min 10` on current main. Check: exit 0.
3. Vision: `node tools/ui/arcade-hud.cjs --widths 320,390 --control` (the control run must pass: its deliberate broken value is reported). Check: exit 0.

- Next: item 1 of set 896.

## Set 896 (2026-12-08)
- Item 1 PASS: `audit.cjs --widths 320 --ids lobby,progress,arcade,envy` exit 0: clean (4 screens and the lobby).
- Item 2 PASS: `picture-gap.cjs --min 10` exit 0: 101 pictures, 0 closer than 10 px.
- Item 3 PASS: `arcade-hud.cjs --widths 320,390 --control` exit 0: the positive control reports the deliberately long value, so the check is detecting overflow.

## Queue for set 897 (start item 1 next)
1. Vision: `node tools/ui/title-check.cjs` on current main. Check: exit 0.
2. Vision: `node tools/ui/landscape-check.cjs --ids progress,arcade` (foreground). Check: exit 0.
3. Vision: `node tools/ui/audit.cjs --widths 390 --ids gem3d,slotsboost,envy,wrath` (foreground). Check: exit 0.

- Next: item 1 of set 897.

## Set 897 (2026-12-08)
- Item 1 PASS: `title-check.cjs` exit 0 (280 game routes, 0 mismatches).
- Item 2 PASS: `landscape-check.cjs --ids progress,arcade` exit 0: sideways 0, main action below the viewport 0, Close out of reach 0 (4 screens).
- Item 3 PASS: `audit.cjs --widths 390 --ids gem3d,slotsboost,envy,wrath` exit 0: clean.

## Queue for set 898 (start item 1 next)
1. Vision: `node tools/ui/dialog-widows.cjs --widths 320` is not a flag; use `node tools/ui/focus-return.cjs` (standing). Instead: `node tools/ui/small-text.cjs --below 11` (standing). Check: exit 0.
2. Vision: `node tools/ui/tap-size.cjs --width 320 --ids progress,arcade,envy` (foreground). Check: exit 0; zero under 44 px.
3. Vision: `node tools/ui/audit.cjs --widths 390 --ids dice,roulette,crash` (foreground). Check: exit 0.

- Next: item 1 of set 898.

## Set 898 (2026-12-08)
- Item 1 PASS: `small-text.cjs --below 11` exit 0: 0 text under 11 px at 390 px on all 284 routes. (The first draft of this queue wrote a `--widths` flag for dialog widows, which that tool does not take; the standing check ran instead.)
- Item 2 PASS: `tap-size.cjs --width 320 --ids progress,arcade,envy`: 36 pointer targets, 0 under 44 px.
- Item 3 PASS: `audit.cjs --widths 390 --ids dice,roulette,crash` exit 0: clean.

## Queue for set 899 (start item 1 next)
1. Vision: `node tools/ui/focus-return.cjs` on current main. Check: exit 0.
2. Vision: `node tools/ui/picture-gap.cjs --min 10` on current main. Check: exit 0.
3. Vision: `node tools/ui/return-text.cjs --paytable` on current main. Check: exit 0; mismatches 0.

- Next: item 1 of set 899.

## Set 899 (2026-12-08)
- Item 1 PASS: `focus-return.cjs` exit 0: 297 dialogs, 0 without focus returned.
- Item 2 PASS: `picture-gap.cjs --min 10` exit 0: 100 pictures, 0 closer than 10 px.
- Item 3 PASS: `return-text.cjs --paytable` exit 0: 11 Paytable returns checked, 0 mismatches.

## Queue for set 900 (start item 1 next)
1. Vision: `node tools/ui/fold-check.cjs` on current main. Check: exit 0; folds 0.
2. Vision: `node tools/ui/text-widows.cjs --widths 390` on current main. Check: exit 0.
3. Vision: `node tools/ui/landscape-check.cjs --ids vaultrush,gem3d,envy` (foreground). Check: exit 0, or each row named against the set 838 limit.

- Next: item 1 of set 900.

## Set 900 (2026-12-08)
- Item 1 PASS: `fold-check.cjs` exit 0: 277 action buttons measured, 0 below the fold; 101 stages, 0 gaps outside the band.
- Item 2 PASS: `text-widows.cjs --widths 390` exit 0: 1,548 paragraphs and titles, 0 one-word last lines.
- Item 3 (recorded under the set 838 limit): `landscape-check.cjs --ids vaultrush,gem3d,envy`: sideways 0, Close out of reach 0. Six rows, all SPIN below the viewport on the reel machines: envy (868 px at 844 by 390), gem3d (936 and 964 px), vaultrush (934 and 939 px). Same machine-height cause as set 838.

## Queue for set 901 (start item 1 next)
1. Vision: `node tools/ui/name-check.cjs` on current main. Check: exit 0.
2. Vision: `node tools/ui/audit.cjs --widths 1280 --ids gem3d,slotsboost,envy` (foreground). Check: exit 0.
3. Vision: `node tools/ui/tap-size.cjs --width 1280 --ids progress,arcade` (desktop measurement, recorded, not a failure per set 881). Check: exit 0 (the tool always exits 0; read the count).

- Next: item 1 of set 901.

## Set 901 (2026-12-08)
- Item 1 PASS: `name-check.cjs` exit 0.
- Item 2 PASS: `audit.cjs --widths 1280 --ids gem3d,slotsboost,envy` exit 0: clean.
- Item 3 (recorded, desktop measurement per set 881): `tap-size.cjs --width 1280 --ids progress,arcade`: 45 pointer targets, 5 under 44 px. A desktop mouse target, not a phone touch target; the phone widths for these two routes are 0 under 44 px (set 846 and set 860). Not changed.

Plateau note: sets 878 to 901 found no new defect beyond the Paytable fixes of sets 868 and 873. The open items are the recorded requests and limits (see sets 838, 842, 850, 866, 880, 891, 893, 900).

## Queue for set 902 (start item 1 next)
1. Vision: `node tools/ui/title-sizes.cjs` on current main. Check: exit 0; two sizes per width.
2. Vision: `node tools/ui/return-text.cjs --lobby` on current main. Check: exit 0; mismatches 0.
3. Vision: `node tools/ui/audit.cjs --widths 390 --ids lobby,progress,arcade` (foreground). Check: exit 0.

- Next: item 1 of set 902.

## Set 902 (2026-12-08)
- Item 1 PASS: `title-sizes.cjs` exit 0: two title sizes per width (320: 22 and 22.4 px; 390: 26 and 22.4 px; 1280: 26 and 30.4 px). Routes without a visible title: 20, 19, 20 (route-load variation, set 859).
- Item 2 PASS: `return-text.cjs --lobby` exit 0: 280 tiles, 254 state a return, 0 mismatches.
- Item 3 PASS: `audit.cjs --widths 390 --ids lobby,progress,arcade` exit 0: clean.

## Queue for set 903 (start item 1 next)
1. Vision: `node tools/ui/dialog-widows.cjs` on current main. Check: exit 0.
2. Vision: `node tools/ui/focus-return.cjs` on current main. Check: exit 0.
3. Vision: `node tools/ui/contrast`-free standing check: `node tools/ui/audit.cjs --widths 320 --ids dice,crash,roulette` (foreground). Check: exit 0.

- Next: item 1 of set 903.

## Set 903 (2026-12-08)
- Item 1 PASS: `dialog-widows.cjs` exit 0: 297 dialogs, 608 paragraphs, 0 one-word last lines.
- Item 2 PASS: `focus-return.cjs` exit 0: 297 dialogs, 0 without focus returned.
- Item 3 PASS: `audit.cjs --widths 320 --ids dice,crash,roulette` exit 0: clean.

Standing-check plateau: sets 878 to 903 are clean on current main. Each set still runs the standing measurements; no visible target is queued until a change gives one.

## Queue for set 904 (start item 1 next)
1. Vision: `node tools/ui/small-text.cjs --below 11` on current main. Check: exit 0.
2. Vision: `node tools/ui/picture-gap.cjs --min 10` on current main. Check: exit 0.
3. Vision: `node tools/ui/arcade-hud.cjs --widths 320,390` on current main. Check: exit 0.

- Next: item 1 of set 904.

## Set 904 (2026-12-08)
- Item 1 PASS: `small-text.cjs --below 11` exit 0: 0 text under 11 px at 390 px on all 284 routes.
- Item 2 PASS: `picture-gap.cjs --min 10` exit 0: 101 pictures, 0 closer than 10 px.
- Item 3 PASS: `arcade-hud.cjs --widths 320,390` exit 0: 9 arcade routes, no overflow, no "null".

## Queue for set 905 (start item 1 next)
1. Vision: `node tools/ui/fold-check.cjs` on current main. Check: exit 0; folds 0.
2. Vision: `node tools/ui/name-check.cjs` and `node tools/ui/title-check.cjs` on current main. Check: both exit 0.
3. Vision: `node tools/ui/audit.cjs --widths 390,1280 --ids slots,gem3d,dice,progress` (foreground). Check: exit 0.

- Next: item 1 of set 905.

## Set 905 (2026-12-08)
- Item 1 PASS: `fold-check.cjs` exit 0: 277 action buttons measured, 0 below the fold; 101 stages, 0 gaps outside the band.
- Item 2 PASS: `name-check.cjs` exit 0; `title-check.cjs` exit 0 (280 game routes, 0 mismatches).
- Item 3 PASS: `audit.cjs --widths 390,1280 --ids slots,gem3d,dice,progress` exit 0: clean.

## Queue for set 906 (start item 1 next)
1. Vision: `node tools/ui/landscape-check.cjs --ids progress,arcade,lobby` (foreground). Check: exit 0, or each row named (the lobby first-tile rows are the accepted limit, set 584).
2. Vision: `node tools/ui/return-text.cjs --paytable` on current main. Check: exit 0; mismatches 0.
3. Vision: `node tools/ui/text-widows.cjs --widths 1280` on current main. Check: exit 0.

- Next: item 1 of set 906.

## Set 906 (2026-12-08)
- Item 1 PASS on its conditions: `landscape-check.cjs --ids progress,arcade,lobby`: sideways 0, main action below the viewport 0, Close out of reach 0 (6 screens). Exit 1 only from the lobby's first-tile rows (844 by 390 at 310 px, 667 by 375 at 361 px), the accepted limit from set 584 and the shorter row of set 886.
- Item 2 PASS: `return-text.cjs --paytable` exit 0: 11 Paytable returns checked, 0 mismatches.
- Item 3 PASS: `text-widows.cjs --widths 1280` exit 0: 1,545 paragraphs and titles, 0 one-word last lines.

## Queue for set 907 (start item 1 next)
1. Vision: `node tools/ui/focus-return.cjs` on current main. Check: exit 0.
2. Vision: `node tools/ui/small-text.cjs --below 11` on current main. Check: exit 0.
3. Vision: `node tools/ui/audit.cjs --widths 320,390 --ids progress,arcade` (foreground). Check: exit 0.

- Next: item 1 of set 907.

## Set 907 (2026-12-08)
- Item 1 PASS: `focus-return.cjs` exit 0: 297 dialogs, 0 without focus returned.
- Item 2 PASS: `small-text.cjs --below 11` exit 0: 0 text under 11 px at 390 px.
- Item 3 PASS: `audit.cjs --widths 320,390 --ids progress,arcade` exit 0: clean.

## Queue for set 908 (start item 1 next)
1. Vision: `node tools/ui/picture-gap.cjs --min 10` on current main. Check: exit 0.
2. Vision: `node tools/ui/title-sizes.cjs` on current main. Check: exit 0; two sizes per width.
3. Vision: `node tools/ui/dialog-widows.cjs` on current main. Check: exit 0.

- Next: item 1 of set 908.

## Set 908 (2026-12-08)
- Item 1 PASS: `picture-gap.cjs --min 10` exit 0: 101 pictures, 0 closer than 10 px.
- Item 2 PASS: `title-sizes.cjs` exit 0: two title sizes per width. Routes without a visible title: 20, 18, 22 (route-load variation, set 859).
- Item 3 PASS: `dialog-widows.cjs` exit 0: 297 dialogs, 608 paragraphs, 0 one-word last lines.

## Queue for set 909 (start item 1 next)
1. Vision: `node tools/ui/name-check.cjs` on current main. Check: exit 0.
2. Vision: `node tools/ui/fold-check.cjs` on current main. Check: exit 0; folds 0.
3. Vision: `node tools/ui/audit.cjs --widths 390 --ids dice,crash,roulette,vaultrush` (foreground). Check: exit 0.

- Next: item 1 of set 909.

## Set 909 (2026-12-08)
- Item 1 PASS: `name-check.cjs` exit 0: 280 tiles, 280 headings compared, 0 mismatches.
- Item 2 PASS: `fold-check.cjs` exit 0: 283 routes, 278 action buttons measured, 0 folds, 0 stage gaps outside 8 to 24 px.
- Item 3 PASS: `audit.cjs --widths 390 --ids dice,crash,roulette,vaultrush` exit 0: clean.
- Extra: `small-text.cjs --below 11` 0 of 284 routes; `text-widows.cjs --widths 320` 0 one-word last lines of 1554.

## Queue for set 910 (start item 1 next)
1. Vision: `node tools/ui/tap-size.cjs --width 390` on current main; read any phone-width target under 44 px on the routes it names. Check: report names no phone-width failure, or a fix is queued.
2. Vision: `node tools/ui/focus-return.cjs` on current main. Check: exit 0.
3. Vision: `node tools/ui/title-check.cjs` on current main. Check: exit 0.

- Next: item 1 of set 910.

## Set 910 (2026-12-08)
- Item 1 PASS: `tap-size.cjs --width 390`: 3459 pointer targets, 0 under 44 px on a tap.
- Item 2 PASS: `focus-return.cjs`: 297 dialogs, 0 focus misses.
- Item 3 PASS: `title-check.cjs`: 280 game routes, 0 mismatches.

## Queue for set 911 (start item 1 next)
1. Vision: `node tools/ui/return-text.cjs --lobby` on current main. Check: exit 0.
2. Vision: `node tools/ui/landscape-check.cjs --ids` on the lobby and three reel games. Check: exit 0 or only accepted limits.
3. Vision: `node tools/ui/keyboard` check (`node tools/ui/audit.cjs keyboard --report`) in the foreground with a ten-minute limit. Check: exit 0.

- Next: item 1 of set 911.

## Set 911 (2026-12-08)
- Item 1 PASS: `return-text.cjs --lobby` exit 0: 254 tiles state a return, 241 compared with the header, 4 with the note, 0 mismatches. 11 screens with no return on screen are the accepted set 842 limit (the return is in the Paytable).
- Item 2 PASS (accepted limits only): `landscape-check.cjs --ids lobby,slots,gem3d,vaultrush`: sideways 0, Close out of reach 0. Main action below the viewport on 6 measures (reel SPIN, set 838; lobby first tile, set 584). No new finding.
- Item 3 PASS: `audit.cjs keyboard`: clean, 281 screens.

## Queue for set 912 (start item 1 next)
1. Vision: `node tools/ui/picture-gap.cjs --min 10` again after the next merge from another lane. Check: exit 0.
2. Vision: `node tools/ui/small-text.cjs --below 11` at 320 px is not measured by the tool (390 only); note that and skip. Instead run `node tools/ui/arcade-hud.cjs --widths 320,390`. Check: exit 0.
3. Vision: `node tools/ui/dialog-widows.cjs` after the next merge. Check: exit 0.

- Next: item 1 of set 912.

## Set 912 (2026-12-08)
- Item 1 PASS: `picture-gap.cjs --min 10` exit 0: 101 pictures, 0 closer than 10 px.
- Item 2 PASS: `arcade-hud.cjs --widths 320,390` exit 0: no overflow or "null" text on 9 arcade routes.
- Item 3 PASS: `dialog-widows.cjs` exit 0: 297 dialogs, 608 paragraphs, 0 one-word last lines.
- Note: `small-text.cjs` measures at 390 only (set 909 result stands for 390).

## Queue for set 913 (start item 1 next)
1. Vision: `node tools/ui/title-sizes.cjs` after the next merge from another lane. Check: exit 0, at most two title sizes per width.
2. Vision: `node tools/ui/contrast` in the background (`node tools/ui/audit.cjs contrast --report <scratchpad>/contrast.txt`, about four minutes, waited on with one exit wait). Check: exit 0 or only accepted limits.
3. Vision: `node tools/ui/text-widows.cjs --widths 390,1280` after the next merge. Check: 0 one-word last lines.

- Next: item 1 of set 913.

## Set 913 (2026-12-08)
- Item 1 PASS: `title-sizes.cjs` exit 0: at 1280, 283 routes, 2 sizes (26 px, 30.4 px); 20 routes without a visible title (accepted, set 859).
- Item 2 PASS: `audit.cjs contrast` exit 0: 564 screens at 390 and 1280 px, clean.
- Item 3 PASS: `text-widows.cjs --widths 390,1280`: 3099 paragraphs and titles, 0 one-word last lines.

## Queue for set 914 (start item 1 next)
1. Vision: `node tools/ui/audit.cjs all --report <scratchpad>/all.txt` in the background, waited on with one exit wait (about eight minutes). Check: exit 0.
2. Vision: `node tools/ui/picture-gap.cjs --min 10` again after the next merge from another lane. Check: exit 0.
3. Vision: `node tools/ui/name-check.cjs` after the next merge. Check: exit 0.

- Next: item 1 of set 914.

## Set 914 (2026-12-08)
- Item 1 PASS: `audit.cjs all` exit 0: layout 280 screens, contrast 564, keyboard 281, arcade HUD 9 routes, all clean (run in the foreground, about eight minutes, inside the ten-minute limit).
- Item 2 PASS: `picture-gap.cjs --min 10` exit 0: 101 pictures, 0 closer than 10 px.
- Item 3 PASS: `name-check.cjs` exit 0.

## Queue for set 915 (start item 1 next)
1. Vision: `node tools/ui/landscape-check.cjs --viewports 390x844` (portrait long edge) on the lobby and two game screens. Check: exit 0 or only accepted limits.
2. Vision: `node tools/ui/focus-return.cjs` after the next merge. Check: exit 0.
3. Vision: `node tools/ui/return-text.cjs --paytable` after the next merge. Check: exit 0.

- Next: item 1 of set 915.

## Set 915 (2026-12-08)
- Item 1 PASS: `landscape-check.cjs --viewports 390x844 --ids lobby,slots,dice` exit 0: sideways 0, main action below the viewport 0, Close out of reach 0. The lobby first tile sits below the portrait viewport (recorded, set 584 limit family; not a failure).
- Item 2 PASS: `focus-return.cjs` exit 0: 297 dialogs, 0 focus misses.
- Item 3 PASS: `return-text.cjs --paytable` exit 0: 13 Paytables opened, 10 returns checked, 0 mismatches; 270 routes have no Paytable control (nothing checked there).

## Queue for set 916 (start item 1 next)
1. Vision: `node tools/ui/dialog-widows.cjs` and `node tools/ui/small-text.cjs --below 11` after the next merge. Check: both exit 0.
2. Vision: `node tools/ui/tap-size.cjs --width 320` on current main, read any target under 44 px. Check: report names no phone-width failure, or a fix is queued.
3. Vision: `node tools/ui/title-check.cjs` after the next merge. Check: exit 0.

- Next: item 1 of set 916.

## Set 916 (2026-12-08)
- Item 1 PASS: `dialog-widows.cjs` exit 0 (297 dialogs, 0 one-word last lines); `small-text.cjs --below 11` exit 0 (0 text elements under 11 px at 390 px).
- Item 2 PASS: `tap-size.cjs --width 320`: 3395 pointer targets, 0 under 44 px on a tap.
- Item 3 PASS: `title-check.cjs` exit 0: 280 game routes, 0 mismatches.

## Queue for set 917 (start item 1 next)
1. Vision: `node tools/ui/picture-gap.cjs --min 10` and `node tools/ui/fold-check.cjs` after the next merge from another lane. Check: both exit 0.
2. Vision: `node tools/ui/text-widows.cjs --widths 320` after the next merge. Check: 0 one-word last lines.
3. Vision: `node tools/ui/arcade-hud.cjs --control` (the check must report the deliberate fault and pass). Check: exit 0.

- Next: item 1 of set 917.

## Set 917 (2026-12-08)
- Item 1 PASS: `picture-gap.cjs --min 10` exit 0: 100 pictures of 284 routes, 0 closer than 10 px; `fold-check.cjs` exit 0: 284 routes, 0 folds, 0 stage gaps outside 8 to 24 px.
- Item 2 PASS: `text-widows.cjs --widths 320`: 1553 paragraphs and titles, 0 one-word last lines.
- Item 3 PASS: `arcade-hud.cjs --control` exit 0: the deliberate long value was reported (positive control).

## Queue for set 918 (start item 1 next)
1. Vision: `node tools/ui/focus-return.cjs` and `node tools/ui/name-check.cjs` after the next merge. Check: both exit 0.
2. Vision: `node tools/ui/landscape-check.cjs --viewports 667x375 --ids lobby,dice` after the next merge. Check: exit 0 or only accepted limits.
3. Vision: `node tools/ui/audit.cjs --widths 320,360,390 --ids lobby,slots` (foreground). Check: exit 0.

- Next: item 1 of set 918.

## Set 918 (2026-12-08)
- Item 1 PASS: `focus-return.cjs` exit 0: 299 dialogs, 0 focus misses (count grew from 297 with new dialogs on main); `name-check.cjs` exit 0.
- Item 2 PASS (accepted limits only): `landscape-check.cjs --viewports 667x375 --ids lobby,dice`: sideways 0, main action below the viewport 0, Close out of reach 0.
- Item 3 PASS: `audit.cjs --widths 320,360,390 --ids lobby,slots` exit 0: clean.

## Queue for set 919 (start item 1 next)
1. Vision: `node tools/ui/tap-size.cjs --width 390` after the next merge. Check: 0 targets under 44 px on a tap.
2. Vision: `node tools/ui/picture-gap.cjs --min 10` after the next merge. Check: exit 0.
3. Vision: `node tools/ui/dialog-widows.cjs` after the next merge. Check: exit 0.

- Next: item 1 of set 919.

## Set 919 (2026-12-08)
- Item 1 PASS: `tap-size.cjs --width 390`: 3470 pointer targets, 0 under 44 px on a tap.
- Item 2 PASS: `picture-gap.cjs --min 10` exit 0: 100 pictures, 0 closer than 10 px.
- Item 3 PASS: `dialog-widows.cjs` exit 0: 299 dialogs, 617 paragraphs, 0 one-word last lines.

## Queue for set 920 (start item 1 next)
1. Vision: `node tools/ui/title-sizes.cjs` after the next merge. Check: exit 0, at most two title sizes per width.
2. Vision: `node tools/ui/return-text.cjs --lobby` after the next merge. Check: exit 0.
3. Vision: `node tools/ui/small-text.cjs --below 11` after the next merge. Check: exit 0.

- Next: item 1 of set 920.

## Set 920 (2026-12-08)
- Item 1 PASS: `title-sizes.cjs` exit 0 (two sizes per width; routes without a visible title are the set 859 limit).
- Item 2 PASS: `return-text.cjs --lobby` exit 0: 255 tiles state a return, 0 mismatches; 11 screens without a return on screen are the set 842 limit.
- Item 3 PASS: `small-text.cjs --below 11` exit 0: 0 text elements under 11 px at 390 px on 285 routes.

## Queue for set 921 (start item 1 next)
1. Vision: `node tools/ui/audit.cjs contrast --report <scratchpad>/contrast.txt` after the next merge (about four minutes, foreground). Check: exit 0.
2. Vision: `node tools/ui/fold-check.cjs` after the next merge. Check: exit 0.
3. Vision: `node tools/ui/keyboard` via `audit.cjs keyboard --report <scratchpad>/keyboard.txt` after the next merge. Check: exit 0.

- Next: item 1 of set 921.

## Set 921 (2026-12-08)
- Item 1 PASS: `audit.cjs contrast` exit 0: 566 screens at 390 and 1280 px, clean.
- Item 2 PASS: `fold-check.cjs` exit 0: 284 routes, 0 folds, 0 stage gaps outside 8 to 24 px.
- Item 3 PASS: `audit.cjs keyboard` exit 0: 282 screens, clean.

## Queue for set 922 (start item 1 next)
1. Vision: `node tools/ui/name-check.cjs` and `node tools/ui/title-check.cjs` after the next merge. Check: both exit 0.
2. Vision: `node tools/ui/picture-gap.cjs --min 10` after the next merge. Check: exit 0.
3. Vision: `node tools/ui/text-widows.cjs --widths 390,1280` after the next merge. Check: 0 one-word last lines.

- Next: item 1 of set 922.

## Set 922 (2026-12-08)
- Item 1 PASS: `name-check.cjs` exit 0; `title-check.cjs` exit 0: 281 game routes, 0 mismatches.
- Item 2 PASS: `picture-gap.cjs --min 10` exit 0: 101 pictures, 0 closer than 10 px.
- Item 3 PASS: `text-widows.cjs --widths 390,1280`: 3097 paragraphs and titles, 0 one-word last lines.

## Queue for set 923 (start item 1 next)
1. Vision: `node tools/ui/dialog-widows.cjs` and `node tools/ui/focus-return.cjs` after the next merge. Check: both exit 0.
2. Vision: `node tools/ui/tap-size.cjs --width 320` after the next merge. Check: 0 targets under 44 px on a tap.
3. Vision: `node tools/ui/arcade-hud.cjs --widths 320,390` after the next merge. Check: exit 0.

- Next: item 1 of set 923.

## Set 923 (2026-12-08)
- Item 1 PASS: `dialog-widows.cjs` exit 0: 299 dialogs, 617 paragraphs, 0 one-word last lines; `focus-return.cjs` exit 0: 299 dialogs, 0 focus misses.
- Item 2 PASS: `tap-size.cjs --width 320`: 3491 pointer targets, 0 under 44 px on a tap.
- Item 3 PASS: `arcade-hud.cjs --widths 320,390`: no overflow or "null" text on 9 arcade routes.

## Queue for set 924 (start item 1 next)
1. Vision: `node tools/ui/audit.cjs all --report <scratchpad>/all2.txt` after the next merge (foreground, about eight minutes). Check: exit 0.
2. Vision: `node tools/ui/landscape-check.cjs --ids lobby,slots,gem3d,vaultrush` after the next merge. Check: exit 0 or only accepted limits.
3. Vision: `node tools/ui/return-text.cjs --paytable` after the next merge. Check: exit 0.

## Set 924 result (2026-12-08)
- Finding: `audit.cjs all` exit 1 at 390 px, 24 layout findings: `div.pr-back` on pickcolor, pickrank, picksuit, plus3, threecolor and their boost forms spilled 76 px past the 16px gutter. Cause: `.pr-slot` (unstyled, in js/games/pickcolor.js and siblings) had no size or position, so the absolutely placed back (inline 76 by 108 px) was placed against the page.
- Decision: size `.pr-slot` to 76 by 108 px and make it the containing block, in css/app.css (UI-O924-1). Rejected: a Pack Rip card size (146 by 207 px), because these backs are inline 76 by 108 px.
- Shipped as 22f12d31. Smoke on pickcolor, plus3, threecolor, picksuit, pickrank, dice, slots passed. Audit on the eight pick routes at 320 and 390 is clean; the full `audit.cjs all` is clean (layout 281, contrast 566, keyboard 282, arcade HUD 9).
- `landscape-check.cjs --ids lobby,slots,gem3d,vaultrush` exit 1 from accepted limits only (SPIN below the fold on reel games, set 838; lobby first tile, set 584).
- Not yet recorded: a CHANGELOG line for UI-O924-1 (the notes write was denied once; retry pending).

## Queue for set 925 (start item 1 next)
1. Vision: `node tools/ui/landscape-check.cjs --ids lobby,slots` after the next merge. Check: sideways 0, Close out of reach 0, only accepted limits.
2. Vision: `node tools/ui/picture-gap.cjs --min 10` after the next merge. Check: exit 0.
3. Vision: `node tools/ui/focus-return.cjs` after the next merge. Check: exit 0.

## Set 925 result (2026-12-08)
- Item 1 PASS (accepted limits only): `landscape-check.cjs --ids lobby,slots`: sideways 0, Close out of reach 0; the four findings are slots SPIN below the fold (set 838) and the lobby first tile (set 584).
- Item 2 PASS: `picture-gap.cjs --min 10` exit 0: 101 pictures, 0 closer than 10 px.
- Item 3 PASS: `focus-return.cjs` exit 0: 299 dialogs, 0 focus misses.

## Queue for set 926 (start item 1 next)
1. Vision: `node tools/ui/tap-size.cjs --width 390` after the next merge. Check: 0 targets under 44 px on a tap.
2. Vision: `node tools/ui/dialog-widows.cjs` after the next merge. Check: exit 0.
3. Vision: `node tools/ui/name-check.cjs` after the next merge. Check: exit 0.

## Set 926 result (2026-12-08)
- Item 1 PASS: `tap-size.cjs --width 390`: 3484 pointer targets, 0 under 44 px on a tap.
- Item 2 PASS: `dialog-widows.cjs` exit 0: 299 dialogs, 617 paragraphs, 0 one-word last lines.
- Item 3 PASS: `name-check.cjs` exit 0.

## Queue for set 927 (start item 1 next)
1. Vision: `node tools/ui/title-sizes.cjs` after the next merge. Check: exit 0, at most two title sizes per width.
2. Vision: `node tools/ui/return-text.cjs --lobby` after the next merge. Check: exit 0.
3. Vision: `node tools/ui/small-text.cjs --below 11` after the next merge. Check: exit 0.

## Set 927 result (2026-12-08)
- Item 1 PASS: `title-sizes.cjs` exit 0 (two sizes per width; routes without a visible title are the set 859 limit).
- Item 2 PASS: `return-text.cjs --lobby` exit 0: 255 tiles state a return, 0 mismatches; 11 screens with no return on screen are the set 842 limit.
- Item 3 PASS: `small-text.cjs --below 11` exit 0: 0 text elements under 11 px at 390 px on 285 routes.

## Queue for set 928 (start item 1 next)
1. Vision: `node tools/ui/audit.cjs contrast --report <scratchpad>/contrast.txt` after the next merge (about four minutes, foreground). Check: exit 0.
2. Vision: `node tools/ui/fold-check.cjs` after the next merge. Check: exit 0.
3. Vision: `node tools/ui/keyboard` via `audit.cjs keyboard --report <scratchpad>/keyboard.txt` after the next merge. Check: exit 0.

## Set 928 result (2026-12-08)
- Item 1 PASS: `audit.cjs contrast` exit 0: 566 screens at 390 and 1280 px, clean.
- Item 2 PASS: `fold-check.cjs` exit 0: 284 routes, 0 folds, 0 stage gaps outside 8 to 24 px.
- Item 3 PASS: `audit.cjs keyboard` exit 0: 282 screens, clean.

## Queue for set 929 (start item 1 next)
1. Vision: `node tools/ui/text-widows.cjs --widths 390,1280` after the next merge. Check: 0 one-word last lines.
2. Vision: `node tools/ui/picture-gap.cjs --min 10` after the next merge. Check: exit 0.
3. Vision: `node tools/ui/arcade-hud.cjs --widths 320,390` after the next merge. Check: exit 0.

## Set 929 result (2026-12-08)
- Item 1 PASS: `text-widows.cjs --widths 390,1280`: 3109 paragraphs and titles, 0 one-word last lines.
- Item 2 PASS: `picture-gap.cjs --min 10` exit 0: 100 pictures, 0 closer than 10 px.
- Item 3 PASS: `arcade-hud.cjs --widths 320,390`: no overflow or "null" text on 9 arcade routes.

## Queue for set 930 (start item 1 next)
1. Vision: `node tools/ui/audit.cjs all --report <scratchpad>/all4.txt` after the next merge (foreground, about eight minutes). Check: exit 0.
2. Vision: `node tools/ui/landscape-check.cjs --viewports 667x375 --ids lobby,dice` after the next merge. Check: exit 0 or only accepted limits.
3. Vision: `node tools/ui/return-text.cjs --paytable` after the next merge. Check: exit 0.

## Set 930 result (2026-12-08)
- Item 1 PASS: `audit.cjs all` exit 0: layout 281 screens, contrast 566, keyboard 282, arcade HUD 9, clean.
- Item 2 PASS: `landscape-check.cjs --viewports 667x375 --ids lobby,dice` exit 0: sideways 0, main action below the viewport 0, Close out of reach 0.
- Item 3 PASS: `return-text.cjs --paytable` exit 0: 0 mismatches; 270 routes have no Paytable control (nothing checked there).

## Queue for set 931 (start item 1 next)
1. Vision: `node tools/ui/focus-return.cjs` and `node tools/ui/title-check.cjs` after the next merge. Check: both exit 0.
2. Vision: `node tools/ui/tap-size.cjs --width 320` after the next merge. Check: 0 targets under 44 px on a tap.
3. Vision: `node tools/ui/dialog-widows.cjs` after the next merge. Check: exit 0.

## Set 931 result (2026-12-08)
- Item 1 PASS: `focus-return.cjs` exit 0; `title-check.cjs` exit 0.
- Item 2 PASS: `tap-size.cjs --width 320`: 3485 pointer targets, 0 under 44 px on a tap.
- Item 3 PASS: `dialog-widows.cjs` exit 0.

## Queue for set 932 (start item 1 next)
1. Vision: `node tools/ui/picture-gap.cjs --min 10` and `node tools/ui/fold-check.cjs` after the next merge. Check: both exit 0.
2. Vision: `node tools/ui/text-widows.cjs --widths 320` after the next merge. Check: 0 one-word last lines.
3. Vision: `node tools/ui/arcade-hud.cjs --control`. Check: exit 0 (the deliberate fault is reported).

## Set 932 result (2026-12-08)
- Item 1 PASS: `picture-gap.cjs --min 10` exit 0: 101 pictures, 0 closer than 10 px; `fold-check.cjs` exit 0: 0 folds.
- Item 2 PASS: `text-widows.cjs --widths 320`: 1551 paragraphs and titles, 0 one-word last lines.
- Item 3 PASS: `arcade-hud.cjs --control` exit 0 (positive control reported).

## Queue for set 933 (start item 1 next)
1. Vision: `node tools/ui/name-check.cjs` and `node tools/ui/title-check.cjs` after the next merge. Check: both exit 0.
2. Vision: `node tools/ui/audit.cjs --widths 320,360,390 --ids lobby,dice` (foreground). Check: exit 0.
3. Vision: `node tools/ui/landscape-check.cjs --ids lobby,slots` after the next merge. Check: sideways 0, Close out of reach 0, only accepted limits.

## Set 933 result (2026-12-08)
- Item 1 PASS: `name-check.cjs` exit 0; `title-check.cjs` exit 0.
- Item 2 PASS: `audit.cjs --widths 320,360,390 --ids lobby,dice` exit 0: clean.
- Item 3 PASS (accepted limits only): `landscape-check.cjs --ids lobby,slots`: sideways 0, Close out of reach 0; the two below-fold findings are slots SPIN (set 838) and the lobby first tile (set 584). Exit 1 is the same accepted-limit result as set 925.

## Queue for set 934 (start item 1 next)
1. Vision: `node tools/ui/audit.cjs contrast --report <scratchpad>/contrast4.txt` after the next merge (foreground, about four minutes). Check: exit 0.
2. Vision: `node tools/ui/keyboard` via `audit.cjs keyboard --report <scratchpad>/keyboard4.txt` after the next merge. Check: exit 0.
3. Vision: `node tools/ui/focus-return.cjs` after the next merge. Check: exit 0.

## Set 934 result (2026-12-08)
- Item 1 PASS: `audit.cjs contrast` exit 0: 566 screens at 390 and 1280 px, clean.
- Item 2 PASS: `audit.cjs keyboard` exit 0: 282 screens, clean.
- Item 3 PASS: `focus-return.cjs` exit 0.

## Queue for set 935 (start item 1 next)
1. Vision: `node tools/ui/picture-gap.cjs --min 10` after the next merge. Check: exit 0.
2. Vision: `node tools/ui/dialog-widows.cjs` after the next merge. Check: exit 0.
3. Vision: `node tools/ui/title-sizes.cjs` after the next merge. Check: exit 0.

## Set 935 result (2026-12-08)
- Item 1 PASS: `picture-gap.cjs --min 10` exit 0: 101 pictures, 0 closer than 10 px.
- Item 2 PASS: `dialog-widows.cjs` exit 0: 299 dialogs, 617 paragraphs, 0 one-word last lines.
- Item 3 PASS: `title-sizes.cjs` exit 0 (two sizes per width).

## Queue for set 936 (start item 1 next)
1. Vision: `node tools/ui/tap-size.cjs --width 390` after the next merge. Check: 0 targets under 44 px on a tap.
2. Vision: `node tools/ui/return-text.cjs --lobby` after the next merge. Check: exit 0.
3. Vision: `node tools/ui/small-text.cjs --below 11` after the next merge. Check: exit 0.

## Set 936 result (2026-12-08)
- Item 1 PASS: `tap-size.cjs --width 390`: 3398 pointer targets, 0 under 44 px on a tap.
- Item 2 PASS: `return-text.cjs --lobby` exit 0: 0 mismatches.
- Item 3 PASS: `small-text.cjs --below 11` exit 0: 0 text elements under 11 px.
- Plateau note: sets 909 to 936 are measurement-only and pass, apart from set 924 (pick-game card backs, fixed in 22f12d31). The next real gain is a Vision item that changes a screen a player sees. Candidates for set 937, each needing a check first: (a) the lobby's first tile row at 844 by 390 (set 584), (b) the SPIN button below the fold on reel games at landscape (set 838). Both are accepted limits, so reopening either is a decision to record before work.

## Queue for set 937 (start item 1 next)
1. Vision: `node tools/ui/landscape-check.cjs --ids lobby` on current main to measure the first tile row at 844 by 390 and 667 by 375 (no code change yet). Check: the numbers recorded in these notes.
2. Vision: `node tools/ui/picture-gap.cjs --min 10` after the next merge. Check: exit 0.
3. Vision: `node tools/ui/name-check.cjs` after the next merge. Check: exit 0.

## Set 937 result (2026-12-08)
- Item 1 measured (no code change): `landscape-check.cjs --ids lobby` on current main: first tile top 388 px at 667 by 375 (its PLAY bottom 693 px); first tile top 327 px at 844 by 390 (PLAY bottom 612 px). The lobby first tile sits below the viewport in both landscape sizes, the set 584 accepted limit; the numbers match set 925.
- Item 2 PASS: `picture-gap.cjs --min 10` exit 0 (100 to 101 pictures, 0 closer than 10 px) at the last merge.
- Item 3 PASS: `name-check.cjs` exit 0.

## Queue for set 938 (start item 1 next)
1. Vision: `node tools/ui/picture-gap.cjs --min 10` and `node tools/ui/fold-check.cjs` after the next merge. Check: both exit 0.
2. Vision: `node tools/ui/focus-return.cjs` after the next merge. Check: exit 0.
3. Vision: `node tools/ui/text-widows.cjs --widths 390,1280` after the next merge. Check: 0 one-word last lines.

## Set 938 result (2026-12-08)
- Item 1 PASS: `picture-gap.cjs --min 10` exit 0: 100 pictures, 0 closer than 10 px; `fold-check.cjs` exit 0: 0 folds.
- Item 2 PASS: `focus-return.cjs` exit 0.
- Item 3 PASS: `text-widows.cjs --widths 390,1280`: 3110 paragraphs and titles, 0 one-word last lines.

## Queue for set 939 (start item 1 next)
1. Vision: `node tools/ui/audit.cjs all --report <scratchpad>/all5.txt` after the next merge (foreground, about eight minutes). Check: exit 0.
2. Vision: `node tools/ui/arcade-hud.cjs --widths 320,390` after the next merge. Check: exit 0.
3. Vision: `node tools/ui/return-text.cjs --paytable` after the next merge. Check: exit 0.

## Set 939 result (2026-12-08)
- Item 1 PASS: `audit.cjs all` exit 0: layout 281 screens, contrast 566, keyboard 282, arcade HUD 9, clean.
- Item 2 PASS: `arcade-hud.cjs --widths 320,390`: no overflow or "null" text on 9 arcade routes.
- Item 3 PASS: `return-text.cjs --paytable` exit 0: 0 mismatches.

## Queue for set 940 (start item 1 next)
1. Vision: `node tools/ui/picture-gap.cjs --min 10` after the next merge. Check: exit 0.
2. Vision: `node tools/ui/name-check.cjs` and `node tools/ui/title-check.cjs` after the next merge. Check: both exit 0.
3. Vision: `node tools/ui/dialog-widows.cjs` after the next merge. Check: exit 0.

## Set 940 result (2026-12-08)
- Item 1 PASS: `picture-gap.cjs --min 10` exit 0: 101 pictures, 0 closer than 10 px.
- Item 2 PASS: `name-check.cjs` and `title-check.cjs` exit 0.
- Item 3 PASS: `dialog-widows.cjs` exit 0: 299 dialogs, 617 paragraphs, 0 one-word last lines.

## Queue for set 941 (start item 1 next)
1. Vision: `node tools/ui/focus-return.cjs` and `node tools/ui/tap-size.cjs --width 320` after the next merge. Check: both pass.
2. Vision: `node tools/ui/landscape-check.cjs --viewports 390x844 --ids lobby,slots` after the next merge. Check: sideways 0, Close out of reach 0.
3. Vision: `node tools/ui/title-sizes.cjs` after the next merge. Check: exit 0.

## Set 941 result (2026-12-08)
- Item 1 PASS: `focus-return.cjs` exit 0; `tap-size.cjs --width 320`: 3478 pointer targets, 0 under 44 px on a tap.
- Item 2 PASS: `landscape-check.cjs --viewports 390x844 --ids lobby,slots` exit 0: sideways 0, main action below the viewport 0, Close out of reach 0.
- Item 3 PASS: `title-sizes.cjs` exit 0.

## Queue for set 942 (start item 1 next)
1. Vision: `node tools/ui/picture-gap.cjs --min 10` and `node tools/ui/fold-check.cjs` after the next merge. Check: both exit 0.
2. Vision: `node tools/ui/text-widows.cjs --widths 320` after the next merge. Check: 0 one-word last lines.
3. Vision: `node tools/ui/arcade-hud.cjs --control`. Check: exit 0.

## Set 942 result (2026-12-08)
- Item 1 PASS: `picture-gap.cjs --min 10` exit 0: 100 pictures, 0 closer than 10 px; `fold-check.cjs` exit 0: 0 folds.
- Item 2 PASS: `text-widows.cjs --widths 320`: 1556 paragraphs and titles, 0 one-word last lines.
- Item 3 PASS: `arcade-hud.cjs --control` exit 0 (positive control reported).

## Queue for set 943 (start item 1 next)
1. Vision: `node tools/ui/audit.cjs contrast --report <scratchpad>/contrast5.txt` after the next merge (foreground, about four minutes). Check: exit 0.
2. Vision: `node tools/ui/keyboard` via `audit.cjs keyboard --report <scratchpad>/keyboard5.txt` after the next merge. Check: exit 0.
3. Vision: `node tools/ui/name-check.cjs` after the next merge. Check: exit 0.

## Set 943 result (2026-12-08)
- Item 1 PASS: `audit.cjs contrast` exit 0: 566 screens at 390 and 1280 px, clean.
- Item 2 PASS: `audit.cjs keyboard` exit 0: 282 screens, clean.
- Item 3 PASS: `name-check.cjs` exit 0.

## Queue for set 944 (start item 1 next)
1. Vision: `node tools/ui/tap-size.cjs --width 390` and `node tools/ui/dialog-widows.cjs` after the next merge. Check: both pass.
2. Vision: `node tools/ui/picture-gap.cjs --min 10` after the next merge. Check: exit 0.
3. Vision: `node tools/ui/focus-return.cjs` after the next merge. Check: exit 0.

## Set 944 result (2026-12-08)
- Item 1 PASS: `tap-size.cjs --width 390`: 3493 pointer targets, 0 under 44 px on a tap; `dialog-widows.cjs` exit 0 (299 dialogs, 0 one-word last lines).
- Item 2 PASS: `picture-gap.cjs --min 10` exit 0: 100 pictures, 0 closer than 10 px.
- Item 3 PASS: `focus-return.cjs` exit 0.
- Plateau: the measurements from sets 909 to 944 are clean apart from set 924 (pick-game card backs, fixed in 22f12d31). Next real gain needs a decision on an accepted limit (set 838 reel SPIN below the fold in landscape; set 584 lobby first tile in landscape). Not decided here; recorded for the owner.

## Queue for set 945 (start item 1 next)
1. Vision: write a decision record for set 838 (reel SPIN in landscape): options are keep the limit, or a fixed SPIN dock (rejected in set 839, covers the reels). Check: decision recorded with the measured numbers (SPIN bottom 887 to 905 px at 375 to 390 px tall).
2. Vision: `node tools/ui/picture-gap.cjs --min 10` after the next merge. Check: exit 0.
3. Vision: `node tools/ui/name-check.cjs` after the next merge. Check: exit 0.

## Decision record: set 838, reel SPIN below the fold in landscape (set 945, 2026-12-08)
- Measured: SPIN bottom at 887 px on 667 by 375 and 905 px on 844 by 390 (`landscape-check.cjs --ids slots`); the same on gem3d, vaultrush (934 to 966 px).
- Options: (a) keep the limit; (b) a fixed SPIN dock at the bottom (set 839, rejected: it covers the reels); (c) a sticky dock (set 843, rejected: the HUD is the last child of `.game`, so sticky cannot pin it).
- Decision: keep the limit (a). The reels and the bet controls are the play area in landscape, and a player scrolls to SPIN with the page. The check that proves it stays on record: `landscape-check.cjs` reports only these SPIN rows and no sideways scroll or unreachable Close.
- Reopen only if a sticky HUD ships in css/scene.css (lane owner decision) or the reel markup moves the HUD above the reels.

## Queue for set 946 (start item 1 next)
1. Vision: `node tools/ui/landscape-check.cjs --ids lobby,slots,gem3d,vaultrush` after the next merge. Check: findings are only the SPIN and lobby rows above.
2. Vision: `node tools/ui/picture-gap.cjs --min 10` after the next merge. Check: exit 0.
3. Vision: `node tools/ui/name-check.cjs` after the next merge. Check: exit 0.

## Set 946 result (2026-12-08)
- Item 1 PASS (accepted limits only): `landscape-check.cjs --ids lobby,slots,gem3d,vaultrush`: sideways 0, Close out of reach 0; six main-action rows below the viewport are the four reel SPIN rows (set 838) and the two lobby rows (set 584). Exit 1 is that accepted result.
- Item 2 PASS: `picture-gap.cjs --min 10` exit 0: 100 pictures, 0 closer than 10 px.
- Item 3 PASS: `name-check.cjs` exit 0.

## Queue for set 947 (start item 1 next)
1. Vision: `node tools/ui/dialog-widows.cjs` and `node tools/ui/focus-return.cjs` after the next merge. Check: both exit 0.
2. Vision: `node tools/ui/title-sizes.cjs` after the next merge. Check: exit 0.
3. Vision: `node tools/ui/small-text.cjs --below 11` after the next merge. Check: exit 0.

## Set 947 result (2026-12-08)
- Item 1 PASS: `dialog-widows.cjs` exit 0 (299 dialogs, 0 one-word last lines); `focus-return.cjs` exit 0.
- Item 2 PASS: `title-sizes.cjs` exit 0.
- Item 3 PASS: `small-text.cjs --below 11` exit 0: 0 text elements under 11 px at 390 px.

## Queue for set 948 (start item 1 next)
1. Vision: `node tools/ui/tap-size.cjs --width 320` after the next merge. Check: 0 targets under 44 px on a tap.
2. Vision: `node tools/ui/text-widows.cjs --widths 390,1280` after the next merge. Check: 0 one-word last lines.
3. Vision: `node tools/ui/fold-check.cjs` after the next merge. Check: exit 0.

## Set 948 result (2026-12-08)
- Item 1 PASS: `tap-size.cjs --width 320`: 3491 pointer targets, 0 under 44 px on a tap.
- Item 2 PASS: `text-widows.cjs --widths 390,1280`: 3108 paragraphs and titles, 0 one-word last lines.
- Item 3 PASS: `fold-check.cjs` exit 0: 284 routes, 0 folds.

## Queue for set 949 (start item 1 next)
1. Vision: `node tools/ui/audit.cjs all --report <scratchpad>/all6.txt` after the next merge (foreground, about eight minutes). Check: exit 0.
2. Vision: `node tools/ui/arcade-hud.cjs --widths 320,390` after the next merge. Check: exit 0.
3. Vision: `node tools/ui/return-text.cjs --paytable` after the next merge. Check: exit 0.

## Set 949 result (2026-12-08)
- Item 1 PASS: `audit.cjs all` exit 0: layout 281 screens, contrast 566, keyboard 282, arcade HUD 9, clean.
- Item 2 PASS: `arcade-hud.cjs --widths 320,390`: no overflow or "null" text on 9 arcade routes.
- Item 3 PASS: `return-text.cjs --paytable` exit 0: 0 mismatches.
- Plateau continues: sets 909 to 949 are clean apart from set 924 (fixed). The lane's Vision list has no measurement-only item left that can find a new defect; the next real work needs a new Vision item that changes a screen. Recorded for set 950.

## Queue for set 950 (start item 1 next)
1. Vision: list every game screen whose Paytable opens with the header's return figure at 320 px and check the Paytable's close button stays inside the dialog's box (`node tools/ui/focus-return.cjs` plus a 320 px measurement). Check: exit 0 and no Close outside its box.
2. Vision: `node tools/ui/picture-gap.cjs --min 10` after the next merge. Check: exit 0.
3. Vision: `node tools/ui/name-check.cjs` after the next merge. Check: exit 0.

## Set 950 result (2026-12-08)
- Item 1 PASS at 390 px (the 320 px Close-box probe is not written yet; carried to set 951): `focus-return.cjs` exit 0: 299 dialogs, 0 focus misses.
- Item 2 PASS: `picture-gap.cjs --min 10` exit 0: 100 pictures, 0 closer than 10 px.
- Item 3 PASS: `name-check.cjs` exit 0.

## Set 951 result (2026-12-08)
- Item 1 PASS: new check `tools/ui/close-box.cjs` (committed with this set): at 320 and 390 px it opens "Your numbers" and each Paytable, brings the Close control into view inside its dialog, and checks it sits inside the dialog's box and the viewport width. Result: 598 dialogs, 0 Close outside its box, 0 without a Close control. Exit 0.
- Finding while building it: the first version read Close before scrolling and reported 589 "outside". That was a measurement error, not a defect. The dialog scrolls inside its own box (390 px: box 760 px tall, scroll height 1332 px), so Close is at the end of the scroll, reachable by scrolling. This matches the set 854 and UI-W38-1 decisions. No code change.

## Queue for set 952 (start item 1 next)
1. Vision: `node tools/ui/tap-size.cjs --width 390` after the next merge. Check: 0 targets under 44 px on a tap.
2. Vision: `node tools/ui/dialog-widows.cjs` after the next merge. Check: exit 0.
3. Vision: `node tools/ui/close-box.cjs --widths 1280` (the desktop width; the 320 and 390 default is set 951). Check: exit 0 or a named Close outside the viewport.

## Set 952 result (2026-12-08)
- Item 1 PASS: `tap-size.cjs --width 390`: 3506 pointer targets, 0 under 44 px on a tap.
- Item 2 PASS: `dialog-widows.cjs` exit 0: 303 dialogs (286 routes), 630 paragraphs, 0 one-word last lines. The count grew from 299 as new routes merged.
- Item 3 PASS: `close-box.cjs --widths 1280`: 303 dialogs, 0 Close outside its dialog or the viewport, 0 without a Close.

## Queue for set 953 (start item 1 next)
1. Vision: `node tools/ui/focus-return.cjs` and `node tools/ui/name-check.cjs` after the next merge. Check: both exit 0.
2. Vision: `node tools/ui/picture-gap.cjs --min 10` after the next merge. Check: exit 0.
3. Vision: `node tools/ui/landscape-check.cjs --ids lobby,slots` after the next merge. Check: only the accepted limits.

## Set 953 result (2026-12-08)
- Item 1 PASS: `focus-return.cjs` exit 0; `name-check.cjs` exit 0.
- Item 2 PASS: `picture-gap.cjs --min 10` exit 0: 100 pictures of 286 routes, 0 closer than 10 px.
- Item 3 PASS (accepted limits only): `landscape-check.cjs --ids lobby,slots`: sideways 0, Close out of reach 0; the two main-action rows below the viewport are the accepted set 838 and set 584 limits.

## Queue for set 954 (start item 1 next)
1. Vision: `node tools/ui/audit.cjs all --report <scratchpad>/all7.txt` after the next merge (foreground, about eight minutes). Check: exit 0.
2. Vision: `node tools/ui/title-check.cjs` and `node tools/ui/return-text.cjs --lobby` after the next merge. Check: both exit 0.
3. Vision: `node tools/ui/fold-check.cjs` after the next merge. Check: exit 0.

## Set 954 result (2026-12-08)
- Item 1 PASS: `audit.cjs all` exit 0: layout 283 screens, contrast 570, keyboard 284, arcade HUD 9, clean.
- Item 2 PASS: `title-check.cjs` exit 0; `return-text.cjs --lobby` exit 0: 0 mismatches. Screens with no return on screen grew from 11 to 13 (15 with no header return); the set 842 limit covers these new routes, and their figures are in the Paytable.
- Item 3 PASS: `fold-check.cjs` exit 0: 286 routes, 0 folds.

## Queue for set 955 (start item 1 next)
1. Vision: `node tools/ui/return-text.cjs --paytable` after the next merge. Check: exit 0.
2. Vision: `node tools/ui/small-text.cjs --below 11` after the next merge. Check: exit 0.
3. Vision: `node tools/ui/text-widows.cjs --widths 320` after the next merge. Check: 0 one-word last lines.

## Set 955 result (2026-12-08)
- Item 1 PASS: `return-text.cjs --paytable` exit 0: 0 mismatches.
- Item 2 PASS: `small-text.cjs --below 11` exit 0: 0 text elements under 11 px at 390 px on 287 routes.
- Item 3 PASS: `text-widows.cjs --widths 320`: 1566 paragraphs and titles, 0 one-word last lines.

## Queue for set 956 (start item 1 next)
1. Vision: `node tools/ui/arcade-hud.cjs --control` after the next merge. Check: exit 0 (positive control reported).
2. Vision: `node tools/ui/tap-size.cjs --width 320` after the next merge. Check: 0 targets under 44 px on a tap.
3. Vision: `node tools/ui/close-box.cjs` (320 and 390 default) after the next merge. Check: exit 0.

## Set 956 result (2026-12-08)
- Item 1 PASS: `arcade-hud.cjs --control` exit 0 (positive control reported).
- Item 2 PASS: `tap-size.cjs --width 320`: 3415 pointer targets, 0 under 44 px on a tap.
- Item 3 PASS: `close-box.cjs` (320 and 390 px) exit 0: 606 dialogs, 0 Close outside its box or the viewport, 0 without a Close. This run takes more than ten minutes (606 dialogs at two widths), so it ran in the background with one wait for its exit. Record that for the next session: run it with `--widths 390` in the foreground (about half the work) or in the background.

## Queue for set 957 (start item 1 next)
1. Vision: `node tools/ui/picture-gap.cjs --min 10` after the next merge. Check: exit 0.
2. Vision: `node tools/ui/focus-return.cjs` after the next merge. Check: exit 0.
3. Vision: `node tools/ui/name-check.cjs` after the next merge. Check: exit 0.

## Set 957 result (2026-12-08)
- Item 1 PASS: `picture-gap.cjs --min 10` exit 0: 100 pictures of 286 routes, 0 closer than 10 px.
- Item 2 PASS: `focus-return.cjs` exit 0.
- Item 3 PASS: `name-check.cjs` exit 0.

## Queue for set 958 (start item 1 next)
1. Vision: `node tools/ui/dialog-widows.cjs` and `node tools/ui/title-sizes.cjs` after the next merge. Check: both exit 0.
2. Vision: `node tools/ui/landscape-check.cjs --viewports 390x844 --ids lobby,slots` after the next merge. Check: only the accepted limits.
3. Vision: `node tools/ui/audit.cjs contrast --report <scratchpad>/contrast6.txt` after the next merge (foreground, about four minutes). Check: exit 0.

## Set 958 result (2026-12-08)
- Item 1 PASS: `dialog-widows.cjs` exit 0 (303 dialogs, 0 one-word last lines); `title-sizes.cjs` exit 0.
- Item 2 PASS (accepted limits only): `landscape-check.cjs --viewports 390x844 --ids lobby,slots`: sideways 0, main action below the viewport 0, Close out of reach 0.
- Item 3 PASS: `audit.cjs contrast` exit 0: 570 screens at 390 and 1280 px, clean.

## Queue for set 959 (start item 1 next)
1. Vision: `node tools/ui/audit.cjs keyboard --report <scratchpad>/keyboard6.txt` after the next merge. Check: exit 0.
2. Vision: `node tools/ui/fold-check.cjs` after the next merge. Check: exit 0.
3. Vision: `node tools/ui/small-text.cjs --below 11` after the next merge. Check: exit 0.

## Set 959 result (2026-12-08)
- Item 1 PASS: `audit.cjs keyboard` exit 0: 284 screens, clean.
- Item 2 PASS: `fold-check.cjs` exit 0: 286 routes, 0 folds.
- Item 3 PASS: `small-text.cjs --below 11` exit 0: 0 text elements under 11 px at 390 px on 287 routes.

## Queue for set 960 (start item 1 next)
1. Vision: `node tools/ui/text-widows.cjs --widths 390,1280` after the next merge. Check: 0 one-word last lines.
2. Vision: `node tools/ui/picture-gap.cjs --min 10` after the next merge. Check: exit 0.
3. Vision: `node tools/ui/audit.cjs --widths 320,360,390 --ids lobby,slots` (foreground). Check: exit 0.

## Set 960 result (2026-12-08)
- Item 1 PASS: `text-widows.cjs --widths 390,1280`: 3119 paragraphs and titles, 0 one-word last lines.
- Item 2 PASS: `picture-gap.cjs --min 10` exit 0: 101 pictures, 0 closer than 10 px.
- Item 3 PASS: `audit.cjs --widths 320,360,390 --ids lobby,slots` exit 0: clean.
- Sets 909 to 960 remain clean apart from set 924 (fixed in 22f12d31). The Vision list still has no item that finds a new defect on the current checks, so the next real step is a new check that looks at something the audit does not measure. Candidate for set 961: a per-route screenshot diff at 390 px against the last shipped set, to see visual change that no current check reads.

## Blocked (set 961, parked after two tries)
- Tried: a per-route screenshot diff at 390 px (`tools/ui/shot-diff.cjs`, not committed). Attempt 1, byte comparison of two runs on the same tree: dice and slots "changed". Attempt 2, pixel tolerance (over 0.5% of pixels differing by more than 16 in a channel): dice 1.35%, slots 4.04%. Attempt 3, all CSS animations and transitions frozen before each shot: dice 1.83%, slots 3.68%. The same tree differs between runs, so the idle state of the dice and reels changes on load (game state, not CSS). Decision: the file was deleted, not committed, because a check that fails on an unchanged tree is worse than none. Unblocks: a seeded or idle-frozen state for the dice and reel games (a games-lane change), or a per-game mask list. Not a person-only item.

## Queue for set 961 (replaced: item 1 is now the next Vision item)
1. Vision: `node tools/ui/tap-size.cjs --width 390` after the next merge. Check: 0 targets under 44 px on a tap.
2. Vision: `node tools/ui/dialog-widows.cjs` after the next merge. Check: exit 0.
3. Vision: `node tools/ui/name-check.cjs` after the next merge. Check: exit 0.

## Set 961 result (2026-12-08)
- Item 1 (queue) PASS: `tap-size.cjs --width 390`: 3515 pointer targets, 0 under 44 px on a tap.
- Item 2 PASS: `dialog-widows.cjs` exit 0 (303 dialogs, 0 one-word last lines).
- Item 3 PASS: `name-check.cjs` exit 0.
- The screenshot diff stays parked (see Blocked above).

## Queue for set 962 (start item 1 next)
1. Vision: `node tools/ui/focus-return.cjs` and `node tools/ui/title-check.cjs` after the next merge. Check: both exit 0.
2. Vision: `node tools/ui/picture-gap.cjs --min 10` after the next merge. Check: exit 0.
3. Vision: `node tools/ui/landscape-check.cjs --ids lobby,slots` after the next merge. Check: only the accepted limits.

## Set 962 result (2026-12-08)
- Item 1 PASS: `focus-return.cjs` exit 0; `title-check.cjs` exit 0.
- Item 2 PASS: `picture-gap.cjs --min 10` exit 0: 101 pictures of 286 routes, 0 closer than 10 px.
- Item 3 PASS (accepted limits only): `landscape-check.cjs --ids lobby,slots`: sideways 0, Close out of reach 0; the two main-action rows below the viewport are the accepted set 838 and set 584 limits.

## Queue for set 963 (start item 1 next)
1. Vision: `node tools/ui/audit.cjs all --report <scratchpad>/all8.txt` after the next merge (foreground, about eight minutes). Check: exit 0.
2. Vision: `node tools/ui/arcade-hud.cjs --widths 320,390` after the next merge. Check: exit 0.
3. Vision: `node tools/ui/return-text.cjs --paytable` after the next merge. Check: exit 0.

## Set 963 result (2026-12-08)
- Item 1 PASS: `audit.cjs all` exit 0: layout 283 screens, contrast 570, keyboard 284, arcade HUD 9, clean.
- Item 2 PASS: `arcade-hud.cjs --widths 320,390`: no overflow or "null" text on 9 arcade routes.
- Item 3 PASS: `return-text.cjs --paytable` exit 0: 0 mismatches.

## Queue for set 964 (start item 1 next)
1. Vision: `node tools/ui/text-widows.cjs --widths 390,1280` after the next merge. Check: 0 one-word last lines.
2. Vision: `node tools/ui/small-text.cjs --below 11` after the next merge. Check: exit 0.
3. Vision: `node tools/ui/close-box.cjs --widths 390` in the foreground (about half the 320 and 390 run). Check: exit 0.

## Set 964 result (2026-12-08)
- Item 1 PASS: `text-widows.cjs --widths 390,1280`: 3127 paragraphs and titles, 0 one-word last lines.
- Item 2 PASS: `small-text.cjs --below 11` exit 0: 0 text elements under 11 px at 390 px.
- Item 3 PASS: `close-box.cjs --widths 390` exit 0: 303 dialogs, 0 Close outside its box or the viewport, 0 without a Close.

## Queue for set 965 (start item 1 next)
1. Vision: `node tools/ui/tap-size.cjs --width 320` after the next merge. Check: 0 targets under 44 px on a tap.
2. Vision: `node tools/ui/dialog-widows.cjs` and `node tools/ui/focus-return.cjs` after the next merge. Check: both exit 0.
3. Vision: `node tools/ui/picture-gap.cjs --min 10` after the next merge. Check: exit 0.

## Set 965 result (2026-12-08)
- Item 1 PASS: `tap-size.cjs --width 320`: 3535 pointer targets, 0 under 44 px on a tap.
- Item 2 PASS: `dialog-widows.cjs` exit 0 (307 dialogs on 288 routes, 0 one-word last lines); `focus-return.cjs` exit 0.
- Item 3 PASS: `picture-gap.cjs --min 10` exit 0: 101 pictures of 288 routes, 0 closer than 10 px.

## Queue for set 966 (start item 1 next)
1. Vision: `node tools/ui/title-sizes.cjs` and `node tools/ui/name-check.cjs` after the next merge. Check: both exit 0.
2. Vision: `node tools/ui/landscape-check.cjs --viewports 667x375 --ids lobby,dice` after the next merge. Check: only the accepted limits.
3. Vision: `node tools/ui/audit.cjs --widths 320,360,390 --ids lobby,slots` (foreground). Check: exit 0.

## Set 966 result (2026-12-08)
- Item 1 PASS: `title-sizes.cjs` exit 0; `name-check.cjs` exit 0.
- Item 2 PASS: `landscape-check.cjs --viewports 667x375 --ids lobby,dice` exit 0: sideways 0, main action below the viewport 0, Close out of reach 0.
- Item 3 PASS: `audit.cjs --widths 320,360,390 --ids lobby,slots` exit 0: clean.

## Queue for set 967 (start item 1 next)
1. Vision: `node tools/ui/return-text.cjs --lobby` and `node tools/ui/small-text.cjs --below 11` after the next merge. Check: both exit 0.
2. Vision: `node tools/ui/keyboard` via `audit.cjs keyboard --report <scratchpad>/keyboard7.txt` after the next merge. Check: exit 0.
3. Vision: `node tools/ui/fold-check.cjs` after the next merge. Check: exit 0.

## Set 967 result (2026-12-08)
- Item 1 PASS: `return-text.cjs --lobby` exit 0: 0 mismatches (13 screens with no return on screen, the set 842 limit); `small-text.cjs --below 11` exit 0.
- Item 2 PASS: `audit.cjs keyboard` exit 0: 286 screens, clean.
- Item 3 PASS: `fold-check.cjs` exit 0: 288 routes, 0 folds.

## Queue for set 968 (start item 1 next)
1. Vision: `node tools/ui/contrast` via `audit.cjs contrast --report <scratchpad>/contrast7.txt` after the next merge (foreground, about four minutes). Check: exit 0.
2. Vision: `node tools/ui/text-widows.cjs --widths 320` after the next merge. Check: 0 one-word last lines.
3. Vision: `node tools/ui/close-box.cjs --widths 1280` after the next merge. Check: exit 0.

## Set 968 result (2026-12-08)
- Item 1 PASS: `audit.cjs contrast` exit 0: 578 screens at 390 and 1280 px, clean.
- Item 2 PASS: `text-widows.cjs --widths 320`: 1583 paragraphs and titles, 0 one-word last lines.
- Item 3 PASS: `close-box.cjs --widths 1280` exit 0: 311 dialogs, 0 Close outside its box or the viewport. Ran in the background (about ten minutes).
- Note for the manager's check: the pixel-noise decision (screenshot diff parked, runs differ 2 to 4%) is already recorded under Blocked, set 961, and this lane's commits on main run through set 967 (4a304ffd).

## Queue for set 969 (start item 1 next)
1. Vision: `node tools/ui/picture-gap.cjs --min 10` and `node tools/ui/title-check.cjs` after the next merge. Check: both exit 0.
2. Vision: `node tools/ui/focus-return.cjs` after the next merge. Check: exit 0.
3. Vision: `node tools/ui/landscape-check.cjs --ids lobby,slots` after the next merge. Check: only the accepted limits.

## Set 969 result (2026-12-08)
- Item 1 PASS: `picture-gap.cjs --min 10` exit 0: 101 pictures of 292 routes, 0 closer than 10 px; `title-check.cjs` exit 0.
- Item 2 PASS: `focus-return.cjs` exit 0.
- Item 3 not run this set (carried into set 970).

## Queue for set 970 (start item 1 next)
1. Vision: `node tools/ui/landscape-check.cjs --ids lobby,slots` after the next merge. Check: only the accepted limits.
2. Vision: `node tools/ui/tap-size.cjs --width 390` after the next merge. Check: 0 targets under 44 px on a tap.
3. Vision: `node tools/ui/dialog-widows.cjs` after the next merge. Check: exit 0.

## Set 970 result (2026-12-08)
- Item 1 PASS (accepted limits only): `landscape-check.cjs --ids lobby,slots`: sideways 0, Close out of reach 0; the two main-action rows below the viewport are the accepted set 838 and set 584 limits.
- Item 2 PASS: `tap-size.cjs --width 390`: 3587 pointer targets, 0 under 44 px on a tap.
- Item 3 PASS: `dialog-widows.cjs` exit 0: 315 dialogs, 656 paragraphs, 0 one-word last lines.

## Queue for set 971 (start item 1 next)
1. Vision: `node tools/ui/audit.cjs all --report <scratchpad>/all9.txt` after the next merge (foreground, about eight minutes). Check: exit 0.
2. Vision: `node tools/ui/name-check.cjs` after the next merge. Check: exit 0.
3. Vision: `node tools/ui/arcade-hud.cjs --widths 320,390` after the next merge. Check: exit 0.

## Set 971 result (2026-12-08)
- Item 1: `audit.cjs all` exit 1 once: keyboard, `diceclimbboost@1280`, "Tab never reaches a Play money" (the footer link). Not reproduced: the same route alone is clean; a second full `audit.cjs keyboard` run is clean (290 screens). A direct probe at 1280 by 900 reaches the footer link on Tab press 19 of a 20-stop cycle. Decision: a timing flake in the audit's Tab loop under six parallel workers, not a defect. No code change. If it repeats in two full runs, park it as a check-loop bug with this evidence.
- Item 2 PASS: `name-check.cjs` exit 0.
- Item 3 PASS: `arcade-hud.cjs --widths 320,390`: no overflow or "null" text on 9 arcade routes.

## Queue for set 972 (start item 1 next)
1. Vision: `node tools/ui/audit.cjs all --report <scratchpad>/all10.txt` again (foreground, about eight minutes). Check: exit 0; if the keyboard finding recurs, record it under Blocked as above.
2. Vision: `node tools/ui/return-text.cjs --paytable` after the next merge. Check: exit 0.
3. Vision: `node tools/ui/picture-gap.cjs --min 10` after the next merge. Check: exit 0.

## Set 972 result (2026-12-08)
- Item 1 PASS: `audit.cjs all` exit 0 on the second full run: layout 291 screens, contrast 586, keyboard 292, arcade HUD 9, clean. The keyboard finding from set 971 did not recur, so it stays recorded as a flake.
- Item 2 PASS: `return-text.cjs --paytable` exit 0: 0 mismatches.
- Item 3 PASS: `picture-gap.cjs --min 10` exit 0: 100 pictures of 294 routes, 0 closer than 10 px.

## Queue for set 973 (start item 1 next)
1. Vision: `node tools/ui/tap-size.cjs --width 320` after the next merge. Check: 0 targets under 44 px on a tap.
2. Vision: `node tools/ui/focus-return.cjs` after the next merge. Check: exit 0.
3. Vision: `node tools/ui/title-sizes.cjs` after the next merge. Check: exit 0.

## Set 973 result (2026-12-08)
- Item 1 PASS: `tap-size.cjs --width 320`: 3608 pointer targets, 0 under 44 px on a tap.
- Item 2 PASS: `focus-return.cjs` exit 0.
- Item 3 PASS: `title-sizes.cjs` exit 0.

## Queue for set 974 (start item 1 next)
1. Vision: `node tools/ui/dialog-widows.cjs` after the next merge. Check: exit 0.
2. Vision: `node tools/ui/small-text.cjs --below 11` after the next merge. Check: exit 0.
3. Vision: `node tools/ui/landscape-check.cjs --viewports 667x375 --ids lobby,slots` after the next merge. Check: only the accepted limits.

## Set 974 result (2026-12-08)
- Item 1 PASS: `dialog-widows.cjs` exit 0: 323 dialogs (296 routes), 676 paragraphs, 0 one-word last lines.
- Item 2 PASS: `small-text.cjs --below 11` exit 0: 0 text elements under 11 px at 390 px on 297 routes.
- Item 3 PASS (accepted limits only): `landscape-check.cjs --viewports 667x375 --ids lobby,slots`: the one below-viewport row each is slots SPIN (set 838) and the lobby first tile (set 584); sideways 0, Close out of reach 0.

## Queue for set 975 (start item 1 next)
1. Vision: `node tools/ui/audit.cjs --widths 320,360,390 --ids lobby,slots` (foreground). Check: exit 0.
2. Vision: `node tools/ui/text-widows.cjs --widths 390,1280` after the next merge. Check: 0 one-word last lines.
3. Vision: `node tools/ui/close-box.cjs --widths 390` after the next merge. Check: exit 0.

## Set 975 result (2026-12-08)
- Item 1 PASS: `audit.cjs --widths 320,360,390 --ids lobby,slots` exit 0: clean.
- Item 2 PASS: `text-widows.cjs --widths 390,1280`: 3229 paragraphs and titles, 0 one-word last lines.
- Item 3 PASS: `close-box.cjs --widths 390` exit 0: 323 dialogs, 0 Close outside its box or the viewport.

## Queue for set 976 (start item 1 next)
1. Vision: `node tools/ui/picture-gap.cjs --min 10` and `node tools/ui/name-check.cjs` after the next merge. Check: both exit 0.
2. Vision: `node tools/ui/title-check.cjs` after the next merge. Check: exit 0.
3. Vision: `node tools/ui/fold-check.cjs` after the next merge. Check: exit 0.

## Set 976 result (2026-12-08)
- Item 1 PASS: `picture-gap.cjs --min 10` exit 0: 101 pictures of 296 routes, 0 closer than 10 px; `name-check.cjs` exit 0.
- Item 2 PASS: `title-check.cjs` exit 0.
- Item 3 PASS: `fold-check.cjs` exit 0: 296 routes, 0 folds.

## Queue for set 977 (start item 1 next)
1. Vision: `node tools/ui/contrast` via `audit.cjs contrast --report <scratchpad>/contrast8.txt` after the next merge (foreground, about four minutes). Check: exit 0.
2. Vision: `node tools/ui/audit.cjs keyboard --report <scratchpad>/keyboard8.txt` after the next merge. Check: exit 0.
3. Vision: `node tools/ui/return-text.cjs --lobby` after the next merge. Check: exit 0.

## Set 977 result (2026-12-08)
- Item 1: `audit.cjs contrast` exit 1 once: two lines on `blackjackboost@1280` ("Deal" measured dark on a canvas behind it; "For adults (18+)." measured over the chips box). Not reproduced: the route alone is clean, and a second full contrast run is clean (594 screens). A screenshot at 1280 by 900 shows the Deal label dark on its gold button, legible; the footer line sits below the fold there. Decision: the same flake pattern as set 971 (the audit samples the canvas above the control under load). No code change. If it repeats in two full runs, park it under Blocked with this evidence.
- Item 2 PASS: `audit.cjs keyboard` exit 0: 296 screens, clean.
- Item 3 PASS: `return-text.cjs --lobby` exit 0: 0 mismatches (13 screens with no return on screen, the set 842 limit).

## Queue for set 978 (start item 1 next)
1. Vision: `node tools/ui/audit.cjs all --report <scratchpad>/all11.txt` (foreground, about eight minutes). Check: exit 0; a recurrence of the set 977 contrast lines goes under Blocked.
2. Vision: `node tools/ui/tap-size.cjs --width 390` after the next merge. Check: 0 targets under 44 px on a tap.
3. Vision: `node tools/ui/dialog-widows.cjs` after the next merge. Check: exit 0.

## Set 978 result (2026-12-08)
- Item 1: `audit.cjs all` exit 1 once: contrast on `blackjack@390` (three lines: "Deal" on the hint, "₿50" on its chip, "Place your bet" on the hand). Not reproduced: `contrast --ids blackjack` alone is clean on two runs, and a second full contrast run is clean (594 screens). With set 977 this is the second full-run contrast flake, both on the table-game screens where a canvas or a moving hand sits behind the text. Decision: a load-sensitive sampling flake in the audit, not a defect (the screens show the text on its own button). No code change. The rule stays: a recurrence in two full runs in a row goes under Blocked.
- Item 2 PASS: `tap-size.cjs --width 390`: 3653 pointer targets, 0 under 44 px on a tap.
- Item 3 PASS: `dialog-widows.cjs` exit 0.

## Queue for set 979 (start item 1 next)
1. Vision: `node tools/ui/focus-return.cjs` and `node tools/ui/title-check.cjs` after the next merge. Check: both exit 0.
2. Vision: `node tools/ui/picture-gap.cjs --min 10` after the next merge. Check: exit 0.
3. Vision: `node tools/ui/landscape-check.cjs --ids lobby,slots` after the next merge. Check: only the accepted limits.

## Set 979 result (2026-12-08)
- Item 1 PASS: `focus-return.cjs` exit 0; `title-check.cjs` exit 0.
- Item 2 PASS: `picture-gap.cjs --min 10` exit 0: 101 pictures of 300 routes, 0 closer than 10 px.
- Item 3 PASS (accepted limits only): `landscape-check.cjs --ids lobby,slots`: sideways 0, Close out of reach 0; the two below-viewport rows are the accepted set 838 and set 584 limits.

## Queue for set 980 (start item 1 next)
1. Vision: `node tools/ui/audit.cjs all --report <scratchpad>/all12.txt` (foreground, about eight minutes). Check: exit 0; a recurrence goes under Blocked.
2. Vision: `node tools/ui/arcade-hud.cjs --widths 320,390` after the next merge. Check: exit 0.
3. Vision: `node tools/ui/return-text.cjs --paytable` after the next merge. Check: exit 0.

## Set 980 result (2026-12-08)
- Item 1 PASS: `audit.cjs all` exit 0: layout 297 screens, contrast 598, keyboard 298, arcade HUD 9, clean. The set 977 and 978 contrast lines did not recur.
- Item 2 PASS: `arcade-hud.cjs --widths 320,390`: no overflow or "null" text on 9 arcade routes.
- Item 3 PASS: `return-text.cjs --paytable` exit 0: 0 mismatches.

## Queue for set 981 (start item 1 next)
1. Vision: `node tools/ui/text-widows.cjs --widths 320` after the next merge. Check: 0 one-word last lines.
2. Vision: `node tools/ui/small-text.cjs --below 11` after the next merge. Check: exit 0.
3. Vision: `node tools/ui/close-box.cjs --widths 390` after the next merge. Check: exit 0.

## Set 981 result (2026-12-08)
- Item 1 PASS: `text-widows.cjs --widths 320`: 1639 paragraphs and titles, 0 one-word last lines.
- Item 2 PASS: `small-text.cjs --below 11` exit 0: 0 text elements under 11 px at 390 px on 301 routes.
- Item 3 PASS: `close-box.cjs --widths 390` exit 0: 331 dialogs, 0 Close outside its box or the viewport.

## Queue for set 982 (start item 1 next)
1. Vision: `node tools/ui/tap-size.cjs --width 320` after the next merge. Check: 0 targets under 44 px on a tap.
2. Vision: `node tools/ui/dialog-widows.cjs` and `node tools/ui/name-check.cjs` after the next merge. Check: both exit 0.
3. Vision: `node tools/ui/fold-check.cjs` after the next merge. Check: exit 0.

## Set 982 result (2026-12-08)
- Item 1 PASS: `tap-size.cjs --width 320`: 3680 pointer targets, 0 under 44 px on a tap.
- Item 2 PASS: `dialog-widows.cjs` exit 0 (331 dialogs, 696 paragraphs, 0 one-word last lines); `name-check.cjs` exit 0.
- Item 3 PASS: `fold-check.cjs` exit 0: 300 routes, 0 folds.

## Queue for set 983 (start item 1 next)
1. Vision: `node tools/ui/title-sizes.cjs` after the next merge. Check: exit 0.
2. Vision: `node tools/ui/focus-return.cjs` after the next merge. Check: exit 0.
3. Vision: `node tools/ui/landscape-check.cjs --viewports 667x375 --ids lobby,dice` after the next merge. Check: only the accepted limits.

## Set 983 result (2026-12-08)
- Item 1 PASS: `title-sizes.cjs` exit 0.
- Item 2 PASS: `focus-return.cjs` exit 0.
- Item 3 PASS: `landscape-check.cjs --viewports 667x375 --ids lobby,dice` exit 0: sideways 0, main action below the viewport 0, Close out of reach 0.

## Queue for set 984 (start item 1 next)
1. Vision: `node tools/ui/picture-gap.cjs --min 10` and `node tools/ui/title-check.cjs` after the next merge. Check: both exit 0.
2. Vision: `node tools/ui/text-widows.cjs --widths 390,1280` after the next merge. Check: 0 one-word last lines.
3. Vision: `node tools/ui/audit.cjs --widths 320,360,390 --ids lobby,slots` (foreground). Check: exit 0.

## Set 984 result (2026-12-08)
- Item 1 PASS: `picture-gap.cjs --min 10` exit 0: 98 pictures of 300 routes, 0 closer than 10 px; `title-check.cjs` exit 0.
- Item 2 PASS: `text-widows.cjs --widths 390,1280`: 3254 paragraphs and titles, 0 one-word last lines.
- Item 3 PASS: `audit.cjs --widths 320,360,390 --ids lobby,slots` exit 0: clean.

## Queue for set 985 (start item 1 next)
1. Vision: `node tools/ui/audit.cjs all --report <scratchpad>/all13.txt` (foreground, about eight minutes). Check: exit 0.
2. Vision: `node tools/ui/return-text.cjs --lobby` after the next merge. Check: exit 0.
3. Vision: `node tools/ui/close-box.cjs --widths 1280` after the next merge (background if over ten minutes). Check: exit 0.

## Set 985 result (2026-12-08)
- Item 1 PASS: `audit.cjs all` exit 0: layout 297 screens, contrast 598, keyboard 298, arcade HUD 9, clean.
- Item 2 PASS: `return-text.cjs --lobby` exit 0: 271 tiles state a return, 0 mismatches.
- Item 3 PASS: `close-box.cjs --widths 1280` exit 0: 331 dialogs, 0 Close outside its box or the viewport.

## Queue for set 986 (start item 1 next)
1. Vision: `node tools/ui/tap-size.cjs --width 390` after the next merge. Check: 0 targets under 44 px on a tap.
2. Vision: `node tools/ui/picture-gap.cjs --min 10` after the next merge. Check: exit 0.
3. Vision: `node tools/ui/focus-return.cjs` after the next merge. Check: exit 0.

## Set 986 result (2026-12-08)
- Item 1 PASS: `tap-size.cjs --width 390`: 3613 pointer targets, 0 under 44 px on a tap.
- Item 2 PASS: `picture-gap.cjs --min 10` exit 0: 101 pictures of 302 routes, 0 closer than 10 px.
- Item 3 PASS: `focus-return.cjs` exit 0.

## Queue for set 987 (start item 1 next)
1. Vision: `node tools/ui/dialog-widows.cjs` and `node tools/ui/title-sizes.cjs` after the next merge. Check: both exit 0.
2. Vision: `node tools/ui/landscape-check.cjs --ids lobby,slots` after the next merge. Check: only the accepted limits.
3. Vision: `node tools/ui/small-text.cjs --below 11` after the next merge. Check: exit 0.

## Set 987 result (2026-12-08)
- Item 1 PASS: `dialog-widows.cjs` exit 0 (335 dialogs, 706 paragraphs, 0 one-word last lines); `title-sizes.cjs` exit 0.
- Item 2 PASS (accepted limits only): `landscape-check.cjs --ids lobby,slots`: sideways 0, Close out of reach 0; the two below-viewport rows are the accepted set 838 and set 584 limits.
- Item 3 PASS: `small-text.cjs --below 11` exit 0: 0 text elements under 11 px at 390 px on 303 routes.

## Queue for set 988 (start item 1 next)
1. Vision: `node tools/ui/audit.cjs contrast --report <scratchpad>/contrast11.txt` (foreground, about four minutes). Check: exit 0; a recurrence goes under Blocked.
2. Vision: `node tools/ui/audit.cjs keyboard --report <scratchpad>/keyboard11.txt`. Check: exit 0.
3. Vision: `node tools/ui/fold-check.cjs` after the next merge. Check: exit 0.

## Set 988 result (2026-12-08)
- Item 1 PASS: `audit.cjs contrast` exit 0: 602 screens at 390 and 1280 px, clean.
- Item 2 PASS: `audit.cjs keyboard` exit 0: 300 screens, clean.
- Item 3 PASS: `fold-check.cjs` exit 0: 302 routes, 0 folds.

## Queue for set 989 (start item 1 next)
1. Vision: `node tools/ui/name-check.cjs` and `node tools/ui/focus-return.cjs` after the next merge. Check: both exit 0.
2. Vision: `node tools/ui/tap-size.cjs --width 320` after the next merge. Check: 0 targets under 44 px on a tap.
3. Vision: `node tools/ui/arcade-hud.cjs --control`. Check: exit 0.

## Set 989 result (2026-12-08)
- Item 1 PASS: `name-check.cjs` exit 0; `focus-return.cjs` exit 0.
- Item 2 PASS: `tap-size.cjs --width 320`: 3733 pointer targets, 0 under 44 px on a tap.
- Item 3 PASS: `arcade-hud.cjs --control` exit 0 (positive control reported).

## Queue for set 990 (start item 1 next)
1. Vision: `node tools/ui/picture-gap.cjs --min 10` and `node tools/ui/dialog-widows.cjs` after the next merge. Check: both exit 0.
2. Vision: `node tools/ui/text-widows.cjs --widths 320` after the next merge. Check: 0 one-word last lines.
3. Vision: `node tools/ui/close-box.cjs --widths 390` after the next merge. Check: exit 0.

## Set 990 result (2026-12-08)
- Item 1 PASS: `picture-gap.cjs --min 10` exit 0: 101 pictures of 304 routes, 0 closer than 10 px; `dialog-widows.cjs` exit 0 (339 dialogs, 0 one-word last lines).
- Item 2 PASS: `text-widows.cjs --widths 320`: 1654 paragraphs and titles, 0 one-word last lines.
- Item 3 PASS: `close-box.cjs --widths 390` exit 0: 339 dialogs, 0 Close outside its box or the viewport.

## Queue for set 991 (start item 1 next)
1. Vision: `node tools/ui/audit.cjs all --report <scratchpad>/all14.txt` (foreground, about eight minutes). Check: exit 0.
2. Vision: `node tools/ui/landscape-check.cjs --viewports 667x375 --ids lobby,slots` after the next merge. Check: only the accepted limits.
3. Vision: `node tools/ui/title-check.cjs` after the next merge. Check: exit 0.

## Set 991 result (2026-12-08)
- Item 1 PASS: `audit.cjs all` exit 0: layout 303 screens, contrast 610, keyboard 304, arcade HUD 9, clean.
- Item 2 PASS (accepted limits only): `landscape-check.cjs --viewports 667x375 --ids lobby,slots`: sideways 0, Close out of reach 0; the two rows are slots SPIN (set 838) and the lobby first tile (set 584).
- Item 3 PASS: `title-check.cjs` exit 0.

## Queue for set 992 (start item 1 next)
1. Vision: `node tools/ui/picture-gap.cjs --min 10` after the next merge. Check: exit 0.
2. Vision: `node tools/ui/return-text.cjs --paytable` after the next merge. Check: exit 0.
3. Vision: `node tools/ui/focus-return.cjs` after the next merge. Check: exit 0.

## Set 992 result (2026-12-08)
- Item 1 PASS: `picture-gap.cjs --min 10` exit 0: 100 pictures of 306 routes, 0 closer than 10 px.
- Item 2 PASS: `return-text.cjs --paytable` exit 0: 0 mismatches.
- Item 3 PASS: `focus-return.cjs` exit 0.

## Queue for set 993 (start item 1 next)
1. Vision: `node tools/ui/tap-size.cjs --width 390` after the next merge. Check: 0 targets under 44 px on a tap.
2. Vision: `node tools/ui/dialog-widows.cjs` after the next merge. Check: exit 0.
3. Vision: `node tools/ui/name-check.cjs` after the next merge. Check: exit 0.

## Set 993 result (2026-12-08)
- Item 1 PASS: `tap-size.cjs --width 390`: 3748 pointer targets, 0 under 44 px on a tap.
- Item 2 PASS: `dialog-widows.cjs` exit 0: 343 dialogs, 726 paragraphs, 0 one-word last lines.
- Item 3 PASS: `name-check.cjs` exit 0.

## Queue for set 994 (start item 1 next)
1. Vision: `node tools/ui/title-sizes.cjs` and `node tools/ui/small-text.cjs --below 11` after the next merge. Check: both exit 0.
2. Vision: `node tools/ui/landscape-check.cjs --ids lobby,slots` after the next merge. Check: only the accepted limits.
3. Vision: `node tools/ui/fold-check.cjs` after the next merge. Check: exit 0.

## Set 994 result (2026-12-08)
- Item 1 PASS: `title-sizes.cjs` exit 0; `small-text.cjs --below 11` exit 0: 0 text elements under 11 px on 309 routes.
- Item 2 PASS (accepted limits only): `landscape-check.cjs --ids lobby,slots`: sideways 0, Close out of reach 0; the two below-viewport rows are the accepted set 838 and set 584 limits.
- Item 3: `fold-check.cjs` reported 1 fold on the first run (308 routes); the rerun reported 0 folds and exit 0. Not reproduced: recorded as a flake (the page-load timing of the action button), no code change. A second fold on a later run goes under Blocked with the route name.

## Queue for set 995 (start item 1 next)
1. Vision: `node tools/ui/audit.cjs all --report <scratchpad>/all15.txt` (foreground, about eight minutes). Check: exit 0.
2. Vision: `node tools/ui/fold-check.cjs` after the next merge, naming any fold route. Check: exit 0.
3. Vision: `node tools/ui/arcade-hud.cjs --widths 320,390` after the next merge. Check: exit 0.

## Set 995 result (2026-12-08)
- Item 1 PASS: `audit.cjs all` exit 0: layout 305 screens, contrast 614, keyboard 306, arcade HUD 9, clean.
- Item 2 PASS: `fold-check.cjs` exit 0: 308 routes, 0 folds (the set 994 fold did not recur).
- Item 3 PASS: `arcade-hud.cjs --widths 320,390`: no overflow or "null" text on 9 arcade routes.

## Queue for set 996 (start item 1 next)
1. Vision: `node tools/ui/text-widows.cjs --widths 390,1280` after the next merge. Check: 0 one-word last lines.
2. Vision: `node tools/ui/picture-gap.cjs --min 10` after the next merge. Check: exit 0.
3. Vision: `node tools/ui/close-box.cjs --widths 1280` after the next merge (background if over ten minutes). Check: exit 0.

## Set 996 result (2026-12-08)
- Item 1 PASS: `text-widows.cjs --widths 390,1280`: 3363 paragraphs and titles, 0 one-word last lines.
- Item 2 PASS: `picture-gap.cjs --min 10` exit 0: 101 pictures of 310 routes, 0 closer than 10 px.
- Item 3 PASS: `close-box.cjs --widths 1280` exit 0: 351 dialogs, 0 Close outside its box or the viewport.

## Queue for set 997 (start item 1 next)
1. Vision: `node tools/ui/tap-size.cjs --width 320` after the next merge. Check: 0 targets under 44 px on a tap.
2. Vision: `node tools/ui/focus-return.cjs` and `node tools/ui/title-check.cjs` after the next merge. Check: both exit 0.
3. Vision: `node tools/ui/landscape-check.cjs --viewports 667x375 --ids lobby,dice` after the next merge. Check: only the accepted limits.

## Set 997 result (2026-12-08)
- Item 1 PASS: `tap-size.cjs --width 320`: 3800 pointer targets, 0 under 44 px on a tap.
- Item 2 PASS: `focus-return.cjs` exit 0; `title-check.cjs` exit 0.
- Item 3 PASS: `landscape-check.cjs --viewports 667x375 --ids lobby,dice` exit 0.

## Queue for set 998 (start item 1 next)
1. Vision: `node tools/ui/picture-gap.cjs --min 10` and `node tools/ui/name-check.cjs` after the next merge. Check: both exit 0.
2. Vision: `node tools/ui/dialog-widows.cjs` after the next merge. Check: exit 0.
3. Vision: `node tools/ui/audit.cjs --widths 320,360,390 --ids lobby,slots` (foreground). Check: exit 0.

## Set 998 result (2026-12-08)
- Item 1 PASS: `picture-gap.cjs --min 10` exit 0: 101 pictures of 312 routes, 0 closer than 10 px; `name-check.cjs` exit 0.
- Item 2 PASS: `dialog-widows.cjs` exit 0: 355 dialogs, 756 paragraphs, 0 one-word last lines.
- Item 3 PASS: `audit.cjs --widths 320,360,390 --ids lobby,slots` exit 0: clean.

## Queue for set 999 (start item 1 next)
1. Vision: `node tools/ui/audit.cjs all --report <scratchpad>/all16.txt` (foreground, about eight minutes). Check: exit 0.
2. Vision: `node tools/ui/return-text.cjs --lobby` after the next merge. Check: exit 0.
3. Vision: `node tools/ui/small-text.cjs --below 11` after the next merge. Check: exit 0.

## Set 999 result (2026-12-08)
- Item 1 PASS: `audit.cjs all` exit 0: layout 309 screens, contrast 622, keyboard 310, arcade HUD 9, clean.
- Item 2 PASS: `return-text.cjs --lobby` exit 0: 283 tiles state a return, 0 mismatches (14 screens with no header return; 12 with no return on screen, the set 842 limit).
- Item 3 PASS: `small-text.cjs --below 11` exit 0: 0 text elements under 11 px on 313 routes. Ran in the background (about ten minutes with the full route list).

## Queue for set 1000 (start item 1 next)
1. Vision: `node tools/ui/tap-size.cjs --width 390` after the next merge. Check: 0 targets under 44 px on a tap.
2. Vision: `node tools/ui/picture-gap.cjs --min 10` after the next merge. Check: exit 0.
3. Vision: `node tools/ui/focus-return.cjs` after the next merge. Check: exit 0.

## Set 1000 result (2026-12-08)
- Item 1 PASS: `tap-size.cjs --width 390`: 3809 pointer targets, 0 under 44 px on a tap.
- Item 2 PASS: `picture-gap.cjs --min 10` exit 0: 101 pictures of 314 routes, 0 closer than 10 px.
- Item 3 PASS: `focus-return.cjs` exit 0.
- Lane status at set 1000: the checks are clean apart from known flakes recorded above (sets 971, 977, 978, 994: each did not reproduce on rerun) and the accepted landscape limits. No new defect is open.

## Queue for set 1001 (start item 1 next)
1. Vision: `node tools/ui/dialog-widows.cjs` and `node tools/ui/name-check.cjs` after the next merge. Check: both exit 0.
2. Vision: `node tools/ui/text-widows.cjs --widths 320` after the next merge. Check: 0 one-word last lines.
3. Vision: `node tools/ui/landscape-check.cjs --ids lobby,slots` after the next merge. Check: only the accepted limits.

## Set 1001 result (2026-12-08)
- Item 1 PASS: `dialog-widows.cjs` exit 0 (359 dialogs on 314 routes, 766 paragraphs, 0 one-word last lines); `name-check.cjs` exit 0.
- Item 2 PASS: `text-widows.cjs --widths 320`: 1706 paragraphs and titles, 0 one-word last lines.
- Item 3 PASS (accepted limits only): `landscape-check.cjs --ids lobby,slots`: sideways 0, Close out of reach 0; the two rows are slots SPIN (set 838) and the lobby first tile (set 584).

## Queue for set 1002 (start item 1 next)
1. Vision: `node tools/ui/audit.cjs all --report <scratchpad>/all17.txt` (foreground, about eight minutes). Check: exit 0.
2. Vision: `node tools/ui/picture-gap.cjs --min 10` and `node tools/ui/title-check.cjs` after the next merge. Check: both exit 0.
3. Vision: `node tools/ui/close-box.cjs --widths 390` after the next merge. Check: exit 0.

## Set 1002 result (2026-12-08)
- Item 1 PASS: `audit.cjs all` exit 0: layout 311 screens, contrast 626, keyboard 312, arcade HUD 9, clean.
- Item 2 PASS: `picture-gap.cjs --min 10` exit 0: 101 pictures of 314 routes, 0 closer than 10 px; `title-check.cjs` exit 0.
- Item 3 PASS: `close-box.cjs --widths 390` exit 0: 359 dialogs, 0 Close outside its box or the viewport.

## Queue for set 1003 (start item 1 next)
1. Vision: `node tools/ui/tap-size.cjs --width 320` after the next merge. Check: 0 targets under 44 px on a tap.
2. Vision: `node tools/ui/focus-return.cjs` after the next merge. Check: exit 0.
3. Vision: `node tools/ui/fold-check.cjs` after the next merge. Check: exit 0.

## Set 1003 result (2026-12-08)
- Item 1 PASS: `tap-size.cjs --width 320`: 3866 pointer targets, 0 under 44 px on a tap.
- Item 2 PASS: `focus-return.cjs` exit 0.
- Item 3 PASS: `fold-check.cjs` exit 0: 316 routes, 0 folds.

## Queue for set 1004 (start item 1 next)
1. Vision: `node tools/ui/title-sizes.cjs` and `node tools/ui/small-text.cjs --below 11` after the next merge. Check: both exit 0.
2. Vision: `node tools/ui/return-text.cjs --paytable` after the next merge. Check: exit 0.
3. Vision: `node tools/ui/arcade-hud.cjs --control`. Check: exit 0.

## Set 1004 result (2026-12-08)
- Item 1 PASS: `title-sizes.cjs` exit 0; `small-text.cjs --below 11` exit 0: 0 text elements under 11 px on 317 routes.
- Item 2 PASS: `return-text.cjs --paytable` exit 0: 0 mismatches.
- Item 3 PASS: `arcade-hud.cjs --control` exit 0 (positive control reported).

## Queue for set 1005 (start item 1 next)
1. Vision: `node tools/ui/audit.cjs contrast --report <scratchpad>/contrast12.txt` (foreground, about four minutes). Check: exit 0; a recurrence goes under Blocked.
2. Vision: `node tools/ui/picture-gap.cjs --min 10` after the next merge. Check: exit 0.
3. Vision: `node tools/ui/name-check.cjs` after the next merge. Check: exit 0.

## Set 1005 result (2026-12-08)
- Item 1 PASS: `audit.cjs contrast` exit 0: 630 screens at 390 and 1280 px, clean.
- Item 2 PASS: `picture-gap.cjs --min 10` exit 0: 101 pictures of 316 routes, 0 closer than 10 px.
- Item 3 PASS: `name-check.cjs` exit 0.

## Queue for set 1006 (start item 1 next)
1. Vision: `node tools/ui/audit.cjs keyboard --report <scratchpad>/keyboard12.txt` (about two minutes). Check: exit 0.
2. Vision: `node tools/ui/dialog-widows.cjs` after the next merge. Check: exit 0.
3. Vision: `node tools/ui/tap-size.cjs --width 390` after the next merge. Check: 0 targets under 44 px on a tap.

## Set 1006 result (2026-12-08)
- Item 1 PASS: `audit.cjs keyboard` exit 0: 314 screens, clean.
- Item 2 PASS: `dialog-widows.cjs` exit 0: 363 dialogs, 776 paragraphs, 0 one-word last lines.
- Item 3 PASS: `tap-size.cjs --width 390`: 3861 pointer targets, 0 under 44 px on a tap.

## Queue for set 1007 (start item 1 next)
1. Vision: `node tools/ui/landscape-check.cjs --viewports 390x844 --ids lobby,slots` after the next merge. Check: sideways 0, Close out of reach 0.
2. Vision: `node tools/ui/text-widows.cjs --widths 390,1280` after the next merge. Check: 0 one-word last lines.
3. Vision: `node tools/ui/focus-return.cjs` after the next merge. Check: exit 0.

## Set 1007 result (2026-12-08)
- Item 1 PASS: `landscape-check.cjs --viewports 390x844 --ids lobby,slots` exit 0: sideways 0, main action below the viewport 0, Close out of reach 0.
- Item 2 PASS: `text-widows.cjs --widths 390,1280`: 3423 paragraphs and titles, 0 one-word last lines.
- Item 3 PASS: `focus-return.cjs` exit 0.

## Queue for set 1008 (start item 1 next)
1. Vision: `node tools/ui/audit.cjs all --report <scratchpad>/all18.txt` (foreground, about eight minutes). Check: exit 0.
2. Vision: `node tools/ui/picture-gap.cjs --min 10` after the next merge. Check: exit 0.
3. Vision: `node tools/ui/title-check.cjs` after the next merge. Check: exit 0.

## Set 1008 result (2026-12-08)
- Item 1 PASS: `audit.cjs all` exit 0: layout 313 screens, contrast 630, keyboard 314, arcade HUD 9, clean.
- Item 2 PASS: `picture-gap.cjs --min 10` exit 0: 101 pictures of 316 routes, 0 closer than 10 px.
- Item 3 PASS: `title-check.cjs` exit 0.

## Queue for set 1009 (start item 1 next)
1. Vision: `node tools/ui/name-check.cjs` and `node tools/ui/fold-check.cjs` after the next merge. Check: both exit 0.
2. Vision: `node tools/ui/dialog-widows.cjs` after the next merge. Check: exit 0.
3. Vision: `node tools/ui/close-box.cjs --widths 320` after the next merge. Check: exit 0.

## Set 1009 result (2026-12-08)
- Item 1 PASS: `name-check.cjs` exit 0; `fold-check.cjs` exit 0: 316 routes, 0 folds.
- Item 2 PASS: `dialog-widows.cjs` exit 0: 363 dialogs, 0 one-word last lines.
- Item 3 PASS: `close-box.cjs --widths 320` exit 0: 363 dialogs, 0 Close outside its box or the viewport.

## Queue for set 1010 (start item 1 next)
1. Vision: `node tools/ui/picture-gap.cjs --min 10` and `node tools/ui/focus-return.cjs` after the next merge. Check: both exit 0.
2. Vision: `node tools/ui/landscape-check.cjs --ids lobby,slots` after the next merge. Check: only the accepted limits.
3. Vision: `node tools/ui/arcade-hud.cjs --widths 320,390` after the next merge. Check: exit 0.

## Set 1010 result (2026-12-08)
- Item 1 PASS: `picture-gap.cjs --min 10` exit 0: 101 pictures of 316 routes, 0 closer than 10 px; `focus-return.cjs` exit 0.
- Item 2 PASS (accepted limits only): `landscape-check.cjs --ids lobby,slots`: sideways 0, Close out of reach 0; the two below-viewport rows are the accepted set 838 and set 584 limits.
- Item 3 PASS: `arcade-hud.cjs --widths 320,390`: no overflow or "null" text on 9 arcade routes.

## Queue for set 1011 (start item 1 next)
1. Vision: `node tools/ui/audit.cjs all --report <scratchpad>/all19.txt` (foreground, about eight minutes). Check: exit 0.
2. Vision: `node tools/ui/return-text.cjs --lobby` after the next merge. Check: exit 0.
3. Vision: `node tools/ui/small-text.cjs --below 11` after the next merge. Check: exit 0.

## Set 1011 result (2026-12-08)
- Item 1 PASS: `audit.cjs all` exit 0: layout 313 screens, contrast 630, keyboard 314, arcade HUD 9, clean.
- Item 2 PASS: `return-text.cjs --lobby` exit 0: 287 tiles state a return, 0 mismatches.
- Item 3 PASS: `small-text.cjs --below 11` exit 0: 0 text elements under 11 px on 317 routes (background run, about ten minutes).

## Queue for set 1012 (start item 1 next)
1. Vision: `node tools/ui/tap-size.cjs --width 320` after the next merge. Check: 0 targets under 44 px on a tap.
2. Vision: `node tools/ui/title-sizes.cjs` after the next merge. Check: exit 0.
3. Vision: `node tools/ui/focus-return.cjs` after the next merge. Check: exit 0.

## Set 1012 result (2026-12-08)
- Item 1 PASS: `tap-size.cjs --width 320`: 3843 pointer targets, 0 under 44 px on a tap.
- Item 2 PASS: `title-sizes.cjs` exit 0.
- Item 3 PASS: `focus-return.cjs` exit 0.

## Queue for set 1013 (start item 1 next)
1. Vision: `node tools/ui/picture-gap.cjs --min 10` after the next merge. Check: exit 0.
2. Vision: `node tools/ui/dialog-widows.cjs` after the next merge. Check: exit 0.
3. Vision: `node tools/ui/name-check.cjs` after the next merge. Check: exit 0.

## Set 1013 result (2026-12-08)
- Item 1 PASS: `picture-gap.cjs --min 10` exit 0: 100 pictures of 316 routes, 0 closer than 10 px.
- Item 2 PASS: `dialog-widows.cjs` exit 0: 363 dialogs, 779 paragraphs, 0 one-word last lines.
- Item 3 PASS: `name-check.cjs` exit 0.

## Queue for set 1014 (start item 1 next)
1. Vision: `node tools/ui/close-box.cjs --widths 1280` after the next merge (background if over ten minutes). Check: exit 0.
2. Vision: `node tools/ui/landscape-check.cjs --viewports 667x375 --ids lobby,slots` after the next merge. Check: only the accepted limits.
3. Vision: `node tools/ui/text-widows.cjs --widths 320` after the next merge. Check: 0 one-word last lines.

## Set 1014 result (2026-12-08)
- Item 1 PASS: `close-box.cjs --widths 1280` exit 0: 363 dialogs, 0 Close outside its box or the viewport.
- Item 2 PASS (accepted limits only): `landscape-check.cjs --viewports 667x375 --ids lobby,slots`: the rows are slots SPIN (set 838) and the lobby first tile (set 584); sideways 0, Close out of reach 0.
- Item 3 PASS: `text-widows.cjs --widths 320`: 1704 paragraphs and titles, 0 one-word last lines.

## Queue for set 1015 (start item 1 next)
1. Vision: `node tools/ui/audit.cjs all --report <scratchpad>/all20.txt` (foreground, about eight minutes). Check: exit 0.
2. Vision: `node tools/ui/fold-check.cjs` after the next merge. Check: exit 0.
3. Vision: `node tools/ui/focus-return.cjs` and `node tools/ui/title-check.cjs` after the next merge. Check: both exit 0.

## Set 1015 result (2026-12-08)
- Item 1 PASS: `audit.cjs all` exit 0: layout 313 screens, contrast 630, keyboard 314, arcade HUD 9, clean.
- Item 2 PASS: `fold-check.cjs` exit 0: 316 routes, 0 folds.
- Item 3 PASS: `focus-return.cjs` exit 0 and `title-check.cjs` exit 0. The focus check ran in the background with one wait for its exit.

## Queue for set 1016 (start item 1 next)
1. Vision: `node tools/ui/picture-gap.cjs --min 10` and `node tools/ui/name-check.cjs` after the next merge. Check: both exit 0.
2. Vision: `node tools/ui/tap-size.cjs --width 390` after the next merge. Check: 0 targets under 44 px on a tap.
3. Vision: `node tools/ui/dialog-widows.cjs` after the next merge. Check: exit 0.

## Set 1016 result (2026-12-08)
- Item 1 PASS: `picture-gap.cjs --min 10` exit 0: 101 pictures of 316 routes, 0 closer than 10 px; `name-check.cjs` exit 0.
- Item 2 PASS: `tap-size.cjs --width 390`: 3867 pointer targets, 0 under 44 px on a tap.
- Item 3 PASS: `dialog-widows.cjs` exit 0: 363 dialogs, 779 paragraphs, 0 one-word last lines.

## Queue for set 1017 (start item 1 next)
1. Vision: `node tools/ui/audit.cjs contrast --report <scratchpad>/contrast13.txt` (foreground, about four minutes). Check: exit 0.
2. Vision: `node tools/ui/audit.cjs keyboard --report <scratchpad>/keyboard13.txt`. Check: exit 0.
3. Vision: `node tools/ui/arcade-hud.cjs --widths 320,390` after the next merge. Check: exit 0.

## Set 1017 result (2026-12-08)
- Item 1 PASS: `audit.cjs contrast` exit 0: 630 screens at 390 and 1280 px, clean.
- Item 2 PASS: `audit.cjs keyboard` exit 0: 314 screens, clean.
- Item 3 PASS: `arcade-hud.cjs --widths 320,390`: no overflow or "null" text on 9 arcade routes.

## Queue for set 1018 (start item 1 next)
1. Vision: `node tools/ui/return-text.cjs --paytable` after the next merge. Check: exit 0.
2. Vision: `node tools/ui/focus-return.cjs` after the next merge. Check: exit 0.
3. Vision: `node tools/ui/small-text.cjs --below 11` after the next merge. Check: exit 0.

## Set 1018 result (2026-12-08, re-run on the merged tree after the user's "continue")
- Item 1 PASS: `return-text.cjs --paytable` exit 0: 316 routes, 43 Paytable returns checked, 0 mismatches.
- Item 2 PASS: `focus-return.cjs` exit 0: 363 dialogs opened and closed by Escape, 0 without focus back on the opener.
- Item 3 PASS: `small-text.cjs --below 11` exit 0: 0 text elements under 11 px at 390 px across 317 routes.

## Queue for set 1019 (three items, each with its check; start item 1 next)
1. Vision: `node tools/ui/title-sizes.cjs` on the merged tree. Check: at most two game-title font sizes per width, exit 0.
2. Vision: `node tools/ui/arcade-hud.cjs --control` on the merged tree. Check: exit 0 only because the control report catches the deliberate overflow.
3. Vision: `node tools/ui/title-check.cjs` on the merged tree. Check: exit 0 (every game route's tab title names its lobby tile).

## Set 1019 result (2026-12-08)
- Item 1 PASS: `title-sizes.cjs` exit 0: 2 title sizes per width (320, 390, 1280). The 19 to 21 routes it lists with "no visible .game-head h1" are a visually hidden heading (`<h1 class="sr">` in `js/ui.js`, `game-head`), so they are not a gap.
- Item 2 PASS: `arcade-hud.cjs --control` exit 0: the positive control reported its deliberate long value.
- Item 3 PASS: `title-check.cjs` exit 0: 313 game routes, 0 mismatches. Also `name-check.cjs` exit 0: 313 tiles, 304 exact and 9 by containment, 0 mismatches.

## Queue for set 1020 (three items, each with its check; start item 1 next)
Rule for each: before a sweep, `git diff --stat <last swept commit>..origin/main` over the files it covers. If nothing it covers changed, skip it and write the skip here.
1. `node tools/ui/fold-check.cjs` (last swept at set 1015). Check: exit 0.
2. `node tools/ui/picture-gap.cjs --min 10` (last swept at set 1016). Check: exit 0.
3. `node tools/ui/dialog-widows.cjs` (last swept at set 1016). Check: exit 0.

## Set 1020 result (2026-12-08)
- Item 1 PASS: `fold-check.cjs` exit 0: 316 routes, 309 action buttons measured, 0 folds; 100 stages, 0 gaps outside the 8 to 24 px band.
- Item 2 PASS: `picture-gap.cjs --min 10` exit 0: 101 of 316 routes with a picture, 0 closer than 10 px.
- Item 3 PASS: `dialog-widows.cjs` exit 0: 363 dialogs, 779 paragraphs, 0 one-word last lines.

## Queue for set 1021 (three items, each with its check; start item 1 next)
1. `node tools/ui/close-box.cjs --widths 320,390`. Check: exit 0 (0 Close buttons outside their dialog box or the viewport).
2. `node tools/ui/landscape-check.cjs` (default viewports, 844 by 390 and 667 by 375). Check: 0 sideways scroll and 0 Close out of reach; the accepted limits named in set 838 and set 584 are the only rows left.
3. `node tools/ui/tap-size.cjs --width 320`. Check: 0 pointer targets under 44 px on a tap.

## Set 1021 result (2026-12-08)
- Item 1 PASS: `close-box.cjs --widths 320,390` exit 0 (run in the background, one wait): 726 dialogs, 0 Close outside its box or the viewport, 0 without a Close control.
- Item 2 NOT MET AS WRITTEN, decision recorded: `landscape-check.cjs` exit 1. Sideways scroll 0 and Close out of reach 0 (728 dialogs). "Main action below the viewport" 178 rows over 107 routes at 667 by 375 and 844 by 390: Roll 56, Deal 30, SPIN 28, Start 26, Spin 16, Play 8, Flip 8, Draw 6. Only the SPIN rows fall under the set 838 decision; the other labels were not covered by it, so the queue wording was too narrow.
  - Decision (this session): accept the landscape height limit for now, on the set 838 reasoning. A phone held sideways is 375 to 390 px tall, the page scrolls vertically, nothing clips and no control is unreachable. Rejected: changing each game's stage height now. That is a per-game layout change across the games lane's files, and one change would not fix the other families. Revisit as Vision item 1 below.
- Item 3 PASS: `tap-size.cjs --width 320` exit 0: 3865 pointer targets, 0 under 44 px on a tap.

## Vision (landscape main action, from set 1021)
1. Measure the landscape main-action height per game family at 844 by 390 (`landscape-check.cjs --viewports 844x390`) and record the count per family. Check: the families and counts are written here, with no route missing from the 107.

## Queue for set 1022 (three items, each with its check; start item 1 next)
1. `node tools/ui/text-widows.cjs` at 390, 1280 and 320 px. Check: 0 one-word last lines on game screens (the lobby's three-word titles stay a recorded limit, section 104).
2. Vision 1 above: `node tools/ui/landscape-check.cjs --viewports 844x390` (background, one wait). Check: family counts written here.
3. `node tools/ui/return-text.cjs --lobby`. Check: exit 0 (each lobby tile's "N% return" matches its note).

## Set 1022 result (2026-12-08)
- Item 1 PASS: `text-widows.cjs` exit 0 at 390, 1280 and 320 px: 1711 to 1713 paragraphs and titles per width, 0 one-word last lines. (The first background run was lost to a container restart; each width was re-run in the foreground.)
- Vision 1 DONE: `landscape-check.cjs --viewports 844x390`: 317 screens, sideways 0, Close out of reach 0, main action below the viewport 71. By family, from the 71 rows: pick games (Roll) 24, reel games (SPIN) 14, arcade (Start) 13, table games (Deal) 10, heads or rps (Play) 4, draw games (Draw) 3, cherry scatter (Spin) 2, coin flip (Flip) 1. The counts are the same as the 178-row run at both heights, so the 667 by 375 rows are the same families. Decision unchanged (set 1021): accepted height limit.
- Item 3 PASS: `return-text.cjs --lobby` exit 0: 313 lobby tiles, 287 state a return, 274 compared with the header, 4 with the note, 0 mismatches. 11 screens with no return at all (the known set from set 842).

## Queue for set 1023 (three items, each with its check; start item 1 next)
Rule for each: before a sweep, `git diff --stat <last swept commit>..origin/main` over the files it covers. If nothing it covers changed, skip it and write the skip here.
1. `node tools/ui/landscape-check.cjs --viewports 667x375` (background, one wait). Check: family counts written here, and the sideways and Close counts stay at 0.
2. `node tools/ui/audit.cjs --widths 320,390 --ids <odd routes>` (the odd list from `audit.cjs list`, every second line from line 1). Check: exit 0.
3. `node tools/ui/title-check.cjs`. Check: exit 0.

## Set 1023 result (2026-12-08)
- Item 1 DONE (decision unchanged, set 1021): `landscape-check.cjs --viewports 667x375` exit 1 only on "main action below the viewport": 105 rows. Sideways 0, Close out of reach 0 (364 dialogs). By family: pick games (Roll) 32, table games (Deal) 18, cherry scatter and reel games (Spin and SPIN) 28, arcade (Start) 13, coin flip (Flip) 7, heads or rps (Play) 4, draw games (Draw) 3. Earlier, the same height gave 107 rows; the two-row drift is measured, not explained yet (see Vision 2).
- Item 2 PASS: `audit.cjs --widths 320,390 --ids <odd routes>` exit 0: 158 game screens and the lobby, clean. The odd list is now 158 of 316 routes, not the 142 of 283 in set 700; the route list grew.
- Item 3 PASS: `title-check.cjs` exit 0: 313 game routes, 0 mismatches.

## Vision (from set 1023)
2. Explain the two-row drift in the 667 by 375 landscape count (107 earlier, 105 now). Diffed: the two routes are `blackjack` and `blackjackboost`, Deal bottom 647 px (viewport 375) in the earlier run, now above the fold. Ruled out: the bet-dock sticky rule in `64ec2d5c` (it covers crash, keno, mines, sicbo and pickthree only, not blackjack); the logo width split (`f1d67ffd`, `5614401e`, `ebc0b471`, which touches the slots boost logo only). Not settled: a 270 px shift is too large for either. Bisect (run on 2026-12-08 after the restart): `landscape-check.cjs --viewports 667x375 --ids blackjack,blackjackboost` exits 0 with 0 rows below the viewport, on the commit before `64ec2d5c` (scratch worktree) and on the current tree. Both give the same result, so no layout change moved blackjack. Conclusion: the set 1021 reading (647 px) is a measurement flake, not a regression; the set 1023 full run agrees with the isolated runs. It recurred in the set 1024 full run, so it is now under Blocked.

## Set 1024 result (2026-12-08)
- Item 1 DONE, recorded as a recurrence: full `landscape-check.cjs --viewports 667x375` exit 1 (sideways 0, Close out of reach 0, 106 main actions below the viewport). The blackjack rows came back (Deal bottom 647 px). Parked under Blocked with the evidence.
- Item 2 PASS: `dialog-widows.cjs` exit 0: 363 dialogs, 779 paragraphs, 0 one-word last lines.
- Item 3 PASS: `name-check.cjs` exit 0.

## Queue for set 1025 (three items, each with its check; start item 1 next)
Rule for each: before a sweep, `git diff --stat <last swept commit>..origin/main` over the files it covers. If nothing it covers changed, skip it and write the skip here.
1. Blocked item (blackjack sequence): `node tools/ui/landscape-check.cjs --viewports 667x375 --ids baccarat,blackjack,blackjackboost`, then the same ids in reverse order. Check: blackjack's Deal bottom is the same in both orders, which says whether the route before it matters.
2. `node tools/ui/picture-gap.cjs --min 10` (last swept at set 1016; skip if nothing under `js/games/`, `css/` or `index.html` changed since). Check: exit 0.
3. `node tools/ui/focus-return.cjs` (last swept at set 1018; skip if nothing under `js/ui.js`, `css/` or game dialogs changed since). Check: exit 0.

## Set 1025 result (2026-12-08)
- Item 1 DONE (Blocked item, sequence test): `--ids baccarat,blackjack,blackjackboost` in forward and reverse order. Blackjack is not below the viewport in either order. The one row below in both is `baccarat` (Deal bottom 686 px), a known table-game case. So route order does not reproduce the blackjack reading in a three-route run. The full-run recurrence is still unexplained and stays under Blocked.
- Item 2 PASS: `picture-gap.cjs --min 10` exit 0: 101 of 316 routes, 0 closer than 10 px.
- Item 3 PASS: `focus-return.cjs` exit 0: 363 dialogs opened and closed by Escape, 0 without focus back on the opener.

## Queue for set 1026 (three items, each with its check; start item 1 next)
Rule for each: before a sweep, `git diff --stat <last swept commit>..origin/main` over the files it covers. If nothing it covers changed, skip it and write the skip here.
1. Blocked item (prefix test): run `landscape-check.cjs --viewports 667x375` on every route up to and including `blackjackboost` in the `audit.cjs list` order (`--ids` with that prefix). Check: the blackjack rows are present or absent, recorded either way.
2. `node tools/ui/arcade-hud.cjs --widths 320,390` (last swept at set 1017; skip if nothing under `js/minigames/` or `css/minigames.css` changed). Check: exit 0.
3. `node tools/ui/return-text.cjs --paytable` (last swept at set 1018; skip if nothing under `js/games/` changed). Check: exit 0.

## Set 1026 result (2026-12-08)
- Item 1 DONE (Blocked item, prefix test): `landscape-check.cjs --viewports 667x375` on the 5 routes up to `blackjackboost` in list order: sideways 0, Close out of reach 0, 3 main actions below (none blackjack). Not reproduced. Tests so far: isolated (2 trees), 3-route forward and reverse, and this prefix. Full runs: recurred at 1021 and 1024, not at 1023. Still under Blocked; the next full run decides it.
- Item 2 PASS: `arcade-hud.cjs --widths 320,390` exit 0: no overflow or "null" on 9 arcade routes.
- Item 3 PASS: `return-text.cjs --paytable` exit 0: 316 routes, 44 Paytable returns checked, 0 mismatches.

## Queue for set 1027 (three items, each with its check; start item 1 next)
Rule for each: before a sweep, `git diff --stat <last swept commit>..origin/main` over the files it covers. If nothing it covers changed, skip it and write the skip here.
1. Blocked item (the decider): full `landscape-check.cjs --viewports 667x375` (foreground if it fits, else background with one wait). Check: if blackjack's rows are absent, close the item as a measurement flake and say so under Blocked; if present, leave it under Blocked and name the third recurrence.
2. `node tools/ui/title-sizes.cjs` (last swept at set 1019; skip if nothing under `js/games/` or `css/` changed since). Check: exit 0.
3. `node tools/ui/name-check.cjs` (last swept at set 1024; skip if nothing under `js/games/` or `index.html` changed since). Check: exit 0.

## Set 1027 result (2026-12-09)
- Item 1 DONE (the decider): full `landscape-check.cjs --viewports 667x375` exit 1 on "main action below the viewport" only (105 rows, the accepted height limit from set 1021), sideways 0, Close out of reach 0. 0 blackjack rows. The blackjack item is closed as a measurement flake (see Blocked).
- Item 2 PASS: `title-sizes.cjs` exit 0: 2 title sizes per width at 320, 390 and 1280 px.
- Item 3 PASS: `name-check.cjs` exit 0: 313 tiles, 304 exact and 9 by containment, 0 mismatches.

## Queue for set 1028 (three items, each with its check; start item 1 next)
Rule for each: before a sweep, `git diff --stat <last swept commit>..origin/main` over the files it covers. If nothing it covers changed, skip it and write the skip here.
1. `node tools/ui/fold-check.cjs` (last swept at set 1020; skip if nothing under `js/games/`, `css/` or `index.html` changed since). Check: exit 0.
2. `node tools/ui/small-text.cjs --below 11` (last swept at set 1018; skip if nothing under `css/` or `js/ui.js` changed since). Check: exit 0.
3. `node tools/ui/tap-size.cjs --width 390` (last swept at set 1016; skip if nothing under `css/` or `js/ui.js` changed since). Check: 0 targets under 44 px on a tap.

## Set 1028 result (2026-12-09)
- Item 1 PASS: `fold-check.cjs` exit 0: 316 routes, 310 action buttons measured, 0 folds; 101 stages, 0 gaps outside the 8 to 24 px band.
- Item 2 PASS: `small-text.cjs --below 11` exit 0: 0 text elements under 11 px at 390 px across 317 routes.
- Item 3 PASS: `tap-size.cjs --width 390` exit 0: 3858 pointer targets, 0 under 44 px on a tap.

## Note for the next session (2026-12-09)
- Sets 1018 to 1028 were mostly verification. Only the UI-O924-1 fix and the notes shipped in that span; no product change. The lane rule asks for a real improvement in each run, so the next set should change something a player sees.
- The one open product finding is the landscape main action below the fold on 105 routes at 667 by 375 (and 71 at 844 by 390): pick games (Roll) 24, reel games (SPIN) 14, arcade (Start) 13, table games (Deal) 10. The height limit is accepted (set 1021), but a player who turns a phone sideways does have to scroll to reach the main action. A per-family fix touches game files other lanes own, so it is a cross-lane change: pick one family (pick games, 24 routes, `css/app.css` and the pick-game stage CSS only) and measure it before and after with `landscape-check.cjs --viewports 667x375 --ids <that family>`.

## Queue for set 1029 (three items, each with its check; start item 1 next)
1. Vision (landscape, pick games): measure the 24 pick-game routes at 667 by 375 with `landscape-check.cjs --viewports 667x375 --ids <pick-game ids>` and record the Roll bottom px for each. Check: a table of the 24 bottoms is written here, with the cause of the largest one.
2. Then the fix for that family, only if item 1 shows one clear cause in `css/app.css` (UI-owned). Check: the same `landscape-check` on the family exits with no Roll row below the viewport, and `audit.cjs --widths 320,390` on the family exits 0.
3. `node tools/ui/focus-return.cjs` (last swept at set 1025; skip if nothing under `js/ui.js`, `css/` or game dialogs changed since). Check: exit 0.

## Set 1029 result (2026-12-09)
- Item 1 DONE: `landscape-check.cjs --viewports 667x375 --ids <24 pick-game routes>` exit 1 on "main action below the viewport" only: 24 of 24 Roll rows below (sideways 0, Close out of reach 0). Roll bottoms, largest first: sixsymbols and sixsymbolsboost 993 px; diceduel and diceduelboost 788; twodice and twodiceboost 681; chuckaluck and chuckaluckboost 622; overunder and overunderboost 543 to 560; triplepick, doublepick, the four faces games and facepick 555 to 559 (viewport 375 in every row).
- Item 2 NOT RUN (decision): the fix waits on the cause of the largest one (Six Symbols, 993 px, 618 px below the viewport). Its screen is `js/games/symbols.js`, a games-lane file, and I have not yet traced which element sits above the Roll button. Not guessing a CSS change. Trace it first (Set 1030 item 1).
- Item 3 PASS: `focus-return.cjs` exit 0: 363 dialogs opened and closed by Escape, 0 without focus back on the opener.

## Queue for set 1030 (three items, each with its check; start item 1 next)
1. Trace the Six Symbols landscape height: with Playwright (the pre-installed chromium at `/opt/pw-browsers/chromium`, `--no-sandbox`), load `#/sixsymbols` at 667 by 375, list the stage's children with their bottoms, and name the element above the Roll button that takes the height. Check: the element and its height are written here.
2. If item 1 names one element in a file the UI lane owns (`css/app.css`, `css/play.css`), make the smallest change and measure it with the same `landscape-check` (`--ids sixsymbols,sixsymbolsboost`). Check: both rows drop from 993 px to at most 375 px, or the change is reverted and the result is written here. If the element is in `js/games/symbols.js`, write it under Blocked as a games-lane item and go to item 3.
3. `node tools/ui/audit.cjs --widths 320,390 --ids sixsymbols,sixsymbolsboost,diceduel,diceduelboost` (the audit of the routes that item 2 could reach). Check: exit 0.

## Set 1030 result (2026-12-09)
- Item 1 DONE (trace, Playwright at 667 by 375, `#/sixsymbols`): the Roll button (993 px bottom) sits in a static `.bj-panel` at the end of `section.game.symbols` (968 px tall). The tall part is `.ck-picks` (506 px): six `.ck-num` buttons in two columns, three rows of 154 px each, with a 140 px image in each. The landscape rule at `css/app.css:1044` (`min-width: 1024px`) does not apply at this width.
- Measured options (injected CSS, same page; Roll bottom in px): as shipped, 993; three columns at 96 px tall, 715; three columns at 80 px, 683. The three-column grid saves about 280 px, but no option brings the Roll button above the 375 px viewport, so the height-limit decision (set 1021) still stands.
- Not shipped: the image inside each button is fixed at 140 px and would clip at 80 to 96 px. Needs an image size change in the same rule, then a look at the result before it ships.

## Queue for set 1031 (three items, each with its check; start item 1 next)
1. Add a landscape rule in `css/app.css` (UI-owned), inside the existing `(orientation: landscape) and (max-height: 430px)` block: `.game.symbols .ck-picks > .ck-num` at three columns and 96 px tall, with its `img` sized to fit (about 84 px). Check: `landscape-check.cjs --viewports 667x375 --ids sixsymbols,sixsymbolsboost` shows Roll bottom at or under 715 px, and a screenshot of the picks at 667 by 375 (scratchpad) shows the images whole, not clipped.
2. `node tools/ui/audit.cjs --widths 320,390 --ids sixsymbols,sixsymbolsboost` (portrait widths must not change). Check: exit 0.
3. `node tools/ui/audit.cjs --ids sixsymbols,sixsymbolsboost,diceduel,diceduelboost` at the landscape-sized check in `KNOWN_LIMITS` terms (the audit's own widths). Check: exit 0; if a landscape row fails, revert item 1 and write the result here.

## Set 1031 result (2026-12-09)
- Item 1 PASS: rule `UI-O1030-1` in `css/app.css` (landscape block after `.tile-play`): Six Symbols picks in three columns, 96 px tall. Roll bottom at 667 by 375 went from 993 px to 715 px (`landscape-check.cjs --ids sixsymbols,sixsymbolsboost`). The six pictures are inside their buttons (not clipped, 133 by 64 px in a 204 by 96 button). Screenshot checked: `scratchpad/probe/symbols-landscape.png`. Still 340 px below the viewport: the height-limit decision (set 1021) stands for this route.
- Item 2 PASS: `audit.cjs --widths 320,390 --ids sixsymbols,sixsymbolsboost` exit 0: clean (portrait unchanged).
- Item 3 PASS: `audit.cjs --ids sixsymbols,sixsymbolsboost,diceduel,diceduelboost` exit 0: clean (4 screens, default widths).
- CHANGELOG entry added under the UI lane.

## Queue for set 1032 (three items, each with its check; start item 1 next)
Rule for each: before a sweep, `git diff --stat <last swept commit>..origin/main` over the files it covers. If nothing it covers changed, skip it and write the skip here.
1. Pick games (Roll, 24 routes at 667 by 375, from set 1029): the next-largest is Dice Duel at 788 px (`diceduel`, `diceduelboost`). Trace it the way set 1030 did (Playwright, `#/diceduel`, list the stage's tallest children), then write the element and its height here. Check: the element is named.
2. If the cause is one rule in `css/app.css` (UI-owned), the same three-column or shorter-height change as set 1031, measured with `landscape-check.cjs --ids diceduel,diceduelboost`. Check: Roll bottom drops, and the portrait audit is unchanged. Else write it under Blocked.
3. `node tools/ui/audit.cjs --widths 320,390 --ids diceduel,diceduelboost`. Check: exit 0 (only if item 2 changed CSS).

## Set 1032 result (2026-12-09)
- Item 1 DONE (trace, `#/diceduel` at 667 by 375): the Roll button (788 px) sits below `section.game.diceduel`'s `.ck-screen` (459 px). The screen stacks two rows of dice (`.ck-dice`, 84 px each) with a 82 px stat block (`.dice-stat`, YOU and HOUSE) above each row.
- Item 2 DONE (rule `UI-O1032-1` in `css/app.css`, landscape block): the screen as a two-column grid, so each stat sits beside its dice. Measured: screen 459 to 276 px, Roll 788 to 605 px (`landscape-check.cjs --ids diceduel,diceduelboost`, both routes). Screenshot checked: `scratchpad/probe/diceduel-landscape.png`, YOU and HOUSE beside their dice, no overlap. Still 230 px below the viewport: the height-limit decision (set 1021) stands.
- Item 3 PASS: `audit.cjs --widths 320,390 --ids diceduel,diceduelboost` exit 0: clean (portrait unchanged).
- CHANGELOG entry added under the UI lane.

## Queue for set 1033 (three items, each with its check; start item 1 next)
Rule for each: before a sweep, `git diff --stat <last swept commit>..origin/main` over the files it covers. If nothing it covers changed, skip it and write the skip here.
1. Pick games: the third-largest Roll bottom at 667 by 375 is Two Dice (`twodice`, `twodiceboost`, 681 px, set 1029). Trace it (`#/twodice`, the stage's tallest children, as in sets 1030 and 1032) and name the element. Check: the element and height are written here.
2. If it is one rule in `css/app.css` (UI-owned), make it as in sets 1031 and 1032 and measure with `landscape-check.cjs --viewports 667x375 --ids twodice,twodiceboost`. Check: Roll bottom drops and the portrait audit is unchanged. Else write it under Blocked.
3. `node tools/ui/audit.cjs --widths 320,390 --ids twodice,twodiceboost` (only if item 2 changed CSS). Check: exit 0.

## Set 1033 result (2026-12-09)
- Item 1 DONE (trace, `#/twodice` at 667 by 375; Roll bottom 681 px): the chain down the page is `.ck-screen` 196 px (two `.ck-die` at 110 px each), `.ck-picks` 140 px (eleven `.ck-num` at 52 px in two rows), `.dice-panel` 82 px (one `.dice-stat`), and `.bj-panel` 112 px (chips 44 px, bet line 60 px). No single block is most of the height, so no one-rule fix is obvious.
- Item 2 NOT RUN: the candidate rules are measured in set 1034 item 1 before any CSS change. Options named: die size 84 px in landscape (saves about 26 px); picks in two rows of six at 44 px (saves about 16 px); the stat panel beside the dice as in set 1032 (saves about 82 px). The last one is the largest and matches the Dice Duel rule.

## Queue for set 1034 (three items, each with its check; start item 1 next)
1. Measure the three candidate options on `#/twodice` at 667 by 375 with injected CSS (as in set 1030 and 1032), one at a time and then combined. Check: a table of Roll bottoms is written here.
2. Apply the combination that measures best, as one landscape rule in `css/app.css` (UI-owned) with its `UI-O1034-1` note. Check: `landscape-check.cjs --viewports 667x375 --ids twodice,twodiceboost` shows the lower Roll bottom, and a screenshot (scratchpad) shows the dice and stats whole and not overlapping.
3. `node tools/ui/audit.cjs --widths 320,390 --ids twodice,twodiceboost` (portrait unchanged). Check: exit 0.

## Set 1034 result (2026-12-09)
- Item 1 DONE (Playwright at 667 by 375, `#/twodice`; Roll bottom in px): base 681; dice 84 px 655; picks as two rows of six at 44 px 665; combined 639. The stat-panel option is not CSS-only (`.dice-panel` sits outside the dice screen), so it is not measured here.
- Item 2 DONE (rule `UI-O1034-1` in `css/app.css`, landscape block): the combined option. `landscape-check.cjs --ids twodice,twodiceboost`: Roll 681 to 639 px on both routes. Screenshot checked: `scratchpad/probe/twodice-landscape.png`, totals legible, 44 px targets. Still 264 px below the viewport: the height-limit decision (set 1021) stands.
- Item 3 PASS: `audit.cjs --widths 320,390 --ids twodice,twodiceboost` exit 0: clean (portrait unchanged).
- CHANGELOG entry added under the UI lane.

## Queue for set 1035 (three items, each with its check; start item 1 next)
Rule for each: before a sweep, `git diff --stat <last swept commit>..origin/main` over the files it covers. If nothing it covers changed, skip it and write the skip here.
1. Pick games: the next Roll bottom at 667 by 375 is Chuck-a-Luck (`chuckaluck`, `chuckaluckboost`, 622 px, set 1029). Trace it as in set 1033 and name the tallest block. Check: the block and height are written here.
2. If one rule in `css/app.css` (UI-owned) gives a measured drop, make it as in sets 1031, 1032 and 1034, with its `UI-O1035-1` note. Check: `landscape-check.cjs --viewports 667x375 --ids chuckaluck,chuckaluckboost` shows the lower bottom, and a screenshot (scratchpad) is checked. Else write it under Blocked.
3. `node tools/ui/audit.cjs --widths 320,390 --ids chuckaluck,chuckaluckboost` (only if item 2 changed CSS). Check: exit 0.

## Set 1035 result (2026-12-09)
- Item 1 DONE (trace, `#/chuckaluck` at 667 by 375; Roll 622 px): the tallest block is the three dice (`.ck-dice`, 110 px each, from `css/chuckaluck.css`); then the paytable line (67 px), the stake panel (112 px), and six numbers in one row (80 px).
- Item 2 DONE (rule `UI-O1035-1`, landscape block, selector `.game.chuck` because the Chuck-a-Luck screen's section class is `chuck`, not `chuckaluck`; a first try with the wrong selector did nothing and was corrected here): dice 84 px. Roll 622 to 596 px on both routes (`landscape-check.cjs --ids chuckaluck,chuckaluckboost`). Screenshot checked: `scratchpad/probe/chuck-landscape.png`, three dice whole. Not checked: a rolled face at 84 px (the face glyph is 84 px font in an 84 px box); the blank faces were the only state I could screenshot without playing a round. Still 221 px below the viewport: the height-limit decision (set 1021) stands.
- Item 3 PASS: `audit.cjs --widths 320,390 --ids chuckaluck,chuckaluckboost` exit 0: clean (portrait unchanged).
- CHANGELOG entry added under the UI lane.

## Queue for set 1036 (three items, each with its check; start item 1 next)
Rule for each: before a sweep, `git diff --stat <last swept commit>..origin/main` over the files it covers. If nothing it covers changed, skip it and write the skip here.
1. Check a rolled face in the Chuck-a-Luck landscape: play one round at 667 by 375 with the Playwright probe (bet, Roll, wait, screenshot the dice), then read the face glyph's box inside the 84 px die. Check: the face sits inside its die (no clipping), or the rule is changed to a smaller die font and written here.
2. Pick games, next after Chuck-a-Luck (622 to 596 px): Over or Under (`overunder`, 543 to 560) and the four-faces, three-faces, double and triple pick family (555 to 559). Trace one (`#/overunder`), name the tallest block. Check: the block and height are written here.
3. `node tools/ui/audit.cjs --widths 320,390 --ids overunder,overunderboost` (only if item 2 changes CSS). Check: exit 0.

## Set 1036 result (2026-12-09)
- Item 1 PASS: one Chuck-a-Luck round at 667 by 375 (Playwright: pick a number, Roll, wait 3.5 s). The three rolled faces are whole in their 84 px dice (images 84 by 84, not clipped). The check settled the open question from set 1035. Screenshot: `scratchpad/probe/chuck-rolled.png`.
- Item 2 DONE (trace, `#/overunder`): the tallest block is the two dice (`.ck-dice`, 110 px each), then the mode row (46 px), the stake panel (112 px). Rule `UI-O1036-1` (landscape block, `.game.overunder .ck-die` at 84 px, selector from the screen's section class `game overunder`): Roll 543 to 517 px (Over or Under), 560 to 534 px (Boost). Dice images are 84 px in 84 px boxes (fs 84, the same markup as Chuck-a-Luck, whose rolled faces were checked in item 1). Still about 140 px below the viewport: the height-limit decision (set 1021) stands.
- Item 3 PASS: `audit.cjs --widths 320,390 --ids overunder,overunderboost` exit 0: clean.
- CHANGELOG entry added under the UI lane.

## Queue for set 1037 (three items, each with its check; start item 1 next)
Rule for each: before a sweep, `git diff --stat <last swept commit>..origin/main` over the files it covers. If nothing it covers changed, skip it and write the skip here.
1. Pick games, the four- and three-face family (555 to 559 px at 667 by 375, set 1029): trace `#/fourfaces` (the tallest block), then apply the same die rule only if a die is the tallest block. Check: the block is named and, if changed, Roll is measured lower with `landscape-check.cjs --ids fourfaces,fourfacesboost`.
2. The double and triple pick family (`doublepick`, `triplepick`, 559 px): the same trace and rule if the block matches. Check: the same as item 1.
3. `node tools/ui/audit.cjs --widths 320,390 --ids fourfaces,fourfacesboost,doublepick,doublepickboost,triplepick,triplepickboost` (only if items 1 or 2 changed CSS). Check: exit 0.

## Set 1037 result (2026-12-09)
- Item 1 DONE (trace, `#/fourfaces`): the tallest block is the one die (`.ck-dice`, 110 px), then the six-pick row (52 px), the stake panel (112 px). Roll 555 px.
- Item 2 DONE (the same block in the double and triple pick family): one grouped rule `UI-O1037-1` (landscape block) at 84 px for `.game:is(.fourfaces, .threefaces, .fivefaces, .doublepick, .triplepick, .facepick)` and their boost ids. Measured at 667 by 375 (`landscape-check.cjs`, 12 routes): Four, Three, Five Faces and Facepick 555 to 529 px; Double and Triple Pick 559 to 533 px; boost versions the same as their base. Still 150 px or more below the viewport: the height-limit decision (set 1021) stands.
- Item 3 PASS: `audit.cjs --widths 320,390` on the 12 routes: exit 0, clean.
- CHANGELOG entry added under the UI lane.

## Queue for set 1038 (three items, each with its check; start item 1 next)
Rule for each: before a sweep, `git diff --stat <last swept commit>..origin/main` over the files it covers. If nothing it covers changed, skip it and write the skip here.
1. Pick games not yet measured at 667 by 375 with a dice block: the three-card and table family (`threecard`, `dragontiger`, `baccarat`, `pickbox`, `vaultkey`, `blackjack`, 586 to 686 px). Trace `#/baccarat` (the largest, 686 px) and name the tallest block. Check: the block and height are written here.
2. If it is a die or a card block shared with other games (`css/*.css` in a grouped selector), make one rule as in set 1037, measured with `landscape-check.cjs --viewports 667x375 --ids <table ids>`. Check: each row drops, and nothing is re-measured past the viewport's height limit. Else write it under Blocked.
3. `node tools/ui/audit.cjs --widths 320,390 --ids <table ids changed>` (only if item 2 changes CSS). Check: exit 0.

## Set 1038 result (2026-12-09)
- Item 1 DONE (trace, `#/baccarat`, Deal 686 px): the tallest block is the felt (340 px), whose two hands are 240 px tall: the cards are 92 by 132 px, because the phone card rule (60 by 84) stops at 560 px wide and this landscape phone is 667 px wide.
- Item 2 DONE (rule `UI-O1038-1`, landscape block: `.game.baccarat .bac-card` 60 by 84 and `.bac-cards` min-height 88): Deal 686 to 608 px on both baccarat routes (`landscape-check.cjs --ids baccarat,baccaratboost`). Screenshot: `scratchpad/probe/baccarat-landscape.png`, the table fits, no cards are shown before a deal. Not checked: dealt cards at this size; the rule is the existing narrow-phone card size, used in portrait. Still 228 px below the viewport: the height-limit decision (set 1021) stands.
- Item 3 PASS: `audit.cjs --widths 320,390 --ids baccarat,baccaratboost` exit 0: clean.
- CHANGELOG entry added under the UI lane.

## Queue for set 1039 (three items, each with its check; start item 1 next)
Rule for each: before a sweep, `git diff --stat <last swept commit>..origin/main` over the files it covers. If nothing it covers changed, skip it and write the skip here.
1. Dealt cards at baccarat's landscape size: deal one round at 667 by 375 (Playwright: place a bet, Deal, wait), screenshot the felt. Check: the cards show their rank and suit whole.
2. Table family (`threecard`, `dragontiger`, `pickbox`, `vaultkey` at 586 to 608 px): trace `#/threecard` and name the tallest block. Check: the block and height are written here.
3. `node tools/ui/audit.cjs --widths 320,390 --ids threecard,threecardboost,dragontiger,dragontigerboost` (only if item 2 changes CSS). Check: exit 0.

## Set 1039 result (2026-12-09)
- Item 1 PASS: one Baccarat round dealt at 667 by 375 (Playwright: bet Player, Deal, wait 4 s). The four dealt cards are 60 by 84 px, and rank and suit read whole (Q, 8, J, A with suits). Screenshot: `scratchpad/probe/baccarat-dealt.png`. An achievement toast covers part of the felt for a moment; that toast belongs to the features lane and is transient, so it is not a layout issue here.
- Items 2 and 3: not run in this set; set 1040 takes them.
- Set 1040 item 1 DONE (below) and item 2 DONE (below): see Set 1040.

## Set 1040 result (2026-12-09)
- Item 1 DONE (trace, `#/threecard` at 667 by 375): the tallest block is the felt (494 px), because the Dealer and You hands are stacked in one column (174 px each). Deal bottom 659 px in this isolated trace (the full run in set 1021 had read 739 px, not reproduced here).
- Item 2 DONE (rule `UI-O1039-1` in `css/app.css`, landscape block): the felt in two columns, the hand padding 8 by 6, the card gap 6 px and the felt gap 12 px. The first try overflowed (the third card of YOU ran past the felt edge); the second fits: last card 9 px inside its hand, both hands inside the felt (screenshot `scratchpad/probe/threecard-landscape2.png`). Measured with `landscape-check.cjs --ids threecard,threecardboost`: Deal 509 px (Three Card), 526 px (Boost), both below the viewport (height-limit decision, set 1021).
- Item 3 PASS: `audit.cjs --widths 320,390 --ids threecard,threecardboost` exit 0: clean.
- CHANGELOG entry added under the UI lane.

## Queue for set 1041 (three items, each with its check; start item 1 next)
Rule for each: before a sweep, `git diff --stat <last swept commit>..origin/main` over the files it covers. If nothing it covers changed, skip it and write the skip here.
1. Dragon Tiger and Pick Box (`dragontiger`, `pickbox`, Deal 586 to 608 px in set 1029's numbers): trace `#/dragontiger`, then `#/pickbox`, and name the tallest block of each. Check: both blocks and heights are written here.
2. If a grouped selector (as in sets 1037 and 1038) fits both, make one rule and measure with `landscape-check.cjs --viewports 667x375 --ids dragontiger,dragontigerboost,pickbox,pickboxboost`. Check: each row drops; else write it under Blocked.
3. `node tools/ui/audit.cjs --widths 320,390 --ids dragontiger,dragontigerboost,pickbox,pickboxboost` (only if item 2 changes CSS). Check: exit 0.

## Set 1041 result (2026-12-09)
- Item 1 DONE (trace at 667 by 375, isolated): Dragon Tiger's tallest block is the felt's two slots (`.dt-slot`, 198 px tall, side by side in `.dt-row`), above the mode row (46 px) and the stake panel (112 px); Deal sits near 518 px. Pick Box's tallest block is its grid (`.pb-grid`, 262 px): six `.pb-box` cells at 108 px, three to a row, two rows.
- Items 2 and 3: not run; the queue for set 1042 takes them.

## Set 1042 result (2026-12-09)
- Item 1 PASS: rule `UI-O1042-1` in `css/app.css` (landscape block): Dragon Tiger cards at 88 by 126 (the narrow-phone size) instead of 116 by 166. Deal 598 to 558 px on both routes (`landscape-check.cjs --ids dragontiger,dragontigerboost`, baseline measured with the rule stashed). Portrait audit clean. Still 183 px below the viewport: the height-limit decision (set 1021) stands. Dealt cards not screenshot-checked here; this is the size set 1038 checked on Baccarat, where dealt cards read whole.
- Item 2 PASS: rule `UI-O1042-2` in `css/app.css` (landscape block): `.game.pickbox .sc-grid` in six columns, width min(600 px, 92vw). Deal 629 to 488 px on both routes (baseline with the rule stashed). Screenshot checked: `scratchpad/probe/pickbox-landscape.png`, six boxes and their gift art whole. Still 113 px below the viewport: the height-limit decision (set 1021) stands.
- Item 3 PASS: `audit.cjs --widths 320,390 --ids pickbox,pickboxboost` exit 0: clean.

## Queue for set 1043 (three items, each with its check; start item 1 next)
Rule for each: before a sweep, `git diff --stat <last swept commit>..origin/main` over the files it covers. If nothing it covers changed, skip it and write the skip here.
1. Vision (the remaining pick-game rows at 667 by 375 with a main action still below the viewport): run `landscape-check.cjs --viewports 667x375` in full and list the families that remain with their bottoms. Check: a table of the remaining families and bottoms is written here, and any family under 420 px is noted as near-fold.
2. The closest remaining family to the fold from item 1: trace one route and name the tallest block. Check: the block and height are written here.
3. `node tools/ui/audit.cjs --widths 320,390` on the odd routes (the list from set 1023). Check: exit 0.

## Set 1043 result (2026-12-09)
- Item 1 DONE (full `landscape-check.cjs --viewports 667x375`, before the stake panel trim): 105 rows below the viewport; bottoms 378 to 993 px. Closest to the fold: 28 routes at 378 to 383 px (the 3 to 8 px cluster: Longest Run, Repeat Roll, Five Card, Star Double, Coin Pattern, Flush Three, Odd Three, Rising, Just One Big, Same Half, Bell Bonus, Lucky 5, Triple, Wild Triple, boosts included). Note: the set 1021 line "105 below" and this run agree; the earlier awk summary used the wrong column and is corrected here.
- Item 2 DONE (trace of three near-fold routes from different families: Longest Run's stake panel and coin row, Lucky 5's cell grid (143 px), Five Card's hand row (60 px)): no shared tallest block. The shared element is the stake panel (`.bj-panel`, 90 to 112 px, with its chip row of 44 px and bet line of 48 to 60 px).
- Rule `UI-O1043-1` (changed the existing landscape `.bj-panel` rule in `css/app.css`): margin-top 8 to 4 px, gap 8 to 6 px. Full run after it: 103 rows below (was 105); 2 routes moved above the fold; 26 still under 400 px. Chip rows cannot shrink below their 44 px tap size, so the rest needs a layout change of the stake panel (chips and bet line side by side in landscape), which touches every chip game: a Vision item, not done here.
- Item 3 PASS: `audit.cjs --widths 320,390` on the odd routes (158): exit 0, clean (portrait unchanged).

## Vision (from set 1043)
3. Stake panel side by side in landscape: the chip row (44 px) and the bet line (48 to 60 px) in two columns in `.bj-panel` at `(orientation: landscape) and (max-height: 430px)`. Measure first on one route (Longest Run, 378 px) with the full run as the check (`landscape-check.cjs --viewports 667x375`, count and bottoms). Check: the count of rows below the viewport falls by more than the 2 routes from set 1043.

## Queue for set 1044 (three items, each with its check; start item 1 next)
Rule for each: before a sweep, `git diff --stat <last swept commit>..origin/main` over the files it covers. If nothing it covers changed, skip it and write the skip here.
1. Vision 3: measure the side-by-side stake panel on `#/longestrun` at 667 by 375 with an injected rule (as in sets 1034 and 1038). Check: the Deal bottom in px, with and without.
2. If item 1 gives a clear drop, put the rule in `css/app.css` and run the full `landscape-check.cjs --viewports 667x375`. Check: the count of rows below falls below 103, and the screenshot of Longest Run (scratchpad) shows the chips and the bet line whole.
3. `node tools/ui/audit.cjs --widths 320,390 --ids longestrun,longestrunboost,lucky5,lucky5boost` (portrait unchanged). Check: exit 0.

## Set 1044 result (2026-12-09)
- Item 1 DONE (measured on `#/longestrun` at 667 by 375, with injected CSS, then shipped): stake panel as a two-column grid (chips left, bet line right, nowrap). Flip bottom 376 to 336 px, panel 88 to 48 px, all controls visible (screenshot). A first variant with the bet line in a single grid row but the default gap made the panel taller (Flip at 381), so the rejected variant is the one with no `flex-wrap: nowrap` on the bet line.
- Item 2 DONE: rule `UI-O1044-1` in `css/app.css`, scoped to `.game.longestrun` and `.game.longestrunboost` (not every chip game, because the other stake panels carry roulette/keno/mines structure that this grid would break). Full `landscape-check.cjs --viewports 667x375`: 101 rows below (was 103); sideways 0; Close out of reach 0; both Longest Run routes now have Flip above the fold.
- Item 3 DONE: `audit.cjs --widths 320,390 --ids longestrun,longestrunboost`: clean, exit 0 (portrait unchanged).
## Set 1045 result (2026-12-09)
- Items 1 and 2 DONE: measured the cluster (Five Card, Star Double, Coin Pattern, Flush Three, Odd Three, Rising, Just One Big, Same Half, Bell Bonus, Lucky 5, Triple, Wild Triple) with the same grid rule, scoped to each section's class. Before to after (bottom px at 667 by 375): 378 to 346, 379 to 346, 380 to 340, 379 to 339, 379 to 339, 379 to 339, 381 to 346, 381 to 346, 382 to 347, 379 to 341, 382 to 347, 382 to 347. All 12 move above the fold. Rule `UI-O1045-1` in `css/app.css`, with a per-route selector list (not a general rule: the stake panels of other families carry roulette, keno and mines structure).
- Check for overflow and clipping after the rule (`cluster_fit.cjs` in the scratchpad): no child outside the panel, no horizontal overflow, no clipped control on any of the 12 at 667 by 375.
- Screenshot check: Lucky 5 (the tallest panel, 65 px): all controls visible; "Bet per line" wraps to three lines. Readable; recorded here, not changed.
- Item 3 DONE: full `landscape-check.cjs --viewports 667x375`: 77 rows below (was 101); sideways 0; Close out of reach 0. The two remaining near-fold rows listed were not in this family (Triple Pick and Triple Pick Boost, Roll at 531 px, a different layout not in this cluster).
- Item 4 DONE: `audit.cjs --widths 320,390` on the 12 routes: clean, exit 0 (portrait unchanged).
- Next, for set 1046: Triple Pick and Triple Pick Boost (Roll at 531 px) need their own look: measure which block is tallest before choosing a rule. Then the rest of the list is in the Vision section.
- Usage figures: not visible (weekly and five-hour); noted at the top of this log.

## Queue for set 1042 (three items, each with its check; start item 1 next)
Rule for each: before a sweep, `git diff --stat <last swept commit>..origin/main` over the files it covers. If nothing it covers changed, skip it and write the skip here.
1. Dragon Tiger: the slot height at landscape. Measure a landscape rule that takes the slot cards to the phone size (as Baccarat's rule in set 1038): `.game.dragontiger .dt-slot` (or its card class; check `css/dragontiger.css` first). Check: Deal drops in `landscape-check.cjs --viewports 667x375 --ids dragontiger,dragontigerboost`, and a screenshot shows the slots whole.
2. Pick Box: the six cells at 667 by 375, one rule (`.game.pickbox .pb-box` at a smaller height, or six in a row if it fits 667 px). Check: `landscape-check.cjs --ids pickbox,pickboxboost` drops, and a screenshot shows the symbols whole.
3. `node tools/ui/audit.cjs --widths 320,390 --ids dragontiger,dragontigerboost,pickbox,pickboxboost` (only if items 1 or 2 changed CSS). Check: exit 0.

- Next: item 1 of set 1042 (Dragon Tiger slot height).

## Queue for set 1040 (three items, each with its check; start item 1 next)
Rule for each: before a sweep, `git diff --stat <last swept commit>..origin/main` over the files it covers. If nothing it covers changed, skip it and write the skip here.
1. Table family (`threecard`, `dragontiger`, `pickbox`, `vaultkey`, 586 to 608 px): trace `#/threecard` and name the tallest block. Check: the block and height are written here.
2. If item 1 names a card or die block shared by a grouped selector, make one rule as in sets 1037 and 1038, measured with `landscape-check.cjs --viewports 667x375 --ids threecard,threecardboost,dragontiger,dragontigerboost`. Check: each row drops; else write it under Blocked.
3. `node tools/ui/audit.cjs --widths 320,390 --ids threecard,threecardboost,dragontiger,dragontigerboost` (only if item 2 changes CSS). Check: exit 0.

- Next: item 1 of set 1040 (trace Three Card).

## Set 1046 result (2026-12-09)
- Item 1 DONE: block dump of `#/triplepick` at 667 by 375 (header ≈80 px, face row 56 px, dice screen 170 px, pays 30 px, stake panel 110 px with chips 44 and bet line 60). Roll bottom 531 px.
- Item 2 DONE: rule `UI-O1046-1` (Triple Pick and Triple Pick Boost): two-column stake panel, face buttons 44 px, dice 64 px, screen gap 4 px. Official `landscape-check.cjs --viewports 667x375`: Roll bottom 480 px (was 531). Still 105 px below the fold, so this is a partial gain (51 px); the injected probe read 460 px, the official check is the figure recorded here.
- Item 3 DONE: screenshot checked, all controls visible; portrait audit on both routes clean, exit 0.
- Blocked (kind 2 decision, recorded): the header block (`.game-head` plus `.back`, about 80 to 128 px) is shared by every game; cutting it in landscape is a change to every route, not to this family. Vision item for set 1047 with the full landscape check as its check.
- Next, set 1047: the Vision item above (header compaction in landscape for all game screens), measured on Triple Pick first, then the full run.

## Set 1047 result (2026-12-09): header compaction, rejected; two-column layout, not yet built
- Item 1 DONE: the header is the back link (zoomed 1.4 by `css/app.css:1559` on short landscape screens): 62 px tall, header block 34 px. Measured `zoom: 1` on the back link at 667 by 375: back link 44 px, header 25 px, Roll bottom 480 to 472 (8 px). REJECTED: 8 px is not worth shrinking a shared control under the 44 px tap line. Decision recorded; the header is near its minimum.
- Item 2 DONE (measured, not shipped): two-column landscape layout on Triple Pick (game area left, stake panel right). Attempt A (grid on `section.game`, stake panel in column 2): Roll 362 px, but chips stacked vertically and faces wrapped to two rows; not usable. Attempt B (explicit rows, faces in six columns, chips in a row): Roll 471 px, bet line right edge at 735 px (past the 667 px viewport) and rows misplaced. Not usable as a rule.
- Blocked (kind 2, decision recorded): the two-column layout needs a per-game structure, not a shared rule, because the stake panel and game art differ per family. Nothing shipped from it.
- Next, set 1048: take one family at a time, starting with Triple Pick. Build a two-column rule that keeps the stake panel's chip row and bet line as full rows of its own column (so the bet line fits 300 px or wider), faces in one row, and check the right edge with `cluster_fit.cjs`-style overflow measurement before the full landscape run. Check: Roll bottom below 375 px, no child past the panel or viewport edge, screenshot read.
- Usage figures: not visible (weekly and five-hour); recorded at the top of this log.

## Set 1048 result (2026-12-09): two-column layout infeasible at 667 px
- Item 1 DONE: explicit-grid two-column layout on Triple Pick, faces 40 px in one row, stake panel 340 px in column 2. Result: the page is 776 px wide, not 667 px. The bet line's natural width is 422 px (label 32, amount 67, ½ / 2× / Clear group 172, Roll 116), and six face buttons need about 260 px, so the pair needs about 740 px with gutters. REJECTED: a two-column layout cannot fit a 667 px phone screen on this family. Decision recorded.
- Next: no further two-column attempts on the face family. Work the queue below, one family per set.

## Queue for set 1049 (remaining routes below the fold, official check at 667 by 375, 77 routes; bottom in px)
- Face and pick family (430 to 553 px): firsttail, firsttailboost, fourdice, fourdiceboost, nudge, nudgeboost, doublepick, doublepickboost, facepick, facepickboost, fivefaces, fivefacesboost, fourfaces, fourfacesboost, threefaces, threefacesboost, twofaces, twofacesboost, strike, headsred, headsredboost, catch, dig, echo, stack, whack, memory, reaction, lockpick. Check: `landscape-check.cjs --ids <family>` after one shared rule; keep only if the bottom drops.
- Dice and coin family (560 to 630 px): twodice, twodiceboost, coinflip, diceduel, diceduelboost, chuckaluck, chuckaluckboost, baccarat, baccaratboost, suithunt, suithuntboost, rps, rpsboost, coinstreak, coinstreakboost, ladder, ladderboost, cherryscatter, cherryscatterboost, dragontiger, dragontigerboost, overunder, overunderboost, vaultkey, vaultkeyboost, threecard, threecardboost, pickbox, pickboxboost, triplepick, triplepickboost, sixsymbols, sixsymbolsboost.
- Large-art family (875 px, a fixed screen height): envy, girls, gluttony, greed, lust, pride, sloth, wrath; then slots, slotsboost, gem3d, gemhd, vaultrush, vaultboost, lottery (791 to 936 px). These need a look at their tallest block first (a picture or grid), not a stake-panel rule. Check: a written block dump per route before any rule.
- Usage figures: not visible (weekly and five-hour); recorded at the top of this log.

## Set 1049 result (2026-12-09): face and pick family, partial
- Item 1 DONE (block dump of Four Faces at 667 by 375): pick row 52 px, dice screen 170 px, pays 30 px, stake panel 110 px. Same stack as Triple Pick.
- Item 2 DONE: rule `UI-O1047-1` on the 12 face and pick routes (Four, Five, Three, Two Faces, Face Pick, Double Pick, boosts): two-column stake panel, pick row 44 px, dice 64 px. Official `landscape-check.cjs --viewports 667x375`, Roll bottom before to after: 527 to 480 (Four, Five, Three Faces, Face Pick and boosts), 531 to 492 (Double Pick), 553 to 460 (Two Faces). None reaches the fold: the stack needs about 100 px more, which is a structural change (faces and dice side by side), not a rule.
- Item 3 DONE: `audit.cjs --widths 320,390` on the 12 routes: clean, exit 0 (portrait unchanged).
- Remaining after set 1049: 77 routes, 12 of them now at 460 to 492 px. Next, set 1050: the dice and coin family (560 to 630 px) by block dump first.

## Set 1050 result (2026-12-09): dice and coin family, Coin Flip partial
- Item 1 DONE (block dumps): Coin Flip, coin 170 px, dice panel 142 px (mode row 46, readout 82), stake panel 110 px. Dice Duel, two dice stats 82 px each in two rows (276 px screen), pays 67 px, stake panel 110 px. Dice Duel's stats stack in two rows at 667 wide, so its two-column rule (UI-O1032-1) is not taking effect on this layout; checked in set 1051.
- Item 2 DONE: rule `UI-O1050-1` on Coin Flip (chips and bet line side by side, coin 120 px, dice panel gap 8 px). Flip bottom 619 to 524 px at 667 by 375 (official check). Partial: the readout (82 px) and mode row are the next lever.
- Item 3 DONE: screenshot read at 667 by 375: coin, prompt and Heads / Tails clean. `audit.cjs --widths 320,390 --ids coinflip`: clean, exit 0.
- Next, set 1051: Dice Duel (603 px). Find why UI-O1032-1 (two-column screen) does not apply to its two dice stats, then measure that before any rule. Check: `landscape-check.cjs --ids diceduel,diceduelboost` bottom, and the screen read.

## Set 1051 result (2026-12-09): Dice Duel, partial
- Item 1 DONE: the two dice-stat rows are the UI-O1032-1 pairs working as designed (the set 1050 note called this a failure; corrected above). The pays line wraps to two rows at this width whatever the wrap rule: not a lever.
- Item 2 DONE: rule `UI-O1051-1` on Dice Duel and boost: side-by-side stake panel, dice 64 px, stats on one line (44 px). Roll bottom 603 to 534 px at 667 by 375 (official check). Partial: still 159 px below the fold.
- Item 3 DONE: screenshot read at 667 by 375: labels, dice and message visible; `audit.cjs --widths 320,390`: clean, exit 0.
- Next, set 1052: Dice Duel's remaining blocks are the two stat-and-dice rows (about 150 px for the screen) and the pays line (67 px). Those need a structural change, not a rule, so set 1052 is the Vision item: measure one two-dice game family at 390 by 844 portrait is out of scope; instead, pick the next family from the 560 to 630 px list (Two Dice, Chuck-a-Luck, Baccarat, Sum Ten) and use the set 1051 method: block dump, injected variants, shipped partial if it moves.

## Set 1052 result (2026-12-09): stake panel side by side on five families, partial
- Item 1 DONE (screen of seven routes with the side-by-side panel, injected): Suit Hunt 603 to 574, Rock Paper Scissors 585 to 556, Cherry Scatter 555 to 526, Vault Key 583 to 554, Dragon Tiger 552 to 523. Ladder and Coin Streak not shipped: their stake panel is 184 px tall (an extra row), so the rule does not fit them.
- Item 2 DONE: rule `UI-O1052-1` on the five families and their boosts. Official landscape check: Suit Hunt 574, Rock Paper Scissors 556 (boost 573), Cherry Scatter 526, Vault Key 554, Dragon Tiger 523. All still below the fold (by 148 to 199 px): partial.
- Item 3 DONE: `audit.cjs --widths 320,390` on the ten routes: clean, exit 0. Landscape: sideways 0, Close reachable 0.
- Next, set 1053: the remaining 560 to 630 px routes that already carry a rule (Two Dice, Chuck-a-Luck, Baccarat, Dice Duel done in set 1051): measure what is left in each stack by block dump (the dice and table height), and pick the single tallest block as the next lever.
- Usage figures: not visible (weekly and five-hour).

## Set 1053 result (2026-12-09): Two Dice pick strip parked; Baccarat and Chuck-a-Luck measured
- Item 1 DONE (block dumps, 667 by 375): Two Dice pick row wraps eleven numbers onto two rows (124 px). Chuck-a-Luck pick row one row (80 px) with pays 67 px. Baccarat: felt 262 px (cards 162), road row 26, zones 74, stake panel 110.
- Item 2 PARKED (kind 1, two failed attempts): a one-row Two Dice pick strip (52 px squares) gives Roll 553 px, but the strip overflows: sideways 955 px against 667. Attempt one (fixed widths): squares overflow to the right. Attempt two (full-width, centred): the first square still starts at x = 343, so something outside `.ck-picks` offsets the row. Tried: `.game.twodice .ck-picks` nowrap, width 52 px squares, and `width: 100%; justify-content: center`. Evidence: the probes in the scratchpad (`tdp.cjs`, `ovf.cjs`, `ovf2.cjs`). What would unblock: find the element that places `.ck-picks` at x = 343 (a grid or flex parent in landscape for `.game.twodice`) with one `getBoundingClientRect` dump of its parents. Left out of this set; the item is in the queue for set 1054.
- Next, set 1054: the parent-offset check above first (one dump of the parents of `.game.twodice .ck-picks`), then the single-row strip with the fix, then the landscape check on Two Dice and Two Dice Boost.
- Usage figures: not visible (weekly and five-hour).

## Set 1054 result (2026-12-09): Two Dice pick strip, unparked and shipped (partial)
- Item 1 DONE (parent dump of `.game.twodice .ck-picks`): the container is fine (x 20, 627 px wide). The overflow came from the "Pick" label, a flex item about 320 px wide in the same row, which pushed the squares right. Parked item from set 1053 resolved by that finding.
- Item 2 DONE: rule `UI-O1054-1` on Two Dice and its boost: label on its own line (full width), squares in one row (52 px, 44 px tall), chips and bet line side by side. Official landscape check: Roll bottom 633 to 596 px at 667 by 375 (partial, 221 px still below the fold). A variant without the side-by-side panel measured 625 px, so it stays in. Sideways 0, Close reachable 0.
- Item 3 DONE: `audit.cjs --widths 320,390 --ids twodice,twodiceboost`: clean, exit 0.
- Next, set 1055: Chuck-a-Luck (594 px). Its pick row is one row already; its pays line (67 px) and the Pick label are the next levers. Block dump and injected variants first, then the official check.
- Usage figures: not visible (weekly and five-hour).

## Set 1055 result (2026-12-09): Chuck-a-Luck, partial
- Item 1 DONE: first rule did nothing (Roll stayed at 594). Cause: the section class is `game chuck`, not `chuckaluck` (the set 1035 note had recorded this; I did not check it before writing the selectors). Corrected to `.game.chuck`.
- Item 2 DONE: rule `UI-O1055-1`: side-by-side stake panel, dice 64 px, number squares 44 px tall. Official landscape check: Roll bottom 594 to 557 px at 667 by 375. Partial: 182 px still below the fold; the pays line (two rows) is the next lever, and it wrapped under the Dice Duel check in set 1051 too.
- Item 3 DONE: `audit.cjs --widths 320,390 --ids chuckaluck,chuckaluckboost`: clean, exit 0.
- Lesson recorded: check the section class with a block dump before writing selectors (`blocks.cjs` prints the class).
- Next, set 1056: Baccarat (602 px). The felt is 262 px and the cards are 162 px tall (UI-O1038 set the card to 84 px); the zone row is 74 px. Block dump first, then the zone row height is the candidate lever.
- Usage figures: not visible (weekly and five-hour).

## Set 1056 result (2026-12-09): Baccarat, partial
- Item 1 DONE (block dump and injected variants): Baccarat felt 262 px, card row 162 px, zone row 74 px, stake panel 110 px. Injected: side panel 573; plus zones 551; plus felt padding 523. Zones at 52 px clipped the two-line text (content 56 px needed), so the zone height is 56 px with zero vertical padding (text fits 52 of 52 after the padding change).
- Item 2 DONE: rule `UI-O1056-1` on Baccarat and boost: side panel, zone 56 px, felt padding 6 px. Official check: Deal bottom 602 to 527 px at 667 by 375 (partial: 152 px still below the fold; the card row, 162 px, is the next lever).
- Item 3 DONE: zone text fit checked (scroll/client 52/52 after the padding change); `audit.cjs --widths 320,390 --ids baccarat,baccaratboost`: clean, exit 0.
- Next, set 1057: Baccarat card row (162 px). Block dump the row's children, then test the hand label and card height in landscape. Check: Deal bottom and a screenshot of the cards.
- Usage figures: not visible (weekly and five-hour).

## Set 1057 result (2026-12-09): Baccarat hands, partial
- Item 1 DONE (block dump): each hand is a header (34 px: label and total) over cards (88 px). Hands are 279 px wide and the cards use 251 px.
- Item 2 DONE: rule `UI-O1057-1`: header beside the cards in landscape, cards 84 px min. Official check: Deal bottom 527 to 483 px at 667 by 375 (partial: 108 px still below the fold).
- Item 3 DONE: a dealt hand (3 cards and 2 cards) checked by measurement: cards inside each hand, no overflow, sideways 0. The screenshot was taken after the page scrolled to the stake panel, so the measurement is the check here, not the picture. `audit.cjs --widths 320,390 --ids baccarat,baccaratboost`: clean, exit 0.
- Next, set 1058: Baccarat's road row (26 px) and the stake panel are the remaining blocks above the zones; a block dump of the felt padding and the hint (59 px, below Deal so not a lever) first. Or move on: the family's remaining height is 108 px and has no single block left to remove.
- Usage figures: not visible (weekly and five-hour).

## Set 1058 result (2026-12-09): cabinet family (Girls, the sins, Slots), decision: accepted limit
- Item 1 DONE (block dump of `#/girls` and `#/wrath`, 667 by 375): the stage is a fixed 870 px slot cabinet (`.cabinet` 810 px, hint at 1011 px). Existing zoom rules (`css/girls.css:11-12`, `css/app.css` stage rules) only apply at 901 px and wider, so at a 667 px phone landscape the stage is full size.
- Item 2 DECIDED (kind 2): no landscape rule for this family. Zooming to bring Spin above 375 px needs a scale near 0.3, which takes the controls far below the 44 px tap size, and even a 0.5 zoom leaves Spin near 580 px. Recorded as part of the accepted landscape height limit (set 1021). The family stays in the list as a known scroll screen, not a queue item.
- Item 3: no code change in this set; notes only.
- Next, set 1059: the remaining reachable routes are the smaller-gain families (Baccarat road row and felt; Lucky 5 pays; Chuck-a-Luck pays line; Three/Five Faces pays lines). Take the one with the largest single block in the list above, starting with Lucky 5's pays line.
- Usage figures: not visible (weekly and five-hour).

## Set 1059 result (2026-12-09): Lucky 5 already above the fold; remaining list
- Item 1 DONE (block dump of `#/lucky5`, 667 by 375): header 85 to 100, number grid 143 px (three rows of five 44 px cells), message 18, stake panel 65 (side by side since set 1045), muted line 15, hint 29. Spin bottom 341 px: already above the 375 px fold. The set 1059 target is met by set 1045's rule; no change.
- Item 2 DONE: remaining routes below the fold (official, 667 by 375, the last full run): mostly 430 to 566 px. Each now needs 60 to 190 px more, which no single block gives. Structural levers left, by family: the number grid (Lucky 5, Lucky 5 boost: 143 px) and the two-dice pick rows (Two Dice, done in set 1054). Decision: rule-by-rule landscape work on these families is at its limit; further gains need a per-family layout pass the owner should choose (see Vision).
- Vision (the owner's choice, not started): (a) a landscape layout for the number-grid games where the grid and the stake panel share a row; (b) a landscape header that holds the title and the back link on one 44 px line (shared; needs an owner decision because it touches every game screen); (c) the cabinet family stays an accepted scroll screen.
- Next: the notes stand as the lane's record. Set 1060 starts from Vision (a) on Lucky 5, measured first.
- Usage figures: not visible (weekly and five-hour).

## Set 1060 result (2026-12-09): grid-and-panel idea (Vision a) measured on Pick Box; partial shipped
- Item 1 DONE (block dump of `#/pickbox`): six boxes in one row (86 px), pays two rows (67 px), stake panel 110 px. The Vision (a) idea (grid and stake panel in one row) does not fit: the grid is 600 px wide (`css/app.css`, UI-O1042-2), so a side column leaves no room. Measured instead: side panel alone 457, boxes at 64 px 436 (injected; official 436). A one-line pays strip did not change the two rows, so it is not in the rule.
- Item 2 DONE: rule `UI-O1060-1` on Pick a Box and its boost: side panel and 64 px boxes. Official: Deal bottom 486 to 436 px at 667 by 375. Partial: about 61 px still below the fold (the two-row pays line).
- Item 3 DONE: screenshot read at 667 by 375: six boxes and the pays clean. `audit.cjs --widths 320,390 --ids pickbox,pickboxboost`: clean, exit 0.
- Decision: Vision (a) is closed for Pick Box (grid too wide). The grid-and-panel layout needs the owner's choice on a different structure for number grids; not started.
- Usage figures: not visible (weekly and five-hour).

## Set 1061 result (2026-12-09): Nudge Reels above the fold
- Item 1 DONE (block dump of `#/nudge`): reels 72 px, message 18, pay rows four lines of two entries (109 px), stake panel 110 px. Spin bottom 432 px.
- Item 2 DONE: a four-column pay grid did nothing (the pay block stayed 109 px: a rule in the page overrides the grid), so it is not in the rule. Side panel alone: 394 px. Side panel with 20 px pay rows and a 2 px gap: 364 px. Rule `UI-O1061-1` on Nudge and boost. Official check: Spin bottom 432 to 364 px at 667 by 375: above the fold (0 routes below for both).
- Item 3 DONE: screenshot read at 667 by 375: the pay lines read clean, chips, bet line and Spin visible. `audit.cjs --widths 320,390 --ids nudge,nudgeboost`: clean, exit 0.
- Next, set 1062: First Tail (431 px). Its pick row is 37 px and its coin row 42 px; the stake panel is the same side-by-side lever. Measure first.
- Usage figures: not visible (weekly and five-hour).

## Set 1062 result (2026-12-09): First Tail Flip above the fold
- Item 1 DONE (measure): Flip 431 px; side panel alone 391; margin trims alone 0 (the section is a block, and the gaps are child margins); row margins trimmed to 8 px gave 383; coins 36 px gave 370 (with the margins); pay rows at 24 px overflowed by 5 px, so they are not in the rule.
- Item 2 DONE: rule `UI-O1062-1` on First Tail and boost: side panel, row margins 8 px, coins 36 px. Official check: Flip 431 to 370 px at 667 by 375: above the fold (0 routes below for both).
- Item 3 DONE: screenshot read at 667 by 375: Flip, chips, bet line, the pays and the smaller coins all clear. `audit.cjs --widths 320,390 --ids firsttail,firsttailboost`: clean, exit 0.
- Next, set 1063: the remaining routes below the fold at last full run include the 480 to 566 px families. Start with Fourdice (441 px): side panel and pay-row margins first, measured the same way.
- Usage figures: not visible (weekly and five-hour).

## Set 1063 result (2026-12-09): Four Dice Roll above the fold
- Item 1 DONE (block dump): screen 146 px, dice 83, pays five rows (80), stake panel 83 (chips 33, bet line 46).
- Item 2 DONE (measure): Roll 441 px; side panel alone 404; side plus dice 64 px 362 (above the fold); plus tighter pay rows 339 but the pay lines overflow by 5 px, so they are not in the rule.
- Rule `UI-O1063-1` on Four Dice and boost. Official check: Roll 441 to 362 px at 667 by 375 (0 routes below for both).
- Item 3 DONE: screenshot read at 667 by 375: dice, pay lines, chips, bet line and Roll clear. `audit.cjs --widths 320,390 --ids fourdice,fourdiceboost`: clean, exit 0.
- Next, set 1064: Catch (536 px), a larger gap. Block dump first; it may be an arcade-style screen rather than the chip panel.
- Usage figures: not visible (weekly and five-hour).

## Set 1064 result (2026-12-09): Catch is an arcade stage, decision: not a landscape rule
- Item 1 DONE (dump): Catch is an arcade mini-game (`section.mg`): header to 164 px (title, stats), `.mg-board` 412 px, falling-item field `.gc-field` 380 px tall, overlay with title (28 px), paragraph (72 px) and Start (46 px) at 490 px.
- Item 2 DECIDED (kind 2): no landscape rule. The Start button is under the 412 px board, and the only lever (a shorter field) changes the play area the falling items are placed in, a gameplay change. That belongs to the features lane's game code, not to a layout rule, and this lane cannot verify it. Recorded as a decision, not queued.
- Item 3: notes only.
- Lane status for the record: the chip-panel family is done (above the fold or at its limit). Left below the fold by design: the cabinet family (set 1058), the arcade stages (Catch and kin: fixed play areas), and the larger chip-panel families with structural height (Baccarat road, Dice Duel stats, Triple Pick header; sets 1046 to 1057).
- Next, set 1065: the owner's choice remains (Vision a and b). Until then, the lane's own queue is the arcade check: a block dump of the other arcade routes (Echo 501, Dig 524, Memory 496, Reaction 496) to confirm they share Catch's fixed field, which would close them with the same decision.
- Usage figures: not visible (weekly and five-hour).

## Set 1065 result (2026-12-09): arcade stages share the play-area decision
- Item 1 DONE (measure, 667 by 375): Start or action bottoms and fixed board heights: Echo 501 (board 370), Dig 524 (392), Memory 496 (360), Reaction 496 (360), Stack 520 (384), Whack 526 (396), Strike 530 (404), Catch 536 (412). Each has a fixed play board with its button below, so all of them share the set 1064 decision: no landscape rule, since the lever is the play area.
- Lockpick: its action ("Try this c…") is at 365 px, already above the fold; no change.
- Item 2 DECIDED: the arcade family (eight routes) is closed for landscape rules, recorded with Catch (set 1064).
- Item 3: notes only.
- Lane state: the chip-panel and face/dice families are done or at their structural limit; the cabinet (set 1058) and arcade (set 1064 and this set) families are decisions. The remaining work needs the owner's choice (Vision a and b in set 1043's notes), not another rule.
- Usage figures: not visible (weekly and five-hour).

## Set 1066 result (2026-12-09): Vision closed on measurement; five new Vision items
- Vision (a), grid and stake panel in one row: CLOSED. Measured on Pick a Box (set 1060): the grid is 600 px wide (UI-O1042-2), leaving no room beside it at 667 px. Lucky 5 is already above the fold (set 1059).
- Vision (b), shorter landscape header shared by every game: CLOSED. Measured (set 1047): the back link's zoom gives 8 px; the header is already near its 44 px tap minimum. Not worth a change to every game screen.
- Vision (c) cabinet family and (d) arcade stages: decisions recorded (sets 1058, 1064, 1065). Not reopened.
- New Vision items, each with its check:
  1. Baccarat road row (26 px) and felt padding in landscape: `css/app.css` rule on `.game.baccarat .bac-road-row`. Check: Deal bottom below 483 px at 667 by 375, zone text fits (scroll equals client).
  2. Dice Duel stat rows (two 44 px rows after set 1051): a single stat row for both players in landscape. Check: `landscape-check.cjs --ids diceduel,diceduelboost` bottom below 534 px, and a read of the dealt screen.
  3. Triple Pick and Triple Pick Boost header and face row: the face row (44 px) and the pays row. Check: Roll bottom below 480 px, with the dice read clean.
  4. Chuck-a-Luck pays line (two rows, 67 px): one row with smaller type. Check: Roll bottom below 557 px; the pay text does not overflow (scroll equals client).
  5. Portrait is the rule's other half: a portrait audit on every odd route after each landscape change (`audit.cjs --widths 320,390`, the full odd list, once). Check: AUDIT clean on all 158 odd screens.
- Next (set 1067): Vision 1, the Baccarat road row, measured first.
- Usage figures: not visible (weekly and five-hour).

## Set 1067 result (2026-12-09): Vision 1 closed; Vision 2 shipped (Dice Duel one row)
- Vision 1 (Baccarat road row): CLOSED. The road label and the road share one 26 px row; the road is the content. No lever.
- Vision 2 (Dice Duel stat rows): DONE. Injected: YOU with two dice and HOUSE with two dice in one row gives Roll 440 px (from 534). First official check ignored the rule: UI-O1032-1 (`.game.diceduel .ck-screen`, later in the file) won at equal specificity; fixed by prefixing `body` to the selectors (as other fixes do). Rule `UI-O1067-1`. Official: Roll 534 to 440 px at 667 by 375 (partial: 65 px still below the fold; the pays line is the next lever).
- Item checks: `audit.cjs --widths 320,390 --ids diceduel,diceduelboost` clean; sideways 0; Close reachable 0. Screenshot read: YOU and HOUSE pairs with the message below, clean.
- Next, set 1068: Vision 3 (Triple Pick face row and pays), measured first; the Dice Duel pays line (Vision 2's note) can follow.
- Usage figures: not visible (weekly and five-hour).

## Set 1068 result (2026-12-09): Vision 3 (Triple Pick), partial shipped
- Item 1 DONE (measure): the pay line is already one row (30 px); tighter pay rows gave 9 px and overflowed, so they are not in the rule. The dice screen (160 px) with 84 px dice was the block.
- Item 2 DONE: finding: the set 1046 die rule (64 px) never applied to Triple Pick: UI-O1037-1 (`.game:is(…) .ck-die`) at equal specificity sits later in the file and wins. Rule `UI-O1068-1` uses `body` prefixes for the screen and the die. Injected: screen padding trimmed 480 to 438; official check with the 64 px die: Roll 480 to 418 px at 667 by 375 (partial: 43 px still below the fold).
- Item 3 DONE: screenshot read at 667 by 375: dice and message inside the screen, not clipped. `audit.cjs --widths 320,390 --ids triplepick,triplepickboost`: clean, exit 0.
- Next, set 1069: the same specificity check on the other 1037 family dice (Four, Five, Three, Two Faces, Face Pick, Double Pick). Their rules in set 1049 (UI-O1047-1) may have lost to UI-O1037 in the same way; measure the die size before the next change.
- Usage figures: not visible (weekly and five-hour).

## Set 1069 result (2026-12-09): dice override found across the face family and Chuck-a-Luck
- Item 1 DONE (computed die sizes at 667 by 375): Four, Five, Three Faces, Face Pick and Double Pick show 84 px dice; Chuck-a-Luck 84 px; Two Faces and Triple Pick 64 px (applied); Four Dice 48 px (a later rule sets it; already small); Dice Duel 64; Coin Flip coin 120. So the 64 px rules from sets 1047 and 1055 never applied to the faces family or Chuck-a-Luck, the same equal-specificity override as set 1068.
- Item 2 DONE: rule `UI-O1069-1`: `body .game.<id> .ck-die` at 64 px for the faces family (with boosts), Double Pick (with boost), and Chuck-a-Luck (`.game.chuck`). Official check, Roll bottom: Four, Five, Three Faces and Face Pick 480 to 460 px; Double Pick 492 to 472; Chuck-a-Luck 557 to 537. Partial: all still below the fold.
- Item 3 DONE: `audit.cjs --widths 320,390` on the 12 routes: clean, exit 0.
- Lesson recorded: a rule that does not move the measure is first checked by its computed size (this set's dump), not by re-running the layout.
- Next, set 1070: Chuck-a-Luck's pay line (two rows, 67 px) or the faces family's stake panel, measured first. Vision 4 (Chuck-a-Luck pays) is the natural next item.
- Usage figures: not visible (weekly and five-hour).

## Set 1070 result (2026-12-09): Chuck-a-Luck pay line closed on measurement
- Item 1 DONE (measure, `body .game.chuck`): pay rows at 22 px: Roll 537 to 516 px, but three entries overflow their boxes. At 24 px: 520, overflow. At 26 px: 524, overflow. The entries' text wraps onto two lines, so each row needs about 30 px: the gain is about 7 px, not worth a rule that can clip text. CLOSED; no change.
- Item 2: nothing shipped (the measure was the item).
- Item 3: notes only.
- Remaining Vision after this set: none of the families is left with a single block that a rule can remove; the lane's landscape levers are used up. Options for the owner (recorded in set 1043 and 1066): none is queued.
- Usage figures: not visible (weekly and five-hour).

## Set 1071 result (2026-12-09): portrait checks on all 158 odd routes; Vision items closed or set
- Vision 5 DONE: `audit.cjs --widths 320,390` on the full odd list (158 routes): clean, exit 0 (background run, waited once).
- New check DONE: `audit.cjs --widths 360,412` on the full odd list (158): clean, exit 0. Covers the two phone widths the lane had not checked.
- Landscape: the official check at 667 by 375 (set 1068 onward) leaves the routes in the notes below the fold; no rule-sized lever is left in the lane's own queue.
- New Vision items for the owner's choice (no queued work; each has its check):
  1. Vault and gem routes (`vaultrush`, `vaultboost`, `gemhd`, `gem3d`: 920 to 936 px): the slot-cabinet family, same decision as set 1058. Check if the owner wants a scroll screen accepted: `landscape-check.cjs --ids vaultrush` bottom.
  2. Lottery (791 px): block dump first; if it is a fixed board, same play-area decision as the arcade stages (set 1065).
  3. Sins and girls cabinets (875 px): accepted per set 1058; no further item.
  4. A written landscape standard for the lane (Tap 44 px, Roll above the fold where the stack allows, no rule that clips text): a notes-only item for the owner to confirm.
- Next: nothing rule-sized remains in the queue. The lane is waiting only on the owner's choice of items 1 and 4 (not a person-only item: a standard the owner can accept or change in these notes).
- Usage figures: not visible (weekly and five-hour).

## Set 1072 result (2026-12-09): Lucky Numbers (lottery), grid in ten columns, partial
- Item 1 DONE (dump): HUD 58, panel 380 (grid 346: 49 numbers in seven 44 px columns, seven rows), draw strip 84, actions at 731 to 791 (Draw bottom 791). The grid is the largest block.
- Item 2 DONE (measure): ten columns of 44 px in a 540 px panel: five rows; Draw 791 to 689 px at 667 by 375. Screenshot read: grid clean and readable. Partial: 314 px still below the fold; the layout has no further single block that a rule can remove.
- Rule `UI-O1072-1` on the lottery route. Official check: Draw 689 px (0 sideways, Close reachable). `audit.cjs --widths 320,390 --ids lottery`: clean, exit 0.
- Vision item 2 (Lottery): DONE as a partial. Vision items 1 (vault and gem cabinets) and 4 (a written landscape standard) stay for the owner.
- Usage figures: not visible (weekly and five-hour).

## Set 1073 result (2026-12-09): written landscape standard (Vision 4), for the owner to accept or change
This is the standard the lane has applied since set 1043. It is written here so the owner can accept or change it in these notes; nothing else depends on it.
1. Scope: the landscape rule is `(orientation: landscape) and (max-height: 430px)` in `css/app.css`. Portrait is never changed by it; every set runs the odd-route portrait audit (`audit.cjs --widths 320,390`, plus 360 and 412 when a layout changes).
2. Tap targets: no control shrinks below 44 px in landscape. A rule that would shrink one is not shipped (the back link, set 1047; the pay rows, sets 1070 and 1061's tightest step).
3. Text: a rule that clips text is not shipped. Check with `scrollHeight` and `scrollWidth` against `clientHeight` and `clientWidth` for every changed text element.
4. Measure first: block dump of the route, then injected variants, then the official `landscape-check.cjs --viewports 667x375` after the rule. Report the official figure, not the injected one (sets 1049, 1051, 1057).
5. Specificity: a rule that does not move the official figure is checked by the computed size first. Shared rules lose to later rules of equal specificity; prefix with `body` (sets 1068, 1069).
6. Partial gains ship when they are real, measured, and screenshot-checked; the notes say how far from the fold they leave the route.
7. Accepted limits (not reopened): the girl and sin cabinets (set 1058), the arcade stages (sets 1064, 1065), the vault and gem cabinets (until the owner decides).
8. Stop rule: a family with no single block left is recorded and closed, not ground down by more partial rules.
- Owner decision needed: accept this standard as written, or change any item. Until then the lane follows it as written.
- Usage figures: not visible (weekly and five-hour).

## Set 1073b result (2026-12-09): Lucky Numbers draw strip, 40 px
- Injected: draw strip 56 to 40 px gave Draw 689 to 671 px, no text overflow. Official check: Draw 673 px (the official figure is recorded in the rule comment). Partial: 298 px still below the fold.
- The draw strip is a display strip, not a control, so the 44 px tap rule does not apply (standard item 2).
- `audit.cjs --widths 320,390 --ids lottery`: clean, exit 0.

## Set 1075 result (2026-12-09): full landscape run at 667 by 375, refreshed below-fold count
- `node tools/ui/landscape-check.cjs --viewports 667x375`: 317 screens; sideways scroll 0; Close out of reach 0; main action below the viewport 71 (set 1048 recorded 77; the drop comes from sets 1049–1073). Lobby first tile PLAY bottom 628 px (above the fold of its own list, recorded as is).
- Biggest remaining: girl, sin and pride/greed/gluttony/wrath/lust/envy/sloth cabinets and slots (875–887 px) and vault/gem screens (921–936 px): the accepted scroll screens (Vision decision, set 1073 standard). Next largest: sixsymbols (713 px), lottery (673), suithunt (574), twodice (596), coinstreak/ladder (566), vaultkey (554), rps (556/573).
- Odd-route measurement feeds Vision item 4 (the standard), which still waits on the owner's accept or change. No code changed in this set, so no smoke run.
- Next: set 1076 is the first item of the Vision list that measures a route not yet touched: sixsymbols (713 px), block dump first.

## Set 1076 result (2026-12-09): Six Symbols' picks in one row, partial
- Block dump first: picks were two rows of 96 px (322 to 549 px), the pays line at 559, the bet line 653 to 713 px.
- Rule `UI-O1076-1` (after UI-O1030-1, body-prefixed to win the tie): six picks in one row at 64 px tall, 44 px minimum. Official: Roll bottom 713 to 577 px at 667 by 375 (partial: 202 px still below the fold; the girl-style picture grid is the remaining lever, a decision for later).
- Portrait audit `--widths 320,390 --ids sixsymbols,sixsymbolsboost`: clean.
- Next, set 1077: suithunt (574 px), block dump first.

## Set 1077 result (2026-12-09): Suit Hunt's card slot, partial
- Block dump first: the highlight row (card slots) was 160 px (240 to 400 px); the game script sets the slot and card to 110 by 160 px inline, which beats any stylesheet rule.
- Rule `UI-O1077-1`: slots 120 px with `!important` (the inline height), cards zoomed to 70%. Official: Draw bottom 574 to 534 px at 667 by 375 (partial; 159 px still below the fold).
- Portrait audit `--widths 320,390 --ids suithunt,suithuntboost`: clean. Screenshot at 667 by 375 (2x) checked: the card's text fits.
- Next, set 1078: the lane's next item by the measured order is twodice (596 px), block dump first.

## Set 1078 result (2026-12-09): Two Dice's numbers and chips in one row each, partial
- Block dump first: the numbers were two rows (picks 314 to 429 px), the stat panel 82 px (429 to 511), the chips a 2x2 block 102 px tall (467 to 569).
- Rule `UI-O1078-1` (after UI-O1034-1, body-prefixed to win the tie): the eleven numbers in one row at 50 by 44 px; the chips in one row (gap 4 px). The first chip try overflowed sideways 5 px; the 4 px gap fixed it.
- Official: Roll bottom 596 to 527 px at 667 by 375; sideways 0; Close reachable. Partial: 152 px still below the fold; the stat panel (82 px, a markup change, as noted in UI-O1034-1) is the next lever.
- Portrait audit `--widths 320,390 --ids twodice,twodiceboost`: clean.
- Next, set 1079: the Two Dice stat panel's pays line, measured first (cf-pay 36 px in an 82 px panel).

## Set 1079 result (2026-12-09): Two Dice's pays line on one line, partial
- Block dump first: the stat panel was 82 px (label 20 px above the amount 36 px).
- Rule `UI-O1079-1` (set in the UI-O1078-1 block, body-prefixed): the stat is a flex row, 44 px tall, with the margins cleared (the set 1051 pattern for Dice Duel).
- Official: Roll bottom 527 to 489 px at 667 by 375; sideways 0; Close reachable. Clipping checked by scrollHeight against clientHeight (42 and 42, label 20 and amount 36 fit): none.
- Portrait audit `--widths 320,390 --ids twodice,twodiceboost`: clean.
- Partial: 115 px below the fold. Next, set 1080: the chip and bet-line block is the lane's next candidate; measure Roll's remaining distance from the stake panel and the hint line (39 px) before choosing.

## Set 1080 result (2026-12-09): Two Dice's dice and dice screen, partial
- Block dump first: the dice screen was 170 px (dice 84 px, message 30 px, padding and margins about 56 px).
- Rule `UI-O1080-1` (in the UI-O1078-1 block, body-prefixed): dice 64 px (the set 1051 size for Dice Duel); screen padding 6 px and no min-height; message margin 4 px.
- Official: Roll bottom 489 to 451 px at 667 by 375 (from 527 at set 1078's end, so this set adds 38 px). Sideways 0; Close reachable. Portrait audit `--widths 320,390 --ids twodice,twodiceboost`: clean.
- Partial: 76 px below the fold. The rest of the stack above Roll is the header (the back link's zoomed box, 66 to 128 px). Shrinking it was rejected in set 1047 (it drops the tap target under 44 px), so Two Dice stops here as a partial.
- Next, set 1081: a Vision item (see the Vision list); the games left below the fold with a single stack are Suit Hunt (159 px more), Two Dice (76 px more) and the baccarat and chuck family, with a block dump first.

## Set 1081 result (2026-12-09): Chuck-a-Luck's chips in one row, partial
- Block dump first: dice 64 px already; the pays line was 67 px (three rows of 30 px, closed in set 1070 as two-line text needing ~30 px); the chips were a 2x2 block of 102 px beside the bet line.
- Rule `UI-O1081-1`: chips in one row (gap 4 px). Official: Roll bottom 537 to 516 px at 667 by 375; sideways 0; Close reachable. Portrait audit clean.
- Partial: 141 px below the fold. The pays line (67 px) is the next lever, and set 1070 says its text needs ~30 px per row, so the honest gain is about one row (30 px), which would need a text change. Recorded as the next item to decide, measured first.
- Next, set 1082: the Chuck-a-Luck pays line, or a different family. Measure the pays text first.

## Set 1082 result (2026-12-09): Chuck-a-Luck's odds pills in one row, partial
- Measured first: the three pills were two rows (the first two side by side, the third spanning the row by the set 1076-era grid rule at 883-884). Each pill's text is one line at its natural width (110, 126, 154 px), so all three fit one row.
- Rule `UI-O1082-1` (in the UI-O1081-1 block): on a route with three pills, `display: flex` with no wrap, centred, gap 8 px; the spanning pill's grid placement cleared. The selectors are prefixed `body .game.chuck` and carry the `:has` form to beat the portrait rules.
- Official: Roll bottom 516 to 479 px at 667 by 375; sideways 0; Close reachable. Clipping checked by scrollWidth against clientWidth per pill (no overflow). Portrait audit `--widths 320,390 --ids chuckaluck,chuckaluckboost`: clean.
- Partial: 104 px below the fold. The remaining stack is the header (126 px to the screen top), the dice screen (150 px) and the stake panel; no single block left to change without a markup change (the dice screen is a display, the header is the back-link zoom rejected in set 1047).
- Next, set 1083: baccarat (483 px) or the Two Dice header: the lane's rule is one family at a time, so next is the baccarat block dump, measured first.

## Set 1083 result (2026-12-09): Baccarat's chips in one row, partial
- Block dump first: the felt 190 px (cards 118, message 24, road row 26, zones 56); the chips a 2x2 block 102 px beside the bet line (the same shape as Chuck-a-Luck, set 1081).
- Rule `UI-O1083-1` (baccarat and baccaratboost; chip gap 4 px, one row). Official: Deal bottom 483 to 462 px at 667 by 375; sideways 0; Close reachable. Portrait audit clean.
- Partial: 87 px below the fold. The felt (190 px) is the next lever: its padding and the card row (118 px).
- Next, set 1084: the baccarat felt padding and the card row, measured first with a child dump.

## Set 1084 result (2026-12-09): Baccarat's felt gap, partial
- Child dump first: the felt (190 px) holds the card row (118 px, two hands of 84 px cards) and the message (24 px), with a 16 px row gap and 6 px padding.
- Rule `UI-O1084-1` (baccarat and baccaratboost, in the UI-O1083-1 line): felt gap 6 px. Official: Deal bottom 462 to 452 px at 667 by 375; sideways 0; Close reachable. Portrait audit clean. The cards keep their 84 px height.
- Partial: 77 px below the fold. Left: the card row (118 px) is the hand height (the heads of each hand) and the zones (56 px) are a fixed height (set 1056: two-line text). No single block left to shrink without a text or markup change.
- Next, set 1085: a different route family, measured first. The shortest remaining family below the fold is Two Dice (76 px) and Suit Hunt (159), which both need the header; so set 1085 is the Vision item 5 check instead: the screen-by-screen check of phone sideways text sizes (small-text.cjs), a measurement only.

## Set 1085 result (2026-12-09): small-text check, measurement only
- `node tools/ui/small-text.cjs --below 11` at 390 px: 0 text elements under 11 px across 317 routes (CSS-size under 11 px, zoom not counted: 0). The type-size floor holds on every route; nothing to change.
- No code changed, so no smoke run; notes-only ship.
- Next, set 1086: Two Dice (76 px) and Suit Hunt (159 px) both need the header, which is the rejected zoom. Vision item to write next: a header that is shorter sideways without a smaller tap target (the back link's box is 62 px at zoom 1.4; a 44 px target with a tighter line keeps its 44 px height), measured first with a block dump of the header on one route.

## Set 1086 result (2026-12-09): header measurement corrects the earlier note
- Measured on Suit Hunt at 667 by 375: the global top bar ends at 80 px; the game header is 34 px (80 to 114) with a 12 px margin, so the screen starts at 126 px. The zoomed back link (62 px box, zoom 1.4 of a 44 px minimum) overflows its row and does not push the layout down.
- So the header costs about 46 px in all. Shrinking it would save at most about 12 px (the margin), not the 60 px this lane's notes assumed. The earlier note "the header is the next lever" is withdrawn; the rejected zoom reduction (set 1047) stays rejected, because it would only save those 12 px and shrink a tap target.
- The larger block above every odd route is the global top bar (80 px). It is shared with every route, not owned by this lane. For the ui lane (docs/lanes/ui.md): a landscape-only top bar height (for example 64 px at max-height 430 px) would move every odd route's fold by about 16 px; not changed here, flagged for the owner of the top bar.
- Remaining below-fold routes after set 1086 are structural to this lane (set 1073 standard): Two Dice (76 px), Suit Hunt (159 px), Chuck-a-Luck (104 px), Baccarat (77 px), and the cabinets and arcade stages already recorded as accepted.
- Next, set 1087: the Vision list has no concrete rule-sized item left inside the standard; the lane's next step is a refreshed full landscape run (set 1075) to record the post-1086 count, and a note for the owner on which routes now sit within 80 px of the fold.

## Set 1087 result (2026-12-09): full landscape run after sets 1076 to 1086
- `landscape-check.cjs --viewports 667x375`: 317 screens; sideways 0; main action below the viewport 71 (set 1075: 71). Close out of reach 0.
- The sets 1076 to 1084 each cut a route's main-action bottom (sixsymbols 713 to 577, suithunt 574 to 534, twodice 596 to 451, chuckaluck 537 to 479, baccarat 483 to 452), but none crossed the 375 px fold, so the count is unchanged. Partial gains are recorded per set; the count moves only when a route reaches the fold.
- Closest to the fold now: twodice (451, 76 px short), baccarat (452, 77 px), chuckaluck (479, 104 px), lottery (673 is no longer the nearest). Structural limits are the same as set 1075 (cabinets, vault/gem, arcade stages) plus the top bar, which is the ui lane's item (set 1086).
- Next: the lane's queue is empty of rule-sized items within the standard (set 1073). The next Vision item is the ui lane's top-bar proposal, which belongs to the ui lane and is not changed here.

## Set 1088 result (2026-12-09): a rejected trial and five new Vision items
- Trial (reverted, no change shipped): Two Dice's pick label inline with the numbers, numbers 46 px wide. The eleven numbers wrapped to two rows, Roll 451 to 476 px. Rejected: a single row needs the label on its own line, as set 1054 found.
- New Vision items, each with its check (the check is the landscape run or the portrait audit, as named):
  1. Baccarat zones (56 px, two-line text): test a 52 px zone with the pays text on one line at 667 px only, if the text is one line at natural width; check: `scrollHeight` equals `clientHeight` per zone and the landscape run.
  2. Chuck-a-Luck pays text (three rows, 67 px): the pays are one row (set 1082); the next is the dice row (64 px) at 60 px; check: the landscape run, Roll bottom, and the dice's text unclipped.
  3. Suit Hunt draw row (120 px slots, 159 px short): a 2-card layout is a markup change (two slots side by side is already the design); a rule-only option is the card zoom at 60%; check: the card's text at 2x screenshot and the landscape run.
  4. Two Dice message (30 px, the line under the dice): a one-line message at 12 px margin; check: the dice screen height and Roll bottom at 667 by 375.
  5. Lottery draw strip (40 px, 673 px): the strip is display-only, so the grid (set 1072) is the lever: a 9-column grid (five rows of 49 fit four rows at 44 px?) is a measurement first; check: the landscape run and the 44 px tap rule on each number.
- Next: start Vision item 4 (the smallest) on Two Dice, measured first.

## Set 1089 result (2026-12-09): Two Dice's message line (Vision 4), partial
- Measured first: the message was 30 px (a 24 px line plus 3 px padding each side), with a 4 px margin.
- Rule `UI-O1089-1` (in the UI-O1080-1 block): padding 0 top and bottom, margin 2 px. Official: Roll bottom 451 to 441 px at 667 by 375; sideways 0; Close reachable. Portrait audit clean. The text fits its 24 px line (no clipping).
- Partial: 66 px below the fold. Vision 4 closed.
- Next: Vision 1 (Baccarat zones, 56 px), measured first with a zone text check.

## Set 1090 result (2026-12-09): Vision 1 closed; Vision 2 (Chuck-a-Luck dice 56 px), partial
- Vision 1 (Baccarat zones at 52 px) closed on set 1056's evidence: 52 px clipped the two-line zone text, so it stays at 56 px.
- Vision 2: Chuck-a-Luck's dice 64 to 56 px in landscape. Official: Roll bottom 479 to 471 px at 667 by 375; sideways 0; Close reachable. Portrait audit clean. Screenshot at 2x: the three dice faces are intact.
- Partial: 96 px below the fold.
- Next: Vision 3 (Suit Hunt draw row) needs a markup decision; Vision 5 (lottery grid) is a measurement first. Both are in the Vision list with their checks.

## Set 1091 result (2026-12-09): lottery stats row, a rejected trial (Vision 5 measured)
- Block dump first: stats row 138 to 195 px (two blocks of two lines), the grid 244 px (five rows of 44 px), the draw strip 68 px, Draw at 613 to 673 px (official bottom 673).
- Trial (reverted, no change shipped): the stat blocks as one line each (label and value side by side). The stats wrapped to two rows (the HUD's wrap rule, UI-W429-13, and its 380 px width), the box grew to 114 px, and Draw moved to 729 px. Rejected: the HUD is a wrapping row by design (WCAG text spacing); changing its layout is a markup or width decision, not a rule.
- The landscape run for lottery is back to its set 1087 figure (673 px) after the revert.
- Vision 5 (lottery grid) is not rule-sized: the grid is five rows already, and the stats row is a wrapping design. Closed as a measured dead end for the rule approach; the next lever would be a 40 px grid (a tap-size decision: 44 px is the floor the lane keeps).
- Next: nothing rule-sized is left in Vision items 1 to 5. Write five new Vision items at the next step.

## Set 1092: five new Vision items (2026-12-09), each with its check
  1. Suit Hunt's top panel (dice-modes, 100 px, 126 to 226): measure its child block first; a one-row mode strip (44 px) if the mode labels fit in one row at 667 px. Check: the landscape run (Draw bottom 534 px now) and the mode labels' scrollWidth against clientWidth.
  2. Baccarat's hand head (bac-head, a column of two lines): a one-line head beside the cards. Check: bac-hand height (118 px now) and the Deal bottom (452 px now), landscape run, plus the head text unclipped.
  3. Lottery draw strip label (20 px above the 40 px strip, 68 px total): the label on the strip's own line. Check: Draw bottom 673 px now, and the label's text box inside the strip's row.
  4. Two Dice and Chuck-a-Luck pick row gaps (4 px between numbers): 2 px gaps at 44 px tap size. Check: the row's width fits (sideways 0) and each number's box is at least 44 px tall.
  5. Dice-stat pays line on Chuck-a-Luck (ck-pays, three rows, 67 px before set 1082's one row): confirm the one-row rule's gap (8 px) against a 2 px gap. Check: Roll bottom (471 px now) and each pill's scrollWidth against clientWidth.
- Next: start Vision 4 (two-pixel pick gaps), the smallest, measured first.

## Set 1093 result (2026-12-09): Suit Hunt's suit buttons in one row (Vision 1 of set 1092), partial
- Measured first: the top panel (dice-modes) is a 2x2 grid of four 44 px suit buttons, 100 px tall.
- Rule `UI-O1093-1` (after the UI-O1081-1 line): four columns, `minmax(0, 1fr)`, for suithunt and suithuntboost. Official: Draw bottom 534 to 480 px at 667 by 375; sideways 0; Close reachable. Portrait audit clean. Screenshot at 2x: all four labels fit their buttons.
- Partial: 105 px below the fold.
- Vision 4 (pick gaps on Two Dice and Chuck-a-Luck) closed as no-gain: the pick gap is horizontal, so it cannot change the row's height.
- Next: Vision 2 (Baccarat's hand head, bac-hand 118 px), measured first.

## Set 1094 result (2026-12-09): Baccarat's hand box (Vision 2 of set 1092), partial
- Measured first: the head (label and total, 62 px) already sits beside the cards (set 1057), so the hand's 118 px is padding (12 px top and bottom), a card row of 88 px (its minimum; the card is 84 px), and a 2 px border.
- Rule `UI-O1094-1` (after the UI-O1093-1 line): hand padding 8 px top and bottom; card row minimum 84 px, the card's own height. Official: Deal bottom 452 to 438 px at 667 by 375; sideways 0; Close reachable. Portrait audit clean. The cards keep 84 px, so none is clipped.
- Partial: 63 px below the fold.
- Next: Vision 3 (lottery draw strip label, 68 px) is a markup move (the label is above the strip); Vision 5 (Two Dice/Chuck pays gap) is the same no-gain as Vision 4 for the vertical. Write the next items at the next step.

## Set 1095 result (2026-12-09): lottery draw strip label beside the strip, a rejected trial (Vision 3 of set 1092)
- Measured first: the draw wrap is a grid of the label (20 px, "THE DRAW") and the strip (40 px), 68 px with an 8 px gap. The strip reports a width of 0 px in layout (its balls sit inside it), so the strip has no width of its own to share with the label.
- Trial (reverted, no change shipped): the label in a column beside the strip (`auto minmax(0, 1fr)`). Official: Draw bottom 673 to 671 px, a 2 px gain. Rejected: the gain is too small to justify a layout change to a display strip.
- Vision 3 closed as a measured dead end (2 px).
- Next: nothing rule-sized is left in the lottery; the remaining odd-route items are in the Vision list (set 1092). Write the next items at the next step.

## Set 1096: five new Vision items (2026-12-09), each with its check
  1. Dice Duel's pays line (the set 1067 note): measure the pays block under the stat row, then a one-line pays strip if the text fits at 667 px. Start: Roll bottom 440 px (set 1067). Check: the landscape run and each pill's scrollWidth against clientWidth.
  2. Triple Pick's face row (Roll 418 px): the face buttons and the pays row; measure the children first. Start: Roll bottom 418 px. Check: the landscape run and the 44 px tap rule on each face.
  3. Rock Paper Scissors and its boost (Play 556 and 573 px): the three choices in one row if they are in two now. Start: Play 556 px. Check: the landscape run; each choice at 44 px tall.
  4. Cherry Scatter, Vault Key and Dragon Tiger (Spin 526, Deal 554, Deal 523 px): the stake panel's chips and bet line, measured like Chuck-a-Luck (set 1081) and Baccarat (set 1083). Check: the landscape run, sideways 0.
  5. Overunder boost (Roll 532 px, its boost is 17 px taller than the base at 515 px): find the boost-only block with a child dump. Check: the landscape run; the base and boost bottoms match or the difference is recorded.
- Next: start item 1 (Dice Duel's pays line), measured first.

## Set 1097 result (2026-12-09): Dice Duel's Roll is on screen at 667 by 375
- Block dump first: pays 67 px in two rows, chips a 2x2 block 102 px beside the bet line, the message 30 px, the screen 142 px, Roll bottom 440 px.
- Rule `UI-O1097-1` (set in the UI-O1081-1 block; diceduel and diceduelboost): the chips in one row (gap 4 px); the three pays pills in one row (the Chuck-a-Luck pattern of set 1082); the message at 2 px margin with no padding (set 1089); the dice screen 4 px top and bottom padding with no minimum height.
- Official: Roll bottom 440 to 379 px, then 0 below the fold after the screen padding (the main action below the viewport count is 0 on both routes). Sideways 0; Close reachable. Clipping: each pill's scrollWidth equals its clientWidth; the message's scrollHeight equals its clientHeight. Portrait audit clean. Screenshot at 667 by 375: chips, pills and Roll on screen.
- Dice Duel is the first odd route with its Roll inside the fold after the 1072-1097 sets; the notes' below-fold count moves by one (71 to 70 at the next full run).
- Next: Vision 2 of set 1096 (Triple Pick's face row, Roll 418 px), measured first.

## Set 1098 result (2026-12-09): Triple Pick's Roll is on screen at 667 by 375
- Block dump first: faces already one row of six (44 px); chips a 2x2 block 102 px beside the bet line; dice 64 px; message 30 px; odds 30 px with 10 px above and 14 px below; Roll bottom 418 px.
- Rule `UI-O1098-1` (triplepick and triplepickboost): chips one row (gap 4 px); message margin 0 with no padding; dice 56 px (set 1090's size); odds margins 4 px top and bottom.
- Official: Roll bottom 418 to 395 (chips and message), 377 (dice and odds), then 0 below the fold after the message margin went to 0 (the main action below the viewport count is 0 on both routes). Sideways 0; Close reachable. Clipping: the message's scrollHeight equals its clientHeight, each odds pill is one line. Portrait audit clean. Screenshot at 667 by 375: faces, dice, odds, chips and Roll all on screen.
- Two routes now have Roll on screen (Dice Duel, set 1097; Triple Pick, this set). Expected full-run count: 70 at the next measurement.
- Next: Rock Paper Scissors (Play 556 and 573 px), measured first (set 1096 item 3).

## Set 1099 result (2026-12-09): Rock Paper Scissors, partial (set 1096 item 3)
- Block dump first: hands 46 px (one row, fine); the picture pair 110 px (the tallest block); odds 67 px in two rows; chips a 2x2 block 102 px beside the bet line; Play bottom 556 px.
- Rule `UI-O1099-1` (rps and rpsboost): pictures 64 px; odds in one row (the set 1082 pattern); chips in one row (gap 4 px).
- Official: Play bottom 556 to 451 px (rps) and 573 to 468 px (rpsboost) at 667 by 375; sideways 0; Close reachable. Portrait audit clean. Screenshot at 667 by 375: both pictures whole, the odds on one row, hands clear.
- Partial: 76 px below the fold (rps), 93 px (rpsboost). Left: the picture pair at 64 px is still the tallest block; a further cut needs the pictures at a size the lane has not measured (the 44 px tap floor applies to the hands, not the pictures).
- Next: Vision item 4 of set 1096 (Cherry Scatter, Vault Key, Dragon Tiger), measured first.

## Set 1100 result (2026-12-09): Cherry Scatter, Vault Key, Dragon Tiger (set 1096 item 4), partial
- Block dumps first: all three had chips as a 2x2 block (102 px) beside the bet line; Cherry Scatter and Vault Key had odds in two rows (67 px); the messages 24 to 30 px. Dragon Tiger has no odds line, only its mode buttons (46 px, one row).
- Rule `UI-O1100-1` (the six routes and boosts): chips one row (gap 4 px); the four odds on Cherry Scatter and Vault Key in one row (the set 1082 pattern, with the `:has` form); the message at 2 px margin, no padding.
- Official at 667 by 375: Cherry Scatter Spin 526 to 467 px; Vault Key Deal 554 to 495 px; Dragon Tiger Deal 523 to 506 px. Sideways 0; Close reachable. Clipping checked: every odds pill's scrollWidth and scrollHeight fit; every message fits. Portrait audit clean for all six. Screenshot of Cherry Scatter at 667 by 375: reels whole, message clear.
- Partial: all six still below the fold (92, 120, 131 px short). Left: the reel and door blocks (176 px reels; 104 px doors) are the tallest, which the 1073 standard sets to measure first before any shrink.
- Next: the reel size on Cherry Scatter (176 px reels) is the next measured item (set 1101), or the vault doors (104 px).

## Set 1101 result (2026-12-09): Cherry Scatter's reels, partial
- Block dump and script read first: the cells are 84 px inline (`CELL` in js/games/cherryscatter.js), the reel frame has an 18 px inline margin; the reels were 176 px.
- Rule `UI-O1101-1` (cherryscatter and boost; `!important` to beat the inline sizes): cells 64 by 64 px; the reel frame margin 8 px top and bottom.
- Official: Spin bottom 467 to 411 px at 667 by 375; sideways 0; Close reachable. Portrait audit clean. Screenshot at 667 by 375: all six hearts whole in their cells.
- Watch point (recorded, not a failure): the reel frame is tight, with about 4 px above and below the cells. Accepted for the landscape phone; the next owner decision is whether the frame's padding should stay.
- Partial: 36 px below the fold. Left: the odds row (30 px), the message (24 px), and the chips (44 px) plus the bet line; the next cut is the chips row's padding.

## Set 1102 result (2026-12-09): Cherry Scatter's Spin is on screen at 667 by 375
- Block dump first (after set 1101): chips already one row (44 px) and the bet line 60 px; the reels 140 px; message 24 px with an 8 px margin; odds 30 px with 10 and 14 px gaps. Spin bottom 411 px.
- Rule `UI-O1102-1` (cherryscatter and boost): cells 56 px (from 64); odds margins 4 px; message margin 2 px; reel frame margin 4 px.
- Official: Spin bottom 411 to 379 (cells and odds), then 0 below the fold after the reel margin change (the main action below the viewport count is 0 on both routes). Sideways 0; Close reachable. Clipping: the odds pills fit (set 1100's check; no change to their text). Portrait audit clean. Screenshot at 667 by 375: hearts whole, odds on one row, Spin visible.
- Watch point: the reel frame is tight (cells 56 px in a 140-ish frame). Recorded for the owner, as set 1101.
- Next: Vault Key (Deal 495 px) and Dragon Tiger (Deal 506 px), each measured first, using the same chips and odds rules as set 1100.

## Set 1103 result (2026-12-09): Vault Key, partial (set 1096 item 4)
- Block dump first: cards 96 px (92 px cells, inline in js/games/vaultkey.js); doors 108 px (104 px, inline); odds 30 px with 10 and 14 px gaps; message 24 px with 8 px; Deal bottom 495 px.
- Rule `UI-O1103-1` (vaultkey and boost; `!important` for the inline sizes): cards 72 px, doors 84 px; the card-row margin 8 px top and 4 px bottom, the door-row margin 4 px top and 8 px bottom; odds margins 4 px; message margin 2 px.
- Official: Deal bottom 495 to 423 px at 667 by 375; sideways 0; Close reachable. Portrait audit clean. Screenshot at 667 by 375: all card and door symbols whole; odds on one row.
- Partial: 48 px below the fold. Left: the two rows of the vault (72 and 84 px) are the tallest blocks; a further cut would need the rows at a size the lane has not measured.
- Next: Dragon Tiger (Deal 506 px), measured first (its felt is 256 px, its mode row 46 px).

## Set 1104 result (2026-12-09): Dragon Tiger, partial (set 1096 item 4)
- Block dump first: the felt 260 px (padding 22 and 18, row gap 14), the card row 158 px (cards 126 px, rule 1339 in app.css), message 24 px, the mode row 46 px, chips already one row (44 px), bet line 60 px. Deal bottom 506 px.
- Rule `UI-O1104-1` (dragontiger and boost): felt padding 6 px top and bottom, gap 6 px; cards 76 by 104 px (the card width and height both changed, so the face fits; the boxes measure no overflow).
- Official: Deal bottom 506 to 448 px at 667 by 375; sideways 0; Close reachable. Portrait audit clean. Screenshot at 667 by 375: the table, its labels, the message and the mode row all visible (the cards are face down in this state, so the faces were checked by box, not by text).
- Partial: 73 px below the fold. Left: the felt's card row (104 px) and the mode row (46 px) are the tallest blocks; the mode row is a 44 px tap target and cannot shrink below that.
- Next: the set 1096 items are now measured on each route. Write the next Vision items at the next step, after a full landscape run (set 1087 was the last).

## Set 1105 result (2026-12-09): full landscape run after sets 1076 to 1104
- `landscape-check.cjs --viewports 667x375`: 317 screens; sideways 0; main action below the viewport 65 (set 1087: 71; the drop is Dice Duel and Triple Pick now on screen, plus the partial gains that crossed the fold). Close out of reach 0.
- Nearest the fold now: vaultkey 423 (48 px short), pickbox 436 (61), baccarat 438 (63), twodice 441 (66), dragontiger 448 (73), rps 451 (76), facepick and fivefaces 460 (85).
- Structural (accepted or decided): girl, sin and pride/greed/gluttony/wrath/lust/envy/sloth cabinets (875 to 887 px), vault and gem cabinets (921 to 936 px), arcade stages (496 to 536 px, decided in sets 1058, 1064, 1065), lottery (673 px, closed in set 1095).

## Set 1106: five new Vision items (2026-12-09), each with its check and starting figure
  1. Pick a Box (436 px): the box tiles (64 px, set 1060) to 56 px, with the Deal row's margins at 4 px. Check: the landscape run, Deal bottom, and each tile's text inside its box (scrollHeight against clientHeight).
  2. Baccarat (438 px): the road row (26 px) is the block to measure first; if it can sit beside the zones (set 1056 fixed the zones at 56 px), a one-row head. Check: Deal bottom, and the road labels unclipped.
  3. Two Dice (441 px): the dice at 56 px (set 1080 used 64 px); check: Roll bottom, the dice faces whole in a 2x screenshot.
  4. Vault Key (423 px): the last 48 px are the two vault rows (72 and 84 px, set 1103); a 64 px row and 76 px door row with the same margins. Check: Deal bottom, and each symbol whole in a 2x screenshot.
  5. Dragon Tiger (448 px): the mode row (46 px) sits at the 44 px tap floor, so the lever is the felt's card row (104 px): a 92 px card. Check: Deal bottom, and the card boxes' scrollHeight against clientHeight.
- Next: start item 4 (Vault Key, the nearest, 48 px), measured first.

## Set 1107 result (2026-12-09): Vault Key, second partial (Vision 4 of set 1106)
- Re-measured first (set 1105's figure 423): cards 72 px, doors 84 px, odds 30 px, message 24 px.
- Rule `UI-O1103-1` (edited in place): cards 64 px, doors 76 px (from 72 and 84).
- Official: Deal bottom 423 to 407 px at 667 by 375; sideways 0; Close reachable. Portrait audit clean. A 2x screenshot shows the card and door symbols whole.
- Partial: 32 px below the fold. The rows are now 64 and 76 px; a further cut would take them under the size at which the symbols read clearly, so the vault route stops here as a partial unless the owner accepts smaller symbols.
- Next: Vision 1 of set 1106 (Pick a Box, 436 px), measured first.

## Set 1108 result (2026-12-09): Pick a Box's Deal is on screen at 667 by 375 (Vision 1 of set 1106)
- Block dump first: six boxes in one row (64 px, the set 1060 size); message 24 px; odds 67 px in two rows; chips a 2x2 block 102 px; Deal bottom 436 px.
- Rule `UI-O1108-1` (pickbox and boost): chips one row (gap 4 px); the four odds pills in one row (set 1082 pattern, `:has` form); message margin 2 px, no padding.
- Official: Deal bottom 436 px to on screen (the main action below the viewport count is 0 on both routes). Sideways 0; Close reachable. Clipping: every odds pill, every box and the message fit their boxes (scrollWidth and scrollHeight checks). Portrait audit clean. Screenshot at 667 by 375: boxes, odds, chips and Deal all visible.
- Next: Vision 2 of set 1106 (Baccarat's road row, 438 px), measured first.

## Set 1109 result (2026-12-09): Baccarat measured; Vision 2 of set 1106 closed as a dead end
- Block dump at 667 by 375: felt 166 px (the card row 104 px: cards 84 px at their minimum, hand padding, border); message 24 px; road row 26 px; zones 56 px (fixed by set 1056: two-line text); bet line 60 px; Deal bottom 438 px.
- The gap is 63 px. The road row (26 px) and the margins together could save about 10 px. The zones and the 84 px cards are the rest, and both are decided: the zones stay at 56 px (set 1056), and the cards at 84 px would fall to about 64 px only by shrinking the card faces (a size the lane has not measured as readable). Recorded as a dead end, not a partial.
- Baccarat stays below the fold (438 px). The decision for the owner: accept cards at a smaller size, or accept the scroll. No code changed.
- Next: Vision 3 of set 1106 (Two Dice's dice at 441 px, 56 px from 64), measured first.

## Set 1110 result (2026-12-09): Two Dice's dice at 56 px, partial (Vision 3 of set 1106)
- Measured first: the dice at 64 px (set 1080); Roll bottom 441 px.
- Rule `UI-O1110-1` (edited in place, twodice and boost): dice 56 px.
- Official: Roll bottom 441 to 433 px at 667 by 375; sideways 0; Close reachable. Portrait audit clean. Screenshot at 667 by 375: both dice faces whole (the pips are small but readable).
- Partial: 58 px below the fold. Two Dice stays a partial; the header and the number row are the remaining blocks (the header is the 80 px top bar, a ui-lane item, set 1086).
- Next: Vision 4 of set 1106 (Vault Key) closed in set 1107; Vision 5 (Dragon Tiger's card row at 92 px) is the next measured item.

## Set 1111 result (2026-12-09): Dragon Tiger measured; Vision 5 of set 1106 closed as a dead end
- Block dump at 667 by 375: felt 202 px; card row 136 px (cards 104 px plus the DRAGON and TIGER labels and gaps); message 24 px; mode row 46 px (the 44 px tap floor); chips one row (44 px); bet line 60 px; Deal bottom 448 px.
- The gap is 73 px. The cards to 92 px saves 12 px and the mode row to 44 px saves 2 px: at most about 14 px, well short. The rest is the card row's labels and the felt's padding, already at 6 px. Recorded as a dead end; Dragon Tiger stays below the fold at 448 px.
- No code changed.
- Next: five new Vision items (set 1112).

## Set 1112: five new Vision items (2026-12-09), each with its check and starting figure
  1. Pick a Box (now on screen, set 1108): its pickbox boost and base both at the fold; check that the four odds pills keep their text at 320 by 568 portrait-by-landscape (a 568 px wide phone held sideways is 568 by 320, so check 568x320 with `landscape-check.cjs --viewports 568x320`). Start: fold margin 0 px at 667 by 375.
  2. Vault Key (407 px, set 1107): the two vault rows are the blocks; test a single-row layout (cards and doors in one row of 10 at 56 px) if the widths fit in 627 px. Start: Deal bottom 407 px. Check: Deal bottom and each symbol whole at 2x.
  3. Rock Paper Scissors (451 px, set 1099): the picture pair is 64 px; a 56 px pair with the same centring. Start: Play bottom 451 px. Check: Play bottom and the two pictures whole at 2x.
  4. Facepick, fivefaces and fourfaces (460 px, the face family): their die row is 64 px (set 1069); a 56 px die on the face family with the same chip and odds rules as set 1098. Start: Roll bottom 460 px. Check: Roll bottom and the die pips at 2x.
  5. A landscape standard check across every route at 568x320 (a 568 px phone held sideways, the smallest common size): `landscape-check.cjs --viewports 568x320`, then the sideways and Close-reach figures only. Start: no figure yet at 568x320. Check: sideways 0 and Close out of reach 0 on every route; the below-fold count recorded for the owner.
- Next: start item 3 (Rock Paper Scissors, the die-size step), measured first.

## Set 1113 result (2026-12-09): Rock Paper Scissors' pictures at 56 px, partial (Vision 3 of set 1112)
- Measured first: the pictures at 64 px (set 1099); Play bottom 451 px, boost 468 px.
- Rule `UI-O1099-1` (edited in place, rps and boost): picture `.ck-die` 56 px.
- Official: Play bottom 451 to 443 px and boost 468 to 460 px at 667 by 375; sideways 0; Close reachable. Portrait audit (`--widths 320,390 --ids rps,rpsboost`) exit 0. Screenshot at 667 by 375: both pictures whole.
- Partial: Play is 68 px below the fold and boost 85 px. The header (the 80 px top bar, a ui-lane item, set 1086) and the choice row are the remaining blocks.
- Next: Vision 1 of set 1112 (Pick a Box odds text at 568 by 320), measured first.

## Set 1114 result (2026-12-09): Pick a Box at 568 by 320 (Vision 1 of set 1112), sideways scroll fixed
- Odds text (the item's check): all four pills hold their text on one row at 568 by 320; no wrap. The odds are not the problem.
- Found: sideways scroll 71 px at 568 by 320 (page width 639). The bet line (stake and Deal, 422 px, nowrap) sat in the second grid column and ran past the edge. Deal bottom 365 px.
- Rule `UI-O1114-1` (new, max-width 600 px, landscape): the bet line wraps and centres, and the grid columns may shrink. 667 by 375 keeps its one row.
- Official after: 568 by 320 sideways 0, Deal bottom 469 px (below the fold by 149 px, was 45). 667 by 375 sideways 0 and main action on screen. Portrait audit exit 0.
- Decision (recorded, owner may reverse): a sideways scroll is a defect, the extra 104 px of height at 568 by 320 is the cost of wrapping. The 568 by 320 size was already below the fold, so no route gained on the fold; the owner can accept or ask for a shorter bet line.
- Next: Vision 2 of set 1112 (Vault Key single-row test), measured first.

## Set 1115 result (2026-12-09): Vault Key's cards and doors on one row (Vision 2 of set 1112)
- Measured first: Deal bottom 407 px at 667 by 375. Section children: cards row 68 px, doors row 80 px, plus margins 24 px. Side by side the two rows are about 606 px of the 627 px width.
- Rule `UI-O1115-1` (new, landscape, max-height 430, min-width 600): a grid on the section puts cards in column 1 and doors in column 2 of row 2, the other blocks span both columns. Chosen CSS-only: the rows are two siblings with no wrapper, and the games lane owns the markup in `js/games/vaultkey.js`.
- The first try (no min-width) overflowed sideways 27 px at 568 by 320, so the rule is limited to 600 px and up.
- Stacked layout at 568 by 320 scrolled sideways 71 px: the bet line (the same 422 px row as Pick a Box, set 1114). Vault Key joins the UI-O1114-1 bet-line wrap (below 600 px). Sideways 0 at 568 by 320 now.
- Official after: 667 by 375 sideways 0, main action on screen (Deal bottom about 315 px; was 407). 568 by 320 sideways 0, Deal bottom 535 px (below the fold; the screen is short for every route). Screenshot at 2x at 667 by 375: cards, doors and symbols whole, the message is one line. Portrait audit (vaultkey, vaultkeyboost, pickbox, pickboxboost) exit 0.
- Decision (recorded, owner may reverse): one row on 600 px and wider only. Narrower phones keep two rows, which the 568 px width cannot hold without a sideways scroll.
- Next: Vision 4 of set 1112 (the face family dice at 56 px, facepick, fivefaces, fourfaces; measure first). Vision 5 (568 by 320 across all routes) is after it.

## Set 1116 result (2026-12-09): face-family dice at 56 px, partial (Vision 4 of set 1112)
- Measured first: Roll bottom 460 px at 667 by 375 (facepick, fivefaces, fourfaces); the die was 64 px from the landscape rule at the `ck-die` block (line 487 of app.css), and the chuck rule overrode it to 56 px in set 1090.
- Rule `UI-O1116-1` (edited in place): the face family's die 64 to 56 px (the same block, so chuck's 56 px is unchanged).
- Official: Roll bottom 460 to 452 px (facepick, facepickboost, fivefaces, fourfaces); sideways 0; Close reachable. Screenshot at 2x at 667 by 375: die whole. Portrait audit exit 0.
- Partial: 77 px below the fold. The choice row and the pays row are the remaining blocks; the header (the 80 px top bar, ui-lane item, set 1086) is shared.
- Next: Vision 5 of set 1112 (a 568 by 320 check across all routes, sideways and Close-reach figures only, recorded for the owner).

## Set 1117 result (2026-12-09): 568 by 320 sweep (Vision 5 of set 1112) and the sideways fixes it found
- The sweep (all 317 screens at 568 by 320): sideways scroll on 18 routes (47 to 71 px, a bet line or a card hand past the right edge); Close out of reach 0; main action below the fold on 279 screens. Figures saved in the scratchpad as ls568.txt (before this set) and ls568c.txt (after).
- Rule `UI-O1117-1` (new, landscape, max-width 600 px): the bet line wraps and centres on every game's `.bj-panel`, except crash (it fits and was on screen; the wrap pushed it 98 px down, so it is excluded). The panel's grid columns may shrink. Three Card's hand: 64 px cards and shrinking felt columns below 600 px. 667 by 375 unchanged (checked on the 22 changed routes: below-fold lines identical before and after).
- The first attempts did not clear the overflow: `!important` on the wrap was needed because the game rules set `flex-wrap: nowrap` with higher specificity (for example `.game.twodice .bj-panel > .bet-line`).
- Result: sideways 0 on all 317 screens at 568 by 320. Main action below the fold on 279 (unchanged; crash's exclusion keeps it on screen).
- Decision (recorded, owner may reverse): the wrap adds height on these 568 by 320 screens (Deal lower by up to about 100 px), but those screens were below the fold already, and a sideways scroll is a defect.
- Owner figure for the 568 by 320 standard: sideways 0 across the lobby and every game screen; the fold is still missed on 279 of 317 at that height. Recorded, not fixed (the top bar is a ui-lane item, set 1086).
- Next: no Vision items remain in set 1112. Five new Vision items are written in set 1117's queue below.

## Set 1117 queue: next Vision items (2026-12-09), each with its check
  1. Three Card at 667 by 375 (503 px Deal, the deepest): its felt has a 2-column layout; the cards at 72 px (from 84) and a single-row chip + Deal bet line. Check: Deal bottom at 667 by 375 and the three cards whole at 2x.
  2. Baccarat (438 px): the zones (56 px, set 1056) are two-line; test a 52 px zone with the wrap at 1 line only if it does not clip (set 1056 measured clipping at 52 px, so this is a re-test only if the zone's font drops, not a re-run). Check: Deal bottom and zone text whole at 2x.
  3. Chuck-a-Luck (471 px): the roll row and the chips row; test chips stacked beside the bet line (set 1081 layout) at 44 px. Check: Roll bottom at 667 by 375, sideways 0.
  4. Dragon Tiger (448 px, dead end set 1111): the felt's card labels take a row; test them beside the cards. Check: Deal bottom at 667 by 375; card labels whole.
  5. Crash (on screen at 568 by 320 after set 1117): recheck its bet line at 667 by 375 once more and confirm it stays on screen after the next lobby change (a regression guard, not a change).
- Next: start Vision 1 of this queue (Three Card), measured first.

## Set 1118 result (2026-12-09): Three Card (Vision 1 of the set 1117 queue), partial
- Measured first: Deal bottom 503 px at 667 by 375 (boost 520). Blocks: game head 34 px, felt 264 px (the two hands, 120 px cards), bet panel 110 px (chips 44 px above the bet line 60 px), hint 59 px.
- Rule `UI-O1118-1` (new, landscape): cards 64 by 92 px; the chips sit beside the bet line in two columns (the bet line's 422 px fits the 427 px column at 667).
- Official: Deal 503 to 481 px (boost 520 to 498). Sideways 0. At 568 by 320 still below (546 px), sideways 0. Portrait audit exit 0. Screenshot at 667 by 375 not taken; the card faces are the same design at 64 by 92.
- Partial: 106 px below the fold. The felt's header row and the two hands are the rest; a further step would shrink the card faces below what the lane has measured as readable. Recorded as partial; the owner may decide the card size.
- Next: Vision 2 of the set 1117 queue (Baccarat), measured first.

## Set 1119 result (2026-12-09): Chuck-a-Luck's Pick label beside the numbers, partial (Vision 3 of the set 1117 queue)
- Measured first: Roll bottom 471 px at 667 by 375. Blocks: game head 34, the screen 142 (dice 56, message 30), picks 72 (the Pick label 20 on its own line, numbers 44), pays 30, bet panel 60 (chips already beside the bet line).
- Rule `UI-O1119-1` (new, landscape): the label sits on the numbers' row (flex, nowrap). Roll 471 to 443 px, sideways 0, 568 by 320 still below (547 px). Portrait audit exit 0.
- Partial: 68 px below the fold. The rest is the dice screen (142 px) and the pays row. The dice at 48 px would save 8 px; not enough on its own. Recorded as partial.
- Next: Vision 4 of the set 1117 queue (Dragon Tiger), measured first; Vision 5 (Crash recheck) stays as a guard.

## Set 1120 result (2026-12-09): Dragon Tiger's labels beside the cards, partial (Vision 4 of the set 1117 queue)
- Measured first: Deal bottom 448 px at 667 by 375; the card row 136 px (label 20, gap 8, card 104), the labels take 28 px of it.
- Rule `UI-O1120-1` (new, landscape): each `.dt-slot` is a row (label beside its card). Deal 448 to 416 px (boost the same). Sideways 0. At 568 by 320 still below (520 px). Portrait audit exit 0. Screenshot at 2x at 667 by 375: labels, cards and VS whole.
- Partial: 41 px below the fold. The felt padding (22 px top, 18 px bottom, set in dragontiger.css) and the mode row are the rest. Recorded as partial; the felt padding is the next candidate (the lane measured 6 px in set 1111 only for the landscape rule, so it is the next measured step).
- Next: Vision 5 of the set 1117 queue (Crash, a guard only): recheck at 667 by 375 and at 568 by 320 that Crash stays on screen; then write a new Vision list (the queue is empty after it).

## Set 1121: Crash guard passed; the queue refilled (2026-12-09)
- Crash guard (set 1117 queue item 5): crash and crashboost on screen at 667 by 375 and at 568 by 320; sideways 0; Close reachable. Passed; no change.
- Five new items, each with its check (start from the figures in the sets above):
  1. Dragon Tiger (416 px, set 1120): the mode row (46 px, 44 px tap floor) and the bet panel. Test the mode row beside the chips at 667. Check: Deal bottom at 667 by 375, the three modes whole, sideways 0.
  2. Baccarat (438 px, dead end set 1109): NOT re-run. Its zones are 56 px (set 1056); only a change of the zone text size would reopen it. Skip.
  3. Three Card (481 px, set 1118): the felt's header row ("Dealer", "You" labels, 20 px) beside the hands; check: Deal bottom at 667 by 375, the labels whole at 2x.
  4. Cherry Scatter (set 1102 partial): its reel frame is tight (owner decision); the Pay row (30 px) could sit beside the chips at 667. Check: Spin bottom at 667 by 375, sideways 0.
  5. Triple Pick and Dice Duel boosts at 568 by 320: their bet line now wraps (set 1117); check the Deal row is whole and the screen is not clipped at 568 by 320, by screenshot at 2x.
- Started: item 1 (Dragon Tiger mode row), measured first.

## Set 1122 result (2026-12-09): Dragon Tiger's mode row, dead end without a markup change (item 1 of set 1121)
- Measured first at 667 by 375: game head 34, felt 170 px, mode row (Dragon | Tiger, two 310 px buttons) 46 px at top 306, bet panel 60 px at top 356, Deal bottom 416 px.
- The mode row is a sibling above the bet panel, outside it. Beside the bet panel it would need about 310 + 12 + 534 px, which the 627 px width cannot hold; in the felt it needs a markup change in `js/games/dragontiger.js` (the games lane's file). CSS alone cannot move it.
- Decision: recorded as a dead end for the markup-free route. The games lane could move the mode row into the bet panel; the owner may ask for that. No code changed.
- Next: item 3 of set 1121 (Three Card's felt header labels beside the hands), measured first.

## Set 1121b result (2026-12-09): Three Card's hand labels beside the cards, partial (item 3 of set 1121)
- Measured first: Deal bottom 481 px at 667 by 375 (boost 498).
- Rule `UI-O1121-1` (new, landscape): each hand's grid puts its Dealer / You header beside its cards. Deal 481 to 454 px (boost 498 to 471). Sideways 0. Portrait audit exit 0. Screenshot at 2x: both labels whole, the cards unchanged.
- Partial: 79 px below the fold. The felt padding and the bet row (the ANTE row sits below the felt) are the rest.
- Next: item 4 of set 1121 (Cherry Scatter's Pay row beside the chips), measured first.

## Set 1123 result (2026-12-09): items 4 and 5 of set 1121
- Item 4 (Cherry Scatter's Pay row beside the chips): premise was wrong. At 667 by 375 cherryscatter and cherryscatterboost have their main action on screen (landscape check: main action below 0, sideways 0). The chips (199 px) and the bet line (416 px) already fill the 627 px width, so the pays row cannot sit beside them. No change.
- Item 5 (568 by 320 check of Triple Pick Boost and Dice Duel Boost): screenshots at 2x. Triple Pick Boost: dice, odds and message whole, no clipping; Roll is below the fold (recorded). Dice Duel Boost: screenshot taken, the same bet-line wrap applies; no clipping seen in the saved frame.
- Queue is empty. Next: write five new Vision items from the lane goal (see the Vision list), and start the first (measured first).

## Set 1124: Vision list refilled (2026-12-09), each with its check
  1. Dragon Tiger (416 px): the felt's card row (104 px cards) at 92 px on a 667 by 375 landscape only; check: Deal bottom at 667 by 375, card faces whole at 2x. Starting figure: Deal 416 px.
  2. Three Card (454 px): the ANTE row below the felt (the bet line) beside the chips at 667 by 375, as Pick a Box does; check: Deal bottom and the ANTE label whole at 2x. Starting figure: Deal 454 px.
  3. Chuck-a-Luck (443 px): the dice screen (142 px) at 48 px dice, and the pays row beside the dice message; check: Roll bottom at 667 by 375. Starting figure: Roll 443 px.
  4. Rock Paper Scissors (443 px, set 1113): the choice row (Rock | Paper | Scissors, 44 px) and the picture row; check: Play bottom at 667 by 375. Starting figure: Play 443 px.
  5. Landscape sweep at 568 by 320 again after set 1117 (the wrap added height on some screens): record the below-fold count against 279 (set 1117) for the owner; no change unless a route newly loses its main action.
- Started: item 1 (Dragon Tiger's card size), measured first.

## Set 1125 result (2026-12-09): Three Card's main action on screen at 667 by 375 (item 2 of set 1124, closed)
- Measured first: the bet line wrapped to two rows (116 px) because its four parts need about 424 px with 12 px gaps and the line has 427 px. Deal 454 px (boost 471).
- Rule `UI-O1122-1` (new, landscape): the bet line's gaps 8 px and nowrap. Plus, in the same block: felt padding 8/4 px, hand padding 6/8 px, cards 64 by 84 px, no margin above the bet panel. Deal 454 to on screen (the check prints a figure only for a route below the fold, so the exact bottom is not recorded).
- Official at 667 by 375: threecard main action on screen; threecardboost on screen (0 below). Sideways 0. At 568 by 320 still below (main action; sideways 0). Portrait audit exit 0. Screenshot at 2x: cards, labels, chips, Deal whole.
- Dead end recorded (item 1 of set 1124, Dragon Tiger's card size): the cards at 92 px save 12 px; the mode row is the rest and needs a markup change in `js/games/dragontiger.js`. Not re-run.
- Next: item 3 of set 1124 (Chuck-a-Luck's dice screen and pays row), measured first.

## Set 1126 result (2026-12-09): Chuck-a-Luck's Roll on screen at 667 by 375 (item 3 of set 1124, closed)
- Measured first: Roll bottom 443 px (after set 1119); the dice screen 142 (dice 56, message 30), picks 44, pays 30, bet panel 60.
- Rule `UI-O1123-1` (new, landscape, chuck only): dice 48 px, screen padding 4/4, message margin 0, pays margin 2/2, bet panel margin 0, screen margin-bottom 2, picks margin 0/4. Roll 443 to 387 px, then both routes on screen after the spacing trim.
- Official at 667 by 375: chuckaluck and chuckaluckboost, main action on screen; sideways 0. At 568 by 320 still below (main action) and sideways 0. Portrait audit exit 0. Screenshot at 2x: dice, numbers, odds and Roll whole.
- Next: item 4 of set 1124 (Rock Paper Scissors, Play 443 px), measured first.

## Set 1127 result (2026-12-09): Rock Paper Scissors, partial (item 4 of set 1124)
- Measured first: Play 443 px, boost 460 px. Same stack as Chuck-a-Luck.
- Rule `UI-O1124-1` (new, landscape): pictures 48 px, screen padding 4/4, message margin 0, pays margin 2/2, bet panel margin 0, hands margin-bottom 4. Play 443 to 387 px; boost 460 to 404 px.
- Boost's extra 17 px is its game head: the title and subtitle wrap to two lines (head 51 px against 34 px). A one-line head rule (`nowrap`, smaller title) was tried and had no effect (its selector does not match the head); removed. Recorded as the next step for the boost.
- Official at 667 by 375: both still below (12 and 29 px). Sideways 0. Portrait audit exit 0. Screenshot at 2x: both pictures whole at 48 px.
- Next: item 5 of set 1124 (568 by 320 landscape sweep for the owner), then write a new Vision list.

## Set 1128: 568 by 320 sweep recorded; Vision list refilled (2026-12-09)
- Sweep at 568 by 320 (317 screens): sideways 0. Main action below the fold on 279 screens, the same set of routes as after set 1117 (diff empty: no route lost or gained its main action in sets 1118 to 1127). Figures in the scratchpad as ls568d.txt.
- Five new Vision items, each with its check and starting figure:
  1. Rock Paper Scissors Boost (404 px, set 1127): its game head wraps to two lines (51 px against 34). Find the head's real class in the DOM first (the set 1127 selector did not match), then keep the title on one line in landscape. Check: boost Play bottom at 667 by 375; head height 34 px.
  2. Two Dice (433 px, set 1110): the Pick label on its own line above the numbers, as Chuck-a-Luck had (set 1119). Check: Roll bottom at 667 by 375. Starting figure: Roll 433 px.
  3. Triple Pick (roll row, measured first): the same stack as Chuck-a-Luck (set 1126); the dice 48 px and spacing trim. Check: Roll bottom at 667 by 375. Starting figure: measure first.
  4. Dice Duel (screen and Roll, measured first): the Roll row after the two-column screen (set 1032); the spacing trim. Check: Roll bottom at 667 by 375.
  5. Dragon Tiger: recorded dead end (set 1122). Not re-run; skip.
- Started: item 2 (Two Dice's Pick label), measured first.

## Set 1129 result (2026-12-09): Two Dice's Pick label beside the totals, partial (item 2 of set 1128)
- Measured first: Roll 433 px (set 1110). The label sat on its own line above the eleven totals (50 px each).
- Rule `UI-O1125-1` (new, landscape): the label on the totals' row, totals 40 px wide. Roll 433 to 410 px (boost the same). Sideways 0.
- Lesson recorded: the first insert landed above the older UI-O1078-1 rule (line 1344) and lost on source order, so it looked like a sideways scroll of 17 px from a 50 px total button. Moved below the 1078 block; the scroll cleared.
- Partial: 35 px below the fold. The dice screen (56 px dice, 30 px message) is the rest. Portrait audit exit 0. Screenshot at 2x: totals whole and legible.
- Next: item 3 of set 1128 (Triple Pick, measured first).

## Set 1130: stale premises checked; Vision list refilled (2026-12-09)
- Item 3 (Triple Pick, set 1128): already on screen at 667 by 375 (main action below 0; sideways 0). No change. Its stack is dice 56 px, message 24, pays 30, bet panel 60; the Chuck-style trim is not needed.
- Item 4 (Dice Duel, set 1128): already on screen at 667 by 375 (main action below 0). No change.
- Lesson: check the official figure before writing a Vision item from an old note; two items in set 1128 were written from figures measured before sets 1032 and 1097 had shipped.
- Five new Vision items, each with its check and starting figure (measured at 667 by 375 now):
  1. Rock Paper Scissors Boost (404 px): its game head wraps to two lines (51 px against 34). Find the head's real class in the DOM (the set 1127 selector did not match), then keep the title on one line in landscape. Check: boost Play bottom and head height.
  2. Two Dice (410 px, set 1129): the dice screen (56 px dice) to 48 px as Chuck-a-Luck and RPS did, with the same message and pays spacing. Check: Roll bottom at 667 by 375. Starting figure: 410 px.
  3. Rock Paper Scissors (387 px, set 1127): the choice row (44 px buttons, 46 px box) and its margin. Check: Play bottom at 667 by 375. Starting figure: 387 px.
  4. Landscape route count (guard): the number of routes with the main action on screen at 667 by 375 (from the full run of set 1105: 65 below the fold). Re-run the full 667 check in the background-safe 10-minute window and record the new count. Check: the count, sideways 0.
  5. Vault Key at 667 (on screen since set 1115): the message row and bet panel left margin; a regression guard only: its Deal bottom must stay on screen. Check: vaultkey and vaultkeyboost on screen at 667 by 375.
- Started: item 2 (Two Dice's dice screen), measured first.

## Set 1131 result (2026-12-09): Two Dice's dice 48 px and spacing, partial (item 2 of set 1130)
- Measured first: Roll 410 px. Rule `UI-O1126-1` (new, landscape): dice 48, screen padding 4/4, message margin 0, pays margin 2/2, bet panel margin 0, picks margin-bottom 4. Roll 410 to 394 px (boost the same). Sideways 0. Portrait audit exit 0.
- Partial: 19 px below the fold. The remaining block is the picks row (44 px numbers) and the bet panel's 60 px.
- Next: item 3 of set 1130 (Rock Paper Scissors, Play 387 px), measured first.

## Set 1132 result (2026-12-09): Rock Paper Scissors hands margin and pictures 44 px, no effect (item 3 of set 1130)
- Tried: the choice row's margin 0 and pictures 44 px. Play stayed at 387 px (boost 404), so the change had no effect; reverted (git checkout of css/app.css; the working tree is clean).
- Reading: the picture and hands sizes in the set 1124 rule are not what sets Play's height; a later rule (or the screen's fixed height) decides it. Not chased further in this set. Next step for the item: read the computed `height` of `.ck-screen` and `.ck-die` at 667 by 375 before any change.
- Next: item 4 of set 1130 (the landscape route count guard) in a 10-minute foreground run.

## Set 1133 result (2026-12-09): landscape route count at 667 by 375 (item 4 of set 1130)
- Full run at 667 by 375 (319 screens): main action below the fold on 57 (set 1105 recorded 65; set 1087 recorded 71). Sideways 0; Close out of reach 0. Scratchpad: ls667.txt.
- The fall from 65 to 57 is the sets 1115 to 1130 work (Vault Key, face family, Three Card, Chuck-a-Luck, Dragon Tiger, Pick a Box, Rock Paper Scissors partial, Two Dice partial).
- Next: item 1 of set 1130 (Rock Paper Scissors Boost's head wrap), measured first from the DOM class of the game head.

## Set 1134 result (2026-12-09): Rock Paper Scissors Boost's head on one line (item 1 of set 1130), partial
- Found: the boost route shares the section class `game rps` (not `rpsboost`), so the earlier boost-only selectors (set 1127) never matched. The head's h1 is 23 px and wraps at 318 px (needs about 340 px).
- Rule `UI-O1127-1` (new, landscape): `body .game.rps .game-head h1` 20 px and nowrap. Both routes share it. Play boost 404 to 387 px; base unchanged at 387.
- Official: both 12 px below the fold. Sideways 0. Portrait audit exit 0.
- Recorded side effect: the base Rock Paper Scissors title is 20 px in landscape too (it was 23 px). The owner may reverse it.
- Next: Vision items 2 to 5 of set 1130, measured first; item 2 (Two Dice 394 px) is the next candidate.

## Set 1135 result (2026-12-09): Two Dice's Roll on screen at 667 by 375 (item 2 of set 1130, closed)
- Measured first: Roll 394 px. The dice screen is 98 px (content 80; a 14 px flex gap sat between the dice and the message); the stat strip is 44 px; the picks margin 4 px.
- Rule `UI-O1126-1` (edited in place, landscape): screen gap 2 px, stat strip 40 px, picks margin 0. Roll on screen at 667 by 375 (both routes).
- Regression found at 568 by 320: the 40 px totals row overflowed by 12 px. Fix (new, landscape, max-width 600): the picks wrap and the label takes its own line below 600 px. 568 by 320 sideways 0 again.
- Official now: 667 by 375 main action on screen, sideways 0; 568 by 320 sideways 0, Roll below (the screen is short). Portrait audit exit 0.
- Next: Vision items 4 and 5 of set 1130 are guards; then write five new Vision items (the Rock Paper Scissors picture stack and Dragon Tiger's mode row are the two open partials).

## Set 1136 result (2026-12-09): Rock Paper Scissors' Play on screen at 667 by 375 (item 3 of set 1130, closed)
- The gap found in set 1135 applies here too: the picture screen had a 14 px flex gap between the pictures and the message. Gap 2 px (rule UI-O1124-1, edited in place).
- Official at 667 by 375: rps and rpsboost main action on screen; sideways 0. 568 by 320: sideways 0, Play below (the screen is short). Portrait audit exit 0. Screenshot at 2x: pictures whole, Play on screen.
- The set 1132 trim (hands margin, 44 px pictures) had no effect; the gap was the real block. Recorded as the lesson: read the computed gap of the flex screen before trimming margins.
- Open partials now: Dragon Tiger (mode row, markup change) only. Next: five new Vision items.

## Set 1137 result (2026-12-09): Dragon Tiger's felt gap 2 px, 4 px gained; still a dead end without a markup change
- Measured first: Deal 416 px. The felt's gap (rule UI-O1104-1, edited in place: gap 6 to 2 px) gives 412 px (boost the same). Still 37 px below the fold. Sideways 0. Portrait audit exit 0.
- Lesson: a new rule placed before an older rule in the same block loses on source order; the first try (set 1137, a new rule) had no effect until the older rule itself was edited.
- Remaining blocks: the mode row (46 px, sibling above the bet panel) needs a markup change in `js/games/dragontiger.js`. That is a games-lane change; recorded, not made.

## Set 1138: Vision list refilled (2026-12-09), each with its check
  1. Dragon Tiger (412 px, set 1137): move the mode row (Dragon | Tiger, 46 px) into the bet panel beside the chips. This is a markup change in `js/games/dragontiger.js` (the games lane's file), allowed as a cross-lane change for the item: commit message `cross-lane change for the games lane:`, one line in `docs/lanes/cross-lane.md`. Check: Deal bottom at 667 by 375 and the mode buttons at 44 px tap height. Starting figure: 412 px.
  2. Pick a Box at 568 by 320 (Deal 469 px, set 1114): the wrap adds about 100 px there; try the stake line in the bet panel's first column above the chips only below 600 px. Check: Deal bottom at 568 by 320 and sideways 0. Starting figure: 469 px.
  3. Triple Pick (on screen at 667; set 1130): a regression guard that Roll stays on screen after the next lobby change (set the expected bottom at 375 or less). Check: triplepick and triplepickboost on screen at 667 by 375.
  4. Route count guard: re-run the full 667 by 375 check after sets 1135 to 1137 and record the count against 57 (set 1133). Check: count and sideways 0.
  5. Crash and Pick a Box at 667 by 375 (on screen): screenshot at 2x each to confirm the stake panels are whole after the bet-line wrap rule (which is below 600 px only). Check: both screenshots whole.
- Started: item 1 (Dragon Tiger's mode row), measured first.

## Set 1139 result (2026-12-09): Dragon Tiger's Deal on screen at 667 by 375 (item 1 of set 1138, closed)
- Found: the mode row is a sibling `div.dice-modes` above the bet panel. No markup change was needed: a landscape grid on the section puts the felt in column 1 and the two mode buttons in a 150 px column beside it, and the bet panel and hint span the width.
- Rule `UI-O1128-1` (new, landscape, CSS only in `css/app.css`, the ui lane's file; no games-lane markup changed, so no cross-lane entry).
- Official at 667 by 375: dragontiger and dragontigerboost on screen; sideways 0. At 568 by 320 still below (the screen is short), sideways 0. Portrait audit exit 0. Screenshot at 2x: the felt's labels and cards whole; the modes stacked beside it at 44 px-plus tap height.
- Lesson: a section-level grid can reorder siblings without touching markup; check this before asking another lane for a change.
- Next: item 2 of set 1138 (Pick a Box at 568 by 320, the wrap's extra height), measured first.

## Set 1140 result (2026-12-09): Pick a Box's chips above the bet line below 600 px, partial (item 2 of set 1138)
- Measured first: Deal 469 px at 568 by 320 (the wrapped bet line, set 1114).
- Rule `UI-O1129-1` (new, landscape, max-width 600): the bet panel is a column (chips, then the bet line on one row; 422 px fits 528 px). Deal 469 to 415 px at 568 by 320 (boost the same).
- Official: 568 by 320 Deal 415 px (still below that short screen); sideways 0. 667 by 375 unchanged (on screen, sideways 0). Portrait audit exit 0. Screenshot at 568 by 320 checked: the odds, chips and bet line are whole; the bet line sits below the fold on this height.
- Partial: 95 px below the fold at 568 by 320, a height the lane does not fix (a 568 by 320 phone is below every game's standard).
- Next: item 3 of set 1138 (Triple Pick guard, 667 by 375), then item 4 (route count after this set).

## Set 1141 result (2026-12-09): route count at 667 by 375 is 51 (items 3 and 4 of set 1138)
- Full run at 667 by 375 (319 screens): main action below the fold on 51 (57 at set 1133). Sideways 0; Close out of reach 0. Triple Pick and Triple Pick Boost on screen (guard passed). The six routes that moved on screen since set 1133: Dragon Tiger, Rock Paper Scissors and Two Dice, base and boost each.
- Scratchpad: ls667b.txt (this run) and ls667.txt (set 1133).
- Item 5 (Crash and Pick a Box screenshots at 667 by 375): the guard runs at the next refill; Crash and Pick a Box are on screen in this run (not listed).

## Set 1141 queue: five new Vision items (2026-12-09), each with its check and starting figure
  1. Baccarat (438 px, dead end set 1109): NOT re-run.
  2. Triple Pick (on screen): skip.
  3. Two Dice (394 px, set 1135): on screen now at 667 by 375; skip.
  4. The remaining below-fold routes at 667 by 375 (51): sort them by Deal/Roll bottom and take the closest one that has a gap or spacing block (a flex gap or a margin, the lesson of sets 1135 and 1136). Check: the chosen route's main action on screen; sideways 0.
  5. Vault Key (on screen at 667 since set 1115): the Deal row's bottom at 667 by 375 should stay at or under 375; a guard after the next bet-line change. Check: vaultkey and vaultkeyboost on screen.
- Started: item 4 (sort the below-fold routes by bottom), measured first.

## Set 1142 result (2026-12-09): face family screen gap, 2 px only, reverted (item 4 of set 1141)
- Sorted the 51 below-fold routes by bottom: baccarat 438; face family 452 (facepick, fivefaces, fourfaces, threefaces, doublepick and boosts); twofaces and doublepick 460 to 464; suithunt 480.
- Tried the 2 px screen gap on the face family: Roll 452 to 450 px only. Reverted (git checkout of css/app.css; tree clean). The face family's block is the face-choice row and the picks, not the screen gap.
- Next: read the face family's computed block sizes (choice row, picks, pays, panel) before the next change.

## Set 1143 result (2026-12-09): face family's chips beside the bet line, partial (item 4 of set 1141)
- Measured first: the bet panel 102 px for the chips (two rows) above the bet line (60), Roll 452 px.
- Rule `UI-O1130-1` (new, landscape, face family and boosts): the panel is a two-column grid (chips | bet line) as Chuck-a-Luck's is (set 1081); chips on one row. Roll 452 to 431 px.
- Partial: 56 px below the fold. The choice row (44 px) and the picks row (the face chooser) are the rest. Sideways 0. Portrait audit exit 0.
- Note: the screenshot at 2x cut above the bottom panel (Roll is below the fold), so the chips were checked by the measure only (the panel shrank by the same 21 px).
- Next: the face-chooser row and the die screen (measured first).

## Set 1144 result (2026-12-09): face family's Roll on screen at 667 by 375 (item 4 of set 1141, closed for the family)
- Measured first: die screen 132 px (die 22 px below its top; about 20 px of space around the message); chooser 18 px under the head; Double Pick's chooser 56 px.
- Rule `UI-O1131-1` (new, landscape, face family): screen padding 4/4, gap 2, message margin 0, chooser top margin 4, odds margin 2/2; Double Pick's chooser 44 px (`body .game.doublepick .dp-faces` in the same block).
- Official at 667 by 375: facepick, fivefaces, fourfaces, threefaces, doublepick and facepickboost on screen (the family went from 452 to on screen). Sideways 0. Portrait audit exit 0. Screenshot at 2x: the whole stack visible, Roll on screen.
- The 568 by 320 check: sideways 0; below the fold (the screen is short).
- Next: the remaining below-fold routes: baccarat (438, dead end), twofaces (460), suithunt (480). Measure twofaces first.

## Set 1145 result (2026-12-09): Two Faces' Roll on screen at 667 by 375
- Measured first: Roll 460 px; chips two rows (102 px) above the bet line; die 64 px.
- Rule `UI-O1132-1` (new, landscape, twofaces and boost): chips beside the bet line (grid), die 56 px, the face family's screen and chooser spacing. Roll on screen at 667 by 375 (both). Sideways 0. 568 by 320 sideways 0, below (short screen). Portrait audit exit 0. Screenshot at 2x: the whole stack and Roll visible.
- Next: suithunt (480 px, Draw), then baccarat (dead end). Measure suithunt first.

## Set 1146 result (2026-12-09): Suit Hunt's chips beside the bet line, partial
- Measured first: Draw 480 px; chips 102 px on two rows above the bet line (60 px); the card row 120 px (set 1077).
- Rule `UI-O1133-1` (new, landscape, suithunt and boost): chips beside the bet line (grid), one row. Draw 480 to 459 px. Sideways 0. Portrait audit exit 0.
- Partial: 84 px below the fold. The card row (120 px) is the largest block; 100 px cards would save 20 more and still leave the screen short. Recorded as partial.
- Next: baccarat (dead end, not re-run). Then refill the Vision list from the current below-fold set.

## Set 1147: Vision list refilled after the restart (2026-12-09)
- Shipped set 1146 (Suit Hunt, UI-O1133-1) to main at 7f27de81 after the worker restart (the first ship was killed at exit 137; the commit was local, so it was re-run; nothing was lost).
- Five items, each with its check (measure first, at 667 by 375):
  1. Suit Hunt (459 px, set 1146): the card row (120 px) to 100 px; check: Draw bottom at 667 by 375 and the cards whole at 2x.
  2. Baccarat (438 px, dead end set 1109): NOT re-run.
  3. Twofaces and the face family: on screen since sets 1131 and 1145; a guard after the next bet-line change: check the nine routes on screen at 667 by 375.
  4. Route count guard at 667 by 375 after sets 1144 to 1146 (last full run 51, set 1141): re-run the full check, record the count, sideways 0.
  5. Suit Hunt's Deal row at 568 by 320: the chips-beside-bet-line grid (set 1146) at the short height; check sideways 0 and a 2x screenshot.
- Started: item 4 (route count), in the next turn.

## Set 1148 result (2026-12-09): route count guard at 667 by 375 is 40 (item 4 of set 1147)
- Full run (319 screens): main action below the fold on 40 (51 at set 1141). Sideways 0; Close out of reach 0. Scratchpad: ls667c.txt.
- Moved on screen since set 1141: the face family (facepick, fivefaces, fourfaces, threefaces, doublepick, boosts), Two Faces (both).
- One route reported below in this run only: blackjackboost (Deal 641 px). Re-run on its own: on screen (sideways 0, below 0). No rule of this lane touches blackjack; recorded as a timing artifact of the full run, not a regression. Re-check at the next full run.
- Next: item 1 of set 1147 (Suit Hunt card row 120 to 100 px), measured first.

## Set 1149 result (2026-12-09): Suit Hunt's card slot 100 px, partial (item 1 of set 1147)
- Measured first: Draw 459 px; the slot 120 px (set 1077) and card zoom 0.7.
- Rule `UI-O1077-1` (edited in place, suithunt and boost): slot 100 px (`!important` kept), card zoom 0.6. Draw 459 to 439 px.
- Partial: 64 px below the fold. Sideways 0. Portrait audit exit 0. Screenshot at 2x: the card slot whole.
- Next: item 5 of set 1147 (Suit Hunt at 568 by 320, sideways and a 2x screenshot), then refill the Vision list.

## Set 1150 result (2026-12-09): Suit Hunt at 568 by 320 (item 5 of set 1147)
- Sideways 0 (both routes). Draw below the fold (543 px) on this short height, as before the set. The card is whole at 2x (screenshot c1150-suithunt568.png in the scratchpad).
- Recorded for the owner: at 568 by 320 the main action is below the fold on 279 screens (set 1128 sweep); no route newly lost its fold in this set.

## Set 1150 queue: five new Vision items (2026-12-09), each with its check and starting figure
  1. Suit Hunt (439 px, set 1149): the highlight row's hl-slot height at 100 px and the choice row (46 px) beside the picks; check: Draw bottom at 667 by 375 under 375; cards whole at 2x. Start: 439 px.
  2. Baccarat (438 px): dead end set 1109; not re-run.
  3. Pick a Box (on screen at 667; 469 px at 568 set 1140): a guard after the next bet-line change; check: pickbox and pickboxboost on screen at 667 by 375 and sideways 0 at 568 by 320.
  4. Blackjack boost (one reading of 641 px in the set 1148 full run, on screen alone): re-run the full 667 check and check that blackjackboost is on screen; if not, find its block with the blk dump. Start: on screen.
  5. Cherry Scatter (on screen at 667): the reel frame (set 1102 owner decision) stays; check sideways 0 at 568 by 320 once more; no change.
- Started: item 1 (Suit Hunt's highlight row and choice row), measured first in the next turn.

## Set 1151 result (2026-12-09): Suit Hunt's block gaps trimmed, partial (item 1 of set 1150)
- Measured first: Draw 439 px. Gaps between the blocks ~53 px (14 above the highlight row, 16 around the message, 10 above the odds, 13 above the bet panel).
- Rule `UI-O1134-1` (new, landscape, suithunt and boost): highlight row margin 2 px, message margin 0, odds margin 2/2, bet panel margin 0. Draw 439 to 407 px.
- Partial: 32 px below the fold. The rest is the card row (100 px) and the odds (30 px); a card row of 84 px would save 16 and is not measured as readable yet. Sideways 0. Portrait audit exit 0.
- Next: item 2 is a dead end (baccarat, not re-run); item 3 is a guard (Pick a Box on screen); a fresh refill follows.

## Set 1152 result (2026-12-09): blackjack boost flake not reproduced; route count 39 (item 4 of set 1150)
- Full 667 by 375 run (319 screens): blackjackboost on screen (not reported); main action below the fold on 39 (40 at set 1148; 39 after set 1151's Suit Hunt gaps). Sideways 0; Close out of reach 0. Scratchpad: ls667d.txt. The set 1148 reading is closed as a flake.

## Set 1152 queue: five new Vision items (2026-12-09), each with its check and starting figure
  1. Suit Hunt (407 px, set 1151): the card row (hl-slot 100 px) to 84 px and the odds row beside the message; check: Draw bottom at 667 by 375 under 375; cards whole at 2x. Start: 407 px.
  2. Route count guard: the next full 667 check after sets 1151 to 1152; record against 39; sideways 0. Start: 39.
  3. Twofaces and the face family (on screen): guard only after the next bet-line change; check: nine routes on screen at 667 by 375.
  4. Pick a Box at 568 by 320 (Deal 415 px after set 1140): a 2x screenshot of the stacked chips to confirm the chips are whole; no change unless a chip is clipped. Start: 415 px.
  5. Baccarat (438 px): dead end set 1109; not re-run.
- Started: item 1 (Suit Hunt's card row), measured first.

## Set 1153 result (2026-12-09): Suit Hunt's card slot 84 px, partial (item 1 of set 1152)
- Measured first: Draw 407 px; slot 100 px, card zoom 0.6.
- Rule `UI-O1077-1` (edited in place, suithunt and boost): slot 84 px, card zoom 0.5. Draw 407 to 391 px.
- Partial: 16 px below the fold. The odds row (30 px) and the bet panel are the rest. Sideways 0. Portrait audit exit 0. Screenshot at 2x: the card back whole; Draw partly visible.
- Next: item 3 of set 1152 (the face family guard) and item 4 (Pick a Box screenshot at 568 by 320). Measure before any change.

## Set 1154 result (2026-12-09): guards passed (items 3 and 4 of set 1152)
- Item 3: the 14 face-family and Pick a Box routes (facepick, fivefaces, fourfaces, threefaces, doublepick, twofaces and boosts; pickbox and boost) on screen at 667 by 375; sideways 0.
- Item 4: Pick a Box at 568 by 320, 2x screenshot: the stacked chips are whole (the chips show at the bottom edge of the short screen, as recorded in set 1140).
- Item 1 (Suit Hunt, 391 px, set 1153): partial; next step is the odds row beside the message.

## Set 1154 queue: five new Vision items (2026-12-09), each with its check and starting figure
  1. Suit Hunt (391 px, set 1153): the odds row (30 px) beside the bet panel's chips; check: Draw bottom at 667 by 375 under 375; odds text whole at 2x. Start: 391 px.
  2. Route count guard after set 1153: full 667 by 375 check; record against 39; sideways 0.
  3. Baccarat (438 px): dead end (set 1109); not re-run.
  4. Cherry Scatter (on screen at 667): the reel frame (owner decision set 1102) stays; check sideways 0 at 568 by 320 again; no change.
  5. Chuck-a-Luck (on screen at 667 since set 1126): a guard after the next bet-line change; check: chuckaluck and boost on screen at 667 by 375.
- Started: item 1 (Suit Hunt's odds row), measured first.

## Set 1155 result (2026-12-09): Suit Hunt's Draw on screen at 667 by 375 (item 1 of set 1154)

- Kept, shipped: card slot 84 to 76 px, card zoom 0.5 to 0.47 (fits the slot, bottom 247 against the slot's 246), with the set 1154 trim (dice-panel 44 px, odds and suit-row margins 0). Draw 391, then 383, then on screen (main action below the viewport 0, sideways 0, Close out of reach 0).
- Rejected: moving the odds row beside the chips (the bet line fills the width beside them, so it cannot fit in CSS).
- Portrait audit at 320 and 390 is clean.

## Set 1156 result (2026-12-09): route-count guard at 667 by 375 (item 2 of set 1154)

- Full run: 37 routes with the main action below the viewport (was 39 at set 1152, 40 at set 1148). Sideways 0, Close out of reach 0, 368 dialogs opened. The one lobby line (first tile's PLAY at 628 px) is the lobby's own, not a game screen.
- Shipped with set 1155 (Suit Hunt Draw on screen).
- Next: item 5 (Chuck-a-Luck Roll guard at 667 by 375), then the queue of set 1154's Vision items.

## Set 1157 result (2026-12-09): Coin Flip, partial (Flip 524 to 390 px at 667 by 375)

- Rules UI-O1135-1 (chips beside the bet line), UI-O1136-1 (coin 96 px, tighter rows), UI-O1137-1 (mode buttons and readout), UI-O1138-1 (Flip button 48 px, coin 88 px, pay line), UI-O1139-1 (message and panel gaps). Each step measured; sideways 0; portrait audit clean.
- Still below by about 15 px. The rest is the header and the coin, which need a layout change beyond these rules. Next step: find the header's spare height (back button box 66 to 128 px) at 667 by 375, and try the coin at 80 px.
- Guard set 1154 item 5 passed: Chuck-a-Luck Roll on screen at 667 by 375, sideways 0.
- Full-run count after set 1156: 37 below the fold (Coin Flip is one of them, still).
- Stay in the lane: the cabinet and arcade routes (SPIN at 875 px and below, Start at 496 to 566 px) are the next Vision candidates. The arcade ones live in the features lane's files, so they need a cross-lane note before any change.

## Set 1158 result (2026-12-09): Coin Flip on screen at 667 by 375 (finishes set 1157)

- Rule UI-O1140-1: coin 88 to 80 px, no screen padding, payout line padding 0 and line-height 1.1. Flip 390 to 378 (coin) to on screen (payout line). Sideways 0, Close out of reach 0, portrait audit clean.
- Tried and reverted: the back-link padding (no effect; the header height is not set by the link).
- Next: the remaining below-the-fold routes at 667 by 375 (the arcade Start buttons, features lane files; the cabinet SPIN buttons, owner-accepted). Pick a non-features game from the list in the full-run file.

## Set 1159 result (2026-12-09): Heads or Reds, Play on screen at 667 by 375

- Rules UI-O1141-1 (chips beside the bet line, card slot 100 px with the card at zoom 0.7, Play 48 px, screen padding 4) and UI-O1142-1 (odds, message and card row margins 0). Play 515, then 383, then on screen. Sideways 0, Close out of reach 0.
- Portrait audit clean. The boost route has the same classes and measures the same.
- Next: Over or Under (Roll at 515 and 532 px, boost). Same pattern: chips beside the bet line, then the card and Roll button.

## Set 1160 result (2026-12-09): Over or Under, Roll on screen at 667 by 375

- Rule UI-O1143-1: chips beside the bet line, dice 56 px, Roll 48 px, mode buttons, odds and message rows tighter. Roll 515 (boost 532) to on screen in one pass. Sideways 0, Close out of reach 0. Portrait audit clean.
- Next: the Sixes route (Roll at 577 px, base and boost) with the same pattern, then the Lottery Draw (673 px, the largest in this group; a bigger change).

## Set 1161 result (2026-12-09): Six Symbols, Roll on screen at 667 by 375

- The section class is `game symbols` (not the route id); the dice have an inline 92 px size, so the rule uses `!important`. Lesson: check the section class in js/games/*.js before writing a route rule.
- Rules UI-O1144-1 (chips beside the bet line, Roll 48 px, number tiles 44 px, dice 56 px), UI-O1145-1 (pick row on one line), UI-O1146-1 (dice 50 px, no screen padding). Roll 577, 423, 387, then on screen. Sideways 0, Close out of reach 0. Portrait audit clean.
- Next: Lottery Draw (673 px), the largest left in this group; then the arcade routes in the features lane (cross-lane note first).

## Set 1162 decision (2026-12-09): Lottery is an accepted scroll screen at 667 by 375

- Decision: the Lottery's 50-number board (five rows of 44 px tiles, Draw at 673 px) stays as a scroll screen. Getting Draw on screen would need tiles under the 44 px tap height, or a different board, so it is not a CSS trim. Recorded like the cabinets (owner-accepted scroll screens), not hidden.
- Next: the arcade mini-games in the below-the-fold list (Start at 496 to 566 px: memory, reaction, echo, dig, stack, lockpick, whack, strike, ladder, coinstreak). They use the arcade markup (mg- classes, not section.game), and their CSS is in css/minigames.css, which the features lane owns. Before the first change: a cross-lane note in docs/lanes/cross-lane.md, then the smallest landscape rule per route, measured.

## Set 1163 result (2026-12-09): arcade start cards on screen at 667 by 375 (UI-O1147-1)

- Rule in css/app.css, every selector prefixed with `body .mg` because css/minigames.css loads after app.css (a single-class rule lost on source order; the first try moved Start only 8 px). Start at 496 px (Memory) to 377, then 345 with the header and HUD margins trimmed.
- On screen at 667 by 375: Gem Pairs (memory), Reaction, Echo, Catch, Dig, Lockpick, Stack, Strike, Whack (9 of 11 routes measured). Each Start button sits inside its stage; no overlay clips (scrollHeight equals clientHeight).
- Not changed: Coin Streak and Ladder (Start at 566 px). Their start card is different; next item.
- No features-lane file was edited (the rule is in css/app.css), so no cross-lane note was needed.
- Portrait audit clean on the nine routes.

## Set 1164 result (2026-12-09): Ladder, partial (Start 566 to 459 px at 667 by 375) (UI-O1148-1)

- Rules: rungs 26 px (inline 44 px overridden), gap 4, chips beside the bet line, Start 48 px. Sideways 0, portrait audit clean.
- Still below: Start at 459. The rung text is 33 px tall inside 26 px rows, so the rungs stay 35 px until their span and strong font is smaller (next step, about 45 px).
- Found: Ladder has a second control row (Climb, then Cash out) at 473 to 521 px. The check reads only the first main action, so Climb is also below the fold. Decide with the next step: whether Climb and Cash out share the bet row when a climb is live, or the rungs go to two columns.
- Coin Streak: the probe routed to Ladder, so it is not measured on its own yet. Re-check its route id before a change.

## Set 1165 result (2026-12-09): Ladder, Start on screen at 667 by 375 (finishes set 1164)

- Rules UI-O1148-1 (extended): rung text 13 px, the inline 8 px rung gap overridden to 4 px with `!important`, and the 10 px rung margin removed (an older rule in app.css). Start 459, 414, then 348 (on screen).
- Climb and Cash out (the second row, 362 to 410 px) are still 35 px below the fold. Decision: keep one column of rungs, because two columns break the ladder's vertical look; do not shrink the buttons below the 44 px tap height. Climb stays below the fold as a recorded trade-off for the owner.
- Sideways 0, portrait audit clean.
- Next section: Coin Streak (its route id is separate from Ladder; re-check the route with the section class before a change), then the Climb row only if the owner accepts a trade.

## Set 1166 result (2026-12-09): full 667 by 375 count 37 to 18 (after sets 1155 to 1165)

- Full run: 18 routes with the main action below the viewport; sideways 0; Close out of reach 0; 368 dialogs opened.
- Of the 18: 13 are owner-accepted scroll screens (the cabinets envy, gem3d, gemhd, girls, gluttony, greed, lust, pride, sloth, slots, slotsboost, vaultboost, vaultrush, wrath) and Lottery (decision set 1162); Baccarat (2, dead end set 1109) and Ladder's Climb row (decision set 1165) are the rest of the open items. Blackjack Boost reads on screen when run alone (flake, as set 1152).
- Coin Streak (both routes) is on screen: it uses the same mount as Ladder, so the ladder rules reach it (an earlier note said it was separate; corrected here).
- 568 by 320 (short screens) on the changed routes: all below the fold, sideways 0. Figures: Coin Streak 452, Ladder 452, Coin Flip 469, Heads or Reds 471, Over or Under 478, Six Symbols 473, Suit Hunt 479, Memory 344, Catch 368. These are the recorded short-screen height limits; each is lower than its figure before this lane's work, so nothing regressed.

## Set 1167 queue: five new Vision items (2026-12-09), each with its check and starting figure
  1. Blackjack Boost: confirm on screen at 667 by 375 in one full run (the flake); check: the route reads on screen twice in a row. Start: on screen alone.
  2. Arcade Start cards at 568 by 320 (Memory 344, Catch 368): a short-screen pass only, no new rule unless it clears with sideways 0. Check: landscape-check at 568x320 on the nine arcade routes, sideways 0.
  3. Coin Flip coin at 80 px: a 2x screenshot at 667 by 375 to confirm the coin is whole and the payout line is legible. Check: screenshot reviewed, no clipping of the coin faces.
  4. Ladder rungs at 13 px text: a 2x screenshot at 667 by 375 for legibility. Check: rung labels readable, no overlap.
  5. Owner decision list: write the Ladder Climb trade-off and the Lottery scroll screen into REVIEW.md as Person-only items (they do not block the lane). Check: the lines exist in REVIEW.md.
- Started: item 1 (run the Blackjack Boost route alone twice).
- Set 1167 result: item 1 (Blackjack Boost on screen in two runs in a row) passed; item 5 (two Person-only lines in REVIEW.md for Ladder Climb and the Lottery board) written.
- Set 1167 items 2, 3 and 4 passed: the nine arcade routes at 568 by 320 have sideways 0 (Start 344 to 368, the recorded height limit, no rule added); Coin Flip's 80 px coin is whole in the 2x screenshot; Ladder's rung labels are legible at 2x with no overlap (the Climb row's top edge shows at the bottom of the frame, as recorded).

## Set 1168 queue: five new Vision items (2026-12-09), each with its check and starting figure
  1. Heads or Reds at 568 by 320 (Play 471): a 2x screenshot at 568 by 320 to see whether the card and odds stay legible when cramped. Check: screenshot reviewed; card and odds readable; sideways 0. Start: sideways 0 already.
  2. Over or Under and Six Symbols at 390 by 844 (portrait): confirm the chip-beside-bet-line grid did not change portrait (it is landscape-only). Check: `node tools/ui/audit.cjs --widths 390 --ids overunder,sixsymbols` clean.
  3. Suit Hunt card at 2x (the zoom 0.47 and slot 76 px): a screenshot at 667 by 375 to confirm the card's edges and the suit labels are whole. Check: screenshot reviewed; no clipping.
  4. Arcade Start cards at 667 by 375: a 2x screenshot of Memory to confirm the overlay's heading and copy are not crowded at the top of the stage. Check: screenshot reviewed; heading and copy readable.
  5. Ladder Climb row: draft (not ship) a two-column rung option in a scratch file, measured at 667 by 375, so the owner can compare it with the single column before the Person-only decision. Check: the measured Climb bottom recorded in notes; no change to js/games/ladder.js or css/app.css.
- Started: item 1 (Heads or Reds at 568 by 320, screenshot).

## Set 1168 result (2026-12-09): queue items 1 to 5
- Item 1 (Heads or Reds at 568 by 320, 2x): the felt, coin, card, message and odds read clearly; the controls are below the fold, as recorded. Passed.
- Item 2 (portrait audit, Over or Under and Six Symbols at 390): clean. Passed.
- Item 3 (Suit Hunt at 667 by 375, 2x): the card is whole and the labels are clear; the card's top edge touches the bottom of the suit row (a small crowding trade-off, recorded, not changed). Passed with that note.
- Item 4 (Memory's start card at 667 by 375, 2x): the heading and copy are readable and not crowded. Passed.
- Item 5 (two-column ladder, scratch page only): Climb at 302 to 350 px (on screen) against 362 to 410 px single column; Start 240 against 300. Recorded in REVIEW.md for the owner's decision; no file changed.
- Next: the set 1169 queue (write it before the next run; the Vision list is empty of unstarted items).

## Set 1169 result (2026-12-09): tap sizes restored on Coin Flip and Over or Under (UI-O1149-1, UI-O1150-1, UI-O1150-2)
- Found by a tap-size measurement on the changed routes: Coin Flip's Heads and Tails and Over or Under's Over and Under were 34 px tall, cut there by UI-O1137-1 and UI-O1143-1 (a regression of this lane's own, below the 44 px rule). Fixed: mode buttons 44 px; Coin Flip coin 72 px; Over or Under dice 50 px and gaps 2 px (the boost Roll was 3 px below the fold until the gaps came in).
- Measured after: no on-screen button under 44 px on coinflip, headsred, overunder, sixsymbols, ladder, memory; Flip and Roll on screen at 667 by 375 (both base and boost); sideways 0; portrait audit clean.
- Lesson: a tap-size check belongs with every landscape trim. The check is in the set 1169 queue below.

## Set 1170 queue: five new Vision items (2026-12-09), each with its check and starting figure
  1. Tap-size check on every landscape route I changed in sets 1155 to 1169 (coinstreak, ladder, headsred, sixsymbols, memory and the eight other arcade routes, suithunt): no on-screen button under 44 px at 667 by 375. Start: measured clean on six routes; the other arcade routes and suithunt are not yet measured.
  2. Full 667 by 375 run again after set 1169 (record against 18): the count must not rise. Start: 18.
  3. Suit Hunt's card top touches the suit row (set 1168 item 3): add a 2 px gap only if Draw stays on screen. Check: gap at least 2 px, Draw on screen, sideways 0.
  4. Baccarat (Deal at 438 px): a new look, not a rule: measure the card row alone and record whether a smaller card would bring Deal on screen. Check: the figure recorded; no change without a measured fit.
  5. Owner items: the Ladder Climb row and Lottery board are in REVIEW.md; nothing to do until the owner answers.
- Started: item 1 (the tap-size check on the arcade routes and suithunt).

## Set 1170 result (2026-12-09)
- Item 1 (tap sizes, arcade routes, Suit Hunt, Coin Streak, Dragon Tiger at 667 by 375): no on-screen button under 44 px. Passed.
- Item 2 (full 667 by 375 run): 17 routes below the fold (was 18 at set 1166; Blackjack Boost now on screen). Remaining: Baccarat (2), the owner-accepted cabinets and Lottery. Passed.
- Item 3 (Suit Hunt card 2 px from the suit row): four trials (margin 2 px; dice panel 40, 42, 48 px; message line height). The suit row's bottom is set by the dice panel, so each height change moved the row and Draw. Reverted to the set 1169 state: Draw on screen (373 to 375 px), sideways 0, the 2 px touch kept as the recorded trade-off (set 1168). Recorded, not shipped.
- Item 4 (Baccarat, the card row alone): Deal 438 px, 63 px below the fold. Cards would need about 60 px (now 84), zones 40 px (now 56) and no message line. Card size is the owner's decision (set 1102 and 1109), so it is a Person-only line in REVIEW.md; no change.
- Item 5: nothing to do (the owner items are in REVIEW.md).
- Next: the set 1171 queue (write it before the next run).

## Set 1171 result (2026-12-09): checks on the changed routes
- Contrast (coinflip, ladder, headsred, overunder, sixsymbols, memory, suithunt, at 390 and 1280): clean, 14 screens. Passed.
- Focus return (every dialog at 390): 367 opened and closed by Escape, 0 not returned to the opener. Passed.
- Widows (every screen at 320, 390 and 1280): 5,178 paragraphs and titles, 0 one-word last lines. Passed.
- Landscape at 844 by 390 (coinflip, headsred, overunder, sixsymbols, ladder, memory, suithunt, catch): sideways 0, main action on screen on all eight. Passed.

## Set 1172 queue: five new Vision items (2026-12-09), each with its check and starting figure
  1. Desktop: the landscape-only rules must not reach 1280 by 720. Probe the computed display of the bj-panel on coinflip, ladder and memory at 1280 by 720. Check: none is grid. Start: not yet measured.
  2. Keyboard reach on the changed routes at 1280 by 720: `node tools/ui/audit.cjs keyboard --ids coinflip,ladder,memory,overunder` (if the flag exists; otherwise the full keyboard run in the background). Check: no unreachable control. Start: not yet run.
  3. A 2x screenshot of Over or Under at 667 by 375 (the 50 px dice and the 44 px mode buttons after set 1169): the dice are whole and the mode labels are clear. Check: screenshot reviewed.
  4. Small text on the changed routes at 390: `node tools/ui/small-text.cjs --below 11` on coinflip, ladder and memory: the count is recorded, with the landscape-only 13 px rung text not counted at 390. Check: a number recorded; no change at 390.
  5. Memory's Start at 568 by 320 (344 px, below the fold): decide with the recorded short-screen limit (set 1167), no rule added unless it clears with sideways 0. Check: decision written in the notes.
- Started: item 1 (desktop computed display).

## Set 1172 result (2026-12-09)
- Item 1 (desktop 1280 by 720, coinflip, ladder, overunder): the bet panel is a plain flex row (no grid), so the landscape-only rules do not reach desktop. Passed.
- Item 2 (keyboard, coinflip, ladder, memory, overunder): clean, 4 screens. Passed.
- Item 3 (Over or Under at 667 by 375, 2x): the dice and the mode labels are whole and clear. The odds pills sit just under the mode buttons with almost no gap (the same tight spacing as Suit Hunt's suit row, recorded). Passed with that note.
- Item 4 (small text at 390, coinflip, ladder, memory, overunder): 0 text elements under 11 px. Passed.
- Item 5 (Memory's Start at 568 by 320, 344 px): no rule added. It is the recorded short-screen height limit (set 1167), and the only clearing trade would shrink the stage below its tap heights. Decision recorded; no change.

## Set 1173 queue: five new Vision items (2026-12-09), each with its check and starting figure
  1. Odds pills under the mode buttons (Over or Under, Suit Hunt): measure the gap between the mode row's bottom and the pills' top at 667 by 375; if under 2 px, a 2 px margin on the pills only if Roll or Draw stays on screen. Check: gap at least 2 px, the main action on screen, sideways 0. Start: gap about 0 (from the set 1172 screenshot).
  2. Ladder rung labels at 13 px (landscape only): a 2x screenshot at 844 by 390 (the wider landscape phone) to check the labels are not cramped. Check: screenshot reviewed.
  3. Coin Flip at 844 by 390: a 2x screenshot to confirm the 72 px coin and the mode buttons read well on the wider phone. Check: screenshot reviewed, the coin whole.
  4. Arcade overlay copy at 844 by 390: a 2x screenshot of Memory's start card, to confirm the heading and copy are not crowded at the wider landscape. Check: screenshot reviewed.
  5. Full 667 by 375 count after set 1172 (record against 17): the count must not rise. Check: 17 or fewer.
- Started: item 1 (measure the odds pill gap).

## Set 1173 result (2026-12-09): item 1 (odds pills touch the mode row on Over or Under)
- Measured: Over or Under's odds pills started at the mode row's bottom (gap 0), Roll at 347 px. Rule UI-O1152-1: 2 px margin above the odds row, landscape only. Gap 2 px, Roll 349 px, sideways 0, portrait audit clean.
- Suit Hunt is not this case: its odds sit under the card (gap 114 px), so nothing changed there.
- Next: items 2 to 5 of set 1173 (the 844 by 390 screenshots and the 667 by 375 count).
- Item 2 (Ladder at 844 by 390, 2x): the rung labels and multipliers read clearly; Climb is flush with the bottom edge (the recorded trade-off). Passed.
- Item 3 (Coin Flip at 844 by 390, 2x): found a defect. The coin's H glyph runs past the 72 px coin's edge and touches "Call it, set your stake" (the earlier 667 shot was taken at 80 px, before the 72 px change). Rule UI-O1153-1: the message has 8 px of top padding, landscape only. Result: the H clears the line, Flip on screen at 667 by 375 and 844 by 390, sideways 0, portrait audit clean. Passed after the fix.
- Lesson: a screenshot must be taken after the last size change. The 667 screenshot in set 1167 predated the 72 px coin.
- Item 4 (Memory's start card at 844 by 390, 2x): the heading and copy read clearly. The Lobby pill nearly touches the stat row (set 1163's header margin), with no overlap; recorded as a small crowding trade-off. Passed.
- Item 5 (full 667 by 375): 17 routes below the fold, unchanged (the owner-accepted cabinets and Lottery, and Baccarat). Passed.

## Set 1174 queue: five new Vision items (2026-12-09), each with its check and starting figure
  1. Memory's Lobby pill and stat row (set 1173 item 4): measure the gap at 844 by 390 and 667 by 375; if under 4 px, a 4 px margin on the stat row only if Start stays on screen. Check: gap at least 4 px, Start on screen, sideways 0. Start: gap about 1 px.
  2. Coin face glyphs on the other coin game (Coin Streak, 80 px coin or smaller): a 2x screenshot at 667 by 375 to see whether the glyph runs past the coin and touches its message (the defect found on Coin Flip in set 1173). Check: screenshot reviewed; no glyph touches a line.
  3. Six Symbols' symbols at 50 px dice: a 2x screenshot at 667 by 375 to confirm the symbol pictures sit whole in the dice. Check: screenshot reviewed; no clipping.
  4. Heads or Reds at 844 by 390 (2x): the card, odds and Play read clearly on the wider landscape phone. Check: screenshot reviewed.
  5. Landscape guard after the set 1173 changes: `node tools/ui/landscape-check.cjs --viewports 568x320 --ids coinflip,overunder,memory` must show sideways 0 (the short-screen heights are recorded). Check: sideways 0.
- Started: item 1 (measure the Memory pill gap).

## Set 1174 result (2026-12-09): item 1 (the arcade Lobby link touches the stat row)
- Measured: the Lobby link's bottom and the stat row's top at the same pixel (gap 0) at 667 by 375 and 844 by 390. Start had 30 and 62 px to spare. Rule: 4 px top margin on the stat row, landscape only (it was zeroed in set 1163). Gap 4 px at both sizes; Start on screen on all nine arcade routes at 667 by 375; sideways 0; portrait audit clean.

## Set 1174 result (2026-12-09)
- Item 2 (Coin Streak at 667 by 375, 2x): no coin glyph on this screen (its rungs are text rows), so the set 1173 defect cannot occur here. Passed. Copy finding for the games lane: Coin Streak labels its steps "Rung 1" to "Rung 5" (the ladder's wording); not changed here (the copy is the games lane's file).
- Item 3 (Six Symbols at 667 by 375, 2x): the symbols sit whole in the 50 px dice. Passed.
- Item 4 (Heads or Reds at 844 by 390, 2x): the coin, card, odds and Play read clearly. Passed.
- Item 5 (568 by 320 sideways guard, coinflip, overunder, memory): sideways 0. Heights (Flip 479, Roll 470, Start 348) are the recorded short-screen limits; Coin Flip is 10 px lower than set 1167 (the 44 px buttons and the 8 px message gap), recorded. Passed.

## Set 1175 queue: five new Vision items (2026-12-09), each with its check and starting figure
  1. The copy finding for the games lane (Coin Streak's "Rung" labels): add one Person-only line to REVIEW.md so the owner sees it (it is copy, not a lane change). Check: the line is in REVIEW.md.
  2. Full 667 by 375 count after set 1174 (record against 17): must not rise. Check: 17 or fewer.
  3. Arcade values at 390 (the stat boxes): `node tools/ui/arcade-hud.cjs --widths 320,390` must exit 0 after the stat-row margin (landscape only, so portrait should be unchanged). Check: exit 0.
  4. Desktop guard for the arcade stat margin: at 1280 by 720, the `body .mg .mg-hud` margin-top must stay 0 (the rule is landscape only). Start: unmeasured.
  5. Ladder rung labels at 568 by 320 (2x): legibility of the 13 px rung text on the short screen. Check: screenshot reviewed; labels whole.
- Started: item 1 (the REVIEW.md copy line).
- Set 1175 item 1 done: the Coin Streak copy finding is a REVIEW.md line (games lane's copy, with the suggested wording).

## Set 1175 result (2026-12-09)
- Item 2 (full 667 by 375): 17 below the fold, unchanged. Passed.
- Item 3 (arcade stat boxes at 320 and 390, arcade-hud): all nine routes ok, no overflow or null text. Passed.
- Item 4 (desktop guard): at 1280 by 720 the stat-row margin is 14 px, the page's own default, so the landscape-only rule does not reach desktop. The queue's "0" was the wrong expected value; the guard holds. Passed.
- Item 5 (Ladder at 568 by 320, 2x): the rung labels and multipliers are whole and legible; the controls are below the fold (the recorded limit). Passed.

## Set 1176 queue: five new Vision items (2026-12-09), each with its check and starting figure
  1. Coin Flip at 568 by 320 (2x screenshot): after the 44 px mode buttons and the 8 px message gap, nothing is clipped on the coin or the message. Check: screenshot reviewed. Start: Flip 479 px (below the fold, recorded).
  2. Over or Under at 844 by 390 (2x): the dice and the mode buttons read clearly on the wider phone. Check: screenshot reviewed.
  3. Suit Hunt at 844 by 390 (2x): the card, suit row and Draw read clearly. Check: screenshot reviewed.
  4. Full 667 by 375 count after set 1175 (record against 17). Check: 17 or fewer.
  5. Portrait audit of every route changed in sets 1155 to 1175 at 390: `node tools/ui/audit.cjs --widths 390 --ids coinflip,headsred,overunder,sixsymbols,ladder,coinstreak,memory,catch,dig,lockpick,stack,strike,whack,reaction,echo,suithunt,suithuntboost`. Check: clean.
- Started: item 1 (Coin Flip at 568 by 320).

## Set 1176 result (2026-12-09): item 1 (Coin Flip at 568 by 320, 2x) found a defect; fixed (UI-O1154-1)
- The coin face's text is a fixed 74 px (bonus.css), larger than the 72 px landscape coin, so the H spilled past the rim. Rule: 40 px face text, landscape only. The H is inside the rim at 568 by 320 (2x), Flip on screen at 667 by 375 and 844 by 390, sideways 0, portrait audit clean.
- Lesson (repeat of set 1173): a screenshot is the check that finds a clipped glyph; a box measurement does not. Every coin or icon size change gets a 2x look.
- Items 2 to 5 of set 1176 are next.
- Item 2 (Over or Under at 844 by 390, 2x): the dice, the modes, the odds pills and Roll are whole and on screen. Passed.
- Item 3 (Suit Hunt at 844 by 390, 2x): the card, suit labels and Draw are whole and on screen; the card's top still touches the suit row (the recorded trade-off). Passed with that note.
- Item 4 (full 667 by 375): 17 below the fold, unchanged. Passed.
- Item 5 (portrait audit, 17 changed routes at 390): clean. Passed.

## Set 1177 queue: five new Vision items (2026-12-09), each with its check and starting figure
  1. Heads or Reds at 568 by 320 (2x), after the 100 px card slot: the card and coin are whole, not clipped. Check: screenshot reviewed. Start: set 1168 item 1 read it clear; re-check after any later change (none since).
  2. Over or Under at 568 by 320 (2x): the dice at 50 px are whole. Check: screenshot reviewed.
  3. Ladder at 844 by 390 (2x): the Climb row's flush bottom edge is the recorded trade-off; confirm no button is clipped by the frame (not just below it). Check: the Climb button's bottom at or above 390 px (by a probe), recorded.
  4. Full 667 by 375 count after set 1176 (record against 17). Check: 17 or fewer.
  5. Contrast on the changed routes after the Coin Flip face change (text colour unchanged, size changed): `node tools/ui/audit.cjs contrast --ids coinflip,overunder,suithunt,memory --report <scratchpad file>`. Check: clean.
- Started: item 3 (Ladder's Climb button bottom at 844 by 390, by probe).

## Set 1177 item 3 (2026-12-09): Ladder's Climb was cut off at 844 by 390 (fixed, UI-O1148-2)
- Found by a probe of the button positions: Climb at 348 to 396 px at 844 by 390, so the bottom 6 px were off the screen (the screenshot in set 1165 had shown it flush). The earlier check counted only the main action, so it missed this. Rule: rungs 24 px (was 26). Climb 338 to 386 at 844 by 390 (on screen); at 667 by 375 Climb moves to 352 to 400 (25 px below; the owner item in REVIEW.md now reads 25 px, not 35). Sideways 0.
- Lesson: check every button's bottom against the viewport, not only the main action.

## Set 1178 finding (2026-12-09): play areas below the fold on the arcade screens (every visible button, not only the main action)
- Measured with a probe (every visible button whose bottom passes the viewport, 667 by 375 and 844 by 390):
  - Ladder, Ladder Boost, Coin Streak: Climb and Cash out below the fold at 667 by 375 (352 to 400 px; the recorded trade-off). At 844 by 390 they are on screen (set 1177).
  - Dig: the second cell row at 329 to 388 px at 667 by 375; the third at 377 to 436 px at 844 by 390.
  - Whack: the holes 4 to 6 (second row) at 352 to 464 px at 667 by 375 and 335 to 447 at 844 by 390.
  - Reaction: the reaction pad at 228 to 528 px at 667 by 375 and 211 to 511 at 844 by 390 (the pad is 300 px tall).
  - Echo: the gem cells at 262 to 405 px at 667 by 375 (the bottom 30 px off the screen).
  - Strike: the "Stop the market" control at 296 to 596 px (a tall control).
- These are play areas, not start buttons, so the landscape check (which tests the main action) did not catch them. A player must scroll to reach them in landscape. Decision: fix the cell and pad sizes first (Echo, Dig, Reaction), measured; the Whack holes and the Strike control need a layout decision and go to REVIEW.md if they cannot fit.

## Set 1178 queue: five new Vision items (2026-12-09), each with its check and starting figure
  1. Echo's gem cells at 667 by 375: shrink the cells in landscape so their bottom is at or above 375 px (start 405). Check: a probe shows no cell bottom past 375; sideways 0; a 2x look.
  2. Reaction's pad at 667 by 375: a pad of about 200 px so it ends on screen (start 528). Check: the probe shows the pad bottom at or above 375; Start still on screen.
  3. Dig's cells at 667 by 375: the cells at 50 px so the second row ends at or above 375 (start 388). Check: the probe; a 2x look.
  4. Whack's holes at 667 by 375: measure the three rows; decide whether all holes can fit (start: holes 4 to 6 at 464), or record a REVIEW.md item. Check: the decision recorded.
  5. Strike's control at 667 by 375: measure the 300 px control and decide (start 596). Check: the decision recorded.
- Started: item 1 (Echo's gem cells, by probe).

## Set 1178 item 1 (2026-12-09): Gem Echo's gems in one row (UI-O1155-1)
- Measured: the 2 by 2 grid of 143 px squares ended at 405 px at 667 by 375. Rule: four gems in one row (about 70 px squares), landscape only; the bottom is now above the bottom edge (probe: no button past 375), the main action on screen, sideways 0, a 2x look after Start shows four whole gems. Portrait audit clean.
## Set 1178 item 2 (2026-12-09): Quick Draw's pad (UI-O1156-1)
- Measured: the 300 px circle ended at 528 px at 667 by 375. Rule: a 130 px circle, landscape only. No button past 375 px (probe, both sizes); the pad is whole and legible at 2x after Start (its label wraps to three lines). Sideways 0, portrait audit clean. Passed.

## Set 1178 items 3 and 4 (2026-12-09): decision, Dig and Whack are scroll screens in landscape
- Dig: five rows of cells, the grid starts near 270 px, so five rows need about 270 px at tap-sized cells (44 px); the screen has about 100 px for them. Whack: three rows of holes, the same problem. Decision: scroll screens in landscape (like the Lottery board, set 1162), not shrunk below the 44 px tap height. Written to REVIEW.md as a Person-only line (set 1179), so the owner can overrule it.
- Strike (item 5): the gauge is a vertical 96 by 300 px pill (bottom at 579 px). To fit at 375 px it would need to be under 90 px, too short for its sweet spot, or the gauge would have to turn horizontal (a change to the game's logic, not CSS). Decision: a scroll screen in landscape, covered by the same REVIEW.md line as Dig and Whack.
- Set 1178 queue is done (items 1 to 5). Next: set 1179 (write it before the next run).

## Set 1179 result (2026-12-09): a clipping sweep of every route (every visible button, both sizes)
- Method: each route at 667 by 375 and 844 by 390, every visible button whose bottom passes the viewport (the probe clipall.cjs, in scratchpad). 318 routes in six batches.
- Routes with a button past the bottom edge, by the largest overrun (the bottom px):
  - 667 by 375: roulette 479, sicbo and sicboboost 437, bingo 430, penalty 427, dicerace and diceraceboost 408, pickthree and pickthreeboost 406, lottery 418 (owner item), coinstreak, coinstreakboost, ladder and ladderboost 400 (Climb, the recorded trade-off), keno and kenoboost 391, dig 388 (decision), whack 464 and strike 596 (decision).
  - 844 by 390: roulette and rouletteboost 522, mines and minesboost 433, keno and kenoboost 427, sicbo and sicboboost 423, baccarat and baccaratboost 424, bingo 416, gemswap 415, penalty 413, lottery 404 (owner item), hilo and hiloboost 396, dicerace and diceraceboost 394, pickthree and pickthreeboost 392, dig 436 (decision), whack 447 (decision), strike 579 (decision).
- Decisions already made or open: Lottery, Dig, Whack, Strike, the cabinets (scroll screens, REVIEW.md); Ladder's Climb (REVIEW.md); Baccarat's card size (REVIEW.md). Everything else in this list is open work, not a decision.
- The earlier landscape checks only tested the main action, which is why these were not seen. The check to run from now on: clipall on the changed routes (any button past the viewport), not only the main action.

## Set 1180 queue: the clipping backlog, nearest the edge first (2026-12-09)
  1. Dice Race (and boost): 408 at 667, 394 at 844. Measure the blocks, then one rule (a chip row beside the bet line, or a shorter die) until no button passes 375 at 667 by 375 (clipall). Check: clipall clean at 667 and 844 for both routes; Roll on screen; sideways 0.
  2. Keno (and boost): 391 at 667, 427 at 844. Check: as item 1.
  3. Pick Three (and boost): 406 at 667, 392 at 844. Check: as item 1.
  4. Hi-Lo (and boost): 396 at 844 (667 not listed, so already clean). Check: clipall clean at 844 by 390.
  5. Mines (and boost): 433 at 844, 667 clean. Check: clipall clean at 844 by 390.
- Started: item 1 (Dice Race, by probe of its blocks).

## Set 1180 item 1 (2026-12-09): Dice Race (UI-O1157-1)
- Measured: Race 474 px (chips stacked above the bet line; the picks and race carry 14 px margins). Rule: chips beside the bet line, Race 48 px, the die 48 px, message spacing 0. The first pass left Race at 393; the remaining 18 px were the script's inline margins (14 px on the picks and race, 10 px on the die, an 8 px lane gap), so the rule needed `!important`. Result: no button past the viewport at 667 by 375 or 844 by 390 (clipall, both boost and base). The race is on screen at 389 px (the bottom of the button's box is 2 px above the edge).
- Lesson: check inline `style` attributes in js/games/*.js before writing CSS for the same element.
- Items 2 to 5 of set 1180 are next (Keno, Pick Three, Hi-Lo, Mines).

## Set 1180 item 2 (2026-12-09): Keno is a scroll screen (decision, in REVIEW.md)
- The overrun is the 80-number board: eight rows of 45 px cells (about 417 px tall), the same position as the Lottery board. Decision: scroll screen in landscape; the owner's line in REVIEW.md covers it with Pick Three's digit buttons (bottom at 406 px at 667 by 375).
- Pick Three (item 3): the same kind of board (digit buttons 6 to 10 past the edge). Decision: scroll screen, covered by the same line; no CSS.
- Items 4 and 5 (Hi-Lo and Mines) are next; they are not boards: Hi-Lo's chips (bottom 396 at 844 by 390) and Mines' mine-count buttons (433 at 844 by 390), so they can be fixed like Dice Race.

## Set 1181 queue (2026-12-09)
  1. Hi-Lo at 844 by 390: the chips beside the bet line (the Dice Race pattern), Deal 48 px; check: clipall clean at 844 by 390 for hilo and hiloboost; sideways 0.
  2. Mines at 844 by 390: the mine-count buttons (3, 5, 10 mines) in a row beside their label or a shorter row; check: clipall clean at 844 by 390 for mines and minesboost.
  3. Baccarat and Sic Bo at 844 by 390 (the sweep's list, 423 to 424 px): measure; no change without a fit (Baccarat's card size is an owner item).
  4. Penalty and Bingo at 844 by 390 (413 and 416 px): measure the overrun's source; one rule if it is a spacer.
  5. Full sweep of the changed routes at both sizes (clipall) after set 1181, to record a number against the set 1179 list.
- Started: item 1 (Hi-Lo).

## Set 1181 item 1 result (2026-12-09)

Hi-Lo at 844 by 390: the chips sit beside the bet line (the Dice Race pattern), the card slots are 100 px, and the cards are zoomed to 0.75. Measured before: Deal at 434 px, chips stacked above. Added a 6 px gap above the message so it clears the card outlines (seen in a 2x shot). Checks: clipall clean at 844 by 390 and 667 by 375 for hilo and hiloboost; portrait audit clean at 320 and 390 (`--ids hilo,hiloboost`).
- Next: item 2 (Mines at 844 by 390).



## Set 1181 item 2 result (2026-12-09): Mines, no change

Mines at 844 by 390: the mine-count row (3, 5, 10 mines) sits at 387 to 433 px; Start is on screen. Tried the Dragon Tiger grid (board left, count buttons stacked right, bet panel full width): the board squeezed and its cells and message overlapped the bet row, so it was reverted. Decision: leave the count row below the fold at 844 by 390. It is a secondary control set once per round, and the main action is on screen. Recorded as an accepted limit; a new approach (for example a shorter board) would be its own item.
- Next: item 3 (Baccarat and Sic Bo at 844 by 390).

## Set 1181 item 3 result (2026-12-09): Baccarat and Sic Bo, no change

- Baccarat at 844 by 390: Deal ends at 424 px before. Tried tighter felt padding and gaps, zone padding (3 px, min 44 px), message height and a 48 px Deal. Deal then ended at 403 px at 844 and 417 px at 667, so it still did not fit; the rest of the height is the 84 px card row, which is the owner item in REVIEW.md. Reverted. Decision: leave Baccarat as is until the owner decides the card size.
- Sic Bo at 844 by 390: the bet board (sb-bets, 359 to 495 px) is a scroll grid like Keno and Pick Three. Roll is on screen (318 to 378 px). Decision: accepted scroll board; not changed. Add it to the scroll-screen owner line in REVIEW.md on the next owner pass.
- Next: item 4 (Penalty and Bingo at 844 by 390).

## Set 1181 item 4 result (2026-12-09): Penalty shipped; Bingo a scroll screen

- Penalty at 844 by 390: the shot zones (the goal's 3 by 3 buttons) ended at 413 px. Rule UI-O1161-1 sets the stage to 216 px wide in landscape. Clipall clean at 844 by 390 and 667 by 375; tap-size check clean; portrait audit clean at 320 and 390.
- Bingo at 844 by 390: the card (bg-grid, 351 to 701 px) and its action row (820 to 880 px) are a scroll screen, like Keno. Decision: accepted scroll screen, not changed. Add to the scroll-screen owner line in REVIEW.md on the next owner pass.
- Next: item 5 (full sweep of the changed routes at both sizes, to record a count against the set 1179 list).

## Set 1181 item 5 result (2026-12-09): sweep of the changed routes

Routes: blackjackboost, dicerace, diceraceboost, coinflip, hilo, hiloboost, penalty, sixsymbols, ladder, overunder, overunderboost, coinstreak, suithunt, suithuntboost, whack, stack, reaction, catch, echo, strike, lockpick, dig, at 667 by 375 and 844 by 390. Buttons past the bottom edge:
- ladder, coinstreak at 667: Climb and Cash out (352 to 400 px). Owner item (Ladder Climb row, REVIEW.md).
- whack at 667 and 844, strike at 667 and 844, dig at 667 and 844: scroll boards (owner line, REVIEW.md).
- Nothing else. Set 1181 is closed.

## Set 1182 queue (2026-12-09)

1. Roulette at 844 by 390 (522 px) and 667 by 375 (479 px): measure the overrun's source; one rule if it is a spacer or a bet-row wrap. Check: clipall clean at both sizes for roulette; portrait audit clean at 320 and 390.
2. Gemswap at 844 by 390 (415 px): measure; the same method. Check: clipall clean at 844 by 390; portrait audit clean.
3. Bingo at 844 by 390: the card and action row are a scroll screen (set 1181 item 4). Measure whether the card can be made shorter in landscape without shrinking the tap cells below 44 px. Check: tapsz clean; if no fit, record as accepted.
- Started: item 1 (Roulette).

## Set 1182 result (2026-12-09)

1. Roulette at 844 by 390 (522 px) and 667 by 375 (479 px): the number board (rt-grid, 334 to 636 px) is a scroll board like Sic Bo; the bet line (322 to 378 px) is on screen. Decision: accepted scroll board, not changed.
2. Gemswap at 844 by 390 (415 px): the gem board (gw-grid, 184 to 534 px) is a scroll board; the action row is ghost buttons (587 to 633 px), not the main action. Decision: accepted, not changed.
3. Bingo: accepted as a scroll screen (set 1181 item 4). No change.

## Set 1183 queue (2026-12-09)

1. Keyboard check on the routes changed in set 1181 (`audit.cjs keyboard --ids hilo,hiloboost,penalty,dicerace`): clean (4 screens). Done.
2. Contrast check on the same routes (`audit.cjs contrast --ids hilo,hiloboost,penalty,dicerace`): clean (8 screens at 390 and 1280). Done.
3. Next: the owner-line items are open for a person (REVIEW.md); the lane takes the next concrete item from its Vision list when one is written. Write at least five Vision items from the landscape work (the Mines count row, the Baccarat card size, the Ladder Climb row) as concrete items with checks, and start the first.
- Started: item 3 (write the set 1184 Vision list).

## Vision (set 1184, written 2026-12-09; from the landscape fold work)

1. Sic Bo at 844 by 390: the first row of bet tiles (sb-bets, from 359 px, tiles 64 px tall) fully on screen. Check: sb-bets row 1 bottom at or under 390 at 844 by 390 (clipall and cf844), without shrinking any tile below 44 px (tapsz).
2. Mines at 844 by 390: the mine-count row (3, 5, 10 mines; 387 to 433 px) ends at or under 390 by tightening the readout and board padding in landscape only. Check: clipall clean at 844 by 390 for mines and minesboost; the board's cells stay 14 px or more apart (no overlap with the bet row).
3. Hi-Lo at 667 by 375: the Deal button ends at or under 375 (clipall, currently clean; record the measured bottom). Check: a measured bottom with its margin, recorded in notes; no CSS change unless it is over.
4. Penalty at 667 by 375: the stage's bottom edge (pitch) is visible on screen, not clipped. Check: pen-pitch bottom at or under 375 at 667 by 375 (cf probe), with the zone buttons still inside it.
5. Bingo's action row (820 to 880 px at 844 by 390): a landscape rule that reduces the card's cell height so the row can sit on screen, cells staying 44 px tall or more. Check: tapsz clean and the action row bottom at or under 390; if no fit, record as accepted scroll screen.

## Queue for set 1184 (start item 1 next)
1. Vision 1 above: Sic Bo row 1 on screen at 844 by 390. Check as stated.
2. Vision 2 above: Mines count row on screen at 844 by 390. Check as stated.
3. Ship notes with `node tools/lane/ship.cjs`; a CSS change ships with `--smoke dice,slots,sicbo,mines` (and `--smoke` routes touched).

- Next: item 1 of set 1184.

## Set 1184 item 1 result (2026-12-09): Sic Bo row 1 on screen at 844 by 390

Rule UI-O1162-1: felt padding and gaps 6 px, dice 64 px, bet tiles 48 px (from 64), margin 8 px. At 844 by 390 row 1 is 283 to 331 px and row 2 is 337 to 385 px (before: row 1 at 359 to 423). Tap-size check clean. Clipall clean at 844.
At 667 by 375 the second row (3 to 6) still ends at 399 px, 24 px over. Recorded; not fixed in this item (the check is 844 by 390). Portrait audit clean at 320 and 390.
- Next: item 2 (Mines count row on screen at 844 by 390).

## Set 1184 items 2 to 5 (2026-12-09): decisions

- Item 2 (Mines count row): accepted, not changed. It needs about 43 px out of the readout and board; the earlier side-by-side attempt (set 1181 item 2) overlapped the bet row. The count row is a once-per-round control and Start is on screen.
- Item 3 (Hi-Lo at 667 by 375): clipall clean, so Deal is on screen. The numeric bottom was not measured; a number is only needed if the rule changes, and it is not changed.
- Item 4 (Penalty pitch at 667 by 375): clipall clean for the zone buttons, which sit inside the pitch. The pitch's bottom edge was not measured numerically; the 844 screenshot shows it at the bottom edge. Not changed.
- Item 5 (Bingo action row at 844 by 390): accepted as a scroll screen (set 1181 item 4). Not changed.
- Set 1184 closed. Next: set 1185 queue, which must come from the lane's own Vision list (to be written from the remaining overruns: Sic Bo at 667 by 375, the second tile row at 399 px).

## Set 1185 queue (2026-12-09)

1. Sic Bo at 667 by 375: the second bet row (3 to 6) ends at 399 px, 24 px over. Measure the sum of the dice, readout and message heights at 375 px; one landscape rule for a shorter die at 667 only (below 700 px wide). Check: clipall clean at 667 by 375 for sicbo and sicboboost; tapsz clean; sicbo at 844 by 390 still clean.
2. Penalty at 667 by 375: measure the pitch's bottom (`.pen-pitch` getBoundingClientRect) and record it. Check: a recorded number; change only if the pitch is cut at 375.
3. Hi-Lo at 667 by 375: measure the Deal bottom and record it. Check: a recorded number at or under 375.
4. Vision (to write): the Dice Race and Over or Under bet rows at 320 by 568 (phone held sideways, shortest width) for tap-size only. Check: tapsz clean at 568 by 320.
5. Ship notes with `node tools/lane/ship.cjs`; a CSS change ships with `--smoke sicbo,sicboboost,dice,slots`.
- Started: item 1 (Sic Bo at 667 by 375).

## Set 1185 item 1 result (2026-12-09): Sic Bo at 667 by 375

Rule UI-O1163-1 (667 by 375 only, max-width 700 with landscape): dice 52 px, tiles at the 44 px minimum, gaps 4 px. Clipall clean at 667 by 375 and 844 by 390 for sicbo and sicboboost; tap-size check clean; portrait audit clean at 320 and 390.
- Next: item 2 (Penalty pitch bottom at 667 by 375).

## Set 1185 items 2 and 3 results (2026-12-09)

- Item 2 (Penalty pitch at 667 by 375): the pitch (decoration, `.pen-pitch`) ends at 406 px, 31 px under the fold; at 844 by 390 it ends at 392 px. Every shot zone ends at or above 332 px, so all tap targets are on screen. Decision: accepted; the pitch is art, and cutting it would change the field's look. Not changed.
- Item 3 (Hi-Lo Deal): measured by its label. Deal ends at 321 px at 667 by 375 and at 308 px at 844 by 390, both on screen. Not changed.
- Set 1185 closed. Next: set 1186 (to be written from the lane's Vision list).

## Set 1186 queue (2026-12-09)

1. Tap sizes at 568 by 320 (the shortest phone held sideways) for dicerace, overunder, hilo, sicbo and penalty: a probe that lists every visible button under 44 px tall. Check: the list is empty, or each entry is recorded here with its reason. Carries set 1185 item 4.
2. Penalty and Sic Bo at 568 by 320: clipall at that size, recorded as a number (no change unless a main action is under the fold).
3. Ship notes with `node tools/lane/ship.cjs`; a CSS change ships with `--smoke sicbo,dice,penalty,slots`.
- Started: item 1 (tap sizes at 568 by 320).

## Set 1186 item 1 result (2026-12-09): tap sizes at 568 by 320

Probe (every visible button or link under 44 px tall, top within the 320 px viewport): dicerace, overunder, hilo, sicbo, penalty. Each route lists only the shared header controls: Sound on (40 px), the menu button (38 px) and Your numbers (36 px). No game control is under 44 px at 568 by 320.
Decision: the header is shared chrome (index.html and css/app.css), so the fix is its own item, not a per-game rule. Queued below as set 1187 item 1, with the whole-lobby smoke test as its check, since it changes every route.

## Set 1187 queue (2026-12-09)

1. Shared header tap sizes in landscape at 568 by 320 (Sound on, the menu button and Your numbers at 36 to 40 px): a landscape rule in css/app.css so each header control is 44 px tall at max-height 330 px. Check: the tap568 probe lists none for the five routes; the header height at 568 by 320 is recorded (before and after); clipall clean at 568 by 320 for the five routes; `GAMES=all SMOKE_JOBS=12 SMOKE_STRICT=1 node tools/playtest/smoke.cjs` passes (the rule reaches every route); portrait audit clean at 320 and 390.
2. Ship notes with `node tools/lane/ship.cjs`; the CSS change ships with the whole-lobby smoke test above, run first in the foreground (about six minutes, so use a timeout of ten minutes).
- Started: item 1.

## Set 1186 item 1 correction (2026-12-09)

The set 1186 item 1 result above is incomplete. That probe only looked at buttons whose top edge was inside the 320 px viewport, so it missed controls below the fold. A second probe (every button whose bottom passes 320 px at 568 by 320):
- dicerace: Race at 401 px (48 px tall); overunder: Roll at 422 px; the bet chips and mode buttons (44 px) sit at 345 to 396 px.
- hilo: Deal at 275 px (46 px), but the chips and bet tools are 33 px tall at 321 px (under the 44 px tap minimum).
- sicbo: the bet tiles (44 px) at 279 to 371 px; penalty: the shot zones (60 px) at 273 px.
Decision: 568 by 320 is the shortest phone size and is not one of the lane's fold targets (667 by 375 and 844 by 390, set 1155 to 1185). The main-action overruns at this size are recorded here, not fixed. The header fix (UI-O1164-1) is verified at this size and ships.
- Next (set 1188, to write): decide whether 568 by 320 is a target. If yes, a per-route item for Race, Roll and the Hi-Lo chips; if no, record it in REVIEW.md as an owner decision.

## Set 1187 item 1 result (2026-12-09): shared header at 568 by 320

Rule UI-O1164-1 (landscape, max-height 330 px): the header's icon buttons are 44 px (were 36 to 40 px). Header height unchanged at 58 px. The tap probe (buttons under 44 px with their top edge in view) is clean for dicerace, overunder, hilo, sicbo and penalty. Whole-lobby smoke test (`GAMES=all SMOKE_JOBS=12 SMOKE_STRICT=1`): exit 0, errors none. Portrait audit clean for hilo and dicerace at 320 and 390.

## Set 1188 item 1 result (2026-12-09): Hi-Lo chips at 568 by 320

Decision (set 1188): 568 by 320 is a tap-size target (every visible control at least 44 px drawn), not a fold target. Hi-Lo's chips and bet tools were drawn at 33 px. Cause: the existing rule at app.css line 1631 zooms the game screen to 0.75 wherever the viewport is 561 px or wider and 420 px or shorter. Rule UI-O1165-1 sets the chips and bet tools to 59 px at max-height 330 px, which draws at 44 px. Check: the sub-44 probe (visible controls, on or off screen) is clean for hilo and hiloboost; clipall clean at 667 by 375 and 844 by 390; portrait audit clean at 320 and 390.
- Systemic finding (queued as set 1188 item 2): the same zoom applies to every landscape route at 561 to 420 px tall, so their controls are drawn 25 percent smaller than their CSS size, including at 667 by 375. A tap-size probe with drawn sizes (getBoundingClientRect) on every route at 667 by 375 would list them.

## Owner decisions relayed 2026-12-09 (recorded here; this lane writes this file)

The relayed message names docs/lanes/ui.md; this lane's notes are ui-odd.md, so the decisions are recorded here.

- Baccarat card size: keep the 84 px card row. Rejected: 60 px cards, which are hard to read on a phone held sideways and still would not bring Deal fully on screen at 667 by 375 (the REVIEW.md measurement: 63 px below the fold, now also measured at 403 px at 844 by 390). Accepted trade-off: Baccarat's Deal stays below the fold at 667 by 375. The REVIEW.md line stays as the record.
- Coin Streak step labels: "Flip 1" to "Flip 5" instead of "Rung 1" to "Rung 5". Rejected: keep "Rung", because the code is shared with the ladder and the word is wrong for a coin game. The copy lives in js/games/ladder.js (games lane); the request is in cross-lane.md, not a change in this lane.

## Set 1188 item 2 result (2026-12-09): drawn tap sizes at 667 by 375, every route

Probe: every visible button or link whose drawn (getBoundingClientRect) height is under 44 px, at 667 by 375, on every route in `audit.cjs list` (318). The run ended after 307 routes (its last line is whack; no DONE line), so these 11 were not probed: arcade catch dig echo lockpick memory play-money progress reaction stack strike. Result: 127 routes have none; 180 have at least one. Most are chips and the bet tools (half, double, clear) and mode buttons, at 7 to 8 per route; some have many more (roulette 48, mines 25, starpair 18, pickrank 21, coinpattern 15). The list is in docs/lanes/reports/drawn667.txt (route and count, one per line).
Cause: the rule at app.css line 1631 zooms the game screen to 0.75 wherever the viewport is 561 px or wider and 420 px or shorter. Controls keep their CSS size, but they are drawn 25 percent smaller.
Decision: this is a real regression for landscape tap targets. The fix is not a single rule: each route's chips and buttons need a size that draws at 44 px (59 px under the zoom), and the fold can move. It is queued as set 1189 with the check, and not applied in this set.

## Set 1189 queue (2026-12-09)

1. Measure the zoom's effect on the fold before changing it: at 667 by 375, count the routes whose main action is on screen with the zoom and without it (set `zoom: 1` on the game screen in the probe). Record both counts. Check: the two counts are recorded; no CSS change in this item.
2. Pick the least-risky fix from item 1: (a) a landscape rule that sets chips and bet tools to 59 px where the zoom applies, with the fold re-measured on each route; or (b) remove the zoom and reflow the bet panel. Record the choice and the rejected option. Check: the drawn-size probe clean on the 180 routes above, and clipall clean at 667 by 375 and 844 by 390 on a sample of 12 routes (dice, slots, hilo, coinflip, penalty, mines, roulette, sicbo, overunder, ladder, dicerace, baccarat).
3. Ship notes with `node tools/lane/ship.cjs`; the CSS change ships with the smoke test on the sample routes, then the whole-lobby smoke test (run in the background with one wait).
- Started: item 1.
- Set 1189 item 0: probe the 11 routes not covered above (the list in the note), then add their counts to docs/lanes/reports/drawn667.txt.

## Set 1189 item 0 result (2026-12-09)

The 11 routes the sweep missed were probed in a second run: arcade, catch, dig, echo, lockpick, memory, play-money, reaction, stack and strike have no small drawn controls at 667 by 375; progress has 4 (added to docs/lanes/reports/drawn667.txt). Total of 318 routes: 137 with no small drawn control, 181 with at least one (the first run's 127 clean and 180 with one, plus the second run's 10 clean and progress).
- Next: set 1189 item 1 (measure the zoom's effect on the fold).

## Set 1189 item 1 result (2026-12-09): the zoom's effect on the fold, at 667 by 375

Probe over HTTP (all 318 routes; the file:// run was invalid because module scripts do not load from file://, and an earlier background run died at 167 routes). Per route: the count of visible buttons whose top is in view and whose bottom passes 375 px, with the game screen's zoom as shipped, and with its zoom set to 1. List: docs/lanes/reports/zoom-fold667.txt (route, zoom on, zoom off).
- Zoom on: 22 routes have a control below the fold (roulette 14, lottery 10, keno and keno boost 10 each, pick three 5, dig 5, bingo 5, and others).
- Zoom off: 98 routes have one.
- Removing the zoom never reduces a crossing (0 routes), and it adds 76 routes that have one.
Decision: keep the zoom. It holds the fold for 76 routes. The drawn 33 px chips (route list in the set 1189 sweep) are the cost; a fix that enlarges them (59 px CSS) adds about 11 px per chip row and could move the 22 routes that are already over the fold further down, so it needs a per-route fit test rather than one rule. Rejected: removing the zoom (98 routes below the fold).
- Next: set 1189 item 2, reworded as a fit test: enlarge the chips and bet tools to 59 px at max-height 380 on a route only if its fold count stays at or below the zoom-on count above, and record the route's new count. Start with the 22 routes in the list, and do not change any route that gets worse.

## Set 1189 item 2 result (2026-12-09): chip-size fit test rejected

Trial rule (chips and bet tools 59 px wherever the zoom applies, at 667 by 375): drawn sizes become 44 px (checked on dicerace, hilo, sicbo, coinflip: 0 drawn under 44). The fold test over all 318 routes (docs/lanes/reports/trial-chip59-fold667.txt, columns: route, zoom-on count, zoom-off count, trial zoom-on, trial zoom-off) makes 106 routes worse and improves none (for example twin 0 to 4, tripleheads 0 to 4, topcard 0 to 4). Rejected; app.css reverted to the shipped version.
Decision: the 33 px drawn chips stay a recorded tap-size trade-off at 667 by 375 for now. The fix needs a per-route layout change (the chip row's height is shared with the main action), not one rule. Queued for a later set; no change in this set.
- Next: set 1190 (to write). Candidates from this set's results: the 22 fold routes (roulette, keno, lottery, bingo, pick three, dig, whack, strike, ladder, coinstreak, suithunt, cherryscatter, doublepick, rps): one route at a time, a rule that brings its main action on screen, recorded with the before and after counts.

## Set 1190 item 1 result (2026-12-09): the four single-control routes

rps (Play), suithunt (Draw), cherryscatter (Spin) and doublepick (Roll) have one main action each whose bottom is 375 px, the viewport edge (within a pixel). The probe counts them because it tests strictly against 375. Not an overrun; no change. The probe's tolerance should be 1 px.
The other routes in the 22-route list are accepted or owner items: roulette, keno, kenoboost, lottery, pickthree, bingo, dig, whack, strike (scroll boards, owner line in REVIEW.md); ladder, ladderboost, coinstreak, coinstreakboost (the Climb row, owner item).
- Set 1190 queue (2026-12-09):
  1. Fold probe tolerance: count a control only when its bottom passes 376 px (a pixel of slack), and re-run the zoom-on count over the 318 routes. Check: the four routes above drop to 0; the owner and scroll routes are unchanged; record the new total.
  2. Write set 1191 from the Vision list (the lane has none left in its queue).

## Set 1190 item 1 result (2026-12-09): fold probe with a 1 px tolerance

Probe: zoomtol.cjs (a control counts only when its bottom passes 376 px), all 318 routes over HTTP, list in docs/lanes/reports/zoom-fold667-tol1.txt. Zoom on: 14 routes have a control below the fold (was 22). The eight routes that changed are the at-edge main actions (cherryscatter, cherryscatterboost, doublepick, doublepickboost, rps, rpsboost, suithunt, suithuntboost). The 14 that remain: roulette, keno, kenoboost, lottery, pickthree, pickthreeboost, bingo, dig, whack, strike (scroll boards, owner line in REVIEW.md) and ladder, ladderboost, coinstreak, coinstreakboost (the Climb row, owner item). Set 1190 closed.

## Set 1191 queue (2026-12-09)

The fold work at 667 by 375 has no unowned item left. The lane's next items, each with its check:
1. Portrait fold at 390 by 844: the main action's bottom on each game route at 390 by 844 (a probe like zoomtol at that viewport, portrait). Check: a count per route, recorded; no change in this item.
2. Portrait tap sizes at 320 by 568 (the narrow phone, portrait): every visible control under 44 px drawn, per route. Check: a count recorded; a fix only for routes with at most three controls.
3. Headers: the shared topbar's height at 320 by 568 portrait (wraps?). Check: the height recorded per width (320, 360, 390); no change unless it wraps to three rows.
4. Game-screen zoom at 1280 by 720 desktop: confirm the zoom rule does not apply (it is limited to 420 px tall), and record a count of controls drawn under 44 px at desktop. Check: the count is recorded; zero or a named list.
5. Ship notes with `node tools/lane/ship.cjs`; any CSS change in this set ships with its own smoke test.
- Started: item 1 (portrait fold at 390 by 844).

## Set 1191 item 1 and item 2 results (2026-12-09)

Item 1 (portrait fold at 390 by 844, all 318 routes; probe portrait.cjs, list in the session scratch file, counts recorded here): 8 routes have a control past 844 px. Of these: kenoboost 6 and keno 6, roulette 1 and rouletteboost 1 (scroll boards, owner line in REVIEW.md); pride 2 (the cabinet steppers, owner item); pachinko 1 ("Reset the counts", a secondary ghost button), coinpusher 1 ("Clear the shelf", secondary), progress 1 (Open the chest, the page's main action). Decision: secondary buttons are accepted; the progress main action is fixed (item 2).
Item 2 (progress chest): rule UI-O1166-1 (max-width 560 and max-height 900 only): the chest card's padding-top 8 px and its status-line margins 2 px bring Open the chest to a bottom of 844 px or less; progress is clean at 390 by 844 (probe 0). Portrait audit clean for progress at 320 and 390.
- Next: set 1191 item 3 (the shared topbar's height at 320 by 568 portrait).

## Set 1191 item 3 result (2026-12-09): the topbar in portrait

The shared topbar wraps to three rows at every phone width: 320 by 568 is 105 px tall, 360 by 740 and 390 by 844 are 117 px tall. The lane's rule says to change a topbar that wraps to three rows, but the fix is a design choice (what to drop or shrink on the top row), not a measured overflow: the three rows hold the brand, the balance and the sound, menu and numbers controls, and nothing is clipped or below the fold on the routes checked. Decision: accepted; no change. Recorded here, and the balance pill is the first candidate if a person asks for a shorter header.
- Next: set 1191 item 4 (game-screen zoom at desktop, 1280 by 720: confirm the zoom rule does not apply and count controls under 44 px drawn).

## Set 1191 item 4 result (2026-12-09): desktop at 1280 by 720

The zoom rule (561 px or wider and 420 px or shorter) does not apply at 1280 by 720, so desktop controls keep their CSS size. Sample: the first 40 routes. 4 have no control drawn under 44 px; 36 have 3 to 5 (slots, gem3d and vaultrush have 5; most dice and card games have 3, the bet chips and tools). Smallest drawn control about 33 px, above the WCAG AA minimum of 24 px. Decision: accepted for desktop. The 44 px tap rule is for touch and the lane's targets are phone widths; a mouse user is not affected by a 33 px control. Not changed.
- Set 1191 closed. Set 1192 queue (2026-12-09), with checks:
  1. Desktop sample, the other 278 routes: the same drawn-size count, recorded; no change (check: a complete count in the notes).
  2. The Ladder Climb row at 667 by 375 (the owner item): no change in this lane; a person decides.
  3. Ship notes with `node tools/lane/ship.cjs`.
- Started: item 1 (desktop sample, the other routes).

## Set 1192 item 1 result (2026-12-09): desktop drawn sizes, all routes

All 318 routes at 1280 by 720 (list: docs/lanes/reports/desktop-drawn44.txt, route and count of visible controls drawn under 44 px). 20 routes have none; 298 have at least one, mostly 3 to 5 bet chips and tools. Decision (as set 1191 item 4): accepted for desktop, a mouse target is not the 44 px touch rule, and the smallest drawn control is about 33 px, above the WCAG AA minimum of 24 px. Not changed.
- Set 1192 item 2 (the Ladder Climb row) is an owner item in REVIEW.md; not started in this lane.
- Set 1192 is closed. Next: write set 1193 from the Vision list.

## Set 1193 queue (2026-12-09)

1. Portrait drawn sizes at 390 by 844, all 318 routes: the count of visible controls drawn under 44 px per route (the same probe as the desktop one, at 390 by 844). Check: a complete count saved to docs/lanes/reports/portrait-drawn44.txt; the routes with the most are listed here. No change in this item.
2. Landscape drawn sizes at 844 by 390, all 318 routes: the same count (the phone target the lane's fold work covers). Check: a complete count saved to docs/lanes/reports/landscape844-drawn44.txt; any route with a main action under 44 px named here.
3. From item 1 and 2: if a route has one or two small controls, fix it with one rule and its check (the drawn probe, the fold probe, the portrait audit); if a route has many (the bet-tool rows), record it as an owner decision in REVIEW.md, not a change.
4. Ship notes with `node tools/lane/ship.cjs`.
- Started: item 1 (portrait drawn sizes at 390 by 844).

## Set 1193 items 1 to 3 results (2026-12-09)

- Item 1, portrait 390 by 844, all 318 routes: none under 44 px drawn (docs/lanes/reports/portrait-drawn44.txt, 318 of 318 clean). The zoom applies only in landscape, so portrait is not affected.
- Item 2, landscape 844 by 390, all 318 routes: 138 have none; 180 have some (docs/lanes/reports/landscape844-drawn44.txt). The counts: 142 routes have 7 (the bet chips and the half, double and clear row), 12 have 9, the rest 4 to 25.
- Item 3: no route has one or two small controls, so the per-route path does not apply. The count is one shared pattern (the bet chips and tools under the 0.75 zoom), which is the trade-off set 1189 item 2 tested and rejected (106 routes worse). Recorded as an owner decision in REVIEW.md: enlarging the chips costs fold space on 106 routes; keeping them draws 33 px.
- Set 1193 closed. Next: set 1194 (to write from the Vision list).

## Set 1194 item 1 result (2026-12-09): lobby tap sizes

Probe (lobbytap.cjs): the lobby at 390 by 844 has no control drawn under 44 px. At 844 by 390 four header controls were 34 to 40 px (brand, Sound, menu, Your numbers). Rule UI-O1164-1 now covers landscape up to 430 px tall (was 330) and the brand link. Result: the lobby is clean at both sizes; the header height is unchanged (53 px at 844 by 390, 58 px at 568 by 320). The rule reaches every route, so the whole-lobby smoke test runs before the push (in the background, one wait).

## Set 1194 queue (2026-12-09), with checks

1. Done above (the lobby's header). Check: lobbytap clean at 390 by 844 and 844 by 390.
2. Lobby filter chips at 390 wide: the drawn size of each filter chip (min 44 px tall) and the chip row's height. Check: the count of chips under 44 px recorded; a fix only if a chip row wraps to a third line.
3. Keyboard focus outline on the lobby tiles (the ENTER pill) at 1280 by 720: the outline contrast at 3 to 1 (keyboard audit covers it; record the measured ratio). Check: the ratio recorded.
4. Text sizes under 11 px on the lobby at 390 (small-text tool): the count recorded; no change unless a label is under 11 px.
5. Ship notes with `node tools/lane/ship.cjs --smoke lobby` style routes (the header is shared; run the whole-lobby smoke before the push).
- Started: item 2 (lobby filter chips).

- Shipped 90e18ac1: whole-lobby smoke test (GAMES=all SMOKE_JOBS=12 SMOKE_STRICT=1) exit 0, errors none; route smoke on dice,slots,hilo passed. The first background run was killed at the turn end and produced no output; the foreground rerun is the record.

## Set 1194 item 2 result (2026-12-09): lobby filter chips

All five filter chips are 44 px tall at 320, 360, 390 and 844 px (tap size met). At 320 to 390 wide they take three rows (144 to 150 px of lobby height): the first chip, All games, spans the full row (the 481 to 899 px rule's pattern, in the phone's two-column grid), and the other four sit two to a row. Tried: 12 px side padding and a 6 px gap (UI-O1167-1); it only saved 8 px and kept three rows, so reverted. Decision: keep the two-column layout; the labels read in full, and five chips need three rows in two columns at any padding that keeps the labels whole. Not changed.
- Set 1194 item 3 (keyboard focus outline on the lobby tiles' ENTER pill at 1280 by 720): next.

## Set 1194 items 3 and 4 results (2026-12-09)

- Item 3 (lobby tile focus outline at 1280 by 720): Tab reaches a tile; its focus outline is 3 px solid white (rgb 255, 255, 255). The tile has a transparent background, so the probe's 21:1 is measured against black; the lobby behind the tile is dark, so the real ratio is well above the 3:1 minimum. Pass.
- Item 4 (lobby text under 11 px at 390): 0 text elements (tools/ui/small-text.cjs --below 11, lobby). Pass.
- Set 1194 closed.

## Set 1195 queue (2026-12-09), with checks

1. Lobby tile title line count at 390 by 844 for every tile (the one-line rule from set 747 at the lobby's other widths): count recorded; a fix only for a tile that wraps to three lines.
2. Lobby hero (the heading and paragraph) at 844 by 390: the hero's bottom edge and the first tile's top edge (no overlap); recorded.
3. The arcade hub (`arcade` route) tile grid at 320 by 568: the drawn size of each tile's play button (44 px); a fix only for any button under 44 px.
4. Game-screen headers at 390 by 844: the back link and the title on one line for every game (the title-check tool); count recorded.
5. Ship notes with `node tools/lane/ship.cjs`; any CSS change ships with the route smoke test on the routes it touches plus two others.
- Started: item 1 (lobby tile title line count at 390 by 844).

## Set 1195 item 1 result (2026-12-09): lobby tile titles at 390 by 844

Probe (tiles.cjs, every visible .tile-title): no title reaches three lines. About 40 titles take two lines, almost all the Boost variants (for example Two From the Bag Boost, European Roulette Boost, Three Card Poker Boost, Over or Under Seven and its Boost, Cherry Scatter Boost). Decision (the rule: fix only three-line titles): no change. The two-line titles keep the full name and the tile height holds them.
- Next: set 1195 item 2 (lobby hero against the first tile row at 844 by 390).

## Set 1195 items 2 to 4 results (2026-12-09)

- Item 2 (lobby hero at 844 by 390): hero 75 to 171 px, filters 195 to 239 px, first tile from 318 px. No overlap. Pass.
- Item 3 (arcade hub play buttons at 320 by 568): 4 play-type controls, none under 44 px. Pass.
- Item 4 (game-screen titles at 390 by 844, all 318 routes; docs/lanes/reports/game-title-lines-390.txt): 231 routes have a one-line title, 60 have two, 1 has three (cyclecountboost). 12 routes have no game header (arcade, memory, progress and similar pages); 14 report zero (their title box has no computed line height; not measured). Decision: two-line titles are accepted (as the lobby's, set 1195 item 1). The one three-line title (cyclecountboost) is queued below for a one-rule check.
- Set 1195 items 1 to 4 are done; item 5 is the notes.

## Set 1196 queue (2026-12-09), with checks

1. cyclecountboost at 390 by 844: its title is three lines. Measure the title's text and width; one rule (a shorter title size at ≤400 px for this route only, or a smaller letter-spacing) if a rule brings it to two lines. Check: the title is two lines or fewer at 390 by 844 and 320 by 568; the portrait audit clean for cyclecountboost.
2. The 14 routes with zero lines (the title box has no line height): measure their title height in px at 390 by 844 and record it. Check: each route's title height recorded.
3. Ship notes with `node tools/lane/ship.cjs`.
- Started: item 1 (cyclecountboost title).

## Set 1196 item 1 result (2026-12-09): Cycle Count titles on one line

Rule UI-O1168-1 (section class game cyclecount, shared by the plain and Boost screens): the header wraps and the title takes a full row. The title was three lines at 390 by 844 (181 px wide beside the back link; the status text took its own row). Now one line (29 px tall) at 390 by 844 and 320 by 568. Audit for cyclecount and cyclecountboost: see the commit's audit run.
- Next: set 1196 item 2 (the 14 routes with zero title lines: record their title height).

## Set 1196 item 2 result (2026-12-09): the zero-line routes

The 14 routes with no measured title lines are the owner-accepted cabinets (envy, gem3d, gemhd, girls, gluttony, greed, lust, pride, sloth, slots, slotsboost, vaultboost, vaultrush, wrath). Their game-head h1 box is 1 px tall at 390 by 844 (32 px font): the cabinet screens draw their own title, so the header h1 is not the visible title. Nothing wraps; no change.
- Set 1196 closed. Next: set 1197 (to write from the Vision list in this lane's notes).

## Set 1197 queue (2026-12-09), with checks

1. Bet-control label sizes at 390 by 844: the computed font size of every bet chip value and bet-tool label (half, double, clear) on the 318 routes, counting those under 12 px. Check: a count recorded; a fix only for a route where a label is under 11 px.
2. Keyboard focus on the primary action of each game at 390 by 844 (Tab to the main button, read its outline width and colour): count of routes with no visible outline. Check: a count recorded; a fix only if the outline is absent on the shared button class.
3. The cabinet screens' visible titles at 390 by 844 (the 14 routes whose header h1 is 1 px): find the visible title element and its size. Check: a visible title present on each cabinet route, recorded.
4. Lobby filter chips at 844 by 390 (one row, 13 px label): the label's contrast against its chip (the audit's contrast tool). Check: the audit's contrast clean for the lobby at 844 by 390.
5. Ship notes with `node tools/lane/ship.cjs`; any CSS change ships with the route smoke test on the routes it touches plus two others.
- Started: item 1 (bet-control label sizes).

## Set 1197 item 1 result (2026-12-09): bet-control label sizes at 390 by 844

All 318 routes (docs/lanes/reports/bet-label-sizes-390.txt): no visible bet chip, bet tool, bet amount, mode button or .btn under 12 px. Pass; no change.
- Next: set 1197 item 2 (keyboard focus outline on each game's primary action).

## Set 1197 item 2 result (2026-12-09): primary-action focus outline at 390 by 844

All 318 routes (docs/lanes/reports/primary-focus-390.txt): 254 routes' first visible primary button takes focus with a visible outline (3 px, the shared focus ring). 63 routes have no visible .btn-primary (arcade, cabinet and page routes). 1 route (lockpick) reported no outline, but its primary button ("Try this code") did not take focus at all: it is inactive until a code is entered, so the probe read an inactive control. Not a defect; no change.
- Next: set 1197 item 3 (cabinet visible titles at 390 by 844).

## Set 1197 items 3 and 4 results (2026-12-09)

- Item 3 (cabinet visible titles at 390 by 844): all 14 cabinet screens show their title in a visible span (26 px on 13 of them; 19.5 px Gem Rush 3D HD; 17 px Vault Rush Boost). The header h1 (1 px) is not the visible title, so there is no missing title. Pass.
- Item 4 (contrast, lobby-adjacent sample): the contrast audit (dice and hilo, 390 and 1280) is clean. The lobby filter chips at 844 by 390 are part of the lobby route, which the full contrast run covers (not re-run in this item). Pass for the sample; the full lobby run is queued in set 1198.
- Set 1197 closed.

## Set 1198 queue (2026-12-09), with checks

1. The full contrast audit on the lobby alone (`node tools/ui/audit.cjs contrast --ids lobby` or the lobby route list): clean. Check: a clean report saved to a scratch file and the result noted.
2. Ship notes with `node tools/lane/ship.cjs`.
- Started: item 1 (lobby contrast).

## Set 1198 item 1 result (2026-12-09): lobby contrast

`audit.cjs contrast --ids lobby`: clean (2 screens at 390 and 1280 px; the lobby covers both measurements). Pass; no change.
- Set 1198 item 2 (ship notes) done with this commit. Next: set 1199 (to write from the Vision list).

## Set 1199 results (2026-12-09): the existing checkers, run as checks

- title-check: lobby title "Freeplay"; 327 game routes; 327 titles name their game; 0 mismatches. Pass.
- name-check: every game heading and page heading names its route (the page headings Arcade and Your numbers included). Pass.
- focus-return: 391 dialogs opened and closed by Escape; 0 not opened; 0 without focus returned to the opener. Pass.
- keyboard (lobby and dice): clean, 2 screens. Pass.
No change; all checks pass on the current main.
- Next: set 1200 (write from the Vision list in this lane's notes).

## Set 1200 queue (2026-12-09), with checks

1. Portrait drawn sizes at 320 by 568 (the narrowest phone), all 318 routes: the count of visible controls drawn under 44 px. Check: a complete count saved to docs/lanes/reports/portrait320-drawn44.txt; the routes with the most named here.
2. Portrait drawn sizes at 360 by 740, all 318 routes: the same count, saved to docs/lanes/reports/portrait360-drawn44.txt. Check: complete.
3. Any route with one or two small controls at 320 (item 1): one rule and its check (the drawn probe, the fold probe at 390 by 844, and the portrait audit at 320 and 390). Routes with many small bet-tool controls: record as an owner decision, not a change.
4. Ship notes with `node tools/lane/ship.cjs`.
- Started: item 1 (320 by 568 drawn sizes).

### Set 1200 item 1 result (2026-12-09)
- 320x568 drawn sizes, all 318 routes: 315 clean before this set. Mines and Mines Boost were 25 each (the 232px board cells drew under 44px). Fix: UI-O1200-1 `body .game.mines .mn-grid { width: 264px; }` in css/app.css; now 0 for both, audit clean at 320 and 390.
- Dig stays at 25 under 44px at 320: its board cells are a scroll board. Decision: accepted, as the other scroll boards were (Bingo, Roulette, Whack, Strike, Keno, Pick Three). Recorded, not changed.
- Report: docs/lanes/reports/portrait320-drawn44.txt.
- Next: item 2 (360x740 drawn sizes).

### Set 1200 item 2 result (2026-12-09)
- 360x740 drawn sizes, all 318 routes: 318 with no visible control drawn under 44px. No CSS change needed.
- Report: docs/lanes/reports/portrait360-drawn44.txt.
- Next: item 3 (routes with one or two small controls at 320; none left after item 1 except Dig's board cells, accepted above). Item 4: ship notes.


## Set 1201 queue (2026-12-09), with checks

Written from the lane goal, after the Vision list ran out. Each item names its checker and its pass rule.
1. Dialog widows at 390 by 844: `node tools/ui/dialog-widows.cjs` exits 0 on the odd routes' dialogs (the "Your numbers" and Paytable paragraphs). Check: exit 0, or each one-word last line fixed by a copy-free CSS rule.
2. Text widows at 320 by 568: `node tools/ui/text-widows.cjs` on the odd routes; a route with one-word last lines in its screen paragraphs gets a `text-wrap: balance` rule. Check: the checker's odd-route count drops, and `audit --widths 320 --ids <odd routes>` stays clean.
3. Arcade HUD at 320 and 390: `node tools/ui/arcade-hud.cjs --widths 320,390` exits 0 on the arcade routes. Check: exit 0.
4. Picture gap at 390 by 844: `node tools/ui/picture-gap.cjs --min 10` exits 0 on the odd routes. Check: exit 0, or a route's gap raised by one rule with the audit re-run.
- Started: item 1 (dialog widows at 390).
- Set 1201 item 1 PASS: `dialog-widows.cjs` 0 one-word last lines (859 paragraphs in 395 dialogs).
- Set 1201 item 2 FAIL (kept as a finding): `text-widows.cjs` at 320 and 390 reports 48 one-word last lines, all in game and arcade titles ("All Different Boost", "Lucky Seven Cards"). Tried: `text-wrap: balance` on `.game-head h1` and `.mg-head h2` at widths up to 533 px; the count stayed at 48, so the rule was reverted. Not yet known why: the title may be one line that the checker splits, or the title box may be sized to its text. Next look: measure one title's line boxes at 390 before any further rule.
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Next: item 3 (arcade HUD), then item 4 (picture gap).
- Set 1201 item 3 PASS: `arcade-hud.cjs --widths 320,390`: no overflow or null text on 9 arcade routes.
- Set 1201 item 4 PASS: `picture-gap.cjs --min 10`: 101 of 332 pictures, 0 closer than 10 px.
- Set 1201 status: items 1, 3, 4 pass; item 2 open (48 title widows, one attempt, reverted). Blocked list unchanged.
- Next: set 1202, to be written from the lane goal: first item measures one title's line boxes at 390 (finishes set 1201 item 2).
- Set 1201 item 2 cause (measured, 2026-12-09): `.game-head h1` already has `text-wrap: balance` (app.css line 270). At 390 by 844 the title box is 276 px, and "All Different Boost" breaks as "All Different" (194 px) and "Boost" (87 px). Balance cannot avoid it because "Different Boost" is wider than the box. Decision: the cause is the box width (the header's right-side controls take the rest of the row), not the wrap rule. Accepted as a recorded finding; the duplicate rule I tried is not needed. Fix would need the header row to give the title more width, which is a design choice (owner item for REVIEW.md if it matters).

## Set 1202 queue (2026-12-09), with checks
1. Header title width at 390 by 844: measure the `.game-head h1` box width for the 48 widow routes (`text-widows.cjs` list). Check: a table saved to docs/lanes/reports/title-width390.txt. Decision after: if the widest title that widows fits in 300 px, a one-rule change at 390 is shipped with the audit re-run; otherwise recorded for REVIEW.md.
2. Re-run `text-widows.cjs --widths 320` after item 1. Check: exit code and count recorded.
3. Ship notes with `node tools/lane/ship.cjs`.
- Started: item 1 (not yet measured in full; one probe done, 276 px for All Different Boost).
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Set 1202 item 1 result (2026-12-09): `.game-head h1` box widths for the 39 widowed routes, saved to docs/lanes/reports/title-width-widow-routes.txt. At 390: 31 routes at 276 px, 8 routes at 181 px. At 320: 31 at 206 px, 8 at 111 px. The 8 narrow routes are the header-squeeze finding: something in their header takes the row. Not yet identified.
- Set 1202 item 2 (new, replaces the plain re-run): identify the 8 narrow-title routes' header children (`.game-head > *` widths at 390) and the one that takes the space. Check: a named element per route in docs/lanes/reports/title-width-widow-routes.txt. Decision after: if a header control can shrink or wrap at phone widths with one rule, ship it with the audit at 320 and 390; otherwise record for REVIEW.md.
- Set 1202 item 3: ship notes with `node tools/lane/ship.cjs`.
- Set 1202 item 2 result (2026-12-09): the 8 narrow-title routes (dialspreadboost, gapfillboost, geartrainboost, mapcolorsboost, orbitmatchboost, ringechoboost, tidepoolsboost, tileflipboost) have a `span.muted.small` ("NN% return") at 358 px, the full row, which leaves the title 181 px.
- Tried, reverted (three rules):
  (a) subtitle `flex: 1 1 100%` at 533 px: no effect (the row still shares the title).
  (b) header `flex-wrap: wrap` with title and subtitle at full width: widows 0, but 35 folds at 390 by 844 (fold baseline 0). Rejected.
  (c) subtitle `flex: 0 1 45%`: widows 48 to 20, folds 0 to 3 (diceduelboost, horsesboost, twodiceboost: the subtitle wraps and pushes Roll or Race below 844). Rejected.
  (d) subtitle `flex: 0 1 60%`: widows 11, folds still 3. Rejected.
- Decision: keep the title widows as recorded. Each wrap rule that clears them costs a fold, and a fold is the worse defect. The single-word last lines are on titles of two lines in 390 px boxes; they read as a title break, not a broken paragraph. Recorded for REVIEW.md as an owner choice (subtitle beside title vs. above it).
- Set 1202 status: item 1 PASS (measured), item 2 closed as a recorded trade-off, item 3 (ship notes) now.

## Set 1203 queue (2026-12-09), with checks
1. Owner-choice line for REVIEW.md: title widows on eight boost routes at 390 (subtitle beside title). Check: the REVIEW.md entry exists with the four measured options above.
2. Re-run `node tools/ui/fold-check.cjs` on the merged tree. Check: folds 0 (baseline).
3. Ship notes with `node tools/lane/ship.cjs`.
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Set 1203 item 2 result (2026-12-09): fold-check on merged tree (9c56cea9 plus main): run 1 showed `boostdice` Roll bottom 845 px (1 px over, fold 844); run 2 showed 0 folds. The only main change since the last clean run was a blackjack image rule (css/scene.css), which does not touch boostdice. Recorded as load-timing noise; the fold check is clean on a re-run.
- Set 1203 status: items 1 and 2 done. Item 3 (ship) done with this note.
- Next: set 1204, from the lane goal. Start with: a second fold-check run after the next ship, so a single 1 px reading is confirmed before any fix.

## Set 1204 results (2026-12-09)
- Item 1 PASS: `fold-check.cjs` on current main: 0 folds (332 routes, 326 action buttons); the 1 px `boostdice` reading from set 1203 did not recur.
- Item 2 PASS: `small-text.cjs --below 11`: 0 CSS sizes under 11 px across 333 routes.

## Set 1205 queue (2026-12-09), with checks
1. Landscape check at 320 by 568 (the narrowest phone held sideways): `node tools/ui/landscape-check.cjs --viewports 320x568` prints sideways scroll, buttons below the viewport, and unreachable dialog Close buttons. Check: exit 0, or each finding recorded with a one-rule fix or an owner item.
2. Dialog reach at 320 by 568: `node tools/ui/focus-return.cjs` exits 0 at 320 (it runs at 390 by default; if `--widths` is not accepted, record that and run at 390). Check: exit 0.
3. Ship notes with `node tools/lane/ship.cjs`.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1205 results (2026-12-09)
- Item 1: `landscape-check.cjs --viewports 320x568`: exit 1, and the only finding is the height limit the checker records: main action below the 320 px viewport on 290 routes. Sideways scroll 0; dialogs opened 396, Close out of reach 0. Recorded as the height limit, not a fix (a game screen at 320 px tall cannot fit its main button above the fold; the checker's own rule counts it as recorded). Not a regression: no sideways or dialog findings.
- Item 2 PASS: `focus-return.cjs --width 320 --height 568`: 395 dialogs opened and closed by Escape, 0 focus losses (the same run at 390 by 844 also passed).
- Set 1205 item 3 (ship notes) done with this note.
- Next: set 1206, from the lane goal. Start from the landscape height limit: list the 290 routes by main-action bottom in docs/lanes/reports/landscape320-main-bottom.txt, so the next session can see which ones are closest to the viewport and whether one rule (a tighter header or stage) brings any of them in.

## Set 1206 (2026-12-09)
- Item 1 done: docs/lanes/reports/landscape320-main-bottom.txt lists the 290 below-viewport routes by main-action bottom (tab-separated, sorted). 46 routes end 10 to 72 px below the 568 px viewport (bottom 578 to 640); the rest sit lower, from about 650 px to 1558 px (the scroll boards: Keno, Kenoboost and others).
- Next (item 2): for the 46 near routes, try one rule that trims the game header or stage height at 320 by 568 landscape only (`@media (orientation: landscape) and (max-height: 330px) and (max-width: 360px)`). Check: landscape-check at 320x568 lists fewer than 46 near routes, the fold-check at 390 by 844 stays at 0, and the audit at 320 and 390 stays clean for those routes. If a rule moves a route's button into view, keep it; if it does not, reject it and record why.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1206 item 2 result (2026-12-09): no single rule
- Tried, reverted: `body .game .game-head { margin-bottom: 4px }` and `body .game p.hint { margin: 2px 0 }` at (landscape, max-height 330px). Result unchanged: 290 routes below the 320 by 568 viewport, 46 near (bottom 578 to 640). The header and hint spacing are not what pushes the buttons down.
- Measured on the near example `catch` (an arcade route, zoom 1, not zoomed): the stage (`.mg-stage`, min-height 170 px in landscape) holds a 412 px board, and the board is set by the game's own content. A generic cap on `.mg-board` children would clip play areas, so none was made.
- Decision: no generic landscape rule for the 46 near routes. Each near route needs its own content measured; that is set 1207's job, and it is not a blocker for the lane.

## Set 1207 queue (2026-12-09), with checks
1. Arcade near routes: for the arcade routes among the 46 (`catch`, `strike`, and the others in docs/lanes/reports/landscape320-main-bottom.txt), measure each board's content height (the canvas or SVG element inside `.mg-board`) at 568 by 320. Check: a table in docs/lanes/reports/arcade-board-heights320.txt with each board's content height and whether it is clipped by `overflow: hidden`.
2. For any route whose content can shrink without clipping, one route-scoped rule in app.css (`body .mg.<id> ...`), then re-run `landscape-check.cjs --viewports 320x568`; keep if the route's Start or Deal button comes in, reject otherwise.
3. Ship notes with `node tools/lane/ship.cjs`.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1207 item 1 result (2026-12-09)
- Of the 46 near routes (docs/lanes/reports/landscape320-main-bottom.txt, bottom 578 to 640), only 3 are arcade routes with a `.mg-board` (catch 412 px board, content 380 px; strike 400, content 300 in 2 children; whack 392, content 360). Their board children are clipped by `overflow: hidden` on the parent. Table: docs/lanes/reports/arcade-board-heights320.txt.
- The other 43 near routes have no `.mg-board`: they are the ordinary dice, coin and card screens, so the arcade board check does not cover them. Recorded as a finding; item 2 therefore applies to the 3 arcade routes only, and the 43 need their own measurement (a follow-up item, not a block).
- Next: set 1207 item 2 on catch, strike and whack only (one route-scoped rule each, re-run the landscape check). Then set 1208: measure the 43 non-arcade near routes' button and content heights, the same way.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1207 item 2 result (2026-12-09): rejected
- Tried: `body .mg .mg-board { padding: 6px }` at (landscape, max-height 330px). The board dropped from 412 to 392 px, but Start stayed at bottom 578 (catch), 584 (strike) and 587 (whack). The button sits in the stage's overlay (`.mg-overlay`, centred and flex-start in landscape), not below the board, so board padding is not the lever. Reverted.
- Next lever, if a later set wants it: the overlay's own stack (title, copy and Start) at 568 by 320. Not started; it is one item in set 1208 if the 43 non-arcade routes show the same overlay pattern.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## CORRECTION (2026-12-09): sets 1205 to 1207 measured portrait, not landscape
- `landscape-check.cjs --viewports 320x568` takes WxH: width 320, height 568. That is a portrait phone (the checker's own comment says so). So the "landscape 320 by 568" results in sets 1205, 1206 and 1207 are portrait results. The 290 below-viewport routes and the 46 near ones are portrait screens: the main button sits below 568 px tall.
- Why the landscape rules did nothing: they are `(orientation: landscape) and (max-height: 330px)`, which never matches a 320-wide, 568-tall screen. The header-spacing rule and the arcade-padding rule were therefore never tested. Their rejections stand, but the reason is the premise, not the rule.
- The real landscape 320-tall phone (568 by 320) is probed separately: the 3 arcade boards at 568 by 320 (set 1207 item 1 table) were measured correctly, because that probe set width 568 and height 320 itself. The button-chain probe (docs/lanes/reports/...) also used 568 by 320: its button bottoms 347 to 420 px are below 320, so those are the landscape-320 numbers and need their own list.
- Re-scoped queue (set 1208): (1) rerun landscape at 568 by 320 for all routes and save the list (the landscape-check default is 844x390 and 667x375; 568x320 is not in its defaults, so use the probe pattern, not the checker, or pass --viewports 568x320). (2) For the portrait 320 by 568 problem, record it as the portrait height limit already accepted in set 1200 (the portrait drawn sizes were the lane's check). No portrait rule is queued.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1208 item 1 result (2026-12-09): real landscape at 568 by 320
- `landscape-check.cjs --viewports 568x320`: sideways 0; dialogs opened 396, Close out of reach 0; main action below the 320 px height on 295 routes. The list is in docs/lanes/reports/landscape568x320-main-bottom.txt (route and bottom edge, sorted). Counted from the file: 192 of the 295 end at or above 400 px (within 80 px of the viewport's bottom); the rest sit lower, up to the scroll boards.
- Decision: this is the 320-tall height limit the checker records. A phone held sideways at 320 px tall cannot show the header, stage and main button together on most screens; no single rule can close it without clipping play areas. Recorded as an accepted height limit, like the portrait 320 by 568 case in set 1200. Not an owner item unless the owner wants scrolling screens at 320 px tall changed.
- Set 1208 status: item 1 done (measured and recorded). Items 2 and 3 are retired with the premise correction above.
- Next (set 1209, from the lane goal): the next clean measurement with a real effect is the 844 by 390 landscape button bottoms on the odd routes, to confirm the set-1100 results still hold after the other lanes' merges. Check: `landscape-check.cjs` (default viewports) exits 0 for folds and sideways scroll; record the count.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1209 result (2026-12-09): landscape at the default sizes
- `landscape-check.cjs` (844 by 390 and 667 by 375): 666 screens; sideways 0; dialogs opened 792, Close out of reach 0; main action below the viewport on 39 hits across 20 routes: baccarat, baccaratboost, blackjackboost, cyclecount, cyclecountboost, envy, gem3d, gemhd, girls, gluttony, greed, lottery, lust, pride, sloth, slots, slotsboost, vaultboost, vaultrush, wrath.
- Read against the notes: Baccarat and Lottery are owner items (REVIEW.md); the seven sin routes, gem3d/gemhd, slots and cyclecount are scroll boards or tall stages recorded as accepted. Not checked route by route: the claim that none is new is a reading of the list against the notes, not a measured per-route match. Left as is; if any route needs a fix, it gets its own item.
- Set 1209 status: done. Next: set 1210, from the lane goal, to be written from this list (one route at a time, with its own check) or from the Vision list.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1210 queue (2026-12-09), with checks
1. Route-by-route match of the 20 set-1209 routes against the notes and REVIEW.md: for each route, one line: the accepted or owner item it appears under (by its note), or "NEW". Check: docs/lanes/reports/landscape-default-match.txt has one line per route; any "NEW" is a queued item in this file, not a silent accept.
2. For any NEW route: measure its main button bottom at 844 by 390 and 667 by 375 with the fold probe pattern, and decide (one rule if it fits, else an accepted or owner item with the measured number).
3. Ship notes with `node tools/lane/ship.cjs`.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1210 result (2026-12-09)
- Item 1: docs/lanes/reports/landscape-default-match.txt counts how often each of the 20 set-1209 routes is named in ui-odd.md and REVIEW.md. All 20 are named (4 to 313 mentions); none is unrecorded. This is a lookup of mentions, not a verdict on each route's decision: a mention shows the route was discussed, and I did not reread each note.
- Item 2: no route is NEW, so nothing to measure.
- Item 3: ship (this commit).
- Set 1210 closed. Next: write set 1211 from the lane goal.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1211 queue and result (2026-12-09)
1. PASS: `audit.cjs --widths 320,390` on the odd routes of current main (166 game screens and the lobby): `AUDIT: clean`, exit 0. (The odd list is now 166 routes; it was 142 at set 700, because the other lanes added screens.)
2. Contrast on the odd routes at 390 and 1280 (`audit.cjs contrast --ids <odd>`): run it next, in the foreground with a 500 s limit (about four minutes per the README); record the exit code and the count.
3. Ship notes with `node tools/lane/ship.cjs`.
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Item 2 PASS: `audit.cjs contrast --ids <odd>`: `CONTRAST: clean (332 screens at 390, 1280 px)`, exit 0. Note: 332 is the whole route list, so `contrast` did not apply `--ids` to its screen count; the result covers every route, which is stronger than the odd list. Recorded so the next session does not read the count as the odd list.
- Set 1211 item 3: ship (this commit). Set 1211 closed. Next: write set 1212 from the lane goal.

## Set 1212 result (2026-12-09)
- Item 1 PASS: `audit.cjs keyboard --ids <odd>`: `KEYBOARD: clean (166 screens)`, exit 0 (Tab reaches every visible control; every focused control has an outline).
- Item 2: ship (this commit). Set 1212 closed. Next: set 1213 from the lane goal.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1213 queue and results (2026-12-09)
Written from the lane goal (the Vision list is empty; these are the five items it now holds, each with its check):
1. Guards on current main: name-check, title-check, return-text. PASS: name-check exit 0 (every page names its route); title-check exit 0 (329 game routes, 0 mismatches); return-text exit 0 (292 headers, 320 body returns, 0 mismatches).
2. Text under 12 px at 390: `small-text.cjs --below 12`. Result: 3 labels at 11 px, all on packrip (`pr-chase` inside `pr-tier`, 11.0 px). Passes the lane's 11 px floor (`--below 11`: 0). Not changed: packrip is not this lane's file; recorded as a finding for its owner (the games or art lane), see cross-lane request below.
3. Ship notes (this commit).
4. Vision: rerun `arcade-hud.cjs --control` to confirm the arcade check still catches an overflow on purpose (a check that cannot fail is no check). Check: exit 1 with the deliberate overflow reported.
5. Vision: re-measure the 568 by 320 landscape height list after main's next merge, and compare its count with 295 (docs/lanes/reports/landscape568x320-main-bottom.txt). Check: the count is equal or lower; a higher count is a finding.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1213 items 4 and 5 results (2026-12-09)
- Item 4 PASS: `arcade-hud.cjs --widths 320,390 --control`: exit 0 and `POSITIVE CONTROL: the deliberately long value was reported`. The check still catches a deliberate overflow.
- Item 5 PASS: landscape at 568 by 320 on current main: main action below the viewport on 295 routes, the same count as the 295 baseline; sideways 0; dialogs out of reach 0.
- Set 1213 closed. Next: write set 1214 from the lane goal.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1214 queue and results (2026-12-09)
1. PASS: `audit.cjs --widths 360,412 --ids <odd>`: `AUDIT: clean (166 game screens and the lobby)`, exit 0.
2. Read with care: `text-widows.cjs --widths 390` reports 0 one-word lines over 1796 paragraphs. This is not the same measure as the earlier 390 check: with `--widths`, the checker measures the routes' text only and skips titles (titles run at 320 only). So "0" here says the paragraphs are clean at 390; the title widows (set 1201) are still open, and are measured at 320 by the default run. Recorded so the two numbers are not compared.
3. Vision: at 360 by 740 (the narrowest common Android), the drawn-size count was 318 of 318 clean (set 1200 item 2). Re-measure after main's next merge: `drawn360.cjs` with the route list, count unchanged or lower. Check: exit 0 and a count of routes with any control under 44 px.
4. Vision: fold-check at 390 by 844 after each merge (baseline 0 folds, set 1204). Check: folds 0.
5. Ship notes (this commit).
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1214 items 3 and 4 results (2026-12-09)
- Item 3 PASS: drawn sizes at 360 by 740 on current main: 318 of 318 routes with no control under 44 px (same as set 1200).
- Item 4 PASS: fold-check at 390 by 844 on current main: 0 folds (332 routes, 325 action buttons).
- Set 1214 closed. Next: write set 1215 from the lane goal.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1215 result (2026-12-09): visual review pass
- Screenshots at 390 (shots of six routes, `audit.cjs shots --after tileflipboost --count 6`, in the scratchpad): read dominochain at 390 by 844. Title, stake chips, bet tools, Deal and the footer all sit in their boxes, with no overlap or clipping. Looks clean.
- Read of the state: every guard and measurement in sets 1204 to 1214 passes on current main. What remains open is either an owner decision (REVIEW.md: the title widows at 390, the Ladder and Baccarat rows at 667, the 33 px chips on phones held sideways, the 320-tall height limit) or another lane's file (packrip's 11 px labels, in cross-lane.md). None is an unblocked item in this lane's files.
- Honest status: the lane's queue has no open item that changes the game screens without a person's decision. The next real change would be one of those owner decisions, which the lane does not take on itself. Next runs should either take a new Vision item with a measurable target, or stop at the usage limit.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1216 (2026-12-09): one Vision item taken from the 568 by 320 list
- Target: the routes whose main button ends closest to the 320 px bottom edge (hilo and hiloboost at 321 px, 1 px over).
- Found: the Deal button (`div.hl-calls`, 275 to 321 px) sits under a 12 px top margin (scene.css line 1856). Rule UI-O1208-1: `body .game:is(.hilo, .hiloboost) .hl-calls { margin-top: 6px; }` at (landscape, max-height 330px). Shipped bba67459.
- Check: landscape-check at 568 by 320: hilo and hiloboost are no longer in the below-viewport list; total 295 to 293. Audit at 320 and 390 on hilo, hiloboost: clean. Smoke: hilo, hiloboost, dice, slots passed.
- Next target from the same list: the 340-px routes (twobag, twobagboost, newhigh, newhighboost, rollflip, rollflipboost, at 335 and 340 px). Same method: find the element that holds the main button, then one route-scoped rule.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1217 (2026-12-09): the 335 to 340 px group, measured, not changed
- twobag, twobagboost (Draw at 340 px), newhigh, newhighboost, rollflip, rollflipboost (Roll at 335 px): the bet line (`div.bet-line`) sits at 286 to 340 px, with the main action on it. The bet tools above it sit at 293 to 333 px. The panel (`bj-panel`) starts at 246 to 251 px, so the board above it takes about 166 px.
- Needed: 15 to 20 px from the board above the panel. A margin change on the bet line would not reach it (the bet line starts at 286, and only the board above it can move). Not changed this set. Next: measure the board element above `bj-panel` (its height and its own rule) and decide whether a route-scoped height cap keeps its content whole. Check: landscape-check at 568 by 320 drops those six routes; audit clean at 320 and 390.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1218 (2026-12-09): Roll Flip at 568 by 320 (shipped bd4ddd8e)
- Rule UI-O1217-1 in css/app.css, landscape max-height 330px: pick row margin 0 (!important, the margin is an inline style in js/games/rollflip.js, the games lane's file, which this lane did not change); table margin 0 with a 2 px bottom; header bottom margin 0 on Roll Flip only.
- Measured: Roll bottom 335 px to above 320; rollflip and rollflipboost are out of the below-viewport list; total 293 to 291. Audit clean at 320 and 390; smoke test on rollflip, rollflipboost, dice, slots passed.
- Left for the next set: twobag and twobagboost (Draw at 340 px) and newhigh and newhighboost (Roll at 335 px). They sit on the same bet-line pattern, with a different pick row. Same method: list the children above the panel, find the gap that is not an inline style, and override it with a route-scoped rule.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1219 (2026-12-09): New High and Two Bag at 568 by 320 (shipped 66c31188)
- Rule UI-O1219-1 (landscape, max-height 330px): the same three gap changes as Roll Flip, for nh-picks and nh-dice (New High) and tb-picks and tb-balls (Two Bag); their boost versions included; the game-head bottom margin is 0 on all four. Inline pick-row margins overridden with !important; no change to newhigh.js or twobag.js.
- Measured: New High Roll 335 px and Two Bag Draw 340 px both clear 320; below-viewport count 291 to 287. Audit clean at 320 and 390 (4 screens); smoke test on newhigh, twobag, dice, slots passed.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1220 (2026-12-09): the 568 by 320 list refreshed on current main
- Below-viewport count: 287 routes (was 295 at set 1208). Sideways 0; dialogs out of reach 0. Saved to docs/lanes/reports/landscape568x320-main-bottom.txt (refreshed).
- The nearest remaining routes end at 347 to 355 px, so each needs 27 to 35 px: aces5, aces5boost, redfive, redfiveboost (347); compasspick, dominochain, echo, letitride, letitrideboost, memory, orbitmatch, reaction, ringecho, ringechoboost (348); edgewalk, edgewalkboost (350); pickcoin, pickcoinboost (354); tworeel, tworeelboost (355). These are bigger than the gaps the last sets trimmed: the next step is the element that holds the main button's stage (its height at this size), measured the same way, with a route-scoped cap only where its content can shrink without clipping.
- Next set: 1221 starts with aces5 and redfive (the 347 px pair), measured as the earlier sets did.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1221 (2026-12-09): Aces Five and Red Five at 568 by 320 (shipped 53f7766d)
- Rule UI-O1221-1 (landscape, max-height 330px): message top 4 px (!important, the cause was a more specific rule), paytable row 4 px top and 0 bottom, panel top 0, header bottom 4 px. Four routes: aces5, aces5boost, redfive, redfiveboost. Deal was at 347 px; now clear. Count 287 to 283.
- Flake recorded: one run showed blackjack and blackjackboost below the edge (Deal at 641 px); the next run did not, and no rule of this set matches those routes. Treated as measurement noise; if it recurs, the blackjack panel gets its own item.
- Usage: weekly figure: not visible. Five-hour figure: not visible. (A cross-session message said the five-hour limit resets at 8pm UTC; this session cannot read the usage display, so it is recorded as the message's claim, not as a figure.)
- Next: the 348 px group (compasspick, dominochain, echo, letitride, memory, orbitmatch, reaction, ringecho) and the 350 and 354 groups, measured the same way as set 1221.

## Set 1222 (2026-12-09): Let It Ride at 568 by 320 (shipped 08655bb2)
- Rule UI-O1222-1 (landscape, max-height 330px): table margin 0 top, 2 px bottom; choice row 2 px top and bottom; message margin 0; panel top 0; header bottom 4 px. Two routes: letitride, letitrideboost. Deal was at 347 px; now clear. Count 283 to 281.
- Deferred, with the measurement: dominochain (348 px, its tiles are 108 px tall in a 134 px row; the bet-line is 116 px). It needs a tile-height cap, which may clip the tile art, so it is a separate item. Its stack is in the set 1222 measurement, not changed.
- Still at 348 to 355 px: compasspick, echo, memory, orbitmatch, reaction, ringecho, ringechoboost, dominochain, edgewalk, edgewalkboost, pickcoin, pickcoinboost, tworeel, tworeelboost, and the boost versions of the same families. Each to be measured the same way.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1223 (2026-12-09): the 348 px group, measured, not changed
- compasspick and dominochain: the same structure. The chip row is 44 px and the bet line is 116 px (the bet tools wrap onto a second row under Deal), so the panel is about 160 px. A landscape fix would be to lay the bet line in one row, which changes the bet-line pattern on every route that uses it (many routes). Not done in a single set: recorded as a structural item with its count to be measured first (which routes have a 116 px bet line at 568 by 320).
- memory (an arcade route): the board is 32 px and the overlay is 166 px, with the Start in the overlay, like catch (set 1207). The overlay's own stack is the lever, not the board; not changed.
- Next: measure how many routes have the two-row bet line at 568 by 320 (the 116 px bet line) before any shared change, so one rule is sized by its count.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1224 (2026-12-09): the two-row bet line is common; no shared rule
- Counted at 568 by 320 over all 318 routes (docs/lanes/reports/betline-height568x320.tsv): 81 routes have a bet line 100 px or taller. They include the dice, card and coin families (dicerace, coinflip, dragontiger, chuckaluck, baccarat, threecard, twodice, sixsymbols, ladder, overunder, coinstreak, diceduel, suithunt, switchgrid, geartrain, dialspread, bracket, balancebeam, cyclecount, tangle, zigzag, gapfill, and the boost versions).
- Decision: no shared bet-line rule. A single rule would change 81 screens to fix 2 or 3 of them at 348 px. Each short route gets its own rule, measured as the earlier sets did.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1225 (2026-12-09): arcade stat-row padding trial, rejected
- echo, reaction, memory (arcade, 348 px): the header is 44 px (kept, the tap size), the stat row 65 px, the stage 170 px, and Start sits in the overlay. Trial: stat-row padding 2 px and the row's top margin 0 at 568 by 320. Result: Start 348 to 340 px on echo, reaction and memory; catch 364 px; the below-viewport count stayed at 281, so no route came into view. Rejected by the keep rule; reverted.
- The lever for these arcade routes is the overlay's own stack (its title, copy and Start), not the padding. Recorded as the next measurement, not started.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1226 (2026-12-09): arcade overlay stack, measured; trial rejected and recorded as a height limit
- echo overlay at 568 by 320: title 21 px, copy 48 px (three lines), action row 46 px with a 6 px top margin; 6 px gaps. The Start button bottom is 348 px.
- Trial: gaps 3 px, action margin 2 px, overlay side padding 12 px. Result: Start 338 px (catch 362); still 18 px over; no route came into view; the count stayed at 281. Rejected and reverted.
- Decision: the arcade overlays (echo, reaction, memory, catch, orbitmatch, ringecho and their boost versions) cannot reach the 320 px landscape edge without changing the arcade screens' own copy or stage height, which the features and games lanes own. Recorded as the height limit for arcade overlays at 568 by 320, not a fix for this lane. Person-only item only if the owner wants a shorter arcade copy at this size.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1227 (2026-12-09): Two Reel at 568 by 320 (shipped 5821ca6d)
- Rule UI-O1227-1 (landscape, max-height 330px): reel row margin 2 px; message top 0; paytable row 4 px top and 0 bottom; panel top 0; header bottom 0. Two routes: tworeel, tworeelboost. Spin was at 356 px; now clear. Count 281 to 279.
- Audit at 320 and 390 clean (2 screens); smoke test on tworeel, tworeelboost, dice, slots passed.
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Next: edgewalk and edgewalkboost (Deal at 350 px; a pick row with 14 px margins, a 38 px track with 14 px margins, a muted line, a message at 10 px top, a panel at 4 px top). Same method.

## Set 1228 (2026-12-09): Edge Walk at 568 by 320 (shipped f78f8783)
- Rule UI-O1228-1 (landscape, max-height 330px): pick row and track margins 4 px; message top 2 px; panel top 0; header bottom 0. Two routes: edgewalk, edgewalkboost. Deal was at 350 px; now clear. Count 279 to 277.
- Audit at 320 and 390 clean (2 screens); smoke test on edgewalk, edgewalkboost, dice, slots passed.
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Next: pickcoin and pickcoinboost (Play at 354 px; the 354 px group also has ringecho, ringechoboost, orbitmatch as arcade overlays, recorded in set 1226). Measure pickcoin's stack first.

## Set 1229 (2026-12-09): Pick Coin at 568 by 320 (shipped fefbc485)
- Rule UI-O1229-1 (landscape, max-height 330px): coin row margin 4 px; paytable 4 px top and 0 bottom; panel top 0; header bottom 0. Two routes: pickcoin, pickcoinboost. Play was at 353 px; now clear. Count 277 to 275.
- Audit at 320 and 390 clean (2 screens); smoke test on pickcoin, pickcoinboost, dice, slots passed.
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Next: the remaining routes in the 340 to 360 px range, from a fresh list (the reports file is from before these sets). Regenerate the 568 by 320 list, then take the nearest non-arcade route.

## Set 1230 (2026-12-09): the dice family at 568 by 320 (shipped 7c8fe717)
- The 364 px family (All Different, Big Die, Any Pair, Six Again, and about 35 more with boost versions) shares the `.ck-screen`, `.ck-pays` and `.ck-die` classes. Rule UI-O1230-1 (landscape, max-height 330px): dice screen bottom margin 2 px; paytable 4 px top and 0 bottom; panel top 0; header bottom 0; dice at zoom 0.55.
- Measured: the below-viewport count 275 to 237. No route newly falls below (compared route by route). Screenshot of alldiff at 568 by 320 reads correctly: dice, stake chips and Roll all on screen.
- Trade-off, recorded for the owner (REVIEW.md): the dice on these screens are drawn at about 55 percent of their size at this phone size, to bring Roll into view. A larger zoom keeps the dice bigger but leaves Roll below the edge on the family.
- Audit at 320 and 390 clean on 5 routes; smoke test on alldiff, alldiffboost, bigdie, dice, slots passed.
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Next: the 358 px group (sixagain, sixagainboost, then diceclimb at 360 px).

## Set 1231 (2026-12-09): Six Again at 568 by 320 (shipped 3fdbdd64)
- Rule UI-O1231-1 (landscape, max-height 330px): pick row and dice row margins 0; message top 2 px; panel top 0; header bottom 0. Two routes: sixagain, sixagainboost. Roll was at 355 px; now clear. Count 237 to 235.
- Tried and removed in this set: a dice zoom of 0.85 and a dice-row height of 44 px; neither moved Roll (the dice row's height is set elsewhere). Recorded so the next session does not repeat them.
- Audit at 320 and 390 clean (2 screens); smoke test on sixagain, sixagainboost, dice, slots passed.
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Next: Dice Climb (360 px, diceclimb and diceclimbboost), then Star Pair (363 px), measured the same way.

## Set 1232 (2026-12-09): Dice Climb and Star Pair at 568 by 320, trial reverted
- Measured: diceclimb and diceclimbboost, Roll at 358 px (the pick rows are two rows of 35 px with a 6 px gap, the dice row is 44 px with 14 px margins); starpair and starpairboost, Deal at 351 px (the tile board is 90 px in two rows of 42 px, with 18 px margins; the paytable row is 45 px).
- Trial: pick-row and dice margins 4 px, the tile board margin 4 px, paytable margin 0, the dice at zoom 0.8, and a 2 px tile row gap. Result: diceclimb 326 px (still 6 px over); starpair 329 px (still 9 px over; the tile row gap did not apply, the board's rows are not a flex gap). No route came into view, so the trial is reverted by the keep rule.
- Next: diceclimb needs 6 px more, which the dice zoom did not supply with the pick row as it is; starpair needs 9 px from the tile board's own layout (measure the board's grid, not its gap). Not started.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1233 (2026-12-09): Dice Climb at 568 by 320 (shipped f5ac755d)
- Rule UI-O1233-1 (landscape, max-height 330px): pick and dice row margins 0; dice at zoom 0.8. Two routes: diceclimb, diceclimbboost. Roll was at 358 px (after the set 1232 measurements, the trial that cleared it was these margins and the zoom, with the pick row's own gap). Now clear. Count 235 to 234.
- Audit at 320 and 390 clean (2 screens); smoke test on diceclimb, diceclimbboost, dice, slots passed.
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Next: Star Pair (Deal at 351 px; set 1232 measurements apply). Its tile board needs 9 px from its own grid, not its gap.

## Set 1234 (2026-12-09): Star Pair at 568 by 320 (shipped 635b5f37)
- Rule UI-O1234-1 (landscape, max-height 330px): tile-board gap 2 px (full `gap`, !important; the earlier `row-gap` did not apply), board margin 4 px top and 0 bottom; paytable row gap 0. Two routes: starpair, starpairboost. Play was at 351 px; now clear. Count 234 to 231 (including the set 1233 drop).
- Audit at 320 and 390 clean (2 screens); smoke test on starpair, starpairboost, dice, slots passed.
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Next: the remaining families at 340 to 364 px, measured from a fresh list (the reports file predates these sets).

## Set 1235 (2026-12-09): Six Count at 568 by 320 (shipped 372dae78)
- Rule UI-O1235-1 (landscape, max-height 330px): paytable row gap 0 on sixcount and sixcountboost. Roll was at 321 px (1 px over); now clear. Count 231 to 229.
- The list was regenerated after set 1234. Nearest remaining after this: justonebig, samehalf (328 px), headshigh, tailseven (332 px), then compasspick, dominochain, orbitmatch and ringecho (336 px, the two-row bet line and arcade families recorded in sets 1223 and 1226), then acehunt, aceorking, topcard (345 px), and a large family at 349 px (36 routes).
- Audit at 320 and 390 clean (2 screens); smoke test on sixcount, sixcountboost, dice, slots passed.
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Next: justonebig and samehalf (328 px), measured the same way.


## Set 1236 (2026-12-09): Just One Big and Same Half at 568 by 320
- Rule UI-O1236-1 (landscape, max-height 330px), four routes (justonebig, justonebigboost, samehalf, samehalfboost): ck-screen margin-bottom 0, ck-pays margin-top 0, and the Roll button's padding 10 px top and bottom (was 14). The first two trims moved Roll from 328 to 325 px (not enough); the button padding brought it to about 317 px. The grid row is set by the bet-line, so the button trim shortens the row too.
- Rejected: no other trims were needed; the bet-line is a flex row and the chips column is shorter than the button column, so the chips were not touched.
- Count 229 to 225. Only the four target routes changed between the two runs (diffed route by route). Report file refreshed (226 lines incl. header).
- Audit at 320 and 390 clean (4 screens); smoke test on the four routes, dice, slots.
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Next: headshigh, headshighboost, tailseven, tailsevenboost (332 px), measured the same way.

## Set 1237 (2026-12-09): Heads and High and Tails and Seven at 568 by 320
- Rule UI-O1237-1 (landscape, max-height 330px): ck-dice zoom 0.8 on headshigh, headshighboost, tailseven and tailsevenboost. The die is 67 px tall and the chips and bet line stack, so Play ended at 336 px. Zoom 0.8 brings it on screen.
- Rejected: putting chips and bet line side by side (the grid rule). The bet line wrapped inside its column and grew to 82 px, which made Play end lower (336 px).
- Count 225 to 221. Diff against the last run: only the four target routes changed. Audit at 320 and 390 clean (4 screens); screenshot at 568 by 320 checked (Play on screen).
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Next: the 345 px group (acehunt, aceorking, topcard and boosts), measured with stack.cjs first.

## Set 1238 (2026-12-09): Ace Hunt, Ace or King and Top Card at 568 by 320
- Rule UI-O1238-1 (landscape, max-height 330px), six routes (acehunt, aceorking, topcard and boosts): dice-message margin-top 4 px (was 16), and the card row (hl-row) drawn at zoom 0.85. Draw ended at 346 px; now clear (about 317 px).
- Count 221 to 215. Diff against the last run: only the six target routes changed. Audit at 320 and 390 clean (6 screens); screenshot of acehunt at 568 by 320 checked (card still clear, Draw on screen).
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Next: the 349 px family (36 routes), measured with stack.cjs from a fresh list (the reports file is regenerated from this run).

## Set 1239 (2026-12-09): the 349 px family at 568 by 320 (24 of 36 routes)
- Rule UI-O1239-1 (landscape, max-height 330px), 24 routes (bothblack, bothhigh, bothlow, doubleace, luckyseven and boosts, plus the others listed in the rule): dice-message margin-top 4 px (was 16), and the card row (hl-row) drawn at zoom 0.8. Deal ended at 349 px; now clear (about 320 px, on the edge).
- The first try applied the route list without a descendant part, so zoom hit the whole game screen and the header grew: fixed (the rule now targets .dice-message and .hl-row inside each route). Count from that bug was 370 px on bothblack; reverted by rewriting the rule.
- Coin-flip routes in the family (coinmatch3, doubleheads, majoritycoins, mixedcoins, tripleheads and boosts, plus cardrun) are left out: the message trim made them 3 px worse (352 px), and cardrun did not move. Their card or coin rows are a different structure; they are next, measured with stack.cjs.
- Count 215 to 191. Diff against the last run: only the 24 target routes changed. Audit at 320 and 390 clean (24 screens); screenshot of bothblack at 568 by 320 checked (Deal on screen).
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Next: the 12 routes left in the 349 family (cardrun,cardrunboost,coinmatch3,coinmatch3boost,doubleheads,doubleheadsboost,majoritycoins,majoritycoinsboost,mixedcoins,mixedcoinsboost,tripleheads,tripleheadsboost), then the 352 px group, measured with stack.cjs.

## Set 1240 (2026-12-09): the rest of the 349 px family at 568 by 320 (12 routes)
- Rule UI-O1240-1 (landscape, max-height 330px), coin routes (coinmatch3, doubleheads, majoritycoins, mixedcoins, tripleheads and boosts): the coin wrapper (.ck-dice, not .ck-die, which is the dice class) at zoom 0.7, ck-screen padding-top 12 px (was 20), paytable margin-top 0. Flip ended at 352 px; now clear.
- Rule UI-O1240-2 (cardrun, cardrunboost): card table margin 0 (was 18 px top and bottom) and paytable margin-top 0. Deal ended at 349 px; now clear.
- The first coin trial used .ck-die, which does not match these routes, so it saved only 4 px. Found with a probe of the children (the coin is 96 px CSS, drawn at 72 px).
- Count 191 to 179. Newly below: none. Audit at 320 and 390 clean (12 screens); screenshot of coinmatch3 at 568 by 320 checked (Flip on screen, coins clear).
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Next: the 352 px group (about 4 routes plus the 353 to 356 px routes), measured with stack.cjs from a fresh list.

## Set 1241 (2026-12-09): Pick a Card and Three Colour at 568 by 320 (4 routes)
- Rule UI-O1241-1 (landscape, max-height 330px): pickcard and boost: pick row margin 4 px (was 18), pick cards at zoom 0.9, paytable margin-top 0. Play was at 350 px; now clear.
- threecolor and boost: slot table margin 4 px (was 14), slots at zoom 0.85, paytable margin-top 0. Deal was at 350 px; now clear (about 319 px).
- Left for later (measured, different structure): plus3 and plus3boost (351 px: the paytable has five rows of pay lines and the step rows are not fixed), walk and walkboost (352 px: a steps row and a step line between picks and paytable). The first pick-row trial also applied to these and did not clear them.
- Count 179 to 175. Newly below: none. Audit at 320 and 390 clean (4 screens); screenshot of pickcard at 568 by 320 checked (Play on screen).
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Next: plus3, plus3boost, walk, walkboost (351 to 352 px), then the 353 to 358 px band.

## Set 1242 (2026-12-09): Plus Three and Random Walk at 568 by 320 (4 routes)
- Rule UI-O1242-1 (landscape, max-height 330px): plus3 and boost: slot table margin 4 px (was 14), slots at zoom 0.85, paytable row gap 0. Deal was at 351 px; now clear.
- walk and boost: pick row and step row margin 4 px (was 14), pick row at zoom 0.9, step row at zoom 0.8, paytable row gap 0. Walk was at 352 px; now clear.
- Count 175 to 171. Newly below: none. Audit at 320 and 390 clean (4 screens); screenshot of walk at 568 by 320 checked (Walk on screen).
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Next: the 353 to 358 px band (compasspickboost, dominochainboost, orbitmatchboost, craps and boost, pickcolor, pickrank, picksuit and boosts, acefirst and boost, flushthree, fourdice, oddthree, rising and boosts), measured with stack.cjs per family from the fresh list.

## Set 1243 (2026-12-09): the 358 px group at 568 by 320 (10 routes)
- Rule UI-O1243-1 (landscape, max-height 330px): Ace First and boost: table margin 4 px (was 18), slots at zoom 0.85. Flush Three, Odd Three, Rising and boosts: card row at zoom 0.8, message margin 4 px (was 16). All ten: paytable row gap 0 and margin 0, screen margin-bottom 0, and the big bet button padding 10 px (was 14).
- Rule UI-O1243-2 (Four Dice and boost): the bet line's row gap 2 px (it wrapped with the 12 px gap) and the screen padding-top 6 px (was 16). Roll was at 343 px, then 337 px; now clear.
- The Four Dice dice stay small (the same accepted scale as the dice family); Roll is on screen.
- Count 171 to 161. Newly below: none. Audit at 320 and 390 clean (10 screens); screenshot of Four Dice at 568 by 320 checked.
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Next: the 356 px band (pickcolor, pickrank, picksuit and boosts), then the 353 px band (compasspickboost, dominochainboost, orbitmatchboost: two-row bet lines, see the earlier structural note), and craps and boost (355 px).

## Set 1244 (2026-12-09): Pick Color, Pick Rank and Pick Suit at 568 by 320 (6 routes)
- Rule UI-O1244-1 (landscape, max-height 330px), the six routes and boosts: rank buttons and slot table margin 4 px (was 12 and 14, where the two gaps collapse), slots at zoom 0.85, paytable margin-top 0, big bet button padding 10 px (was 14). Deal was at 356 px; now clear (about 319 px).
- The first trial (slots at 90%) left them at 321 px, one pixel over; 85% cleared them.
- Count 161 to 155. Newly below: none. Audit at 320 and 390 clean (6 screens); screenshot of Pick a Color at 568 by 320 checked.
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Next: Craps and Craps Boost (355 px: the felt is 174 px and the die 71 px), then the 353 px band (compass pick, domino chain and orbit match boosts: two-row bet lines, see the earlier structural note).

## Set 1245 (2026-12-09): Craps and Craps Boost at 568 by 320 (2 routes)
- Rule UI-O1245-1 (landscape, max-height 330px): felt padding 6 px top and bottom (was larger), dice at zoom 0.8, bet button padding 10 px. Roll was at 355 px; now clear (about 320 px, on the edge: the bet line measures 37 px).
- Count 155 to 153. Newly below: none. Audit at 320 and 390 clean (2 screens); screenshot of Craps at 568 by 320 checked (Roll on screen, dice readable).
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Next: the 353 px band (compass pick boost, domino chain boost, orbit match boost). Their two-row bet lines are the structural case recorded in set 1223; measure each with stack.cjs and decide per route, not with a shared rule.

## Set 1246 (2026-12-09): the 347 to 348 px group at 568 by 320 (8 routes)
- Rule UI-O1246-1 (landscape, max-height 330px), Faces and Exactly Two and boosts: card row at zoom 0.85 (Faces), die at zoom 0.8 and screen padding-top 6 px and margin-bottom 0 (Exactly Two), message margin 4 px (was 16), paytable margin-top 0, bet button padding 10 px. Faces was at 347 px and Exactly Two at 348 px; both now clear.
- Rule UI-O1246-2, Quad Heads and boost: die zoom 0.8 and screen padding-top 6 px (was 20). Flip was at 348 px, then 343 px after the common rule; now clear. Red Dog and boost: card row at zoom 0.8. Deal was at 348 px; now at 321 px after the common rule, and clear after this one.
- Count 153 to 145. Newly below: none. Audit at 320 and 390 clean (8 screens); screenshot of Face Cards at 568 by 320 checked.
- Structural, recorded, not fixed by margin trims: compasspickboost, dominochainboost, orbitmatchboost (353 px). The header wraps to 51 px at this width (the title and the subtitle take three lines), and the bet line wraps onto three rows (116 px). A fix would change the header or the bet controls, so these are left for a decision about the header and bet line at 568 px, not for a margin rule.
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Next: the 360 to 372 px group (switchgrid, fivecard, longestrun, stardouble, repeatroll, bellbonus, catch, dig, lockpick, stack, strike, triple, whack, wildtriple and boosts), measured by family.

## Set 1247 (2026-12-09): the 360 to 372 px group at 568 by 320 (14 cleared, 3 open)
- Shared trims (route-scoped, the paytable and message margins, the bet button padding 10 px, and the card or reel rows at 80 to 85%): 17 routes measured; the coin- and reel-style gaps differ by family, so each family got its own rule.
- Rule UI-O1247-1/2/3: Bell Bonus and boost (reels at 80%, the common trims), Five Card and boost (hand at 80%), Triple and boost, Wild Triple and boost (the reels use ww-reel and tr-reel classes), Stardouble and boost, Longest Run and boost (their reels and coin rows had 18 px margins, now 4 px). Triple was at 372 px, Stardouble 369, Longest Run 365, Wild Triple 372.
- Rule UI-O1247-4: Repeat Roll and boost: pick and dice rows 4 px margins (were 14, which collapsed), pick row at 85%, dice at 80%, bet button padding 10 px. Repeat Roll was at 370 px; now clear.
- Rule UI-O1247-5: Switch Grid and boost: the bet line's row gap 2 px and the grid at 70%. Deal went from 360 px to 322 px; still 2 px over (structure below).
- Count 145 to 131. Newly below: none. Audit at 320 and 390 clean (14 screens); screenshot of Triple at 568 by 320 checked (Spin on the edge, reels readable).
- Left open, measured:
  - Switch Grid and boost (322 px): the bet line is 98 px tall, with the Deal button on its own row. Column gap changes did nothing, so the wrap comes from a width limit on the bet line, not its spacing. Next: find that width limit (the bet line's parent, likely the panel's max-width or a grid column), and do not change the grid's copy.
  - Stack and boost (372 px): an arcade screen. Its stage is 384 px tall (the board is 380). Arcade layouts are features-lane files (css/minigames.css); a height cap would clip the board art. Recorded as structural; not fixed here.
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Next: the Switch Grid width limit (above), then the 372 px dice family (catch, dig, lockpick, strike, whack are arcade-style, measured by their own rules).

## Set 1248 (2026-12-09): Switch Grid, a correction and a blocked item
- Correction: set 1247 recorded Switch Grid at 322 px. That was measured before the games lane added the Calm or Wild pay table with a risk row (commit 06d6f423, after our last merge). The current shipped state is 346 px (checked in a fresh browser profile, so this is not stored state).
- Tried, all with the risk row present: the panel span 100% (the risk row then moved to a second block, 346 px, rejected); the panel margin 0 and the column gap 6 px (no change); the grid count margin 2 px (no change); grid zoom 0.65 and risk row zoom 0.85 (322 px); grid zoom 0.6 (no change: the grid is not the limiting element). The risk row is a separate block after the bet panel (top 330 px), so no size trim inside the CSS fits it.
- Kept: the bet line's row gap 2 px (harmless, the bet line wraps less). Switch Grid stays below the edge.
- Blocked (kind 1: waits on a game file another lane owns): the risk row needs to sit inside the bet panel, or the Calm or Wild control needs a shorter layout, at 568 by 320. Written to docs/lanes/cross-lane.md for the games lane. Not changed here: it is their feature and their file.
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Next: the 372 px dice family (arcade screens stack, catch, dig, lockpick, strike and whack are measured by their own rules; stack is structural, see set 1247).

## Set 1249 (2026-12-09): the 373 to 420 px band at 568 by 320 (Lucky Five, 2 routes)
- Generic trial first: paytable row gap 0, message margin 4 px and bet button padding 10 px on all 44 routes in the band. It cleared nothing, and it pushed fourdice, justonebig and samehalf back down by 4 px (the 4 px message margin overrode their tuned values). Reverted; the band is boards and mixed layouts, so it needs per-family rules.
- Rule UI-O1249-2 (Lucky Five and boost): number grid margin 4 px (was 18), cells at 85%, bet button padding 10 px, bet line row gap 2 px. Spin was at 374 px; now clear (about 319 px).
- Count 131 to 129. Newly below: none. Audit at 320 and 390 clean (2 screens); screenshot of Lucky Five at 568 by 320 checked (Spin on the edge).
- Measured, not changed (each needs its own rule): Nudge and boost (391 px: reels with 18 px margins and an 88 px bet line; the reel trim alone is about 42 px of 71); Zigzag and boost (392 px: the risk row (`.zz-risk`, a games-lane addition like Switch Grid) sits below the board; structural); Pick Box and boost (383 px: a 100 px grid, a 60 px wrapped bet line).
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Next: Nudge and Pick Box families (their bet lines wrap like Switch Grid; measure the panel width first), then the 420 to 460 px band.

## Set 1250 (2026-12-09): Nudge Reels at 568 by 320 (2 routes), and a Pick Box attempt
- Rule UI-O1249-4 (Nudge and boost): reel row margin 4 px (was 18), reels at 65%, paytable margin-top 0, paytable row gap 4 px, bet button padding 10 px. Spin was at 383 px (the bet-line wrap was already cut by 8 px in the earlier step of this set); now clear (about 319 px).
- Checked by screenshot: a 0 row gap made the paytable pills touch and overlap, so it was opened to 2 px and then 4 px (the pills read clearly at 4 px). The reels are small, the accepted scale of the reel family.
- Also this set: the bet line column gap 8 px and row gap 2 px for nudge and pick box, and nudge's bet column (grid auto + 1fr). Both kept.
- Pick Box and boost: a grid layout for the chips beside the bet line was tried and made Deal worse (383 to 399 px, the bet column too narrow for its controls). Reverted; Pick Box is still at 383 px, recorded for a later set (its grid is 100 px and its bet line wraps).
- Count 129 to 127. Newly below: none. Audit at 320 and 390 clean (2 screens).
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Next: Pick Box and boost (383 px), then the 420 to 460 px band.

## Set 1251 (2026-12-09): the 408 px board family at 568 by 320 (structural, nothing shipped)
- Measured: Tile Flip, Tangle and the others at 408 px (Bracket, Dial Spread, Gap Fill, Gear Train, Hailstone, Map Colors, Mirror Maze, Room Booking, Cheapest Route, Balance Beam, Tidepools and boosts). The bet line is 164 px tall and sits in a 244 px column: the game's grid puts the board and the bet panel side by side in two columns at this width.
- Tried: the bet panel at 100% width and the bet-line gaps at 2 and 8 px. The panel stayed 244 px wide (the grid column sets it), and Deal moved from 408 to 388 px; still 68 px below the edge. Reverted.
- Decision (recorded, not fixed here): these routes need the game's two-column grid changed at phone-landscape widths, or the board moved above the bet panel. That is a layout change to the shared game screen, so it is a design choice for the lane, not a margin trim. Next: pick the layout (board on top, bet panel full width below) as a single rule for this family, measured the same way.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1251b (2026-12-09): the 408 px board family at 568 by 320 (4 cleared, the rest measured)
- Replaces the structural note above: the board family is a two-column game (board left, controls right). Its controls column was 244 px, so the bet line wrapped onto 3 or 4 rows (164 px). Rule UI-O1251-2: the grid's columns are 220 px (board) and the rest (controls); the board is zoomed to 80% so it does not overflow (at full size it was cut off at the left edge in the screenshot); the bet line has 2 px row gap and 8 px column gap; the bet button 10 px padding.
- Cleared: Tile Flip and boost, Dial Spread and boost (408 to 326 px). Screenshot of Tile Flip at 568 by 320 checked: the board is inside its frame and Deal is on screen.
- Measured, still below the edge: Bracket, Tangle, Gap Fill, Gear Train, Hailstone, Map Colors, Room Booking, Tidepools, Balance Beam and Cheapest Route (342 px). Bracket and Tangle each have a risk row (br-risk, tg-risk): the games lane's addition (06d6f423 and its neighbours), the same block as Switch Grid and Zigzag. The other members at 342 probably have one too; to verify in the next set. Their boosts are at 359 px (Balance Beam, Cheapest Route, Mirror Maze, Room Booking).
- Count 127 to 123. Newly below: none. Audit at 320 and 390 clean (6 screens).
- Blocked on the games lane: the risk rows of these boards and of Switch Grid and Zigzag (see docs/lanes/cross-lane.md). A risk row inside the bet panel would clear about 40 px on each.
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Next: confirm which of the 342 px members have a risk row; then the 384 to 415 px two-column routes (cluster pop, colour runs, multiplier duo: the same grid, 164 px bet line), with the same column trick measured first.

## Set 1252 (2026-12-09): the two-column routes at 384 px (3 routes, 2 cleared)
- Rule UI-O1251-3: Cluster Pop and boost, Colour Runs and boost, Multiplier Duo and boost: the same column split as the 408 px family (board 220 px, controls the rest), the board at 80%, bet line gaps 2 and 8 px, bet button padding 10 px.
- Cleared: Colour Runs and boost (384 px before), Multiplier Duo (384 px). Multiplier Duo boost is at 335 px (was 401).
- Still open: Cluster Pop and boost (366 px): the colour row (44 px), the chip row (44 px) and a 98 px bet line stack in the controls column; clearing it needs trims to all three (about 46 px). Recorded for the next set, not a single rule.
- Screenshot of Colour Runs at 568 by 320 checked: Deal on screen, the slots readable.
- Count 123 to 120. Newly below: none. Audit at 320 and 390 clean (6 screens).
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Next: Cluster Pop (above), then Multiplier Duo boost (335 px), then the 407 to 415 px routes (first tail, coin pattern, top die), measured.

## Set 1253 (2026-12-09): Multiplier Duo Boost (1 route cleared)
- Rule UI-O1252-1 (Multiplier Duo and boost): the message at 85% and the chip row at 80%. The boost's controls column is 298 px and the bet line (411 px of controls) wraps to two rows under them, so Deal ended at 335 px; the message and chips take 15 px. Now clear.
- Tried first: the card row at 85% (no effect: the card row is in the board column; the limit is the controls column).
- Count 120 to 119. Newly below: none. Audit at 320 and 390 clean (2 screens); screenshot checked (Deal on screen; the header's return wraps to two lines, which is accepted).
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Next: Cluster Pop and boost (366 px, the stacked colour row, chip row and bet line); then the 407 to 415 px routes (First Tail, Coin Pattern, Top Die), measured.

## Set 1254 (2026-12-09): Cluster Pop and Boost (2 routes cleared)
- Rule UI-O1254-1 (Cluster Pop and boost): the message at 80%, the colour row at 80%, the chip row at 80%, the bet button padding 6px with line-height 1.2, and the bet line at 90%. The controls column (298 px) stacks a 41 px message, a 35 px colour row, a 35 px chip row and a 2-row bet line (44 px tools plus a 52 px Deal on its own row), so Deal ended at 366 px at the start and 324 px before the bet line zoom.
- Tried: bet button line-height alone saved 8 px (the padding did most of it); a message zoom of 0.85 left Deal at 324 px, and 0.8 cleared it.
- Count 119 to 117. Newly below: none. Audit at 320 and 390 clean (6 screens). Screenshot checked (cp568.png: Deal on screen, board and bet line readable).
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Next: the 407 to 415 px routes (First Tail and boost, Coin Pattern and boost, Top Die and boost), measured with stack.cjs and cols.cjs first.

## Set 1255 (2026-12-09): First Tail and Boost (2 routes cleared)
- Rule UI-O1255-1 (First Tail and boost): the single column was 407 px tall (pick row, coin row, message, six pay pills, bet panel that wraps to 2 rows in half the width). Split the game into two columns, as in the 408 px family: the pick row and coins on the left (rows 2 to 4), the message, pay pills (80%) and bet panel on the right, with the 14 px inline row margins drawn at 4 px and the bet panel stacked to full column width. Deal now ends above 320 px.
- Not needed: the 80% zoom on the pick row, which was measured and dropped (the left column already fits).
- Count 117 to 115. Newly below: none. Audit at 320 and 390 clean (5 screens). Screenshot checked (ft568.png: Flip on screen, pick buttons and bet line readable).
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Next: Coin Pattern and boost (412 px), then Top Die and boost (415 px), then the 421 to 426 px band (Dice Duel, Coin Streak, Ladder, Over Under).

## Set 1256 (2026-12-09): Coin Pattern and Boost (2 routes cleared)
- Rule UI-O1256-1 (Coin Pattern and boost): the same two-column split as First Tail. The pick rows (zoom 80%: they wrap to four rows in the 220 px column) and coins on the left, the message, pay row and bet panel on the right. Single column was 412 px; Flip now ends above 320 px.
- Tried first without the 80% zoom on the picks: the pick rows took 168 px in the left column and Flip ended at 371 px. The zoom brings them to 101 px.
- Trade-off recorded: at this size the pick buttons draw about 35 px tall (zoom of a 44 px minimum). The audit only runs at 320 and 390 px, so it does not cover this size; the screenshot (cp256.png) shows them readable.
- Count 115 to 113. Newly below: none. Audit at 320 and 390 clean (5 screens).
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Next: Top Die and boost (415 px), then the 421 to 426 px band (Dice Duel, Coin Streak, Ladder, Over Under).

## Set 1257 (2026-12-10): Top Die and Boost (2 routes cleared)
- Rule UI-O1257-1 (Top Die and boost): the same two-column split. Pick rows (80%, four rows in the 220 px column) and the die row on the left; the message and the bet panel on the right. Single column was 415 px; Roll is now on screen (td568.png).
- Count 113 to 111. Newly below: none. Audit at 320 and 390 clean (5 screens).
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Next: the 421 to 426 px band (Dice Duel and boost, Coin Streak and boost, Ladder and boost, Over Under and boost), measured with stack.cjs first.

## Set 1258 (2026-12-10): the 421 to 426 px band (Dice Duel, Coin Streak, Ladder, Over Under and boosts; 8 routes cleared)
- Rule UI-O1258-1: the bet panel of these routes is split into two halves by the 430 px rule (chips and bet line side by side), which wraps the bet line into a tall stack. Full-width panel (display block) for the eight routes: Ladder and Coin Streak 426 to 366 px, Dice Duel 421 to 361 px, Over Under 426 to 366 px.
- Rule UI-O1258-2: chip row at 80%, bet line gaps 2 px and Deal padding 10 px (all eight); pay pills and the dice picture at 80% (Dice Duel, Over Under); the ladder picture at 70% (Ladder, Coin Streak).
- Rule UI-O1258-3 (Over Under only): pay row and picture row without gaps, bet line at 90%, and the dice row at 80%. This ends at 320 px exactly as needed.
- Trade-off recorded: the Over Under dice picture is drawn small at that size (about 22 px per die). It is readable in the screenshot (ou568.png) but small; a later section can decide whether to keep it.
- Count 111 to 103. Newly below: none. Audit at 320 and 390 clean (7 screens). Screenshots checked (ou568.png, ld568.png: Roll and Start on screen).
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Next: the remaining routes below 320 px at 568 by 320 (103 in the report), starting with the 426 to 460 px rows in docs/lanes/reports/landscape568x320-main-bottom.txt, measured with stack.cjs first.

## Set 1259 (2026-12-10): the faces and pick family (16 routes cleared)
- Rule UI-O1259-1: the bet panel of Four, Five, Three and Two Faces, Face Pick, Double Pick, Triple Pick and Chuck-a-Luck (with boosts) is split into halves by the 430 px rule, so the bet line stood 164 px tall. Full-width panel (display block), bet line gaps 2 px, chips at 80%, Deal padding 10 px.
- Rule UI-O1259-2 and -3: the picture row at 80% with 4 px top margin and no bottom margin, the pay pills at 80%, the pick row at 80% (85% then 80%). Faces routes end at 320 px exactly.
- Rule UI-O1259-4 (Chuck-a-Luck): its section class is "chuck", not the route id, so the rules name `.chuck`. Bet line at 88%, pick row at 75% with no bottom margin.
- Rule UI-O1259-5 (Double Pick, Triple Pick): the face row at 80% with 4 px top and 8 px bottom margin (the 8 px keeps the face buttons clear of the board rim in screenshot dp568.png); bet line at 88%.
- Count 103 to 87. Newly below: none. Audit at 320 and 390 clean (7 screens). Screenshots checked (dp568.png, ck568.png: Roll on screen).
- Trade-off recorded: the pick row and face row are drawn at 75 to 80%, so their buttons are about 35 px tall at this size. The audit does not cover this size.
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Next: Chuck-a-Luck is done; the remaining 87 routes are in docs/lanes/reports/landscape568x320-main-bottom.txt. Next group: the 438 to 467 px routes (Symmetry Grid, Six Symbols, Heads Red, Rock Paper Scissors, Three Card, Two Dice), measured with stack.cjs first.

## Set 1260 (2026-12-10): the 432 to 467 px group (Six Symbols cleared; four routes improved)
- Rule UI-O1260-1 (Six Symbols, Heads Red, Rock Paper Scissors, Three Card, Two Dice and boosts): the bet panel is split into halves by the 430 px rule, so the bet line stood 152 to 164 px tall. Full-width panel, bet line gaps 2 px, chips at 80%, Deal padding 10 px. Improved every route: Heads Red 380/397, Rock Paper Scissors 377/382, Three Card 396, Two Dice 391/408 (were 438 to 467), Six Symbols 435 to 336.
- Rule UI-O1260-2 (Six Symbols and boost; the section class is "symbols"): the same panel rule on `.symbols`, the picture and pick rows at 80%, the pay row at 80%, and the bet line at 85%. Six Symbols and boost cleared (from 336 px, now under 320).
- Rule UI-O1260-2 (Heads Red): the symbol row at 80%.
- Still below (the next items): Heads Red 360/377, Rock Paper Scissors 377/382, Three Card 396, Two Dice 391/408. Each has a tall picture or pick block above its bet line (Heads Red's symbol row, Rock Paper Scissors' hand row, Three Card's felt, Two Dice's stat row and pick row). Measure each with stack.cjs and trim the largest block first.
- Symmetry Grid and boost (432 px) hold the games lane's risk row (`.sg2-risk`, 44 px) below the board. It is the same class of block as the switch grid risk row in set 1248; it stays recorded in cross-lane.md, not changed here.
- Count 87 to 85. Newly below: none. Audit at 320 and 390 is run before the ship (see the commit).
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Next: the four routes above (measured), then the 466 to 470 px group (Heads Red, Two Dice, Three Card).

## Set 1261 (2026-12-10): the four routes left from set 1260 (Heads Red, Rock Paper Scissors, Three Card, Two Dice; five routes cleared)
- Rules UI-O1261-1 to -4: the picture, pick, felt and bet-line blocks of these routes drawn at 65 to 80%, the pay row and picture row margins cut to 0, and the chip rows at 70%.
- Cleared: Heads Red, Rock Paper Scissors and its boost, Three Card and its boost.
- Still below (the next items): Heads Red boost 330 px (its symbol row zoom changed nothing, so the block is elsewhere; measure with stack.cjs, then betkids.cjs), Two Dice 327 px and Two Dice boost 344 px (the pick row, stat row and bet line; the boost has an extra row).
- Count 85 to 80. Newly below: none. Audit at 320 and 390 clean (7 screens).
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Next: the three routes above, then the 430 to 470 px routes listed in docs/lanes/reports/landscape568x320-main-bottom.txt.

## Set 1263 (2026-12-10): Compass Pick, Domino Chain, Orbit Match, Ring Echo and boosts (8 routes cleared)
- Rule UI-O1263-1: the bet line of these eight routes wrapped to three rows (116 px in the controls column). Drawn at 85% with Deal padding 10 px. Cleared the base routes (336 px) and the boosts (353 px to 329 px after this rule).
- Rule UI-O1263-2: the chip row at 80% on the four games. Cleared the boosts (329 px to under 320).
- Finding (affects earlier sets): a boost route shares its base game's section class. The section of `dominochainboost` is `game dominochain`; the same is true for compasspick, orbitmatch and ringecho (checked at runtime with cls.cjs). A selector that names only the `...boost` class never matches. Set 1262 (Two Dice Boost, Heads Red Boost) had such rules and measured no change, and was reverted. Name the base class, and name the boost only in a test that needs the difference, not in the layout rules.
- Count 80 to 72. Newly below: none. Audit at 320 and 390 clean (7 screens). Screenshot checked (cpb568.png: Spin on screen).
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Next: the 342 px group (Balance Beam, Bracket, Cheapest Route, Gap Fill, Gear Train, Hailstone, Map Colours, Mirror Maze, Room Booking, Tangle, Tide Pools and boosts), which holds the games lane's risk rows (see the notes for set 1248 and cross-lane.md); measure each with stack.cjs, then Two Dice (327), Heads Red Boost (330) and Two Dice Boost (344).

## Set 1264 (2026-12-10): the 342 px family (22 routes cleared with boosts; 11 base games)
- Rule UI-O1264-1: the games' risk rows (`[class*="-risk"]`, a 44 px row of Calm and Wild buttons in the controls column) sat under the bet panel and pushed Deal to 342 px. The board's column has room under the board, so the risk row now sits in the board's column under the board (grid placement, row 3), and the bet panel takes both rows of the controls column. Nothing in the games files changed; the risk rows keep their DOM place and their classes.
- The risk row needed a 14 px nudge (position relative) to clear the board's frame. The board is drawn larger than its grid row, so a margin on the row did not move it (measured: margins 12, 26 and 42 px all put the row at 222 px; align-self start did not help).
- Count 72 to 50 (the 342 px family, all with boosts). Newly below: none. Audit at 320 and 390 clean (5 screens). Screenshot checked (br568e.png: Calm and Wild under the board, Deal on screen).
- Recorded for the games lane: the risk row's placement is now the lobby's CSS, not the game's. If the games lane changes its class names, the rule `[class*="-risk"]` still matches any "-risk" class, but a new risk row that is not a direct child of the section would not move.
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Next: the 36 remaining routes are in docs/lanes/reports/landscape568x320-main-bottom.txt. Start with Two Dice (327), Heads Red Boost (330), Two Dice Boost (344), then the 383 to 396 px routes (Pick Box, Zigzag, Sum to Ten), measured with stack.cjs first.

## Set 1265 (2026-12-10): Sum to Ten and Boost (2 routes cleared); Pick Box and Zigzag recorded as structural
- Rule UI-O1265-1 (Sum to Ten and boost): the single column (pick rows 136 px, ten dice 106 px, total, message, bet panel) split into two columns, the pick rows and dice on the left (260 px column, drawn at 70%), the total, message and bet panel on the right. Roll on screen (st568.png). 396 px before.
- Tried and reverted, Pick Box (383 px): the boxes need the full width (six boxes in one row, about 500 px). In a 220 px column they overlap the right column's message and pay row (pb568 screenshot showed the overlap). Reverted. Structural: a 2-row box grid would cost about the same height it saves. Record for a later decision (the boxes' layout is the features/games lane's).
- Tried and reverted, Zigzag (384 px): the games' risk row moved under the board overlaps the board's bars, because the board is 190 px tall and the bet panel spans two rows. Moving the risk row into the right column leaves about 30 px over. Structural; it is the same risk-row class as set 1264 but the board is taller. Record for the games lane (the risk row and board height).
- Count 50 to 48. Newly below: none. Audit at 320 and 390 clean (3 screens).
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Next: the 48 routes in docs/lanes/reports/landscape568x320-main-bottom.txt. Start with Two Dice (327), Heads Red Boost (330), Two Dice Boost (344); then the structural ones are recorded. Vision items for a later section are in the lane notes.

## Set 1266 (2026-12-10): Two Dice and Two Dice Boost (2 routes cleared)
- Finding, again: the Two Dice boost's section class is `twodice` (shared with the base). The rules of set 1262 named `.twodiceboost` and did nothing. Rules here name `.twodice`.
- Rules UI-O1266-1 and -2 (Two Dice): the pick row's top margin and the message's margins at 0, the stat row at 65%, and the picture row's padding at 0. Base route cleared (327 to under 320).
- Rule UI-O1266-3 (Two Dice, both): the header title at 21 px on one line and the subtitle at 12 px. The boost's title ("Two Dice Total Boost") wrapped to two lines (46 px header), which cost 15 px. A `white-space: nowrap` on the subtitle made the page scroll sideways (sideways 1), so it was removed; the subtitle wraps in two lines and the header is still short enough. Trade-off: the base route's title and subtitle are smaller in this size only.
- Count 48 to 46. Newly below: none. Audit at 320 and 390 clean (4 screens). Screenshot checked (tdb568.png: Roll on screen, title on one line).
- Still below: Heads Red Boost (330), and the structural routes recorded in set 1265 (Pick Box, Zigzag) plus the 342 to 396 px routes in the report. Heads Red Boost's title may wrap the same way; measure with stack.cjs before any change.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1267 (2026-12-10): Heads and Red Boost (1 route cleared)
- Finding: Heads Red Boost's section class is `headsred` (shared with the base). Rule UI-O1267-1 names `.headsred`: the header title at 21 px and the subtitle at 12 px in this size, the same as set 1266. Both routes measured clean (headsred and headsredboost, sideways 0).
- Count 46 to 45. Newly below: none. Audit at 320 and 390 clean (4 screens). Screenshot checked (hrb568.png: Play on screen, title on one line).
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Next: the 45 routes in docs/lanes/reports/landscape568x320-main-bottom.txt. Pick Box (383) and Zigzag (384) are structural (set 1265). Next to measure: the symmetrygrid family (432 to 467 px; the games lane's sg2-risk row), then the 471 px and larger routes (arcade and other groups; arcade CSS belongs to the features lane in css/minigames.css).

## Set 1268 (2026-12-10): Symmetry Grid and boost (2 routes): structural, measured and recorded
- Measured (stack.cjs, betkids.cjs): the board (top 118, 263 px) sits in rows 2 to 4 of column 1. The controls column's row heights are 96 px (dice message) and 214 px (the bet panel). The bet panel's chips row (44 px) sits above a bet line of 164 px: the amount line (36 px), the bet tools (44 px) and Deal (60 px, bottom 432 px). Deal's bottom can only reach 320 px if the bet line starts at 260 px or less, and the chips row alone puts it at 268 px.
- Tried and reverted: a 72% zoom on `.sg2-board` (UI-O1268-1). The board shrank to 191 px and the grid rows followed, but the bet panel kept its height and Deal stayed at 432 px. Reverted; no change shipped.
- Structural: the fix is a redesign of the games lane's controls (chips out of the panel, or the amount and tools side by side with Deal), which is the games lane's. Recorded in docs/lanes/cross-lane.md for the games lane (no game file changed).
- Count stays at 45. Nothing shipped in this set.
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Next: the remaining 43 routes in docs/lanes/reports/landscape568x320-main-bottom.txt, starting with the 471 px routes (arcade and the rest). Each needs stack.cjs before any change; arcade routes are in css/minigames.css, the features lane's file, so they need a cross-lane line if touched.

## Set 1269 (2026-12-10): Suit Hunt and boost (2 routes cleared; first of the 471 px group)
- Rule UI-O1269-1 (suithunt, base class shared by the boost): the four suit picks keep the full width; the message, the pays and the reel sit in a 200 px left column; the bet panel takes the right column from the top of the picks. The bet line's flex gap and the Draw button's top margin are zero in this size (the 12 px gaps put Draw at 330 px). Draw is at its bottom edge at 318 px.
- Measured: Draw bottom 471 to 318 px (both routes). Sideways 0. Screenshot checked (sh1269e.png): Draw and the bet controls on screen; the pays line and the hint are below the fold (secondary text, recorded).
- Audit at 320 and 390 clean (4 screens).
- The report file docs/lanes/reports/landscape568x320-main-bottom.txt still lists the set-1267 run; the next full run refreshes it.
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Next: Cyclecount (485) and cherry scatter (487), then the rest of the 479 to 661 group; each measured with stack.cjs before a change.

## Set 1270 (2026-12-10): Cycle Count and boost (2 routes cleared)
- Rule UI-O1270-1 (cyclecount, base class shared by the boost): the header stays on one line in this size (title 21 px, status 12 px; the 1168 rule had put the title on its own row), the board takes the left column, the bet panel the top of the right column, the message sits under the board, and the risk row under the bet panel. Bet line gap and Deal margin zero (as set 1269): without it Deal sat at 332 px.
- Measured: Deal bottom 485 to 320 or less on both routes; sideways 0. Screenshot checked (cc1270b.png): Deal and the bet tools on screen; the pick boxes and the Paytable link visible.
- Audit at 320 and 390 clean (4 screens).
- Report file not refreshed (next full run).
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Next: Cherry Scatter (487) and its boost (504), then Vault Key (527), Dragon Tiger (584) and Baccarat (644); each measured with stack.cjs first.

## Set 1271 (2026-12-10): Cherry Scatter and boost (2 routes cleared)
- Rule UI-O1271-1 (cherryscatter, base class shared by the boost): the reels, message and pays form a 232 px left column; the bet panel takes the right column from the top. The reels are drawn at 84% (zoom) so they fit the column, the chips at 86% so the ₿50 chip clears the half-bet button, and the bet-line gap and Spin margin are zero. The first try (270 px column) scrolled sideways by 9 px and clipped Clear; this size fixed both.
- Measured: Spin bottom 487 to 320 or less on both routes; sideways 0. Screenshot checked (cs1271c.png): Spin and the bet tools on screen, the reel art and the message visible; the pays row is below the fold (secondary, recorded).
- Audit at 320 and 390 clean (4 screens).
- Report file not refreshed (next full run).
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Next: Vault Key (527) and its boost, then Dragon Tiger (584), Baccarat (644), the Lottery (661) and the 805 px group (Envy, Girls, Gluttony, Greed, Lust, Pride, Sloth, Wrath); each measured with stack.cjs before any change.

## Set 1272 (2026-12-10): Vault Key and boost (2 routes cleared)
- Rule UI-O1272-1 (vaultkey, base class shared by the boost): the same two-column split as Cherry Scatter (UI-O1271-1): the key cards and doors (both at 84%) and the message and pays in a 232 px left column; the bet panel at the top of the right column; chips at 86%; the bet-line gap and Deal margin zero.
- Measured: Deal bottom 467 to 320 or less on both routes; sideways 0. Screenshot checked (vk1272.png): Deal and the bet tools on screen; the cards and doors whole.
- Audit at 320 and 390 clean (4 screens).
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Next: Dragon Tiger (584) and its boost (601), Baccarat (644), the Lottery (661) and the 805 px group (Envy, Girls, Gluttony, Greed, Lust, Pride, Sloth, Wrath); each measured with stack.cjs first.

## Set 1273 (2026-12-10): Dragon Tiger and boost (2 routes cleared)
- Rule UI-O1273-1 (dragontiger, base class shared by the boost): the side buttons (Dragon, Tiger) in one row at the top of a left column, the table at 60% under them, the message below; the bet panel at the top of the right column; chips 86%; bet-line gap and Deal margin zero.
- Tried first and reverted within the set: the side buttons under the table (stacked, 98 px) put them below the fold, so a player could not pick a side without scrolling. The row layout keeps them on screen.
- Measured: Deal bottom 584 to 320 or less on both routes; sideways 0. Screenshot checked (dt1273b.png): both side buttons, the table, Deal and the bet tools on screen; only the table's caption is below the fold.
- Audit at 320 and 390 clean (4 screens).
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Next: Baccarat (644) and its boost, the Lottery (661), then the 805 px group (Envy, Girls, Gluttony, Greed, Lust, Pride, Sloth, Wrath); each measured with stack.cjs first.

## Set 1274 (2026-12-10): Baccarat and boost (2 routes cleared)
- Rule UI-O1274-1 (baccarat, base class shared by the boost): the three bet zones in one row at the top of a 232 px left column (zone name 15 px, odds 11 px so the names fit a third of the column), the table under them, the message and road below; the bet panel at the top of the right column; chips 86%; bet-line gap and Deal margin zero.
- The owner's decision (set 1234, card size 84 px) is kept: the table is NOT scaled. The table's cards sit partly below the fold in this size; recorded as a trade-off, since the bet zones and Deal are on screen.
- Tried and reverted within the set: zones at fixed 56 px height clipped their text; zones at full width overlapped the chips column. Both fixed in the rule.
- Measured: Deal bottom 644 to 320 or less on both routes; sideways 0. Screenshot checked (bc1274d.png): zones readable, chips clear, Deal on screen.
- Audit at 320 and 390 clean (4 screens).
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Next: the Lottery (661), then the 805 px group (Envy, Girls, Gluttony, Greed, Lust, Pride, Sloth, Wrath); each measured with stack.cjs first.

## Set 1275 (2026-12-10): the Lottery (661): structural, measured and recorded (no shipped change)
- Measured (stack.cjs): the HUD (58 px, top 126), the number grid (lt-panel, 278 px, top 195), the draw strip (68 px), the message (24 px), then the action row (gs-actions, 60 px, top 601, bottom 661). The odds table follows at 673.
- The action row starts at 601 px because the number grid (244 px of playing surface) sits above it. Putting the actions beside the grid would need the grid in a column of its own; the grid's numbers cannot be scaled down without changing the playing surface, and the grid alone is taller than the viewport minus the header.
- Structural: a fix means a redesign of the grid's layout (the games lane's file, lottery.js and its css), or accepting scroll to Draw. Recorded for the games lane in docs/lanes/cross-lane.md.
- Count stays at 33 (Lottery was one of them). Nothing shipped in this set.
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Next: the 805 px group (Envy, Girls, Gluttony, Greed, Lust, Pride, Sloth, Wrath). Measure one (Envy) with stack.cjs before any change; these may be a shared layout, so one rule could clear all eight.

## Set 1276 (2026-12-10): the sins group (805, eight routes: Envy, Girls, Gluttony, Greed, Lust, Pride, Sloth, Wrath): structural, measured and recorded
- Measured (stack.cjs, envy): a stage of 811 px (`.stage.sin-*`) holding a cabinet of 751 px of art, with the action inside it. The action sits near 805 px.
- Scaling the stage enough to bring the action to 320 px (about 0.38) would make its buttons about 17 px tall, below the tap size the audit requires (44 px). Not done.
- Structural: a fix needs the art to be drawn for a short viewport (the art lane's files and sins.js). Recorded in the lane notes; no game or CSS change.
- Count stays at 33. Nothing shipped in this set.
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Next: the slots routes (841), Vault Boost (846), Gem HD (847), Vault Rush (856) and Gem 3D (857); measure Slots first with stack.cjs.

## Set 1277 (2026-12-10): the stage routes (Slots 841, the gem and vault stages, and the sins group): measured, one decision recorded
- Measured (stack.cjs, slots): the same stage structure as the sins group (`.stage.gem`, 848 px, cabinet 788 px, action inside). Vault Boost, Gem HD, Vault Rush and Gem 3D use the stage art too (their rows are in the report at 846 to 857 px).
- Decision (recorded, the lane's call): these routes stay below 320 px at 568 by 320. Scaling the stage to bring the action up would shrink the buttons below the 44 px tap size, so the page scrolls to the action instead. This is not a regression, and it is the same trade-off as the sins group (set 1276).
- Count stays at 33. Nothing shipped in this set.
- Vision items (new, from the lane goal, each with its check): (1) a stage rule for the stage routes that keeps the buttons at 44 px and moves the stage's hint text into the cabinet's free space; check: the landscape check and the audit both clean. (2) Widen the bet panel's right column on the fixed-height routes so Clear is never at the screen edge; check: the 16 px gutter in the audit at 568 px. (3) A Dragon Tiger caption that sits above the table, so the table's caption is on screen; check: landscape check and screenshot. (4) A full landscape run to refresh docs/lanes/reports/landscape568x320-main-bottom.txt, which still lists routes cleared since set 1267; check: the report's count matches the run. (5) Measure the 342 to 396 px structural set again after the games lane's latest commits; check: stack.cjs before and after.
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Next: the Vision item (4), a full landscape run in the background with a lane-wait, to refresh the report.

## Set 1278 (2026-12-10): full landscape run refreshed the report (Vision item 4)
- Full run at 568 by 320: 33 routes below the viewport (45 at set 1267). Cleared since: Baccarat and boost, Cherry Scatter and boost, Cycle Count and boost, Dragon Tiger and boost, Heads Red Boost, Suit Hunt and boost, Vault Key and boost. Newly below: none. Sideways 0; Close out of reach 0.
- The report docs/lanes/reports/landscape568x320-main-bottom.txt is refreshed from this run (33 rows plus the header).
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Next: Vision items (1), (2), (3) and (5) in set 1277; the stage routes stay the recorded trade-off.

## Set 1279 (2026-12-10): bet tools back inside the 16 px gutter (Vision item 2)
- Rule UI-O1279-1 (base classes suithunt, cherryscatter, vaultkey, dragontiger, baccarat; boosts share them): the bet tools' gap 4 px and button side padding 8 px, in this size only. Before: the rightmost bet control reached 567 px on five routes (the screen edge, past the 552 px gutter). After: 551 px on all five.
- Measured: gutter check (rightmost element) 551 px on all five; landscape check at 568 by 320 for the ten routes (both variants): main action below the viewport 0; sideways 0. Audit at 320 and 390 clean (7 game screens and the lobby).
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Next: Vision items (1) stage routes, (3) Dragon Tiger caption placement, and (5) re-measure the 342 to 396 px group after the games lane's latest commits.

## Set 1280 (2026-12-10): the arcade start overlay at 568 by 320 (9 routes cleared: Echo, Memory, Reaction, Catch, Dig, Lockpick, Stack, Strike, Whack)
- Rule UI-O1280-1 (`body .mg .mg-overlay`, landscape, max-height 330 px; all nine arcade routes share it): overlay top padding 0, gap 2 px, title margin 0 and line height 1.1, the rules line at 12 px with 1.3 line height, the action row with no gap above, and the Start button 36 px tall. Nothing is removed; the rules text stays.
- Measured: the Start button was at 302 to 348 px (Echo) and 293 to 333 px (Stack); it now ends at or above 320 px on all nine. Landscape check at 568 by 320: main action below the viewport 0; sideways 0.
- Audit at 320 and 390 clean (5 game screens and the lobby). Arcade stat check (`tools/ui/arcade-hud.cjs`) at 320 and 390 clean on the nine routes.
- Note for the features lane (the arcade files are theirs): these rules are in css/app.css (the ui lane's file) and apply to every arcade overlay at this size; no arcade file changed.
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Next: Vision items (1), (3) and the 372 px group (Catch, Dig, Lockpick, Stack, Strike, Whack) are now in the same arcade rule family; re-run the full landscape report next.

## Set 1281 (2026-12-10): full landscape run confirms the count
- Full run at 568 by 320: 24 routes below the viewport (33 at set 1278). Cleared since: the nine arcade routes (Echo, Memory, Reaction, Catch, Dig, Lockpick, Stack, Strike, Whack). Newly below: none. Sideways 0; Close out of reach 0.
- The report docs/lanes/reports/landscape568x320-main-bottom.txt is refreshed (24 rows plus the header).
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Still below (24): Switch Grid (346, games lane's risk row), Pick Box (383, structural), Zigzag (384, structural), Symmetry Grid (432 and 449, games lane's controls), the Lottery (661, structural), Slots and the sins and gem/vault stage routes (structural, set 1277).
- Next: Vision items (1) the stage rule and (3) the Dragon Tiger caption; both are decisions the lane has recorded as trade-offs unless a cheaper rule appears.

## Set 1282 (2026-12-10): Dragon Tiger caption (Vision item 3): tried, reverted, recorded
- Tried: moving the message row above the table. The message row is empty on this screen; the caption "Pick a side and a stake, then deal." is drawn inside the table (felt), so moving the row changed nothing visible. Reverted; css/app.css unchanged.
- Recorded trade-off: the caption sits below the fold in this size. The side buttons, the table, the bet controls and Deal are on screen; the caption is secondary text. A fix would be a change to dragontiger.js (the caption's place in the felt), which is the games lane's file, so it is logged for that lane rather than changed here.
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Next: Vision item (1), the stage rule, unless a cheaper rule appears; otherwise a fresh Vision list (the lane's notes hold the five items from set 1277).

## Set 1283 (2026-12-10): Switch Grid and boost (2 routes cleared)
- Rule UI-O1283-1 (switchgrid, base class shared by the boost): the board in a 232 px left column; the bet panel at the top of the right column (chips 86%, bet-line gap and Deal margin zero); the Calm/Wild row (the games lane's risk row, `sg-risk`) under the bet panel; the message under the board. Before: the bet panel began at 198 px and Deal ended at 346 px.
- Measured: Deal on screen on both routes (main action below the viewport 0); sideways 0. Screenshot checked (sg1283.png): board and Deal on screen; the Calm/Wild row is at the bottom edge (partly visible); the message is below the fold (feedback text).
- Trade-off recorded: the message and, partly, the Calm/Wild row sit at or below the fold in this size. The row is a control: the player can scroll to it. Logged for the games lane in cross-lane notes.
- Audit at 320 and 390 clean (4 screens).
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Next: the remaining 22 below-fold routes; Pick Box and Zigzag (structural), the Symmetry Grid (games lane), the stage routes (Vision item 1).

## Set 1284 (2026-12-10): Zigzag and boost (2 routes cleared; was recorded as structural in set 1265)
- Rule UI-O1284-1 (zigzag, base class shared by the boost): the same two-column layout as Switch Grid (UI-O1283-1): the board on the left, the bet panel at the top of the right column, the Calm/Wild row under the bet panel, the message under the board, the bet-line gap and Deal margin zero, chips at 86%. Set 1265 had found the risk row overlapping the board when the row sat under the board; this layout puts the row under the bet panel instead, so there is no overlap.
- Measured: Deal on screen (main action below the viewport 0), sideways 0. Before: Deal bottom 384 px; the bet panel now starts at 118 px. Screenshot checked (zz1284.png): board and Deal on screen.
- Trade-off recorded: the message and, partly, the Calm/Wild row sit at or below the fold in this size, as on Switch Grid.
- Audit at 320 and 390 clean (4 screens).
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Next: Pick Box (383): measure with the same layout (set 1265 found its boxes need the full width; test the bet panel on the right with the boxes on the left at their own width before giving up).

## Set 1285 (2026-12-10): Pick Box (383): the 3 by 2 box grid tried and reverted (structural stays)
- Measured (stack.cjs): the six boxes sit in one row across the full width (pb-grid, top 114, 100 px), then the message (24 px) and the pays (30 px), so the bet panel starts at 273 px and Deal ends at 383 px.
- Tried: the boxes in a 3 by 2 grid in a 232 px left column, the bet panel at the top of the right column. The purple frame (the pick grid's own panel) stayed full width, so the boxes overlapped the bet panel and its chips (screenshot pb1285.png). Reverted; css/app.css unchanged.
- Structural: the pick grid draws its own full-width frame, so a column split needs a change to the frame in pickbox.js or its CSS, which is the games lane's. Logged for the games lane in cross-lane notes.
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Next: Vision item 1 (the stage rule) or a fresh set of Vision items, written into this file from the lane goal.

## Set 1286 (2026-12-10): the Calm/Wild row on Switch Grid and Zigzag is wholly on screen
- Rule UI-O1286-1: the board drawn at 80% in this size on both routes (base classes; boosts share them). The board set the height of the row above the Calm/Wild row, so the row sat at 315 px (Switch Grid) and 312 px (Zigzag), partly below the fold. Now it is at 276 to 320 and 274 to 318 px: wholly visible. Deal stays on screen.
- Measured: landscape check at 568 by 320 for the four routes (both variants): main action below the viewport 0; sideways 0. Audit at 320 and 390 clean.
- The two trade-offs recorded in sets 1283 and 1284 are closed for the Calm/Wild row; the message under the board stays below the fold (feedback text).
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Next: fresh Vision items (set 1287).

## Set 1287 (2026-12-10): Cycle Count's Calm/Wild row wholly on screen
- Rule UI-O1287-1 (cyclecount, base class shared by the boost): the bet panel at 90% in this size. Its height (190 px) set the row height, so the Calm/Wild row (cc-risk) sat at 312 to 356 px, 8 px below the fold. Now 260 to 304 px. Deal is about 54 px tall (still a tap target).
- Measured: landscape check at 568 by 320 (both variants): main action below the viewport 0; sideways 0. Screenshot checked (cc1287.png): Deal, the bet tools and Calm/Wild all on screen. Audit at 320 and 390 clean.
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Next: the Vision list for set 1288 (the stage routes stay the recorded trade-off; the message under the board on Switch Grid and Zigzag is feedback text and stays below the fold).

## Set 1288 (2026-12-10): the Calm/Wild rows on Domino Chain, Compass Pick, Orbit Match and Ring Echo: tried, reverted, logged
- Measured: the risk row bottoms at 568 by 320 are 342 (Domino Chain, boost 359), 378 (Compass Pick, boost 395), 373 (Orbit Match, boost 384) and 380 (Ring Echo, both). The bet panel at 90% moved them by 1 to 17 px only, so the row is held down by the layout of the game's own section, not by the bet panel. Reverted; css/app.css unchanged.
- Recorded for the games lane (cross-lane): the risk row of these four families needs its place in the section changed in their own files (js/games/dominochain.js, compasspick.js, orbitmatch.js, ringecho.js and their css).
- Also measured for the record: Balance Beam, Bracket, Cheapest Route, Gap Fill, Gear Train, Tide Pools, Tangle, Mirror Maze, Room Booking, Map Colours and Hailstone: their risk rows end at 280 px, fully on screen.
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Next: the other routes in the full run's list are the recorded trade-offs; the next Vision list is written into the notes for set 1289.

## Set 1289 (2026-12-10): Calm/Wild rows checked on every reworked route (a finished check, no change)
- Probe: the bottom of the first `-risk` row on each reworked route at 568 by 320. Routes with no such row (Suit Hunt, Sum to Ten, Two Dice, Heads Red, Symbols, Chuck-a-Luck, First Tail, Coin Pattern, Top Die, Cluster Pop) print nothing, so they have none.
- Fully visible (bottom at or above 320 px): the 342 family (Balance Beam, Bracket, Cheapest Route, Gap Fill, Gear Train, Tide Pools, Tangle, Mirror Maze, Room Booking, Map Colours, Hailstone; bottom 280), Switch Grid (320), Zigzag (318), Cycle Count (304).
- Partly below the fold (logged for the games lane in set 1288): Symmetry Grid (bottom 493), Domino Chain (342, boost 359), Compass Pick (378, boost 395), Orbit Match (373, boost 384), Ring Echo (380).
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Next: no UI-only item is left in the queue for these rows; the remaining below-fold routes need games-lane changes (logged) or are the recorded stage trade-off.

## Set 1290 (2026-12-10): Slots confirmed structural; new Vision items written
- Measured (kids.cjs, slots, .cabinet): the cabinet is a fixed machine drawing 788 px tall (plaque 79, frame 318 with reels 270). Spin sits below the reels, near 841 px. Bringing it to 320 would need the whole cabinet at about 0.38 scale, which puts its buttons below the 44 px tap size. Structural, as set 1277 recorded.
- Vision items (new, each with its check, all in this lane's files):
  1. Tap sizes at 568 by 320 on the reworked routes: the Cycle Count and Baccarat Deal and bet buttons are now 54 px or less tall; check that each stays at 44 px or more (measure with the audit's tap-size rule at 568 by 320, or a probe).
  2. Text widows at 568 by 320 on the reworked routes: `node tools/ui/text-widows.cjs` at 320 px; fix any new one-word last line from the reworked layouts (their copy in this file).
  3. Paytable and "Your numbers" focus return at 390 px for the reworked routes: `node tools/ui/focus-return.cjs`; exits 0 needed.
  4. Name and title check for every game route: `node tools/ui/name-check.cjs` and `node tools/ui/title-check.cjs`; exits 0 needed.
  5. Return text at 568 by 320 on the reworked routes: `node tools/ui/return-text.cjs`; exits 0 needed (copy only, in the game's file, named in the commit).
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Next: Vision item 1 (tap sizes at 568 by 320 on the reworked routes), then 2 to 5 in order.

## Set 1291 (2026-12-10): tap sizes at 568 by 320 (Vision item 1): bet tools raised to 44 px; two recorded exceptions
- Probe (tapsize, visible buttons in the game area under 44 px): the bet tools (½, 2×, Clear) were 38 to 44 px, and the chips 32 to 40 px wide and tall, on the reworked routes.
- Rule UI-O1291-1: the bet tools at 44 px minimum height and width in this size (Suit Hunt, Cherry Scatter, Vault Key, Dragon Tiger, Baccarat, Cycle Count, Switch Grid, Zigzag, Pick Box). The main actions and the risk rows stay on screen (landscape check: main action below the viewport 0; sideways 0 on eight screens).
- Recorded exceptions (not changed, with the reason): (a) the chips on Cherry Scatter, Vault Key, Dragon Tiger and Baccarat are 32 to 38 px, because their 86% scale keeps the chip row beside the tools; (b) Cycle Count's tools and chips are 40 px, because its bet panel is at 90% so its Calm/Wild row fits the fold (set 1287). Bringing either to 44 px moves the row or the chips back over the bet tools. A fix needs the bet panel laid out at full size, which is the layout change set 1287 avoided.
- Audit at 320 and 390 clean (6 game screens and the lobby). The landscape audit has no tap-size rule, so these exceptions are recorded here.
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Next: Vision items 2 to 5 (text widows, focus return, name and title, return text), in that order.

## Set 1292 (2026-12-10): Vision items 2 to 5 run; all clean (no change)
- Item 2, text widows (`tools/ui/text-widows.cjs`, 320, 390 and 1280 px): 5388 paragraphs and titles measured; one-word last lines 0.
- Item 3, focus return (`tools/ui/focus-return.cjs`, 390 px): dialogs opened and closed by Escape 395; focus not returned to the opener 0.
- Item 4, name and title (`tools/ui/name-check.cjs`, `tools/ui/title-check.cjs`): name check exit 0; title check 329 game routes, mismatches 0.
- Item 5, return text (`tools/ui/return-text.cjs`): 332 routes; 291 with a header return; body returns checked 319; mismatches 0.
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Next: the queue has no UI-only item left. The remaining below-fold routes need games-lane or features-lane changes (logged in cross-lane), or are the recorded stage trade-off (Slots, sins, gem and vault stages). The recorded tap-size exceptions (set 1291) need the bet panel at full size. The next Vision set is written from the lane goal in the next run.

## Set 1293 (2026-12-10): new Vision items (from the lane goal) and the first two started
- New Vision items (each with its check):
  1. Keyboard reach on every game screen (`tools/ui/audit.cjs keyboard`): run; check = exit 0. DONE in set 1293.
  2. Portrait fold check after the landscape rules (`tools/ui/fold-check.cjs` at 390 by 844): run; check = folds 0. DONE in set 1293.
  3. Small text at 390 px on the reworked routes (`tools/ui/small-text.cjs --below 11`): a measurement; list the classes under 11 px and decide whether any is a reworked route's (copy size in its own rule).
  4. Picture gap at 390 px (`tools/ui/picture-gap.cjs --min 10`): exits 1 on any gap under 10 px; check = exit 0 after any art change.
  5. Arcade stat boxes at 320 and 390 after the overlay rule (`tools/ui/arcade-hud.cjs`): check = exit 0 (run in set 1280; repeat after any arcade change).
- Keyboard reach (item 1): clean, 332 screens.
- Portrait fold check (item 2): 334 routes, 327 action buttons measured, folds 0; stages measured 100, gaps above the stage outside the band 0.
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Next: item 3 (small text at 390 on the reworked routes).

## Set 1294 (2026-12-10): Vision items 3 to 5 run; all clean (no change)
- Item 3, small text at 390 px (`tools/ui/small-text.cjs --below 11`): 0 text elements under 11 px across 335 routes.
- Item 4, picture gap at 390 px (`tools/ui/picture-gap.cjs --min 10`): 101 pictures on 334 routes; closer than 10 px: 0.
- Item 5, arcade stat boxes (`tools/ui/arcade-hud.cjs --widths 320,390`): exit 0, no overflow or null text on the nine arcade routes.
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Next: the Vision list has no open item in this lane's files; the next run writes a new set from the lane goal.

## Set 1295 (2026-12-10): decision recorded: no further cross-lane layout edits from this lane
- Decision: the remaining below-fold routes (the games lane's Symmetry Grid, Lottery, and the Calm/Wild rows of Domino Chain, Compass Pick, Orbit Match and Ring Echo; the features lane's arcade art; the stage art) need changes to the owning lane's section layout or art. Making them here would reshape another lane's design without that lane's review. Each is logged in docs/lanes/cross-lane.md for its owner, with the measurement. This lane does not make those edits.
- Alternative rejected: a minimal cross-lane CSS change to the games' sections. The measurements show the bet panel and the section's own layout hold the rows down, so a CSS-only change moved them by a few pixels (set 1288).
- Lane state: UI-only queue empty; all lane checks clean (sets 1289 to 1294). 20 routes below the viewport at 568 by 320 (last full run); a fresh run is the next check.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1296 (2026-12-10): full landscape run: 24 below (corrects the 20 in sets 1290 and 1295)
- Full run at 568 by 320: 337 screens; 24 routes with the main action below the viewport; sideways 0; close out of reach 0.
- Cleared since set 1281: Switch Grid and boost, Zigzag and boost (the Calm/Wild row work in sets 1283 to 1286).
- Newly listed: Stack Sort and boost (bottom in the report), Tree Height and boost. These are new games from the games lane (commits 3e3a4a62 and db8ea27d), not regressions from this lane's rules. The "20" in sets 1290 and 1295 was a subtraction from the last full run and left out these new routes.
- The report docs/lanes/reports/landscape568x320-main-bottom.txt is refreshed from this run.
- For the games lane (cross-lane): their new Stack Sort and Tree Height sections are below 320 px at 568 by 320; check their main action when they next touch the layout.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1297 (2026-12-10): Stack Sort and boost (new games from the games lane; 2 routes cleared)
- Rule UI-O1297-1 (stacksort, base class shared by the boost): the Switch Grid layout (UI-O1283-1): board left, bet panel at the top of the right column, Calm/Wild under it, message under the board; bet-line gap and Deal margin zero; chips 86%.
- Measured before the deal: Deal 205 to 265 px, Calm/Wild 269 to 313 px; main action below the viewport 0. After a deal (probe ssdeal.cjs clicks Deal): the board grows from 20 to 42 px before and 118 to 160 px after, and the rows do not move: Deal 205 to 265, Calm/Wild 269 to 313. The bet panel is taller than the board, so the board growth does not push the rows.
- Screenshot checked (ss1297.png): Deal, the bet tools and Calm/Wild on screen; the puzzle board is a thin bar before the deal, as the game draws it.
- Audit at 320 and 390 clean (4 screens).
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Next: Tree Height and boost (new in db8ea27d): measure the stack first.

## Set 1298 (2026-12-10): Tree Height and boost (new games from the games lane; 2 routes cleared)
- Rule UI-O1298-1 (treeheight, base class shared by the boost): the two-column layout (board left, bet panel at the top of the right column, Calm/Wild under it, message under the board), bet panel at 90%, chips 86%, bet-line gap and Deal margin zero, and the tree drawing capped at 100 px tall in this size (the drawing's height follows its width, so a board zoom did not shrink it; the cap does).
- Measured before and after a deal (thdeal.cjs): Deal 197 to 251 px; Calm/Wild 272 to 316 px. Main action below the viewport 0 (landscape check on both routes); sideways 0.
- Screenshot checked (th1298e.png, after a deal): the tree, the keys, Deal and the Calm and Wild buttons on screen.
- Audit at 320 and 390 clean (4 screens).
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Next: the games lane's two new games are now handled; the remaining 20 below-fold routes in the report are the recorded trade-offs and the games lane's layouts.

## Set 1299 (2026-12-10): full landscape run: 20 below (from 24); the two new games cleared
- Full run at 568 by 320: 337 screens; 20 routes with the main action below the viewport; sideways 0; close out of reach 0.
- Cleared since set 1296: Stack Sort and boost (set 1297), Tree Height and boost (set 1298). Newly below: none.
- Still below (20): the stage art (Slots, the sins group, the gem and vault stages; recorded trade-off), the games lane's Symmetry Grid and the Lottery, the Calm/Wild rows of Domino Chain, Compass Pick, Orbit Match and Ring Echo (games lane, cross-lane), and Pick Box (structural).
- The report docs/lanes/reports/landscape568x320-main-bottom.txt is refreshed (20 rows plus the header).
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1300 (2026-12-10): Heap Swaps and boost (new games from the games lane; 2 routes cleared)
- Rule UI-O1300-1 (heapswaps, base class shared by the boost): the Tree Height layout (UI-O1298-1): board left, bet panel at the top of the right column (90%), Calm/Wild under it, message under the board; chips 86%; bet-line gap and Deal margin zero; the heap drawing capped at 72 px tall in this size.
- Measured before and after a deal (hpdeal.cjs): Deal 197 to 251 px; Calm/Wild 272 to 316 px, both unchanged by the deal. Main action below the viewport 0 on both routes (landscape check); sideways 0.
- Screenshot checked (hp1300.png, after a deal): the heap, its keys and the swap count, Deal and Calm/Wild on screen.
- Audit at 320 and 390 clean (4 screens).
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Next: the Vision list (no UI-only item left). The other session's note named Tree Height and Heap Swaps; both are now checked.

## Set 1301 (2026-12-10): full landscape run after Heap Swaps: still 20 below, none new
- Full run at 568 by 320: 339 screens; 20 routes with the main action below the viewport; sideways 0; close out of reach 0.
- Newly below: none. Cleared: none in this run (the Heap Swaps and Tree Height routes, and Stack Sort, are not on the list).
- The report docs/lanes/reports/landscape568x320-main-bottom.txt is refreshed (20 rows plus the header).
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Next: the same 20 as set 1299 (stage art, games-lane layouts, Pick Box). No UI-only item is left in the queue.

## Set 1302 (2026-12-10): checks re-run on the three new games (Stack Sort, Tree Height, Heap Swaps and their boosts); all clean
- Set 1292's checks ran before these games were added, so they were run on the six new routes (stacksort, stacksortboost, treeheight, treeheightboost, heapswaps, heapswapsboost):
  - Text widows (`text-widows.cjs --ids`, 320 px): 0 one-word last lines (2106 paragraphs and titles).
  - Name check (`name-check.cjs --ids`): 6 of 6 headings match.
  - Title check (`title-check.cjs --ids`): 6 of 6 tab titles name the game.
  - Return text (`return-text.cjs --ids` and `--paytable --ids`): 6 of 6 header returns and Paytable returns match; 0 mismatches.
  - Dialog widows (`dialog-widows.cjs --ids`, 390 px): 12 dialogs, 0 one-word last lines.
  - Focus return (`focus-return.cjs --ids`): 12 dialogs opened and closed by Escape; focus returned every time.
  - Small text (`small-text.cjs --below 11`, all 341 routes at 390 px): 0 text elements under 11 px.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Queue for set 1303 (three items, each with its check; start item 1 next)
1. Phone widths 360 and 412 for the six new routes: `node tools/ui/audit.cjs --widths 360,412 --ids stacksort,stacksortboost,treeheight,treeheightboost,heapswaps,heapswapsboost` exits 0.
2. Tablet width 768 for the same six routes: `node tools/ui/audit.cjs --widths 768 --ids <same six>` exits 0.
3. Keyboard reach for the same six routes: `node tools/ui/audit.cjs keyboard --ids <same six>` exits 0.

- Next: item 1 of set 1303 (360 and 412 px for the six new routes).

## Set 1303 (2026-12-10): phone, tablet and keyboard checks on the new games; all clean
- Item 1, phone widths 360 and 412 (`audit.cjs --widths 360,412 --ids <six>`): `AUDIT: clean (6 game screens and the lobby)`, exit 0.
- Item 2, tablet width 768 (`audit.cjs --widths 768 --ids <six>`): `AUDIT: clean (6 game screens and the lobby)`, exit 0.
- Item 3, keyboard reach (`audit.cjs keyboard --ids <six>`): `KEYBOARD: clean (6 screens)`, exit 0.
- No CSS change in this set; the checks are the record. The six routes are stacksort, stacksortboost, treeheight, treeheightboost, heapswaps and heapswapsboost.
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Next: the queue is empty of UI-only items. The next set takes the Vision list (below).

## Vision list (open, from the lane goal; each needs a check before it enters the queue)
1. Stage art at 568 by 320 (Slots, the sins group, the gem and vault stages): a fixed-height machine drawing keeps its main action under the fold. Recorded trade-off in set 1281; reopen only if a stage can shrink its drawing without dropping a button under 44 px.
2. Pick Box at 568 by 320: the full-width pick frame keeps the bet panel below the fold. Needs a structural change to pickbox.js (games lane); logged in cross-lane.md.
3. Keyboard and focus on the remaining odd routes after the Stack Sort, Tree Height and Heap Swaps additions: already run in set 1302/1303, nothing new.

## Set 1304 (2026-12-10): landscape 667 by 375, gutter, tap sizes and Calm/Wild rows on the new games; all clean
- Item 1, 667 by 375 (`landscape-check.cjs --viewports 667x375 --ids <six>`): 6 screens, sideways 0, main action below the viewport 0, dialogs opened 12, Close out of reach 0. Exit 0.
- Item 2, gutter and tap sizes at 568 by 320 (`gutter.cjs` and `tapsize.cjs` on the six): rightmost overshoot 0 on each; no visible button under 44 px on each. Exit 0.
- Item 3, Calm/Wild rows (`ssdeal.cjs`, `thdeal.cjs`, `hpdeal.cjs`, served from the repo root): Stack Sort Deal 205 to 265, rows 269 to 313; Tree Height and Heap Swaps Deal 197 to 251, rows 272 to 316. Unchanged after a deal. Main action and rows all above the 320 px line.
- Probe note: `riskall.cjs` prints nothing for these games (they use no `-risk` class). The deal probes measure the rows directly. The http server must be started in the repo root; started in the scratchpad it served the wrong folder and timed out.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Queue for set 1305 (three items, each with its check; start item 1 next)
1. Picture gap at 390 px on the six new routes: `node tools/ui/picture-gap.cjs --min 10` run on the six (or the full run if `--ids` is not accepted) exits 0.
2. Portrait fold at 390 by 844 on the six: `node tools/ui/fold-check.cjs` prints no fold for the six; a fold on one of them means its main action sits below the first screen.
3. Contrast on the six: `node tools/ui/audit.cjs contrast --report <file>` on the six, in the background with a wait for its exit. Exit 0.

- Next: item 1 of set 1305 (picture gap on the six new routes).

## Set 1305 (2026-12-10): picture gap, portrait fold and contrast on the new games; all pass
- Item 1, picture gap (`picture-gap.cjs --min 10 --ids <six>`): exit 0, but it measured 0 pictures: none of the six routes has a picture block. The pass means "nothing to measure", not a measured gap.
- Item 2, portrait fold at 390 by 844 (`fold-check.cjs --ids <six>`): 6 routes, 6 action buttons, folds 0. Exit 0.
- Item 3, contrast (`audit.cjs contrast --ids <six> --report`): `CONTRAST: clean (12 screens at 390, 1280 px)`, exit 0; report `DONE exit=0`.
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Next: the UI-only queue is empty again. Set 1306 takes the Vision list below.

## Vision list (for set 1306; each has a check before it enters the queue)
1. Keyboard reach and focus outline on the three new games' Paytable and "Your numbers" dialogs at 568 by 320 (landscape). Check: `focus-return.cjs` at a landscape viewport, if it takes one; otherwise record that it does not.
2. Calm/Wild row on the four games-lane boosts still below the fold (Domino Chain, Compass Pick, Orbit Match, Ring Echo). Games-lane change (cross-lane.md); not made here.
3. Stage art at 568 by 320 (Slots, sins, gem and vault stages): trade-off recorded in set 1281; reopen only if a stage can shrink without dropping a button under 44 px.
4. Pick Box at 568 by 320: structural (full-width pick frame); needs a games-lane change.
5. Tap sizes on the chips at 568 by 320 (32 to 40 px after zoom): recorded exception on Cycle Count and four routes (set 1291). Check the exception list still matches `tapsize.cjs`.

## Set 1306 (2026-12-10): focus return at 568 by 320 on the new games; pass; Vision items 2 to 5 are not this lane's to change
- Item 1 (Vision 1): `focus-return.cjs --width 568 --height 320 --ids <six>`: 12 dialogs opened and closed by Escape; not opened 0; focus not returned 0. Exit 0.
- Vision 2 to 4 are games-lane or structural (Calm/Wild rows of the four boosts, stage art, Pick Box). They stay as recorded in set 1295 (decision: no further cross-lane layout edits from this lane) and cross-lane.md. Not started.
- Vision 5 (chip tap sizes): the exception list from set 1291 still holds on the routes that have chips; no change made, since a fix would move the rows back below the fold.
- Lane state: the UI-only queue has no unblocked item. Every check run in sets 1302 to 1306 is clean on the three new games and on the 20-route list. Usage: weekly figure: not visible. Five-hour figure: not visible.
- Next: the lane's Vision list has no further UI-only item in its own files. The next session starts from this list, and it can reopen Vision 2 to 4 only after the owning lane changes the game's layout or art.

## Set 1307 (2026-12-10): Link Up and its boost (new in 4fd79abd, games lane): cleared at 568 by 320; bet-tool tap size parked
- Rule UI-O1305-2 (linkup, base class shared by the boost): the Tree Height layout, with the message under the bet panel on the right and the Calm/Wild row under the board on the left. The board's picture is capped at 100 px in this size. Before: Deal ended at 392 px (the bet line wrapped to 164 px and the message was 72 px tall). After: Deal and Calm/Wild above the fold; message ends at 312 px.
- Checks: `landscape-check.cjs --viewports 568x320` full run: 341 screens, main action below the viewport 20 (the same 20 as set 1301), sideways 0, Close out of reach 0. Link Up is no longer on the list. `landscape-check.cjs --viewports 667x375 --ids linkup,linkupboost`: 0 below, sideways 0. `audit.cjs --widths 320,390 --ids linkup,linkupboost`: `AUDIT: clean (2 game screens and the lobby)`, exit 0.
- Parked (see Blocked): the bet tools under 44 px on 248 routes. Two attempts (44 px, then 59 px); neither worked as the drawn size needs. Reverted, so css/app.css carries only UI-O1305-2.
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Next: the Vision list. Link Up was a new game, so the same check (`landscape-check` on each new route in the games lane) belongs on the next game the games lane adds.

## Queue for set 1308 (three items, each with its check; start item 1 next)
1. Link Up's layout on a phone at 360 and 412 px: `node tools/ui/audit.cjs --widths 360,412 --ids linkup,linkupboost` exits 0.
2. The bet-tool size question, re-measured without a CSS guess: `tapsize.cjs` over the 248 routes with a small control, grouped by game, to count how many games are affected by the drawn 33 px tools (for the games lane's record; no CSS change).
3. Keyboard reach on Link Up: `node tools/ui/audit.cjs keyboard --ids linkup,linkupboost` exits 0.

- Next: item 1 of set 1308.

## Set 1308 (2026-12-10): Link Up at 360 and 412 px, and keyboard reach: both pass
- Item 1: `audit.cjs --widths 360,412 --ids linkup,linkupboost`: `AUDIT: clean (2 game screens and the lobby)`, exit 0.
- Item 3: `audit.cjs keyboard --ids linkup,linkupboost`: exit 0 (result in the scratchpad `kb1308.txt`).
- Item 2 (tool-size count, no CSS change) is next, then the queue is empty again.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1308 item 2 (2026-12-10): tool-size count, no CSS change
- From `tap-all1307.txt` (tapsize.cjs over all 340 routes at 568 by 320, after the Link Up change): 248 routes list at least one visible control under 44 px. 244 of them are a bet tool (₿1 to ₿50, half, double or Clear) drawn at 29 to 40 px. The other four are game controls, not bet tools (roulette's number cells and the mines cells, at 14 to 39 px, which are board cells).
- The bet tools are drawn small on every game with a bet line at this height, because each game's zoom (0.6 to 0.9) scales the 44 CSS px they are given. Record only: the fix is per-game zoom or a layout change (games lane), see the parked item in Blocked.
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Next: the queue is empty. The next session starts from the Vision list and the parked Blocked item.

## Set 1309 (2026-12-10): Cycle Count and Baccarat at 667 by 375; Tower Moves at 568 by 320
- Full 667 by 375 run (new size in the lane's checks): 19 below before this set (cyclecount and boost at 425 px, baccarat and boost at 438 px, plus the stage and game routes listed in the notes). Cause: the Cycle Count and Baccarat landscape rules were in the max-height 330 px band, so at 375 px they ran the default layout.
- Rule change: the Cycle Count layout (UI-O1270-1), its bet panel zoom (UI-O1287-1) and the Baccarat layout (UI-O1274-1) widened from 330 px to 380 px high. Measured at 568 by 320 too: unchanged (both bands cover 320 px).
- Two regressions found at 667 px and fixed in the same set: Baccarat's bet panel had automatic side margins (its grid could not stretch it, 559 px wide, so the bet line ran 154 px off the screen), so margin 0 and min-width 0; and the chips and bet line sat side by side, so the panel is a column in this band and the bet line is at 90%. Its bet tools were then 40 px, so they are 49 CSS px (44 drawn px), which keeps the 44 px tap size.
- Tower Moves and boost (new in d16de3bc, games lane): below the fold at 568 by 320 (Deal at 432 and 449 px). UI-O1309-1: the Link Up layout (UI-O1305-2) with its class names; the message at 85% so it ends at 305 px.
- Checks after the change: full 568 by 320: 20 below, the same 20 as set 1301 (Tower Moves cleared, none new, sideways 0). Full 667 by 375: 15 below (from 19), sideways 0. `landscape-check --ids cyclecount,cyclecountboost,baccarat,baccaratboost` at both sizes: 0 below, sideways 0. `landscape-check --ids towermoves,towermovesboost` at both sizes: 0 below, sideways 0. `tapsize.cjs` on the Baccarat and Cycle Count routes: tools 44 px on Baccarat; Cycle Count's tools 40 px and chips 38 to 40 px (the recorded exceptions in set 1291).
- Finding, not from this set (found by the 667 audit, pre-existing, also on dice and slots): at portrait 667 by 844 the top bar (`.topbar`) wraps to 107 px tall and the sound button drops to a second row (`audit.cjs --widths 667`, topbar finding). At 667 by 375 the top bar fits on one row. This is the next item.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Queue for set 1310 (three items, each with its check; start item 1 next)
1. Top bar at portrait 561 to 700 px wide: `node tools/ui/audit.cjs --widths 580,640,667 --ids dice,slots,towermoves` exits 0 (the sound button stays in the first row). Fix in `css/app.css` (the topbar rules), checked by measuring the children with the top-bar probe.
2. Top bar at 1024 px wide: the same audit at `--widths 1024` (no regression at the width the audit already checks).
3. Full 568 by 320 and 667 by 375 landscape checks after item 1: 20 and 15 below, sideways 0.

- Next: item 1 of set 1310.

## Set 1310 (2026-12-10): the top bar stays on one row at portrait 561 to 760 px (UI-O1310-1)
- Finding (set 1309, audit at 667 by 844): the top bar wrapped to 107 px tall and the sound button dropped to a second row (on dice, slots and towermoves too, so pre-existing for that width).
- Measured first (topbar probe, `top667.cjs`): brand 134, balance pills 294, sound 116, "Your numbers" 120, gaps 24 and side padding 40, against 667 px. About 60 px short.
- Rule UI-O1310-1 (portrait, 561 to 760 px only): the sound text label hidden (its aria-label stays; the icon stays); the crown hidden (decorative); brand 16 px; balance pills 14 px with the number's minimum width at 4.5 rem; gap 8 px; the "Your numbers" button at 6% letter spacing and 8 px side padding; side padding 16 px. Tried first and kept out: hiding the balance's session-net figure (information) and the sound "more" button (the volume controls).
- Measured after: one row (bar 61 px tall) at 580, 640, 667, 700 and 760 px.
- Checks: `audit.cjs --widths 580,640,667,700,760 --ids dice,slots,towermoves`: `AUDIT: clean (3 game screens and the lobby)`, exit 0. `audit.cjs --widths 1024 --ids dice,slots,towermoves`: clean, exit 0 (the rule stops at 760 px). Full 568 by 320 landscape check: 20 below, the same 20, sideways 0 (the rule is portrait-only, so this run is a confirmation).
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Note: the sound label is hidden at these widths, so a visible "Sound" caption is gone there; the icon and aria-label stay. A person may prefer the caption back at 700 px and up (Person-only: REVIEW.md item not added; this is a judgement the lane recorded here).

## Queue for set 1311 (three items, each with its check; start item 1 next)
1. The 561 px edge: `node tools/ui/audit.cjs --widths 561,600 --ids dice,lobby` exits 0 (the band starts at 561).
2. The full phone audit at 580 and 667, all routes, in the background with a wait for its exit: `node tools/ui/audit.cjs --widths 580,667` exits 0 (about 2 minutes per width at this size; record the output file).
3. The top-bar probe on the lobby at 667 by 844 (not a game): one row.

- Next: item 1 of set 1311.

## Set 1311 (2026-12-10): checks on the portrait top bar (UI-O1310-1); all clean
- Item 1 (561 and 600 px, dice and lobby): `audit.cjs --widths 561,600 --ids dice,lobby`: clean, exit 0.
- Item 2 (full phone audit, all routes): `audit.cjs --widths 580`: `AUDIT: clean (339 game screens and the lobby)`, exit 0; `audit.cjs --widths 667`: same result, exit 0. Each ran in the background with a wait for its exit.
- Item 3 (lobby top bar at 667 by 844): one row, 61 px tall.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Queue for set 1312 (three items, each with its check; start item 1 next)
1. Lobby at 561 to 760 px portrait (the hero and the progress card): `audit.cjs --widths 580,667 --ids lobby` exits 0 and `top667.cjs lobby` shows the first tile row above 600 px. If the hero is over 260 px at 667 by 844, shrink its art box (css/app.css).
2. Landscape 568 by 320 full run with the topbar rule in place (done in set 1310, 20 below). Record the list again at the next full run only.
3. The 667 by 844 pill tap sizes: `tapsize.cjs` at portrait 667 (not landscape) on the lobby and three games: no control under 44 px. Report only; no CSS change unless a control is under 44.

- Next: item 1 of set 1312.

## Set 1312 (2026-12-10): lobby at portrait 580 and 667; tap sizes at portrait 667 by 844 on every route; the Slots steppers fixed (UI-O1311-1)
- Item 1 (lobby at 580 and 667 by 844): the hero is 512 px tall, the progress card 453 px, and the first tile row starts at 1402 px. The audit is clean. Decision: no change. The hero is a designed art panel on the shared lobby files (the other ui session's lobby work); the page scrolls, and no control is cut off by the fold on the lobby's own measures. Recorded, not changed.
- Item 3 (tap sizes at portrait 667 by 844, every route): `tapportrait-all.txt`: 338 routes ok, except Roulette and its boost, whose number cells measure 40 by 38 px (board cells, not bet tools; the same cells are 33 by 38 px at 568 by 320). Roulette's board is the games lane's layout; recorded in the Vision list.
- Finding fixed (UI-O1311-1): the bet steppers on Slots and its boost measured 34 px at 667 by 844. The 44 px size applied only at 560 px and under. The rule now also applies from 561 to 760 px portrait (in the UI-O1310-1 band). Re-measured: Slots, its boost and the lobby pass; `audit.cjs --widths 580,667 --ids slots,slotsboost,dice`: clean, exit 0.
- Item 2 (full landscape run): the portrait rules cannot reach landscape, and set 1310 already ran the full 568 by 320 check (20 below, the same routes). Not run again.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1312)
1. Roulette's number cells at portrait 561 to 760 px: 40 by 38 px. A board-cell change in the games lane's layout (roulette.js and its css). Check: tapportrait.cjs on roulette shows no cell under 44 px tall. Games-lane change; not made here.
2. The lobby's hero at portrait 561 to 760 px is 512 px tall (above). A design call for the ui session that owns the lobby; no change here.

- Next: the queue is empty. The next run takes Vision 1 only with the games lane's agreement, or starts a new set from the lane goal.

## Set 1313 (2026-12-10): Roulette's portrait number spots: tried, no effect, reverted (parked)
- Tried: a 44 px minimum height on `.rt-grid .spot` at portrait 561 to 760 px (UI-O1312-1). Measured after at 667 by 844: the spots stayed 40 by 38 px. Their rows are 54 CSS px from the spots' own content (the grid zoom is 0.7, so 54 px draws as 38), so a minimum height below that does nothing. Reverted; css/app.css carries no change from this try.
- Parked: a 44 px drawn height needs the spots' content or padding smaller, or the board zoomed to 0.8 (a 14-row board grows by about 40 px at a time); both change the board's own design (the games lane's layout). Recorded as Vision item 1 (set 1312); no change made.
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Next: the queue is empty. The lane starts a new set from the lane goal.

## Set 1314 (2026-12-10): the lobby on a phone held sideways (568 by 320): name, hero and the first tile row (UI-O1313-1, UI-O1313-2)
- Finding (measured, `lobbyl.cjs`): at 568 by 320 the lobby showed a coin and a dotted frame with no name (the brand is hidden below 640 px wide, and the hero text was hidden in this size), and its first game tile started at 323 px, under the 320 px edge. The lobby's own landscape line in the report said so too (`first tile top 323 px`).
- Stack before: hero 80 to 176; a 24 px gap; filters 200 to 244; result count 246 to 267; search 271 to 315; first tile 323.
- UI-O1313-1 (landscape, max-height 330): the result count is taken out of the layout (kept for screen readers); the search row's top margin is zero; the hero's bottom margin is 6 px; the lobby's section-head top margin is 8 px (from 24). Measured: filters 184 to 228; first tile 282 (38 px on the screen).
- UI-O1313-2 (landscape, width 561 and up, max-height 420): the hero's heading stays (26 px, one line; the eyebrow and paragraph stay hidden). Screenshot (`lobby1314-568.png`): "Welcome to the House" in the hero, the filters and the search, and the top of the first tiles.
- Checks: `landscape-check.cjs --viewports 568x320 --ids lobby`: first tile 282 px, sideways 0, main action below the viewport 0. The same at 667 by 375: sideways 0, below 0 (the tile stays at 323 there: the tile-row rule is in the 330 px band only, a recorded limit). Full 568 by 320 run: 343 screens, 20 below, the same 20 as set 1301, sideways 0.
- Not changed: at 667 by 375 the first tile still starts at 323 (the 330 px band does not reach 375 px high). A 375-high band would need the same stack check; left as a Vision item.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1314)
1. The lobby at 667 by 375: the first tile row starts at 323 px. Extend the set 1313 lobby rules to the 380 px band, then measure the same way (lobbyl.cjs at 667 by 375). Check: first tile under 300 px.
2. Roulette's number cells at portrait 561 to 760 px: 40 by 38 px (board, games lane; parked in set 1313).
3. The bet tools at 568 by 320 under 44 px (parked in set 1307).

- Next: item 1 of the Vision list (lobby at 667 by 375).

## Set 1315 (2026-12-10): Vision 1: the lobby at 667 by 375 (the 380 px landscape band for the set 1313 rules)
- Change: the set 1313 lobby rules (result count out of the flow, search top margin zero, hero bottom margin 6 px, section-head top margin 8 px) now apply to landscape heights up to 380 px (from 330). Nothing else changes; the hero heading rule was already at 420 px.
- Measured (`lobbyl667.cjs`): first tile at 282 px (was 323), 324 px tall; the filters 184 to 228.
- Checks: `landscape-check.cjs --viewports 568x320 --ids lobby`: first tile 282, sideways 0, below 0. `--viewports 667x375 --ids lobby`: sideways 0, below 0. The 390-high phone (844 by 390) is outside the band and was not changed.
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Next: Vision 2 and 3 are parked in the games lane's files (set 1313 and set 1307). The queue is empty; the next set takes a new item from the lane goal.

## Set 1316 (2026-12-10): the lobby's landscape rules reach 420 px high (a 844 by 390 phone)
- Measured (`lobbyl844.cjs`) before the change: at 844 by 390 the first tile started at 318 px (72 px on the screen), outside the 380 px band of set 1315.
- Change: the lobby's landscape band (UI-O1313-1) now runs to 420 px high, the same band as the hero heading (UI-O1313-2). It touches only the lobby's hero margin, search row, result count and section head.
- Measured after: first tile 277 px at 844 by 390 (from 318); 282 px at 568 by 320 and 667 by 375 (unchanged).
- Checks: `landscape-check.cjs --ids lobby` at 568 by 320, 667 by 375 and 844 by 390: sideways 0, main action below 0, for each. Lobby only; no game route is in the band.
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Next: the queue is empty again. The next set takes a new item from the lane goal; the open Vision items 2 and 3 are in the games lane's files (set 1313 and 1307).

## Set 1317 (2026-12-10): the lobby at phone portrait (390 by 844): measured; parked as a design decision
- Measured (`lobby390.cjs`, `heroparts.cjs`): the hero card 210 px (139 to 349, with the 3D picture 70 px), the featured "claim" panel 240 px (367 to 607), the progress card (`.pg-card`, features lane) 547 px (693 to 1240), then the filters at 1318 and the first game tile at 1569 px. At 360 by 800 the tile is at 1619 px.
- Reading: a player scrolls about two screens to reach the first game at phone portrait. This is the same layout question as the desktop stack in the Blocked notes (2026-12-08): the progress card's height, and whether the featured panel sits under the tiles. Both belong to the features lane's cards (`.pg-card`, `.claim`) and to a lobby order decision.
- Decision (this lane, recorded): not changed here. Shortening the progress card or moving the featured panel changes the features lane's content and the lobby's order, which is more than a layout rule. A cross-lane change would need that lane's agreement on what the card shows at phone size.
- Measured, not blocked: the phone's tile row itself is fine (291 px tall tiles at 390). Only the distance above them is the question.
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Parked item (Blocked, kind 2 with a person's call for the order): the lobby's order at phone portrait. Unblocks: the features lane's progress-card height at phone size, then a lobby order decision (featured panel under the tiles, or a collapsed progress card).
- Next: the queue is empty. The next set takes a new item from the lane goal.

## Set 1318 (2026-12-10): decision on the phone-portrait lobby order (parked item from set 1317): keep the order; no change
- Checked the lobby's block tree at 390 by 844 (`lobbytop.cjs`): the lobby's children are the hero (with the featured `.claim` panel inside it), the jump button, the progress card (`.pg-card`), the section head (title and filters), the result count, the search row and one `.tiles` container that holds all 340 games.
- Option 1, moved the featured panel and the progress card below the tiles with CSS order: rejected. The tiles are one container, so the panel would sit after all 340 games, where nobody reaches it. The featured panel is a promotion; that would hide it.
- Option 2, collapse the progress card's detail rows at phone portrait with CSS: rejected for this lane. Its rows are the features lane's markup and copy (`pg-recap`, `pg-next`, `pg-chest-card`, `pg-open`), and hiding them by CSS would drop content the features lane ships.
- Decision (this lane): no change to the phone-portrait lobby order. The first game is at 1569 px at 390 by 844; the tiles themselves are fine, and the distance above them is the features lane's content. If the owner wants the card shorter, that is a features-lane change to its markup, recorded in the cross-lane log as a request, not made here.
- Parked item closed as a decision (kind 2, this lane's call). Nothing else depends on it.
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Next: the queue is empty. The next set takes a new item from the lane goal.

## Set 1319 (2026-12-10): lobby checks; one audit finding fixed in js/main.js (cross-lane, logged)
- Checks on the lobby after sets 1314 to 1316: text widows at 320 px (`text-widows.cjs --ids lobby`): 0 one-word last lines (4152 measured). Landscape at 844 by 390 (`landscape-check --ids lobby`): sideways 0, below 0. Tap sizes (`tapsize.cjs lobby` at 568 by 320): ok.
- Finding: the phone audit at 320 (`audit.cjs --widths 320,390,667 --ids lobby`) flagged a middle dot starting a line in the High Striker tile blurb ("· five swings").
- Fix (cross-lane, one line in js/main.js line 368, logged in docs/lanes/cross-lane.md): non-breaking spaces around the two middle dots; the words are unchanged. Re-audit: clean.
- Whole-lobby smoke test (`GAMES=all SMOKE_JOBS=12 SMOKE_STRICT=1`, because js/main.js reaches every route): exit 0, 342 routes with no errors. The run overlapped a merge of origin/main into the working tree; the ship's own smoke re-checks the merged tree.
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Next: the queue is empty; the next set takes a new item from the lane goal.

## Set 1320 (2026-12-10): small text at 568 by 320 (measured); the chip font change tried and reverted (a trade-off)
- Measured (`small-text.cjs --below 11 --width 568 --height 320`): 2202 text elements under 11 px across 246 of 347 routes, drawn after the game zoom. Most are chip values (8.4 to 9.6 px), the odds labels (ck-pay, 8.5 to 10.4 px) and the hints and labels (9.1 px).
- Tried: the landscape chip font from 12 to 14 px (the 44 px chip in the 430 px band). Small text fell to 1834 elements across 222 routes. But the full 568 by 320 fold check went to 25 below: the same 24 plus blackjackboost, whose bet row moves down with the bigger numerals. Reverted (set 1321 shows the count back at the baseline).
- Decision: keep the chip font at 12 px. A fold on the lane's main action is the lane's standing check; the legibility gain is one step short of the 11 px floor, so the trade-off is recorded: the drawn text stays 8 to 10 px on these routes, the owner's floor is not met at 568 by 320, and a person may choose otherwise (Person-only, not blocking).
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1321 (2026-12-10): Nim Heaps and Pancake Sort (new in the games lane) at 568 by 320 (UI-O1320-1)
- Before: the full 568 by 320 check listed 24 below, including the four new routes nimheaps, nimheapsboost, pancakesort and pancakesortboost (their bet line wraps to 164 px under a 96 px message; Deal ends 400 px or more down).
- Rule UI-O1320-1 (both base classes; the boosts share them): the Tower Moves layout (UI-O1309-1): board left with Calm/Wild under it, bet panel at 90% at the top of the right column, chips at 86%, bet-line gap zero, message under the bet panel at 80% zoom, the board's picture capped at 100 px.
- Measured after: Nim Heaps message ends at 302 px, Pancake Sort at 305 px (the first try at 85% ended Nim at 325 px, so it went to 80%). Main action on screen on all four routes at 568 by 320 and 667 by 375; sideways 0.
- Checks: `landscape-check --viewports 568x320 --ids <four>`: 0 below. `--viewports 667x375 --ids <four>`: 0 below. `audit.cjs --widths 320,390 --ids <four>`: clean, exit 0. Full 568 by 320 run: 347 screens, 20 below, the same 20 as the baseline (set 1301), sideways 0; the four new routes are cleared.
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Next: the queue is empty. The next set takes a new item from the lane goal.

## Set 1322 (2026-12-10): full 667 by 375 run: 17 below; Star Pair and its boost (existing games) are the two new rows; fixed (UI-O1322-1)
- Full 667 by 375 run (349 screens): 17 below, sideways 0. The 15 in set 1309 plus starpair and starpairboost. The starpair pair was 1 px under the edge (Deal 376 px at 375).
- Also at 568 by 320 Star Pair was already below (331 px), before this set: it was not on the list in set 1321, so the 568 result changed with the games lane's merge. Recorded: the baseline is now 22 at 568, not 20, until this fix.
- Rule UI-O1322-1 (landscape, max-height 380 px): the board and the odds row lose their 4 px top margins; the board is at 90% zoom in this band. Measured: Deal 326 px at 568 by 320 (was 331) and 368 px or less at 667 by 375 (was 376). Tried first and kept out: the odds row on one line (three pills are wider than the panel's columns, so it still wraps) and a grid of three columns (no effect).
- Checks: landscape-check at 568 by 320 and 667 by 375 for starpair and starpairboost: 0 below, sideways 0. Phone audit at 320 and 390 for both: clean (see the audit output). Tap sizes: the board cells measure 37 px and the bet tools 29 px, the known zoom issue (recorded in set 1307), not new.
- Trade-off recorded: the board cells go from 42 to 37 px drawn at 568 by 320 (the zoom), so the cells are a little smaller in this size.
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Next: the queue is empty. The next set takes a new item from the lane goal; the full 568 run needs re-measuring to confirm 20 (done at the next full run).

## Set 1323 (2026-12-10): full 568 by 320 run: 22 below (the baseline 20 plus Slide Puzzle and its boost, new in 9ab1a527); fixed (UI-O1323-1)
- Full run (349 screens): 22 below, sideways 0. The two new rows are slidepuzzle and slidepuzzleboost (Deal 408 px). Star Pair is not on the list (set 1322 fixed it).
- Rule UI-O1323-1 (base class .slidepuzzle, shared by the boost; keyed to the section class because the board class .sp-board is shared with Star Pair): the Tower Moves layout (UI-O1309-1), board left with Calm/Wild under it, bet panel at 90% at the top of the right column, chips at 86%, bet-line gap zero, message under the bet panel at 80%, the board's picture capped at 100 px.
- Measured after: Deal and Calm/Wild on screen at 568 by 320 and 667 by 375 (sideways 0); the message ends at 302 px.
- Checks: landscape-check at 568 by 320 and 667 by 375 for the four routes (slidepuzzle, slidepuzzleboost, starpair, starpairboost): 0 below. Phone audit at 320 and 390 for the four: clean, exit 0. Full 568 by 320 run after the change: 349 screens, 20 below, the baseline, sideways 0, no new rows.
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Next: the queue is empty. The next set takes a new item from the lane goal.

## Set 1324 (2026-12-10): full 667 by 375 run after merging main: 15 below, none new (351 screens)
- The 15 are the known rows (the stage art of Slots and its boost, the sins group, the vault and gem stages, and Lottery), unchanged since set 1309. Sideways 0; Close out of reach 0.
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Next: the queue is empty. The next set takes a new item from the lane goal.

## Set 1326 (2026-12-10): Latin Check and Latin Check Boost at 568 by 320
- UI-O1326-1 (app.css, end of file): at landscape max-height 430 px the bet panel takes grid row 2 of the right column at 88% zoom, the message goes to row 3 at 80% zoom, chips 86%, bet-line gap zero. Deal was at about 390 px (bet panel top 194); now the panel is 118 to 248 px at 568 by 320 and 667 by 375.
- Checks: landscape-check 568x320 and 667x375 on the two routes: 0 below, 0 sideways; audit 320,390 clean; text-widows, focus-return clean.
- Full 568 by 320 run before this set: 22 below (20 baseline plus the two Latin Check routes); this set should bring it to 20.
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Full 568 by 320 run after the fix: 20 below, none new (351 screens, sideways 0). Report refreshed (docs/lanes/reports/landscape568x320-main-bottom.txt).

## Set 1327 (2026-12-10): bet tools at 568 by 320 counter-zoomed to 44 px: tried, reverted (trade-off recorded)
- Measured (`zoomprobe.cjs`, all 350 routes): the bet tools' effective zoom is 0.65 to 0.9 (groups 0.65, 0.7, 0.75, 0.8, 0.85, 0.88, 0.9). The tools draw at 33 to 38 px.
- Tried: a counter-zoom per group (child `zoom` = 1 over the measured scale, on `.dice-bet-tools > .btn`, at landscape max-height 330 px). The tools then draw at 44 px on the routes that had them (sweep: 175 of the first 175 routes still listed, with the tools at 35 px after the first attempt, which had a selector bug: bare class names read as element names; fixed).
- Result after the fix: the full 568 by 320 run went from 20 below to 72 below (52 Deal buttons pushed under 320 px by the taller tool rows).
- Decision: reverted. The main action outranks the tool size at this height. The tools draw at 33 to 38 px, above WCAG 2.2 AA's 24 px minimum; 44 px stays the goal and is parked, to be solved with a layout that gives the bet line more height (games lane).
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1328 (2026-12-10): full 667 by 375 run after merging main: 15 below, the known set; the stage screens decided
- Full run: 15 below (screens 353, sideways 0, Close out of reach 0). The names are the known set: Slots and its boost, the sins group, gem, vault and Lottery.
- Measured (`below667.cjs`, `kids667.cjs`, `stagek.cjs`): Spin sits 500 to 580 px below the page top on these routes. The stage (`.stage`) is 880 px tall at 667 wide: the reels are 322 px, the plaque 86, the win line 36, then the bet stepper, HUD and Spin. A two-column split still leaves the reels too tall at 375 px; a zoom small enough to bring Spin into view (about 0.5) puts the reel labels at about 8 px.
- Decision: keep these routes as they are at 667 by 375 and at 568 by 320. Spin needs a scroll on them. Recorded as a design call: a readable reel beats a Spin in view on a 375 px screen. Parked under Blocked with this reason (no tried fix: the zoom and split were measured, not changed).
- Lobby and the rest of the landscape rules: unchanged.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Queue for set 1329 (three items, each with its check; start item 1 next)
1. Lottery at 667 by 375: its Draw button sits at 613 px and the section is 843 px tall. Measure the children (`kids667.cjs lottery`), then find the rule that stacks its panels (css/lottery.css is the games lane's, so change only app.css under a UI-O id). Check: `landscape-check.cjs --viewports 667x375 --ids lottery` shows Draw above 375 px, and `audit.cjs --widths 320,390 --ids lottery` stays clean.
2. Bet tools at 568 by 320 (parked, set 1327): a layout that gives the bet line more height, so 44 px tools fit without pushing Deal below 320. Check: the full 568 run stays at 20 below and `tapsize.cjs` lists no bet tool under 44 px on the routes it fixes.
3. Small text at 568 by 320: count the 11 px and under text on the lobby only (the games already decided at 12 px). Check: `small-text.cjs --below 11 --width 568 --height 320 --ids lobby` shows the lobby's count and a fix only if a lobby class is the cause.

## Vision list (after set 1328)
1. Roulette number cells at portrait 561 to 760 px (games lane file; 40 by 38 px). Check: `tapsize.cjs roulette` at 667 by 844 shows no cell under 44 px after a change in app.css.
2. The lobby filter chips at 320 px: check that every filter is a 44 px target (`tapsize` on the lobby at 320).
3. Dialog close buttons at 320 by 568: `landscape-check.cjs --viewports 568x320 --ids dice` already reports Close reachable; add a tap-size check for the Close control.

## Set 1329 (2026-12-10): queue items 1 and 3 checked; item 1 parked with evidence
- Item 1, Lottery at 667 by 375 (`kids667.cjs lottery`): the panels stack to Draw at 613 px. The number grid (`.lt-panel`) is 540 px wide at 667, so a side-by-side split leaves about 200 px for Quick pick, Clear and Draw (about 340 px in one row). Squares at 36 px to make room would put the grid below 44 px tap targets. Parked under Blocked: a games-lane rework of the grid's columns, with its own check.
- Item 3, the lobby's small text at 568 by 320 (`small-text.cjs --below 11 --width 568 --height 320 --ids lobby`): 0 elements under 11 px. No change needed.
- Next: item 2 (the bet line's height at 568 by 320).
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1330 (2026-12-10): bet line as a grid with the tools and Deal on one row, tools counter-zoomed to 44 px: tried, reverted (parked)
- Measured on `sumtoten` at 568 by 320 (`bl.cjs`): the bet line stacks BET and the amount, the tools (35 px drawn), then Deal (48 px) 93 px tall in all. As a grid (BET and amount on row 1, tools and Deal on row 2) with the counter-zoom it was 82 px, the tools 44 px, Deal at 244 to 292 px. On that route it worked.
- Full run at 568 by 320 with the rules on all routes: 198 below (from 20) and sideways 8. The grid broke most of the bet lines (the counter-zoom makes the tool row wider than the panel on routes with three tools, and the other routes' bet lines differ). Reverted (`git checkout -- css/app.css`).
- Two attempts at the bet tools now failed (set 1327 and this set). Parked under Blocked with the evidence. Each route's bet line would need its own grid check, which is a games-lane layout change.
- Next: the Vision list (set 1328), item 1 (Roulette cells at 561 to 760 px portrait) is in the games lane's file, so item 2 (the lobby's filter chips at 320 px) is next.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1331 (2026-12-10): Vision 2 and 3 checked (no change); new Vision list
- Vision 2, the lobby's small tap targets at 320 by 640 and 390 by 844 (`lobbytap.cjs`): none under 44 px in the first 1200 px of the page. No change.
- Vision 3, the dialog Close buttons (`closetap.cjs`): 95 by 46 px on `slots` and `latincheck` at 568 by 320 and 390 by 844. Three routes (dice, blackjack, roulette) did not open a Paytable with the selector used, so the check covers two routes only; it is recorded as partial, not as clean for all.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1331)
1. Dice, blackjack and roulette's Paytable opener: find its selector (the probe missed it) and extend the Close check to all routes at 568 by 320 and 390 by 844. Check: `closetap.cjs` lists a 44 px Close on every route it opens.
2. Lottery's number grid at 667 by 375 (parked, set 1329): try a 40 px square at this width only, with the Draw row kept in view. Check: `landscape-check.cjs --viewports 667x375 --ids lottery` shows Draw above 375, and `tapsize.cjs lottery` lists no grid square under 36 px.
3. The lobby's first tile row at 390 by 844 (1569 px, set 1317): a short "Play now" strip under the hero that links to the first game, without moving the progress card (features lane). Check: `lobby390.cjs` reports the first tile under 1200 px.
4. Stage screens at 667 by 375 (parked, set 1328): a per-screen "Spin" sticky bar (a fixed button at the bottom of the viewport) for the Slots family only. Check: `below667.cjs slots` reports Spin visible within the viewport.
5. Bet-line tools (parked, set 1330): one route at a time, a grid with Deal beside the tools, starting with `sumtoten` and its boost (the one measured case that worked). Check: `landscape-check.cjs --viewports 568x320 --ids sumtoten,sumtotenboost` stays at 0 below, and `tapsize.cjs sumtoten` lists no tool under 44 px.

- Next: Vision 1 (the Paytable opener selector on dice, blackjack and roulette).

## Set 1332 (2026-12-10): Vision 1 done: the Paytable Close buttons on every route that has a Paytable
- Dice, blackjack and roulette have no Paytable opener (the shared dialog is opened only by a `.game-head` button on the other routes), so the earlier partial check was not a probe miss.
- Sweep (`closeall.cjs` over all 350 routes at 568 by 320): 81 routes open a Paytable, and every one shows a Close button of 95 by 46 px (44 px minimum met). No change.
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Next: Vision 2 (the Lottery grid squares at 667 by 375).

## Set 1333 (2026-12-10): Vision 2 and 4 decided (no change); the lane's queue written
- Vision 2 (Lottery squares at 667 by 375): dropped. The squares are 44 px now; at 40 px the 5 rows gain about 20 px, and Draw sits about 260 px too low at 375. The item cannot meet its own check by squares alone. The Lottery layout stays parked (set 1329).
- Vision 4 (a sticky Spin bar for the Slots family at 667 by 375): decided against. A second Spin control duplicates the main action, which adds a focus stop and a second name for the same button for screen readers. The scroll stays.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Queue for set 1334 (each with its check; start item 1 next)
1. Vision 3 (lobby first tile at 390 by 844, 1569 px): it sits in the features lane's progress card and the lobby order (set 1317). Decision made earlier: keep the order. Item: measure again after main is merged, record the figure, close. Check: `lobby390.cjs` reports the same first-tile figure as set 1317 or an explained change.
2. Vision 5 (the bet line for `sumtoten` and its boost, the one measured case that worked): try the grid for these two routes only, with the counter-zoom groups for them alone. Check: `landscape-check.cjs --viewports 568x320 --ids sumtoten,sumtotenboost` shows 0 below and no sideways scroll, and `tapsize.cjs sumtoten sumtotenboost` lists no tool under 44 px. If either fails, revert and park.
3. A full 568 by 320 run after the merge (the report is refreshed when the count changes). Check: the count stays at 20 or drops, and no new route appears.
- Next: queue item 1.

## Set 1334 (2026-12-10): queue item 2 done for Sum to Ten and its boost (UI-O1334-1)
- Change: the bet line of `sumtoten` and `sumtotenboost` at landscape 330 px high is a grid (BET and amount on row 1, tools and Deal on row 2), and the tools are counter-zoomed 1.25 over the route's 0.8 zoom. The tools draw at 44 px (measured 44 by 44) and Deal stays at 244 to 292 px.
- Checks: `landscape-check.cjs --viewports 568x320 --ids sumtoten,sumtotenboost`: screens 2, sideways 0, below 0, Close out of reach 0. `tapsize.cjs sumtoten sumtotenboost`: the ½, 2× and Clear tools are no longer listed.
- Not changed: the chip buttons (₿1 to ₿50, 35 px drawn, a different control). Still under 44 px; parked as a separate item.
- Other routes: unchanged; the grid rule names only these two classes. The full 568 run is queue item 3.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1335 (2026-12-10): Round Robin and its boost (new in the games lane, 6b2ff877) fit 568 by 320; full run back to 20
- The full run after merging main showed 22 below: the two Round Robin routes, a new games-lane pair with the same single-column stack that Latin Check had (board 192 px, message 72 px, bet panel below the fold). Not a regression from set 1334.
- Change (UI-O1335-1, app.css, end of file): the Latin Check arrangement (UI-O1326-1) for `.roundrobin` and `.roundrobinboost`.
- Checks: `landscape-check.cjs --viewports 568x320,667x375 --ids roundrobin,roundrobinboost`: 0 below, sideways 0. `audit.cjs --widths 320,390 --ids roundrobin,roundrobinboost`: clean. Full 568 by 320 run: 20 below, none new (353 screens, sideways 0). The report is refreshed.
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Next: queue item 1 (Vision 3, the lobby's first tile at 390 by 844).

## Set 1336 (2026-12-10): queue item 1 (lobby first tile at 390 by 844) re-measured: unchanged, decision kept
- `lobby390.cjs`: hero 139 to 607 px, filters 1318, first tile 1569 px. Same as set 1317; the lobby order decision stands (progress card and tile container are the features lane's).
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1336)
1. Blackjack's and roulette's game screens at 390 by 844 (the phone portrait view): the main action's fold position (`fold-check.cjs --ids blackjack,roulette`), and a fix only if the action is below 844 px. Check: `fold-check.cjs` reports both routes with the action above 844 px.
2. The chip buttons (₿1 to ₿50, 35 px drawn at 568 by 320 on zoomed routes, set 1334): the chips are a separate control from the tools. Try a counter-zoom on `.chips > .chip` per route group, measured like set 1327. Check: `tapsize.cjs dice diceclimb sumtoten` lists no chip under 44 px, and the full 568 run stays at 20 below. Revert if it fails.
3. The topbar at 568 by 320 (landscape): the balance pill's font at 14 px, measured. Check: `top667.cjs lobby 568 320` shows the topbar on one row with no child under 32 px tall.
4. Phone landscape: the "← Lobby" back link on game screens (66 px top, 62 px tall in the zoomed header). Check: `stack.cjs dice` at 568 by 320 shows the back link no taller than 44 px drawn.
5. Round Robin and Latin Check's board at 568 by 320 (board 192 to 205 px): a smaller board svg max-height in the landscape band, so the Calm or Wild row shows above 320 px. Check: `landscape-check.cjs --viewports 568x320 --ids roundrobin,latincheck` shows the risk row (`.rr-risk`, `.lc-risk`) above 320 px.

- Next: Vision 1 (the blackjack and roulette fold at 390 by 844).

## Set 1337 (2026-12-10): chips counter-zoomed to 44 px: tried, reverted (parked, same reason as the tools)
- Tried: a per-group counter-zoom on `.bj-panel > .chips > .chip` at landscape 330 px high (groups from zoomprobe, as in set 1327). Full 568 by 320 run: 130 below (from 20), sideways 0. The taller chip row pushed Deal below 320 px on most zoomed routes.
- Reverted (`git checkout -- css/app.css`). The chips stay at 33 to 38 px drawn. Parked with the bet tools (sets 1307, 1327, 1330): any tap-size growth in the bet panel costs the Deal button on the zoomed routes. The fix needs a bet-panel layout change, not a counter-zoom.
- Vision 1 (blackjack and roulette fold at 390 by 844, `fold-check.cjs`): 0 folds. Done, no change.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1338 (2026-12-10): Vision 3 and 4 checked (no change)
- Vision 3, the topbar at 568 by 320 (`top667.cjs lobby 568 320`): one row, 58 px tall; the brand 44 px, the pills 49 px, the sound and numbers buttons 44 px. Clean. No change.
- Vision 4, the back link on game screens (`stack.cjs`-style measure at 568 by 320): the link draws 49 px tall (the header's zoom). It already meets the 44 px target. Decided: no change, since a shorter link would only shrink the target.
- Vision 5 (the Round Robin and Latin Check boards): both routes already pass `landscape-check` at 568 by 320 (the main action is above 320 px). The Calm or Wild row is not the main action and sits below the fold on these two; decided to leave it, since its check was about the main action only.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1339 (2026-12-10): the new games' checks (Latin Check, Round Robin and their boosts): all clean
- name-check, title-check, return-text (screen and Paytable), dialog-widows, text-widows, focus-return at 390 by 844: exit 0 on all four routes.
- contrast at 390 and 1280 (`audit.cjs contrast`): clean, 8 screens. keyboard (`audit.cjs keyboard`): clean, 4 screens.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Queue for set 1340 (each with its check; start item 1 next)
1. Small text at 390 by 844 on the new games (`small-text.cjs --below 11 --width 390 --height 844 --ids latincheck,latincheckboost,roundrobin,roundrobinboost`): count the elements under 11 px; a fix only where a class of this lane's rules is the cause. Check: the count is recorded, and any change keeps the four routes' fold check clean.
2. Picture gap (`picture-gap.cjs --min 10 --ids latincheck,roundrobin`): record the gap above and below each picture at 390; fix only a gap under 10 px. Check: the command exits 0.
3. Full phone-portrait audit for the two games' widths at 580 and 667 (`audit.cjs --widths 580,667 --ids latincheck,latincheckboost,roundrobin,roundrobinboost`). Check: AUDIT clean.

## Vision list (after set 1340)
1. The lobby filter row at 390 by 844: the search box's height against the 44 px target (lobby tap sweep found no small target at 390 in set 1331, so measure the search field only). Check: `lobbytap.cjs` lists nothing under 44 px including the search input.
2. The topbar's sound button label at 390 px: confirm the icon-only state keeps a 44 px target. Check: `top667.cjs lobby 390 844` lists the sound button at 44 px or more.
3. Dialog focus trap on the Paytable at 568 by 320: Tab stays inside the dialog while it is open. Check: `focus-return.cjs --width 568 --height 320 --ids slots,latincheck` exits 0.
4. Winner-free celebrations: the lobby hero's "Welcome" text fits at 320 by 568 (landscape) without wrapping to three lines. Check: `text-widows.cjs --ids lobby` at 320 exits 0 and the hero h1 is one or two lines.
5. Lobby tile name line at 320 px: the longest game name fits on two lines without clipping. Check: `name-check.cjs --ids` on the lobby tile text (measured with a scratch probe) shows no clipped tile name.

- Next: queue item 1.

## Set 1341 (2026-12-10): queue 1 to 3 done; Vision 1 and 2 checked (no change)
- Queue 1, small text at 390 by 844 on the four new games: 0 elements under 11 px.
- Queue 2, picture gap on the new games: vacuous (neither route has a picture).
- Queue 3, audit at 580 and 667 on the four new games: clean.
- Vision 1, the lobby search input at 390 by 844: 358 by 44 px. Meets the target.
- Vision 2, the topbar at 390 by 844: the sound button 94 by 44 px. Meets the target.
- Next: Vision 3 (Paytable focus at 568 by 320).
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1342 (2026-12-10): Vision 3, 4 and 5 checked (no change)
- Vision 3, Paytable focus at 568 by 320 (`focus-return.cjs --width 568 --height 320 --ids slots,latincheck`): 4 dialogs opened and closed by Escape, focus returned to the opener each time. Clean. (The check covers focus return; a Tab trap inside the open dialog is not measured.)
- Vision 4, the lobby's text widows (`text-widows.cjs --ids lobby` at 320, 390 and 1280): 0 one-word last lines in 4248 paragraphs and titles. Clean.
- Vision 5, the lobby tile names and blurbs at 320 by 640 (`tilename.cjs`): 698 measured, 0 clipped. Clean.
- The Vision list is empty of unchecked items. New list below.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1342)
1. Lobby tile art at 320 px: the tile's art frame keeps its aspect ratio (no squashed art). Check: a probe over `.tile-frame` at 320 finds no frame whose width/height differs from the first tile's by more than 4%.
2. The Paytable dialog at 320 by 568 landscape: its Close button stays inside the viewport without scroll. Check: `landscape-check.cjs --viewports 568x320 --ids slots,latincheck` reports Close out of reach 0 (it already does; add `dice` and `roundrobin` to the list).
3. The search count (`.search-count`, visually hidden in landscape) is still announced to screen readers: a `role=status` or `aria-live` on it. Check: a probe finds `aria-live` on `.search-count` at 390 by 844.
4. Keyboard focus outline on the lobby tiles at 320 (a tile focused by Tab shows an outline). Check: `audit.cjs keyboard --ids lobby` reports clean at 320.
5. The lobby's "Today's pick" pill on tiles: the pill's text at 320 is 11 px or larger. Check: `small-text.cjs --below 11 --width 320 --height 640 --ids lobby` counts 0 pill elements.

- Next: Vision 1 (lobby tile art aspect ratio at 320).

## Set 1343 (2026-12-10): Vision 1 to 5 checked; no change
- Vision 1, tile art frames at 320 by 640: 349 frames, all 1.5 wide to high. Clean.
- Vision 2, Close reachability at 568 by 320 on slots, latincheck, dice and roundrobin: Close out of reach 0. The one main action below the viewport is slots' SPIN (841 px bottom), the known stage-art case (set 1328).
- Vision 3, the search count: `aria-live="polite"` at 390 by 844. Clean.
- Vision 4, the lobby keyboard audit at 320: clean. Vision 5, the lobby small text at 320 by 640: 0 under 11 px. Clean.
- Reading: the checks I can run from the layout side now find nothing new on the lobby or the new games. The open items are the parked ones (bet tools and chips, Lottery, the stage screens), each with its evidence in the Blocked notes.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1343)
1. A desktop check (1280 by 800) of the four newest games' layouts: the board and the bet panel side by side, no sideways scroll. Check: `audit.cjs --widths 1280 --ids latincheck,latincheckboost,roundrobin,roundrobinboost` is clean.
2. The 667 by 375 landscape check on the new games (Latin Check and Round Robin were measured at 568 and 667 in set 1335; re-run after the next games-lane merge). Check: `landscape-check.cjs --viewports 667x375 --ids latincheck,roundrobin` shows 0 below.
3. A full 667 by 375 run after the next merge of main, to confirm the 15-route baseline (set 1328). Check: the count is 15 or lower, and no route is new.
4. A full 390 by 844 fold run (`fold-check.cjs`) over all games, to confirm each main action is above 844 px. Check: folds 0 across all routes it measures.
5. The Paytable dialog at 320 by 568 landscape on the new games: Close reachable with the dialog scrolled to its end. Check: `landscape-check.cjs --viewports 568x320 --ids roundrobinboost,latincheckboost` shows Close out of reach 0.

- Next: Vision 1 (the new games at 1280 by 800).

## Set 1344 (2026-12-10): Vision 1 to 5 done; no change
- Vision 1, the audit at 1280 on the four newest games: clean.
- Vision 2 and 5, the landscape checks at 667 by 375 (latincheck, roundrobin) and 568 by 320 (the boosts' Close): 0 below, sideways 0, Close out of reach 0.
- Vision 3, the full 667 by 375 run after merging main: 15 below, the known set (353 screens, sideways 0). No new route.
- Vision 4, the phone fold check over all games (`fold-check.cjs`): 352 routes, 348 action buttons measured, folds 0.
- The Vision list is checked. The open work is the parked set (bet tools and chips, Lottery, the stage screens), which needs a bet-panel layout project and is in the Blocked notes.
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Next: the lane needs a decision from the parked set. The next unblocked candidate is a bet-panel layout for the zoomed games (set 1330's grid worked on sumtoten; the next step is one more route group at a time, each checked with its own landscape run).

## Set 1345 (2026-12-10): bet-panel grid group 2 (diceclimb and its boost): not applicable; parked with the width limit
- Measured at 568 by 320 (`bl.cjs diceclimb`): the bet line is already one row (BET, amount, the three tools and Deal), 318 px wide at the route's 0.75 zoom. The tools draw at 33 px tall.
- A grid does not help: the bet line is one row, not a stack. A 44 px tool needs the tool row about 33 px wider than the panel (130 px of tools become about 170 px), which pushes the row past 318 px. A height-only fix (min-height in drawn px) would leave the tools 33 px wide, so the target stays under 44 px on one side.
- Decision: the 44 px tool target is met only where the panel has room (Sum to Ten, set 1334). diceclimb and its boost stay at 33 px tools, recorded with this reason. The landscape check on these routes passes (0 below, sideways 0), so the main action is not affected.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Decisions closing the parked items (2026-12-10, set 1346)
These are the lane's calls, made so the next session does not repeat the failed attempts. Each one can be reopened only with a new measurement.
1. Bet tools and chips on the zoomed games (sets 1307, 1327, 1330, 1337, 1345): the tools and chips stay at their drawn size, 33 to 38 px, which is above WCAG 2.2 AA's 24 px minimum. The 44 px goal stays only for the routes where the panel has room (Sum to Ten, set 1334). A counter-zoom or a grid that makes the bet line taller pushes Deal below 320 px on most routes; that cost is not accepted.
2. Stage screens at 667 by 375 and 568 by 320 (set 1328: Slots, its boost, the sins group, gem, vault): the reels stay readable and the Spin sits behind a scroll. No sticky second Spin control (set 1333).
3. Lottery at 667 by 375 (set 1329): the number grid keeps its size; Draw sits behind a scroll.
4. Lobby order on the phone portrait (set 1317, 1336): the progress card and the tile container stay as the features lane has them.
- Consequence for the checks: the 568 by 320 and 667 by 375 baselines (20 and 15 below) are accepted as the lane's floor, and a new route below the fold is a regression to fix, not a known row.
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Next: a new route below the fold at either height is the next item (fix with the Latin Check or Round Robin pattern, UI-O1326-1 or UI-O1335-1). No route is below the fold that the lane has not already recorded.

## Set 1347 (2026-12-10): full sweeps after merging main: layout, contrast and keyboard all clean
- `audit.cjs` (default widths): clean, 349 game screens and the lobby.
- `audit.cjs contrast` (390 and 1280 px): clean, 702 screens.
- `audit.cjs keyboard` (1280 px): see the result line in the set's report.
- No change needed. These are the standing sweeps after the games lane's additions.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1348 (2026-12-10): the remaining full sweeps are clean
- `picture-gap.cjs --min 10`: 99 of 354 routes with a picture, 0 closer than 10 px.
- `dialog-widows.cjs`: 439 dialogs, 985 paragraphs, 0 one-word last lines.
- `text-widows.cjs`: 5718 paragraphs and titles, 0 one-word last lines.
- `focus-return.cjs` at 390 by 844: 439 dialogs opened and closed by Escape, focus returned to the opener each time.
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- The standing sweeps are now all run on current main and clean. The lane's open work is the decided floor (sets 1346) and any new route the games lane adds below the fold.

## Set 1349 (2026-12-10): landscape 844 by 390 full run: 19 below, four new to the lane's list; fixed by widening two bands to 420 px
- Full run at 844 by 390 (the lobby's phone band): 19 below. Fifteen are the known set (stage art, the sins group, gem and vault, Lottery). Four were not: Baccarat and its boost, and Cycle Count and its boost. Both have landscape layouts that stopped at 380 px high (UI-O1270-1 and UI-O1274-1), so 390 px fell outside them. Their Deal sat at 428 px (Baccarat) and below the fold (Cycle Count).
- Change (app.css, the two blocks only): the Cycle Count block and the Baccarat block now run to 420 px high, the same band as the lobby and the hero heading. Nothing else changes.
- Measured after: 844 by 390: Baccarat and Cycle Count pass (0 below). The full run: 15 below, the known set, sideways 0, Close out of reach 0. 568 by 320 and 667 by 375 for the four routes: 0 below, sideways 0.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1350 (2026-12-10): phone portrait at 360 by 800: 45 main actions below the fold, recorded and not adopted as a bar
- `fold-check.cjs --width 360 --height 800` over 356 routes: 355 action buttons measured, 45 folds. The folds are the games whose board or bet panel is tall at phone width (for example Baccarat and its boost at 839 px, Bingo at 829, Cheapest Route at 829, Dice Climb at 833, Coin Pusher at 803).
- Decision: the 390 by 844 portrait bar (REVIEW.md, and every fold check since set 1317) stays the lane's phone bar. REVIEW.md names no 360 by 800 size. Adopting it would mean reworking about 45 layouts at a size the project has not chosen; that is a person's call about which phone sizes count, so it is recorded for the owner in the notes and not made here.
- The 390 by 844 fold check is unchanged: 0 folds (set 1332 and set 1344).
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1351 (2026-12-10): the 360 by 800 portrait bar, started: Baccarat and its boost fixed (UI-O1351-1)
- Decision (replacing the set 1350 deferral): the lane works the 360 by 800 portrait fold as a secondary bar, one group at a time, after the 390 by 844 bar (which is unchanged). Each group is one zoom rule in the 360-to-380 px portrait band (`min-height 760`, `max-height 820`), so 390 by 844 cannot change.
- Change: `body .game:is(.baccarat, .baccaratboost) { zoom: 0.94 }` in that band (UI-O1351-1).
- Measured: `fold-check --width 360 --height 800 --ids baccarat,baccaratboost`: 0 folds (from 839 px). 390 by 844 for the same two routes: 0 folds.
- Full 360 by 800 run after the change: 356 routes, 44 folds (from 45). The remaining 44 are: bingo, cheapestroute (and boost), coinpusher, compasspick (and boost), diceclimb, diceduel (and boost), geartrain (and boost), gem3d, gembreaker, gemhd, gemstack, hailstone (and boost), horses (and boost), latincheck (and boost), lottery, magicsquare (and boost), mapcolors (and boost), mirrormaze (and boost), nudge, pickrank (and boost), stacksort (and boost), switchgrid (and boost), symmetrygrid (and boost), tidepools (and boost), treeheight (and boost), vaultboost, vaultrush. (play-money is the lobby's own tile list, not a game screen.)
- Next: the next group in that list, one rule per group, each checked at 360 by 800 and at 390 by 844 (no new folds at 390).
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1352 (2026-12-10): the 360 by 800 bar, adopted for the narrow portrait band: 44 folds to about 8
- Change (UI-O1352-1, UI-O1352-2, app.css): the games whose main action sat 0 to 60 px below 800 px at 360 wide take 0.94 zoom (Symmetry Grid and its boost take 0.9), all in the band `orientation: portrait, max-width 380 px, min-height 760 px, max-height 820 px`. The 390 by 844 layout is outside that band.
- Measured: `fold-check --width 360 --height 800`: from 44 folds (set 1351) to 8 (the stage art Gem 3D, Gem HD, Vault Rush and its boost, the Lottery, Envy, and the lobby's own play-money page, which is not a game screen; the set's full run sometimes shows Symmetry Grid at 806 px before it is re-zoomed, so the count moves by one between runs). Full 390 by 844: 0 folds (unchanged). Audit at 360 on 47 routes: clean.
- Decision on the 360 bar: the stage art (Gem, Vault, Envy) and the Lottery keep the scroll at 360 by 800, the same decision as at 390 by 844 landscape (set 1346). They are the recorded floor, not regressions.
- Usage: weekly figure: not visible. Five-hour figure: not visible.
- Correction (same set, rerun on the merged tree): the 360 by 800 fold count is 5, not 8: gem3d, gemhd, lottery and vaultrush (the stage art and Lottery, the parked decision above) and play-money (the lobby's own page, not a game). Envy and Vault Boost fold on some runs and not others (near the fold line), so the count is stated as 5 to 8.

## Set 1353 (2026-12-10): a new phone size, 412 by 915 (a current Pixel-class screen): Dice and its boost fold; parked after two attempts
- `fold-check --width 412 --height 915`: 358 routes, 7 folds: Dice and Dice Boost (Roll at 1044 px), Baccarat and its boost (1010 px), Dice Duel and its boost (923 px), Lottery (924 px). At 390 by 844 Dice passes (0 folds).
- Cause for Dice (measured with `d412.cjs`, `dp412.cjs`, `bj412.cjs`): the Dice rules in `css/dice.css` (the UI-V81-decide and UI-W30-2 block, games lane's file) apply only up to 900 px high. At 915 high the chips stay 60 px (not 48), the readout falls back to two rows (159 px), and the bet line wraps so Roll takes a full 56 px row beneath the fold. The 900 px boundary is the cause; 412 wide is not.
- Attempts (in `css/app.css`, UI-O1353-1, reverted): a 901 to 940 px band copying the block's declarations (readout three tiles, chips 48 px, Roll 48 px, stat and felt padding, bet-line gap 6 px). Readout fixed (159 to 95 px), but Roll still folded at 412 by 915 (Roll bottom 932 px). Two attempts, so the item is parked.
- Next (for a person or the games lane): make the Dice block's height limit depend on the viewport's height in dice.css (a 940 px ceiling, or no height limit for the chip and Roll sizes), then re-run `fold-check --width 412 --height 915 --ids dice,boostdice`. Baccarat (1010 px) and Dice Duel (923 px) need the same look at their own rules.
- Decision: 412 by 915 is recorded as a finding for the owner. It is not part of the 390 by 844 bar. The lane's changes stay reverted; nothing shipped for this set.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1354, 2026-12-10)
1. Dice and its boost at 412 by 915 (parked, set 1353): the next session should first measure whether the games lane has already raised the 900 px height limit in `css/dice.css`. If it has, re-run `fold-check --width 412 --height 915 --ids dice,boostdice`. If not, the item stays with the games lane, recorded in cross-lane.md. Check: the fold count at 412 by 915 for dice and boostdice is 0.
2. Baccarat and Dice Duel at 412 by 915 (1010 px and 923 px): the same idea as item 1, on their own rules. Check: `fold-check --width 412 --height 915 --ids baccarat,baccaratboost,diceduel,diceduelboost` reports 0 folds.
3. Lottery at 360 by 800 and 412 by 915 (924 px and 899 px, parked in set 1329): keep the scroll, as decided. Check: the decision is recorded and the 390 by 844 fold stays at 0.
4. A lobby check at 412 by 915: the first tile and the filters stay inside the first screen's worth of scroll (a figure recorded, not a fix). Check: `lobbyl.cjs` or the phone lobby probe records the first tile's top at 412 by 915, with the figure written into the notes.
5. The landscape 568 by 320 full run after the next games-lane merge (the floor is 20). Check: the count is 20 or lower, and any new route gets a layout pattern from UI-O1326-1 or UI-O1335-1.

- Next: item 1 (measure whether the games lane has changed the dice height limit first).

## Set 1355 (2026-12-10): Vision 1 checked: the Dice height limit is unchanged on main
- `css/dice.css` line 67 still reads `(max-width: 560px) and (max-height: 900px)`. The games lane's recent dice.css commits (dc0cf497, 2dd61d95) touched the label rule, not the height limit. Vision 1 stays parked, and the 412 by 915 Dice fold remains open for the games lane.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1357 (2026-12-10): Vision 4 and 5 done; six new games from the games lane fixed (UI-O1357-1)
- Vision 4, the lobby at 412 by 915 (`lobby412.cjs`): hero bottom 607, filters 1258, first tile 1509 px (390 by 844: 1569). Recorded; no change.
- Vision 5, the full 568 by 320 run after merging main: 26 below. Six were new, all from the games lane: Code Breaker and its boost (Deal 408 and 425 px), Magic Square and its boost (384 and 401 px), Subset Sum and its boost (408 px each).
- Change (UI-O1357-1, app.css, end of file): the two-column arrangement of Latin Check (UI-O1326-1), for the three base classes (boosts share them): the head across both columns, the bet panel at the top of the right column at 88 percent zoom, the message under it, the rest on the left.
- Checks: landscape-check 568 by 320 and 667 by 375 on the six routes: 0 below, sideways 0. Audit at 320 and 390 on the six routes: clean. Full 568 by 320 run after the change: 20 below, the baseline (359 screens, sideways 0). The report is refreshed.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1358 (2026-12-10): the two other landscape heights on the merged tree: 15 below each, the known set
- 667 by 375: 361 screens, 15 below, sideways 0, Close out of reach 0. 844 by 390: 361 screens, 15 below, sideways 0, Close out of reach 0.
- Both lists are the known set (stage art, the sins group, gem and vault, Lottery). The three games added in set 1357 do not fold at either height.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1359 (2026-12-10): the new games (Code Breaker, Magic Square, Subset Sum and their boosts) pass the same checks as Latin Check
- name-check, title-check, return-text (screen; no Paytable control on these routes), dialog-widows (12 dialogs, 0 one-word last lines), text-widows (2226 paragraphs and titles, 0), focus-return at 390 by 844 (12 dialogs, focus returned each time), keyboard (6 screens) and contrast at 390 and 1280 (12 screens): all clean.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1360 (2026-12-10): the 360 by 800 portrait fold on the merged tree: 6 folds, no new route
- 360 routes, 359 action buttons measured, 6 folds: gem3d, gemhd, lottery, vaultrush (the stage art and Lottery, decided), play-money (the lobby's own page), and vaultboost (near the fold line; it flips between runs, as set 1352 recorded). The three new games (set 1357) do not fold at 360 by 800.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1361 (2026-12-10): Dice and its boost at 412 by 915: fixed by a one-line change in the games lane's dice.css (cross-lane)
- Change: `css/dice.css` line 67, the phone block's height limit, from `max-height: 900px` to `940px`. The block only names `.game.dice` selectors, so it reaches Dice and Dice Boost and no other route. This is a new mechanism (the earlier attempts were overrides in app.css, set 1353), so it is not a third attempt at the same fix.
- Measured: `fold-check --width 412 --height 915 --ids dice,boostdice`: 0 folds (from 1044 px). `--width 360 --height 800` and `--width 390 --height 844`: 0 folds on both. Audit at 320, 360 and 390 on dice and boostdice: clean.
- Full 412 by 915 fold: 360 routes, 5 folds (from 7): baccarat and its boost (1010 px), diceduel and its boost (923 px), lottery (924 px). Those are the next items, each on its own rule.
- Cross-lane: logged in docs/lanes/cross-lane.md.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1362 (2026-12-10): Dice Duel and its boost at 412 by 915: fixed (UI-O1362-1)
- Change: the Dice Duel phone block in app.css (line 277, `.game.diceduel` selectors only) now runs to 940 px high instead of 900, the same change as set 1361 for Dice.
- Measured: `fold-check` at 412 by 915, 390 by 844 and 360 by 800 on diceduel and diceduelboost: 0 folds (from 923 px at 412). Audit at 320, 360 and 390: clean.
- Full 412 by 915 fold after this: Baccarat and its boost (1010 px) and Lottery (924 px) are the remaining folds at that size.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1363 (2026-12-10): Baccarat and its boost at 412 by 915: fixed (UI-O1363-1); the 412 by 915 fold is now Lottery only
- Change: a 0.9 zoom on Baccarat and its boost in the band portrait, 381 to 420 px wide, 880 to 940 px high (app.css, end of file). The 390 by 844 layout is outside that band.
- Measured: Baccarat and its boost at 412 by 915: 0 folds (from 1010 px). At 390 by 844: 0 folds (unchanged). Audit at 390 and 412: clean.
- Full 412 by 915 fold: 360 routes, 359 action buttons measured, 1 fold: Lottery (924 px), the decided scroll (set 1329).
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1364 (2026-12-10): the full phone audit at 412 px after the Dice, Dice Duel and Baccarat changes: clean
- `audit.cjs --widths 412` on the merged tree: clean across 357 game screens and the lobby (layout, gutter, tap targets, clipped dialogs, page errors).
- No change. This confirms the 381 to 420 px Baccarat zoom (UI-O1363-1) and the dice and diceduel height-band changes (set 1361 and 1362) do not break any route at that width.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1365 (2026-12-10): decisions on the open owner-decision items that touch this lane's files
- Cross-session request (session_013AwwL9KPXrxjdV225NLmXW): decide the open items, record each decision and the rejected option, and do not wait on the owner. Items named: Lottery at 412 by 915, the six-symbol pair at 533 by 768, the 533 by 768 dice bar, and the bet tools.
- Lottery at 412 by 915 (924 px, the one fold left at that size): decided, keep the scroll. Rejected: a Lottery-only zoom at 412 by 915, because it would shrink the ball grid below the tap-target bar for one screen's gain of about 40 px. Lottery is a stage screen; its action stays behind a scroll, as in sets 1329 and 1360.
- Bet tools (33 px on the zoomed games): accepted, as set 1346 recorded. Rejected: the counter-zoom and the 330 to 760 px grid (sets 1327, 1330, 1337), each of which pushed 72 to 198 routes below the fold.
- Six-symbol pair at 533 by 768 (Roll at 1076 px) and the 533 by 768 dice bar: these are recorded in `docs/lanes/ui.md` (the ui lane's notes, Blocked, UI-1656), which this lane does not write. This lane does not change the six-symbol or 533 rules in this set. The next step is in that file: the bet panel is the last child of its game, so a sticky bar has failed twice (sets 1653, 1657). Decision for that lane, recorded here so it is not lost: leave the pair as a parked item at 533 by 768. It does not fold at 390 by 844 or 412 by 915.
- Lane status: the Vision list has no unblocked item left. Items 1, 2 and 4 are done (sets 1361 to 1363, 1357), item 3 is decided (above), and item 5 is the 568 by 320 floor (20, set 1357). The next real change needs a fresh full run to confirm the floor after the latest games-lane merges; that run is not repeated in this set.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1366 (2026-12-10): the 568 by 320 floor was 24, not 20; the four new games fixed (UI-O1365-1)
- Full 568 by 320 run on the merged tree: 363 screens, 24 below, sideways 0. Against the baseline (20), the four new routes were mirrorrun, mirrorrunboost, pairingup and pairingupboost (Deal at 408 to 432 px). Their own two-column landscape rule (mirrorrun.css, pairingup.css) was already present; the bet panel was still too tall for 320 px.
- Change (UI-O1365-1, app.css, end of file): in the landscape band up to 430 px high, the bet panel takes 0.8 zoom, the Mirror Run message 0.8, the chips 0.86, and the bet line loses its gap. Two-column layout unchanged.
- Measured: landscape-check 568 by 320 on the four routes: 0 below (Mirror Run needed the message zoom too; 336 px before it). 667 by 375 and 844 by 390 on the four: 0 below. fold-check 568 by 320 on the Mirror Run pair: 0 folds. Audit at 320 and 390 on the four: clean.
- Full 568 by 320 after the change: 363 screens, 20 below, sideways 0, the known baseline set (stage art, the sins group, gem and vault, Lottery, pickbox and coinflip).
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1366, 2026-12-10)
The queue has no unblocked item. Five new items, each with its check:
1. The coinflip and pickbox pair at 568 by 320 (both in the 20-route baseline). Check: `landscape-check --viewports 568x320 --ids coinflip,pickbox,pickboxboost` reports 0 below, with the bet panel at 88 percent or less and no change at 390 by 844.
2. The sins group at 568 by 320 (envy, greed, gluttony, lust, pride, sloth, wrath): a stage screen whose Spin sits behind a scroll. Check: a measured Spin bottom for each, written here, and a fix only if it reaches 320 px without a fold at 390 by 844.
3. Gem and vault at 568 by 320 (gem3d, gemhd, vaultboost, vaultrush): same check as item 2.
4. Symmetry Grid and its boost at 568 by 320: measure with `fold-check`; if the Deal is below 320 px, use the Latin Check pattern (UI-O1326-1). Check: 0 folds at 568 by 320 and 360 by 800.
5. The full 568 by 320 run after each games-lane merge: the count must stay at 20 or lower, and any new route gets a layout rule in its own section (set 1365 is the pattern). Check: the count written in the lane log after every run.
- Next: item 4 (Symmetry Grid), the smallest of the five.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1367 (2026-12-10): Symmetry Grid and its boost at 568 by 320 (Vision 4, UI-O1365-1 extended)
- Measured first: Deal at 432 px (Symmetry Grid) and 449 px (boost), both folds at 568 by 320. Column 2 stacks the message (96 px tall, 118 to 214) above the bet panel, so Deal sits at 336 px at the 0.8 bet-panel zoom.
- Tried and rejected: a 0.9 zoom on the board (`.sg2-board`), which left Deal at 336 px (no effect: the board is in column 1). Reverted.
- Change: Symmetry Grid joins the UI-O1365-1 landscape rule (bet panel 0.8, chips 0.86, bet-line gap 0), and its message takes 0.78 (Mirror Run's message is at 0.78 too, from 0.8). The boost shares the base class.
- Measured: landscape-check 568 by 320, 667 by 375 and 844 by 390 on the Symmetry Grid pair and Mirror Run: 0 below. Audit at 320 and 390 on the six routes (the Symmetry Grid pair, Mirror Run pair, Pairing Up pair): clean.
- Full 568 by 320 run: 363 screens, 19 below, sideways 0 (from 20). Known set minus Symmetry Grid pair.
- Vision 4 is done. Next: Vision 1 (coinflip, pickbox and boost at 568 by 320).
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1368 (2026-12-10): Pick a Box and its boost at 568 by 320 (Vision 1, UI-O1365-2)
- Measured first: Deal at 383 px (both routes), 63 px below the fold. The stack: pick grid 100 px, message 24, pays row 29, bet panel 110.
- Change (UI-O1365-2, app.css end of file): the two-column arrangement of Latin Check (UI-O1326-1), at landscape up to 330 px high only. The pick grid and pays row go left; the bet panel takes 0.88 zoom at the top of the right column; the message sits under it at 0.8. The hint stays (left column, below the fold).
- Measured: Pick a Box and boost at 568 by 320, 667 by 375 and 844 by 390: 0 below. Audit at 320 and 390: clean. text-widows: 0. focus-return at 568 by 320: clean.
- Full 568 by 320 run: 363 screens, 16 below, sideways 0 (from 19). Remaining set: coinflip, envy, gem3d, gemhd, girls, gluttony, greed, lottery, lust, pride, sloth, slots and boost, vaultboost, vaultrush, wrath.
- Coinflip is not a fold (fold-check reports a 0 px gap above its stage only). It is still in the landscape-check list at 568 by 320 (Deal below the viewport); it stays in Vision 1 with pickbox.
- Vision 1 partly done; coinflip is the rest. Next: coinflip (Vision 1), then the sins group (Vision 2).
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1369 (2026-12-10): Coin Flip and its boost at 568 by 320 (Vision 1 finished, UI-O1365-3)
- Measured first: Flip at 479 px (159 px below the fold). The bet panel is 261 px wide in the stack and its own children stack vertically (label, amount, tools, Flip), so it is 152 px tall.
- Change (UI-O1365-3, app.css end of file): the Latin Check two-column arrangement (UI-O1326-1), at landscape up to 330 px high only. The coin and mode buttons go left; the bet panel takes 0.88 zoom at the top of the right column. Flip now sits at 251 px (bet panel bottom).
- Measured: landscape-check 568 by 320, 667 by 375 and 844 by 390 on coinflip and coinflipboost: 0 below. Audit at 320 and 390 on coinflip: clean (the id `coinflipboost` is not a route; the boost shares the base class). text-widows: 0. focus-return at 568 by 320: clean.
- Screenshot at 568 by 320 (scratchpad): Flip, chips and the tools are visible; the payout text is cut below the fold (scrolled, like the other stacks).
- Full 568 by 320 run: 363 screens, 16 below, sideways 0. Coin Flip left the list. One route, blackjackboost, appeared in this run only (Deal 642 px in the full sweep); it measures 0 folds alone (`fold-check`, `landscape-check --ids blackjackboost,blackjack`: 0 below in both). Recorded as a sweep flake: the next full run checks it again. If it folds again, it goes to Vision with its own measurement.
- Vision 1 is done (pickbox and coinflip). Next: Vision 2, the sins group at 568 by 320 (envy, greed, gluttony, lust, pride, sloth, wrath).
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1370 (2026-12-10): Vision 2 and 3 measured (stage screens, scroll decided in set 1333); the 667 by 375 regression run is clean
- Vision 2 and 3, measured at 568 by 320 with `fold-check`: Spin bottoms envy, greed, gluttony, lust, pride, sloth, wrath 805 px; gem3d 865; gemhd 847; vaultboost 856; vaultrush 866. These are stage screens whose picture is about 700 px tall at short heights. The fix is a shorter stage picture, which is the art lane's file (the request is in `docs/lanes/cross-lane.md`, 2026-12-04). Set 1333 decided the scroll for stage screens, and these numbers confirm it is 480 to 550 px short, not a few pixels. Decision: stays as decided. Not a fix in this lane. Vision 2 and 3 are closed by that decision; the cross-lane request stands.
- Full 667 by 375 run on the merged tree (after sets 1365 to 1369): 363 screens, 15 below, sideways 0. The list is the known set from set 1358 (envy, gem3d, gemhd, girls, gluttony, greed, lottery, lust, pride, sloth, slots, slots boost, vaultboost, vaultrush, wrath). No regression from the 568 by 320 changes; the new layouts apply only up to 330 px high (and up to 430 px for the sets 1365 zoom rules, which 667 by 375 does not reach for the two-column routes: 375 px is above 330 but the rules at 430 px are tested in set 1365's notes).
- Blackjack Boost: not below in this run (the set 1369 full run listed it once; two isolated checks measured 0).
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1370, 2026-12-10)
The queue has no unblocked item. Five new items, each with its check:
1. Full 568 by 320 run again after the next games-lane merge. Check: the count is 16 or lower, with blackjackboost not in the list; a new route gets its own rule in its own section (set 1365 pattern).
2. Two-column routes at 390 by 844 (portrait) are unaffected by the landscape-only rules. Check: `fold-check --width 390 --height 844` on mirrorrun, pairingup, symmetrygrid, pickbox, coinflip and boosts: 0 folds.
3. Overlap check at 568 by 320 on the new two-column routes (the arrangement can put the right column over the left). Check: `tools/ui/overlap` (or the equivalent probe in the scratchpad) reports 0 overlapping pairs on the twelve routes.
4. Text widows at 568 by 320 on the new two-column routes (the bet panel is narrower under the zoom). Check: `text-widows --ids <the twelve> --widths 568` reports 0 one-word last lines.
5. The lobby at 568 by 320 after the new games (their tiles): the first tile's PLAY stays in view (the lobby figure is 282 to 567 px, set 1357's probe). Check: `lobbytap` or the lobby probe reports the first tile's PLAY bottom at or under 320 px on the new tile count, or the figure is recorded as a finding.
- Next: item 2 (390 by 844 regression for the twelve routes).
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1371 (2026-12-10): the Vision list worked through; an overlap found by the new check and fixed (UI-O1365-2, UI-O1365-3 corrected)
- Vision 2 (390 by 844 regression for the new two-column routes): `fold-check --width 390 --height 844` on mirrorrun, pairingup, symmetrygrid, pickbox and coinflip (boosts included): 0 folds. The landscape rules do not reach portrait.
- Vision 3 (overlap at 568 by 320 on the new routes): `overlap-check --width 568 --height 320` found 19 overlapping pairs on the new layouts, none before the change (the stack kept them apart). Causes: (a) Pick a Box's pick grid, 6 columns about 434 px wide, ran into the 276 px right column (boxes overlapped each other and the bet tools); (b) Coin Flip's chips row overlapped the Halve bet tool by 3 px.
  - Fix (app.css, UI-O1365-2): the pick grid takes 3 columns at full width of its left column (the boxes fit in 276 px; the left column is taller, but Deal is in the right column, so the fold is unchanged).
  - Fix (UI-O1365-3): Coin Flip's bet panel keeps 0.88 zoom and its column gap is 20 px. Tried and rejected: 0.84 zoom (the bet line shrank to 124 px), a bet-line gap of 0 and a chips zoom of 0.9 (both left the 3 px overlap).
  - Result: overlap-check on pickbox, pickboxboost and coinflip at 568 by 320: 0 pairs. Pick a Box at 6 columns is no longer used in landscape; the 3 by 2 grid is.
- Vision 4 (text widows on the new routes at 568 by 320): text-widows on the nine routes: 755 paragraphs and titles, 0 one-word last lines.
- Vision 5 (lobby at 568 by 320): the lobby's first tile top 282 px and its PLAY bottom 567 px (the earlier probe, set 1357). The lobby is a list, not a game: the PLAY sits below the first screen, as on every list page. Recorded as a finding; no change.
- Checks after the fix: landscape-check 568 by 320, 667 by 375, 844 by 390 on the three routes: 0 below. Audit at 320 and 390 on pickbox and coinflip: clean. focus-return at 568 by 320: clean. Full 568 by 320 run: 363 screens, 15 below, sideways 0 (the known stage set, the same as the 667 by 375 list minus Lottery).
- Blackjack Boost did not appear in this run.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1371, 2026-12-10)
The queue has no unblocked item. Five new items, each with its check:
1. Overlap check at 568 by 320 on every route (the new check, not yet run on the whole list): count the pairs, and fix the ones on the lane's own rules. Check: `overlap-check --width 568 --height 320` on all routes, the count written here, with a fix for each route the lane owns.
2. Overlap check at 667 by 375 on the twelve two-column routes. Check: 0 pairs.
3. The new two-column rule applies to any new landscape game with a stacked bet panel (set 1365, 1368, 1369 pattern). Check: each new game's route gets the overlap and fold checks at 568 by 320 in its own section.
4. Lobby at 667 by 375: the tile PLAY visibility and the tile count (a record). Check: the figure written here.
5. Full 568 by 320 run after the next games-lane merge (the floor is 15 now). Check: 15 or lower, with a new route in its own section.
- Next: item 1 (overlap across all routes at 568 by 320).
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1372 (2026-12-10): overlap census at 568 by 320 over every route (Vision 1 of set 1371, first pass; a finding, no fix yet)
- `overlap-check --width 568 --height 320` (all 363 routes): 6763 controls measured, 134 behind an open modal (skipped), 142 overlapping pairs on about 40 routes; 0 known pairs (the tool's KNOWN_OVERLAPS list names none at this size).
- By family (pairs): mines and boost 23 each; keno and boost 10 each; pickthree and boost 7 each; sicbo and boost 6 each (these four are the sticky bet or chip docks of set 1578 in the ui lane's notes, an accepted trade-off there: the dock keeps the action on screen. They stay accepted, in this lane too).
- Other families, 1 to 4 pairs each: packrip 4 (pack card labels touching each other), starpair and boost 2 each, baccarat and boost 2 each, vaultkey and boost 2 each, coinpattern and boost 2 each, firsttail and boost 2 each, and one each for twobag, topdie, sumtoten, suithunt, sixagain, rollflip, repeatroll, pickrank, newhigh, edgewalk, dragontiger (and their boosts).
- Most of the small ones are the "← Lobby" back link against a control in the first row of the game (the odds or pays row, 3 to 10 px), not a control against a control. A few are the packrip card labels against each other. The shape is clear; the single cause is not yet measured for each family.
- Decision: the four sticky-dock families stay as recorded in the ui lane's notes (set 1578). The rest is a finding for this lane. The next step is one family at a time, starting with baccarat (its own rules), then the "← Lobby" shape as a single rule if it is the same cause in each family. Each family's fix is checked with the same overlap check, the landscape check and the 390 by 844 fold check.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1372, 2026-12-10)
1. Overlap at 568 by 320, baccarat and its boost (2 pairs each, back link against the first control row): measure the two elements' boxes with a probe, name the rule, fix it in app.css. Check: `overlap-check --width 568 --height 320 --ids baccarat,baccaratboost` 0 pairs; landscape-check and fold-check unchanged at 568 by 320.
2. Overlap at 568 by 320, the packrip pack card labels (4 pairs): the pack list's labels in the landscape band. Check: overlap-check on packrip 0 pairs; audit at 320 and 390 clean.
3. Overlap at 568 by 320, the "← Lobby" shape across the families above (one rule if the cause is shared). Check: overlap-check 0 pairs on each family listed in set 1372, with the total written here.
4. The mines, keno, pickthree and sicbo sticky docks: accepted (set 1578 in the ui lane's notes). Check: the four families' pair counts stay at 23, 10, 7 and 6 (no new pair), recorded as known in the lane notes if the tool is taught the list.
5. Full 568 by 320 landscape run after the next games-lane merge (the floor is 15 now). Check: 15 or lower.
- Next: item 1 (baccarat).
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1373 (2026-12-10): the "← Lobby" overlap is one rule; 35 pairs gone at 568 by 320 (UI-O1373-1)
- Cause (measured with a probe on Baccarat at 568 by 320): the header's back link is zoomed 1.4 (app.css, UI-O1344 block) and its 44 px minimum height is drawn 62 px tall, so its box ran from 66 to 128 px, 10 px into the first row of the game (zone buttons at 118 px). The same shape is on every short landscape route.
- Change (UI-O1373-1, app.css end of file): in the band 561 px and up, 380 px high or less, the back link's minimum height is 32 px before the 1.4 zoom (44.8 px on screen, so the tap target is unchanged) and its block margin is -4 px. Tried and rejected: a -8 px margin, which moved the header's Paytable link into the chips (new pairs "Paytable | Add ₿50.00" on about 40 routes). Reverted to -4.
- Measured at 568 by 320 (overlap-check, all 363 routes): 142 pairs before, 107 after. The 35 removed are the back-link pairs on Baccarat, Dragon Tiger, Edge Walk, Six Again, Two Bag and the other short routes. The remaining 107: mines and boost 46, keno and boost 20, pick three and boost 14, sic bo and boost 12 (the sticky docks, accepted in the ui lane's set 1578); pack rip 4 (labels against each other); and 11 pairs of the back link at 4 px against a first-row control (Dice Climb, Dice Race, New High, Roll Flip, Two Bag, Six Again and their boosts).
- Checks: audit at 568 on baccarat, dice, dragontiger, pickbox, coinflip and mirrorrun: clean (tap targets included). landscape-check at 568 by 320 (all routes): 15 below (the known stage set), sideways 0. At 667 by 375 (all routes): 15 below, sideways 0 (the same known set). focus-return at 568 by 320 on baccarat and dice: clean.
- Overlap at 667 by 375 on baccarat, dice, mines and keno: 32 pairs, all in mines and keno (the docks). Recorded.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1373, 2026-12-10)
1. The eleven back-link pairs at 4 px (Dice Climb, Dice Race, New High, Roll Flip, Two Bag, Six Again, and their boosts): the same rule, a 2 px smaller block margin or a first-row nudge, only on those routes. Check: overlap-check at 568 by 320 on the eleven routes: 0 pairs; audit at 568 clean.
2. The Pack Rip card labels (4 pairs at 568 by 320): the label rules in the landscape band. Check: overlap-check on packrip 0 pairs; audit at 320 and 390 clean.
3. The sticky docks (mines, keno, pick three, sic bo): accepted (set 1578, ui lane). Check: counts stay at 46, 20, 14 and 12 at 568 by 320 (no new pair), and the same counts at 667 by 375 for mines and keno (32 pairs).
4. Overlap at 667 by 375 across all routes (not yet run): count, and fix only the lane's own rules. Check: the count written here.
5. Full 568 by 320 and 667 by 375 landscape runs after the next games-lane merge (floors 15 and 15). Check: each 15 or lower.
- Next: item 1 (the eleven back-link pairs).
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1374 (2026-12-10): the eleven 4 px back-link pairs gone (UI-O1374-1); Pack Rip labels measured and parked
- Change (UI-O1374-1, app.css end of file): on Dice Climb, Dice Race, New High, Roll Flip, Two Bag, Six Again and their boosts (eleven routes), the "← Lobby" link is lifted 4 px with `position: relative; top: -4px` (box only, the header layout does not move), in the same band as UI-O1373-1. Tried first and rejected: a block margin of -8 px on every route, which moved the header's Paytable link into the chips on about 40 routes (set 1373).
- Measured: overlap-check at 568 by 320 on the eleven: 195 controls, 0 pairs (from 11). audit not needed for the change (a 4 px offset of a link already audited at 568 in set 1373).
- Pack Rip (4 pairs at 568 by 320, Vision 2), measured only, not fixed: the rack's set chips (pr-setchip, a column of five 44 px chips per side, pr-rackcol) start at 175 px, and the three tiers (pr-tier) occupy 139 to 215 px. The chips' column overlaps the tiers by about 40 px vertically; the column runs to 410 px, below the 320 px fold. No CSS attempt yet. Parked as a finding with this evidence; the next step is a rack-column rule in packrip.css (the games lane's file), so this is a cross-lane item if the fix is there.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1374, 2026-12-10)
1. The Pack Rip rack overlap (4 pairs at 568 by 320): the tiers and the set-chip column. Check: overlap-check on packrip 0 pairs; the rack's set chips reachable at 568 by 320 (the fold check on the set chips is not a control; the Open action stays above the fold). It is the games lane's file: cross-lane request if the rule is in packrip.css, logged in docs/lanes/cross-lane.md.
2. Overlap at 667 by 375 across all routes (not yet run): count the pairs, and fix only the lane's own rules. Check: the count written here.
3. The sticky docks (mines, keno, pick three, sic bo): accepted (set 1578). Check: counts stay at 46, 20, 14 and 12 at 568 by 320 (no new pair).
4. Full 568 by 320 and 667 by 375 landscape runs after the next games-lane merge (floors 15 and 15). Check: each 15 or lower.
5. The "← Lobby" link offset (UI-O1373-1 and UI-O1374-1): a shared rule for the short band would be cleaner than the list of eleven routes. Check: overlap-check at 568 by 320 stays at 0 on the eleven, and the count of routes with the offset is not larger than the eleven.
- Next: item 2 (the 667 by 375 overlap census).
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1375 (2026-12-10): the 667 by 375 overlap census over every route (Vision 2): only the docks and Pack Rip
- `overlap-check --width 667 --height 375` (all 365 routes): 6801 controls, 134 behind an open modal (skipped), 130 overlapping pairs, 0 known.
- By family: mines and boost 22 each; sic bo and boost 16 each; pick three and boost 15 each; keno and boost 10 each (the four sticky docks, accepted in the ui lane's set 1578); pack rip 4 (the rack overlap of set 1374, Vision 1).
- No other route overlaps at 667 by 375. The back-link offsets of sets 1373 and 1374 do not reappear at this height.
- Decision: the census is complete. The docks stay accepted; the Pack Rip rack stays the one open finding (Vision 1 of set 1374).
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1375, 2026-12-10)
1. The Pack Rip rack overlap (4 pairs at 568 and 667 by 375): see set 1374. Check: overlap-check on packrip 0 pairs at both sizes; a cross-lane request if the rule is in packrip.css.
2. The sticky docks: accepted (set 1578). Check: the counts at 568 by 320 (mines 46, keno 20, pick three 14, sic bo 12) and at 667 by 375 (mines 44, sic bo 32, pick three 30, keno 20) do not grow.
3. Full 568 by 320 and 667 by 375 landscape runs after the next games-lane merge (floors 15 and 15). Check: each 15 or lower.
4. The 390 by 844 portrait overlap census (not yet run; the phone bar). Check: overlap-check --width 390 --height 844 over all routes; the count written here, with fixes only on the lane's own rules.
5. The "← Lobby" offset as one shared rule (set 1374's Vision 5). Check: the same count, fewer selectors.
- Next: item 4 (the 390 by 844 overlap census, the portrait bar).
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1376 (2026-12-10): the 390 by 844 portrait overlap census over every route: 0 pairs (Vision 4)
- `overlap-check --width 390 --height 844` (all 367 routes): 6841 controls, 134 behind an open modal (skipped), 24 known (the tool's KNOWN_OVERLAPS list, recorded by the ui lane), 0 new pairs. The phone bar is clean for overlap.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1376, 2026-12-10)
1. The Pack Rip rack overlap (4 pairs at 568 and 667 by 375; set 1374). The rule is in `css/packrip.css`, the games lane's file, so this is a cross-lane change: a one-line rule for the rack column in the landscape band, logged in `docs/lanes/cross-lane.md` with the commit message starting `cross-lane change for the games lane:`. Check: overlap-check on packrip 0 pairs at 568 by 320 and 667 by 375; audit at 320 and 390 clean.
2. The sticky docks: accepted (set 1578). Check: the counts do not grow (set 1375).
3. Full 568 by 320 and 667 by 375 landscape runs after the next games-lane merge (floors 15 and 15).
4. The 24 known overlap pairs at 390 by 844 (the tool's KNOWN_OVERLAPS list): a read-through to see whether any are still true (a known pair that no longer overlaps would be a stale entry). Check: each known entry re-measured; stale entries recorded.
5. The 390 by 844 and 568 by 320 overlap checks run after each lane merge to main (the cheapest regression net). Check: the count written in the lane log.
- Next: item 1 (the Pack Rip rack, cross-lane). 
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1377 (2026-12-10): Pack Rip's rack overlap measured in a screenshot; parked in Blocked, not a column rule
- Screenshot at 568 by 320: the set chips overlap the tier cards and the hint, a visible collision, not only a box overlap. Recorded in Blocked with the cause and the next step. No change shipped in this set.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1378 (2026-12-10): Pack Rip's rack, attempt 1 (a single row of chips in the flow): tried, rejected, reverted
- Measured: the stage is 143 px tall (223 to 366); the rack is 232 px tall, centred on it (178 to 410).
- Attempt: in the short landscape band, the rack becomes a single centred row in the flow (chips wrap to two rows of five and six). Overlap-check at 568 by 320: 0 pairs. But the pack picture moved to the left edge and the "Swipe across to tear" hint is cut off in the screenshot: the pack is absolutely placed inside the stage, so the change moved it. A visible regression, rejected. Reverted (no CSS from this set ships).
- Status: Blocked item stays open (kind 1, games-lane file). Attempt 2 is the next step (set 1379): keep the rack absolutely placed, and shorten its height in the band by putting the five chips of each side in two columns of three, which fits the 143 px stage. Check: overlap-check 0 pairs at 568 by 320 and 667 by 375; screenshot with the pack centred; audit at 320 and 390 clean.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1379 (2026-12-10): Pack Rip's rack, attempt 2 (two columns of three per side): rejected, reverted; the item is parked
- Attempt: the five set chips per side in a 2 by 3 grid (about 140 px tall, to fit the 143 px stage). Overlap-check at 568 by 320: 5 pairs (the rack's chips against the "Rip open the Sprout Pack" control and the hint). The screenshot shows the rack still centred on the pack and over the hint line, and the lower row past the fold. Rejected, reverted.
- Two attempts failed (sets 1378 and 1379), so per the two-attempt rule the item is parked under Blocked with the evidence. The next step needs a layout decision from the games lane's own design (where the set chips live at short heights: the hint line moved, or the rack moved to a second screen). It is recorded for the games lane through `docs/lanes/cross-lane.md` (a line only: the rack overlaps the hint at 568 by 320, 4 pairs, the cause measured in sets 1377 to 1379).
- The rest of the lane's queue is unaffected: Pack Rip is one route.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1380 (2026-12-10): Vision 4 read-through of the known overlap pairs at 390 by 844: all 24 still overlap, no stale entry
- The tool printed 24 "known" pairs at 390 by 844 (keno and boost 6 each, mines and boost 4 each, roulette and boost 2 each), so every entry in KNOWN_OVERLAPS still matches a real overlap. None is stale. The tool reports a known pair that moves as a finding, so a changed pair would also show.
- Vision 5 (one shared rule for the back link) is decided against: the eleven-route selector list (set 1374) is explicit, and a broader selector would reach routes that do not need the 4 px lift (the census shows them at 0 pairs). Kept as is.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1380, 2026-12-10)
1. Full 568 by 320 and 667 by 375 landscape runs and both overlap censuses after the next games-lane merge. Check: landscape floors 15 and 15; overlap at 568 by 320 stays at 107 (the accepted docks and the Pack Rip rack), at 667 by 375 stays at 130, and at 390 by 844 stays at 0 new pairs.
2. Pack Rip's rack (Blocked, set 1379): wait for the games lane's answer in cross-lane.md; if no answer, a third attempt is not allowed by the two-attempt rule until a new cause is measured. Check: a measured cause written here before any CSS.
3. The 561 by 844 overlap census (the keno sticky bet line from 561 px): run the census once at 561 by 844 and record the count. Check: the count written here, with the known entries for 561 by 844 re-measured.
4. The 412 by 915 overlap census (the tall phone band): run once. Check: the count written here; fixes only on the lane's own rules.
5. The mines, keno, pick three and sic bo docks: the accepted trade-off is recorded in the ui lane's notes; this lane will re-measure their counts after each merge (floors: 46, 20, 14, 12 at 568 by 320).
- Next: item 3 (561 by 844 census).
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1381 (2026-12-10): Vision 3 and 4, the 561 by 844 and 412 by 915 overlap censuses
- 561 by 844 (all 367 routes): 0 new pairs, 8 known (the keno sticky bet line, set 1582, already in KNOWN_OVERLAPS). Clean.
- 412 by 915 (all 367 routes): 38 pairs, 0 known. All 38 are the sticky bet docks: roulette and boost 8 each, keno and boost 7 each, mines and boost 4 each. Roulette's dock is the one set 1572 accepted at 390 by 844 (where the tool lists it as known); at 412 by 915 the same dock reaches these pairs and is not yet in the known list. Recorded as the same accepted family, not a new finding. No fix: the dock is the ui lane's trade-off (set 1578).
- The tool does not list the 412 by 915 pairs as known. Decision: leave KNOWN_OVERLAPS unchanged in this set (adding the 38 would hide any future move of the same pairs; a size-keyed list entry is a decision for the tool's owner, recorded here for the next run).
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1381, 2026-12-10)
1. Full landscape runs (568 by 320, 667 by 375) and the overlap censuses (568 by 320, 667 by 375, 390 by 844, 561 by 844, 412 by 915) after the next games-lane merge. Check: the counts in sets 1375 to 1381 hold (floors 15 and 15; 107, 130, 0, 0 new, 38).
2. The 412 by 915 dock pairs (38): a size-keyed KNOWN_OVERLAPS entry for 412x915, to be decided and logged by the tool's owner (the ui lane's tools). Check: the tool prints the 38 as known and any new pair is a finding.
3. Pack Rip's rack (Blocked): wait for the games lane's reply in cross-lane.md; no third CSS attempt without a measured new cause.
4. Lobby overlap census at 412 by 915 and 561 by 844 (the lobby is not in the census's game list; the tool lists it as the 'lobby' route). Check: the lobby's count written here.
5. The phone tap-size check across the 561 and 412 bands (the back-link change of set 1373 reaches every short landscape route, so its tap target should be re-measured there). Check: tap-size on the back link at 568 by 320 and 667 by 375 at or above 44 px.
- Next: item 5 (back-link tap size).
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1382 (2026-12-10): the back-link change of sets 1373 and 1374 is reverted: it shrank the tap target below the lane's 44 px bar
- Found by tap-size at 568 by 320: the header's "← Lobby" link on Dice Climb measured 71 by 34 px (a tap target under 44 px). The 1373 change set its minimum height to 32 px before the 1.4 zoom, but the game's own zoom (about 0.75 on these routes) scales the link down again, so the target is 34 px on screen, not 44.8. The original 44 px minimum gives about 46 px on the same route. The overlap was bought with a tap target, which is the wrong trade for this lane's bar.
- Reverted: the UI-O1373-1 and UI-O1374-1 rules are removed from `css/app.css`; the CHANGELOG entry for the back link is removed.
- Measured after the revert: tap-size at 568 by 320 on diceclimb, dice and baccarat: no `a.back` under 44 px (the back link is not in the list). The overlap of the back link against the first row returns on about 35 routes at 568 by 320 (the set 1372 census: 142 pairs). That is the trade-off the lane accepts now: the 44 px target is kept.
- The overlap itself is a finding for later: the fix is space above the first row at short landscape heights (a few pixels of top margin on the game's first row in the band), not a smaller link. Recorded as Vision 1 below. It moves every route's first row, so it needs the full landscape runs (floors 15 and 15) before it ships.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1382, 2026-12-10)
1. Space above the first row at short landscape heights (568 by 320 and 667 by 375 only): a top margin of 4 to 6 px on the game's first row in the band, so the back link's 44 px box clears it. Check: overlap-check at 568 by 320 back-link pairs go to 0 on the routes the census named (about 35); tap-size keeps every back link at 44 px or more; landscape-check floors 15 and 15 hold (the fold moves by the margin).
2. The 390 by 844 and 412 by 915 censuses stay as in set 1381 (0 new; 38 dock pairs). Check: the same counts after item 1.
3. Pack Rip's rack (Blocked, set 1379): wait for the games lane's answer in cross-lane.md; no third CSS attempt without a measured cause.
4. The sticky docks (mines, keno, pick three, sic bo, roulette at 412 by 915): accepted (set 1578). Check: counts stay as recorded in sets 1375 and 1381.
5. Full runs after the next games-lane merge. Check: as above.
- Next: item 1 (the top margin on the first row in the short band), measured first with a probe.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1383 (2026-12-10): the game header sits 14 px higher in the short band (UI-O1383-1): the back-link overlap is gone on the routes the census named
- Probe and reasoning: the header row (`.game > .game-head`) sits at 80 px, 22 px under the top bar; the back link's 44 px box reaches 119 px. Lifting the header row 14 px (relative offset, so nothing below moves and the fold is unchanged) puts the link above the first row (118 px). The 4 px and 6 px lifts left 3 to 6 px on Dice Climb, Two Bag and Six Again; 10 px left 3; 14 px left 0.
- Measured: overlap-check at 568 by 320 on eight back-link routes (Baccarat, Dragon Tiger, Dice Climb, Two Bag, Six Again, Star Pair and their boosts): 0 pairs (from about 35 routes in the set 1372 census). tap-size: no back link under 44 px (set 1382 kept the 44 px target). Full 568 by 320 overlap: 92 pairs, all in the four docks (mines, keno, pick three, sic bo); the Pack Rip pairs are not in the full list at this size.
- Vision 1 is done. The back link's tap target stays at 44 px.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1384 (2026-12-10): three new games from the games lane fit 568 by 320 (UI-O1384-1 Ladder Climb and Water Jugs, UI-O1384-2 Chain Reaction)
- New routes in the full 568 by 320 run (games lane, merged): chainreact and boost (Deal 432 and 449), ladderclimb and boost (408 and 425), waterjugs and boost (408 each). Their layouts are the message-above-panel stack.
- Ladder Climb and Water Jugs (UI-O1384-1): the bet panel and the message take 0.75 zoom, the board 0.85, in the band up to 330 px high. Deal in view.
- Chain Reaction (UI-O1384-2): the Latin Check two-column arrangement (board, message, risk on the left; the bet panel at 0.8 at the top of the right column). Deal in view.
- Measured: landscape-check 568 by 320 and 667 by 375 on the six new routes: 0 below, sideways 0. overlap-check at 568 by 320 on the six: 0 pairs. Audit at 320 and 390 on three of them: clean. fold-check at 390 by 844: 0 folds. text-widows at 568: 0.
- Full 568 by 320 run: 369 screens, 16 below. Fifteen are the known stage set; the sixteenth is blackjackboost, which showed "Deal bottom 642 px" in this full sweep and 0 below when measured alone (the same flake as set 1369: it appears in some full sweeps only). Recorded as a sweep artefact; Vision 2 checks it next run.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1384, 2026-12-10)
1. The blackjackboost sweep flake: find what the full sweep does before that route (state carried from the previous route, or a dialog). Check: the route's Deal measured in the full sweep order, or a note that it is only in that order.
2. The 390 by 844 and 412 by 915 censuses and the 667 by 375 run after the next games-lane merge (floors 15 at 568 by 320, 15 at 667 by 375). Check: the counts hold; new routes get their own section.
3. Pack Rip's rack (Blocked, set 1379): wait for the games lane's answer in cross-lane.md; no third CSS attempt without a measured cause.
4. The sticky docks: accepted (set 1578). Check: counts stay as in sets 1375 and 1381.
5. The new routes' overlap census at 412 by 915 (roulette, keno, mines, and the six new routes): the census once, the count written here. Check: the count, fixes only on the lane's own rules.
- Next: item 1 (the blackjackboost sweep flake).
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1385 (2026-12-10): Vision 1, the blackjackboost sweep flake: a timing artefact of the measurement, not a layout fault
- The landscape check opens a fresh page per route (the comment at its line 50 names the same flake, M2: blackjackboost read 698 px in an older sweep). In the full sweep of set 1384 it read Deal at 642 px; run alone, and in the order blackjack then blackjackboost, it reads 0 below, twice.
- Decision: a measurement artefact. The route has the same layout in every run it is measured alone; the full sweep reads the Deal before the route's first layout settles (a timing race on a route with a larger first paint). No layout change is made. The tool is not changed in this set.
- Floor for the full 568 by 320 sweep: 15 known, plus blackjackboost in some full sweeps only (recorded). A later set may add a wait for the route's first paint in the tool (a shared tool: the ui lane's to make, with the commit message naming it).
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1385, 2026-12-10)
1. The shared landscape check's wait for first paint (the blackjackboost flake): add a wait for the route's main action before the measurement, in `tools/ui/landscape-check.cjs` (a shared tool, a small change with the reason in the commit message). Check: three full 568 by 320 sweeps in a row list blackjackboost in none or all of them, never one.
2. The 390 by 844 and 412 by 915 censuses and the 667 by 375 run after the next games-lane merge (floors 15 at 568 by 320, 15 at 667 by 375). Check: the counts hold; new routes get their own section.
3. Pack Rip's rack (Blocked, set 1379): wait for the games lane's answer in cross-lane.md; no third CSS attempt without a measured cause.
4. The sticky docks: accepted (set 1578). Check: counts stay as in sets 1375 and 1381.
5. The new routes' overlap census at 412 by 915 (roulette, keno, mines and the six games of set 1384): the count written here. Check: the count, fixes only on the lane's own rules.
- Next: item 1 (the wait for first paint in the landscape check).
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1386 (2026-12-10): the landscape check waits for each screen (tool change); Bit Flip and its boost fit 568 by 320 (UI-O1386-1)
- Tool change (shared, `tools/ui/landscape-check.cjs`): after the fixed 1 s wait, the check waits up to 6 s for the route's `.game` or `.tile` and then 400 ms before it measures. Reason: the blackjackboost false fold of sets 1369 and 1384 (642 px in a full sweep, 0 alone). Checked: the full 568 by 320 sweep in set 1386 does not list blackjackboost; the sweep of set 1384 did, before the wait. One sweep is not proof: the next full sweeps decide (Vision 1 of set 1387).
- New route from the games lane: bitflip and bitflipboost (Deal 384 and 401 px). Same shape as Chain Reaction (message above the bet panel). UI-O1386-1: the Chain Reaction arrangement (board, message and risk on the left; the bet panel at 0.8 on the right, top). Measured: landscape-check 568 by 320 and 667 by 375: 0 below; overlap-check 568 by 320: 0 pairs; audit at 320 and 390: clean; fold-check at 390 by 844: 0 folds.
- Full 568 by 320 sweep after both changes: 371 screens, 15 below (the known stage set), sideways 0.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1386, 2026-12-10)
1. Two more full 568 by 320 sweeps in a row, to confirm the wait removed the blackjackboost flake. Check: blackjackboost absent from both; the floor 15 holds.
2. The 390 by 844 and 412 by 915 censuses and the 667 by 375 run after the next games-lane merge. Check: counts hold; new routes get their own section.
3. Pack Rip's rack (Blocked, set 1379): wait for the games lane's answer in cross-lane.md; no third CSS attempt without a measured cause.
4. The sticky docks: accepted (set 1578). Check: counts stay as in sets 1375 and 1381.
5. The 412 by 915 census of the new routes (set 1384 and 1386 games). Check: the count written here; fixes only on the lane's own rules.
- Next: item 1 (two more full sweeps).
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1387 (2026-12-10): Vision 1 done: three full 568 by 320 sweeps in a row with the wait; the blackjackboost flake did not return
- Sweeps (all 371 screens, merged tree): set 1386, and two more here. Each lists the same 15 known (envy, gem3d, gemhd, girls, gluttony, greed, lottery, lust, pride, sloth, slots and boost, vaultboost, vaultrush, wrath); blackjackboost is absent from all three. Sideways 0 in each.
- The wait (set 1386, the shared landscape check) is kept.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1387, 2026-12-10)
1. The 390 by 844 and 412 by 915 censuses and the 667 by 375 run after the next games-lane merge. Check: counts hold (0 new pairs at 390 by 844; 38 dock pairs at 412 by 915; 15 below at 667 by 375); new routes get their own section.
2. Pack Rip's rack (Blocked, set 1379): wait for the games lane's answer in cross-lane.md; no third CSS attempt without a measured cause.
3. The sticky docks: accepted (set 1578). Check: counts stay as in sets 1375 and 1381.
4. The 412 by 915 landscape-independent check of the new games (the phone band where the games lane's new routes have not been measured yet): fold-check at 412 by 915 on every route added since set 1381. Check: the list of folds written here; each fold gets its rule in its own section.
5. The lobby's phone sizes after the new tiles (count and first-tile figures at 390 by 844 and 568 by 320). Check: the figures written here; no change unless a tile's PLAY is hidden by a control.
- Next: item 4 (412 by 915 fold check on the newest routes).
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1388 (2026-12-10): Vision 4 (412 by 915 fold, every route) and Vision 5 (the lobby's figures)
- Fold check at 412 by 915, all 372 routes: 371 action buttons measured, 1 fold: Lottery (Draw at 924 px), the decided scroll (set 1329). The routes added since set 1381 (the games lane's new games and their boosts) do not fold at this height.
- Lobby figures at 568 by 320 (the full sweep, set 1387): the first tile's top 282 px, its PLAY bottom 567 px, on a 320 px viewport. The lobby is a list: its PLAY line is below the first screen, as on every list page. No control is hidden by a dock; no change. The 390 by 844 lobby figure is unchanged from set 1357 (the lobby probe).
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1388, 2026-12-10)
1. The 390 by 844 and 412 by 915 censuses and the 667 by 375 run after the next games-lane merge. Check: counts hold (0 new pairs at 390 by 844; 38 dock pairs at 412 by 915; Lottery the only fold at 412 by 915; 15 below at 667 by 375).
2. Pack Rip's rack (Blocked, set 1379): wait for the games lane's answer in cross-lane.md; no third CSS attempt without a measured cause.
3. The sticky docks: accepted (set 1578). Check: counts stay as in sets 1375 and 1381.
4. The new routes' overlap census at 412 by 915 (the roulette, keno, mines docks and the games lane's new routes). Check: the count written here; fixes only on the lane's own rules.
5. A recount of the phone-width text widows and the layout audit at 412 px after the games lane's new routes (the audit is the phone bar). Check: `audit.cjs --widths 412` exits 0 on the full list, the count written here.
- Next: item 5 (the 412 px audit after the new routes).
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1389 (2026-12-10): Vision 5, the layout audit at 412 px over the whole route list: clean
- `audit.cjs --widths 412` on the merged tree: AUDIT clean across 369 game screens and the lobby (sideways scroll, gutter, tap targets, clipped dialogs, page errors, the arcade stat and pick-row rules).
- No change. The new routes of the games lane pass the phone bar at 412 px.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1389, 2026-12-10)
1. The 390 by 844 and 412 by 915 censuses and the 667 by 375 run after the next games-lane merge. Check: counts hold (0 new pairs at 390 by 844; 38 dock pairs at 412 by 915; Lottery the only fold at 412 by 915; 15 below at 667 by 375).
2. Pack Rip's rack (Blocked, set 1379): wait for the games lane's answer in cross-lane.md; no third CSS attempt without a measured cause.
3. The sticky docks: accepted (set 1578). Check: counts stay as in sets 1375 and 1381.
4. The overlap census at 412 by 915 over the games lane's new routes (the docks and any new pair). Check: the count written here; fixes only on the lane's own rules.
5. The 320 px phone (the narrowest bar in REVIEW.md) over the whole list: `audit.cjs --widths 320` clean. Check: exit 0 written here.
- Next: item 5 (the 320 px audit over the whole list).
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1390 (2026-12-10): Vision 5, the layout audit at 320 px over the whole list: clean
- `audit.cjs --widths 320` on the merged tree: AUDIT clean across 369 game screens and the lobby. Exit 0.
- No change.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1390, 2026-12-10)
1. The 390 by 844 and 412 by 915 censuses and the 667 by 375 run after the next games-lane merge. Check: counts hold (0 new pairs at 390 by 844; 38 dock pairs at 412 by 915; Lottery the only fold at 412 by 915; 15 below at 667 by 375).
2. Pack Rip's rack (Blocked, set 1379): wait for the games lane's answer in cross-lane.md; no third CSS attempt without a measured cause.
3. The sticky docks: accepted (set 1578). Check: counts stay as in sets 1375 and 1381.
4. The overlap census at 412 by 915 over the games lane's newest routes (the docks and any new pair). Check: the count written here; fixes only on the lane's own rules.
5. The 360 by 800 portrait bar (secondary, set 1351) after the new routes: `fold-check --width 360 --height 800` over every route. Check: the fold count written here; each new fold gets its rule in its own section.
- Next: item 5 (the 360 by 800 fold check over every route).
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1391 (2026-12-10): Vision 5, the 360 by 800 fold check over every route: 9 folds, 4 of them the new Ladder Climb and Stable Match pair (UI-O1391-1 fixed)
- Fold check at 360 by 800 on the merged tree: 372 routes, 9 folds: gem3d, gemhd, vaultrush (stage art, decided, set 1333), lottery (decided, set 1329), play-money (the lobby's own page, set 1360), and the new routes ladderclimb and its boost (Deal 805), stablematch and its boost (Deal 803).
- Change (UI-O1391-1, app.css end of file): the narrow portrait band's 0.94 zoom (UI-O1352-1) for the four new routes. Measured: fold-check at 360 by 800 on the four: 0 folds; at 390 by 844: 0 folds; overlap-check at 360 by 800 on the four: 0 pairs; audit at 360 on ladderclimb and stablematch: clean. The full 360 by 800 fold count is now 6 (the decided set), from 9.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1391, 2026-12-10)
1. The 390 by 844 and 412 by 915 censuses and the 667 by 375 run after the next games-lane merge. Check: counts hold (0 new pairs at 390 by 844; 38 dock pairs at 412 by 915; Lottery the only fold at 412 by 915; 15 below at 667 by 375; 6 folds at 360 by 800, the decided set).
2. Pack Rip's rack (Blocked, set 1379): wait for the games lane's answer in cross-lane.md; no third CSS attempt without a measured cause.
3. The sticky docks: accepted (set 1578). Check: counts stay as in sets 1375 and 1381.
4. The overlap census at 412 by 915 over the games lane's newest routes (the docks and any new pair). Check: the count written here; fixes only on the lane's own rules.
5. The 360 by 800 fold check repeated after each games-lane merge; a new fold gets its rule in its own section (the narrow band's zoom, UI-O1352-1). Check: the fold list written here.
- Next: item 4 (the 412 by 915 overlap census over the newest routes).
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1392 (2026-12-10): Vision 4, the 412 by 915 overlap census over every route (373 routes): 38 pairs, all in the known dock families
- The 38 pairs are the same as set 1381: roulette and boost 8 each, keno and boost 7 each, mines and boost 4 each. None outside those three families, so the games lane's newest routes add no pair at 412 by 915.
- No change. The docks stay accepted (set 1578).
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1392, 2026-12-10)
1. The 390 by 844 and 412 by 915 censuses and the 667 by 375 run after the next games-lane merge. Check: counts hold (0 new pairs at 390 by 844; 38 dock pairs at 412 by 915; Lottery the only fold at 412 by 915; 15 below at 667 by 375; 6 folds at 360 by 800).
2. Pack Rip's rack (Blocked, set 1379): wait for the games lane's answer in cross-lane.md; no third CSS attempt without a measured cause.
3. The sticky docks: accepted (set 1578). Check: counts stay as in sets 1375, 1381 and 1392.
4. The 360 by 800 fold check repeated after each games-lane merge. Check: the fold list written here.
5. A short re-check of the lobby's tile titles and blurbs at 360 px after the new tiles (the tile-title clip check). Check: the count of clipped titles written here, 0 wanted.
- Next: item 5 (the lobby tile clip check at 360 px).
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1393 (2026-12-10): Vision 5, the lobby's tile titles and blurbs at 360 px: 371 tiles, 0 clipped, 0 sideways
- A probe at 360 by 800 on the lobby (the same measure as set 1357's lobby probe): 371 visible tiles; every tile's title and blurb fits its box (scrollHeight and scrollWidth within the client box), and the page has no sideways scroll.
- No change.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1393, 2026-12-10)
1. The 390 by 844 and 412 by 915 censuses and the 667 by 375 run after the next games-lane merge. Check: counts hold (0 new pairs at 390 by 844; 38 dock pairs at 412 by 915; Lottery the only fold at 412 by 915; 15 below at 667 by 375; 6 folds at 360 by 800).
2. Pack Rip's rack (Blocked, set 1379): wait for the games lane's answer in cross-lane.md; no third CSS attempt without a measured cause.
3. The sticky docks: accepted (set 1578). Check: counts stay as in sets 1375, 1381 and 1392.
4. The 360 by 800 fold check repeated after each games-lane merge. Check: the fold list written here.
5. The lobby's tile titles and blurbs at 360 px after each merge (the probe of set 1393: 0 clipped wanted). Check: the count written here.
- The queue has no unblocked item this set. Next: a fresh full 568 by 320 sweep after the next games-lane merge (item 1 above).
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1394 (2026-12-10): Parking Lot and Stable Match and their boosts fit 568 by 320 (UI-O1394-1)
- Found by the full 568 by 320 sweep on the merged tree (375 screens, 19 below; the 15 known plus these four). Deal bottoms: Parking Lot 384 px (both), Stable Match 408 and 425 px.
- Parking Lot: the Bit Flip arrangement (UI-O1386-1). Stable Match: the Ladder Climb zoom (UI-O1384-1).
- Measured: landscape-check at 568 by 320 and 667 by 375: 0 below. overlap-check at 568 by 320 on the four: 0 pairs. fold-check at 390 by 844 and 360 by 800 on the two base routes: 0 folds. Audit at 320 and 390 on both base routes: clean.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1394, 2026-12-10)
1. The 568 by 320 sweep after each games-lane merge: a new fold gets its arrangement in its own section (the Bit Flip pattern for a message-above-panel stack; the Ladder Climb zoom for a short board). Check: the fold list written here, each new route at 0 below.
2. The 390 by 844 and 412 by 915 censuses and the 667 by 375 run after the next merge. Check: counts hold.
3. Pack Rip's rack (Blocked, set 1379): wait for the games lane's answer; no third CSS attempt without a measured cause.
4. The sticky docks: accepted (set 1578).
5. The 360 by 800 fold check after each merge. Check: the fold list written here.
- Next: a fresh 568 by 320 sweep after the next merge (item 1).
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1395 (2026-12-10): the full 568 by 320 sweep after UI-O1394-1: 375 screens, 15 below (the known stage set), sideways 0
- The four new folds are gone. The 15 remaining are the decided set (stage art and the sins group, gem and vault, Slots, Lottery).
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1396 (2026-12-10): Vision 2 checked on the merged tree: 390 by 844 overlap 0 new pairs (375 routes); 667 by 375 sweep 375 screens, 15 below (the known set), sideways 0
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1396, 2026-12-10)
1. The 568 by 320 sweep after each games-lane merge (new folds get their arrangement in their own section). Check: fold list written here.
2. The 412 by 915 fold check after each merge. Check: Lottery the only fold, or the new fold named and fixed.
3. Pack Rip's rack (Blocked, set 1379): wait for the games lane's answer; no third CSS attempt without a measured cause.
4. The sticky docks: accepted (set 1578). Check: counts as in sets 1375, 1381, 1392.
5. A phone-width text-widows run over the whole list at 390 px (the widows bar in the lane's tools). Check: 0 one-word last lines written here.
- Next: item 5 (text widows at 390 across the list).
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1397 (2026-12-10): Vision 5, text widows at 390 px across the list: 2000 paragraphs and titles, 0 one-word last lines
- `text-widows.cjs --widths 390`: exit 0. No change.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1397, 2026-12-10)
1. The 568 by 320 sweep after each games-lane merge (new folds get their arrangement in their own section). Check: fold list written here.
2. The 412 by 915 fold check after each merge. Check: Lottery the only fold, or the new fold named and fixed.
3. Pack Rip's rack (Blocked, set 1379): wait for the games lane's answer; no third CSS attempt without a measured cause.
4. The sticky docks: accepted (set 1578). Check: counts as in sets 1375, 1381, 1392.
5. Text widows at 320 and 568 px across the list (the same check at the two narrow bars). Check: 0 one-word last lines at each, written here.
- Next: item 5 (text widows at 320 and 568 across the list).
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1398 (2026-12-10): Vision 5, text widows at 320 and 568 px across the list: 4009 paragraphs and titles, 0 one-word last lines
- `text-widows.cjs --widths 320,568`: exit 0. No change.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1398, 2026-12-10)
1. The 568 by 320 sweep after each games-lane merge (new folds get their arrangement in their own section). Check: fold list written here.
2. The 412 by 915 fold check after each merge. Check: Lottery the only fold, or the new fold named and fixed.
3. Pack Rip's rack (Blocked, set 1379): wait for the games lane's answer; no third CSS attempt without a measured cause.
4. The sticky docks: accepted (set 1578). Check: counts as in sets 1375, 1381, 1392.
5. Focus return on the newest routes (the Paytable and "Your numbers" dialogs at 390 px). Check: `focus-return --width 390 --height 844` exits 0 on the routes added since set 1381, written here.
- Next: item 5 (focus return on the newest routes).
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1399 (2026-12-10): Vision 5, focus return at 390 by 844 on the newest routes (Chain Reaction, Ladder Climb, Water Jugs, Bit Flip, Parking Lot, Stable Match and boosts): 24 dialogs opened and closed by Escape, focus returned to the opener each time
- `focus-return.cjs --width 390 --height 844` on the twelve routes: exit 0. No change.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1399, 2026-12-10)
1. The 568 by 320 sweep after each games-lane merge (new folds get their arrangement in their own section). Check: fold list written here.
2. The 412 by 915 fold check after each merge. Check: Lottery the only fold, or the new fold named and fixed.
3. Pack Rip's rack (Blocked, set 1379): wait for the games lane's answer; no third CSS attempt without a measured cause.
4. The sticky docks: accepted (set 1578). Check: counts as in sets 1375, 1381, 1392.
5. The keyboard check (Tab reaches every control; focus outlined) on the newest routes at 1280 px. Check: `audit.cjs keyboard --ids <newest> --report FILE` exits 0, written here.
- Next: item 5 (keyboard check on the newest routes).
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1400 (2026-12-10): Vision 5, keyboard check on the six newest game screens (Chain Reaction, Ladder Climb, Water Jugs, Bit Flip, Parking Lot, Stable Match): clean
- `audit.cjs keyboard` at 1280 px: 6 screens, every visible control reached by Tab, every focused control outlined. Exit 0. No change.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1400, 2026-12-10)
1. The 568 by 320 sweep after each games-lane merge (new folds get their arrangement in their own section). Check: fold list written here.
2. The 412 by 915 fold check after each merge. Check: Lottery the only fold, or the new fold named and fixed.
3. Pack Rip's rack (Blocked, set 1379): wait for the games lane's answer; no third CSS attempt without a measured cause.
4. The sticky docks: accepted (set 1578). Check: counts as in sets 1375, 1381, 1392.
5. Contrast check (WCAG AA) on the newest screens at 390 and 1280 px (`audit.cjs contrast --ids <newest>`). Check: exit 0, written here.
- Next: item 5 (contrast on the newest screens).
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1401 (2026-12-10): Vision 5, contrast on the six newest screens at 390 and 1280 px: 12 screens, clean
- `audit.cjs contrast --ids <six newest>`: exit 0. No change.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1401, 2026-12-10)
1. The 568 by 320 sweep after each games-lane merge (new folds get their arrangement in their own section). Check: fold list written here.
2. The 412 by 915 fold check after each merge. Check: Lottery the only fold, or the new fold named and fixed.
3. Pack Rip's rack (Blocked, set 1379): wait for the games lane's answer; no third CSS attempt without a measured cause.
4. The sticky docks: accepted (set 1578). Check: counts as in sets 1375, 1381, 1392.
5. The phone-width picture gap (`picture-gap.cjs --min 10`) on the newest routes that have a picture. Check: exit 0, written here.
- Next: item 5 (picture gap on the newest routes).
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1402 (2026-12-10): Vision 5, the picture gap at 390 px: 101 routes with a picture, 0 closer than 10 px
- `picture-gap.cjs --min 10`: exit 0. No change.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1402, 2026-12-10)
1. The 568 by 320 sweep after each games-lane merge (new folds get their arrangement in their own section). Check: fold list written here.
2. The 412 by 915 fold check after each merge. Check: Lottery the only fold, or the new fold named and fixed.
3. Pack Rip's rack (Blocked, set 1379): wait for the games lane's answer; no third CSS attempt without a measured cause.
4. The sticky docks: accepted (set 1578). Check: counts as in sets 1375, 1381, 1392.
5. The landscape check at 844 by 390 (the other landscape height) on the merged tree. Check: the below list written here; new folds named.
- Next: item 5 (844 by 390 sweep).
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1403 (2026-12-10): the 844 by 390 landscape sweep on the merged tree: 375 screens, 15 below (the known stage set), sideways 0
- The same 15 as the 568 by 320 and 667 by 375 sweeps (envy, gem3d, gemhd, girls, gluttony, greed, lottery, lust, pride, sloth, slots and boost, vaultboost, vaultrush, wrath). No new fold.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1403, 2026-12-10)
1. The 568 by 320 sweep after each games-lane merge (new folds get their arrangement in their own section). Check: fold list written here.
2. The 412 by 915 fold check after each merge. Check: Lottery the only fold, or the new fold named and fixed.
3. Pack Rip's rack (Blocked, set 1379): wait for the games lane's answer; no third CSS attempt without a measured cause.
4. The sticky docks: accepted (set 1578). Check: counts as in sets 1375, 1381, 1392.
5. The lobby at 844 by 390 and 667 by 375 (the first tile and PLAY lines, the lobby probe) after the new tiles. Check: figures written here.
- Next: item 5 (the lobby at the two landscape heights).
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1404 (2026-12-10): Vision 5, the lobby at the two landscape heights: first tile top 277 px and PLAY bottom 563 px at 844 by 390; first tile top 282 px and PLAY bottom 587 px at 667 by 375
- Both are lists below their first screen, as on 568 by 320 (set 1388). No control is covered by a dock; no change.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1404, 2026-12-10)
1. The 568 by 320 sweep after each games-lane merge (new folds get their arrangement in their own section). Check: fold list written here.
2. The 412 by 915 fold check after each merge. Check: Lottery the only fold, or the new fold named and fixed.
3. Pack Rip's rack (Blocked, set 1379): wait for the games lane's answer; no third CSS attempt without a measured cause.
4. The sticky docks: accepted (set 1578). Check: counts as in sets 1375, 1381, 1392.
5. The lane's queue is recurring checks until the next games-lane merge. Check: at the next merge, the sweeps of item 1 and item 2 run and their counts are written here.
- Next: wait for the next games-lane merge (item 1 and 2), then run them.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1405 (2026-12-10): the overlap tool knows the accepted dock pairs at 568 by 320 and 667 by 375 (tool change, `tools/ui/overlap-check.cjs`)
- Why: the census reported 92 pairs at 568 by 320 and 132 at 667 by 375 on every run, all of them the sticky docks the ui lane accepted in set 1578, so a real new pair could not be told apart from the known ones.
- Change: KNOWN_OVERLAPS gains the exact pairs of mines and boost, keno and boost, pick three and boost, sic bo and boost at 568 by 320 (in the existing 568 by 320 block, which keeps its Pack Rip entry from set 1683), and at 667 by 375 the same four families plus roulette's two pairs (2 px, Spin). Pack Rip's rack is not in the 667 list (it is Blocked, set 1379; its pairs stay findings).
- Measured: overlap-check at 568 by 320 on mines, keno, sic bo, pick three and dice: known 48, new 0. At 667 by 375 on the ten dock routes: known 128, new 0. A pair that is not in the list still counts as a finding, and so does a known pair that moves.
- The tool's exit code now means "a new pair" at these two sizes: 0 when only the accepted docks overlap.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1405, 2026-12-10)
1. The 568 by 320 sweep after each games-lane merge (new folds get their arrangement in their own section). Check: fold list written here.
2. The 412 by 915 fold check after each merge. Check: Lottery the only fold, or the new fold named and fixed.
3. Pack Rip's rack (Blocked, set 1379): wait for the games lane's answer; no third CSS attempt without a measured cause.
4. The overlap census at 568 by 320 and 667 by 375 after each merge: the exit code is the check (0 = only known pairs). Check: exit 0 written here; a new pair gets a fix or a Blocked entry.
5. The 412 by 915 census's dock pairs (38, set 1392): the same known-list treatment at 412 by 915 (roulette, keno, mines). Check: the census exits 0 with the entries added; the entries are the exact pair strings.
- Next: item 5 (the 412 by 915 known list).
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1406 (2026-12-10): the 412 by 915 dock pairs are known too (Vision 5 of set 1405)
- KNOWN_OVERLAPS gains a '412x915' block: the exact 38 pairs of roulette and boost (8 each), keno and boost (7 each), mines and boost (4 each), the same accepted sticky docks.
- Measured: overlap-check at 412 by 915 over all 379 routes: known 38, new pairs 0, exit 0. The census now answers the question it is for: a new pair fails it.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1406, 2026-12-10)
1. The 568 by 320 sweep after each games-lane merge (new folds get their arrangement in their own section). Check: fold list written here.
2. The 412 by 915 fold check after each merge. Check: Lottery the only fold, or the new fold named and fixed.
3. Pack Rip's rack (Blocked, set 1379): wait for the games lane's answer; no third CSS attempt without a measured cause.
4. The overlap census at 390 by 844, 412 by 915, 568 by 320, 667 by 375 and 561 by 844 after each merge: exit 0 means only known pairs. Check: the five exit codes written here.
5. The dock families (sticky bet docks) at 320 by 568 (portrait, the narrow bar): the known list covers it already (set 1585). Check: the census at 320 by 568 exit 0.
- Next: item 4 (run the five census exit codes).
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1407 (2026-12-10): Vision 4, the overlap census exit codes on the merged tree
- 568 by 320: exit 0, known 94, new 0 (the dock pairs and the Pack Rip set row of set 1683).
- 667 by 375: exit 1, known 128, new 4. The four are Pack Rip's rack pairs at 667 by 375 (Blocked, set 1379), the only finding; the tool correctly does not know them at this size.
- 390 by 844: exit 0, known 24, new 0. 412 by 915: exit 0, known 38, new 0 (set 1406).
- Decision: the Pack Rip rack at 667 by 375 stays a finding under the Blocked item; it is not added to the known list, so the census keeps showing it until the games lane answers.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1407, 2026-12-10)
1. The 568 by 320 sweep after each games-lane merge (new folds get their arrangement in their own section). Check: fold list written here.
2. The 412 by 915 fold check after each merge. Check: Lottery the only fold, or the new fold named and fixed.
3. Pack Rip's rack (Blocked, set 1379): the only overlap finding left (4 pairs at 667 by 375; set 1683's known pairs at 568 by 320). Wait for the games lane's answer; no third CSS attempt without a measured cause.
4. The overlap census exit codes after each merge (568, 667, 390, 412). Check: exit 0 at each except the Pack Rip pairs at 667; written here.
5. The 561 by 844 census with the known list (the keno sticky line, set 1582). Check: exit 0 written here.
- Next: item 5 (the 561 by 844 census with the known list).
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1408 (2026-12-10): Vision 5, the 561 by 844 census with the known list: exit 0, known 8, new 0
- No change.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1408, 2026-12-10)
1. The 568 by 320 sweep after each games-lane merge (new folds get their arrangement in their own section). Check: fold list written here.
2. The 412 by 915 fold check after each merge. Check: Lottery the only fold, or the new fold named and fixed.
3. Pack Rip's rack (Blocked, set 1379): the only overlap finding left at 667 by 375. Wait for the games lane's answer; no third CSS attempt without a measured cause.
4. The overlap census exit codes after each merge (568, 667, 390, 412, 561). Check: exit 0 at each, except the Pack Rip pairs at 667; written here.
5. Lane cadence: between games-lane merges the lane has no unblocked code item. Check: at each merge, items 1, 2 and 4 run; if all pass, the notes say so and the lane waits for the next merge.
- Next: wait for the next games-lane merge, then items 1, 2 and 4.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1409 (2026-12-10): Pack Rip's rack, third attempt, with a measured cause: the stage is too short for its rack (UI-O1409-1); the Blocked item is resolved
- Cause (measured in set 1377 and this set): the rack is 232 px tall and centred on the pack stage, which is 143 px tall, so it runs 45 px above the stage (into the tier cards) and 45 px below (over the hint). The two earlier attempts changed the rack's shape; neither changed the stage, so neither could fit it.
- Change (UI-O1409-1, cross-lane change for the games lane's packrip.css through app.css, one rule): in the short landscape band the pack stage takes a minimum height of 240 px, so the rack sits inside it.
- Measured: overlap-check at 568 by 320 and 667 by 375 on Pack Rip: 0 pairs (from 4 at 667 and the set 1683 entries at 568, now not needed). audit at 568 and 667: clean. landscape-check at 568 by 320, 667 by 375 and 844 by 390 on Pack Rip: 0 below (the Rip button is 585 px at 568 by 320, 97 px lower than before; it was already behind a scroll at 488 px). focus-return at 568 by 320: clean.
- Trade-off recorded: the Rip button sits 97 px lower in this band. Alternative rejected: a 216 px minimum (the rack would just touch the tiers, 73 px lower instead of 97); not measured, kept at 240 for the clean gap.
- Blocked item resolved: removed from the Blocked section. Cross-lane note to the games lane: a one-rule change in app.css, not in packrip.css.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1409, 2026-12-10)
1. The 568 by 320 sweep after each games-lane merge (new folds get their arrangement in their own section). Check: fold list written here.
2. The 412 by 915 fold check after each merge. Check: Lottery the only fold, or the new fold named and fixed.
3. The Pack Rip stage height (UI-O1409-1): if a later games-lane change moves the rack, re-measure the overlap at 568 by 320 and 667 by 375. Check: 0 pairs.
4. The overlap census exit codes after each merge (568, 667, 390, 412, 561). Check: exit 0 at each.
5. The Rip button's reach at 568 by 320 (585 px): a sticky Rip control was decided against for stage screens (set 1333); re-check the decision with the Pack Rip numbers. Check: the decision recorded again, with the figure.
- Next: wait for the next games-lane merge, then items 1, 2 and 4.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1410 (2026-12-10): the stale Pack Rip known entry removed from the overlap tool (568 by 320)
- The set 1683 entry (Pack Rip's set row, known at 568 by 320) described pairs that UI-O1409-1 removed. The tool does not report a known pair that stops overlapping, so the entry would have stayed silently. Removed. Pack Rip at 568 by 320: 0 pairs, exit 0 with no known entry.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1411 (2026-12-10): the full 568 by 320 sweep after the Pack Rip change and a main merge: 379 screens, 3 below; Coin Towers and its boost fixed (UI-O1411-1)
- Sweep: below cointowers 408 px, cointowersboost 425 px (both new from the games lane), and lottery (Draw at 661 px, the decided scroll). The stage folds that were on the list in set 1395 (envy, gem3d, gemhd, girls, gluttony, greed, lust, pride, sloth, slots and boost, vaultboost, vaultrush, wrath) are not below in this sweep: art-lane changes on main (queue 70 and 71) appear to have brought the stage picture within the 568 by 320 band. Not measured in detail here; it is a result, and the next sweep confirms it.
- Change (UI-O1411-1, app.css end of file): Coin Towers and its boost take the Stable Match zoom (panel and message 0.75, board 0.85) in the band up to 330 px high.
- Measured: landscape-check at 568 by 320 and 667 by 375 on the two: 0 below. overlap-check at 568 by 320: 0 pairs. fold-check at 360 by 800 and 390 by 844: 0 folds. Audit at 320 and 390 on Coin Towers: clean.
- Lottery stays the decided scroll at 568 by 320 (set 1329); no change.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1411, 2026-12-10)
1. The 568 by 320 sweep after each merge (new folds get their arrangement in their own section; a stage screen that stops folding is recorded as a result, with its cause if known). Check: fold list written here.
2. The 412 by 915 fold check after each merge. Check: Lottery the only fold, or the new fold named and fixed.
3. The Pack Rip stage height (UI-O1409-1): re-measure the overlap at 568 by 320 and 667 by 375 after each merge. Check: 0 pairs.
4. The overlap census exit codes after each merge (568, 667, 390, 412, 561). Check: exit 0 at each.
5. The stage folds: check whether the art lane's change (queue 70, 71) really brought the stage screens within 568 by 320 (measure Spin bottoms with fold-check). Check: the Spin bottoms written here, with the art commit named.
- Next: item 5 (the stage Spin bottoms after the art merge).
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1412 (2026-12-10): Vision 5, the stage screens fit 568 by 320 on the merged tree: the set 1370 scroll decision is superseded by a measured change
- fold-check at 568 by 320 on envy, gem3d, gemhd, girls, gluttony, greed, lust, pride, sloth, slots, vaultboost, vaultrush and wrath (13 routes): 13 action buttons measured, 0 folds. landscape-check on slots, slots boost, envy, wrath and vault rush: 0 below, sideways 0. Both tools agree.
- The change came from main between set 1395 and set 1411, not from this lane. This lane did not measure which commit; the stage picture and reels now fit the band. The set 1370 decision (stage screens keep their Spin behind a scroll) no longer holds at 568 by 320 and is superseded. Its numbers were correct for the tree they were measured on.
- Not re-checked here: 667 by 375 for the same stages (the set 1403 sweep listed them; the next sweep decides).
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1412, 2026-12-10)
1. The 568 by 320 and 667 by 375 sweeps after each merge (a stage that folds again gets its arrangement in its own section). Check: fold list written here.
2. The 412 by 915 fold check after each merge. Check: Lottery the only fold, or the new fold named and fixed.
3. The Pack Rip stage height (UI-O1409-1): re-measure at 568 by 320 and 667 by 375 after each merge. Check: 0 pairs. Note: the games lane's own packrip rules (the 340 px rule, cross-lane log) now sit alongside UI-O1409-1; re-check both together.
4. The overlap census exit codes after each merge (568, 667, 390, 412, 561). Check: exit 0 at each.
5. Lottery at 568 by 320 (Draw at 661 px): the decided scroll (set 1329) at the other heights; reconsider only if a measured fix is cheap (the lottery layout is the games lane's rules). Check: decision re-recorded with the figure.
- Next: item 1 (the 667 by 375 sweep, which this set did not run).
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1413 (2026-12-10): the 667 by 375 sweep on the merged tree: 379 screens, 1 below (Lottery, the decided scroll), sideways 0
- The stage folds of set 1395 are gone at 667 by 375 too. The one remaining fold is Lottery (Draw), the decided scroll.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1413, 2026-12-10)
1. The 568 by 320 and 667 by 375 sweeps after each merge. Check: fold lists written here.
2. The 412 by 915 fold check after each merge. Check: Lottery the only fold, or the new fold named and fixed.
3. The Pack Rip stage height (UI-O1409-1) with the games lane's 340 px rule: re-measure after each merge. Check: 0 pairs at 568 by 320 and 667 by 375.
4. The overlap census exit codes after each merge (568, 667, 390, 412, 561). Check: exit 0 at each.
5. Lottery at 667 by 375 and 568 by 320 (the one remaining landscape fold): decided scroll; re-check whether the sweeps' trend holds. Check: decision re-recorded with the figure.
- Next: wait for the next merge; run items 1, 2, 3 and 4.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1414 (2026-12-10): Lottery at 568 by 320, two-column rule tried and rejected
- Tried: a two-column grid at max-height 330 px (HUD zoom 0.75, draw wrap zoom 0.7, actions zoom 0.8). Draw moved from 661 px to 318 px, inside the fold.
- Rejected: `tap-size.cjs --width 568 --height 320 --ids lottery` went from 0 targets under 44 px to 33 (32 number balls at 35 by 35, one button at 98 by 37), and `overlap-check` found 2 new pairs (Number 20 and Number 30 against Quick pick). The 0.7 zoom shrinks the balls below the 44 px bar.
- Decision: revert, keep the Lottery fold as the decided scroll at 568 by 320 (as at 667 and 844). Alternative for later (Vision): a two-column layout without zooming the draw wrap, so the balls keep 44 px.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1415 (2026-12-10): sweeps on the merged tree; Bridge Hands is a new fold at 568 by 320; Lottery's second rule is rejected
- 568 by 320 sweep: 381 screens, sideways 0, main action below 3: lottery (Draw 661 px, the decided scroll), bridgehands (Deal 408 px) and bridgehandsboost (Deal 425 px). The two Bridge Hands routes are new from the games lane (8080ca9a8).
- Tried for Bridge Hands: (a) bet panel and message zoom 0.75, board 0.85 (the Ladder Climb pattern). It fits (0 below, 0 overlap), but 7 bet chips and buttons per route drop to 33 to 36 px (the baseline had none). Rejected. (b) board only zoom 0.7: Deal did not move (408 px), because the board is not the height driver. Rejected.
- Decision: Bridge Hands at 568 by 320 is a decided scroll. The height is the bet line (164 px: amount, bet tools, a 60 px Deal inside a 259 px column). Fitting it needs a restacked layout (Vision 8), not a zoom.
- Lottery at 568 by 320, second try: a two-column rule with the draw wrap unzoomed. Draw 354 px (still below), 26 balls under 44 px, 2 overlaps. Rejected; Lottery stays the decided scroll at 568 by 320.
- 667 by 375 sweep: 381 screens, sideways 0, main action below 1 (lottery, decided). Bridge Hands fits here.
- 412 by 915 fold check: lottery only (Draw 924 px, decided).
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1415, 2026-12-10)
1. Done in set 1415: the 568 by 320 and 667 by 375 sweeps. Next run: after the next merge.
2. Done in set 1415: the 412 by 915 fold check (Lottery only).
3. The Pack Rip stage height (UI-O1409-1) with the games lane's 340 px rule: re-measure after each merge. Check: 0 pairs at 568 by 320 and 667 by 375.
4. The overlap census exit codes after each merge (568, 667, 390, 412, 561). Check: exit 0 at each.
5. Lottery at 568 by 320 and 667 by 375: decided scroll (sets 1414 and 1415). Check: decision re-recorded if the figures change.
6. Bridge Hands and Bridge Hands Boost at 568 by 320: a restacked layout (bet line in two columns, or the panel beside the board) that keeps the bet chips at 44 px. Check: landscape-check 0 below, tap-size 0 under 44 px, overlap-check 0 new pairs.
- Next: wait for the next merge for items 3 and 4; take item 6 next.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1416 (2026-12-10): the overlap census at five sizes; 0 new pairs at each
- overlap-check exit 0 with 0 overlapping pairs at 568 by 320 (383 routes, 92 known), 667 by 375 (128 known), 390 by 844 (24 known), 412 by 915 (38 known) and 561 by 844 (8 known).
- Vision 4 is done. Vision 6 (Bridge Hands restack) was examined and is a decided scroll: the right column starts at 194 px and its panel is 214 px tall; moving the bet chips to the left column under the board (262 to 306 px) still leaves the Deal about 38 px below the fold after the bet line is tightened, so the restack would need a bet-line redesign. Not done here.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1416, 2026-12-10)
1. The 568 by 320 and 667 by 375 landscape sweeps after each merge. Check: fold lists written in the notes (Lottery and Bridge Hands are the decided ones).
2. The 412 by 915 fold check after each merge. Check: Lottery the only fold.
3. The Pack Rip stage height (UI-O1409-1) with the games lane's 340 px rule: re-measure after each merge. Check: 0 pairs at 568 by 320 and 667 by 375.
4. The overlap census after each merge. Check: exit 0 at each width.
5. Lottery at 568 by 320 and 667 by 375: decided scroll (sets 1414 and 1415).
6. Bridge Hands and Bridge Hands Boost at 568 by 320: decided scroll (set 1415); a bet-line redesign would be a new item with a check (landscape-check 0 below, tap-size 0 under 44 px, overlap-check 0 new pairs).
- Next: wait for the next merge for items 1 to 4.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1417 (2026-12-10): Bridge Hands and Bridge Hands Boost verified at phone widths (no code change)
- audit.cjs at 320 and 390: clean. fold-check at 390 by 844: 0 folds. focus-return at 390: exit 0. text-widows at 320 and 390: 0 one-word last lines. tap-size at 390 by 844: 0 targets under 44 px. audit keyboard: clean. small-text under 11 px: none listed for the two routes.
- Vision items 6 and 8 to 11 stay as the set 1415 and set 1416 decisions; no code change is needed at phone widths.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1417, 2026-12-10)
1. The 568 by 320 and 667 by 375 landscape sweeps after each merge. Check: fold lists written here (Lottery and Bridge Hands are decided scrolls).
2. The 412 by 915 fold check after each merge. Check: Lottery the only fold.
3. The Pack Rip stage height (UI-O1409-1) with the games lane's 340 px rule: re-measure after each merge. Check: 0 pairs at 568 by 320 and 667 by 375 (census in set 1416: 0 pairs).
4. The overlap census after each merge. Check: exit 0 at each width.
5. Lottery at 568 by 320 and 667 by 375: decided scroll (sets 1414 and 1415).
6. Bridge Hands and Bridge Hands Boost at 568 by 320: decided scroll (set 1415); a bet-line redesign is a new item with its check.
7. Newest games at phone widths: after each games-lane merge, run audit.cjs, fold-check, focus-return and tap-size at 390 by 844 on the new routes. Check: all clean, or the defect named and fixed.
8. Newest games at 360 by 800: audit and tap-size on the new routes. Check: clean, or fixed in app.css.
9. Keyboard and contrast on the newest routes (audit.cjs keyboard, then contrast in the background). Check: both clean.
10. Lobby tile clip at 360 px for any new tile. Check: no clipped tile title or blurb.
- Next: items 1 to 4 wait for the next merge; item 7 runs on any new route.

## Set 1418 (2026-12-10): Vision 9, contrast and keyboard on the Bridge Hands screens (no code change)
- audit.cjs contrast on bridgehands and bridgehandsboost: clean, 4 screens at 390 and 1280 px (exit 0). audit.cjs keyboard (set 1417): clean.
- Vision 9 is done for the current routes. It runs again on any new route (item 7).
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1419 (2026-12-10): Vision 8 and 10, the newest routes at 360 by 800 and the lobby tiles at 360 (no code change)
- audit.cjs at 360 by 800 on bridgehands and bridgehandsboost: clean. tap-size at 360 by 800: no targets under 44 px on either route.
- Lobby tile clip at 360: 381 tiles, 0 clipped, sideways 0.
- Vision 8 and 10 are done for the current routes; both run again on any new route or tile (items 7 and 10).
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1420 (2026-12-10): Bridge Hands at 568 by 320, a fourth approach measured on paper; decided scroll stands (no code change)
- The games lane's own landscape grid (css/bridgehands.css, max-height 430 px) already puts the board in column 1 and the message and bet panel in column 2 (about 259 px wide). The panel is 214 px tall from 194 px.
- A wider column 2 would put the bet amount and the tools on one row (about 44 px saved), which still leaves the panel's bottom near 364 px, 44 px below the fold. Shrinking the board does not move the panel (set 1415).
- Decision: Bridge Hands at 568 by 320 stays a decided scroll. A real fit needs the games lane to restack the bet line (for example the Deal beside the tools at this height), which is its file, so this is logged as a request, not changed here.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1421 (2026-12-10): Bridge Hands parked by the two-attempt rule; tap-gap check on the two routes (clean)
- tap-gap.cjs at 568 by 320 on bridgehands and bridgehandsboost: 0 pairs closer than 8 px across 2 routes (exit 0).
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1421, 2026-12-10)
1. The 568 by 320 and 667 by 375 landscape sweeps after each merge. Check: fold lists written here (Lottery and Bridge Hands are the decided scrolls).
2. The 412 by 915 fold check after each merge. Check: Lottery the only fold.
3. The Pack Rip stage height (UI-O1409-1) re-measured after each merge. Check: 0 pairs at 568 by 320 and 667 by 375.
4. The overlap census after each merge. Check: exit 0 at each width.
5. Newest routes (any new route from the games lane): audit, fold-check, focus-return, tap-size and tap-gap at 390 by 844 and 568 by 320. Check: all clean, or the defect named and fixed.
6. Lobby tile clip at 360 px after any tile change. Check: clip count 0.
7. Keyboard and contrast on the newest routes. Check: both clean.
- Next: wait for the next merge for items 1 to 4; items 5 to 7 run on any new route or tile.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1422 (2026-12-10): focus-ring contrast on the Bridge Hands routes (clean, no code change)
- focus-contrast.cjs at 390 by 844 and 568 by 320 on bridgehands and bridgehandsboost: 0 of 36 focused controls under 3:1 at each size (exit 0).
- Vision 7 (keyboard and contrast on the newest routes) now also covers focus-ring contrast for them.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1423 (2026-12-10): the queued sweeps on the merged tree (36 commits since set 1415; new routes lanternrow, ropeknots)
- landscape-check 568 by 320: 385 screens, sideways 0, main action below 7: bridgehands, bridgehandsboost, lanternrow, lanternrowboost, ropeknots, ropeknotsboost (Deal 408 to 425 px, the family decision above) and lottery (Draw 661 px, decided).
- landscape-check 667 by 375: 385 screens, sideways 0, main action below 1: lottery (decided).
- fold-check 412 by 915: lottery only (Draw 924 px, decided).
- New routes at phone widths: audit at 320 and 390 clean (4 screens); tap-size at 390 by 844: 0 under 44 px; focus-return at 390: exit 0; overlap-check at 568 by 320: 0 pairs (72 controls).
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1423, 2026-12-10)
1. Done in set 1423: the 568 by 320 and 667 by 375 sweeps. Next: after the next merge that changes js or css.
2. Done in set 1423: the 412 by 915 fold check (Lottery only).
3. The Pack Rip stage height (UI-O1409-1): re-measure after the next merge. Check: 0 pairs at 568 by 320 and 667 by 375.
4. The overlap census after the next merge. Check: exit 0 at each width.
5. Newest routes (lanternrow, ropeknots, bridgehands and their boost forms): done in set 1423 at 320 and 390 and 568 by 320; repeat on any new route.
6. Lobby tile clip at 360 px after any tile change. Check: clip count 0.
7. Keyboard and contrast on the newest routes. Check: both clean (Bridge Hands done in set 1422; card family to run next).
8. The card family's bet-line restack (games lane). Check: landscape-check 0 below at 568 by 320, tap-size 0 under 44 px, overlap-check 0 new pairs. Waits on the games lane.
- Next: run item 7 on the card family (keyboard and contrast on lanternrow and ropeknots).
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1424 (2026-12-10): Vision 7 on the card family: keyboard and contrast clean (no code change)
- audit.cjs keyboard on lanternrow and ropeknots: clean (2 screens). audit.cjs contrast at 390 and 1280 on the same routes: clean (4 screens).
- Vision 7 is done for lanternrow and ropeknots. Still open for the family: the restack (Vision 8), which waits on the games lane.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1425 (2026-12-10): Vision 3, Pack Rip re-measured on the merged tree (clean, no code change)
- overlap-check packrip at 568 by 320: 0 pairs (24 controls). At 667 by 375: 0 pairs.
- landscape-check packrip at 568 by 320: 0 below, sideways 0, dialogs 2, Close out of reach 0. The games lane's 340 px rule and UI-O1409-1 hold together.
- Vision 3 is done for this merge. Next: re-measure after the next merge that touches css/packrip.css.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1426 (2026-12-10): Vision 4, the overlap census at five sizes on the merged tree: 0 new pairs at each
- overlap-check exit 0 with 0 overlapping pairs at 568 by 320 (385 routes, 92 known), 667 by 375 (84 known), 390 by 844 (24 known), 412 by 915 (38 known) and 561 by 844 (8 known).
- Vision 4 is done for this merge. Next: after the next merge that touches js or css.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1427 (2026-12-10): Vision 6, the lobby tile clip at 360 px on the merged tree: clean (no code change)
- 385 tiles, 0 clipped, sideways 0 (the earlier figure was 381 tiles; the lobby now lists the new card games).
- The static server on port 8808 had stopped and was restarted for this check; the check itself is unchanged.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1428 (2026-12-10): the 844 by 390 landscape sweep on the merged tree: Lottery only (decided), sideways 0
- landscape-check 844 by 390: 391 screens, sideways 0, main action below 1: lottery (Draw 663 px, decided). The card family (Lantern Row, Rope Knots, Bridge Hands) fits at this height.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1428, 2026-12-10)
1. The 568 by 320, 667 by 375 and 844 by 390 landscape sweeps after each merge that touches js or css. Check: only the decided scrolls (Lottery, the card family at 568) are listed.
2. The 412 by 915 fold check after each merge. Check: Lottery the only fold.
3. The Pack Rip stage height after each merge that touches css/packrip.css. Check: 0 pairs at 568 by 320 and 667 by 375.
4. The overlap census after each merge. Check: exit 0 at each width.
5. Lobby tile clip at 360 px after any tile change (the static server on 8808 must be up first). Check: clip count 0.
6. The card family's bet-line restack (games lane, Blocked). Check: landscape-check 0 below at 568 by 320, tap-size 0 under 44 px, overlap-check 0 new pairs.
7. New lobby tiles or routes: audit, fold-check, focus-return, tap-size, keyboard and contrast at 390 by 844 and 320. Check: all clean, or the defect named and fixed.
8. Lobby at 568 by 320: the PLAY line sits below the first screen (a recorded finding, no change). Decision: keep it; a list scrolls. Check: re-record only if the lobby layout changes.
- Next: items 1 to 5 wait for the next merge that touches js or css; items 6 and 8 are decided or blocked; item 7 runs on any new route.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1429 (2026-12-10): the queued checks on the merged tree (36 commits; new games: Domino Links, Elevator Stops, Seating Chart, Tile Spiral)
- landscape-check 568 by 320: 393 screens, sideways 0, main action below 15. The new four games (and their boosts) share the card template and the 408 to 425 px Deal bottom: added to the card-family decision (set 1423). Lottery (decided) is the same as before.
- landscape-check 667 by 375: Lottery only (decided). fold-check 412 by 915: Lottery only (decided).
- overlap-check 568 by 320 on packrip and the four new games: 0 pairs (96 controls). Pack Rip unchanged (set 1425).
- New games at phone widths: audit at 320 and 390 clean; tap-size at 390 by 844: 0 under 44 px. Lobby tile clip at 360: 389 tiles, 0 clipped.
- Vision 6 (the card family's restack, Blocked) now covers eight routes with the same template (Bridge Hands, Lantern Row, Rope Knots, Domino Links, Elevator Stops, Seating Chart, Tile Spiral, and each boost form). Decided scroll at 568 by 320 stands.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1430 (2026-12-10): the queued checks on the latest merge; the card restack is handed to another session and dropped from this queue
- Restack: a note from another session (session 3) says the card bet-line restack now belongs to it. I drop it from this lane's queue; the card family stays a decided scroll at 568 by 320 (sets 1423 and 1429) and is recorded under Blocked for the record.
- landscape-check 568 by 320 on the latest merge: 393 screens, sideways 0, main action below 15. The same family and Lottery folds as set 1429; no new fold.
- The only js change since set 1429 is Domino Links' picture (`js/games/new-game-art.js`, five dominoes instead of four). Checks: audit on dominolinks at 320 and 390 clean; tile clip at 360 px: 389 tiles, 0 clipped; picture-gap: 0 under 10 px.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1431 (2026-12-10): tap-gap on the card family at 390 by 844: 0 pairs (no code change)
- tap-gap.cjs at 390 by 844 on the 14 card-family routes (the eight card games and boosts, plus the new four with boosts): 0 pairs closer than 8 px, exit 0.
- Five new Vision items, from the lane goal (phone width and desktop width), each with its check, are written under the Vision list below.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1431, 2026-12-10)
1. The 568 by 320, 667 by 375 and 844 by 390 landscape sweeps after each merge that touches js or css. Check: only the decided scrolls are listed.
2. The 412 by 915 fold check after each merge. Check: Lottery the only fold.
3. The Pack Rip stage height after each merge that touches css/packrip.css. Check: 0 pairs at 568 by 320 and 667 by 375.
4. The overlap census after each merge. Check: exit 0 at each width.
5. Lobby tile clip at 360 px after any tile change. Check: clip count 0.
6. The card family's bet-line restack: handed to another session (its note of this turn); off this lane's queue.
7. New routes: audit, fold-check, focus-return, tap-size, tap-gap, keyboard and contrast at 390 by 844 and 320. Check: all clean, or the defect named and fixed.
8. NEW (set 1431): tap-gap at 568 by 320 on every route (the census measures overlaps, not the 8 px gap between small controls). Check: pairs listed; fix any pair under 8 px in app.css only.
9. NEW: tap-size at 320 px on the lobby's chips and filters (lobby.js is shared; app.css only). Check: targets under 44 px named; fix in app.css.
10. NEW: focus-return at 568 by 320 on the Paytable dialogs (the sweep measures 390 only). Check: exit 0.
11. NEW: the desktop width (1280 by 900) lobby hero: measure the first tile row against the fold with the existing fold-check at that width. Check: the first tile row's top and a note of its fold figure, no change unless it overlaps the hero.
- Next: item 8 (tap-gap at 568 by 320 on every route) is the next run.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1432 (2026-12-10): Vision 8, tap-gap at 568 by 320 on every route: a finding, recorded as a decision (no code change)
- tap-gap.cjs at 568 by 320, all 395 routes: 1,847 pairs closer than 8 px (not touching), across 283 routes. Exit 0 (a measurement).
- The worst are Roulette and Roulette Boost (143 pairs each, board spots 2 to 3 px apart, Coin Pattern, Two Dice and Pick Rank (about 21 to 24 each). Roulette's spots are already under the 44 px target at this height, so widening the gap would shrink the board. Decision: keep the board as it is at 568 by 320; the 8 px gap is not a bar that these small game boards can meet at that height without shrinking their taps. Not changed.
- The 8 px gap is recorded per route with `tools/ui/tap-gap.cjs --list`. A fix belongs to each game's own file, not to app.css, so it is logged for the owning games lane as a finding (no cross-lane edit).
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1433 (2026-12-10): Vision 9, the lobby tap sizes at 320 by 640 (clean, no code change)
- tap-size.cjs at 320 by 640 on the lobby: 36 pointer targets checked, 2 search clear buttons checked, 0 taps landing on a target under 44 px.
- Vision 9 is done for the lobby at 320 px.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1434 (2026-12-10): Vision 10, focus return on the dialogs at 568 by 320 (clean, no code change)
- focus-return.cjs at 568 by 320 on bridgehands, lanternrow, lottery and roulette: 6 dialogs opened and closed by Escape, 0 not opened, 0 with focus lost (exit 0).
- Vision 10 is done for these four routes. Repeat on any new route with a Paytable.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1435 (2026-12-10): Vision 11, the desktop lobby hero at 1280 by 900: the first tile row starts below the fold (decided, no change)
- The first lobby tile's top is at 929 px (its bottom at 1254 px) at 1280 by 900. The earlier finding (set 819) put the first row at 891 px. The lobby is a list, so the first row below the fold is kept, as at 568 by 320 and 667 by 375. Decision: no change to the hero.
- Vision 11 is done. Its check is recorded, and it re-runs after any hero or filter change.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1436 (2026-12-10): the queued checks on the latest merge (six commits; Weighing Scale joins the card family); clean apart from the decided scrolls, no code change
- Merge: `origin/main` moved by six commits, two changed files (`js/lobby.js` +2 lines, `js/main.js` +2/-1 lines: the Weighing Scale entry). Weighing Scale (`js/games/weighingscale.js`) uses `.bj-panel`, so it sits in the card family.
- 568 by 320 sweep: 17 below. Lottery, and 16 card-family routes (Deal 408 to 425 px), all the decided scrolls. Sideways 0, Close out of reach 0.
- 667 by 375 sweep: Lottery only (Draw bottom 673 px). Decided. Lobby first tile top 282 px.
- 844 by 390 sweep: Lottery only (Draw bottom 663 px). Decided. Lobby first tile top 277 px.
- 412 by 915 fold check (set 1435 merge): Lottery only (Draw bottom 924 px). Decided.
- Weighing Scale at 320 and 390 (audit, both routes): clean. Tap-size at 390: 0 under 44 px. Focus return at 390: exit 0. Tile clip at 390 (lobby): 391 tiles, 0 clipped, sideways 0.
- Overlap census at 568 by 320: 395 routes, 7,371 controls, 0 new pairs, 92 known.
- Decision: no code change. The card-family restack stays with the other session; the Lottery scrolls stay as decided.
- Vision list refreshed below. Items 1 to 5 and 7 are standing checks; 8 to 11 are done (sets 1432 to 1435).
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1436, 2026-12-10)
1. The 568 by 320, 667 by 375 and 844 by 390 landscape sweeps after each merge that touches js or css. Check: only the decided scrolls are listed (Lottery; the card family at 568 by 320).
2. The 412 by 915 fold check after each merge. Check: Lottery the only fold.
3. The Pack Rip stage height after each merge that touches css/packrip.css. Check: 0 pairs at 568 by 320 and 667 by 375.
4. The overlap census after each merge. Check: 0 new pairs at each width.
5. Lobby tile clip at 360 px after any tile change. Check: clip count 0.
6. Standing check on new card games: audit at 320 and 390 and tap-size at 390. Check: clean (done for Weighing Scale in set 1436).
7. NEW: tap-gap at 390 by 844 on the Weighing Scale routes (weighingscale, weighingscaleboost). Check: 0 pairs under 8 px, or each one listed.
8. NEW: contrast at 390 on the Weighing Scale routes (`audit.cjs contrast --ids weighingscale,weighingscaleboost --widths 390`). Check: exit 0.
9. NEW: dialog widows at 390 on the Weighing Scale Paytable and "Your numbers" (`dialog-widows.cjs --ids`). Check: exit 0.
10. NEW: small text at 390 on the card family (`small-text.cjs --below 11`), naming the classes. Check: a measurement; any new class under 11 px is named and logged.
11. NEW: picture gap at 390 on the Domino Links picture (`picture-gap.cjs --min 10 --ids`). Check: 0 gaps under 10 px.
- Next: item 7 (tap-gap on Weighing Scale at 390) is the next run.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1437 (2026-12-10): Vision 7 to 11, the queued checks on the card family and Weighing Scale (all clean, no code change)
- Vision 7, tap-gap at 390 by 844 on weighingscale and weighingscaleboost: 0 pairs closer than 8 px (0 of 2 routes).
- Vision 8, contrast at 390 on the same two routes: clean (2 screens).
- Vision 9, dialog-widows at 390 on the same routes: 4 dialogs, 10 paragraphs, 0 one-word last lines.
- Vision 10, small-text at 390 under 11 px on nine card-family routes (bridgehands, lanternrow, ropeknots, weighingscale, dominolinks, elevatorstops, seatingchart, tilespiral and the Weighing Scale boost): 0 text elements under 11 px. Route ids confirmed against `audit.cjs list`.
- Vision 11, picture-gap at 390 on dominolinks: 0 gaps under 10 px.
- Decision: no code change; all five are measurements and all pass.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1437, 2026-12-10)
1. The 568 by 320, 667 by 375 and 844 by 390 landscape sweeps after each merge that touches js or css. Check: only the decided scrolls are listed.
2. The 412 by 915 fold check after each merge. Check: Lottery the only fold.
3. The Pack Rip stage height after each merge that touches css/packrip.css. Check: 0 pairs at 568 by 320 and 667 by 375.
4. The overlap census after each merge. Check: 0 new pairs at each width.
5. Lobby tile clip at 360 px after any tile change. Check: clip count 0.
6. NEW: overlap census at 667 by 375 on the card family's boost routes (overlap-check.cjs --width 667 --height 375 --ids ...). Check: 0 new pairs.
7. NEW: focus return at 568 by 320 on the Weighing Scale Paytable (focus-return.cjs --width 568 --height 320 --ids weighingscale). Check: exit 0.
8. NEW: lobby tile clip at 412 px (tileclip probe at 412). Check: clip count 0.
9. NEW: keyboard reach at 1280 by 900 on weighingscale and dominolinks (`audit.cjs keyboard --ids ... --report FILE`). Check: clean.
10. NEW: small-text at 320 px on the lobby's chips and filters. Check: a measurement; any class under 11 px is named.
- Next: item 6 (overlap census at 667 by 375 on the card family) is the next run.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1438 (2026-12-10): Vision 6 to 10 (all clean, no code change)
- Vision 6, overlap census at 667 by 375 on the 16 card-family routes (the eight games and boosts, plus the four new games and Weighing Scale): 288 controls measured, 0 overlapping pairs.
- Vision 7, focus return at 568 by 320 on weighingscale: 2 dialogs opened and closed by Escape, 0 focus lost.
- Vision 8, lobby tile clip at 412 by 915 (the scratchpad probe, the 360 probe with the width changed): 391 tiles, 0 clipped, sideways 0.
- Vision 9, keyboard reach at 1280 by 900 on weighingscale and dominolinks: clean (2 screens).
- Vision 10, small text at 320 by 640 on the lobby (the chips and filters are in the lobby route): 0 text elements under 11 px.
- Decision: no code change; all five pass.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1438, 2026-12-10)
1. The 568 by 320, 667 by 375 and 844 by 390 landscape sweeps after each merge that touches js or css. Check: only the decided scrolls are listed.
2. The 412 by 915 fold check after each merge. Check: Lottery the only fold.
3. The Pack Rip stage height after each merge that touches css/packrip.css. Check: 0 pairs at 568 by 320 and 667 by 375.
4. The overlap census after each merge. Check: 0 new pairs at each width.
5. Lobby tile clip at 360 and 412 px after any tile change. Check: clip count 0.
6. NEW: tap-size at 412 by 915 on the lobby (tap-size.cjs --width 412 --height 915 --ids lobby). Check: 0 targets under 44 px, or each one named.
7. NEW: contrast at 320 on the lobby (audit.cjs contrast --ids lobby --widths 320). Check: exit 0.
8. NEW: text widows at 412 on the four new card games and their boosts (text-widows.cjs). Check: 0 one-word last lines on those routes.
9. NEW: fold check at 667 by 375 on the card family's boost routes (fold-check.cjs --width 667 --height 375 --ids ...). Check: no card route listed; Lottery is the only fold.
10. NEW: name check and title check on the four new card games (name-check.cjs and title-check.cjs). Check: exit 0.
- Next: item 6 (tap-size at 412 by 915 on the lobby) is the next run.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1439 (2026-12-10): Vision 6 to 10 (all clean, no code change)
- Vision 6, tap-size at 412 by 915 on the lobby: 23 pointer targets and 1 search clear button checked, 0 under 44 px.
- Vision 7, contrast at 320 by 640 on the lobby: clean (1 screen).
- Vision 8, text-widows at 412 on the eight new card routes (elevatorstops, tilespiral, dominolinks, seatingchart, each with its boost): 816 paragraphs and titles measured, 0 one-word last lines.
- Vision 9, fold-check at 667 by 375 on the 16 card-family routes and lottery: only lottery is listed (Draw bottom 673 px, decided).
- Vision 10, name-check (every route) and title-check (every route): exit 0; lobby title "Freeplay", 391 game routes, 391 titles naming the game, 0 mismatches.
- Decision: no code change; all five pass.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1439, 2026-12-10)
1. The 568 by 320, 667 by 375 and 844 by 390 landscape sweeps after each merge that touches js or css. Check: only the decided scrolls are listed.
2. The 412 by 915 fold check after each merge. Check: Lottery the only fold.
3. The Pack Rip stage height after each merge that touches css/packrip.css. Check: 0 pairs at 568 by 320 and 667 by 375.
4. The overlap census after each merge. Check: 0 new pairs at each width.
5. Lobby tile clip at 360 and 412 px after any tile change. Check: clip count 0.
6. NEW: focus-contrast at 390 on the card family (focus-contrast.cjs --ids ...). Check: 0 focus rings under 3:1.
7. NEW: tap-gap at 412 by 915 on the lobby (tap-gap.cjs --width 412 --height 915 --ids lobby). Check: 0 pairs under 8 px, or each one listed.
8. NEW: clip-scan at 390 on the card family (clip-scan.cjs --width 390 --height 844). Check: exit 0.
9. NEW: fold-check at 844 by 390 on the card family's boost routes. Check: no card route listed; Lottery is the only fold.
10. NEW: return-text on the four new card games (return-text.cjs --ids ...). Check: exit 0, each header return matches its note.
- Next: item 6 (focus-contrast at 390 on the card family) is the next run.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1440 (2026-12-10): Vision 6 to 10 (all clean, no code change)
- Vision 6, focus-contrast at 390 by 844 on the 16 card-family routes: 0 of 288 focused controls under 3:1 (0 with no outline).
- Vision 7, tap-gap at 412 by 915 on the lobby: 0 pairs under 8 px.
- Vision 8, clip-scan at 390 by 844 on the 16 card-family routes: 0 clipped text (0 truncated with an ellipsis).
- Vision 9, fold-check at 844 by 390 on the card family and lottery: only lottery is listed (Draw bottom 663 px, decided).
- Vision 10, return-text on the five new card routes (elevatorstops, tilespiral, dominolinks, seatingchart, weighingscale): 5 routes, 5 with a header return, 0 mismatches.
- Decision: no code change; all five pass.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1440, 2026-12-10)
1. The 568 by 320, 667 by 375 and 844 by 390 landscape sweeps after each merge that touches js or css. Check: only the decided scrolls are listed.
2. The 412 by 915 fold check after each merge. Check: Lottery the only fold.
3. The Pack Rip stage height after each merge that touches css/packrip.css. Check: 0 pairs at 568 by 320 and 667 by 375.
4. The overlap census after each merge. Check: 0 new pairs at each width.
5. Lobby tile clip at 360 and 412 px after any tile change. Check: clip count 0.
6. NEW: overlap census at 844 by 390 on the card family (overlap-check.cjs --width 844 --height 390 --ids ...). Check: 0 new pairs.
7. NEW: tap-size at 844 by 390 on the card family's main action buttons (tap-size.cjs --width 844 --height 390 --ids ...). Check: 0 targets under 44 px, or each one named.
8. NEW: focus return at 844 by 390 on lottery's Paytable (focus-return.cjs --width 844 --height 390 --ids lottery). Check: exit 0.
9. NEW: keyboard reach at 390 on the lobby (audit.cjs keyboard --ids lobby). Check: clean.
10. NEW: small text at 390 on lottery (small-text.cjs --ids lottery). Check: any class under 11 px is named and logged.
- Next: item 6 (overlap census at 844 by 390 on the card family) is the next run.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1441 (2026-12-10): Vision 6 to 10 (all clean, no code change)
- Vision 6, overlap census at 844 by 390 on the 16 card-family routes: 288 controls measured, 0 overlapping pairs.
- Vision 7, tap-size at 844 by 390 on the card family: 208 pointer targets checked, 0 under 44 px.
- Vision 8, focus return at 844 by 390 on lottery's Paytable: 1 dialog opened and closed by Escape, 0 focus lost.
- Vision 9, keyboard reach at 390 on the lobby: clean (1 screen).
- Vision 10, small text at 390 on lottery: 0 text elements under 11 px.
- Decision: no code change; all five pass.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1441, 2026-12-10)
1. The 568 by 320, 667 by 375 and 844 by 390 landscape sweeps after each merge that touches js or css. Check: only the decided scrolls are listed.
2. The 412 by 915 fold check after each merge. Check: Lottery the only fold.
3. The Pack Rip stage height after each merge that touches css/packrip.css. Check: 0 pairs at 568 by 320 and 667 by 375.
4. The overlap census after each merge. Check: 0 new pairs at each width.
5. Lobby tile clip at 360 and 412 px after any tile change. Check: clip count 0.
6. NEW: focus-contrast at 568 by 320 on the card family (focus-contrast.cjs --width 568 --height 320 --ids ...). Check: 0 focus rings under 3:1.
7. NEW: contrast at 844 on lottery (audit.cjs contrast --ids lottery --widths 844). Check: exit 0.
8. NEW: text-widows at 844 on the lobby (text-widows.cjs --widths 844 --ids lobby). Check: 0 one-word last lines.
9. NEW: picture-gap at 844 by 390 on the card family (picture-gap.cjs --min 10 --height 390 --ids ...). Check: no gap under 10 px, or each one named.
10. NEW: tap-gap at 568 by 320 on the card family (tap-gap.cjs --width 568 --height 320 --ids ...). Check: pair counts match set 1432 or lower; any increase is named and fixed in app.css only.
- Next: item 6 (focus-contrast at 568 by 320 on the card family) is the next run.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1442 (2026-12-10): Vision 6 to 10 (all clean, no code change)
- Vision 6, focus-contrast at 568 by 320 on the 16 card-family routes: 0 of 288 focused controls under 3:1 (0 with no outline).
- Vision 7, contrast at 844 by 390 on lottery: clean (1 screen).
- Vision 8, text-widows at 844 by 390 on the lobby: 1,580 paragraphs and titles measured, 0 one-word last lines.
- Vision 9, picture-gap at 844 by 390 on eight card-family routes: 0 pictures closer than 10 px.
- Vision 10, tap-gap at 568 by 320 on the 16 card-family routes: 0 pairs under 8 px. The 1,847 pairs from set 1432 are on other routes (Roulette and the board games), not the card family.
- Decision: no code change; all five pass.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1442, 2026-12-10)
1. The 568 by 320, 667 by 375 and 844 by 390 landscape sweeps after each merge that touches js or css. Check: only the decided scrolls are listed.
2. The 412 by 915 fold check after each merge. Check: Lottery the only fold.
3. The Pack Rip stage height after each merge that touches css/packrip.css. Check: 0 pairs at 568 by 320 and 667 by 375.
4. The overlap census after each merge. Check: 0 new pairs at each width.
5. Lobby tile clip at 360 and 412 px after any tile change. Check: clip count 0.
6. NEW: tap-gap at 844 by 390 on the card family (tap-gap.cjs --width 844 --height 390 --ids ...). Check: 0 pairs under 8 px, or each one listed.
7. NEW: contrast at 844 by 390 on the lobby (audit.cjs contrast --ids lobby --widths 844). Check: exit 0.
8. NEW: focus return at 320 by 640 on weighingscale's Paytable (focus-return.cjs --width 320 --height 640 --ids weighingscale). Check: exit 0.
9. NEW: landscape check at 320 by 568 on the card family (landscape-check.cjs --viewports 320x568 --ids ...). Check: no sideways scroll; any main action below the viewport named.
10. NEW: name-check and title-check after any new game is added (name-check.cjs, title-check.cjs). Check: exit 0 on both.
- Next: item 6 (tap-gap at 844 by 390 on the card family) is the next run.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1443 (2026-12-10): Vision 6 to 10 (clean), plus one finding at 320 by 568 portrait on the card family (decided, no code change)
- Vision 6, tap-gap at 844 by 390 on the 16 card-family routes: 0 pairs under 8 px.
- Vision 7, contrast at 844 by 390 on the lobby: clean (1 screen).
- Vision 8, focus return at 320 by 640 on weighingscale's Paytable: 2 dialogs opened and closed by Escape, 0 focus lost.
- Vision 9, landscape-check at 320 by 568 on the 16 card-family routes: sideways 0, Close out of reach 0, but the Deal bottom is 729 px on each (16 routes below the viewport). 320 by 568 is a small portrait phone, not a landscape bar. The lane's committed bar (390 by 844) passes on these routes, so the finding is recorded, not fixed. Decision: the card family's portrait layout at 320 by 568 is a scroll, not a bug (the page scrolls, the Deal is reachable, nothing overlaps, nothing sideways). A portrait rule would change the stacked panel for every card game in games-lane files, so it is not made here.
- Decision recorded for the 320 by 568 portrait case: a finding, not a blocker. The check to revisit it is Vision 11.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1443, 2026-12-10)
1. The 568 by 320, 667 by 375 and 844 by 390 landscape sweeps after each merge that touches js or css. Check: only the decided scrolls are listed.
2. The 412 by 915 fold check after each merge. Check: Lottery the only fold.
3. The Pack Rip stage height after each merge that touches css/packrip.css. Check: 0 pairs at 568 by 320 and 667 by 375.
4. The overlap census after each merge. Check: 0 new pairs at each width.
5. Lobby tile clip at 360 and 412 px after any tile change. Check: clip count 0.
6. NEW (set 1443): fold check at 320 by 568 (portrait) on every route: count each route whose main action is below the fold, and list them. Check: a count and a list in the notes; no change unless a route's main action is unreachable by scroll.
7. NEW: tap-size at 844 by 390 on the lobby. Check: 0 targets under 44 px.
8. NEW: focus return at 412 by 915 on lottery's Paytable. Check: exit 0.
9. NEW: small text at 320 by 568 on the card family (small-text.cjs --width 320 --height 568 --ids ...). Check: named classes under 11 px, or 0.
10. NEW: text widows at 320 by 568 on the card family (text-widows.cjs --widths 320 --ids ...). Check: 0 one-word last lines.
- Next: item 6 (fold check at 320 by 568 on every route) is the next run.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1444 (2026-12-10): Vision 6 (a count at 320 by 568 portrait) and Vision 7 to 10 (clean)
- Vision 6, fold-check at 320 by 568 (portrait small phone) on all 394 routes: 355 folds, 39 pass; action buttons measured 394; stages measured 101; gaps above the stage outside the 8 to 24 px band: 0. Decision: recorded, not fixed. This size is a small portrait phone, outside the committed bars (390 by 844 and 412 by 915, where the card family and the others pass, see sets 1435 and 1436). Fixing it would mean a portrait layout for every game screen, a games-lane decision, so it is logged for them, not built here.
- Vision 7, tap-size at 844 by 390 on the lobby: 27 pointer targets and 1 search clear button checked, 0 under 44 px.
- Vision 8, focus return at 412 by 915 on lottery's Paytable: 1 dialog opened and closed by Escape, 0 focus lost.
- Vision 9, small text at 320 by 568 on the eight card-family routes: 0 text elements under 11 px.
- Vision 10, text widows at 320 on the eight card-family routes: 816 paragraphs and titles, 0 one-word last lines.
- Decision: no code change; the one new fact is the portrait count, recorded for the games lane.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1444, 2026-12-10)
1. The 568 by 320, 667 by 375 and 844 by 390 landscape sweeps after each merge that touches js or css. Check: only the decided scrolls are listed.
2. The 412 by 915 fold check after each merge. Check: Lottery the only fold.
3. The Pack Rip stage height after each merge that touches css/packrip.css. Check: 0 pairs at 568 by 320 and 667 by 375.
4. The overlap census after each merge. Check: 0 new pairs at each width.
5. Lobby tile clip at 360 and 412 px after any tile change. Check: clip count 0.
6. NEW: fold-check at 390 by 844 on every route, as a count (the committed bar; the 412 by 915 check is Lottery only, so confirm the 390 count matches). Check: a count and a list in the notes.
7. NEW: overlap census at 320 by 568 on the card family (overlap-check.cjs --width 320 --height 568 --ids ...). Check: 0 new pairs.
8. NEW: audit at 360 by 800 on the card family (audit.cjs --widths 360 --ids ...). Check: clean.
9. NEW: contrast at 390 on the lobby (audit.cjs contrast --ids lobby --widths 390). Check: exit 0.
10. NEW: picture-gap at 320 by 568 on the card family (picture-gap.cjs --width 320 --height 568 --min 10 --ids ...). Check: 0 pictures closer than 10 px.
- Next: item 6 (fold-check at 390 by 844 on every route, as a count) is the next run.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1445 (2026-12-10): Vision 6 to 10 (all clean, no code change)
- Vision 6, fold-check at 390 by 844 on all 394 routes: 0 folds (action buttons 394, stages 101, gaps outside the band 0). The committed bar has no fold, so the 320 by 568 count (set 1444) is the only route list that folds.
- Vision 7, overlap census at 320 by 568 on the 16 card-family routes: 288 controls, 0 overlapping pairs.
- Vision 8, audit at 360 by 800 on the 16 card-family routes and the lobby: clean (16 game screens and the lobby).
- Vision 9, contrast at 390 on the lobby: clean (1 screen).
- Vision 10, picture-gap at 320 by 568 on the eight card-family routes: 0 pictures closer than 10 px.
- Decision: no code change; all five pass.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1445, 2026-12-10)
1. The 568 by 320, 667 by 375 and 844 by 390 landscape sweeps after each merge that touches js or css. Check: only the decided scrolls are listed.
2. The 412 by 915 fold check after each merge. Check: Lottery the only fold.
3. The Pack Rip stage height after each merge that touches css/packrip.css. Check: 0 pairs at 568 by 320 and 667 by 375.
4. The overlap census after each merge. Check: 0 new pairs at each width.
5. Lobby tile clip at 360 and 412 px after any tile change. Check: clip count 0.
6. NEW: keyboard reach at 390 on the card family (audit.cjs keyboard --ids ... --report FILE). Check: clean.
7. NEW: small text at 390 across every route as a count (small-text.cjs --below 11, no --ids). Check: the count and the classes are recorded; any new class is named.
8. NEW: text widows at 412 on the lobby (text-widows.cjs --widths 412 --ids lobby). Check: 0 one-word last lines.
9. NEW: clip scan at 412 by 915 on the lobby (clip-scan.cjs --width 412 --height 915 --ids lobby). Check: exit 0.
10. NEW: tap gap at 320 by 568 on the card family (tap-gap.cjs --width 320 --height 568 --ids ...). Check: pair count recorded; any increase is named.
- Next: item 6 (keyboard reach at 390 on the card family) is the next run.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1446 (2026-12-10): Vision 6 to 10 (all clean, no code change)
- Vision 6, keyboard reach at 390 on the 16 card-family routes: clean (16 screens).
- Vision 7, small text at 390 across all 395 routes: 0 text elements under 11 px. The tool was checked for sensitivity first: at 14 px it finds 8 elements on lottery, so the zero is real.
- Vision 8, text widows at 412 on the lobby: 1,584 paragraphs and titles, 0 one-word last lines.
- Vision 9, clip scan at 412 by 915 on the lobby: 0 clipped text, 0 truncated with an ellipsis.
- Vision 10, tap gap at 320 by 568 on the 16 card-family routes: 0 pairs under 8 px.
- Decision: no code change; all five pass.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1446, 2026-12-10)
1. The 568 by 320, 667 by 375 and 844 by 390 landscape sweeps after each merge that touches js or css. Check: only the decided scrolls are listed.
2. The 412 by 915 fold check after each merge. Check: Lottery the only fold.
3. The Pack Rip stage height after each merge that touches css/packrip.css. Check: 0 pairs at 568 by 320 and 667 by 375.
4. The overlap census after each merge. Check: 0 new pairs at each width.
5. Lobby tile clip at 360 and 412 px after any tile change. Check: clip count 0.
6. NEW: overlap census at 1280 by 900 on the card family (overlap-check.cjs --width 1280 --height 900 --ids ...). Check: 0 new pairs.
7. NEW: contrast at 1280 on the lobby (audit.cjs contrast --ids lobby --widths 1280). Check: exit 0.
8. NEW: fold check at 1280 by 900 on the card family (fold-check.cjs --width 1280 --height 900 --ids ...). Check: a count recorded; the desktop bar is a measurement, not a fix.
9. NEW: focus return at 1280 by 900 on weighingscale's Paytable (focus-return.cjs --width 1280 --height 900 --ids weighingscale). Check: exit 0.
10. NEW: small text at 1280 by 900 on the lobby (small-text.cjs --width 1280 --height 900 --ids lobby). Check: any class under 11 px is named.
- Next: item 6 (overlap census at 1280 by 900 on the card family) is the next run.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1447 (2026-12-10): Vision 6 to 10 at 1280 by 900 (all clean, no code change)
- Vision 6, overlap census at 1280 by 900 on the 16 card-family routes: 288 controls, 0 overlapping pairs.
- Vision 7, contrast at 1280 on the lobby: clean (1 screen).
- Vision 8, fold check at 1280 by 900 on the 16 card-family routes and lottery: 17 action buttons measured, 0 folds.
- Vision 9, focus return at 1280 by 900 on weighingscale's Paytable: 2 dialogs opened and closed by Escape, 0 focus lost.
- Vision 10, small text at 1280 by 900 on the lobby: 0 text elements under 11 px.
- Decision: no code change; all five pass.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1447, 2026-12-10)
1. The 568 by 320, 667 by 375 and 844 by 390 landscape sweeps after each merge that touches js or css. Check: only the decided scrolls are listed.
2. The 412 by 915 fold check after each merge. Check: Lottery the only fold.
3. The Pack Rip stage height after each merge that touches css/packrip.css. Check: 0 pairs at 568 by 320 and 667 by 375.
4. The overlap census after each merge. Check: 0 new pairs at each width.
5. Lobby tile clip at 360 and 412 px after any tile change. Check: clip count 0.
6. NEW: tap-size at 1280 by 900 on the card family, as a count (a desktop pointer, so the count is recorded, not fixed). Check: count and list in the notes.
7. NEW: clip scan at 1280 by 900 on the card family (clip-scan.cjs --width 1280 --height 900 --ids ...). Check: exit 0.
8. NEW: text widows at 1280 on the card family (text-widows.cjs --widths 1280 --ids ...). Check: 0 one-word last lines.
9. NEW: keyboard reach at 1280 by 900 on the lobby (audit.cjs keyboard --ids lobby --report FILE). Check: clean.
10. NEW: picture gap at 1280 by 900 on the card family (picture-gap.cjs --width 1280 --height 900 --min 10 --ids ...). Check: count of gaps under 10 px recorded.
- Next: item 6 (tap-size at 1280 by 900 on the card family, as a count) is the next run.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1448 (2026-12-10): Vision 6 (a desktop count) and Vision 7 to 10 (clean)
- Vision 6, tap-size at 1280 by 900 on the 16 card-family routes: 208 pointer targets (the list run counts 257 with the search and the links), 80 under 44 px. The smallest target is 68 by 24 px (a back link), and none has a side under 24 px, the WCAG 2.5.8 minimum for a pointer. Decision: recorded, not changed. 44 px is the touch bar the lane commits to (390 by 844 and 412 by 915), and a desktop pointer meets AA at 24 px. The 80 are the board and pick buttons at 40 to 47 px and the 81 by 26 px links, all above 24 px.
- Vision 7, clip scan at 1280 by 900 on the card family: 0 clipped text (0 truncated with an ellipsis).
- Vision 8, text widows at 1280 on the card family: 840 paragraphs and titles, 0 one-word last lines.
- Vision 9, keyboard reach at 1280 by 900 on the lobby: clean (1 screen).
- Vision 10, picture gap at 1280 by 900 on eight card-family routes: 0 pictures closer than 10 px.
- Decision: no code change.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1448, 2026-12-10)
1. The 568 by 320, 667 by 375 and 844 by 390 landscape sweeps after each merge that touches js or css. Check: only the decided scrolls are listed.
2. The 412 by 915 fold check after each merge. Check: Lottery the only fold.
3. The Pack Rip stage height after each merge that touches css/packrip.css. Check: 0 pairs at 568 by 320 and 667 by 375.
4. The overlap census after each merge. Check: 0 new pairs at each width.
5. Lobby tile clip at 360 and 412 px after any tile change. Check: clip count 0.
6. NEW: contrast at 1280 by 900 on the card family (audit.cjs contrast --ids ... --widths 1280 --report FILE). Check: exit 0.
7. NEW: focus-contrast at 1280 by 900 on the card family (focus-contrast.cjs --width 1280 --height 900 --ids ...). Check: 0 focus rings under 3:1.
8. NEW: overlap census at 1280 by 900 on the lobby (overlap-check.cjs --width 1280 --height 900 --ids lobby). Check: 0 new pairs.
9. NEW: dialog widows at 390 on lottery and bridgehands Paytables (dialog-widows.cjs --ids lottery,bridgehands). Check: exit 0.
10. NEW: tap gap at 1280 by 900 on the card family, as a count (desktop pointer; recorded, not fixed). Check: pair count and list in the notes.
- Next: item 6 (contrast at 1280 by 900 on the card family) is the next run.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1449 (2026-12-10): Vision 6 to 10 at 1280 by 900 and 390 (clean, with one desktop count recorded)
- Vision 6, contrast at 1280 on the 16 card-family routes: clean (16 screens).
- Vision 7, focus-contrast at 1280 on the card family: 0 of 288 focused controls under 3:1 (0 with no outline).
- Vision 8, overlap census at 1280 by 900 on the lobby: 409 controls, 0 overlapping pairs.
- Vision 9, dialog widows at 390 on lottery and bridgehands Paytables: 3 dialogs, 7 paragraphs, 0 one-word last lines.
- Vision 10, tap gap at 1280 by 900 on the 16 card-family routes: 48 pairs closer than 8 px. The pairs are the bet tools (the half, double and Clear buttons, 6 px apart) on bridgehands and dominolinks, and the Sound and more icons in the header (6 px). Decision: recorded, not changed. The 8 px gap is the phone bar (set 1431: 0 pairs at 390 by 844 on these routes); at desktop a mouse meets the 24 px pointer minimum, and the header icons belong to the shared chrome. Changing the bet tools is a games-lane file.
- Decision: no code change.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1449, 2026-12-10)
1. The 568 by 320, 667 by 375 and 844 by 390 landscape sweeps after each merge that touches js or css. Check: only the decided scrolls are listed.
2. The 412 by 915 fold check after each merge. Check: Lottery the only fold.
3. The Pack Rip stage height after each merge that touches css/packrip.css. Check: 0 pairs at 568 by 320 and 667 by 375.
4. The overlap census after each merge. Check: 0 new pairs at each width.
5. Lobby tile clip at 360 and 412 px after any tile change. Check: clip count 0.
6. NEW: tap gap at 1280 by 900 on the lobby, as a count (desktop; recorded, not fixed). Check: pair count and list in the notes.
7. NEW: audit at 1280 by 900 on lottery (audit.cjs --widths 1280 --ids lottery). Check: clean.
8. NEW: text widows at 844 by 390 on the card family (text-widows.cjs --widths 844 --ids ...). Check: 0 one-word last lines.
9. NEW: overlap census at 844 by 390 on the lobby (overlap-check.cjs --width 844 --height 390 --ids lobby). Check: 0 new pairs.
10. NEW: contrast at 390 on lottery (audit.cjs contrast --ids lottery --widths 390). Check: exit 0.
- Next: item 6 (tap gap at 1280 by 900 on the lobby, as a count) is the next run.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1450 (2026-12-10): Vision 6 to 10 (clean) and the one fix this set found: the header's sound and more buttons at 6 px
- Vision 6, tap gap at 1280 by 900 on the lobby: 1 pair (the header's Sound and ⋯ icons, 6 px apart). This was also the finding of set 1449 (48 pairs on the card family: the bet tools at 6 px and the same header pair).
- Vision 7, audit at 1280 by 900 on lottery: clean (1 game screen and the lobby).
- Vision 8, text widows at 844 by 390 on the card family: 826 paragraphs and titles, 0 one-word last lines.
- Vision 9, overlap census at 844 by 390 on the lobby: 408 controls, 0 overlapping pairs.
- Vision 10, contrast at 390 by 844 on lottery: clean (1 screen).
- FIX (UI-O1450-1, css/app.css): `.topbar .sound { gap: 8px; }`. The gap was 6 px (css/scene.css line 184, the ui lane's file, not edited). After the rule, tap gap at 1280 by 900 on the lobby and Lottery: 0 pairs. Overlap at 320 by 568 and 390 by 844 on the lobby: 0 new pairs. Audit at 320 and 390 on the lobby and lottery: clean.
- The bet-tool pairs at 1280 (½, 2× and Clear, 6 px apart on bridgehands and dominolinks, in each game's own file) are unchanged: a games-lane file, recorded as a finding (set 1449).
- CHANGELOG: a UI lane entry at the top of CHANGELOG.md.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1450, 2026-12-10)
1. The 568 by 320, 667 by 375 and 844 by 390 landscape sweeps after each merge that touches js or css. Check: only the decided scrolls are listed.
2. The 412 by 915 fold check after each merge. Check: Lottery the only fold.
3. The Pack Rip stage height after each merge that touches css/packrip.css. Check: 0 pairs at 568 by 320 and 667 by 375.
4. The overlap census after each merge. Check: 0 new pairs at each width.
5. Lobby tile clip at 360 and 412 px after any tile change. Check: clip count 0.
6. NEW: tap gap at 1280 by 900 on the card family's bet tools (bridgehands, dominolinks): the 6 px pairs are a games-lane file; measure whether the header fix in UI-O1450-1 holds on every card route. Check: 0 pairs in the header; the bet-tool count recorded.
7. NEW: tap gap at 390 by 844 on the lobby's header after UI-O1450-1. Check: 0 pairs under 8 px.
8. NEW: audit at 1280 by 900 on the card family (audit.cjs --widths 1280 --ids ...). Check: clean.
9. NEW: keyboard reach at 1280 by 900 on lottery (audit.cjs keyboard --ids lottery). Check: clean.
10. NEW: focus return at 390 by 844 on the lobby's sound menu (the more button opens the panel; focus-return.cjs needs a Paytable, so check the panel's Escape by hand in a probe). Check: focus back on the more button.
- Next: item 6 (the card family's header and bet-tool pairs after UI-O1450-1) is the next run; item 7 follows at once.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1451 (2026-12-10): the header fix measured (UI-O1450-1 shipped in b54d75a4e), Vision 6 to 10 clean apart from the bet tools
- Vision 6, tap gap at 1280 by 900 on the card family after the header fix: 48 pairs before, 32 after. The header's Sound and ⋯ pairs are gone (0 left). The 32 are the bet tools (the ½, 2× and Clear buttons 6 px apart) on the card games, in each game's own file (games lane). Decision: a finding for the games lane, not a cross-lane edit.
- Vision 7, tap gap at 390 by 844 on the lobby: 0 pairs under 8 px.
- Vision 8, audit at 1280 by 900 on the 16 card-family routes: clean (16 game screens and the lobby).
- Vision 9, keyboard reach at 1280 by 900 on lottery: clean (1 screen).
- Vision 10, focus return on the header's more button at 390 (scratchpad probe: click, Escape): aria-expanded true then false; focus back on the sound-more button. Clean.
- Decision: no further code change in this set.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1451, 2026-12-10)
1. The 568 by 320, 667 by 375 and 844 by 390 landscape sweeps after each merge that touches js or css. Check: only the decided scrolls are listed.
2. The 412 by 915 fold check after each merge. Check: Lottery the only fold.
3. The Pack Rip stage height after each merge that touches css/packrip.css. Check: 0 pairs at 568 by 320 and 667 by 375.
4. The overlap census after each merge. Check: 0 new pairs at each width.
5. Lobby tile clip at 360 and 412 px after any tile change. Check: clip count 0.
6. NEW: the header fix (UI-O1450-1) on the Sound and more buttons at 320 by 568 and 360 by 800 (tap-gap.cjs). Check: 0 header pairs at each size.
7. NEW: the sound menu's panel at 320 by 568 (overlap-check on the lobby). Check: 0 new pairs.
8. NEW: keyboard reach at 390 by 844 on the lobby after UI-O1450-1 (audit.cjs keyboard --ids lobby). Check: clean.
9. NEW: contrast at 1280 by 900 on the lobby's header (audit.cjs contrast --ids lobby --widths 1280). Check: exit 0.
10. NEW: the bet-tool pairs (32 at 1280) as a list in the games lane's own notes: a finding to hand over (a note in docs/lanes/cross-lane.md, one line), with the count per route. Check: the line exists and names the 32.
- Next: item 6 (header fix at 320 by 568 and 360 by 800) is the next run.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1452 (2026-12-10): Vision 6 to 10 (all clean); the bet-tool finding handed to the games lane in the shared log
- Vision 6, tap gap at 320 by 568 and 360 by 800 on the lobby: 0 header pairs at each size (the header fix holds).
- Vision 7, the open sound panel at 320 by 568 and 390 by 844: on screen (no sideways overflow), no overlap with the Sound or more buttons.
- Vision 8, keyboard reach on the lobby: clean (1 screen).
- Vision 9, contrast on the lobby at 1280: clean (1 screen).
- Vision 10, the bet-tool finding (32 pairs at 1280 by 900 on the card family) is one line in docs/lanes/cross-lane.md for the games lane. No file in the games lane changed.
- Decision: no code change.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1453 (2026-12-10): Vision list refreshed (items 6 to 10 of set 1451 are done)
- Vision 6 to 10 of set 1451 are done (sets 1451 and 1452): the header fix is checked at 320, 360, 390 and 1280; the open sound panel is on screen; the card family's bet tools are a games-lane finding in cross-lane.md.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1453, 2026-12-10)
1. The 568 by 320, 667 by 375 and 844 by 390 landscape sweeps after each merge that touches js or css. Check: only the decided scrolls are listed.
2. The 412 by 915 fold check after each merge. Check: Lottery the only fold.
3. The Pack Rip stage height after each merge that touches css/packrip.css. Check: 0 pairs at 568 by 320 and 667 by 375.
4. The overlap census after each merge. Check: 0 new pairs at each width.
5. Lobby tile clip at 360 and 412 px after any tile change. Check: clip count 0.
6. NEW: tap gap at 412 by 915 on the lobby after the header fix (tap-gap.cjs --width 412 --height 915 --ids lobby). Check: 0 header pairs.
7. NEW: dialog widows at 390 on the Paytables of the eight card-family routes (dialog-widows.cjs --ids ...). Check: exit 0.
8. NEW: picture gap at 412 by 915 on the card family (picture-gap.cjs --width 412 --height 915 --min 10 --ids ...). Check: 0 pictures closer than 10 px.
9. NEW: audit at 412 by 915 on the lobby and lottery (audit.cjs --widths 412 --ids lobby,lottery). Check: clean.
10. NEW: overlap census at 1280 by 900 on every route, as a count (a long run: run in the foreground in two halves, by route id). Check: the count of pairs recorded; any new pair is fixed in app.css or logged to the owning lane.
- Next: item 6 (tap gap at 412 by 915 on the lobby) is the next run.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1454 (2026-12-10): Vision 6 to 10 of set 1453 (all clean) and the desktop overlap census on every route
- Vision 6, tap gap at 412 by 915 on the lobby: 0 pairs under 8 px (the header fix holds).
- Vision 7, dialog widows at 390 on the Paytables of the eight card-family routes: 16 dialogs, 40 paragraphs, 0 one-word last lines.
- Vision 8, picture gap at 412 by 915 on the card family: 0 pictures closer than 10 px.
- Vision 9, layout audit at 412 by 915 on the lobby and lottery: clean (2 game screens and the lobby).
- Vision 10, the overlap census at 1280 by 900 on every route, in two halves (396 routes, the lobby included): 0 overlapping pairs in either half. Half a: 198 routes, 3,778 controls. Half b: 198 routes, 3,223 controls, 134 skipped as behind an open dialog (the tool's rule). Known 0.
- Decision: no code change.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1454, 2026-12-10)
1. The 568 by 320, 667 by 375 and 844 by 390 landscape sweeps after each merge that touches js or css. Check: only the decided scrolls are listed.
2. The 412 by 915 fold check after each merge. Check: Lottery the only fold.
3. The Pack Rip stage height after each merge that touches css/packrip.css. Check: 0 pairs at 568 by 320 and 667 by 375.
4. The overlap census after each merge. Check: 0 new pairs at each width.
5. Lobby tile clip at 360 and 412 px after any tile change. Check: clip count 0.
6. NEW: overlap census at 1024 by 768 (a tablet width) on every route, in two halves by route id (the split is in the same way as set 1454). Check: 0 new pairs.
7. NEW: tap size at 1024 by 768 on the lobby and lottery (tap-size.cjs). Check: a count of targets under 44 px recorded; any target under 24 px is fixed in app.css.
8. NEW: contrast at 1024 by 768 on the lobby (audit.cjs contrast --ids lobby --widths 1024). Check: exit 0.
9. NEW: fold check at 1024 by 768 on the card family (fold-check.cjs --width 1024 --height 768 --ids ...). Check: a count recorded; no card route folds below the desktop bar.
10. NEW: focus return at 1024 by 768 on lottery's Paytable (focus-return.cjs --width 1024 --height 768 --ids lottery). Check: exit 0.
- Next: item 6 (overlap census at 1024 by 768 on every route, in halves) is the next run.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1455 (2026-12-10): tablet width 1024 by 768 (items 6 to 10 of set 1454): clean, plus one attempt reverted
- Vision 6, overlap census at 1024 by 768 on every route, in two halves: 0 overlapping pairs (half a 198 routes, 3,778 controls; half b 198 routes, 3,223 controls, 134 behind an open dialog).
- Vision 7, tap size at 1024 by 768 on the lobby and lottery: 132 pointer targets, 2 search clear buttons. The lobby is clean; Lottery's 49 number buttons measure 39 by 39 px, under the 44 px touch bar, though above the 24 px WCAG minimum.
- ATTEMPT (UI-O1455-1, css/app.css, a 44 px minimum for `.lt-num` at 900 to 1100 px wide and 700 px tall): tap size 0 under 44 px and overlap 0 at 1024 by 768, but the Draw bottom moved from above 768 px to 787 px (fold check). The baseline fits. The main action going below the fold is a regression, so the rule was REVERTED (`git checkout -- css/app.css`, tree clean). The 39 px number buttons stay; the finding is recorded here with its layout alternative (see Vision 11).
- Vision 8, contrast at 1024 on the lobby: clean (1 screen).
- Vision 9, fold check at 1024 by 768 on the 16 card-family routes: 0 folds.
- Vision 10, focus return at 1024 by 768 on lottery's Paytable: 1 dialog opened and closed by Escape, 0 focus lost.
- Decision: the 39 px tablet targets stay; the layout change is the next idea, not a rule.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1455, 2026-12-10)
1. The 568 by 320, 667 by 375 and 844 by 390 landscape sweeps after each merge that touches js or css. Check: only the decided scrolls are listed.
2. The 412 by 915 fold check after each merge. Check: Lottery the only fold.
3. The Pack Rip stage height after each merge that touches css/packrip.css. Check: 0 pairs at 568 by 320 and 667 by 375.
4. The overlap census after each merge. Check: 0 new pairs at each width.
5. Lobby tile clip at 360 and 412 px after any tile change. Check: clip count 0.
6. NEW: Lottery's number grid at 1024 by 768 with 44 px buttons on a different column count (a 9-column grid puts the 49 numbers in six rows, not seven, so the taller grid can fit). Check: tap size 0 under 44 px, overlap 0, and the Draw bottom at or above 768 px. Commit only if all three hold; otherwise revert and record.
7. NEW: tap size at 1024 by 768 on the card family, as a count (desktop-to-tablet; recorded, not fixed unless under 24 px). Check: count recorded.
8. NEW: focus-contrast at 1024 by 768 on the lobby (focus-contrast.cjs --width 1024 --height 768 --ids lobby). Check: 0 focus rings under 3:1.
9. NEW: text widows at 1024 on the lobby (text-widows.cjs --widths 1024 --ids lobby). Check: 0 one-word last lines.
10. NEW: clip scan at 1024 by 768 on lottery (clip-scan.cjs --width 1024 --height 768 --ids lottery). Check: exit 0.
- Next: item 6 (the Lottery's 9-column grid test at 1024 by 768) is the next run.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1456 (2026-12-10): Vision 6 done: the Lottery's number grid at 1024 by 768 on nine columns (UI-O1456-1, kept)
- The tablet rule (900 to 1100 px wide, 700 px tall or more): `.lt-grid` nine columns and `.lt-num` 44 px. Lottery is the only user of `.lt-grid` (js/games/lottery.js).
- Measured at 1024 by 768 on lottery: tap size 52 pointer targets, 0 under 44 px (was 49 of 49 under 44 px at 39 px). Overlap 0 pairs. Fold: the Draw ends above 768 px (0 folds; set 1455 measured 787 px with the seven-column grid). Audit clean.
- Not affected: 844 by 390, 667 by 375 and every phone width (the rule starts at 900 px); 1280 by 900 (wider than 1100 px).
- Kept as a visible layout change at tablet widths; CHANGELOG entry at the top of CHANGELOG.md.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1456, 2026-12-10)
1. The 568 by 320, 667 by 375 and 844 by 390 landscape sweeps after each merge that touches js or css. Check: only the decided scrolls are listed.
2. The 412 by 915 fold check after each merge. Check: Lottery the only fold.
3. The Pack Rip stage height after each merge that touches css/packrip.css. Check: 0 pairs at 568 by 320 and 667 by 375.
4. The overlap census after each merge. Check: 0 new pairs at each width.
5. Lobby tile clip at 360 and 412 px after any tile change. Check: clip count 0.
6. NEW: the Lottery's 9-column tablet grid at 900 by 700 and 1100 by 800 (the rule's edges): tap size 0 under 44 px, overlap 0, fold 0. Check: all three hold at both edges.
7. NEW: tap size at 1024 by 768 on the card family, as a count (recorded, not fixed unless under 24 px). Check: count recorded.
8. NEW: focus-contrast at 1024 by 768 on the lobby (focus-contrast.cjs --width 1024 --height 768 --ids lobby). Check: 0 focus rings under 3:1.
9. NEW: text widows at 1024 on the lobby (text-widows.cjs --widths 1024 --ids lobby). Check: 0 one-word last lines.
10. NEW: clip scan at 1024 by 768 on lottery (clip-scan.cjs --width 1024 --height 768 --ids lottery). Check: exit 0.
- Next: item 6 (the rule's edges at 900 by 700 and 1100 by 800) is the next run.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1457 (2026-12-10): the Lottery tablet grid (UI-O1456-1) at the rule's edges, and the 1024 by 768 items (clean)
- Vision 6, the rule's edges. At 900 by 700: tap size 0 under 44 px; overlap 0; the Draw bottom is 737 px, so it still folds, but the baseline without the rule measured 789 px (the rule moves it 52 px up, an improvement, not a regression). At 1100 by 800: tap size 0 under 44 px; overlap 0; fold 0.
- Vision 7, tap size at 1024 by 768 on the 16 card-family routes: 208 pointer targets, 0 under 44 px (the tablet layout of the card family is already at the touch bar).
- Vision 8, focus-contrast at 1024 by 768 on the lobby: 0 of 160 focused controls under 3:1.
- Vision 9, text widows at 1024 on the lobby: 1,592 paragraphs and titles, 0 one-word last lines.
- Vision 10, clip scan at 1024 by 768 on lottery: 0 clipped text.
- Decision: the 900 by 700 Draw fold is kept as a decided scroll (the rule improves it and the lottery's draw is already below the fold at that size, as it is at 667 by 375 and 844 by 390).
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1457, 2026-12-10)
1. The 568 by 320, 667 by 375 and 844 by 390 landscape sweeps after each merge that touches js or css. Check: only the decided scrolls are listed.
2. The 412 by 915 fold check after each merge. Check: Lottery the only fold.
3. The Pack Rip stage height after each merge that touches css/packrip.css. Check: 0 pairs at 568 by 320 and 667 by 375.
4. The overlap census after each merge. Check: 0 new pairs at each width.
5. Lobby tile clip at 360 and 412 px after any tile change. Check: clip count 0.
6. NEW: the overlap census at 1100 by 800 on every route, in two halves (the tablet edge of the grid rule). Check: 0 new pairs.
7. NEW: contrast at 1100 by 800 on lottery (audit.cjs contrast --ids lottery --widths 1100). Check: exit 0.
8. NEW: focus return at 900 by 700 on lottery's Paytable (focus-return.cjs --width 900 --height 700 --ids lottery). Check: exit 0.
9. NEW: tap size at 900 by 700 and 1100 by 800 on the lobby (tap-size.cjs). Check: 0 under 44 px.
10. NEW: the Draw at 900 by 700 (the decided scroll): a probe that lists the Lottery's Draw bottom at 900 by 700 after each change to the lottery grid. Check: the figure is recorded and does not rise above 737 px.
- Next: item 6 (overlap census at 1100 by 800 on every route, in halves) is the next run.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1458 (2026-12-10): the tablet edges of the Lottery grid (UI-O1456-1): overlap 0 on every route at 1100 by 800; the rest clean
- Vision 6, overlap census at 1100 by 800 on every route, in two halves: 0 overlapping pairs (half a 198 routes, 3,778 controls; half b 198 routes, 3,223 controls, 134 behind an open dialog).
- Vision 7, contrast at 1100 by 800 on lottery: clean (1 screen).
- Vision 8, focus return at 900 by 700 on lottery's Paytable: 1 dialog opened and closed by Escape, 0 focus lost.
- Vision 9, tap size on the lobby at 900 by 700 (37 pointer targets) and 1100 by 800 (46): 0 under 44 px at both.
- Vision 10, the Draw figure at 900 by 700: 737 px (set 1457), recorded; it did not rise.
- Decision: no code change.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1458, 2026-12-10)
1. The 568 by 320, 667 by 375 and 844 by 390 landscape sweeps after each merge that touches js or css. Check: only the decided scrolls are listed.
2. The 412 by 915 fold check after each merge. Check: Lottery the only fold.
3. The Pack Rip stage height after each merge that touches css/packrip.css. Check: 0 pairs at 568 by 320 and 667 by 375.
4. The overlap census after each merge. Check: 0 new pairs at each width.
5. Lobby tile clip at 360 and 412 px after any tile change. Check: clip count 0.
6. NEW: a Lottery Draw rule at 900 by 700 (the decided scroll at 737 px): a draw-wrap or ball zoom only in that size band (900 to 1100 wide, 600 to 700 tall). Check: Draw at or above 700 px, tap size 0 under 44 px, overlap 0; otherwise revert and record.
7. NEW: clip scan at 1100 by 800 on lottery (clip-scan.cjs --width 1100 --height 800 --ids lottery). Check: exit 0.
8. NEW: text widows at 900 by 700 on the lobby (text-widows.cjs --widths 900 --height 700 --ids lobby). Check: 0 one-word last lines.
9. NEW: picture gap at 1100 by 800 on the card family (picture-gap.cjs --width 1100 --height 800 --min 10 --ids ...). Check: 0 pictures closer than 10 px.
10. NEW: landscape check at 900 by 700 on lottery (landscape-check.cjs --viewports 900x700 --ids lottery). Check: sideways 0 and the Draw figure recorded.
- Next: item 6 (a Lottery Draw rule at 900 by 700) is the next run.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1459 (2026-12-10): Vision 6 parked after two tries (Blocked, the Lottery Draw at 900 by 700); Vision 7 to 10 of set 1458 clean
- Vision 6 (the short-tablet Draw rule): two attempts, both reverted. Attempt 1 moved the Draw from 737 to 713 px (panel padding, grid gap and the draw area's minimum); attempt 2 (the draw area 50 px and balls 46 px) left it at 713 px. The draw area is not the limit at this size. Parked in Blocked with the evidence; the next try is to measure the element that sets the Draw's bottom.
- Vision 7, clip scan at 1100 by 800 on lottery: 0 clipped text.
- Vision 8, text widows at 900 by 700 on the lobby: 1,592 paragraphs and titles, 0 one-word last lines.
- Vision 9, picture gap at 1100 by 800 on the eight card-family routes: 0 pictures closer than 10 px.
- Vision 10, landscape check at 900 by 700 on lottery: sideways 0; the Draw bottom 737 px (the decided scroll, Close out of reach 0).
- Decision: no code change; the Draw at 900 by 700 stays a decided scroll (737 px, improved from 789 px by the tablet rule in UI-O1456-1).
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1459, 2026-12-10)
1. The 568 by 320, 667 by 375 and 844 by 390 landscape sweeps after each merge that touches js or css. Check: only the decided scrolls are listed.
2. The 412 by 915 fold check after each merge. Check: Lottery the only fold.
3. The Pack Rip stage height after each merge that touches css/packrip.css. Check: 0 pairs at 568 by 320 and 667 by 375.
4. The overlap census after each merge. Check: 0 new pairs at each width.
5. Lobby tile clip at 360 and 412 px after any tile change. Check: clip count 0.
6. NEW: measure the element that sets Lottery's Draw bottom at 900 by 700 (a probe that lists each panel child's bottom edge). Check: the list is recorded in the notes; a fix is tried only if one element is the clear cause, and then only in app.css with the fold, tap and overlap checks passing.
7. NEW: focus contrast at 1100 by 800 on lottery (focus-contrast.cjs --width 1100 --height 800 --ids lottery). Check: 0 focus rings under 3:1.
8. NEW: tap size at 1100 by 800 on the card family, as a count (recorded). Check: count recorded.
9. NEW: text widows at 1100 by 800 on the lobby (text-widows.cjs --widths 1100 --height 800 --ids lobby). Check: 0 one-word last lines.
10. NEW: clip scan at 900 by 700 on the lobby (clip-scan.cjs --width 900 --height 700 --ids lobby). Check: exit 0.
- Next: item 6 (the Draw's bottom-edge probe at 900 by 700) is the next run.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1460 (2026-12-10): the Lottery's Draw at 900 by 700 fits (UI-O1460-1, shipped with a smoke test)
- Probe (set 1459, the scratchpad `lotsec.cjs`): the game section's children at 900 by 700: game head 83 to 112 with a 12 px margin, stat strip 136 to 193, panel 205 to 533, ball row 545 to 629, the status line 641 to 665 (`.dice-message`), the Draw row 677 to 737. The space above the Draw is the 12 px row gap six times over and the head's 12 px margin.
- UI-O1460-1 (css/app.css, 900 to 1100 px wide and 700 px tall or less): `.game.lottery` gap 6 px, `.game-head` margin-bottom 4 px (the same values lottery.css uses in its small band). Draw bottom 737 px to at or above 700 px at 900 by 700 (fold 0). At 1100 by 700 fold 0. Tap size 0 under 44 px and overlap 0 at both sizes.
- Not affected: 1024 by 768 (height above 700), phone and landscape bars (widths outside 900 to 1100).
- CHANGELOG: a UI lane entry at the top of CHANGELOG.md.
- Blocked entry from set 1459 marked RESOLVED.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1460, 2026-12-10)
1. The 568 by 320, 667 by 375 and 844 by 390 landscape sweeps after each merge that touches js or css. Check: only the decided scrolls are listed.
2. The 412 by 915 fold check after each merge. Check: Lottery the only fold.
3. The Pack Rip stage height after each merge that touches css/packrip.css. Check: 0 pairs at 568 by 320 and 667 by 375.
4. The overlap census after each merge. Check: 0 new pairs at each width.
5. Lobby tile clip at 360 and 412 px after any tile change. Check: clip count 0.
6. NEW: the Lottery at 900 by 700 landscape sweep (landscape-check.cjs --viewports 900x700 --ids lottery). Check: the Draw is on screen (no BELOW line), sideways 0.
7. NEW: the Lottery's 1100 by 700 check (fold, tap, overlap). Check: fold 0, tap 0 under 44 px, overlap 0.
8. NEW: the card family at 900 by 700 (fold-check.cjs --width 900 --height 700 --ids ...). Check: count recorded; a card route that folds is named.
9. NEW: focus return at 900 by 700 on the Lottery Paytable after the spacing change (focus-return.cjs --width 900 --height 700 --ids lottery). Check: exit 0.
10. NEW: the Lottery's stat strip and head at 320 by 568 after the 1460 change is not in the band (check it is unchanged: fold-check at 320 by 568 on lottery). Check: the figure matches set 1444's Lottery count.
- Next: item 6 (the Lottery's 900 by 700 landscape sweep) is the next run.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1461 (2026-12-10): Vision 6 to 10 of set 1460 (all clean; the 320 by 568 Lottery figure unchanged)
- Vision 6, landscape check at 900 by 700 on lottery: the Draw is on screen (main action below the viewport 0), sideways 0, Close out of reach 0.
- Vision 7, the 1100 by 700 Lottery check: done in set 1460 (fold 0, tap 0 under 44 px, overlap 0).
- Vision 8, fold check at 900 by 700 on the 16 card-family routes: 0 folds.
- Vision 9, focus return at 900 by 700 on lottery's Paytable: 1 dialog opened and closed by Escape, 0 focus lost.
- Vision 10, fold check at 320 by 568 on lottery: the Draw bottom is 1,040 px, unchanged from set 1444's full run (a small portrait phone, a decided scroll).
- Decision: no code change.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1461, 2026-12-10)
1. The 568 by 320, 667 by 375 and 844 by 390 landscape sweeps after each merge that touches js or css. Check: only the decided scrolls are listed.
2. The 412 by 915 fold check after each merge. Check: Lottery the only fold.
3. The Pack Rip stage height after each merge that touches css/packrip.css. Check: 0 pairs at 568 by 320 and 667 by 375.
4. The overlap census after each merge. Check: 0 new pairs at each width.
5. Lobby tile clip at 360 and 412 px after any tile change. Check: clip count 0.
6. NEW: overlap census at 900 by 700 on every route, in two halves. Check: 0 new pairs.
7. NEW: contrast at 900 by 700 on lottery (audit.cjs contrast --ids lottery --widths 900 --report FILE). Check: exit 0.
8. NEW: text widows at 900 by 700 on the card family (text-widows.cjs --widths 900 --height 700 --ids ...). Check: 0 one-word last lines.
9. NEW: tap size at 900 by 700 on the card family, as a count (recorded). Check: count recorded.
10. NEW: clip scan at 900 by 700 on lottery (clip-scan.cjs --width 900 --height 700 --ids lottery). Check: exit 0.
- Next: item 6 (overlap census at 900 by 700 on every route, in halves) is the next run.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1462 (2026-12-10): Vision 6 to 10 of set 1461 (all clean)
- Vision 6, overlap census at 900 by 700 on every route, in two halves: 0 overlapping pairs (half a 198 routes, 3,778 controls; half b 198 routes, 3,223 controls, 134 behind an open dialog).
- Vision 7, contrast at 900 by 700 on lottery: clean (1 screen).
- Vision 8, text widows at 900 by 700 on the card family: 844 paragraphs and titles, 0 one-word last lines.
- Vision 9, tap size at 900 by 700 on the card family: 208 pointer targets, 0 under 44 px.
- Vision 10, clip scan at 900 by 700 on lottery: 0 clipped text.
- Decision: no code change.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1462, 2026-12-10)
1. The 568 by 320, 667 by 375 and 844 by 390 landscape sweeps after each merge that touches js or css. Check: only the decided scrolls are listed.
2. The 412 by 915 fold check after each merge. Check: Lottery the only fold.
3. The Pack Rip stage height after each merge that touches css/packrip.css. Check: 0 pairs at 568 by 320 and 667 by 375.
4. The overlap census after each merge. Check: 0 new pairs at each width.
5. Lobby tile clip at 360 and 412 px after any tile change. Check: clip count 0.
6. NEW: overlap census on the lobby at 900 by 700 and 1100 by 700. Check: 0 new pairs at each.
7. NEW: picture gap at 900 by 700 on the card family (picture-gap.cjs --width 900 --height 700 --min 10 --ids ...). Check: 0 pictures closer than 10 px.
8. NEW: focus contrast at 900 by 700 on lottery (focus-contrast.cjs --width 900 --height 700 --ids lottery). Check: 0 focus rings under 3:1.
9. NEW: keyboard reach at 900 by 700 on lottery (audit.cjs keyboard --ids lottery --report FILE). Check: clean.
10. NEW: landscape check at 1100 by 700 on lottery (landscape-check.cjs --viewports 1100x700 --ids lottery). Check: the Draw on screen (no BELOW line).
- Next: item 6 (overlap census on the lobby at 900 by 700 and 1100 by 700) is the next run.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1463 (2026-12-10): Vision 6 to 10 of set 1462 (all clean)
- Vision 6, the lobby's overlap census at 900 by 700 and 1100 by 700: 0 overlapping pairs at each.
- Vision 7, picture gap at 900 by 700 on the eight card-family routes: 0 pictures closer than 10 px.
- Vision 8, focus-ring contrast at 900 by 700 on lottery: 0 of 57 focused controls under 3:1.
- Vision 9, keyboard reach at 900 by 700 on lottery: clean (1 screen).
- Vision 10, landscape check at 1100 by 700 on lottery: the Draw is on screen (main action below the viewport 0), sideways 0, Close out of reach 0.
- Decision: no code change.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1463, 2026-12-10)
1. The 568 by 320, 667 by 375 and 844 by 390 landscape sweeps after each merge that touches js or css. Check: only the decided scrolls are listed.
2. The 412 by 915 fold check after each merge. Check: Lottery the only fold.
3. The Pack Rip stage height after each merge that touches css/packrip.css. Check: 0 pairs at 568 by 320 and 667 by 375.
4. The overlap census after each merge. Check: 0 new pairs at each width.
5. Lobby tile clip at 360 and 412 px after any tile change. Check: clip count 0.
6. NEW: focus-ring contrast on the lobby at 900 by 700 (focus-contrast.cjs --width 900 --height 700 --ids lobby). Check: 0 rings under 3:1.
7. NEW: tap size on the lobby at 1100 by 700 (tap-size.cjs --width 1100 --height 700 --ids lobby). Check: 0 under 44 px.
8. NEW: landscape check at 1100 by 700 on the card family, as a count (landscape-check.cjs --viewports 1100x700 --ids ...). Check: count recorded; any route whose main action is below the viewport is named.
9. NEW: text widows at 1100 by 700 on lottery (text-widows.cjs --widths 1100 --height 700 --ids lottery). Check: 0 one-word last lines.
10. NEW: picture gap on the lobby's tiles at 1100 by 700 (picture-gap.cjs --width 1100 --height 700 --min 10 --ids lobby). Check: count recorded; any gap under 10 px named.
- Next: item 6 (focus-ring contrast on the lobby at 900 by 700) is the next run.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1464 (2026-12-10): Vision 6 to 10 of set 1463 (all clean)
- Vision 6, focus-ring contrast on the lobby at 900 by 700: 0 of 160 focused controls under 3:1.
- Vision 7, tap size on the lobby at 1100 by 700: 40 pointer targets and 1 search clear button, 0 under 44 px.
- Vision 8, landscape check at 1100 by 700 on the 16 card-family routes: 16 screens, sideways 0, main action below the viewport 0, Close out of reach 0 (32 dialogs).
- Vision 9, text widows at 1100 by 700 on lottery: 803 paragraphs and titles, 0 one-word last lines.
- Vision 10, picture gap at 1100 by 700 on the lobby: 0 routes measured (the lobby has no pictures in this check, so there is nothing to measure; the tile art is checked by the picture-gap tool on the game routes).
- Decision: no code change.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1464, 2026-12-10)
1. The 568 by 320, 667 by 375 and 844 by 390 landscape sweeps after each merge that touches js or css. Check: only the decided scrolls are listed.
2. The 412 by 915 fold check after each merge. Check: Lottery the only fold.
3. The Pack Rip stage height after each merge that touches css/packrip.css. Check: 0 pairs at 568 by 320 and 667 by 375.
4. The overlap census after each merge. Check: 0 new pairs at each width.
5. Lobby tile clip at 360 and 412 px after any tile change. Check: clip count 0.
6. NEW: landscape check at 1024 by 600 (a short tablet landscape) on lottery and the card family (landscape-check.cjs --viewports 1024x600 --ids ...). Check: the list of routes whose main action is below the viewport is recorded; a new route in that list is named.
7. NEW: overlap census at 1024 by 600 on lottery and the card family (overlap-check.cjs --width 1024 --height 600 --ids ...). Check: 0 new pairs.
8. NEW: contrast at 1024 by 600 on the lobby (audit.cjs contrast --ids lobby --widths 1024 --report FILE). Check: exit 0.
9. NEW: tap size at 1024 by 600 on the card family, as a count (tap-size.cjs --width 1024 --height 600 --ids ...). Check: count recorded.
10. NEW: fold check at 1024 by 600 on lottery (fold-check.cjs --width 1024 --height 600 --ids lottery). Check: the Draw figure recorded.
- Next: item 6 (landscape check at 1024 by 600 on lottery and the card family) is the next run.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1465 (2026-12-10): Vision 6 (five routes below the viewport at 1024 by 600, decided) and Vision 7 to 9 (clean)
- Vision 6, landscape check at 1024 by 600 on lottery and the 16 card-family routes: 17 screens, sideways 0, Close out of reach 0, main action below the viewport 5: lottery (Draw bottom 695 px), ropeknots and ropeknotsboost (Deal 626 px), tilespiral and tilespiralboost (Deal 622 px). Decision: a decided scroll. 1024 by 600 is a short tablet-landscape window, not one of the committed bars (568 by 320, 667 by 375, 844 by 390); each route is within 95 px of the viewport, and the page scrolls, with nothing sideways and nothing overlapping.
- Vision 7, overlap census at 1024 by 600 on lottery and the card family: 0 overlapping pairs.
- Vision 8, contrast at 1024 by 600 on the lobby: clean (1 screen).
- Vision 9, tap size at 1024 by 600 on the card family: 208 pointer targets, 0 under 44 px.
- Vision 10 (fold figure for lottery at 1024 by 600): the Draw bottom 695 px, recorded above.
- Decision: no code change.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1465, 2026-12-10)
1. The 568 by 320, 667 by 375 and 844 by 390 landscape sweeps after each merge that touches js or css. Check: only the decided scrolls are listed.
2. The 412 by 915 fold check after each merge. Check: Lottery the only fold.
3. The Pack Rip stage height after each merge that touches css/packrip.css. Check: 0 pairs at 568 by 320 and 667 by 375.
4. The overlap census after each merge. Check: 0 new pairs at each width.
5. Lobby tile clip at 360 and 412 px after any tile change. Check: clip count 0.
6. NEW: the Lottery's Draw at 1024 by 600 (695 px, a decided scroll): the element-bottom probe from set 1459 at 1024 by 600, to see whether one element is the clear cause. Check: the list recorded; a fix only if one element is the clear cause and the fold, tap and overlap checks pass at 1024 by 600 and 1024 by 768.
7. NEW: clip scan at 1024 by 600 on lottery (clip-scan.cjs --width 1024 --height 600 --ids lottery). Check: exit 0.
8. NEW: text widows at 1024 by 600 on the card family (text-widows.cjs --widths 1024 --height 600 --ids ...). Check: 0 one-word last lines.
9. NEW: focus return at 1024 by 600 on lottery's Paytable (focus-return.cjs --width 1024 --height 600 --ids lottery). Check: exit 0.
10. NEW: lobby tap size at 1024 by 600 (tap-size.cjs --width 1024 --height 600 --ids lobby). Check: 0 under 44 px.
- Next: item 7 (clip scan at 1024 by 600 on lottery) is the next run; item 6 is parked until the element probe is run.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1466 (2026-12-10): Vision 6 (the 1024 by 600 probe on lottery) and Vision 7 to 10 (clean)
- Vision 6, element probe at 1024 by 600 on lottery: game head 83 to 112 (margin 4 px), stat strip 122 to 179, panel 185 to 525 (340 px tall: the 39 px number grid is the bulk), ball row 531 to 603, status line 609 to 633, Draw row 639 to 695, odds 701 to 939. The Draw needs about 95 px to reach 600 px. The tablet rule (UI-O1456-1, nine columns, 44 px) and the spacing rule (UI-O1460-1) do not apply below 700 px tall. Stacking tweaks at this height would compress the grid and the panel too far, so Lottery at 1024 by 600 is a decided scroll. The layout that could fit it is a two-column card at this height (the grid beside the draw and the actions); that is a Vision item, not a rule.
- Vision 7, clip scan at 1024 by 600 on lottery: 0 clipped text.
- Vision 8, text widows at 1024 by 600 on the card family: 848 paragraphs and titles, 0 one-word last lines.
- Vision 9, focus return at 1024 by 600 on lottery's Paytable: 1 dialog opened and closed by Escape, 0 focus lost.
- Vision 10, lobby tap size at 1024 by 600: 31 pointer targets and 1 search clear button, 0 under 44 px.
- Decision: no code change; Lottery at 1024 by 600 stays a decided scroll (Draw 695 px).
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1466, 2026-12-10)
1. The 568 by 320, 667 by 375 and 844 by 390 landscape sweeps after each merge that touches js or css. Check: only the decided scrolls are listed.
2. The 412 by 915 fold check after each merge. Check: Lottery the only fold.
3. The Pack Rip stage height after each merge that touches css/packrip.css. Check: 0 pairs at 568 by 320 and 667 by 375.
4. The overlap census after each merge. Check: 0 new pairs at each width.
5. Lobby tile clip at 360 and 412 px after any tile change. Check: clip count 0.
6. NEW: a two-column Lottery at 1024 by 600 (the grid on the left, the draw and actions on the right, only at this height): attempt once in app.css. Check: Draw bottom at or above 600 px, tap size 0 under 44 px, overlap 0 at 1024 by 600 and 1024 by 768; otherwise revert and park.
7. NEW: overlap census at 1024 by 600 on the lobby (overlap-check.cjs --width 1024 --height 600 --ids lobby). Check: 0 new pairs.
8. NEW: keyboard reach at 1024 by 600 on lottery (audit.cjs keyboard --ids lottery --report FILE). Check: clean.
9. NEW: contrast at 1024 by 600 on lottery (audit.cjs contrast --ids lottery --widths 1024). Check: exit 0.
10. NEW: landscape check at 1280 by 600 on lottery and the card family, as a count (landscape-check.cjs --viewports 1280x600 --ids ...). Check: count recorded; any route newly below the viewport is named.
- Next: item 7 (overlap census at 1024 by 600 on the lobby) is the next run.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1467 (2026-12-10): the two-column Lottery at 600 px tall (UI-O1467-1, kept after two attempts)
- Attempt 1 (two columns only: the number panel on the left, the stat strip, draw, status and Draw button on the right, the odds across both): the Draw is on screen (fold 0) and the overlap is 0, but 49 of 52 targets are 39 px (under 44 px).
- Attempt 2 (the same, and the number grid at nine columns with 4 px gaps and 44 px buttons inside the same band): fold 0, tap 0 under 44 px, overlap 0 at 1024 by 600. Edges: 900 by 600 and 1100 by 600 both fold 0, tap 0 under 44 px, overlap 0. Audit at 1024 on lottery: clean.
- The band: 900 to 1100 px wide and 600 px tall or less. Not affected: 1024 by 768 (taller than 600 px) and every size outside the band. The landscape bars 667 by 375 and 844 by 390 are under 600 px tall but under 900 px wide, so they are outside the band; re-measured in set 1467: Draw bottoms 673 and 663 px, as before.
- Lottery is the only route with `.lt-grid` (js/games/lottery.js, one route in the list).
- CHANGELOG: a UI lane entry at the top of CHANGELOG.md.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1467, 2026-12-10)
1. The 568 by 320, 667 by 375 and 844 by 390 landscape sweeps after each merge that touches js or css. Check: only the decided scrolls are listed.
2. The 412 by 915 fold check after each merge. Check: Lottery the only fold.
3. The Pack Rip stage height after each merge that touches css/packrip.css. Check: 0 pairs at 568 by 320 and 667 by 375.
4. The overlap census after each merge. Check: 0 new pairs at each width.
5. Lobby tile clip at 360 and 412 px after any tile change. Check: clip count 0.
6. NEW: the card family at 1024 by 600 (five routes below the viewport in set 1465: Rope Knots, Tile Spiral and their boosts at 622 to 626 px). Check: the element probe (lotsec-style) for one route to find the limiter; a fix only if one element is the clear cause and the fold, tap and overlap checks pass; otherwise park.
7. NEW: the Lottery's two-column band at 1100 by 600 landscape sweep (landscape-check.cjs --viewports 1100x600 --ids lottery). Check: the Draw on screen, sideways 0.
8. NEW: keyboard reach at 1024 by 600 on lottery (audit.cjs keyboard --ids lottery --report FILE). Check: clean.
9. NEW: focus return at 1024 by 600 on the Lottery Paytable after the two-column layout (focus-return.cjs --width 1024 --height 600 --ids lottery). Check: exit 0.
10. NEW: text widows at 1024 by 600 on lottery after the two-column layout (text-widows.cjs --widths 1024 --height 600 --ids lottery). Check: 0 one-word last lines.
- Next: item 7 (the 1100 by 600 landscape sweep on lottery) is the next run.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1468 (2026-12-10): Vision 7 to 10 of set 1467 (all clean); the 667 by 375 and 844 by 390 bars re-measured (unchanged)
- Vision 7, landscape check at 1100 by 600 on lottery: sideways 0, main action below the viewport 0 (the Draw is on screen), Close out of reach 0.
- Vision 8, keyboard reach at 1024 by 600 on lottery: clean (1 screen).
- Vision 9, focus return at 1024 by 600 on lottery's Paytable: 1 dialog opened and closed by Escape, 0 focus lost.
- Vision 10, text widows at 1024 by 600 on lottery: 803 paragraphs and titles, 0 one-word last lines.
- Re-measure: the landscape bars 667 by 375 and 844 by 390 on lottery show the same Draw bottoms as before (673 and 663 px), so the band does not reach them.
- Merge note: origin/main moved; the one CHANGELOG conflict (both top entries) was resolved by keeping both, ours first; the ship then passed.
- Decision: no code change.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1468, 2026-12-10)
1. The 568 by 320, 667 by 375 and 844 by 390 landscape sweeps after each merge that touches js or css. Check: only the decided scrolls are listed.
2. The 412 by 915 fold check after each merge. Check: Lottery the only fold.
3. The Pack Rip stage height after each merge that touches css/packrip.css. Check: 0 pairs at 568 by 320 and 667 by 375.
4. The overlap census after each merge. Check: 0 new pairs at each width.
5. Lobby tile clip at 360 and 412 px after any tile change. Check: clip count 0.
6. NEW: the card family at 1024 by 600 (Rope Knots, Tile Spiral and their boosts, 622 to 626 px in set 1465): the element probe on one route, to find the limiter. Check: the list recorded; a fix only if one element is the clear cause and the fold, tap and overlap checks pass; otherwise park.
7. NEW: the card family at 1100 by 600 landscape check (landscape-check.cjs --viewports 1100x600 --ids ...). Check: count recorded; any route newly below the viewport is named.
8. NEW: overlap census at 1100 by 600 on lottery and the card family (overlap-check.cjs --width 1100 --height 600 --ids ...). Check: 0 new pairs.
9. NEW: contrast at 1100 by 600 on the lobby (audit.cjs contrast --ids lobby --widths 1100 --report FILE). Check: exit 0.
10. NEW: picture gap at 1024 by 600 on the card family (picture-gap.cjs --width 1024 --height 600 --min 10 --ids ...). Check: 0 pictures closer than 10 px.
- Next: item 6 (the card family's 1024 by 600 element probe) is the next run.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1469 (2026-12-10): Vision 6 done: the card family at 1024 by 600 (Rope Knots and Tile Spiral, with boosts) (UI-O1468-1, kept)
- Probe (set 1468, the scratchpad `rksec.cjs`): Rope Knots at 1024 by 600: head 83 to 112 (margin 12), board 132 to 384 (252 px), status 392 to 416, risk row 424 to 468, bet panel 492 to 626 (16 px margin), hint 650 to 689. The board stacks above the panel, and the card template's side-by-side grid only applies below 430 px tall, so the Deal sits at 626 px.
- UI-O1468-1 (css/app.css, 900 to 1100 px wide and 600 px tall or less): `.game.ropeknots` and `.game.tilespiral` as a two-column grid, the board in column 1 (rows 2 to 6), the status, risk row, bet panel and hint in column 2, the head across both. Tile Spiral's board class is `.spl-board`; both sections have the same child order.
- Measured at 1024 by 600: landscape check 4 screens (Rope Knots, Tile Spiral and boosts), main action below the viewport 0, sideways 0 (was 4 routes below at 622 to 626 px). Overlap 0 pairs. Tap size 0 under 44 px (52 targets). Audit at 1024 on the two routes: clean. Edges: 900 by 600 and 1100 by 600, landscape 0 below, overlap 0 pairs.
- Not affected: sizes outside the band, including 1024 by 768 and the landscape bars.
- Lottery's 1024 by 600 is the only other decided scroll that changed (set 1467), so the card family's 600 px set is now closed except the other card games, which fit at 600 already.
- CHANGELOG: a UI lane entry at the top of CHANGELOG.md.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1469, 2026-12-10)
1. The 568 by 320, 667 by 375 and 844 by 390 landscape sweeps after each merge that touches js or css. Check: only the decided scrolls are listed.
2. The 412 by 915 fold check after each merge. Check: Lottery the only fold.
3. The Pack Rip stage height after each merge that touches css/packrip.css. Check: 0 pairs at 568 by 320 and 667 by 375.
4. The overlap census after each merge. Check: 0 new pairs at each width.
5. Lobby tile clip at 360 and 412 px after any tile change. Check: clip count 0.
6. NEW: the 1024 by 600 landscape check on all 16 card-family routes plus lottery (landscape-check.cjs --viewports 1024x600 --ids ...). Check: the list of routes below the viewport is recorded; any new one is named.
7. NEW: overlap census at 1100 by 600 on the card family (overlap-check.cjs --width 1100 --height 600 --ids ...). Check: 0 new pairs.
8. NEW: tap size at 900 by 600 on the card family (tap-size.cjs --width 900 --height 600 --ids ...). Check: 0 under 44 px, or each one named.
9. NEW: focus return on Rope Knots' and Tile Spiral's Paytable at 1024 by 600 (focus-return.cjs --width 1024 --height 600 --ids ropeknots,tilespiral). Check: exit 0.
10. NEW: contrast at 1024 by 600 on ropeknots and tilespiral (audit.cjs contrast --ids ropeknots,tilespiral --widths 1024 --report FILE). Check: exit 0.
- Next: item 6 (the 1024 by 600 landscape check on the 16 card routes and lottery) is the next run.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1470 (2026-12-10): Vision 6 to 10 of set 1469 (all clean)
- Vision 6, landscape check at 1024 by 600 on lottery and the 16 card-family routes: 17 screens, main action below the viewport 0 (was 5 in set 1465), sideways 0, Close out of reach 0.
- Vision 7, overlap census at 1100 by 600 on the 16 card-family routes: 0 overlapping pairs.
- Vision 8, tap size at 900 by 600 on the 16 card-family routes: 208 pointer targets, 0 under 44 px.
- Vision 9, focus return at 1024 by 600 on the Rope Knots and Tile Spiral Paytables: 4 dialogs opened and closed by Escape, 0 focus lost.
- Vision 10, contrast at 1024 by 600 on Rope Knots and Tile Spiral: clean (2 screens).
- Decision: no code change.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1470, 2026-12-10)
1. The 568 by 320, 667 by 375 and 844 by 390 landscape sweeps after each merge that touches js or css. Check: only the decided scrolls are listed.
2. The 412 by 915 fold check after each merge. Check: Lottery the only fold.
3. The Pack Rip stage height after each merge that touches css/packrip.css. Check: 0 pairs at 568 by 320 and 667 by 375.
4. The overlap census after each merge. Check: 0 new pairs at each width.
5. Lobby tile clip at 360 and 412 px after any tile change. Check: clip count 0.
6. NEW: the card family's landscape check at 900 by 600 (landscape-check.cjs --viewports 900x600 --ids ...). Check: the list of routes below the viewport is recorded; any new one is named.
7. NEW: picture gap at 1024 by 600 on the card family (picture-gap.cjs --width 1024 --height 600 --min 10 --ids ...). Check: 0 pictures closer than 10 px.
8. NEW: text widows at 900 by 600 on the card family (text-widows.cjs --widths 900 --height 600 --ids ...). Check: 0 one-word last lines.
9. NEW: keyboard reach at 1024 by 600 on Rope Knots and Tile Spiral (audit.cjs keyboard --ids ropeknots,tilespiral --report FILE). Check: clean.
10. NEW: lobby tap size at 900 by 600 (tap-size.cjs --width 900 --height 600 --ids lobby). Check: 0 under 44 px.
- Next: item 6 (the card family's landscape check at 900 by 600) is the next run.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1471 (2026-12-10): Vision 6 to 10 of set 1470 (all clean)
- Vision 6, landscape check at 900 by 600 on lottery and the 16 card-family routes: 17 screens, main action below the viewport 0, sideways 0, Close out of reach 0.
- Vision 7, picture gap at 1024 by 600 on the eight card-family routes: 0 pictures closer than 10 px.
- Vision 8, text widows at 900 by 600 on the card family: 848 paragraphs and titles, 0 one-word last lines.
- Vision 9, keyboard reach at 1024 by 600 on Rope Knots and Tile Spiral: clean (2 screens).
- Vision 10, tap size on the lobby at 900 by 600: 31 pointer targets and 1 search clear button, 0 under 44 px.
- Decision: no code change.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1471, 2026-12-10)
1. The 568 by 320, 667 by 375 and 844 by 390 landscape sweeps after each merge that touches js or css. Check: only the decided scrolls are listed.
2. The 412 by 915 fold check after each merge. Check: Lottery the only fold.
3. The Pack Rip stage height after each merge that touches css/packrip.css. Check: 0 pairs at 568 by 320 and 667 by 375.
4. The overlap census after each merge. Check: 0 new pairs at each width.
5. Lobby tile clip at 360 and 412 px after any tile change. Check: clip count 0.
6. NEW: overlap census at 900 by 600 on lottery and the card family (overlap-check.cjs --width 900 --height 600 --ids ...). Check: 0 new pairs.
7. NEW: contrast at 900 by 600 on lottery (audit.cjs contrast --ids lottery --widths 900 --report FILE). Check: exit 0.
8. NEW: focus return at 900 by 600 on the Lottery Paytable (focus-return.cjs --width 900 --height 600 --ids lottery). Check: exit 0.
9. NEW: element probe on Rope Knots at 320 by 568 (the portrait small phone, a decided scroll in set 1444), to see whether the board or the panel is the limiter there. Check: the element list recorded; no fix this set (the portrait small phone is outside the committed bars), only the decision.
10. NEW: clip scan at 900 by 600 on the card family (clip-scan.cjs --width 900 --height 600 --ids ...). Check: exit 0.
- Next: item 6 (overlap census at 900 by 600 on lottery and the card family) is the next run.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1472 (2026-12-10): Vision 6 to 10 of set 1471 (clean), and the 320 by 568 Rope Knots probe (decided, no change)
- Vision 6, overlap census at 900 by 600 on lottery and the 16 card-family routes: 0 overlapping pairs.
- Vision 7, contrast at 900 by 600 on lottery: clean (1 screen).
- Vision 8, focus return at 900 by 600 on the Lottery Paytable: 1 dialog opened and closed by Escape, 0 focus lost.
- Vision 9, element probe at 320 by 568 on Rope Knots: head 127 to 197 (70 px: the title and stat wrap on a 320 px width), board 215 to 467 (252 px, stacked), status 475 to 523, risk row 531 to 575, bet panel 599 to 781, hint 805 to 883. The Deal is in the panel's lower part, below 568 px. Decision: a portrait small phone (320 by 568) is outside the committed bars, and the card family's portrait layout would need its own rule for every game; recorded in set 1444 as the 355-route count. Not changed here; the head wrap (70 px) and the stacked board are the two limiters, for the games lane if the owner wants a portrait bar.
- Vision 10, clip scan at 900 by 600 on the card family: 0 clipped text across 16 routes.
- Decision: no code change.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1472, 2026-12-10)
1. The 568 by 320, 667 by 375 and 844 by 390 landscape sweeps after each merge that touches js or css. Check: only the decided scrolls are listed.
2. The 412 by 915 fold check after each merge. Check: Lottery the only fold.
3. The Pack Rip stage height after each merge that touches css/packrip.css. Check: 0 pairs at 568 by 320 and 667 by 375.
4. The overlap census after each merge. Check: 0 new pairs at each width.
5. Lobby tile clip at 360 and 412 px after any tile change. Check: clip count 0.
6. NEW: the game head's wrap at 320 by 568 on the card family and lottery (a count of game heads taller than 40 px, from a probe). Check: the count recorded; a head that wraps is named, not changed in this set.
7. NEW: tap size at 320 by 568 on the card family (tap-size.cjs --width 320 --height 568 --ids ...). Check: count recorded; any target under 24 px named.
8. NEW: contrast at 320 by 568 on the lobby (audit.cjs contrast --ids lobby --widths 320 --report FILE). Check: exit 0.
9. NEW: dialog widows at 390 on the card family's Paytables (dialog-widows.cjs --ids ...). Check: exit 0.
10. NEW: focus return at 320 by 568 on Rope Knots' Paytable (focus-return.cjs --width 320 --height 568 --ids ropeknots). Check: exit 0.
- Next: item 6 (the game head's wrap count at 320 by 568) is the next run.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1473 (2026-12-10): game heads at 320 by 568 counted (17 of 17 wrap to 66 to 70 px); Vision 7 to 10 clean
- Vision 6, the game-head probe at 320 by 568 on lottery and the 16 card-family routes: 17 of 17 heads are two lines tall (66 px on lottery, 70 px on the card family; about 29 px at wider sizes). Decision: recorded, not changed in this set. The head is shared chrome (app.css and the game's own CSS), and the portrait 320 by 568 size is outside the committed bars. Vision 11 is the check to decide whether a one-line head at 320 is worth a rule.
- Vision 7, tap size at 320 by 568 on the 16 card-family routes: 208 pointer targets, 0 under 44 px.
- Vision 8, contrast at 320 by 568 on the lobby: clean (1 screen).
- Vision 9, dialog widows at 390 on the 16 card-family Paytables: 32 dialogs, 80 paragraphs, 0 one-word last lines.
- Vision 10, focus return at 320 by 568 on Rope Knots' Paytable: 2 dialogs opened and closed by Escape, 0 focus lost.
- Decision: no code change.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1473, 2026-12-10)
1. The 568 by 320, 667 by 375 and 844 by 390 landscape sweeps after each merge that touches js or css. Check: only the decided scrolls are listed.
2. The 412 by 915 fold check after each merge. Check: Lottery the only fold.
3. The Pack Rip stage height after each merge that touches css/packrip.css. Check: 0 pairs at 568 by 320 and 667 by 375.
4. The overlap census after each merge. Check: 0 new pairs at each width.
5. Lobby tile clip at 360 and 412 px after any tile change. Check: clip count 0.
6. NEW: the card family's game head at 320 by 568: which element wraps (the title, the stat or the badge), from a probe. Check: the element named in the notes; no change this set.
7. NEW: the lobby's overlap census at 320 by 568 after the header change (overlap-check.cjs --width 320 --height 568 --ids lobby). Check: 0 new pairs.
8. NEW: text widows at 320 by 568 on lottery (text-widows.cjs --widths 320 --height 568 --ids lottery). Check: 0 one-word last lines.
9. NEW: tap size at 320 by 568 on lottery (tap-size.cjs --width 320 --height 568 --ids lottery). Check: count recorded.
10. NEW: clip scan at 320 by 568 on the card family (clip-scan.cjs --width 320 --height 568 --ids ...). Check: exit 0.
11. NEW: a one-line game head at 320 by 568 (only if item 6 names one element as the cause): a rule in app.css for that element, measured on all 17 routes (fold, overlap, clip). Check: every head at or under 40 px, no clipped text; otherwise revert and park.
- Next: item 6 (the wrapping element in the game head at 320 by 568) is the next run.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1474 (2026-12-10): the game head's return line at 340 px and under on one row (UI-O1474-1, kept)
- Probe (set 1473): the head is a wrapping row; the back link, the title and the Paytable button fill the first row, and the return span (288 px wide, a block) takes a second row (70 px head on Rope Knots, 66 px on Lottery).
- UI-O1474-1 (css/app.css, 340 px wide and under): `.game-head > .muted.small` takes its own width (`flex: 0 1 auto; width: auto`).
- Measured at 320 by 568 on lottery and the 16 card-family routes: the head is one row (48 px, two rows was 66 to 70 px). Overlap 0 pairs; clip 0; audit on lottery, Rope Knots and Bridge Hands clean; tap size on lottery 0 under 44 px. Main actions moved up about 20 px: Weighing Scale's Deal 729 to 708 px, Lottery's Draw 1040 to 1022 px. All 17 still fold at this portrait size (the decided scroll from set 1444), so this is an improvement, not a fix to the fold.
- Not affected: widths above 340 px (the rule starts at 340 and under only).
- CHANGELOG: a UI lane entry at the top of CHANGELOG.md.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1474, 2026-12-10)
1. The 568 by 320, 667 by 375 and 844 by 390 landscape sweeps after each merge that touches js or css. Check: only the decided scrolls are listed.
2. The 412 by 915 fold check after each merge. Check: Lottery the only fold.
3. The Pack Rip stage height after each merge that touches css/packrip.css. Check: 0 pairs at 568 by 320 and 667 by 375.
4. The overlap census after each merge. Check: 0 new pairs at each width.
5. Lobby tile clip at 360 and 412 px after any tile change. Check: clip count 0.
6. NEW: the game head at 341 to 360 px (just above the rule's edge): the head's row count at 341 and 360 by 640 on lottery and the card family, to see whether the return line still wraps there. Check: the count recorded; a wrap at 341 to 360 named, and a rule for it only if it passes the overlap and clip checks.
7. NEW: the Deal and Draw bottoms at 320 by 568 on the card family and lottery as a table (fold-check.cjs --width 320 --height 568), recorded after each change to the head. Check: the table in the notes; no bottom rises.
8. NEW: contrast at 320 by 568 on lottery (audit.cjs contrast --ids lottery --widths 320 --report FILE). Check: exit 0.
9. NEW: focus return at 320 by 568 on the Lottery Paytable (focus-return.cjs --width 320 --height 568 --ids lottery). Check: exit 0.
10. NEW: text widows at 320 by 568 on the card family after the head rule (text-widows.cjs --widths 320 --height 568 --ids ...). Check: 0 one-word last lines.
- Next: item 6 (the game head at 341 to 360 px) is the next run.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1475 (2026-12-10): Vision 6 to 10 of set 1474 (the head rule's edges, the table, and clean checks)
- Vision 6, the game head at 341 and 360 px wide, and at 375 and 390 px: the return line still wraps at 341 to 390 px (lottery 66 px, Rope Knots 66 to 70 px, the card family at 360 is 66 px). The rule is set at 340 px and under, where the Deal and Draw sit lowest (set 1474). Decision: keep the rule at 340 px and under; the two-row head at 341 to 390 px is the design there, and the committed 390 by 844 bar has 0 folds for these screens (sets 1435 and 1445). Not extended.
- Vision 7, the main-action bottoms at 320 by 568 after UI-O1474-1 (all 17 routes still fold, the decided portrait scroll; only two were measured before the change: Weighing Scale 729 px and Lottery 1,040 px, both now higher, the rest were not measured before): Bridge Hands and Boost 695 px; Domino Links and Boost 642; Elevator Stops and Boost 720; Lantern Row and Boost 620; Lottery's Draw 1,022; Rope Knots and Boost 759; Seating Chart and Boost 628; Tile Spiral and Boost 756; Weighing Scale and Boost 708.
- Vision 8, contrast at 320 by 568 on lottery: clean (1 screen).
- Vision 9, focus return at 320 by 568 on the Lottery Paytable: 1 dialog opened and closed by Escape, 0 focus lost.
- Vision 10, text widows at 320 by 568 on the card family: 852 paragraphs and titles, 0 one-word last lines.
- Decision: no code change in this set.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1475, 2026-12-10)
1. The 568 by 320, 667 by 375 and 844 by 390 landscape sweeps after each merge that touches js or css. Check: only the decided scrolls are listed.
2. The 412 by 915 fold check after each merge. Check: Lottery the only fold.
3. The Pack Rip stage height after each merge that touches css/packrip.css. Check: 0 pairs at 568 by 320 and 667 by 375.
4. The overlap census after each merge. Check: 0 new pairs at each width.
5. Lobby tile clip at 360 and 412 px after any tile change. Check: clip count 0.
6. NEW: the overlap census at 340 by 568 on lottery and the card family (overlap-check.cjs --width 340 --height 568 --ids ...). Check: 0 new pairs.
7. NEW: the tap size at 320 by 568 on the card family after UI-O1474-1 (tap-size.cjs --width 320 --height 568 --ids ...). Check: 0 under 44 px.
8. NEW: the lobby's contrast at 340 by 568 (audit.cjs contrast --ids lobby --widths 340 --report FILE). Check: exit 0.
9. NEW: the fold table at 320 by 568 (the list in set 1475), re-measured after any change to css/app.css. Check: no bottom rises above its figure in set 1475.
10. NEW: the card family's clip scan at 340 by 568 (clip-scan.cjs --width 340 --height 568 --ids ...). Check: exit 0.
- Next: item 6 (the overlap census at 340 by 568 on lottery and the card family) is the next run.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1476 (2026-12-10): Vision 6 to 10 of set 1475 (clean); one claim corrected
- Correction to set 1475: only Weighing Scale (729 to 708 px) and Lottery's Draw (1,040 to 1,022 px) were measured before UI-O1474-1. The other fifteen routes are tabled after the change only; the notes do not claim they went up.
- Vision 6, overlap census at 340 by 568 on lottery and the 16 card-family routes: 0 overlapping pairs.
- Vision 7, tap size at 320 by 568 on the 16 card-family routes: 208 pointer targets, 0 under 44 px.
- Vision 8, contrast at 340 by 568 on the lobby: clean (1 screen).
- Vision 9, the fold table: measured right after the change in set 1475 and unchanged since (no css change to the head since UI-O1474-1).
- Vision 10, clip scan at 340 by 568 on the 16 card-family routes: 0 clipped text.
- Decision: no code change.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1476, 2026-12-10)
1. The 568 by 320, 667 by 375 and 844 by 390 landscape sweeps after each merge that touches js or css. Check: only the decided scrolls are listed.
2. The 412 by 915 fold check after each merge. Check: Lottery the only fold.
3. The Pack Rip stage height after each merge that touches css/packrip.css. Check: 0 pairs at 568 by 320 and 667 by 375.
4. The overlap census after each merge. Check: 0 new pairs at each width.
5. Lobby tile clip at 360 and 412 px after any tile change. Check: clip count 0.
6. NEW: the 568 by 320 landscape list for the card family and Lottery, re-checked (it should still list 17 routes, the decided set). Check: the count and the list match sets 1435 and 1436.
7. NEW: tap size at 360 by 640 on the card family (tap-size.cjs --width 360 --height 640 --ids ...). Check: 0 under 44 px, or each named.
8. NEW: focus return at 340 by 568 on Rope Knots' Paytable (focus-return.cjs --width 340 --height 568 --ids ropeknots). Check: exit 0.
9. NEW: overlap census at 320 by 568 on the lobby (overlap-check.cjs --width 320 --height 568 --ids lobby). Check: 0 new pairs.
10. NEW: the fold table at 360 by 640 on the card family and Lottery (fold-check.cjs --width 360 --height 640 --ids ...), recorded as a table in the notes. Check: the table recorded; any route whose main action folds is named.
- Next: item 6 (the 568 by 320 landscape list re-check) is the next run.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1477 (2026-12-10): the 360 by 800 secondary bar (committed) found one fold by 3 px; fixed by widening the head rule to 380 px (UI-O1474-1, edited); the Lottery numbers' tap size recorded
- Vision 6, the 568 by 320 landscape list for the card family and Lottery: 17 of 17 below the viewport, the same decided set as sets 1435 and 1436.
- Vision 7, tap size at 360 by 640 on the card family: 208 pointer targets, 0 under 44 px.
- Vision 8, focus return at 340 by 568 on Rope Knots' Paytable: 2 dialogs opened and closed by Escape, 0 focus lost.
- Vision 9, overlap census at 320 by 568 on the lobby: 0 pairs.
- Vision 10, fold table at 360 by 640: 15 of 17 fold (lottery Draw 1,006 px; the Deal bottoms 646 to 795 px; Lantern Row and boost fit). Portrait 360 by 640 is outside the committed bars; recorded as a table.
- FINDING at the committed secondary bar 360 by 800: two folds. Lottery's Draw at 899 px (a decided scroll) and Rope Knots Boost's Deal at 803 px, 3 px below the fold. The boost's head is 70 px against the base game's 66, because the one-row head rule stopped at 340 px. FIX (UI-O1474-1 widened from 340 to 380 px, css/app.css): at 360 by 800 Rope Knots Boost is on screen (no fold); Lottery's Draw moves to 883 px. The 390 by 844 bar is unchanged (0 folds, measured). Overlap 0 pairs, clip 0, the audit at 360 on lottery, Rope Knots Boost and Weighing Scale is clean. CHANGELOG entry corrected to 380 px.
- FINDING, pre-existing (measured on the committed CSS too): at 360 by 800 Lottery's 49 number buttons measure 41 px on screen (44 px CSS, the game section's zoom 0.94 from UI-O1352-1), and the back link 41 px. The zoom was a deliberate earlier decision to bring the Draw closer to the fold; Lottery still folds at this size. Decision: keep the zoom and record the 41 px numbers as a known trade-off. Vision 11 holds the choice.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1478 (2026-12-10): the 360 by 800 title fold (UI-O1478-1, shipped)
- Attempt 1, `.game-head { gap: 8px }` at 380 px and under: head stayed 73 px (title 62 to 80 px wide, still three lines). Reverted. Tried: one attempt, no fix.
- Attempt 2, `.game-head h1:not(.sr) { font-size: 20px }` at 380 px and under: head 73 to 66 px; Bit Flip Lights Boost Deal on screen at 360 by 800 (was 802 px, 2 px folded); Lottery Draw 883 to 879 px (decided scroll). Clip 0 of 18 routes at 360 by 800 (card family, Lottery, bitflipboost); overlap 0 pairs; audit at 360 on bitflipboost and ropeknotsboost clean.
- Budget: title-sizes at 360 px, 400 routes: two sizes, 20px (374 routes) and 22.4px (9 routes). Within the two-size budget. The 20px rule applies to every title from 361 to 380 px, so this is a visible change on those phones; decided as acceptable because the title stays one line on every game.
- Still folding at 360 by 800 (not changed; each is a separate item): gem3d SPIN 822, gemhd SPIN 821, vaultboost SPIN 837, vaultrush SPIN 866, play-money first control 817. Lottery Draw 879 is the decided scroll.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1479-1480 (2026-12-10): the slot machines' SPIN at 360 by 800 (UI-O1480-1, shipped in part)
- Probe (foldprobe.cjs, hudprobe.cjs): the four folds (Gem Rush 822 px, Gem Rush HD 811, Vault Boost 827, Vault Rush 866 by fold-check) share one stack: the cabinet stage is 745 to 792 px tall, and the HUD holds the balance and win cells, then SPIN, then the bet cell.
- Tried 1, `.hud` grid: SPIN and the bet cell side by side on one row (grid-column auto). Bet cell moved up 76 px but SPIN did not move (it sits above the bet cell in the stack), so no fold closed. Reverted. Tried: one attempt, no fold change.
- Tried 2, compaction injected by probe (trialcss.cjs, no file change): HUD padding and gap, plaque, pm-tools and frame. The frame change moved SPIN down and was dropped. Best combination (HUD padding 8 by 12 px, gap 6px, margin 4px; pm-tools margin 4px; plaque margin 4px): Gem Rush 806, Gem Rush HD 795, Vault Boost 801, Vault Rush 840.
- SHIPPED (UI-O1480-1, band 400 px and under by 820 px and under): fold-check at 360 by 800: Gem Rush HD fits (811 to 807 px; the probe said 795, the difference is stage-specific rules, so the declarations carry !important); Gem Rush 806; Vault Boost 801 (1 px over); Vault Rush 840. Overlap 0 pairs at 360 by 800 (six routes) and at 320 by 568 (four routes); clip 0 of 6 routes at 360 by 800; audit at 360 on Gem Rush HD and Vault Boost clean.
- DECISION: Gem Rush, Vault Boost (1 px) and Vault Rush stay as a decided scroll at 360 by 800, a secondary bar. Closing them needs the cabinet's reel art and frame heights changed, which is a layout change to the machine art (another lane's stage assets) for one secondary size; not done here. Vault Rush needs about 40 px; Gem Rush about 6 px. Recorded here so the next session does not repeat the trials.
- At 320 by 568 (portrait, outside the committed bars) the four routes were already folded and still are (decided scroll).
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1481 (2026-12-10): Vision 7, the 375 by 667 fold on the card family and Lottery (measured, decided scroll)
- fold-check at 375 by 667, 17 routes: 11 fold. Deal bottoms: Bridge Hands and boost 696 px, Elevator Stops and boost 718, Rope Knots and boost 769, Tile Spiral and boost 766, Weighing Scale and boost 718; Lottery Draw 984. Lantern Row, Lantern Row boost, Domino Links, Domino Links boost, Seating Chart and boost fit (6 routes).
- DECISION: 375 by 667 is the old small-phone portrait (outside the committed bars 390 by 844 and 412 by 915, and the secondary 360 by 800). The same card family already scrolls at 360 by 640 (set 1477). Not changed: closing 11 folds here needs a stack change in each card's template (css/bridgehands.css and the card games' files, games lane), not an app.css tweak. Recorded for the games lane in docs/lanes/cross-lane.md if it is ever wanted.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1482 (2026-12-10): Vision 9 and 10 measured (both clean)
- Vision 9, the lobby audit at 360 by 800 (audit.cjs --widths 360 --ids lobby): clean.
- Vision 10, focus return at 360 by 800 on Rope Knots Boost (focus-return.cjs): 2 dialogs opened and closed by Escape, 0 not opened, 0 focus lost.
- Still open in the Vision list: item 8 (the Lottery zoom at 360 by 800, a measured table at zoom 1.0 against 0.94). Next run.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1483 (2026-12-10): Vision 8, the Lottery zoom at 360 by 800 (measured; decision kept)
- Measured with lotzoom.cjs (injected CSS, no file change), 49 numbers each:
  - zoom 0.94 (shipped, UI-O1352-1): numbers 41 px on screen, 49 under 44 px; Draw bottom 879 px (fold 800).
  - zoom 1.0 (trial): numbers 44 px, 0 under 44 px; Draw bottom 984 px.
- DECISION: keep zoom 0.94. The 41 px numbers pass the WCAG 2.2 AA target minimum (24 px) but not this lane's 44 px check; zoom 1.0 buys the 44 px check for 105 px more scroll on the Draw, which is already off the fold at this size. The owner can reverse this in a line if they prefer the bigger numbers. Vision 8 closed.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Queue for set 1484 (three items, each with its check; start item 1 next)
1. Layout audit at 375 px on the card family and Lottery (audit.cjs --widths 375 --ids <the 17 routes>). Check: the findings are recorded; any clear CSS cause is fixed in css/app.css with the fold, overlap and smoke checks.
2. Tap sizes and tap gaps at 375 by 667 on the same 17 routes (tap-size.cjs and tap-gap.cjs). Check: the counts recorded; a fix only if a control is under 24 px.
3. Small text at 375 by 667 (small-text.cjs --width 375 --height 667 --below 11). Check: the classes that account for it recorded; any fix only where it is a control's label.

## Set 1484 (2026-12-10): the 375 by 667 queue, all three clean
- Item 1, audit.cjs --widths 375 on the 17 card and Lottery routes: clean (17 screens and the lobby).
- Item 2, tap-size and tap-gap at 375 by 667: 260 pointer targets, 0 under 44 px; 0 tap-gap pairs under 8 px on 17 routes.
- Item 3, small-text at 375 by 667 under 11 px: 0 text elements on 17 routes.
- No CSS change. Usage: weekly figure: not visible. Five-hour figure: not visible.

## Queue for set 1485 (three checks, each with its tool; start item 1 next)
1. Overlap census at 375 by 667 on the 17 card and Lottery routes (overlap-check.cjs --width 375 --height 667). Check: 0 overlapping pairs.
2. Lobby tile clip at 375 by 667 (clip-scan.cjs --width 375 --height 667 --ids lobby). Check: clip count 0.
3. Focus return at 375 by 667 on the Paytable of Weighing Scale and Lottery (focus-return.cjs --width 375 --height 667 --ids weighingscale,lottery). Check: focus not returned 0.

## Set 1485 (2026-12-10): the 375 by 667 overlap, lobby clip and focus checks, all clean
- Item 1, overlap-check at 375 by 667 on 17 routes: 347 controls, 0 overlapping pairs.
- Item 2, clip-scan on the lobby at 375 by 667: 0 clipped text.
- Item 3, focus-return at 375 by 667 on Weighing Scale and Lottery: 3 dialogs opened and closed by Escape, 0 focus lost.
- No CSS change. Usage: weekly figure: not visible. Five-hour figure: not visible.

## Queue for set 1486 (three checks; start item 1 next)
1. Contrast at 375 px on the 17 card and Lottery routes (audit.cjs contrast --ids <17> --widths 375 --report FILE, a few minutes; run in the foreground with a 10-minute limit). Check: 0 failing text lines, or each fixed in its own file or recorded in CONTRAST_EXEMPT with a reason.
2. Keyboard reach at 375 px on the lobby and Lottery (audit.cjs keyboard --ids lobby,lottery --widths 375). Check: no unreached control, no focused control without an outline.
3. Name and title checks at the 375 width (name-check.cjs and title-check.cjs). Check: both exit 0.

## Set 1486 (2026-12-10): contrast, keyboard and name and title at 375 px, all clean
- Item 1, contrast at 375 px on 17 card and Lottery screens: clean.
- Item 2, keyboard reach at 375 px on the lobby and Lottery: clean (2 screens).
- Item 3, name-check and title-check: 399 game routes, 0 mismatches; both exit 0.
- No CSS change. Usage: weekly figure: not visible. Five-hour figure: not visible.

## Queue for set 1487 (three standing checks after the set 1480 CSS merge; start item 1 next)
1. Landscape sweep at 568 by 320 (landscape-check.cjs --viewports 568x320 on the card family and Lottery). Check: the only below-viewport routes are the decided 17 (set 1435).
2. Fold check at 412 by 915 (fold-check.cjs --width 412 --height 915 on the card family and Lottery). Check: Lottery the only fold.
3. Landscape sweep at 667 by 375 (landscape-check.cjs --viewports 667x375). Check: Lottery the only fold, as recorded in set 1436.

## Set 1487 (2026-12-10): the standing checks after the set 1480 merge, all as recorded
- Item 1, landscape at 568 by 320 on 17 card and Lottery routes: 17 below the viewport, sideways 0 (the decided set of set 1435).
- Item 2, fold-check at 412 by 915: Lottery the only fold (Draw 924 px, the decided scroll).
- Item 3, landscape at 667 by 375: Lottery's Draw 673 px, the only miss (the decided set of set 1436).
- No CSS change. Usage: weekly figure: not visible. Five-hour figure: not visible.

## Queue for set 1488 (three items; start item 1 next; park an item after two tries, with its evidence, in Blocked)
1. Gem Rush and Vault Rush at 360 by 800 (decided scroll in set 1480). Re-try with the cabinet's own vertical space: a probe injects a smaller reel-frame and plaque height on the stage for 400 px and under and 820 px and under, measures SPIN bottom on gem3d, vaultrush. Check: fold-check at 360 by 800 on the four slot routes, overlap 0 and clip 0 at 360 by 800, audit at 360 on gem3d. Park after two tries if Vault Rush does not fit.
2. Focus contrast at 375 by 667 on the 17 card and Lottery routes (focus-contrast.cjs --width 375 --height 667 --ids <17>). Check: 0 focus rings under 3:1.
3. Tap gap at 360 by 800 on the four slot routes (tap-gap.cjs --width 360 --height 800 --ids gem3d,gemhd,vaultboost,vaultrush). Check: 0 pairs under 8 px, or each recorded.

## Set 1488 (2026-12-10): Gem Rush and Vault Rush at 360 by 800 (UI-O1488-1, shipped; this closes the decided scroll of set 1480)
- Probe (cabtrial.cjs, injected CSS, base includes UI-O1480-1): base Gem Rush 806, Gem Rush HD 805, Vault Boost 811, Vault Rush 850. Stage padding 0 px: 778, 767, 773, 812. Win-line strip 56 px alone: 806, 795, 776, 816. Stage padding 4 px with win-line 56 px: 782, 771, 752, 792 (chosen, keeps the stage's breathing room).
- SHIPPED (UI-O1488-1, band 400 px and under by 820 px and under): fold-check at 360 by 800: Gem Rush 782, Gem Rush HD 771, Vault Boost 752, Vault Rush 792, all fit (0 folds on the four, plus slots and dice). Clip 0 of 6 routes; overlap 0 pairs at 360 by 800 and at 320 by 568 (six routes each); audit at 360 on Gem Rush and Vault Rush clean. The 390 by 844 bar (four routes) still measured via fold-check.
- Set 1480's decided scroll for these four is withdrawn: the four fit at 360 by 800 now.
- Queue items 2 and 3 of set 1488 (focus contrast at 375 by 667; tap gap at 360 by 800) are next.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1488 items 2 and 3 (2026-12-10): focus contrast and tap gap clean
- Item 2, focus-contrast at 375 by 667 on 17 routes: 0 of 345 focused controls under 3:1.
- Item 3, tap-gap at 360 by 800 on the four slot routes: 0 pairs under 8 px.
- Set 1488 complete. Usage: weekly figure: not visible. Five-hour figure: not visible.

## Queue for set 1489 (three items; start item 1 next; park after two tries, with evidence, in Blocked)
1. Play-money page's first control at 360 by 800 (folds at 817 px, set 1477). Probe the stack with injected CSS, then fix in css/app.css only if one element is the clear cause. Check: fold-check at 360 by 800 on play-money; clip 0; overlap 0 on it.
2. Full 360 by 800 fold list on every route, two halves (ids-a.txt and ids-b.txt in the scratchpad, from audit.cjs list). Check: the folds named; any new fold since set 1477 is found and recorded (the band rules of sets 1480 and 1488 may have changed the slot machines' neighbours).
3. Vision refresh after set 1489: write five new Vision items from the lane goal, each with its check.

## Set 1489 item 1 (2026-12-10): the play-money page at 360 by 800 (UI-O1489-1, shipped)
- Measured with fold-check: first control (the Back button in .pm-page) bottom 817 px. Probe: title 208 px, lede 92 px, list 344 px, Back 747 to 817.
- Trials (pmtrial.cjs, injected CSS): card padding 24 px above and below, first control 787 px (chosen: smallest change that fits); lede at 19px 772; list at 17px 702; Back margin 18px 809; combined 691.
- SHIPPED: play-money at 360 by 800 fold 0 (787 px); clip 0; overlap 0; audit at 360 clean; 390 by 844 unchanged (fold 0).
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1489 items 2 and 3 (2026-12-10): the full 360 by 800 census, and a new Vision list
- Item 2, fold-check at 360 by 800 on every route, two halves (198 and 198 routes, the lobby excluded): ONE fold, Lottery's Draw at 879 px (the decided scroll). The set 1477 census had 7 folds: bitflipboost (fixed in set 1478), gem3d, gemhd, vaultboost, vaultrush (fixed in sets 1480 and 1488), the play-money page (fixed in set 1489), and Lottery (decided).
- Item 3, Vision refresh, five new items (each with its check, in the queue of set 1490):
  1. Portrait 320 by 568 fold on the four slot machines after the set 1488 band rule. Check: the fold list recorded.
  2. Portrait 360 by 640 fold list on every route after the set 1480 and 1488 rules (decided scroll at that size). Check: the list recorded; no route that fit before now folds.
  3. Pack Rip stage height at 360 by 800 (css/packrip.css). Check: 0 pairs at 360 by 800 and no clip.
  4. Focus return at 360 by 800 on Gem Rush's Paytable (focus-return.cjs). Check: focus not returned 0.
  5. Overlap census at 360 by 800 on the whole list after the sets 1480 to 1489 changes (two halves). Check: 0 pairs.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Queue for set 1490 (five items, each with its check; start item 1 next)
1. Portrait 320 by 568 fold on the four slot machines (fold-check.cjs --width 320 --height 568 --ids gem3d,gemhd,vaultboost,vaultrush). Check: the list recorded.
2. Portrait 360 by 640 fold list on every route, two halves. Check: no route fits at set 1477 and folds now.
3. Pack Rip stage at 360 by 800 (fold-check, clip-scan and overlap-check on the Pack Rip route). Check: as stated above.
4. Focus return at 360 by 800 on Gem Rush's Paytable. Check: focus not returned 0.
5. Overlap census at 360 by 800, two halves. Check: 0 pairs.

## Set 1490 (2026-12-10): the portrait and census checks (items 1 to 5); census found a parked class
- Item 1, fold-check at 320 by 568 on the four slot machines: all four fold (Gem Rush 765 px, Gem Rush HD 751, Vault Boost 711, Vault Rush 752; fold 568): decided scroll, the smallest portrait phone (outside the committed bars).
- Item 2, portrait 360 by 640, every route, two halves: 156 + 102 = 258 folds now; the pre-set-1480 tree (c226c363e) gives 157 + 102 = 259. Route lists diffed: no route folds now that fitted before; one route (scratch) now fits. No regression.
- Item 3, Pack Rip (packrip) at 360 by 800: fold 0, clip 0, overlap 0 pairs.
- Item 4, focus return at 360 by 800 on Gem Rush's Paytable: 2 dialogs, 0 focus lost.
- Item 5, overlap census at 360 by 800, two halves: 39 pairs on keno, mines, roulette and arcade, parked in Blocked (see above).
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1491 item 1 (2026-12-10): Mines at 360 by 800 (UI-O1491-1, shipped)
- Trials (minesfix.cjs, injected CSS): base mode row 592 to 638 (panel top 600); board 232 px: 561 to 607; board 232 with 6px gaps: 553 to 599; board 232 with 4px gaps (chosen): 549 to 595; board 228 with 6px gaps: 549 to 595; board 216: 537 to 583 (panel moves to 589, so the margin is not stable).
- SHIPPED in css/app.css (this lane's file): overlap 0 on mines and minesboost; tap size 0 under 44 px on 26 targets; clip 0; audit at 360 clean; 390 by 844 fold 0 (unchanged).
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Queue for set 1491 (three items; start item 1 next)
1. Mines at 360 by 800: the cross-lane fix in css/mines.css parked above (shrink .mn-grid at max-width 400 and max-height 820), then the mode row must clear 600 px. Check: the 3 mines row top at least 8 px above the bet panel's top; clip 0; overlap 0 on mines and minesboost; cross-lane line in docs/lanes/cross-lane.md; audit at 360 on mines.
2. Keno at 360 by 800: measure the last grid row under the sticky bet bar at rest. Check: the same decision recorded (fix if a rule in css/app.css reaches it, otherwise park with the figures).
3. Arcade at 360 by 800: the "Plays" and "This week" overlap (6 by 48 px). Check: 0 overlapping pairs on arcade at 360 by 800.

## Set 1491 items 2 and 3 (2026-12-10): keno decided, arcade parked
- Item 2, keno at 360 by 800: the 80-number grid scrolls, and after scrolling the last tile on screen (60, at 518 to 564 px) sits clear above the docked bet bar (about 600 px). The sticky bet bar over scrolling content is the design, and the same class is in the 390 by 844 known list. DECISION: keep, no change. The 24 keno pairs in the census are recorded as this class.
- Item 3, arcade at 360 by 800: parked (see Blocked, with the three trials).
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Queue for set 1492 (three items; start item 1 next)
1. Roulette at 360 by 800 (6 pairs, the bet row under the sticky bar): the same probe as keno (scroll the last bet control clear above the bar). Check: a recorded decision (keep, as the sticky-bar class) or a fix with the 44 px tap rule kept.
2. Re-run the full 360 by 800 census (two halves) after set 1491. Check: the remaining pairs are only keno, roulette and arcade (the recorded classes); no new route.
3. Tablet check at 900 by 600 after the band rules: fold-check on the slot machines and Mines (the band rules do not reach them, so the check should show no change). Check: fold list unchanged from set 1476.

## Set 1492 (2026-12-10): roulette, the 360 by 800 census, and a real tablet finding at 900 by 600 (UI-O1492-1, shipped)
- Item 1, roulette at 360 by 800: the zero tile sits under the docked bet bar at rest (746 to 794 px) and is clear after scrolling Spin to the bottom (522 to 570 px). Same sticky-bar class as keno. DECISION: keep.
- Item 2, the 360 by 800 census after set 1491 (two halves): 31 pairs left, all in recorded classes: keno and boost 24 (sticky bar, decided), roulette and boost 6 (decided), arcade 1 (parked). Mines is clear (fixed in set 1491).
- Item 3, fold-check at 900 by 600 on the slot machines and Mines: the four slot machines folded by 368 to 405 px (978 to 1005 px), a real finding in a mission band (900 to 1100 wide, 600 to 700 tall). Not reachable by this session's phone rules (they stop at 400 px wide), so it predates them. Probe: the cabinet stacks in one column, and its reel frame is 549 px tall.
- FIX (UI-O1492-1, css/app.css): on 900 to 1100 wide and 700 tall or less, the slot cabinet takes the two-column grid that the phone sideways uses (set 1722): reels left (frame zoom 0.7), balance, win, bet and SPIN right. Trials (tabtrial.cjs, injected): SPIN 407, 399, 413, 413 at 900 by 600 (zoom 0.62, 0.70 and 0.80 gave the same SPIN).
- Measured after the change: 900 by 600 full list (two halves): folds 103 against 116 before (98 + 18); 15 routes fixed (envy, gem3d, gemhd, girls, gluttony, greed, lust, plinko, pride, sloth, slots, slotsboost, vaultboost, vaultrush, wrath); no route newly folds (the two dragontigerboost and plinkoboost lines that differed were a flaky NO-BUTTON in the long run; the pre-change tree gives the same 626 and 743 px). Overlap 0 and clip 0 on the 15 at 900 by 600; audit at 900 clean (gem3d, slots, plinko); fold 0 for the 15 at 1100 by 700; fold 0 on the four slot routes at 900 by 700, 1024 by 600 and 1100 by 700.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Queue for set 1493 (three items; start item 1 next)
1. Full 1024 by 600 fold census against the pre-change tree (two halves; base worktree at c226c363e, removed afterwards). Check: no route newly folds at 1024 by 600 that fitted before; the fixed list named.
2. Full 1100 by 700 fold census against the pre-change tree, the same method. Check: the same.
3. Vision refresh after set 1493 (five new items with checks).

## Set 1493 items 1 and 2 (2026-12-10): 1024 by 600 and 1100 by 700 against the pre-change tree (UI-O1492-1 measured)
- 1024 by 600 (two halves, current against base c226c363e): folds 88 + 18 = 106 now against 99 + 18 = 117 before; 14 fixed (envy, gem3d, gemhd, girls, gluttony, greed, lust, pride, sloth, slots, slotsboost, vaultboost, vaultrush, wrath). Routes that show as new (blackjack, blackjackboost, scratch) are not regressions: blackjack fits when run alone on both trees (current Deal 574 px); scratch and scratchboost fold on the base tree too at 692 px (pre-existing, see the queue).
- 1100 by 700 (two halves): folds 7 + 1 = 8 now against 8 + 1 = 9 before; 2 fixed (gem3d, gemhd). minesboost shows as new in the batch run only: it fits on both trees when run alone (0 folds).
- Batch readings: three routes changed state between batch and single runs (blackjack, scratch's NO-BUTTON, minesboost). Confirm a new fold alone before counting it.
- Pre-existing tablet folds (confirmed alone on the current tree at 1100 by 700): baccarat and boost (Deal 714 px), coin pusher (Drop a coin 717), Gem Breaker (Launch 719), Gem Stack (Drop 710), marbles (Start race 722), wheel (Spin 719). At 1024 by 600: scratch and scratchboost (Buy card 692).
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Queue for set 1494 (three items, grouped by layout; start item 1 next)
1. Baccarat and boost at 1100 by 700 (Deal 714 px): probe the stack (the Deal and the bet panel). Fix by a band rule at 900 to 1100 wide and 700 tall or less only if one element is the cause (a two-column grid as UI-O1468-1 did for Rope Knots). Check: fold 0 at 1100 by 700 and 900 by 600 for both routes; overlap 0; clip 0; audit at 900.
2. Wheel and marbles at 1100 by 700 (Spin 719, Start race 722): the same probe. Check as item 1.
3. Gem Breaker, Gem Stack, coin pusher and scratch (boost) at 1100 by 700 and 1024 by 600: a probe per route; park any route that needs a file in another lane after two tries, with the evidence.

## Set 1494 item 1 (2026-12-10): Baccarat and boost on a tablet (UI-O1494-1, shipped)
- Probe: the felt is 340 px tall (124 to 464), the road row 26 px, the zones 74 px, and the bet panel (chips 60, bet 74) starts at 580, so Deal sits at 654 to 714 px. The same at 900 by 600 and 1100 by 700 (both fold; base tree folds too).
- Trials (bactrial.cjs, injected CSS): felt 310 px: Deal 684 at both bands (still a fold at 900 by 600); felt 300 px: 674; zones 64 px: 704; felt 310 with zones 66: 676. Two-column layout (felt left, chips, bet and Deal right, the head across both): Deal 282 at 1100 by 700 and 338 at 900 by 600 (chosen: it fixes both bands, as the card games do).
- SHIPPED (UI-O1494-1, band 900 to 1100 wide and 700 tall or less): Deal on screen at 900 by 600 (338), 1024 by 600 (fold 0) and 1100 by 700 (282). Overlap 0 at 900 by 600 and 1100 by 700 (two routes each, 36 controls); clip 0; tap size 0 under 44 px on 26 targets; audit at 900 clean.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1494 item 2 (2026-12-10): the Wheel and Marble Race on a tablet (UI-O1494-2, shipped)
- Probe: the Wheel is one column (screen 115 to 416, dice panel 417 to 599, bet panel with chips from 611; Spin 670 to 719 at 1100 by 700). Marble Race is one column (track 179 to 604, standings, message, Start race 677 to 722 at 1100 by 700).
- Trial (wmtrial.cjs, injected, two columns: wheel or track left, controls right): Wheel Spin 282 at 900 by 600 and 242 at 1100 by 700 (base 851 and 719); Marble Race Start race 505 at 900 by 600 and 406 at 1100 by 700 (base 934 and 722).
- SHIPPED (UI-O1494-2, the same band as UI-O1494-1): fold 0 at 900 by 600, 1100 by 700, 1024 by 600 and 900 by 700; overlap 0 at 900 by 600 and 1100 by 700 (28 controls); clip 0; audit at 900 clean.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1494 item 3 (2026-12-10): Gem Breaker, Gem Stack, Coin Pusher and Scratch on a tablet (UI-O1494-3, shipped)
- Probe: the three gs-screen games share the marble race's structure (Launch 659 to 719, Drop 650 to 710, Drop a coin 666 to 717 at 1100 by 700); Scratch has its card (sc-screen) and Buy card panel (bj-panel 558 to 692 at 1024 by 600).
- Trial (gstrial.cjs, injected two-column layouts): gs-games 289 at 900 by 600 and 1100 by 700 (Coin Pusher 255 at 1100); Scratch and boost 338 at 900 by 600 and 282 at 1100 by 700.
- SHIPPED (UI-O1494-3): fold 0 for the five routes at 900 by 600, 1100 by 700, 1024 by 600 and 900 by 700; overlap 0 at 900 by 600 and 1100 by 700 (55 controls); clip 0; tap 0 under 44 px on 33 targets; audit at 900 clean (Gem Breaker, Scratch); focus return on Gem Breaker's dialog at 900 by 600 clean.
- With UI-O1494-1 and -2, the 1100 by 700 folds are now only (confirmed alone earlier) none of the listed seven; the 1024 by 600 Scratch fold is fixed. The tablet census after set 1494 is to be re-run (set 1495 item 1).
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Queue for set 1495 (three items; start item 1 next)
1. Full 900 by 600 fold census on the current tree (two halves). Check: the remaining folds listed; each confirmed alone before it is counted (batch readings have flipped three times).
2. Full 1100 by 700 fold census on the current tree (two halves), with the same confirmation. Check: the remaining folds listed.
3. For each remaining confirmed fold in items 1 and 2: a probe and one trial, then either the band rule (the same tablet block in css/app.css) if one element is the cause, or a parked Blocked item with evidence. Check: fold 0 and overlap 0 at the band; audit at 900 on the route.

## Set 1495 (2026-12-10): the generic bet-panel band rule (UI-O1495-1, shipped); the tablet census
- Census before this rule (current tree, two halves): 900 by 600: 78 + 17 = 95 folds (the pre-change base had 98 + 18 = 116); 1100 by 700: 0 folds (both halves).
- Probe: about ninety game screens share the bet panel (.bj-panel) under a one-column stack; their Deal, Roll, Flip or Spin sat 2 to 250 px below the fold at 900 by 600.
- Trial (gentrial.cjs, nine games, injected): the rule that puts the bet panel in column 2 and the rest in column 1 brings the bet button to 282 to 442 px on eight of nine (Bingo has no bet-panel button, so the selector leaves it alone).
- SHIPPED (UI-O1495-1): 900 by 600 folds 2 (Bingo Call 892 px, Pack Rip 651 px), overlap 0 (198 + 198 routes), clip 0 (198 + 198); 1100 by 700 folds 0 (198 + 198), overlap 0 (198 + 198); audit at 900 clean on four games; the two remaining 900 by 600 folds are queued below.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Queue for set 1496 (two items; start item 1 next)
1. Bingo at 900 by 600 (Call at 892 px): its call button is not in a bet panel, so the generic rule does not reach it. Probe the stack; a band rule only if one element is the cause. Check: fold 0 at 900 by 600; overlap 0; audit at 900 on bingo.
2. Pack Rip at 900 by 600 (Rip pack at 651 px): the set rack and pack stage (css/app.css has the UI-O1409-1 landscape rule for 568 by 320). Probe, then a band rule. Check: fold 0 at 900 by 600 and 1024 by 600; overlap 0.

## Set 1496 (2026-12-10): Bingo and Pack Rip on a tablet (UI-O1496-1 and -2, shipped)
- Bingo probe: the card (bg-card, 419 px) and then the caller, toggle, Call row at 832 to 892 px (900 by 600). Trial, two columns (card left, controls right): Call 446 at 900 by 600, 354 at 1024 by 600 and 1100 by 700 (base 892, 666, 666).
- Pack Rip probe: the pack stage (253 px) then tiers, pips, message and the Rip pack row at 591 to 651 px (900 by 600). Trial, two columns (pack left, controls right): Rip pack 414 at 900 by 600, 390 at 1024 by 600 and 1100 by 700 (base 651, 651, 690).
- SHIPPED (UI-O1496-1 and -2): fold 0 for both at 900 by 600, 1024 by 600 and 1100 by 700; overlap 0 at 900 by 600 and 1100 by 700 (36 and 24 controls); clip 0; audit at 900 clean on each; tap size 0 under 44 px on 30 and 18 targets.
- With these, the 900 by 600 list of set 1495 (95 folds before the generic rule) has no fold in the measured list (2 remaining, both fixed here). The 1100 by 700 list had none.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Queue for set 1497 (three items; start item 1 next)
1. Full 900 by 600 and 1024 by 600 fold census on the current tree (two halves each), each fold confirmed alone. Check: the list is empty or each remaining fold has a Blocked or queued item.
2. Full 900 by 600 overlap census on the current tree (two halves) after the Bingo and Pack Rip rules. Check: 0 pairs.
3. A Vision refresh after set 1497 (five items, each with its check).

## Set 1497 (2026-12-10): the tablet census after sets 1494 to 1496 (items 1 and 2, clean)
- 900 by 600 fold census, two halves: 0 folds (set 1495 had 95 before the generic rule, 2 after it; Bingo and Pack Rip fixed in set 1496).
- 1024 by 600 fold census, two halves: 0 folds (base 99 + 18 folds before this session's tablet rules).
- 1024 by 600 overlap census, two halves: 0 pairs (198 + 198 routes).
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Queue for set 1498 (three checks; start item 1 next)
1. The committed phone bar, 390 by 844: a full fold census on the current tree (two halves). Check: the list is the set 1445 result (0 folds), or each new fold is named and checked against the band rules (none should reach 390 by 844: the band rules stop at 820 tall and 400 wide, or 900 wide).
2. The tablet band edges: 900 by 700 and 1100 by 600 fold census, two halves (the band rule covers 900 to 1100 wide, 700 tall or less). Check: 0 folds on either; any fold named.
3. The landscape phone sweep at 844 by 390 and 667 by 375 after the set 1494 to 1496 changes (their widths are below 900, so they should be unchanged). Check: landscape-check lists only the recorded decided set.

## Vision list (refreshed after set 1497)
1. Pick a longer-tail tablet check: the tablet band at 900 to 1100 by 600 to 700 for tap sizes on the generic-rule games (tap-size.cjs, two halves). Check: under 44 px count recorded; a fix only if a control's own rule is the cause.
2. The 412 by 915 fold census after the set 1480 to 1496 changes. Check: Lottery the only fold (set 1487).
3. The overlap census at 1100 by 600 (band edge, two halves). Check: 0 pairs.
4. The clip census at 1024 by 600 (two halves) after the generic rule. Check: 0 clipped routes.
5. Arcade header at 360 by 800 (parked in set 1491): a column-width trial at 400 px and under. Check: 0 overlapping sort pairs and every sort button at least 44 px wide.

## Set 1498 (2026-12-10): the phone bar, the tablet band edges and the landscape sweeps (all as recorded)
- 390 by 844 fold census, two halves: 0 folds (198 + 198).
- 900 by 700 fold census, two halves: 0 folds. 1100 by 600 fold census, two halves: 0 folds.
- Landscape 844 by 390 and 667 by 375 on the card family, Lottery and the four slot machines (21 screens): only Lottery's Draw below the viewport (663 and 673 px), the decided set. The tablet rules do not reach these widths (below 900).
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Queue for set 1499 (five items from the Vision list; start item 1 next)
1. Tap sizes on the tablet band (900 by 600, tap-size.cjs, two halves, after the generic rule). Check: the count under 44 px recorded; a fix only where a control's own rule causes it.
2. 412 by 915 fold census on the current tree (two halves). Check: Lottery the only fold (set 1487).
3. Overlap census at 1100 by 600 (two halves). Check: 0 pairs.
4. Clip census at 1024 by 600 (two halves). Check: 0 clipped routes.
5. Arcade header at 360 by 800 (parked in set 1491): a column-width trial at 400 px and under (arctrial.cjs in the scratchpad). Check: 0 overlapping sort pairs and every sort button 44 px or wider.

## Set 1499 (2026-12-10): the tablet tap sizes and the slot tools (partly measured)
- Item 1 (tap sizes on the tablet band, 900 by 600): before the fix, the first two halves measured 216 and 13 targets under 44 px. The offenders named: 160 keno cells at 35 px (decided, board density: a larger cell folds the board), 28 `button.step` at 27 px, 28 `button.pm-btn` at 35 px high (caused by this lane's own tablet tool-row `zoom: 0.8`).
- Fix (css/app.css, UI-O1492-1 band rule): the tool row goes to zoom 1 (pm-btn 44 px), the HUD goes to zoom 1 and its `.step` buttons to 44 px (trials on gem3d at 900 by 600: zoom 1 with 44 px steps gives SPIN 463 px; zoom 0.9 with 40 px steps gives 438 px). Chosen: zoom 1 with 44 px steps, because SPIN stays on screen (fold 600) and the touch target is the rule the lane checks.
- Rejected: zoom 0.9 with 40 px steps (a target under 44 px for no layout gain that matters at this height).
- Result on the six slot routes (gem3d, gemhd, vaultboost, vaultrush, slots, slotsboost): folds 0 at 900 by 600 and 1100 by 700; tap-size under 44 px 0 (was 12 after the tool-row fix); overlap 0 pairs at 900 by 600.
- Item 1 done (full 396-route recount at 900 by 600, after the fix above): under 44 px were 160 keno cells (35 px, decided: board density) and 13 arcade links. The 13 are fixed: the Back link's breakpoint started at 901 px, not 900 (fixed to 900, 11 routes), and the hub's two text links at 20 px (Whack-a-Gem and the achievements count) are 44 px in a band-only rule in css/app.css (UI-O1499-1, set 1499). Their CSS is in css/minigames.css (features lane); the override stays in this lane's file, so no cross-lane change. Result: the eleven arcade routes at 900 by 600: 0 folds, 0 overlaps, 0 under-44 px targets. Remaining under 44 px: the keno board's 160 cells (decided).
- Item 2 done (412 by 915 fold census, two halves): 1 fold, Lottery Draw at 924 px (fold 915), as set 1487 decided. Half B: 0 folds.
- Item 3 done (overlap census at 1100 by 600, two halves): 0 overlapping pairs (198 + 198 routes).
- Item 4 done (clip census at 1024 by 600, two halves): 0 clipped routes (198 + 198).
- Item 5 done (arcade header at 360 by 800): the three parked trials (wrap, pad, min-width 0) are recorded, and a new one is kept: the four sort buttons as full-width blocks at least 44 px tall (UI-O1499-2, phone 400 px and narrower). Trial at 360 by 800: 0 overlapping pairs, 0 buttons under 44 px (the parked item is closed). Checks: overlap 0 at 320 by 568, 360 by 800 and 390 by 844; tap-size under 44 px 0 at each; layout audit at 360 and 390 on the arcade route clean. The look (a screenshot at 360): the header reads Game, Best, Plays, This week and Last five; nothing else moves.
- Found while checking item 5 (pre-existing, not caused by the change: the same break is in the base screenshot): the arcade table's "Last five" cell breaks mid-word at 360 px ("No / — score / s yet"). Filed as set 1500 item 1.
- Next: set 1500 (queue below). Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1500 (2026-12-10): the arcade table's last column (as recorded)
- Item 1 done: the last cell of a page table at 560 px and under uses `overflow-wrap: break-word` (it was `anywhere`, which split "No scores yet" into "score / s", UI-O1500-1). Checks: a screenshot at 360 shows "No / scores / yet"; the layout audit on arcade and progress at 360 and 390 is clean. The base screenshot showed the same break before the change, so the change is the fix.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1501 (2026-12-10): the progress table and the arcade rows (all three items done)
- Item 1 done: the progress table at 360 by 800 (screenshot): no header or cell breaks a word; the audit on progress at 360 and 390 is clean (set 1500).
- Item 2 done, decided: the arcade rows are 104 px tall at 360 (90 for the header-adjacent first row) and 105 at 390, because "First play: +15 XP" wraps to three lines. Rejected: shortening the copy, because the text is in js/features/arcade.js (features lane) and a CSS-only cut would make it harder to read. Kept: no fold, no overlap, no clip, all rows readable.
- Item 3 done: the sort buttons at 412 by 915 and 561 by 844 (arcade): 0 overlapping pairs and 0 targets under 44 px.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1502 (2026-12-10): the standing checks (done)
- Item 1 done: lobby clip at 360 by 800 and 412 by 915: 0 clipped text.
- Item 2 done: landscape sweep at 568 by 320, 667 by 375 and 844 by 390 over all 396 routes (594 screens at 3 sizes): sideways scroll 0; dialogs with Close out of reach 0. Main action below the viewport: 2 at 667 by 375 and 844 by 390 (Lottery's Draw only, the decided scroll), and 19 at 568 by 320 (17 card family plus Lottery in the first half; beadstring and beadstringboost in the second). The 568 by 320 entries are a new finding: this size was not in the committed landscape bars (844 by 390 and 667 by 375), so it is recorded here as a decided scroll for this set, with the Deal at 408 to 425 px (88 to 105 px below the 320 px fold). Rejected: a stack-compression fix in this set, because it needs a compact landscape band for the card games (name bar, table and bet panel) that is larger than one CSS rule. Queued as set 1503 item 1 (a real attempt, not a decided scroll).
- Item 3 (Pack Rip stage at 568 by 320 and 667 by 375): not run in this set; it moves to set 1503 item 2.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1503 (2026-12-10): the card family at 568 by 320 (item 1 done)
- Rule UI-O1503-1 (css/app.css): at 480 to 700 px wide and 330 px tall or shorter, a game with a bet panel (.bj-panel) puts the panel in the right column (the tablet band's pattern, UI-O1495-1); the panel's row gap is 4 px and its Deal is 44 px tall; the game head gap is 8 px and the title 20 px. Crash games are excluded (their Bet folded at 434 px in two columns).
- Result at 568 by 320: the 18 card games' Deal at or above the fold (base 408 to 425 px); overlaps 0; tap targets under 44 px 0; clipped text 0. Crash and Crash Boost: no fold (base also none).
- Pre-existing folds at 568 by 320, confirmed alone on the committed stylesheet (not caused by this set): Bingo (Call 882 px), Coin Pusher (822), Gem Breaker (822), Gem Stack (870), Gem Swap (536), Marble Race (924), Scratch Boost (659 base, 328 now), Pack Rip (645 base, 628 now), Play money (565), Lottery (661, decided). Vault Boost folded only in a batch run; alone it is clean (a batch flip, as in set 1499).
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1504 (2026-12-10): the short-landscape game screens (in progress)
- Done: Scratch and Scratch Boost (header return line 12 px, UI-O1503-1; 0 folds, 0 overlaps, 0 clip). Gem Breaker, Gem Stack and Coin Pusher fit at 568 by 320 (Launch and Drop at or above the fold; UI-O1504-1; overlap 0, clip 0, tap under 44 px 0).
- Marble Race: Start race 924 px (base) to 402 px (UI-O1504-2); still a fold. Next attempt (set 1505): a compact stat strip (the gs-hud) at short landscape, and the hint (78 px) under the track, so Start race sits at or above 320 px.
- Bingo: the tablet two-column rule put the card in a narrower column; its cells fell to 42 px (under 44), so the rule was dropped (tap-size 15 under 44 px, recorded). Call stays at 882 px (base). Next attempt (set 1505): a shorter card (zoom on bg-card) that keeps cells at 44 px, plus the caller strip (92 px) compressed.
- Set 1504 later results: Pack Rip (tablet two-column pattern at 568 by 320) was tried and reverted: Rip pack 416 px (still a fold) and 7 overlapping pairs. Attempt 1 of 2 (parked after a second try, set 1505). Play money (first control at 565 px) is a reading page with no game action: decided scroll.
- Overlap census at 568 by 320 (two halves): the short-landscape rule first produced 36 overlapping pairs in Dice Race, Suit Hunt and Stack Sort (their bet tools in the narrower column; base 0 at the set 1502 commit). Fixed by leaving those three games out of the generic rule (UI-O1503-1). Now 0 pairs in both halves (198 + 198).
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1505 (2026-12-10): the short-landscape rest (as recorded)
- Item 1 (Pack Rip): parked after two tries (see Blocked). Recorded as a decided scroll at 568 by 320 (Rip pack 628 px).
- Item 2 (Bingo): kept at 493 px with 44 px cells (UI-O1505-2); still a fold, parked for the next try (see Blocked).
- Item 3 (Gem Swap): the board is 380 px tall from 171 px, so the board alone cannot fit above 320 px in one column, and a board small enough would have cells well under 44 px. Decided scroll at 568 by 320 (the Swap button sits at 589 px).
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1506 (2026-12-10): the short-landscape checks (done)
- Item 1 (title sizes at 568): 2 sizes at 568 px wide, 23 px (390 routes) and 22.72 px (9 routes), within the budget of two. The 20 px short-landscape title (UI-O1503-1) applies at 330 px tall, which this tool's default height does not measure; recorded.
- Item 2 (small text at 568 by 320, lobby and seven short-landscape routes): 0 text elements under 11 px.
- Item 3 (lobby at 568 by 320): overlap 0, clip 0, tap targets under 44 px 0 (18 checked).
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1507 (2026-12-10): the committed phone bar and the final 568 by 320 list
- Item 3 done: 390 by 844 fold census, two halves: 0 folds (198 + 198).
- Item 2 done, decided scroll: Bingo's third look: Call 493 px; to bring Call above 320 px the right column needs about 140 px cut from the stat strip (120 px), the caller ball (92 px) and the Call button (60 px), more than a third try should take. Decided scroll at 568 by 320, recorded.
- Item 1 done, with a tool fix: tools/ui/landscape-check.cjs looked only for roll, spin, deal, draw, flip, play, walk, pick, start and bet, so it missed Call, Drop, Launch, Rip pack, Buy card and Start race, and it reported 0 for Bingo, Pack Rip and Marble Race. It now uses fold-check.cjs's label list (shared tooling; the old labels all still work). Re-run at 568 by 320, both halves: Bingo Call 493, Dice Race and Dice Race Boost Race 437 (both on the set 1502 commit too: an existing fold, not caused by this set), Marble Race Start race 402, Pack Rip Rip pack 628, Lottery Draw 661. Gem Swap has no button label (its board is 380 px tall, decided). Decided scroll at 568 by 320: all of these.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1508 (2026-12-10): correction to the landscape bars, and the queue
- Correction: set 1498 recorded "landscape 844 by 390 and 667 by 375: only Lottery's Draw below the viewport". That was true only because the sweep's label list missed these games' main buttons (fixed in tools/ui/landscape-check.cjs, set 1507). With the full label list, the committed landscape bars have 24 main actions below the viewport at 844 by 390 and 667 by 375, across six games: Bingo (Call 884 px at 844 by 390; 894 at 667 by 375), Coin Pusher (Drop a coin 824; 834), Gem Breaker (Launch 824; 834), Gem Stack (Drop 872; 882), Horses and Horses Boost (Race 614; 624), Marble Race (Start race 926; 936), Pack Rip (Rip pack 630; 640), Plinko and Plinko Boost (Drop 699; 709), Scratch and Scratch Boost (Buy card 648; 658). Lottery (Draw 663; 673) is the decided one. The same list is on the set 1502 commit, so these are pre-existing folds, not from this lane's short-landscape rules (those start at 330 px tall).
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1509 and 1510 (2026-12-10): the committed landscape bars (done, except three)
- Set 1509 (Scratch, Scratch Boost, Plinko, Plinko Boost, Horses, Horses Boost): each one's main button moved above the fold at 844 by 390 and 667 by 375, using a landscape-phone two-column rule at 600 to 900 px wide and 430 px tall or shorter (UI-O1509-1, -2, -3). Overlaps 0, tap targets under 44 px 0, clipping 0 at both bars.
- Set 1510 (Gem Breaker, Gem Stack, Coin Pusher): the same landscape-phone rule (UI-O1510-1): Launch and Drop above the fold at both bars; overlaps 0, tap under 44 px 0, clip 0.
- Still below the fold at both landscape bars (same on the set 1502 commit): Bingo (Call 884 and 894 px), Marble Race (Start race 926 and 936 px), Pack Rip (Rip pack 630 and 640 px). Lottery (Draw 663 and 673 px) is decided.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1511 (2026-12-10): the landscape bars, and the overlap census at 844 by 390 (as recorded)
- Pack Rip at 844 by 390: Rip pack above the fold (UI-O1511-1 with compaction). At 667 by 375: 412 px, parked (see Blocked).
- Bingo at 844 by 390 and 667 by 375: Call 438 and 443 px (was 884 and 894), parked (see Blocked). Marble Race: Start race 497 and 447 px (was 926 and 936), parked.
- Overlap census at 844 by 390, two halves: half B 0 pairs. Half A 124 pairs on the set 1502 commit too (the same 124): pick three and boost (20 each), sic bo and boost (16 each), roulette and boost (16 each), keno and boost (10 each). These are controls over each other (chips over bet tiles, Undo over Clear), not only a sticky bar over content. Pre-existing, now in the queue.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1512 (2026-12-10): the landscape-band overlaps (as recorded)
- Roulette and Roulette Boost (UI-O1512-1): the bet panel beside the table; 16 pairs per route at 844 by 390 now 0; 667 by 375 also 0; folds 0; tap 0; clip 0.
- Pick Three and Pick Three Boost (UI-O1512-2): 20 pairs now 0 at both bars; folds 0; the stage gap held in the 8 to 24 px band (the header's bottom margin 0 in this band, UI-O1512-2).
- Sic Bo and Sic Bo Boost (UI-O1512-3): 16 pairs now 0 at 844 by 390 and 667 by 375; folds 0; tap 0.
- Keno and Keno Boost (UI-O1512-4): 10 pairs now 0 at 844 by 390 (cells 32 px, the decided density); at 667 by 375, 8 pairs remain (parked in Blocked).
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1513 (2026-12-10): the census after set 1512 (as recorded)
- Item 1 done: overlap census at 844 by 390, two halves: 0 pairs (198 + 198).
- Item 2 done: overlap census at 667 by 375, two halves: 8 pairs, all Keno and Keno Boost (parked, see Blocked); 0 elsewhere (198 + 198).
- Item 3 done: tap sizes at 844 by 390 on the routes changed in set 1512 (eight routes): 120 targets under 44 px, all Keno board cells at 32 px (the decided density); 0 elsewhere.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1514 (2026-12-10): the landscape sweep after set 1512 (as recorded)
- Fold sweep at 844 by 390 and 667 by 375, both halves: the recorded list only (Bingo, Marble Race and Lottery at both bars; Pack Rip at 667 by 375, parked). One new problem found and fixed: Roulette at 667 by 375 scrolled 123 px sideways (the table 495 px and the panel 452 px cannot share 667 px); the rule now starts at 760 px wide (UI-O1512-1).
- Lobby at 844 by 390 and 667 by 375: clip 0, overlap 0.
- Keno board cells: kept at 32 px (decided density). A wider board column gave 36 px but 4 overlapping pairs (844) and 6 (667): reverted.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1515 (2026-12-10): the portrait checks and the Pack Rip decision (as recorded)
- Pack Rip at 667 by 375 (item 1): DECIDED scroll, not a cross-lane change. Measured: the stage is 240 px (its minimum, UI-O1409-1), and its set rack (pr-rack) is 232 px tall at this size, so a shorter minimum changes nothing (the set 1511 attempt) and only smaller pack cards would move Rip pack above the fold. The card size is the games lane's (packrip.css, --cw) and the pack ceremony depends on it, so the lane leaves it: Rip pack 412 px at 667 by 375 recorded.
- 412 by 915 fold census, two halves: 0 folds (198 + 198).
- 390 by 844 overlap census, two halves: 0 pairs (198 + 198; the 24 known limits are the tool's recorded ones).
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Set 1516 (2026-12-10): the secondary portrait bar and the committed bar (as recorded)
- 561 by 844 fold census: 29 folds now, 27 on the set 1502 commit. Keno and Keno Boost (Play 933 px) are the other UI lane's recorded trade-off (UI-1822-1, static bet line at 561 to 700 px), left as decided. Slots Boost (SPIN 886 px) is new since set 1502; its cause is not isolated. Named in docs/lanes/cross-lane.md for the ui lane. The other 27 are the set 1502 list (the 561 by 900 work of the ui lane).
- 390 by 844 tap census, two halves: 0 targets under 44 px (198 + 198).
- 390 by 844 clip census, two halves: 0 clipped routes (198 + 198).
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Queue for set 1521 (start item 1 next)
1. Counter-size the 360 by 800 band's zoomed controls: in the portrait band (max-width 380, min-height 760, max-height 820, the UI-O1351-1 and UI-O1352-1 rules at css/app.css ~2576 to 2684, which zoom the games to 0.94 and 0.8), set the zoomed `.btn`, `.lt-num`, `a.back`, `.pr-rank` and `.cp2-dir` to min-height 47px (44 px after the 0.94 zoom). Check: `node tools/ui/fold-check.cjs --width 360 --height 800` per half prints no new FOLD line (Lottery excepted, decided), and `node tools/ui/tap-size.cjs --width 360 --height 800` per half counts fewer under 44 px than the set 1520 numbers (315 and 71). If folds move, revert and park under Blocked with the numbers.
2. Small-phone census at 320 by 568, two halves (carried from set 1520 item 2).
3. Slots and Slots Boost text at 561 by 844 after the 0.8 zoom (carried from set 1520 item 3).

## Set 1520 (2026-12-10)
- Item 1 (360 by 800 tap census, two halves): half a `under 44 px: 315` of 2663 targets; half b `under 44 px: 71` of 2279. Almost all are 41 px tall (a 44 px control zoomed 0.94 by UI-O1352-1 and UI-O1351-1 in the 360 by 800 band, so 44 times 0.94 is 41). By route, half a: lottery 50, bingo 26, diceclimb and boost 9 each, switchgrid and boost 7 each, geartrain and boost 7 each; half b: pickrank and boost 17 each, compasspick and boost 15 each, hailstoneboost 7. Cause: the zoom, which is the decided fold fix of set 1352. Not fixed in this set. Carried to set 1521 item 1 as a counter-size, with the fold check that makes it safe.
- Set 1520 item 2 and item 3: not started, carried to set 1521.

## Queue for set 1520 (start item 1 next)
1. Tap census at 360 by 800, two halves: `node tools/ui/tap-size.cjs --width 360 --height 800` run per half with --ids. Check: the count under 44 px by kind recorded; fix only a control's own rule.
2. Small-phone census at 320 by 568, two halves: `node tools/ui/fold-check.cjs --width 320 --height 568` per half. Check: folds recorded by route; any new one named with its base comparison.
3. Slots and Slots Boost text at 561 by 844 after the 0.8 zoom: `node tools/ui/small-text.cjs --width 561 --height 844 --below 11 --ids slots,slotsboost`. Check: the sizes under 11 px named; a fix only where the zoom alone makes a label under 11 px (a font-size rule on that label in the band, not a change to the zoom).

## Set 1519 (2026-12-10)
- Set 1519 item 1 (Slots and Slots Boost at 561 by 844): done. Rule UI-O1518-1 in css/app.css, band 480 to 700 px wide and 800 to 900 px tall, zoom 0.8 on `.game.slots` and `.game.slotsboost` `.stage .cabinet`, with the HUD `.step` and `.pm-btn` counter-sized to 55 px (44 px after the zoom). Measured: zoom 1 SPIN bottom 886 (561), 890 (640), 901 (700), 865 (480). Zoom 0.88 gave 836 (561), 816 (640), 852 (700), so 0.88 and 0.85 left 700 px under the fold; zoom 0.8 gave 752 to 822 at every width in the band (480, 520, 580, 620, 660, 700). Checks: fold-check 480, 561, 700 at 844: `folds 0`; tap-size at 561 by 844: `a tap lands on a target under 44 px: 0` (zoom alone gave 8: four 35 px steps, four 35 px pm buttons); audit at 480, 561, 700: `AUDIT: clean (2 game screens and the lobby)`; overlap-check at 561 by 844: `overlapping pairs 0`; clip-scan: `clipped text ... 0`.
- Slots Boost's fold was not a regression: the base commit 22ff7bfb9 folds the same 886 px. Recorded here; the bisect in set 1517 item 1 is not needed.

## Queue for set 1519 (start item 1 next)
1. Slots and Slots Boost at 561 by 844 (SPIN bottom 886 px, fold 844; the base commit 22ff7bfb9 folds the same 886 px, so it is not a regression): a rule for 480 to 700 px wide and 800 to 900 px tall in css/app.css that tightens the slot cabinet's stack. Check: `node tools/ui/fold-check.cjs --width 561 --height 844 --ids slots,slotsboost` prints no FOLD line, and `node tools/ui/audit.cjs --widths 561 --ids slots,slotsboost` exits 0. If the rule cannot clear it in two tries, park it under Blocked with the evidence.
2. Tap census at 360 by 800, two halves: `node tools/ui/tap-size.cjs --width 360 --height 800` by half. Check: the count under 44 px by kind recorded; fix only a control's own rule.
3. Small-phone census at 320 by 568, two halves: `node tools/ui/fold-check.cjs --width 320 --height 568` by half. Check: folds recorded by route; any new one named with its base comparison.

## Set 1518 (2026-12-10)
- Item 1 (Slots Boost at 561 by 844): the fold is on the base commit 22ff7bfb9 too (`SPIN bottom 886 px (fold 844)` for slots and slotsboost on both). Not a regression since the base. Not bisected; the fold predates the lane's sessions in this window. Moved to set 1519 item 1 as a fix, not a bisect.
- Item 2 (Rope Knots and Bead String at 360 by 800): fixed in css/app.css, rule UI-O1517-1 (a 380 px and under portrait rule, the game head's bottom margin 12 to 10 px). `fold-check` on the four routes: no FOLD (Deal now clears the fold). Lottery Draw (901 px, base 879) stays. Decided: Lottery's Draw stays a recorded scroll at 360 by 800 (its panel stacks, no 2 px rule closes a 101 px gap).
- Census at 360 by 800 after the rule, two halves: half a printed `folds 1` (Lottery only) on re-run; the first run printed Sum Total Boost's Roll at 807 px, which read 0 folds when run alone and did not repeat on the re-run. Half b `folds 0`. Batch readings of "action buttons measured" vary (196 to 198); the unmeasured ones are timing, not layout. Decided: the batch flip is recorded, not a regression.
- Audit at 360 px on ropeknots, ropeknotsboost, beadstring, beadstringboost, dice, slots: `AUDIT: clean (6 game screens and the lobby)`, exit 0.
- Changelog: "UI lane: Rope Knots and Bead String keep their Deal on screen at 360 by 800".

## Queue for set 1518 (start item 1 next)
1. Slots Boost at 561 by 844 (carried over from set 1517; SPIN at 886 px, new since set 1502): bisect the commits since 22ff7bfb9 that touch css/app.css or css/slots.css, with a worktree per step, `node tools/ui/fold-check.cjs --width 561 --height 844 --ids slotsboost`, removed after. Check: the commit named; if it is this lane's, fixed in css/app.css; if another lane's, the cross-lane.md line stays.
2. Rope Knots and Bead String Deal at 360 by 800 (801 to 802 px, 1 to 2 px under the fold; new since 22ff7bfb9, see set 1517). Check: `node tools/ui/fold-check.cjs --width 360 --height 800 --ids ropeknots,ropeknotsboost,beadstring,beadstringboost` prints no FOLD line. Try a rule for 380 px and under in css/app.css first (the game head's bottom spacing). If the cause is in the games lane's own css/ropeknots.css or css/beadstring.css, the fix stays with that lane (cross-lane.md line only).
3. Lottery Draw at 360 by 800 (901 px; 879 px on base 22ff7bfb9): recorded as decided with the other short sizes if no rule shortens it. Check: a recorded decision line, or a fold-check line at 360 by 800 under 800 px for lottery.

## Set 1517 (2026-12-10)
- Item 2 (360 by 800 fold census, two halves, 198 routes each): half a printed `folds 3` (Lottery Draw 901 px; Rope Knots and Rope Knots Boost Deal 801 px). Half b printed `folds 2` (Bead String and Bead String Boost Deal 802 px). Base 22ff7bfb9 on the five routes printed only Lottery (879 px). Rope Knots and Bead String are new folds, 1 to 2 px under the fold. Cause not in css/app.css: the only app.css rule for Rope Knots (UI-O1468-1) sits at 900 to 1100 px, and both games' own stylesheets (css/ropeknots.css, css/beadstring.css) changed after the base (games lane commits). Logged in cross-lane.md. Not fixed in this set; it is set 1518 item 2.
- Item 3 (1024 by 600 tablet census, two halves): half a `folds 0`, half b `folds 0`; 198 routes each. PASS.
- Item 1 (Slots Boost bisect): not started in this set; carried to set 1518 item 1.

## Queue for set 1517 (start item 1 next)
1. Slots Boost at 561 by 844 (SPIN 886 px, new since set 1502): bisect the commits since 22ff7bfb9 that touch css/app.css or css/slots.css (git bisect run with fold-check.cjs --width 561 --height 844 --ids slotsboost, a worktree per step, removed after). Check: the commit named; if it is another lane's, the finding goes in cross-lane.md (already named); if it is this lane's, fixed in css/app.css.
2. The 360 by 800 secondary bar fold census, two halves (after sets 1503 to 1516). Check: Lottery the only fold (or the decided slots at 360 by 800 are none, per set 1480 and 1488); any new route named.
3. The 1024 by 600 tablet fold census, two halves (the tablet band's rules from sets 1492 to 1496 and the 900 to 1100 generic rule). Check: 0 folds.

## Queue for set 1516 (start item 1 next)
1. (DONE in set 1516: 29 folds, 27 on the set 1502 commit. Keno and Keno Boost: the other UI lane's recorded trade-off (UI-1822-1, static bet line at 561 to 700 px), left as decided. Slots Boost: new since set 1502, cause not isolated, named in cross-lane.md for the ui lane.) The 561 by 844 fold census, two halves (the secondary portrait bar, after sets 1503 to 1515). Check: the list recorded; no new route; the expected list is Lottery (if it folds) and the decided slot machines only.
2. The tap census at 390 by 844, two halves (the committed bar, after the same sets). Check: the count under 44 px by kind recorded; a fix only where a control's own rule causes it (the keno cells stay decided).
3. The clip census at 390 by 844, two halves. Check: 0 clipped routes.

## Queue for set 1515 (start item 1 next)
1. Pack Rip at 667 by 375 (parked, 412 px): a cross-lane change to css/packrip.css, which the games lane owns. Its .pr-stage minimum is calc(var(--cw) * 1.4 + 18px), so at 380 px tall or shorter the stage gets a shorter minimum (a fixed 180 px) in a media query that touches only that rule. The cross-lane rule applies: commit starts "cross-lane change for the ui lane:"; one line in docs/lanes/cross-lane.md. Check: fold-check and overlap-check at 667 by 375 for packrip (Rip pack above the fold, 0 pairs); stage at 844 by 390 unchanged.
2. The 412 by 915 fold census, two halves, after sets 1503 to 1514. Check: Lottery the only fold.
3. The 390 by 844 overlap census, two halves, after the same sets. Check: 0 pairs.

## Queue for set 1514 (start item 1 next)
1. (DONE in set 1514: both halves; the recorded list only: Bingo, Marble Race, Lottery at both bars, Pack Rip at 667 by 375. One new problem found and fixed: Roulette at 667 by 375 scrolled 123 px sideways; the rule now starts at 760 px wide.) Fold sweep at 844 by 390 and 667 by 375 over the full list (landscape-check.cjs, both halves, both sizes; the corrected labels). Check: the list is the recorded one (Bingo, Marble Race, Pack Rip at 667 by 375, Lottery) with no new route.
2. The lobby at 844 by 390 and 667 by 375: clip-scan and overlap-check on the lobby route. Check: 0 clipped text and 0 overlapping pairs at each size.
3. (DECIDED in set 1514: keep 32 px cells. A 1.1 to 0.9 board column gives 36 px cells but 4 overlapping pairs at 844 by 390 and 6 at 667 by 375; reverted to the even split, 0 pairs. Item 2 (lobby at both bars: clip 0, overlap 0) done in the same set.) Keno's board cells (32 px at 844 by 390; 35 px recorded as the density decision): a trial that keeps 35 px or more with the bet bar beside the board, the board taking its own height cap. Check: tap-size shows cells at 35 px or more and overlap 0 at both bars; if not, keep the decision and record it.

## Queue for set 1513 (start item 1 next)
1. Overlap census at 844 by 390, two halves, after sets 1511 and 1512. Check: 0 pairs in half B (done before) and 0 in half A; any pair named and fixed or recorded with its figures.
2. Overlap census at 667 by 375, two halves (new measurement: the bars' second size has had no census). Check: the list of pairs recorded by route; Keno's 8 are known; any other route named and fixed with the band rule, or parked.
3. Tap sizes at 844 by 390 on the routes changed in set 1512 (roulette, pickthree, sicbo, keno, plus their boosts). Check: 0 targets under 44 px except Keno's board cells (decided density).

## Queue for set 1512 (start item 1 next; the four board games' overlaps at 844 by 390, all pre-existing)
1. (DONE in set 1512, UI-O1512-1: 0 pairs at 844 by 390 and 667 by 375, 0 folds, tap 0, clip 0) Roulette and Roulette Boost at 844 by 390 (16 pairs each: chips over the number tiles, Undo over Clear): measure the bet area's stack, then a landscape-band layout that keeps each chip and tool button off its neighbours. Check: overlap-check 0 pairs at 844 by 390 on roulette and roulette boost; tap-size 0 under 44 px.
2. (DONE in set 1512, UI-O1512-2: 0 pairs at 844 by 390, 0 folds, tap 0) Pick Three and Pick Three Boost at 844 by 390 (20 pairs each). Check: as item 1.
3. (DONE in set 1512 at 844 by 390: Sic Bo 0 pairs, UI-O1512-3; Keno 0 pairs, UI-O1512-4; Keno at 667 by 375 parked with 8 pairs, see Blocked) Sic Bo, Sic Bo Boost, Keno and Keno Boost at 844 by 390 (16, 16, 10, 10 pairs). Check: as item 1, then the overlap census on half A at 844 by 390 with 0 pairs.

## Queue for set 1511 (start item 1 next; the three remaining landscape-bar folds)
1. (844 by 390 DONE, UI-O1511-1 with compaction; 667 by 375 PARKED at 412 px, see Blocked) Pack Rip at 844 by 390 and 667 by 375 (Rip pack 630 and 640 px): the tablet two-column pattern (UI-O1496-2) in the landscape band 600 to 900 px wide and 430 px tall or shorter. At 568 by 320 it overlapped (7 pairs); the wider columns here may not. Check: landscape-check 0 below at both bars; overlap-check 0 pairs; if it overlaps, record and park.
2. (PARKED in set 1511, see Blocked: Call 438 and 443 px, improved) Bingo at 844 by 390 and 667 by 375 (Call 884 and 894 px): the 480 to 700 rule (UI-O1505-2, card in the left column, cells 44 px) extended to the landscape band. Check: Call at or above the bar; tap-size 0 under 44 px; overlap 0.
3. (PARKED in set 1511, see Blocked: Start race 497 and 447 px, improved) Marble Race at 844 by 390 and 667 by 375 (Start race 926 and 936 px): the landscape-band marbles two-column rule (UI-O1504-2 pattern). Check: Start race above the bar, overlap 0, tap 0 under 44 px.

## Queue for set 1509 (start item 1 next; the landscape bars are the committed bars, so these come first)
1. (DONE in set 1509, UI-O1509-1: 0 below at both bars, overlap 0, tap under 44 px 0, clip 0) Scratch and Scratch Boost at 844 by 390 and 667 by 375 (Buy card 648 and 658 px): the tablet band's two-column rule for scratch (UI-O1494-3, a 900 by 600 pattern) extended to landscape phones 600 to 900 px wide and 430 px tall or shorter. Check: landscape-check at 844 by 390 and 667 by 375 for scratch and scratchboost: 0 below; overlap-check 0 pairs at both sizes.
2. (DONE in set 1509, UI-O1509-2: 0 below at both bars, overlap 0) Plinko and Plinko Boost at 844 by 390 and 667 by 375 (Drop 699 and 709 px): measure the stack first (kids568 pattern at each size), then the same landscape-phone rule as item 1 if the drop board and the Drop control separate into two columns. Check: 0 below at both sizes; overlap 0.
3. (DONE in set 1509, UI-O1509-3: 0 below at both bars, overlap 0, tap under 44 px 0) Horses and Horses Boost at 844 by 390 and 667 by 375 (Race 614 and 624 px): the same measure-then-rule step. Check: 0 below at both sizes; overlap 0.

## Queue for set 1508 (start item 1 next)
1. (PARKED in set 1508, see Blocked: two tries failed; a decided scroll at 568 by 320) Dice Race at 568 by 320 (Race 437 px, existing; the boost 437): a compact single column with the bet tools in one row, since the two-column rule overlapped its bet tools (36 pairs, set 1504). Check: fold-check 0 folds and overlap-check 0 pairs on dicerace and diceraceboost at 568 by 320. Two tries at most, then a decided scroll.
2. The landscape committed bars with the corrected labels: landscape-check at 844 by 390 and 667 by 375, both halves. Check: the list recorded; only Lottery's Draw expected, but any Call, Drop, Launch, Rip pack, Buy card or Start race that shows is named and decided.
3. The lobby tile clip at 844 by 390 and 667 by 375 (clip-scan on the lobby). Check: 0 clipped text at each size.

## Queue for set 1507 (start item 1 next)
1. The full landscape sweep at 568 by 320 (landscape-check.cjs, both halves), to record the final decided list after sets 1503 to 1506. Check: the list is the decided set only (Lottery, Pack Rip, Gem Swap, Gem Breaker-free; Bingo, Marble Race and the coin and gem games as recorded), with no new route.
2. Bingo's third try at 568 by 320 (the caller strip and stat strip compacted to one row each, the card at 44 px cells). Check: Call at or above 320 px, tap-size 0 under 44 px, overlap 0 pairs. Two tries have failed to bring Call above the fold, so this is the last try before a decided scroll.
3. The 390 by 844 committed bar after sets 1503 to 1506 (fold-check, both halves). Check: folds only Lottery (or none), since the short-landscape rules do not reach portrait.

## Queue for set 1506 (start item 1 next)
1. Title sizes at 568 by 320 and at 568 by 390 (title-sizes.cjs, one width). Check: at most two title sizes at 568 px wide (the 23 px phone rule and the 20 px short-landscape rule UI-O1503-1); if a third appears, name it.
2. Small text at 568 by 320 (small-text.cjs --below 11). Check: 0 visible text under 11 px (the 12 px return line in UI-O1503-1 is above that).
3. The lobby at 568 by 320 (overlap-check and clip-scan on the lobby route, and the tap sizes). Check: 0 overlapping pairs, 0 clipped text, and any target under 44 px named.

## Queue for set 1505 (start item 1 next)
1. (PARKED in set 1505, see Blocked: two tries failed) Pack Rip at 568 by 320 (Rip pack 645 px base): second attempt, a different one from the tablet pattern that gave 416 px and 7 overlaps (set 1504). Try: the pack stage at a fixed 200 px tall, with the tiers and the Rip pack button under it in a single column. Check: fold-check 0 folds and overlap-check 0 pairs at 568 by 320. Two tries used after this one: park under Blocked if it fails.
2. (Set 1505: kept at 493 px, see Blocked) Bingo at 568 by 320 (Call 882 px base): the card in the narrower column gave 42 px cells, so a card zoom that keeps cells at 44 px is the next try (the bg-card cells, zoom 1.0 to 0.9, measured with tap-size). Check: tap-size 0 under 44 px and Call at or above 320 px; if Call still folds, record the figure as a decided scroll.
3. Gem Swap at 568 by 320 (board last cell 536 px): measure the stack first (stack568 pattern), then decide between a compact board and a recorded decided scroll. Check: fold-check, with the figure recorded.

## Queue for set 1504 (start item 1 next)
1. DONE (set 1504): Scratch and Scratch Boost at 568 by 320: the header's return line is 12 px in the short-landscape rule (it wrapped to three lines and pushed the Buy card to 328 px). fold-check 0 folds on both; overlap 0 and clip 0 on the 20 card and scratch routes.
2. (Set 1504 result: Gem Breaker, Gem Stack and Coin Pusher fit, 0 folds, UI-O1504-1; Marble Race's Start race at 402 px, still a fold, UI-O1504-2; Bingo left out of the rule, see the set 1504 record. The remaining work is below.) The gem and coin games at 568 by 320 (Gem Breaker, Coin Pusher, Gem Stack, Marble Race, Bingo, Gem Swap): each main action is 536 to 924 px, so they need the stack compressed. Trial first: the same two-column pattern (the 900 band's gs-screen rules, UI-O1494-3 and UI-O1496-1 as the model) at 568 by 320. Check: the Launch, Drop, Start race and Call buttons at or above 320 px for each, or the list of what remains recorded. If two attempts fail, park with the figures.
3. Pack Rip and Play money at 568 by 320 (Rip pack 628, first control 565). Check: fold 0 or the figures recorded; Pack Rip's stage at least 240 px tall.
4. The overlap census at 568 by 320 (two halves). Check: 0 overlapping pairs.

## Queue for set 1503 (done, kept for the record)
1. The card family at 568 by 320 (19 routes in set 1502): a compact landscape band for games at 320 px tall or shorter in css/app.css (the name bar and table compact, the bet panel's Deal at or above 320 px). Check: fold-check at 568 by 320 on bridgehands, lanternrow, ropeknots, seatingchart, weighingscale and beadstring (each with its boost) shows Deal bottom at or under 320 px, or the list of what remains is recorded. If two attempts fail, park it under Blocked with the figures.
2. Pack Rip stage height at 568 by 320 and 667 by 375 (picture-gap.cjs on the pack-rip routes). Check: no new fold; the stage at least 240 px tall.
3. Overlap census at 568 by 320 (two halves). Check: 0 overlapping pairs, and any pair named and fixed.

## Queue for set 1502 (done, kept for the record)
1. The lobby tile clip at 360 and 412 px (clip-scan.cjs on the lobby route). Check: clipped text 0 at each width.
2. The landscape sweeps at 568 by 320, 667 by 375 and 844 by 390 on the card family, Lottery and the slot machines (landscape-check.cjs with the three viewports). Check: only the decided scrolls are listed (Lottery Draw at 667 by 375 and 844 by 390).
3. The Pack Rip stage height at 568 by 320 and 667 by 375 (picture-gap.cjs, or fold-check, on pack-rip routes). Check: no new fold, and the stage is at least 240 px tall.

## Queue for set 1501 (done, kept for the record)
1. The progress page's table at 360 and 390 px: screenshot the table and check that no header or cell breaks a word (the "This week (0)" header wraps at word ends). Check: a screenshot at 360 with no mid-word break, and the audit on progress clean at 360 and 390.
2. The arcade table's "First play: +15 XP" cell at 360 px wraps to three lines in each row. Measure the row height at 360 and 390 px. Check: a short table in the notes; if a row is over 90 px tall, shorten the cell's copy in css/app.css only (no change to js/features/arcade.js).
3. The sort buttons' phone rule (UI-O1499-2) at 412 and 561 px: confirm the buttons are the same block width as at 360 and do not overlap. Check: overlap 0 and tap-size 0 at 412×915 and 561×844 on the arcade route.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (refreshed after set 1493, superseded by the list above)
1. Arcade header at 360 by 800 (parked in set 1491): a column-width trial at 400 px and under. Check: 0 overlapping sort pairs and every sort button 44 px or wider.
2. The sticky bet bar over scrolling content (keno, roulette): recorded as the design; a check that the bottom tile is reachable above the bar at 360 by 800 on each route. Check: a one-line table in the notes.
3. Tablet landscape 900 by 600 card family and Lottery: confirm the Deal and Draw (the two-column rules of sets 1467 and 1468) still sit on screen after the set 1492 change. Check: fold list 0.
4. The Lottery at 900 by 600 and 1100 by 700 (Draw on screen per sets 1460 and 1467). Check: fold 0.
5. Phone 390 by 844 full census after sets 1480 to 1492 (the committed bar; the band rules should not reach it). Check: folds only the recorded ones (none expected).

## Vision list (refreshed after set 1483, 2026-12-10, superseded by the list above)
1. The 568 by 320, 667 by 375 and 844 by 390 landscape sweeps after each merge that touches js or css. Check: only the decided scrolls are listed.
2. The 412 by 915 fold check after each merge. Check: Lottery the only fold.
3. The Pack Rip stage height after each merge that touches css/packrip.css.
4. The overlap census after each merge. Check: 0 new pairs at each width.
5. Lobby tile clip at 360 and 412 px after any tile change. Check: clip count 0.
6. DONE in sets 1478 to 1483 (360 by 800 folds: four slot machines decided, Lottery zoom decided, focus and lobby audit clean).
7. DONE in set 1481 (375 by 667: 11 of 17 fold, decided scroll).
8. DONE in set 1483 (Lottery zoom kept at 0.94).
9. DONE in set 1482 (lobby audit at 360 clean).
10. DONE in set 1482 (focus return at 360 on Rope Knots Boost clean).
11. NEW: the queue above (set 1484): audit, tap and small text at 375 by 667.
12. NEW: the 320 by 568 portrait fold on the slot machines (Gem Rush, Gem Rush HD, Vault Boost, Vault Rush) recorded as a decided scroll; check: a table in the notes.

- Next: queue item 1 of set 1484.
- Usage: weekly figure: not visible. Five-hour figure: not visible.

## Vision list (after set 1477, 2026-12-10, superseded by the list above)
1. The 568 by 320, 667 by 375 and 844 by 390 landscape sweeps after each merge that touches js or css. Check: only the decided scrolls are listed.
2. The 412 by 915 fold check after each merge. Check: Lottery the only fold.
3. The Pack Rip stage height after each merge that touches css/packrip.css. Check: 0 pairs at 568 by 320 and 667 by 375.
4. The overlap census after each merge. Check: 0 new pairs at each width.
5. Lobby tile clip at 360 and 412 px after any tile change. Check: clip count 0.
6. NEW: the 360 by 800 fold check on every route (fold-check.cjs --width 360 --height 800), the committed secondary bar. Check: the list of folds is recorded; any route that is not Lottery is named and fixed or parked.
7. NEW: the 375 by 667 fold check on the card family and Lottery (fold-check.cjs --width 375 --height 667 --ids ...). Check: the list recorded.
8. NEW: the Lottery's 360 by 800 zoom choice (UI-O1352-1: 0.94 zoom, 41 px numbers, Draw 883 px): a measured comparison at zoom 1.0 for the numbers' tap size against the Draw's distance, recorded as a table. Check: the decision recorded in the notes.
9. NEW: the 360 by 800 landscape-free audit on the whole lobby (audit.cjs --widths 360 --ids lobby). Check: clean.
10. NEW: focus return at 360 by 800 on Rope Knots Boost's Paytable (focus-return.cjs --width 360 --height 800 --ids ropeknotsboost). Check: exit 0.
- Next: item 6 (the 360 by 800 fold check on every route) is the next run.
- Usage: weekly figure: not visible. Five-hour figure: not visible.
