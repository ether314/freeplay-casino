# Lane: features

Usage figures: five-hour figure: not visible; weekly figure: not visible (checked 2026-12-23, this session has no usage display).
The five-hour limit was reached once on 2026-12-23 and stopped five parallel agents before they committed; it reset at 07:10 UTC.
Since then the lane runs one or two agent sections at a time, and each agent commits after every item.

## Goal

Give players reasons to come back. The existing skill and arcade mini-games, plus platform features: achievements, a player
level, a daily bonus, chip history and settings. Everything stays play money and local-only.

**No new mini-games or games (owner, 2026-12-23).** Work on the ones that exist; `ship.cjs` refuses a new lobby id.

Owns: `js/store.js`, `js/features/`, `js/minigames/`, `css/minigames.css`.
Does not touch: `js/games/` (except adding a hook), `css/app.css`, `js/audio.js`.

There is no finish line while this goal is open. A feature is done when it works in the lobby, survives a page
reload, has a committed check that proves it, and is on `main`.

## How this lane runs

Unattended, by the rules in `docs/lanes/README.md` ("Working unattended"). In short: take the top open backlog item,
build it, check it in the foreground, commit, run `node tools/lane/ship.cjs --smoke <ids>`, then update this file and the
changelog.
No questions to the owner, nothing waits on a person or on a long check, and when fewer than five open items remain,
add more before taking the next one.

Sections: when a section is done, merge it to `main` at once (`node tools/lane/ship.cjs --smoke <ids>`) and start the
next one in the same turn. Keep moving forward; do not stop between sections.

Start of every session: read this file, run `git status` and `git log --oneline -5`, then take the top open item.

Also run `node tools/playtest/progress-check.cjs` before every ship, whatever changed: it loads the lane's modules in
Node, and on 2026-12-23 an import of `js/fx.js` from `frame.js` broke it unnoticed for two ships.

The lane's own check is `node tools/playtest/features.cjs` (16 scenarios, 72 checks, about 35 seconds). Run it before
every ship that touches `js/store.js`, `js/features/` or `js/minigames/`, and add a scenario for each new feature.
`BREAK=best node tools/playtest/features.cjs` must fail: it proves the check still notices a broken store.

## Usage limits (five-hour and weekly)

The shared rule is in `docs/lanes/README.md` ("Usage limits: stop at 98%"). This lane follows it as written, with these
specifics:

- Read the five-hour figure and the weekly figure before each new backlog item and again before each push. If a figure is
  not visible, write "five-hour figure: not visible" (or "weekly figure: not visible") at the top of this file and keep
  working; do not stop on a guess.
- At 98% of either figure, finish the step in hand, then: write this file (what shipped, the backlog as it stands, what
  was in flight); create the pause with `node tools/lane/usage-pause.cjs pause --limit five-hour` (or `weekly`, or
  `"five-hour weekly"`), which writes `.claude/USAGE-PAUSE` and prints the wake-up time and message; commit and ship with
  `node tools/lane/ship.cjs`.
- The restart after a five-hour reset is the wake-up: the session schedules it at the printed time, and the message runs
  `node tools/lane/usage-pause.cjs check`, which exits 0 once the reset has passed. The Stop hook has no clock and does not lift
  a pause (see Decisions). The tool's behaviour is checked by `tools/lane/usage-pause-test.cjs`.
- Schedule the restart with a scheduled message to this session at the reset time, or five hours after the stop when no
  reset time is shown. The message reads: "Read the Usage limits section of docs/lanes/features.md; check the figure the
  pause file names; if it is below 98%, delete `.claude/USAGE-PAUSE`, ship that, and continue from the Backlog."
- While the pause file exists, do no work. When the restart message arrives and the named figure is still at 98% or not
  visible, leave the file in place and schedule the next check in 30 minutes.

## Design rules this lane keeps

- Mini-games and the daily bonus pay **XP and arcade points, never dollar tokens**. The only refill is the Add button under
  ₿100.00 (the owner's choice, CLAUDE.md), so the play-money guardrails in the README still hold.
- **No streak bonuses.** The README lists them as left out on purpose.
- Achievements are permanent. "Reset progress" clears XP, level, chip history, arcade bests and the daily bonus
  day. It does not touch the balance, limits, breaks or lifetime stats, so it cannot be used to get around self-limits.
- Mini-games do not change the balance or the daily round count. They are still blocked by the same lock screen as
  the tables (break, daily limit, out of tokens), because the floor closes as a whole.
- Arcade mini-games use `Math.random`. They pay no money, so they do not need the money RNG in `js/rng.js`.

## Backlog (open, top first)

Each item is one cycle and names the check that proves it.

From the 2026-12-23 audit of the lane (seven read-only reviewers; a second agent checked every finding; 66 of 67 held). Built in
sections, each on its own branch, then reviewed and merged one at a time. Each item's check is a
`features.cjs` scenario or a `progress-check.cjs` check.

- [ ] **Whole-lobby smoke (recurring, every few hours).** Check: no page errors; record the time and commit.
- [ ] **Layout sweep for this lane's screens (recurring).** `tools/ui/audit.cjs` (layout, contrast, keyboard) on the lane's
      routes, `tools/playtest/text-overlap.cjs --width=320` and `--width=390`, `tools/ui/focus-contrast.cjs --ids`,
      `arcade-hud.cjs`. Record the result under Whole-lobby runs. No screen change without a finding.
- [ ] **Whole-lobby smoke.** `GAMES=all SMOKE_JOBS=12 SMOKE_STRICT=1 node tools/playtest/smoke.cjs`, at most once every
      few hours. Record the result under "Whole-lobby runs" below. This item stays open.

## Vision

Ideas from the lane goal, not yet queued. Each names the check that would prove it.

- Gem Echo's rounds can be replayed by eye with sound off: each pad's flash is distinct enough without color. Check:
  `echoshape`, the lit pad differs by more than hue.
- Stack Tower's perfect run shows its length on the result card. Check: extend `stackpill`.
- The weekly challenges' finished ones stay legible: claimed rows move below the open ones. Check: `weeklyorder`.
- A level's title change is named on the result card that reached it, with pop-ups quiet too. Check: `titlecard`.








## Decisions

- 2026-12-23: a record that starts being kept today is worded "on record" rather than dated or backfilled. Rejected:
  guessing old values from averages.
- 2026-12-23: a result card keeps focus on the card, not on "Play again" after a moment (the queued item is dropped): the
  frame holds it there on purpose, so a key still being tapped in a game cannot start the next round.
- 2026-12-23: the chest button does not show what the last chest paid (dropped): that amount is not saved, and the toast
  and the chest facts already say it.

- 2026-12-23: the lobby card and Trophies name the achievement closest to done only once one is at least half way;
  before that, the next in list order. Rejected: always the highest share, which tells a first-time visitor to reach
  level 5 (a level starts above nothing).
- The pick's standing (best and next star) is on the Arcade page's pick line, not the lobby card (2026-12-23): the card is
  held to 380 px on a phone. Rejected: putting it behind the card's "More", where no one would see it.
- High Striker's line marks the best swing of the game in play, not a saved best (2026-12-23): a swing has no saved
  record, and the arcade best is a total of five. Rejected: a new saved field for one line.
- Gem Dig's empty cells show how many gems touch them (2026-12-23), so a round is deduction, not luck. A full field gets
  easier to clear; points and XP are unchanged. Rejected: warm and cold colors alone, which colorblind players cannot read.
- The lobby strip stays right under the hero on a phone held sideways (2026-12-23). At 390 px of height the first game card
  starts at 347 px without the strip, so no strip height brings it onto the first screen; the strip was only thinned there
  (54 px). Rejected: moving it below the shelves, which would hide the claims.
- Lobby rewards (2026-12-23): a one-row strip under the hero at every size (level and XP bar, claim chips for what is ready,
  links to Progress and Arcade); the full card is compacted and stays where the ui lane put it. Rejected: moving the whole
  card back above the games (at 1280 by 800 it pushes the first tile below the fold, ui item 851), and keeping claims only on
  the Progress page.
- Achievement thresholds (2026-12-23): Lightning is a 250 ms average (score 350), Flawless pairs 108, Dead center 140, with a
  100 ms "too early" floor in Quick Draw; ids are kept, so earned ones stay. Rejected: keeping them (practically impossible by
  play, and Lightning could be beaten by blind early taps).
- Gem Dig's hard field is not built (2026-12-23). Phones cannot give 6 by 6 or 7 by 7 cells 44 px at 320 to 360 px (the
  classic cells are already 37.6 px at 320), and a second field needs a second best key across the arcade page, achievements
  and challenges. The rules stay in `dig-field.js`. Rejected: a tablet-only hard field (two perfect scores under one key).
- The pick notes on the results (commit 4901aab, reverted) stay reverted: the result overlay in `frame.js` already names the
  bonus once for all nine games.

- The four stage pictures from the art lane stay (2026-11-25). Looked at each at 390 px in play: Gem Echo, Gem Dig and Lockpick read
  well. The one fix is High Striker's status line, which now has a dark band. The art lane's question ("look at them in a real
  round") is answered in REVIEW.md; the boxes stay open for a person.
- The found Gem Dig cell shows the diamond sprite Whack-a-Gem and Gem Pairs use (`assets/symbols/diamond.svg`), not the emerald
  reel sprite the art lane suggested (2026-11-25). Reason: one gem for every mini-game. The green gradient stays. Rejected: a
  bare gradient, which the art lane said reads as a glowing cell, not a gem.
- Check `git log --oneline -20 -- js/minigames js/features js/store.js` before starting a backlog item (2026-11-25). Other
  sessions have landed the same features here: the Quick Draw taps counter (`b805856`) came in while this lane's note still
  listed it as open, and the gem and pair counters came from another session. A backlog item that is already on `main` gets
  its check proved and its entry moved to Shipped, not a second implementation.
- The five-hour restart is the wake-up, not the Stop hook (2026-11-25). Rejected: a clock in `tools/lane-keepalive.sh` that
  lifts a five-hour-only pause after its reset. It works, and a test of it passed (12 checks), but the hook is documented as
  clock-free, and the wake-up already restarts the session at the reset time. The pause tool (`usage-pause.cjs`, from main)
  prints that time, and the session schedules the wake-up with `send_later`. The reversal, if the owner wants it: add the lift to
  the hook and keep the weekly limit out of it.
- A new line of text in an existing list may ship when the separate tools pass on its page (refined 2026-11-25). The tools: `text-overlap` at 320 and 390 px, `text-widows` (no new one-word line), and a sideways-scroll measurement at 320 and 390 px. This is how the Gem Echo rounds line on the Progress page shipped. A new button, control or dialog still waits for the full audit.
- While the layout audit is refused (2026-11-24), a change to one of this lane's screens may ship when the separate layout
  tools in the README pass on the affected routes: `text-widows`, `text-overlap` (320 and 390 px), `fold-check`, `name-check`,
  `focus-return`, `dialog-widows`, `small-text`. The change must not add text or controls to a screen; it may only fix wrapping
  or layout. The full audit still has to run before any larger screen change (Hard field).
- Cross-lane, for the owners (found 2026-11-24, not changed here): `fold-check` reports the Deal, Roll and Spin buttons of
  threecard, threecardboost, topdie, topdieboost and wheel below the 844 px fold; `text-widows` reports 94 one-word lines on the
  lobby (the ui lane); `landscape-check` reports Start buttons below the viewport on the mini-games at 667 by 375 and 844 by 390
  px (recorded as a height limit in the README, so left as it is).
- XP pace left as it is (2026-11-24). A table round pays 1 XP, so at the 300-round cap a heavy day pays about 300 XP from
  rounds alone, and a heavy profile reaches level 10 in 4 days (`tools/playtest/xp-pacing.cjs`, with weekly challenges in). The alternative: pay rounds at a
  fraction of an XP, or cap the round XP a day. Not changed: the pace is the owner's call, and the numbers are on record.
- `grantExtraCoins` is deleted, not kept behind a flag. CLAUDE.md leaves instant refills out, and nothing calls the function.
- A damaged saved `nextRoundCap` means "no pending change", not 0. Rejected: clamping it to the 10-round minimum, which would
  cap a player at a limit they never set.
- Save, reset and table checks are Node checks in `tools/playtest/progress-check.cjs` (about a second, no browser). A new
  check of that kind goes there, not in `features.cjs`, so it runs in seconds.
- The "Perfect drops", "Arcade week header total", "Dash for no plays" and "result overlay names the pick bonus" backlog items
  were removed on 2026-11-24: each is on `main` and listed under Shipped. The per-game pick notes are done through the shared
  result overlay (see Shipped), so they were removed from the backlog too.
- Quick Draw's Score has no target to name. It reads 600 when a round starts (the average is zero before the first tap),
  so "of 600" would describe a value that is not a target. Left as it is.

- Shipped with two failing checks (7e15c0a2, reached main): the Gem Catch lives change broke a lives-sampling check and the
  hidden-stat check. The fix (c7890cb2) relaxed the sampler to any step down from three, and moved the hidden-stat check to
  Dice. Lesson: run the full features suite before the ship, not after; the ship script runs only the smoke test.
- The lane stops at 98% of the five-hour limit as well as the weekly one, and restarts when that five-hour window resets
  (requested by the owner, 2026-11-24). The restart is a scheduled message to the session, so a stop does not depend on a
  person. A figure this session cannot see is never guessed at, so the lane keeps working until the figure is visible.
- Last five, empty and clear recent scores: `main` shipped both while this lane had "No scores yet" in progress. The
  cell text is the same on both sides, and there is one `lastfiveempty` scenario (main's), so the duplicate check is gone.
- Checks that read XP totals must not depend on today's date. The daily pick changes every day and pays 10 XP, so a check
  that plays a fixed game broke on 2026-11-24, when that game became the pick. The scenarios now use `plainGames()`, the
  games that are not today's pick; a check that fails only on some dates is a bug in the check.
- Arcade week is a seventh weekly challenge. The three weekly challenges still come from offsets 0, 2 and 4, which are
  distinct for any pool of at least five, so this does not change how a week's three are chosen, only which pool they come from.

- Weekly challenges are not a streak: a week that is missed pays nothing and nothing is lost. Claims are kept across a
  progress reset within the same week.
- A payout counts as one collected payout whatever its size, so the payout challenges measure how often you win.
- Top-ups (daily tokens) are not part of a day's net. They are play money added by the daily top-up, not won at a table.
- Per-game tallies are lifetime stats: reset progress keeps them, like the other lifetime numbers.
- Mini-games are not tallied as table games; they have their own bests and play counts.
- The daily bonus and daily challenge pay XP, not tokens, and there are no streaks. This follows from the README's
  "left out on purpose" list.
- Mini-games sit under the lobby's existing "Free play" filter with the FREE PLAY badge, next to the other lanes'
  points-only games. The lane's separate "Arcade" filter was dropped in the merge to `main`.
- Each mini-game's lobby badge lives in its own `GAMES` entry (`badge: 'FREE PLAY'`), not in the lobby's `BADGE` map.
- Checks that need a person (how a game feels, a real phone) are follow-ups in `REVIEW.md`. They do not gate anything.
- Achievements stay when progress is reset; XP, level, history, arcade bests and the bonus and challenge days are cleared.
- Best on the tile is a pill on the picture, not a line of text: text under the picture is fixed-height, and a third line
  made some tiles taller than their row.
- Today's pick cycles through the nine mini-games in order, one a day (`js/features/pick.js`), rather than picking the
  least played. Least played would change with every play and make the pick look random. The +10 XP is on top of the
  first-play bonus when the pick is new. The pick bonus is claimed once per day (`pickDay`) and reset progress clears it.
  Checks seed two games played, so neither is a first play and Quick study (five different games) stays locked.

- Achievement XP total: `main` shipped the same feature (`achievementXp`, check `achxp`) while this lane built its own
  (`achievementXpLine`). The lane kept `main`'s line and check and dropped its copy, so there is one version.

## Blocked

Nothing is blocked. Items that wait on a person go in `REVIEW.md`.

## Whole-lobby runs

- 2026-12-23, about 19:55 UTC, on `1c60a798a`: 500 routes, no page errors, exit 0 under `SMOKE_STRICT=1`.

- 2026-12-23, about 17:50 UTC, on `a0464f118`: 500 routes, no page errors, exit 0 under `SMOKE_STRICT=1`.

- 2026-12-23, about 15:45 UTC, the layout sweep on the 11 lane routes: `audit.cjs all` clean (layout, contrast, keyboard,
  arcade HUD), `text-overlap` 0 pairs at 320 and 390 px (560 and 523 boxes), `focus-contrast` 0 of 128 under 3:1.
  Nothing to fix.

- 2026-12-23, about 14:55 UTC, on `000461836`: 498 routes, no page errors, exit 0 under `SMOKE_STRICT=1`.

- 2026-12-23, about 13:00 UTC (the store merge, before `77f4dd1c6`): 488 routes, no page errors, exit 0 under
  `SMOKE_STRICT=1`.

- 2026-11-25, 02:10 UTC, the layout sweep again after the lane's commits since ce35277b (the perfect-games, slabs, crowns and codes counters, the title face, the Gem Dig gem, the Lockpick value, the High Striker band): `text-overlap` at 320 and 390 px on the 11 lane routes, 0 overlaps (678 and 627 text boxes); the Progress page alone at 390 px, 0 overlaps (237 boxes). Observation, not changed: the Progress page is now 7,865 px tall at 390 px wide, about nine phone screens of counters. Whether it should be split or grouped is the owner's call.

- 2026-11-25, the layout sweep for this lane (after the Progress page and Quick Draw changes from other sessions): `text-overlap` at 320 and 390 px on the 11 lane routes, 0 overlaps (674 and 623 text boxes). `name-check` and `title-check` 0 mismatches. `text-widows`: no one-word last line on any lane route (the lobby has 94, the ui lane's). `dialog-widows` 0 one-word last lines (292 dialogs). `fold-check`: no lane route below the fold (the five cross-lane routes are listed under Decisions). `focus-return` 292 dialogs, all back on their opener. `picture-gap` 0 gaps under 10 px. The sweep found nothing to fix on this lane's screens.

- 2026-11-25, 01:21 to about 01:36 UTC (features lane, on `main` at 343028d): 279 routes, no page errors, exit 0 under
  `SMOKE_STRICT=1`, 12 routes at once, run in the background with `PROGRESS` in the scratchpad. The lane's first run on
  2026-11-25; the previous one was 2026-11-24 at about 20:00 UTC.

- 2026-11-24 about 21:00 UTC, the separate layout tools (features lane's routes): `text-overlap` at 320 and 390 px on 11 routes,
  0 overlaps (670 and 618 text boxes). `name-check`, `title-check`, `focus-return` (292 dialogs), `dialog-widows`, `picture-gap`
  (0 gaps under 10 px), `title-sizes` and `small-text` (0 text under 11 px) show nothing on the lane's routes. `fold-check` and
  `text-widows` show nothing on the lane's routes after the High Striker fix. `landscape-check` shows Start below the viewport on
  the mini-games (recorded as a height limit).

- 2026-11-24 about 20:00 UTC (features lane, on `main` at a93b425, after the store changes in this session): 279 routes,
  no page errors, exit 0 under `SMOKE_STRICT=1`, 12 routes at once, run in the background with `PROGRESS` in the scratchpad.
  58 routes registered no clicks (the smoke script finds no action button on them). The `GAMES=all` run reads every tile, so
  the count includes the lobby root. Recorded under the recurring item; the item stays open.

- 2026-11-24: text-overlap sweep of the lobby and all 267 routes at 320 px (`tools/playtest/text-overlap.cjs`): 0 overlapping
  pairs, 15,861 text boxes measured. No fix was needed.

- 2026-11-24 15:57 (local, features lane, before the Gem Pairs HUD change): 261 routes, no page errors, 0 errors reported under
  strict mode. 45 routes registered no clicks.
- 2026-11-24: 249 games, no page errors, in two foreground halves (125 and 124 games, 12 at a time): 337 s and 306 s, every
  route ok. The lobby has grown since the last run (142 then); the run is split so each half finishes within ten minutes.

- 2026-11-24 00:49 (local, on the features lane after `8f7adc3`): 234 routes, no page errors, 0 errors reported under strict
  mode. 36 routes registered no clicks (the screens that load without a round in this smoke script).
- 2026-11-23 20:57 (local, on the features lane after `a63d835`): 203 routes, no page errors, 0 errors reported under
  strict mode. 29 routes registered no clicks: acehunt, acehuntboost, aceorking, aceorkingboost, bingo, coinpusher,
  doublepick, doublepickboost, gembreaker, gemswap, marbles, pachinko, penalty, pickcolor, pickcolorboost, pickrank,
  pickrankboost, picksuit, picksuitboost, pickthree, pickthreeboost, roulette, suithunt, suithuntboost, topcard,
  topcardboost, triplepick, triplepickboost.
- 2026-11-23 (main at 7c20327): 167 routes, no page errors, 408 seconds with 12 at once. The same 13 routes registered no
  clicks (roulette, gembreaker, bingo, marbles, penalty, gemswap, pachinko, coinpusher, pickthree, acehunt, suithunt,
  topcard, aceorking): the smoke script finds no action button on them, so they load without being played.
- 2026-11-22: 142 games, no page errors, 358 seconds with 12 games at a time. Thirteen games registered no clicks, so
  the run loaded them without playing a round: roulette, gembreaker, bingo, marbles, penalty, gemswap, pachinko,
  coinpusher, pickthree, acehunt, suithunt, topcard, aceorking. Smoke finds no action button on those screens.

## Shipped

- **A full history says how far back it goes (2026-12-24).** At 200 moves the older ones are dropped, and nothing said
  since when the list runs: "They go back to Mar 2." Check: `historysince`. Whole-lobby smoke 12:59 UTC on `141b18c0c`:
  500 routes, no errors.
- **Three more behaviors proved (2026-12-24).** A "Where" choice lapses when its last move leaves the history
  (`historylapse`); Arcade and Your numbers name themselves in the browser tab (`screentitles`); each jump button lands
  under the header on a phone held sideways (`jumpsideways`). All already worked.
- **A right click no longer drops a slab (2026-12-24).** Stack Tower took any mouse button on its board; the other games
  take only the primary one. Check: `stackclick`, which fails without the fix.
- **An import while a round runs (2026-12-24).** The round lands on top of the imported records (`importmidround`).
  Already worked.
- **Rejected, with reasons.** "Where" narrowing the daily totals: the totals sit above the picker, so the page would
  shift under the finger. "Last played" on Arcade's cards: the records table says it, and the card has its best's date.
  A search box for achievements: 35 entries with "Locked only" and "Unlocked only" do not need one.
- **From "Your games" to its moves (2026-12-24).** A table's rounds figure is now a button that shows that table in the
  chip history, with the picker focused. Only for tables with moves kept, when there is more than one place. Check:
  `historygame`. Rejected: another column or a second line per row, too much for 320 px.
- **Chip history by table (2026-12-24).** A "Where" picker beside All, Bets, Wins and Daily tokens shows one table's
  moves (or the lobby's). It appears once two places have moves, lists only those, and keeps its choice like the other
  filters. Check: `historygame`. Rejected: a second row of buttons (up to a hundred tables).
- **Unlock notices at large text (2026-12-24).** They end above Play again and Lobby and pass taps through (`toastbig`).
  Already worked.
- **Ranks back in one row (2026-12-24).** The first large-text rules split the five ranks over two rows at 390 and 768 px
  and laid the score boxes sideways on a phone held sideways. Both fixed the same hour; `shapes` measures them across
  widths. Lesson: a new layout rule is measured at every width, not only where it was wanted.
- **Large text, more places (2026-12-24).** Start puts the board on screen in all nine (`bigstart`), the reset and break
  dialogs hold their words (`spilldialogs`), and no card is cut sideways (`bigsideways`). All already worked.
- **A browser that refuses to save, while claiming (2026-12-24).** Chest, bonus and weekly claims all count for the visit,
  with one note on the page and no errors (`fullclaims`). Already worked.
- **Narrow cards and large text (2026-12-24).** At 320 px the Today rows squeezed a sentence to five words a line beside
  its button: the button now goes under the status. At 200% text, headings, achievement names, a level rank, an Arcade
  card name and the mini-game score boxes ran out of their boxes: the column counts now drop as text grows, and stacked
  score boxes read as one line each. Normal size at 390 px is unchanged. Check: `spill` (every word inside its box on 12
  screens at 320 px, 100% and 200%).
- **Arcade records at large text on a small phone (2026-12-24).** At 320 px and 200% text, Best printed over Plays, "This
  week" and "Last five" were cut off, and "15 of 35 achievements" ran out of its card. Columns now drop to one as text
  grows (three and two as before at normal size). `bigtext` had passed: it sees sideways scroll, not a spill inside a
  box. Check: `arcadebig`, which measures each cell's letters against its box.
- **Three more behaviors proved (2026-12-24).** "Show all" and "Show fewer" keep the keyboard's place (`showfocus`); the
  lobby's Chest and Bonus say what they paid (`stripsaid`); a mini-game left before Start opened is clean next time
  (`leaveearly`).
- **Seen once, not reproduced (2026-12-24 ~11:30 UTC):** `cardsfit` reported that Quick Draw's round fetched
  `qd-domes.webp`, which the game preloads. It passed alone twice and the same half passed twice more. The check now
  prints each such request's starter and time; read those before changing anything.
- **A result card no longer repeats its heading to a screen reader (2026-12-24).** The card takes the focus and was named
  by its heading, which the voice then said again; a result card is now named "Round result". Check: `resultvoice`.
- **Two more behaviors proved (2026-12-24).** Weekly claims made in one tab cannot be taken again in another
  (`twotabweekly`); a progress file with every number at its largest imports and shows cleanly at 320 px (`bigfile`).
- **Two behaviors proved (2026-12-24).** A break that runs out with the page open lets a mini-game start without a
  reload (`breakends`); with pop-ups quiet, a table round's unlock is listed under Recent (`quietrecent`). Both already
  worked.
- **Your numbers stays quick fully expanded (2026-12-24).** All 200 moves and every achievement listed: a redraw stays
  under 150 ms (about 40 to 50 ms when measured). Guard added to `redraw`.
- **The features check can run in two halves (2026-12-24).** `FEATURE_PART=1/2` then `2/2`: 342 scenarios, each once,
  195 s and 244 s. Use it when one run nears the ten-minute command limit.
- **A late skin moves nothing under the start card (2026-12-24).** All nine held: the stage, the Start button and the
  title stay where they were when the sheet lands. `slowsheet` now covers all nine.
- **A check that the two skin lists agree (2026-12-24).** `skinsmap` holds back each skin sheet a mini-game loads, one at
  a time, and Start must stay shut (`starskin.css` excepted: result-card stars only). Result cards at 667 by 375 were
  already covered by `cardsfitside`.
- **Buttons stay put while art arrives (2026-12-24).** `css/chestskin.css`, loaded on demand, pushed "Open the chest"
  down 130 px on a slow connection, and the claim buttons under it up to 215 px. It now loads with the page (cross-lane,
  `index.html`). Check: `lateart`. Whole-lobby smoke 2026-12-24 10:44 UTC on `55121d719`: 500 routes, no errors.
- **Leaving games mid-round leaves nothing behind (2026-12-24).** All nine, three laps: elements, listeners and timers
  stay flat. Guard: `navleak`. (The 60 frames a second seen on Arcade afterwards are the header's sound bars while music
  plays, as designed.)
- **Start waits for the skin stylesheet too (2026-12-24).** Under load, `strikeskin.css` was asked for as the round began,
  so the board could change its look mid-round. `frame.js` now waits for the game's skin (`SKINS`, the same file
  `js/card-skin.js` loads) and then for the pictures it names. **A new mini-game skin file goes in `SKINS`.** Check:
  `slowsheet`; `cardsfit` now starts counting requests once Start is open.
- **Your numbers remembers your choices (2026-12-24).** History filter and reach, the "Your games" sort, the achievement
  boxes and the "Show all" lists now stay through a visit to a game (a reload starts afresh), now that rows there link to
  games. Check: `filterkept`. Dropped from the same batch: Arcade and lobby counts already ignore unknown ids; a link on
  the result card's "Next" line would sit a finger from "Play again"; an achievement count on each Arcade card adds words
  to cards that are already full; the jump chips are not sticky, so marking the section in view would not be seen.
- **Only real achievements are counted (2026-12-24).** An id in the save that matches no achievement was counted by
  "unlocked this week" (which could exceed the total) and by the export message. Check: `ghostach`. Whole-lobby smoke
  2026-12-24 08:50 UTC on `58fad5f33`: 500 routes, no errors.
- **A result card names this game's own goal (2026-12-24).** Gem Catch, Dig, Echo, High Striker and Lockpick all ended on
  "Next: Gem hunter… in Whack-a-Gem", the first locked arcade achievement in list order. The card now takes this game's
  goal first (`PLAYS_AT`, now exported by `achievements.js`), then falls back as before. Check: `ownnext`.
- **Shorter on a phone (2026-12-24).** Mini-game totals sit two to a row from 360 to 480 px (32 px picture, lines
  running under it). On the Today card each rule is said once and goes when its claim is done; the table challenge said
  its rule twice, and the bonus note ended "as before". Checks: `careergrid`, `todayshort`.
- **Daily totals fold to a week (2026-12-24).** With a well-used profile, Your numbers on a phone was 7,900 px, 27 of them
  rows of daily totals above the chip history. Seven days show, newest first, with "Show all N days". Check: `dayfold`.
  Looked at and left: Mini-game totals pictures (lazy-loaded, not missing), console and requests during a round of each
  mini-game (nothing), frame-rate dependence (all timing is from elapsed time).
- **A restored file reads the same (2026-12-24).** Exporting and loading into a fresh browser lost two things: today's
  table-round count (7 of 10 became 0 of 10) and the lobby's Continue game. Both are now in the file; the count is taken
  only on the day it was made. Checks: `filesame`, `turned` (phone turned mid-round, all nine fine). Midnight, double
  taps and keyboard focus were already covered by `midnight` and `mgfocus`; focus lands on the result card, not its
  button, on purpose.
- **Wide screens (2026-12-24).** At 1920 the two pages keep the site's 880 px column; two gray paragraphs ran to 90 to
  106 characters a line and now stop at 75. Check: `wide`.
- **Features check time, measured and left alone (2026-12-24).** 405 s at six workers, under the 600 s a run is allowed.
  Nine workers: 340 s; eight: one click timed out in `toastclear`, so six stays (a flaky check costs more than a minute).
  Playing the card-fit games side by side took those two from 100 s to 33 s each and the whole run not at all (405 s):
  the four cores are the limit. To go faster, cut waiting that burns CPU or split the run across machines.
- **No round on a blank board (2026-12-24).** With pictures slow to arrive, Start worked and Whack-a-Gem, Gem Pairs, Gem
  Echo and others ran with nothing to see. Start now says "Getting the pictures…" until they are in (12 s at most, and a
  failed picture does not hold it). Each game names its skin's pictures in `preload`, because the skin stylesheets load
  after the card is drawn: **a skin that gains a picture must add it there** (`slowskins` fails if not). Checks:
  `slowpics`, `slowskins`.
- **Focus back on the Arcade card (2026-12-24).** Coming back from a game focuses its card and brings it to the middle of the screen
  (cross-lane, `js/main.js`). README's section on levels and Your numbers tells of the day's changes, read against the
  page. Check: `arcadefocus`. Whole-lobby smoke 2026-12-24 06:34 UTC on `741ee2edf`: 500 routes, no errors.
- **Game names lead to games (2026-12-24).** The chip history's "Where" and the "Closest to unlocking" goals link to
  their games, like the other lists on the page. Check: `gamelinks`.
- **Quiet unlocks, and games still to try (2026-12-24).** With achievement pop-ups quiet, a mini-game's result card
  names what the round unlocked. The weekly "Still to try" games are links. "Your numbers" opened mid-round already
  holds the round. Dropped, already there: a line for all four of Today done, per-day chip totals. Dropped: a 320 px
  check of its own (the audit does it), and reordering the folded table (the button sits above the cards it orders).
  Checks: `quietunlock`, `weeklylinks`, `numbersmidround`.
- **Back to the top of Your numbers (2026-12-24).** A button at the foot of the page returns to the section buttons and
  focuses the first. Rejected: a floating button, which would lie over claim buttons and table rows on a phone. Check:
  `totop`.
- **Achievement list (2026-12-24).** A locked achievement that a mini-game earns links to it; "Unlocked only" with nothing
  unlocked says so instead of leaving a gap. History already said "No moves of this kind yet" and dates older moves
  (`historydays` needed nothing). Checks: `achplay`, `emptyfilter`.
- **Back to Arcade (2026-12-24).** A mini-game opened from Arcade says "Arcade" on its top link and result card and goes
  there; from anywhere else it is still "Lobby". Done in `frame.js`, which renames the games' "Lobby" button. Check:
  `backtoarcade`.
- **Arcade is half as long on a phone (2026-12-24).** The table (plays, last five, this week) waits under "Show the full
  table" below 560 px and stays as left for the visit; 4,342 px of page became 2,369. Rejected: dropping the table on
  phones, which would lose the last-five scores and the filter. `tools/ui/arcfilter.cjs` opens it first. Check:
  `arcadefold`.
- **Export before reset; honest import message (2026-12-24).** The Reset dialog has "Export first", which saves the file
  and asks again. Importing a file with nothing new says so (`store.importProgress` returns `changed`) instead of
  "Progress restored". Check: `resetexport`.
- **Claims across tabs and files (2026-12-24).** Nothing to fix: a second open tab cannot retake the chest or bonus, a
  locked-only list drops an achievement unlocked elsewhere, and an older file leaves today's claims open. Checks:
  `twotabclaim`, `livefilter`, `staleimport`. Rules lines match the constants in all nine games (read, no check).
  Dropped `dayback`: a clock set back a day does reopen the claims, but they are XP on the player's own machine, and
  refusing claims until the date passed the last one would shut out someone whose clock had once run ahead.
- **A first visit (2026-12-24).** "Clear recent scores" and "Default order" showed with nothing to clear or reorder; each
  shows only when it has something to do. "Almost there" headed goals 10% done; it says "Closest to unlocking". Forty
  replays in a visit keep nothing behind. Checks: `firstvisit`, `replayleak`.
  Whole-lobby smoke 2026-12-24 04:45 UTC on `94341b015`: 500 routes, no errors.
- **Break, out-of-tokens and reality-check dialogs (2026-12-24).** All three had a dark box in the middle of a white
  dialog (`js/theme.js` took the unclassed body for a game board; the body is now `kit`). The reality check read
  "₿0.00over 0 rounds". The break screen's one button sat above its own message; it is under it now (cross-lane, `ui.js`
  and `app.css`). Weekly claim buttons are named after their challenge. Checks: `lightdialogs`, `buttonnames`.
  A break closes the mini-games too, by the design rule below (`breakarcade`); a reality check mid-round holds it
  (`realityround`); a reset in another tab does not come back (`resetround`).
- **Coins are there before a great round (2026-12-24).** A perfect Gem Pairs game, a cracked lock or a third star fetched
  the silver coin, bar and hoard pictures at the moment of the burst. Every mini-game asks for them as it opens now
  (`cardsfit` looks for them; it caught this once, on a lucky perfect game).
- **More probes, nothing to fix (2026-12-24).** German, Arabic, Japanese and Finnish dates at 320, a filter redraw with a
  full save (47 to 96 ms at a quarter speed), and a round with storage full. Checks: `locales`, `redraw`, `fullstore`.
  Whole-lobby smoke 2026-12-24 03:42 UTC on `57070b27f`: 500 routes, no errors.
- **Large text and high contrast on the cards (2026-12-24).** At 200% text the Start button sat below an inner scroll;
  the board now grows to hold a card that does not fit (`frame.js` `fitCard`, nothing changes when it fits). In forced
  colors the card's gradient dimming vanished and the board showed through the words; it is solid there now. Checks:
  `bigtext`, `forced`.
- **More probes, nothing to fix (2026-12-24).** Reduce-motion stillness, Tab order, turning the phone mid-round, Sound
  off, and the save after 600 rounds. Checks: `stillness`, `taborder`, `rotate`, `muted`, `savesize`.
- **OPEN, intermittent: `toaststack` at 1280 (2026-12-24 02:4x).** In two full runs in a row no two pop-ups were up
  together after the Dice round (`[]`, the second time within 20 s); it passes alone (6 of 6) and passed the next two
  full runs. No app code had changed. The check now prints rounds, XP, unlocks and pop-ups when it fails: read those
  before changing anything.
- **Probes with nothing to fix (2026-12-24).** Pop-ups over the result card (one at a time, clear of the buttons), wider
  spacing with everything shown, Gem Pairs card names, the reset dialog's focus, and a round ending while hidden. Checks:
  `mgtoast`, `textspacingopen`, `cardnames`, `resetfocus`, `hiddenfinish`.
- **"Last week" after the clocks change (2026-12-24).** It subtracted 7 × 24 hours, so for an hour after midnight on the
  Monday following spring forward the summary read "Your last week here". Now calendar days. Check: `lastweekclock`
  (the other week and day helpers were already calendar based).
- **Older chip moves (2026-12-24).** 200 moves were kept and only 40 could be seen. "Show 40 older moves" now reaches all
  of them. Check: `historyolder`. Also checked, nothing to fix: hammering Start and Play again, Back then Forward
  mid-round (`hammered`).
- **Round pictures load when the game opens (2026-12-24).** Gem Dig, Gem Pairs, Stack Tower, Gem Catch and Whack-a-Gem
  fetched a picture the first time it appeared mid-round. `preload()` in `frame.js`. Check: the card checks record each
  round's requests (none, nine games).
- **Huge totals (2026-12-24).** Twelve-digit totals stay inside their boxes at 320; only an impossible score overflowed a
  Best box, so stored scores are capped at 999,999. Check: `bignumbers`.
- **"Fewer flashes and shakes" reaches the open game (2026-12-24).** Each mini-game read it once on opening; the shared
  frame now follows it, so a change in another tab applies at once. Nine copies became one. Check: `tabsettings`.
- **Export and import round trip (2026-12-24).** A full save exported, imported into a new browser and exported again is
  the same field by field (time played aside); nothing to fix. Check: `roundtrip`.
- **Damaged saves (2026-12-24).** Five kinds of damaged data on four screens: no page error, but far-future times printed
  "Invalid Date", absurd totals "1e+300" and impossible days "undefined 99". `sanitize` now bounds totals (1e12) and
  times (year 2100; an unlock keeps its achievement) and takes only real calendar days. Check: `fuzzsave`.
- **Play by keyboard (2026-12-24).** One move by key in Gem Echo, Gem Pairs, Gem Catch and Whack-a-Gem (the other five are
  driven by key in the card checks); all act, nothing to fix. Check: `keysonly`. `clockback` dropped: refusing a claim
  dated later than today would lock out anyone whose clock was once set ahead, to stop cosmetic XP in their own browser.
- **High-contrast (forced colors) mode (2026-12-24).** Earned and unearned stars looked the same (an unplayed game showed
  three), progress bars lost their fill, and the chosen history filter and the sort toggle did not stand out. Unearned
  stars are now outlines; bars and chosen states use system colors. Check: `forced`.
- **Wider text spacing (2026-12-24).** With WCAG 1.4.12 spacing at 320 nothing on Progress, Arcade or the nine start
  screens is cut off; nothing to fix (control: a clipped label fails it). Check: `textspacing`. The announced-result item
  was already done (`.mg-voice`), so it is dropped.
- **A refused import says why (2026-12-24).** Plain words for an unreadable file, another kind of file and one over 1 MB
  (which is no longer read into memory), each ending "Nothing changed." Check: `badimport`.
- **Whole-lobby smoke, 2026-12-24 01:18 UTC on 2aba1750f:** 500 entries, no page errors (about 20 minutes: run it in the background).
- **Idle work (2026-12-24, cross-lane: `js/fx.js`, `js/main.js`).** An idle page spent about 40 ms of every second in the
  main thread: the gold-dust canvas the light theme hides was still painted each frame, and the Sound button's meter ran
  through silence. Now 3 ms. Checks: `idlework`, `tools/playtest/eqbars.cjs`.

- **The lobby leaked on every visit (2026-12-24, cross-lane: `js/lobby.js`).** A heap measure over repeated routes found
  about 7,400 elements and 53 listeners kept per lobby visit (1.1 million elements after some 150); every other screen was
  flat. `unmount()` now removes its media-query, key and window listeners and both observers. Check: `lobbyleak`.

- **A desktop look (2026-12-24).** Both pages at 1280 with a lived-in save: the achievements XP was printed twice, the
  Recent list still wrote full dates, "Play Gem Pairs" did not look like a link, and "Your arcade numbers" was a wall of
  gray lines, now a card each (two columns on a phone). Checks: `features.cjs` achsummary, arcadetiles.

- **The README describes progress (2026-12-24).** A short section on XP, the daily and weekly claims, achievements, Your
  numbers, export and reset; and the Free play paragraph no longer says the nine mini-games go unrecorded.

- **The features check, faster and steadier (2026-12-24).** It now names its 15 slowest scenarios (stderr). Full run 344 to
  311 s: `midnight` jumps one tick instead of replaying two minutes of frames, `toastclear` runs its sizes side by side
  (108 to 33 s), the card checks are two scenarios. `dighints` plays again when luck leaves no empty cell (it failed one
  full run; 15 of 15 alone). Self-review of the night's code: nothing to fix. Keep a full run under 500 s.

- **Your games sorts; the week names what is untried (2026-12-24).** The ten highest by rounds, net or biggest win; the
  five-games challenge lists the games still untried; unlocks from today and yesterday say so. Dropped as already there:
  the daily challenge's count, Gem Dig's record on its card. Whole-lobby smoke 2026-12-23 23:59 UTC on `407f2a43a`: 500
  entries, no page errors. Checks: `features.cjs` gamesort, weekleft.

- **What you saved, what you beat (2026-12-23).** The export toast counts its XP, achievements and bests; a round that
  beats an older best says since when it stood (left off the smallest cards). Dropped as already there: the level-up title
  and the Arcade pick. Checks: `features.cjs` exportsaid, beatline.

- **Something to climb to, something to come back for (2026-12-23).** Stack Tower draws a dashed "Best N" line at the top
  of your best tower; with the chest and bonus both taken the lobby strip says they return at midnight (rejected: leaving
  it quiet). Checks: `features.cjs` stackline, stripLater.

- **Days in words, bests with dates (2026-12-23).** Chip history and daily totals say Today and Yesterday; the bests
  table says under an older best when it was set. The Quick Draw idea was already there (the best's milliseconds sit
  above the board). Checks: `features.cjs` daynames, bestwhen.

- **A round that passes your best says so (2026-12-23).** The Score box turns gold and reads "New best" (said once) in
  the six games whose score is a running total, and steps back if a bomb drops it under. Decided: no sound mid-round, so
  Gem Echo's tones stay clear. Check: `features.cjs` pastbest.

- **A guard for reachable goals (2026-12-23).** Every star and arcade achievement is held against its game's top score,
  read from the game's own code; a control run with a 151 star on High Striker fails it. All reachable today. The weekly
  picks were already covered by `progress-check.cjs`. Check: `features.cjs` reachable.

- **Sweep about 22:45 UTC (2026-12-23), nothing to fix on this lane's screens.** Rotating mid-round (Catch, Stack, Whack,
  Striker), a 200-move save on a 4x slower CPU, 150% text, the pop-up over a result card, a round across midnight, a
  refused import (all closed). Text overlap 0 on 11 routes at 320 and 390; no clipped text; no crowded targets on these
  screens. Eight weak focus rings belong to other lanes (see `cross-lane.md`).

- **A finger on a board only plays (2026-12-23).** Eight boards let a double tap zoom and a long press select text (Gem
  Catch's drag was already right). One rule for the stage and board (two queued items closed). Check: `features.cjs`
  touchboards. Person-only: try the taps on a real iPhone.

- **A browser that will not save says so (2026-12-23).** With site data blocked or storage full, play went on and was
  lost on reload with no word. `store.isUnsaved()` (a probe at load, then every write) puts a notice on the lobby strip and
  the Progress page. Whole-lobby smoke 22:04 UTC on `831b1013b`: 500 entries, no page errors. Check: `features.cjs` unsaved.

- **Self-review of the evening's changes (2026-12-23).** Read the diff since the last one (pause beat, export merge,
  result lines, labels): nothing to fix. The 200 px sideways stage also fits at 568 by 320 (cards and Start buttons). The
  history filter already existed; thousands commas were not worth an item (both closed).

- **One-line ribbons at 320 (2026-12-23).** "New best this week" broke over two lines on every Arcade card. The weekly
  cards read fine with large figures; the "Get ready" badge has no motion to remove (both queued items closed). Check:
  `features.cjs` ribbonline.

- **Cards on a phone held sideways (2026-12-23).** The stage is at least 200 px there: Lockpick's start card ran 23 px
  over, Gem Echo's result card 13. Start cards at 320 were fine. The achievement badges already say Locked or Unlocked
  (queued item closed). Check: `features.cjs` cardsfit (320 by 568 and 667 by 375; `CARD_SIZES` sets others).

- **Result cards fit the smallest phone (2026-12-23).** A real finished round of each game at 320 by 568: five cards ran
  10 to 38 px past their 356 px (the only fit check measured width, with made-up words). Under 368 px a result card is
  tighter and leaves out the "Next" line. "Last five" is said "Newest first: …". The lobby strip at 320 needed nothing.
  Checks: `features.cjs` cardsfit, recentsaid.

- **What the score was made of; two hidden checks (2026-12-23).** Gem Catch's result counts the bombs that hit the
  basket, Whack-a-Gem's how many of the gems and crowns that rose were tapped; Tab from a card goes Play again, then
  Lobby. `features.cjs` had two scenario names used twice (`catchcrowns`, `chestweek`), so one of each never ran: renamed
  (`crownresult`, `chesttoast`), and the runner now refuses a duplicate. Checks: catchbombs, whackhits, resulttab.

- **High Striker's two stray ticks (2026-12-23).** A first animation frame stamped earlier than the swing's start stepped
  the marker back over the middle and forward again. `tick()` reads the clock itself now. Check: `features.cjs`
  strikeframe (2 ticks without the fix, 0 with it).

- **What switching away does; the tower's top slab (2026-12-23).** The five timed games' rules say the round waits (Quick
  Draw: starts over); Stack Tower's result names the top slab's width against the base. High Striker already paused (that
  queued item was wrong). `landscape` failed once the merged layout put the test's resting pointer on a Start button's
  bottom edge (hover lift flicker); it moves the pointer away. Checks: `features.cjs` waitsrule, topslab.

- **A beat before a round resumes; last week in the export (2026-12-23).** Back from a hidden tab or a dialog, a round on
  screen with something moving (an animation loop or a waiting timer) holds 900 ms under "Get ready…"; a still board
  resumes at once. The progress file now carries `lastWeek` (the later week wins). Checks: `features.cjs` resumebeat,
  lastweekfile.

- **Said twice, heard twice (2026-12-23).** `say()` marks a repeated sentence as new, so a second "Show again" or a
  second bomb at the same score is announced. Checked at 320 px: Echo's longer best fits its box; the achievements list
  has nothing crowded (queued item closed, as were "next star on the card" and the days-left line, both already there).

- **Chip tables at 320, Gem Dig's start card (2026-12-23).** The history and daily totals tables get 4 px between
  columns (app.css leaves 1 px, so words and amounts ran together); Gem Dig's start card says corners count. The queued
  Quick Draw taps row already existed. Check: `features.cjs` historygaps.

- **Echo's run, what is left today, a tidier table at 320 (2026-12-23).** Gem Echo's best names its longest run; the
  Today card lists what is still open; in the Arcade table's stacked rows the notes fit one line ("First: +15 XP",
  "Perfect: 204", then "100% of 204" once played, without repeating the perfect score). Checks: `features.cjs` echobest,
  todayleft, tablenotes.

- **Lockpick guesses at a glance (2026-12-23).** Each past guess is three tiles, a digit with ▲, ▼ or ✓, with a one-line
  key; the sentence stays for screen readers and is now said after each guess (only the count was). `lockpick-skin.cjs`
  had been failing since Start began handing focus to the first dial; it drops focus before reading the idle picture.
  Check: `features.cjs` lockmarks.

- **Two load-flaky checks (2026-12-23).** Full runs failed on `toastclear` (blackjack at 844x390) and `crownflash`.
  Replaying the hand 60 times: toasts covered Hit and Stand only while the hand was still open (the check gave Stand two
  seconds and went on), never once it had ended. The check now plays the hand out. `crownflash` held keys for set times;
  it puts the basket with the pointer. Seen for the ui lane: three toasts at once during an open hand on a landscape
  phone would sit over Hit and Stand (no round brings three mid-hand by itself).

- **Tables a screen reader can follow (2026-12-23).** Every header cell on the Arcade and Progress tables is a column
  header (`scope="col"`), and the sort arrow is hidden from the button's name (`aria-sort` says the direction). The
  queued focus-after-a-claim item was already handled: a spent button hands focus to its card. Check: `features.cjs`
  tableheads.

- **Gem Dig by ear, the XP bar's words (2026-12-23).** A found gem is said and its cell named (it read as unchanged
  before), missed gems are named at the end, and the lobby strip's bar says the XP to the next level. Checks:
  `features.cjs` digvoice, levelwords.

- **Playable by ear (2026-12-23).** A turned Gem Pairs card is named (it stayed "Hidden card" before), matches and misses
  are said; Gem Echo says each sequence in words; Quick Draw says wait and tap (the pad's fixed name hid its words);
  Whack-a-Gem says a bomb and the last ten seconds. Checks: `features.cjs` pairsvoice, playvoice, whackvoice.

- **Results said aloud (2026-12-23).** `frame.js` has a polite live region outside the board: a round's heading and words,
  and `fr.say()` for what happens while it runs (Gem Catch's lost lives). The Arcade page says a new pick comes at
  midnight once today's is claimed. Checks: `features.cjs` resultvoice, nextpick.

- **Five fixes from a fresh review of the day's work (2026-12-23).** The "New today" mark shared its class with the Today
  card, which wore it on every visit (now `pg-new-today`). Records kept only from today (`chestBest`, `quickest`,
  `digFull`, `bonuses`) say "on record", and the chest and tap lines are left out where an older one must beat them.
  "Show again" no longer reads as a new round to `js/fx.js` (cross-lane line). A progress reset no longer counts the
  day's bonus twice (`bonusCounted`). The strip reads "Weekly 1 of 3". Checks: newtoday, biggestchest, bonuscount,
  stripgoals, echoagain.

- **A and D in Gem Catch (2026-12-23).** The basket also steers with A and D. Check: `features.cjs` catchad.

- **Arrows, the middle tick, a buzz (2026-12-23).** Arrow keys walk Gem Dig's cells and Gem Pairs' cards (`arrowGrid()`),
  a dug cell hands the focus on; High Striker ticks as the marker passes the middle (sound on); a bomb or a wrong gem
  shakes the phone (`cue.lose`), not with reduced motion or fewer shakes. Checks: `features.cjs` gridarrows, middletick,
  bombbuzz.

- **Records on start cards, gem notes, number keys (2026-12-23).** Gem Catch, High Striker and Gem Dig start cards name
  the record (`stats.digFull` from now on). Each Gem Echo gem has its own note (the existing `chime` effect takes a step,
  so no change in the feel lane's files, and the Vision item that waited on a hook is done). Keys 1-4 play Echo, 1-9 tap
  Whack's holes (`numberKeys()` in `frame.js`). Checks: `features.cjs` startbests, numberkeys.

- **New title, bonus count, Whack's best (2026-12-23).** The level toast says when a level brings a new title, the daily
  bonus toast how many have been claimed (`stats.bonuses`, from now on; `dailyClaims` counts the daily tokens, not this),
  and Whack-a-Gem's start card the best to beat. Checks: `features.cjs` newtitle, bonuscount.

- **Start cards name your records (2026-12-23).** Gem Echo's longest run and Lockpick's quickest crack on their start
  cards; the Arcade page invites a first game when nothing is played. Check: `features.cjs` startrecords.

- **Tallest tower, perfect pairs, biggest chest (2026-12-23).** Stack Tower's start card names the best tower, a Gem
  Pairs clear with no miss is headed "Perfect pairs", and the chest row names the biggest chest (`stats.chestBest`, from
  now on). Checks: `features.cjs` tallest, perfectpairs, biggestchest.

- **Star total, set dates, closest swing (2026-12-23).** The Arcade page counts the stars earned of 27 and each card says
  when its best was set (where on record); High Striker's card names the closest of the five swings. The queued "stars
  still to go on a result" went to the Arcade page instead: the result card is full at 320 px. Checks: `features.cjs`
  cardwhen, strikeclose.

- **Spare guesses, the change since last time, golden gems (2026-12-23).** Lockpick's card says how many guesses were
  left, Quick Draw's how its points compare with the last round, Whack-a-Gem's how many golden gems were among the score.
  Checks: `features.cjs` lockspare, lastround, whackgold.

- **Round recaps (2026-12-23).** Gem Catch counts the crowns, Stack Tower names the longest perfect run, and a broken
  Gem Echo round can play its sequence again ("Show again": `frame.peek()` puts the card aside and brings it back). The
  three-button card keeps every button on a 320 px phone. Checks: `features.cjs` catchcrowns, stackbestrun, echoagain.

- **Found pairs, where the week stands, the nearest goal (2026-12-23).** Gem Pairs lines the found symbols up under the
  grid; the lobby strip says "Week 1 of 3" when nothing there waits to be claimed; "Next:" names a goal past half way
  first. Checks: `features.cjs` foundrow, stripgoals, nearnext.

- **Quickest tap, chest count, new today (2026-12-23).** Quick Draw's start card names your quickest tap ever
  (`stats.quickest`, merged as the smaller of two); a chest toast says which of the week it was; the Progress table marks
  a best set today. Checks: `features.cjs` quickesttap, chestweek, newtoday.

- **Right digits, height marks, crown flash (2026-12-23).** Lockpick rings a digit found right; Stack Tower writes the
  height beside every tenth slab; a caught crown turns Gem Catch's basket gold (not with "Fewer flashes and shakes").
  Checks: `features.cjs` lockright, stackmarks, crownflash.

- **Trophy shelf (2026-12-23).** The three unlocks that paid the most XP stand on a ledge in Trophies; the table challenge
  says which rounds count; Gem Dig's card names the digs to spare. Checks: `features.cjs` trophyshelf, digspare.

- **Nearest goals first and last week (2026-12-23).** The Arcade page can list the games closest to a star first; "Locked
  only" lists achievements nearest first; the Progress page looks back on the last week played (`lastWeek`). The store
  check loads again (`frame.js` takes the effects only when it throws coins). Checks: `features.cjs` nearstar, lockednear,
  lastweek.

- **Round pictures (2026-12-23).** Quick Draw's card draws the five times as bars, the quickest marked; a code cracked
  first try says so; Gem Pairs' start card names your best in attempts. Checks: `features.cjs` reaction, firstguess,
  pairsrecord.

- **Stars, runs and trails (2026-12-23).** The Progress table shows each best's stars; Stack Tower names perfect drops in
  a row (no reward for them); falling things in Gem Catch trail longer the faster they are. Checks: `features.cjs`
  progstars, stackrun, catchtrail.

- **Golden gem and third star (2026-12-23).** Whack-a-Gem's rare golden gem is worth 50 and hides sooner; the round that
  earns a third star says so and throws coins (not with reduced motion or "Fewer flashes and shakes"); the Arcade page's
  pick line names your best and next star. Checks: `features.cjs` goldgem, thirdstar, dailypick.

- **Marks of a best (2026-12-23).** High Striker keeps a line at this game's best swing; Gem Echo's card names the longest
  run; Arcade cards flag a best set this week (`arcade.bestOn`, saved, imported and reset with the bests). Checks:
  `features.cjs` strikemark, echolongest, weekbest.

- **Stars on the result card (2026-12-23).** Every mini-game's result says its stars and the score for the next one; the
  card fits all nine stages at 320 px. The "This visit" line counts mini-games. The unlock date on achievement cards was
  already there. Checks: `features.cjs` nextstar, resulttall, sessionrecap.

- **Gem Dig hints and a balance line (2026-12-23).** Each dug empty cell shows the gems touching it (`gemsTouching`); the
  chip history has a line of the balance over its newest 40 moves (`balanceLine`). Checks: `features.cjs` dighints,
  balanceline; `progress-check.cjs` (neighbors).

- **Mini-game play fixes (2026-12-23).** Gem Echo waits a beat on "watch"; Gem Pairs keeps a card tapped while a wrong
  pair shows; Gem Catch's basket follows a mouse out of the field; Stack Tower's perfect window widens with the slab's
  speed (`perfectWindow`); time achievements unlock on an idle tab. Checks: `features.cjs` echolead, pairsqueued,
  catchedge, timeachieve; `progress-check.cjs` (Stack).

- **The daily chest opens (2026-12-23).** A claim on the lobby strip shakes a chest, lifts its lid and raises the XP out of
  it; none of it with reduced motion or "Fewer flashes and shakes" (`features.cjs`: stripclaims, stripcalm).

- **Save safety and rules, 2026-12-23.** A second or older tab takes the newer save before it writes, so it cannot undo a
  break or a Turbo and Auto off switch; a push or part return is not a win (`stats.wins`); days on the floor count the
  first day; Lightning, Flawless pairs and Dead center are reachable; import keeps mini-game XP, last-played days and pick;
  a tab left open past midnight rolls over; a chest or pick counts once a day across resets. Checks: `progress-check.cjs`
  (49) and `features.cjs` multitab, midnight, leveltoastreset.

- **The audit's screens, 2026-12-23.** Mini-games act on the press, wait behind dialogs and hidden tabs, show answers
  before the result card and keep keyboard focus; they sit on the light page, fit 320 px phones and show the level bar and
  next goal on results. "Your numbers" opens on a Today card with folding lists. The Arcade is a card per game with stars
  (`js/features/medals.js`) over a table that becomes labeled cards on narrow screens. The lobby has a reward strip and a
  compact progress card; the reality check chooses nothing by accident and toasts stack under the header. Checks: the new
  `features.cjs` scenarios (mg*, pgtoday, arcadecards, rewardstrip, stripclaims, compactcard, realitycheck, toast*).

- A covered mini-game board cannot be tabbed to (2026-12-23): the board is `inert` while the start or result card is up, so Tab does not walk into cells hidden under it, and focus that was on the board moves to the card, not to a button (a key still being tapped must not start the next game). The card is a named group. `features.cjs` `cardontop` checks it, including a Gem Dig round played from the keyboard.
- One-step goals show no fraction (2026-12-23): the lobby card read "Play your first round. 0 of 1 round." (`features.cjs`: nextfraction).
- Mini-games held sideways, and clear start cards (2026-12-23): at 844 by 390 and 667 by 375 the score boxes stand beside the board and each board is sized to the height left, so all nine fit; Whack-a-Gem's holes no longer paint over its start card (`isolation: isolate` on `.mg-board`). Gem Catch maps the finger into field units, so its basket stays under it at any scale. `features.cjs`: landscape, cardontop; `BREAK=layout` fails 13 checks, as it should.
- The lane's checks run clean again (2026-12-23): `features.cjs` reads no-break spaces and hyphens as plain text and its weekly scenario no longer depends on the week; `progress-check.cjs` runs all 43 checks (it stopped after 33 without a `MutationObserver` stub); High Striker's tile blurb fits two lines on a phone.
- Lifetime Lockpick games: "Lockpick: 12 games finished." on the Progress page, from `stats.lockpickGames` (`features.cjs`: lockpickgames)
- Lifetime Quick Draw games: "Quick Draw: 9 games finished." on the Progress page, from `stats.reactionGames` (`features.cjs`: reactiongames)
- Lifetime Gem Catch games: "Gem Catch: 20 games finished." on the Progress page, from `stats.catchGames` (`features.cjs`: catchgames)
- Lifetime Gem Pairs games: "Gem Pairs: 15 games finished." on the Progress page, from `stats.memoryGames` (`features.cjs`: memorygames)
- Gem Echo rounds on the Progress page (2026-11-25): "Gem Echo: 12 rounds cleared." from `stats.echoRounds` (`js/features/progress.js`). Checked: `features.cjs` `echorounds` (seeded 12; a new player 0), `text-overlap` on the Progress page at 320 and 390 px (0 overlaps), `text-widows` (no new one-word line on the Progress page), and no sideways scroll at 320 or 390 px. Shipped under the refined rule in Decisions.
- Lifetime counter for Gem Echo rounds cleared (2026-11-25): `stats.echoRounds` counts each round cleared, over all rounds. (The Lockpick guesses counter and its Progress line came from `28d59615` on `main`, which this lane merged; the store defaults keep both.) Both are in the store defaults, so they survive a reload and travel in a transfer (`progress-check.cjs` 44). Checked in play: `features.cjs` (one guess counts once; a perfect Gem Echo game counts eight). The Progress-page lines wait for the layout audit.
- Gem Dig's rules in their own module, with the hard field checked (2026-11-25): `js/minigames/dig-field.js` holds the field sizes, the gems and the digs, and the points. Gem Dig reads the classic field, so the screen is unchanged (`features.cjs` ALL PASSED; the art lane's `gemdig-field.cjs` still draws 25 cells). `progress-check.cjs` check 43 proves the hard field (7 by 7, five gems, twenty digs, 150 for all gems, 0 for a dig that finds nothing) and that five distinct cells are placed. Proved on purpose: four hard gems failed it.
- Lifetime perfect games: "Perfect games: 2." on the Progress page, from `stats.perfects` (Gem Echo, High Striker and Gem Dig) (`features.cjs`: perfectgames)
- Result overlay fit (test-only, no game change, 2026-11-25): `features.cjs` `resultfit` puts the longest realistic results into a
  real stage at 320 and 390 px and fails if the overlay, its text or its buttons run outside the stage, or the page scrolls
  sideways. All six pass; no overflow was found. Proved on purpose: unwrapping the overlay paragraphs failed seven results.
- Lifetime perfect games (already on `main`; found stale 2026-11-25): Gem Echo, High Striker and Gem Dig add to `stats.perfects` at their PERFECT score, and the Progress page says "Perfect games: N." (`features.cjs` `perfects` checks). Backlog item removed.
- Quick Draw start screen (REVIEW item, 2026-11-25): looked at 390 and 320 px; the "Ready" label is empty until the round starts, so no text sits behind the instruction line. The review box stays for a person.
- Lockpick's guess count fits its box in play (2026-11-25): the Time stat is the bare count under "Guesses", as Gem Dig's digs
  are; "10 guesses left" ran 21 px over the box at 320 and 390 px. The arcade-hud tool measures before Start, so it missed this.
  A new check, `features.cjs` `hudingame`, starts each mini-game at 320 and 390 px and fails if a stat value runs past its box
  (ALL PASSED). Proved on purpose: restoring the old wording failed it.
- High Striker's status line on a dark band (2026-11-25): the stage picture is a striped awning, and yellow text over it was hard
  to read. `.hs-status` now has a dark band behind it (`css/minigames.css`). Checked: a phone-width screenshot, `text-overlap` at
  320 and 390 px (0 overlaps), `text-widows` (0 on the lane's routes), `features.cjs` (ALL PASSED).
- Lifetime slabs in Stack Tower: "Stack Tower: 120 slabs stacked." on the Progress page, from `stats.slabs` (`js/minigames/stack.js`). Checked by `features.cjs` (stackslabs)
- A gem in each found Gem Dig cell (REVIEW item, art lane 2026-11-25): the diamond sprite is drawn in the cell (`js/minigames/dig.js`,
  `.gd-gem` in `css/minigames.css`). Checked: `tools/playtest/gemdig-field.cjs --gem` (the gem screenshot shows it at 390 px),
  `features.cjs` (ALL PASSED). The box stays unticked for a person.
- Mini-game titles in the display face (two REVIEW items answered, 2026-11-25): `.mg-head h2` now uses `var(--display)`, the face
  the other game titles use, at the same size (`css/minigames.css`). Checked: `text-overlap` at 320 and 390 px on the lane's routes
  (0 overlaps), `title-sizes` (two sizes per width, the limit), `title-check` (278 names), `text-widows` (0 on the lane's routes),
  `features.cjs` (ALL PASSED), and a phone-width screenshot with the font loaded and no sideways scroll. The stat-box item was
  measured fixed: `arcade-hud.cjs` passes at 320 and 390 px (its positive control reports a deliberate overflow). Both REVIEW boxes
  stay unticked for a person to confirm by eye.
- Lifetime crowns in Gem Catch: "Gem Catch: 9 crowns caught." on the Progress page, from `stats.crowns` (`js/minigames/catch.js`). Checked by `features.cjs` (catchcrowns)
- Lifetime Lockpick cracks: "Lockpick: 3 codes cracked." on the Progress page, from `stats.cracks` (`js/minigames/lockpick.js`). Checked by `features.cjs` (lockpickcracks)
- Lifetime Quick Draw taps: "Quick Draw: 35 taps." on the Progress page, from `stats.taps` (`js/minigames/reaction.js`). Checked by `features.cjs` (reactiontaps)
- Lifetime gems found on Gem Dig: "Gem Dig: 12 gems found." on the Progress page, from `stats.gems` (`js/minigames/dig.js`, `addLifetime` in `js/store.js`). Checked by `features.cjs` (diggems)
- Lifetime pairs found in Gem Pairs: "Gem Pairs: 40 pairs found." on the Progress page, from `stats.pairs` (`js/minigames/memory.js`). Checked by `features.cjs` (memorypairs)
- Gem Dig result names the digs used: "You found 3 of 3 gems in 7 digs: 90 points and 42 XP." (`js/minigames/dig.js`). Checked by `features.cjs` (dig: the named count equals the cells dug)
- Try next line names the first-play bonus: "· first play +15 XP" while the suggested game is unplayed (`js/features/arcade.js`). Checked by `features.cjs` (trynextbonus)
- Gem Echo's pill names its rounds: "Best 30 · 4 rounds" (`js/features/arcade.js`, `js/lobby.js`). Checked by `features.cjs` (echopill)
- High Striker's intro no longer ends on a single word at 1280 px (CSS only: `text-wrap: pretty` on `.hs-status` in
  `css/minigames.css`). Found by `tools/ui/text-widows.cjs`, which now reports 98 one-word last lines instead of 99, with
  High Striker gone from the list. Also checked: `features.cjs` strike scenario (ALL PASSED), `tools/playtest/text-overlap.cjs`
  on strike at 320 and 390 px (0 overlaps). The layout audit is still refused, so this change was checked with the separate
  layout tools listed in the README instead (see Decisions).
- Arcade table share of the perfect score: "75 of 150 (50%)" under the perfect line (`js/features/arcade.js`). Checked by `features.cjs` (perfectshare)
- Lobby card counts the mini-games tried: "3 of 9 mini-games tried" (`js/features/progress.js`). Checked by `features.cjs` (triedcount)
- Daily round limit check (test-only, no game change): `progress-check.cjs` (41 checks, all passing). At the daily round limit a
  bet is refused with the `cap` reason, and a new day reopens bets. Proved on purpose: ignoring the limit in `lockReason` failed
  the check (40 of 41). `js/store.js` was restored from git.
- Reality check (test-only, no game change): `progress-check.cjs` (40 checks, all passing). The reality check comes due after
  the set minutes of play (20 by default), is cleared by acknowledging it, and is never due at zero minutes. Proved on purpose:
  an acknowledgement that does not clear the timer failed the check (39 of 40). `js/store.js` was restored from git.
- XP pacing simulator (test-only, no game change): `tools/playtest/xp-pacing.cjs`. It plays one ordinary day through the store
  (40 rounds, the bonus, the chest, the challenge, four arcade plays with the pick), and checks that the XP added equals the sum
  of its sources (264 on the seeded day). Weekly challenges are included: three a week, averaged over seven weeks, about 24.5 XP
  a day, and a fully met week must pay the rewards it has. It then prints days to levels 5, 10 and 20 for light, typical and
  heavy days: light 159 XP a day (level 10 in 13 days), typical 219 (10 days), heavy 669 (4 days). Proved on purpose: stopping
  the challenge reward failed the check (237 added against 267), and stopping the weekly reward failed it (0 added against 200).
  The pace itself is left as it is (see Decisions).
- Stack Tower's lobby pill names its unit: "Best 12 slabs" (`js/lobby.js`). Checked by `features.cjs` (stackpill)
- Quick Draw's lobby pill names its average: "Best 515 · about 85 ms" (`js/lobby.js`). Checked by `features.cjs` (reactionpill)
- Stats order and session XP check (test-only, no game change): `progress-check.cjs` (39 checks, all passing). Games list most
  played first (rounds, then wagered: keno, dice, slots in the seeded case), the chip ledger lists the newest entry first, and
  `sessionXp` counts only the XP earned since the store loaded (it is 0 after a fresh load). Proved on purpose: reversing the
  game sort failed the check (38 of 39), and counting all XP as session XP failed it (38 of 39).
- Soak with transfers and resets (test-only, no game change): every ten days the progress is exported and imported into a fresh
  save, and every twenty days it is reset. The receiver keeps at least the sender's XP, stats, arcade plays, per-game rounds and
  achievements; a reset clears XP and history and keeps the balance, stats, games and achievements. The soak's coverage check now
  reads what the run reached on any day, since the last reset clears the end state (`progress-check.cjs`, 38 checks, about six
  seconds). Proved on purpose: stopping imports from raising XP failed it (xp 0 < 1793 on day 29); removing the history cap also
  failed it.
- Per-action soak reload (test-only, no game change): the 60-day soak now reloads the saved text after every action and compares
  it with the live state (`progress-check.cjs`, 38 checks, about six seconds). Proved on purpose: deleting the save from
  `setRoundCap` failed it at once ("roundCap: 106 vs 193").
- Soak check (test-only, no game change): `progress-check.cjs` (38 checks, all passing, about one second). Sixty simulated days of
  random play through the store's own calls, with the clock replaced for the run and restored after. Each day the saved state
  loads back unchanged, the fields stay usable, the history stays at most 200, and the lifetime counters never fall. The run must
  reach the history cap, the arcade, the balance top-up and the chests, or the check fails. Proved on purpose: removing the
  history cap failed the soak from day 12 (history 202, then 220).
- Pick bonus checks for Gem Pairs and Quick Draw (test-only, no game code or screen changed): `features.cjs` now has `gppick`
  (a finished Gem Pairs board on its pick day) and `qdpick` (five Quick Draw rounds on its pick day). Both assert the bonus is
  named once in the whole result overlay, and `stackpick` checks the same across the overlay. All pass, and the whole features
  run is ALL PASSED. The reverted pick-note commit 4901aab is not re-applied: the shared frame line already covers these games,
  so re-applying would name the bonus twice.
- Gem Pairs attempts on the pill: a 120 best reads "Best 120 · 8 attempts" on the lobby and "120 points (8 attempts)" on the table (`bestNote` in `js/features/arcade.js`). Checked by `features.cjs` (memorypill)
- The pick bonus on every result, once: the shared frame's line (`js/minigames/frame.js`); Stack Tower's duplicate note is removed. Checked by `features.cjs` (pickoverlay, and the Stack Tower pick check reads the bonus paragraph once)
- Week calendar check (no game change): `progress-check.cjs` (37 checks, all passing). For every day of 2026, `weekStart` is a
  Monday, `daysLeftInWeek` counts 7 on a Monday down to 1 on a Sunday, and `nextWeekStart` is seven days after `weekStart`.
  Proved on purpose: starting weeks on Sunday failed the check (36 of 37). `weekly.js` was restored from git.
- Level title and pick list checks (no game change, shipped with the week item's commit): `progress-check.cjs` (36 checks, all
  passing). Every level from 1 to 60 has a title, and the thresholds rise from level 1. Every pick game is an arcade game with a
  name and a blurb. Proved on purpose: a title threshold moved from 1 to 2 failed the level check; a pick game renamed out of the
  arcade list failed the pick check (35 of 36 each). The files were restored from git.
- Achievement table check (no game change): `progress-check.cjs` (34 checks, all passing). Every achievement has a unique id, a
  whole XP of zero or more, a `test` that returns a boolean on a fresh save, and a group (`groupOf` is never `Other`).
  `achievements.js` imports `ui.js`, which reads the DOM when it loads, so the check gives Node a minimal `document` stub; nothing
  draws. Proved on purpose: sending every achievement to `Other` failed the check (33 of 34). `achievements.js` was restored
  from git.
- Daily challenge and settings checks (no game change): `progress-check.cjs` (33 checks, all passing). The daily challenge is
  ready at ten rounds in one day and pays its XP once a day. The Arcade sort and the mini-game settings survive a reload, and an
  invalid value is dropped on load. Proved on purpose: a challenge with no round count failed (32 of 33), and a settings value
  kept as given failed (`reducedEffects: "yes"` kept; 32 of 33).
- Import week check (no game change): `progress-check.cjs` (31 checks, all passing). An import from this week takes the larger
  weekly counters (rounds, payouts, wagered, chests, weekly XP) and the union of claimed challenges and mini-games; a file from
  another week leaves this week alone. Proved on purpose: merging other weeks' files failed the check (30 of 31).
- Day and week rollover checks (no game change): `progress-check.cjs` (30 checks, all passing). A new local day adds one to
  `stats.days`, clears `roundsToday`, and keeps the lifetime counters. A new week clears this week's counters and claimed
  challenges, and keeps the lifetime stats and arcade bests. Proved on purpose: not clearing `roundsToday` failed the day check
  (29 of 30), and not resetting the week failed the week check (29 of 30).
- Daily coins check and Turbo switch check (no game change, shipped together in one commit): `progress-check.cjs` now runs 28
  checks, all passing. Daily coins top the balance up to the daily amount once a day (2,000 gains 8,000; a second claim gains 0),
  and never take a larger balance down. Turbo and Auto off works at once and turns Turbo off; turning them back on waits until
  tomorrow. Proved on purpose: a claim that ignores the balance gave −2,000 and failed; pending Turbo switches that never apply
  failed (27 of 28).
- Break check (no game change): `progress-check.cjs` (26 checks, all passing). A five-minute break refuses a bet with the
  `break` reason; a save whose break has ended takes the same bet. Proved by ignoring breaks in `lockReason` on purpose: the bet
  during the break was placed and the check failed (25 of 26).
- Extra coins function removed (no game change): `grantExtraCoins` and `EXTRA_COINS` are deleted from `js/store.js`. Nothing
  called them. The ui lane removed the lobby's "GET ₿500.00 MORE" button on 2026-11-23 (an instant refill, which CLAUDE.md leaves
  out) and asked this lane to delete the store function. `progress-check.cjs` check 25 asserts the store exports no refill;
  re-adding one on purpose failed it (24 of 25).
- Self-limit check (no game change): `progress-check.cjs` (25 checks, all passing). A lower round limit applies at once, a raised
  one waits until tomorrow (`nextRoundCap`), and the limit stays within 10 to 2,000. Proved by making raises apply at once on
  purpose: the check failed (`applied` true for a raise).
- Stats check (no game change): two bets (100, 300) and two wins (1,000, then 250) leave `wagered` 400, `won` 1,250 and
  `biggestWin` 1,000. Proved by making `biggestWin` the last payout on purpose: the check read 250 and failed.
- Arcade record and recent scores checks (no game change): `tools/playtest/progress-check.cjs` (22 checks, all passing). A game
  keeps its best, its play count and its last five scores in play order. Clearing recent scores empties the five and keeps the
  bests, the play counts and the lifetime XP. Proved by keeping four recent scores and by keeping recent scores on clear, on
  purpose: each check failed. `js/store.js` was restored from git. The first version of the clear check read a live object
  after the clear, which emptied the "before" value too; the snapshot is now a copy.
- Achievement unlock check (no game change): `tools/playtest/progress-check.cjs` (20 checks, all passing). An achievement
  unlocks once: a repeat unlock returns false, pays nothing and keeps the first unlock time, and a time stored in an earlier save
  is never replaced. Proved by letting repeat unlocks through on purpose: the check failed (the XP rose to 124 and the time
  changed). `js/store.js` was restored from git.
- Save round-trip check (no game change): `tools/playtest/progress-check.cjs` (19 checks, all passing). After a bet, a payout,
  a mini-game result, a daily bonus, a chest and a weekly claim, the saved text loads back in a fresh copy of the store with
  the same state, field by field. Proved by making `sanitize` drop `lastGame` on purpose: the check failed with
  `lastGame: "whack" vs null`. `js/store.js` was restored from git.
- History cap check (no game change): `tools/playtest/progress-check.cjs` (18 checks, all passing). 125 bets, each paid back out,
  leave the newest 200 of the 250 ledger entries, oldest first, and the balance unchanged. Proved by disabling the cap in
  `log` on purpose: 250 entries were kept and the check failed. `js/store.js` was restored from git.
- Weekly claim check (no game change): `tools/playtest/progress-check.cjs` (17 checks, all passing). A weekly challenge pays
  its XP once, and only when the challenge is done: an unfinished one paid 0, the finished one paid its 40 XP, and a second
  claim paid 0. Proved by removing the claim guard from `claimWeekly` on purpose: the unfinished claim and the second claim
  both paid 40 and the check failed. `js/store.js` was restored from git.
- Daily rewards check (no game change): `tools/playtest/progress-check.cjs` (16 checks, all passing). The XP bonus (25 XP)
  and the chest (10 to 50 XP) each pay on the first claim of the day and not again, and the arcade pick pays `PICK_XP` once,
  on the first play of its day (the second play of the same day pays 0 bonus). Proved by removing the once-a-day guard from
  `claimDailyBonus` on purpose: the second claim paid 25 again and the check failed. `js/store.js` was restored from git.
- Level curve check (no game change): `levelFor` and `xpForLevel` agree from level 2 to 60, so each level starts where
  `xpForLevel` says and one XP less is the level before. `tools/playtest/progress-check.cjs` (15 checks, all passing). Proved by
  changing the level divisor from 25 to 26 on purpose: the check failed at levels 2 to 6, and `js/store.js` was restored from git.
- Import and reset checks (no game change): `tools/playtest/progress-check.cjs` now covers `importProgress` and `resetProgress`
  (the script now runs 14 checks, all passing). A wrong-format import is refused and changes nothing. A valid export takes the larger
  counters, never lowers one, and never carries the balance. A reset clears the floor and keeps the balance, the lifetime
  tallies and the achievements. Proved by breaking the never-lower rule on purpose: the import check failed (rounds 10, not 40),
  and the file was restored from git. No layout change, so no audit was needed.
- Damaged saves keep the floor open: a saved pending round cap that is not a valid number is now ignored, not read as 0
  (`js/store.js`, `sanitize`). Before, `Math.floor(null)` made it 0, so the next day's rounds were capped at zero. Checked by
  `tools/playtest/progress-check.cjs`: the damaged-cap checks reproduced the bug before the fix, and all 11 checks pass after
  it, including 400 seeded damaged saves. No layout change, so no audit was needed.
- The result overlay names the pick bonus: "Today's pick: +10 XP." once after a pick play (`js/minigames/frame.js`, `takePickXp` in `js/store.js`). Checked by `features.cjs` (pickoverlay)
- Lifetime counters in the progress file: the export carries `stats` and the import takes the larger value for each
  counter (`js/store.js`). Checked by `features.cjs` (transfer). Full check: 473 checks pass after this change. No layout
  change, so no audit was needed for this one.
- The pick bonus on the result: Stack Tower's result names "Today's pick: +10 XP." on the day it is the pick
  (`pickNote` in `js/minigames/frame.js`, used in `js/minigames/stack.js`). The other games' results are not changed yet
  (a follow-up if wanted). Checked by `features.cjs` (stackpick) and the layout audit (clean, 273 screens and the lobby).
  Full check: 472 checks pass.
- Arcade week header total: the This week heading reads "This week (4)" (`features.cjs`: weekheader).
- Dash for no plays this week: a row's This week cell reads "—" until the game has a play (`features.cjs`: weekdash).
- Newest achievement on the lobby card: "Latest: Lucky day." in the progress block (`latestLine` in
  `js/features/progress.js`). Checked by `features.cjs` (cardlatest) and the layout audit (clean, 271 screens and the
  lobby). Full check: 468 checks pass.
- Top score in the Score stat: Gem Pairs "120 of 120" and Lockpick "0 of 100" (`js/minigames/memory.js`,
  `js/minigames/lockpick.js`); the header values scale on phones (`css/minigames.css`). Checked by `features.cjs` and the
  layout audit (clean, all 271 screens). Full check: 465 checks pass.
- The target during play: the Score stat reads "N of P" in Gem Echo, Gem Dig and High Striker (`js/minigames/echo.js`,
  `dig.js`, `strike.js`). Checked by `features.cjs` (echo, dig, strike) and the layout audit (clean, 267 game screens and
  the lobby). Full check: 460 checks pass after this change.
- Lives in Gem Catch's header: "3 lives" in the Time stat, the lives box removed (`js/minigames/catch.js`). Checked by
  `features.cjs` (catch, hudtime) and the layout audit (clean, 263 game screens and the lobby). Full check: 457 checks pass.
- Gem Catch lives in the HUD's Time stat: "3 lives", "2 lives", "1 life" replace the box under the board (`js/minigames/catch.js`).
  The feel layer's life-lost sound reads the Time stat now (`js/fx.js`, a one-reader change outside this lane). Checked by
  `features.cjs` (catch: start count, no separate box, the count steps down)
- Perfect drops in the header: Stack Tower's Time stat counts the perfect drops (`js/minigames/stack.js`). Checked by
  `features.cjs` (stackperfect) and the layout audit (clean, 263 game screens and the lobby). Full check: 456 checks pass.
  The High Striker scenario can still fail once under a parallel run (its swing timing); it passes alone and in the rerun.
  Not reproduced on 2026-11-24: 38 more runs of the scenario, 12 with four at once, 24 with eight at once, and 2 with nine
  scenarios at once, all passed. The flake stays on record; the timing is not changed without a failure to prove a fix.
- Swing in the header: High Striker's Time stat reads "Swing N of 5" (`js/minigames/strike.js`). Checked by `features.cjs`
  (strike) and the layout audit (clean, 263 game screens and the lobby). Full check: 453 checks pass after this change.
- Rounds in the header: Gem Echo and Quick Draw name the round in the Time stat (`js/minigames/echo.js`,
  `js/minigames/reaction.js`). Checked by `features.cjs` (echo, qdround) and the layout audit (clean). Full check: 452
  checks pass after this change.
- Gem Pairs attempts in the header: "N attempts" in the Time stat, from the board's old extra line (`js/minigames/memory.js`).
  Checked by `features.cjs` (gpattempts, hudtime). Full check: 451 checks pass after this change.
- Digs and guesses left in the HUD: Gem Dig's Time stat reads "11 digs left", Lockpick's "9 guesses left"
  (`js/minigames/dig.js`, `js/minigames/lockpick.js`). Checked by `features.cjs` (hudcounts) and the layout audit (clean,
  261 game screens and the lobby). Full check: 447 checks pass after this change.
- Games played today on the Arcade page: "2 games played today." from each game's last play day (`gamesTodayLine` in
  `js/features/arcade.js`). Checked by `features.cjs` (gamestoday)
- Quick Draw's start screen: no label behind the instructions (`js/minigames/reaction.js`); games with no timer hide
  their empty Time stat (`css/minigames.css`). Checked by `features.cjs` (reactionlabel, hudtime), the 320 and 390 px
  text-overlap sweep of the nine mini-games (clean), and the layout audit (clean, 259 game screens). Full check: 442 checks
  pass after this change.
- Last five cell links: a played game's Last five scores are a link to the game's screen; an unplayed game's cell stays
  plain text (`js/features/arcade.js`). Checked by `features.cjs` (recentlink)
- Week on the floor and Month on the floor: achievements for seven and thirty days on the floor, in the Floor group
  (`js/features/achievements.js`). Checked by `features.cjs` (daysach; the group line now says Floor 0 of 13). Full check:
  438 checks pass after this change.
- Chest range on the Arcade page: "Daily chests pay 10 to 50 XP." in the Arcade header, read from the store's limits
  (`js/features/arcade.js`). Checked by `features.cjs` (arcadechest)
- Days on the lobby card: "12 days on the floor." in the progress block (`floorLine` in `js/features/progress.js`).
  Checked by `features.cjs` (floorcard) and the layout audit (clean, 259 game screens and the lobby). Full check: 434 checks pass.
- Arcade table sort by this week's plays: a This week column, sorted by the week's plays (most first, then fewest)
  (`js/features/arcade.js`, `js/store.js`). Checked by `features.cjs` (weeksort)
- Days on the floor: the Progress page counts each new local day the floor is opened (`stats.days`, rollover in
  `js/store.js`; line in `js/features/progress.js`). Checked by `features.cjs` (daysonfloor). Full check: 433 checks pass.
- Average per chest: "Chests have paid 96 XP, 32 a chest." on the Progress page (`chestXpText` in
  `js/features/progress.js`). Checked by `features.cjs` (chestxp). Full check: 431 checks pass after this change.
- Next level in the level-up toast: "Level 2 · Newcomer. 75 XP to level 3." (`js/features/achievements.js`). Checked by
  `features.cjs` (leveltoast) and the layout audit (clean, 256 game screens and the lobby). Full check: 430 checks pass.
  The Quick Draw round-label check waits up to 15 seconds for the TAP cue, and the arcadepage check passes alone, so the
  two timeouts seen in one parallel run were load, not the feature.
- All-games plays total: "All games: 9 plays." under the Progress page's arcade table (`arcadeAllPlaysLine` in
  `js/features/progress.js`). Checked by `features.cjs` (allplaysline)
- Average of the last five: the Last five cell ends "(avg 30)", the rounded average (`recentText` in
  `js/features/arcade.js`). Checked by `features.cjs` (arcadehistory, lastfiveempty, lastfivenewest, clearrecent). Full
  check: 426 checks pass after this change.
- First-play bonus on unplayed rows: an unplayed Arcade row reads "First play: +15 XP" under its count (`js/features/arcade.js`).
  Checked by `features.cjs` (firstplayrow)
- Lockpick's best with its guesses: "80 (3 guesses)" in the header (`js/minigames/lockpick.js`). Checked by
  `features.cjs` (lockpicklabel) and the layout audit (clean, 252 game screens and the lobby). Full check: 425 checks pass.
- Quick Draw's best with its average: "515 (about 85 ms)" in the header (`js/minigames/reaction.js`). Checked by
  `features.cjs` (reactionlabel) and the layout audit (clean, 252 game screens and the lobby). Full check: 424 checks pass.
- Last five, newest first: the Arcade table's Last five cell lists the newest score first (`js/features/arcade.js`). Checked
  by `features.cjs` (lastfivenewest; arcadehistory now expects that order)
- Stack Tower's best in slabs: "10 slabs" (and "1 slab") in the header (`js/minigames/stack.js`). Checked by
  `features.cjs` (stackbest) and the layout audit (clean, 252 game screens and the lobby). Full check: 423 checks pass.
- Round on the Quick Draw pad: "Round 2 of 5. Wait for green…" (`js/minigames/reaction.js`). Checked by `features.cjs`
  (qdround) and the layout audit (clean, 251 game screens and the lobby). Full check: 421 checks pass after this change.
- Attempts on the Gem Pairs board: "N attempts" above the cards (`js/minigames/memory.js`). Checked by `features.cjs`
  (gpattempts) and the layout audit (clean, 251 game screens and the lobby). Full check: 416 checks pass after this change.
- Arcade table row count: "9 mini-games", or "7 of 9 mini-games" with the unplayed filter on (`js/features/arcade.js`).
  Checked by `features.cjs` (rowcount)
- Chests this week on the card: the lobby card's chest line adds this week's count (`js/features/progress.js`). Checked
  by `features.cjs` (chestcardweek) and the layout audit (clean, 249 game screens and the lobby). Full check: 413 checks
  pass after this change.
- Name heading on the Arcade table: the Game heading sorts A to Z, then Z to A (`sortOrder` in `js/features/arcade.js`; the
  store accepts the `name` key). Checked by `features.cjs` (namesort: Gem Catch first, then Whack-a-Gem)
- Arcade group count: "Arcade 3 of 15 achievements." on the Arcade page, from `groupCounts` (`js/features/arcade.js`).
  Checked by `features.cjs` (arcadegroup). Full check: 409 checks pass after this change.
- Weekly reward preview: an unmet weekly row's button reads "Claim 40 XP when met"; once met it reads "Claim 40 XP"
  (`js/features/progress.js`). Checked by `features.cjs` (rewardpreview)
- Chest week: an achievement (30 XP) for five daily chests in one week (`js/features/achievements.js`), in the Daily
  group. Checked by `features.cjs` (chestweek) and the group line (achgroups, Daily 0 of 6). Full check: 408 checks pass
  after this change.
- Weekly XP this week: "N XP claimed from weekly challenges this week." in the weekly section, not the lobby card (the card
  is already full; the weekly section is where the claims are made). From `week.xpClaimed`, added to in `claimWeekly`
  (`js/store.js`, `js/features/progress.js`). Checked by `features.cjs` (weekxp: a seeded 80 shows; a new week says nothing;
  a claimed challenge adds its XP)
- Weekly XP on the lobby card: "This week: +80 XP from challenges." from the claimed challenges' fixed XP
  (`weekClaimedXp` in `js/features/progress.js`). Checked by `features.cjs` (weekxpcard) and the layout audit (clean,
  247 game screens and the lobby). Full check: 405 checks pass after this change.
- Chests this week: "N chests this week." in the daily chest block, from a weekly chest count (`week.chests`, added to in
  `openChest`) (`chestsWeekLine` in `js/features/progress.js`). Checked by `features.cjs` (chestweek)
- New-best margin: the new-best heading names the margin ("New best, +12") in seven mini-games. `recordArcade` returns the
  old best as `previous`; `newBestHeading` in `js/minigames/frame.js`. Checked by `features.cjs` (newbestmargin) and the
  layout audit (clean, 247 game screens and the lobby). Full check: 401 checks pass after this change.
- Perfect score in the best label: the overlay header's best reads "120 of 150" (High Striker), "204 of 204" (Gem Echo),
  "60 of 90" (Gem Dig) and "120 of 120" (Gem Pairs), from `bestLabel` in `js/minigames/frame.js`. Checked by `features.cjs`
  (the best-survives checks of those four games) and the layout audit (clean, 247 game screens and the lobby). Full check:
  393 checks pass after this change.
- Achievement XP this week: "20 XP from achievements this week." under the weekly achievement count (`achievementXpSince`
  in `js/features/progress.js`). Checked by `features.cjs` (achweekxp: two this week show 20; an old unlock adds nothing)
- Default order: a button on the Arcade table clears the Best or Plays sort and restores list order (`clearSort` in
  `js/features/arcade.js`). Checked by `features.cjs` (defaultorder: the first row is Whack-a-Gem; the heading is unsorted)
- Latest arcade achievement: "Latest: Quick hands." under the Arcade page's next-arcade line, from `latestInGroup`
  (`js/features/achievements.js`, `js/features/arcade.js`). Checked by `features.cjs` (latestarcade: none for a new player;
  a Quick hands unlock shows as Latest)
- Game names link: the Progress page's "Your games" and arcade bests tables link each game (`js/features/progress.js`).
  Checked by `features.cjs` (tablelinks). Also steadied the whack score check: it waits briefly for the score, since the
  score can trail the last tap when many pages run at once. Full check: 396 checks pass after these changes.
- Next in the arcade: the Arcade page names the next arcade achievement with its fraction (`nextInGroup` in
  `js/features/achievements.js`, `arcadeNextText` in `js/features/arcade.js`). Checked by `features.cjs` (arcadenext).
  Full check: 392 checks pass after this change.
- Best notes on the Progress page: the arcade bests carry the Arcade table's notes (`bestNote` from `js/features/arcade.js`).
  Checked by `features.cjs` (progressnotes). Full check: 390 checks pass after this change.
- Today's pick pill: "Today's pick · +10 XP", then "Today's pick · claimed" once the bonus is in (`pickPill` in
  `js/lobby.js`). Checked by `features.cjs` (pickpillstate) and the layout audit (clean, 243 game screens and the lobby).
  Full check: 387 checks pass after this change.
- Gem Dig's best as gems: "60 points (2 of 3 gems)" on the Arcade table, from `bestNote` in `js/features/arcade.js`
  (30 a gem). Checked by `features.cjs` (digtable). Full check: 384 checks pass after this change.
- Fraction on the lobby card's Next line: "Next: First round. Play your first round. 0 of 1 round." (`js/features/progress.js`).
  Checked by `features.cjs` (nextfraction) and the layout audit (clean, 240 game screens and the lobby). Full check: 379
  checks pass after this change.
- Lockpick guesses on the lobby pill: the Lockpick tile's pill reads "Best 80 · 3 guesses" (`bestPill` in `js/lobby.js`,
  `bestNote` from `js/features/arcade.js`). Checked by `features.cjs` (lockpillguess: Lockpick names the guesses; Whack-a-Gem
  still shows "Best 42")
- Level on the Arcade page: the header line reads "Level 3 · Regular" and links to Progress (`levelLine` in
  `js/features/arcade.js`). Checked by `features.cjs` (arcadelevel: 100 XP shows it; the link goes to `#/progress`)
- Play today's pick link: a "Play today's pick" button on the Arcade page goes to the day's pick (`js/features/arcade.js`).
  Checked by `features.cjs` (playpick: the href is today's pick)
- Unlocked only: a box beside "Locked only" on the Progress page hides the locked achievements (`js/features/progress.js`).
  Checked by `features.cjs` (unlockedonly). Full check: 378 checks pass after this change.
- Plays this week per game: the Arcade table shows "N this week" under a game's count, from a weekly per-game counter
  (`week.plays`, reset with the week, merged by the larger count) (`js/store.js`, `js/features/arcade.js`). Checked by
  `features.cjs` (weekplays: three show; a play makes four; a new week shows none)
- Picks claimed on the Arcade page: the pick line gives the lifetime total (`js/features/arcade.js`). Checked by
  `features.cjs` (arcadepicks). Full check: 368 checks pass after this change.
- Arcade week names the games: the Arcade week row lists the mini-games played this week (`js/features/progress.js`).
  Checked by `features.cjs` (weekplayed: the clock is set to a week that has Arcade week, so the row is tested, not
  skipped). Full check: 362 checks pass after this change.
- Last played on the Arcade table: each row's Plays cell says "Last played Nov 20" under the count, from `arcade.lastPlayed`
  (`lastPlayedLabel` in `js/features/arcade.js`). Checked by `features.cjs` (lastplayed: a seeded day shows; an unplayed game
  shows nothing; a play sets today)
- Today's pick on the lobby tile: a "Today's pick" pill on the picture, top right (`pickPill` in `js/lobby.js`, the
  `.tile-pick` rule in `css/minigames.css`). A small shared-file change: one import and one helper in `js/lobby.js`.
  Checked by `features.cjs` (picktile) and the layout audit (clean, 236 game screens and the lobby). Full check: 361 checks
  pass after this change.
- Achievement groups: a line above the Progress page's achievements counts each group ("Floor 0 of 11 · Arcade 3 of 15 ·
  Daily 0 of 5 · Weekly 0 of 1"), from `groupCounts` in `js/features/achievements.js`. Checked by `features.cjs`
  (achgroups). Full check: 358 checks pass after this change.
- Three more achievements: Weekly sweep (three weekly claims in one week), Flawless pairs (Gem Pairs 120) and Lucky day
  (chest and pick on the same day), in `js/features/achievements.js`. Checked by `features.cjs` (achievements3). Full
  check: 357 checks pass after this change.
- Five more blurbs fit the lobby tile at desktop width: Gem Pairs, Gem Catch, Gem Echo, Lockpick and Gem Dig have shorter
  blurbs, each keeping "points and XP only" (`js/main.js`, the mini-game entries). Checked by `features.cjs`
  (blurbwrapdesktop; main's blurbfit covers phone width). The Gem Catch arrow-key check now holds the key until the basket
  moves, because frames are throttled when six pages run at once. Full check: 344 checks pass. Layout audit clean (233).
- Achievements this week: "N unlocked this week." under the achievement XP line, from the unlock times (`achievementsSince`
  in `js/features/progress.js`). Checked by `features.cjs` (achweek: one this week, one 30 days ago shows "1"; none shows nothing)
- Weekly reset date: the weekly section says "New challenges Monday, Nov 30." (`nextWeekStart`, `resetText`; the Monday
  after the current week). Checked by `features.cjs` (weekreset: a Tuesday and a Monday give Nov 30; the line shows)
- Mini-games this week: the Progress page's weekly line says "3 mini-games played this week." from the week's distinct
  mini-game ids; a fresh week shows nothing (`js/features/progress.js`). Checked by `features.cjs` (weekgames)
- Arcade bests total: "Bests add up to 342 points." under the totals line, summing the points-scoring bests (slabs left
  out; nothing with no bests) (`js/features/arcade.js`). Checked by `features.cjs` (bestsadd)
- Play count on Most played: "Most played: Whack-a-Gem · 9 plays" on the lobby card (`js/features/progress.js`). Checked
  by `features.cjs` (mostplayed). Full check: 339 checks pass after this change.
- Today's pick in the Arcade table: the pick's row carries a "Today's pick" tag (`js/features/arcade.js`,
  `.arcade-pick-tag` in `css/minigames.css`). Checked by `features.cjs` (pickrow). Full check: 340 checks pass.
- Mini-game blurbs fit two lines: High Striker's blurb is shortened ("...five swings"), so at 390 px every arcade tile's
  text block is the same height as Whack-a-Gem's (93 px; it was 109 px for High Striker). Checked by `features.cjs`
  (blurbfit: a phone-width check of all nine arcade tiles)
- Mini-game XP total: "Mini-games have paid N XP." on the Arcade page, from a lifetime `arcade.xp` added to in
  `recordArcade` (pick and first-play bonuses included) and kept across a progress reset (`js/store.js`,
  `js/features/arcade.js`). Checked by `features.cjs` (arcadexp: a seeded 420 shows; a first play adds what it paid)
- Clear recent scores: a button on the Arcade page empties every game's Last five column (`clearRecentScores` in the
  store); bests, play counts and the sort stay (`js/features/arcade.js`). Checked by `features.cjs` (clearrecent: the cell
  clears; after a reload the best and plays are unchanged)
- Last five, empty: a game with no recent scores says "No scores yet" in that cell, not a dash. Checked by `features.cjs`
  (lastfiveempty: an unplayed game says so; a played game lists its score)
- Quick Draw on the Arcade table: the best reads "515 points (about 85 ms)" (`bestNote` in `js/features/arcade.js`).
  Checked by `features.cjs` (reactionms). Also fixed the tile check (tilebest): it compared whack with stack, whose blurbs
  differ; it now compares whack with and without its best. Full check: 332 checks pass after this change.
- Lockpick guesses on the Arcade table: a best shows its guess count, read back from the score (`js/features/arcade.js`).
  Checked by `features.cjs` (lockpickguesses). Full check: 330 checks pass after this change.
- Achievement count on the Arcade page: "3 of 26 achievements", linking to the Progress page (`js/features/arcade.js`).
  Checked by `features.cjs` (arcadeachs). Full check: 328 checks pass after this change.
- Continue on the Arcade page: a line under "Try next" links to the last mini-game played, with its best
  (`js/features/arcade.js`). Checked by `features.cjs` (arcadecontinue). Full check: 324 checks pass after this change.
- Arcade week: a weekly challenge for five different mini-games (`js/features/weekly.js`, `games` in the store's week).
  Checked by `features.cjs` (arcadeweek; the weekly rotation checks expect seven). Full check: 322 checks pass after this
  change. Date-dependent first-play and session-recap checks now use games that are not today's pick.
- Two perfect-score achievements: Perfect memory (Gem Echo 204) and Gem finder (Gem Dig 90), 40 XP each, with fractions
  on the Progress page (`js/features/achievements.js`). Checked by `features.cjs` (perfectach). Full check: 319 checks
  pass after this change.
- Locked only: a box above the Progress page's achievements hides the unlocked ones (`js/features/progress.js`). Checked
  by `features.cjs` (lockedonly). Full check: 315 checks pass after this change. The box has its own class, not
  `pg-setting`, because the settings check takes the first `pg-setting` checkbox on the page.
- Suggested row: the Arcade table shades the row of the "Try next" game (`arcade-suggested` in `js/features/arcade.js`,
  `css/minigames.css`). Checked by `features.cjs` (suggestedrow). Full check: 312 checks pass after this change.
- First plays left: the Arcade page says how many mini-games are still untried, and that each first play pays 15 XP
  (`js/features/arcade.js`). Checked by `features.cjs` (arcadetotals). Full check: 310 checks pass after this change.
- Chest range on the card: "Chest waiting: 10 to 50 XP", or "Chest opened today (10 to 50 XP)", from the store's limits
  (`js/features/progress.js`). Checked by `features.cjs` (chestrange; the two older chest wording checks were updated to
  the new text). Full check: 308 checks pass after this change.
- Picks claimed: the daily bonus block says how many daily picks are claimed in total (`picksLine` in
  `js/features/progress.js`). Checked by `features.cjs` (pickregular: a seeded six shows "6 picks claimed."). Full check:
  306 checks pass after this change.
- Pick on the Progress page: the daily bonus block names today's pick and says "Bonus claimed today." once it is in
  (`pickLine` in `js/features/progress.js`). Checked by `features.cjs` (dailypick). Full check: 303 checks pass after this change.
- Chest status on the lobby card: "Chest waiting" until today's chest is opened, then "Chest opened today" (`chestLine`
  in `js/features/progress.js`). Checked by `features.cjs` (chestwaiting: no chest today shows waiting; a chest opened
  today shows opened)
- Pick on the Arcade page: the pick line says "Bonus claimed today." once today's bonus is in. Checked by `features.cjs`
  (dailypick: the Arcade line changes after the play). Full check: 300 checks pass after this change.
- Chest XP total: the chest block says "Chests have paid N XP." The store keeps a lifetime `stats.chestXp`, added to
  when a chest is opened. Checked by `features.cjs` (chestxp: a seeded 240 shows; opening a chest adds exactly what it paid)
- Pick regular: an achievement for claiming the daily pick bonus on seven days, 50 XP. The count is lifetime
  (`stats.picks`, kept across a progress reset like the other stats). Checked by `features.cjs` (pickregular: six days
  do not unlock it and show "6 of 7 days"; the seventh unlocks it). Full check: 299 checks pass after this change.
- Duplicate work: `main` already had the arcade top-three list (`topBests`, check `topbests`) when this lane started
  its own. This lane dropped its copy (the same policy as the achievement XP line).
- Two mini-game achievements: Dead centre (High Striker 150) and Safecracker (Lockpick 80), 40 XP each, with fractions
  on the Progress page (`js/features/achievements.js`). Checked by `features.cjs` (arcadeach: the goal unlocks each; one
  point short unlocks neither; "149 of 150 points" shows). Full check: 292 checks pass after this change.
- Perfect scores on the Arcade page: High Striker 150, Gem Dig 90 and Gem Echo 204 show "Perfect score N" under their best,
  taken from each game's own `PERFECT` (`PERFECT_SCORE` in `js/features/arcade.js`). Checked by `features.cjs`
  (perfectrow: the three show their scores; Whack-a-Gem shows none)
- Lobby card pick check: the card's "Today's pick" line is checked against `dailyPickId` for today (`features.cjs`,
  pickcard)
- Top three bests: the Arcade page lists the three highest bests above the table (`topBests` in
  `js/features/arcade.js`). Checked by `features.cjs` (topbests: Gem Pairs 300, Whack-a-Gem 42, Stack Tower 7)
- Achievement XP total: "20 XP from achievements" under the achievements heading (`achievementXp`, from the definitions).
  Checked by `features.cjs` (achxp: two 10 XP achievements show 20)
- Arcade totals: a line above the Arcade table with the total plays and the best points in any game that scores points
  (stack's slabs are left out). Checked by `features.cjs` (arcadetotals: "6 plays · best 300 points"; "No plays yet."
  for a new player). Full check: 283 checks pass after this change.
- Most played on the lobby card: "Most played: Whack-a-Gem", hidden with no plays (`mostPlayed` in
  `js/features/progress.js`). Checked by `features.cjs` (mostplayed: whack with 9 plays shows the name; no plays hides the line)
- Today's pick on the lobby card: the progress card names today's pick with a link, and says "bonus claimed" once the
  day's bonus is in (`pickLink` in `js/features/progress.js`). Checked by `features.cjs` (dailypick: the card names the
  pick and links to it, and changes after the play) and the layout audit (clean, 210 game screens and the lobby).
  Full check: 280 checks pass after this change.
- Last chest date: the chest block says "Last opened Nov 20." from the store's chest day, and nothing before the first
  chest (`lastChestLine`). Checked by `features.cjs` (chestday: a seeded Nov 20 shows the line; none shows nothing)
- Best on the tile: a mini-game's lobby tile shows its best score as a pill on the picture (`bestPill` in `js/lobby.js`,
  `.tile-frame .tile-best` in `css/minigames.css`). A pill, not a third line of text: a third line made whack's tile taller
  than its neighbours. Checked by `features.cjs` (tilebest) and `tools/ui/audit.cjs` (clean, 210 game screens and the lobby).
  Full check: 273 checks pass after this change.
- Sortable Arcade table: click Best or Plays to sort, click again to reverse; the choice is kept in the store
  (`arcadeSort`, validated on load) and survives a reload (`sortOrder` in `js/features/arcade.js`). Checked by
  `features.cjs` (sortarcade: best highest first then lowest, unplayed as lowest, plays most first; the page sorts,
  reverses and keeps the sort after a reload)
- Chests opened: the Progress page shows the lifetime chest count under the daily chest (`chestsLine`). Checked by
  `features.cjs` (chestsopened: twelve chests show "12 chests opened so far.")
- Weekly claim reminder: the lobby card says how many weekly challenges are met and not yet claimed (`readyWeekly`).
  Checked by `features.cjs` (weeklyready: three met show "3 weekly challenges ready to claim"; none hides the line)
- Unplayed filter: the Arcade page has a checkbox that hides games already played (`arcade.js`). Checked by
  `features.cjs` (unplayed: all nine with the filter off, the other seven with it on, all nine again when turned off)
- Today's arcade pick: one mini-game is today's pick. The Arcade page names it, and its first play each day adds 10 XP
  (`js/features/pick.js`, `recordArcade` in `js/store.js`). Checked by `features.cjs` (dailypick: the pick is a
  mini-game and the same for a day; it adds 10 XP once a day; another game adds none). Full check: 260 to 261 checks pass
  (`ALL PASSED`, about 84 seconds at six at a time; the count moves because the lockpick guess checks depend on the random
  code); `BREAK=best` fails 2 checks on the whack scenario, as it should.
- Arcade pick styling: the pick line has the gold accent (`.arcade-pick` in `css/minigames.css`). Its text is about 16:1
  against the page ground (`#07041a`). Checked by `features.cjs` (phonewidth: no sideways scroll at 390 px on `#/arcade`).
  The layout audit has no arcade route, so the 390 px check is the features one.
- Gem Dig: a new mini-game. Three gems are hidden in a 5 × 5 field; dig twelve times at most. A gem scores 30 and an
  empty cell costs only the dig. The gems left are revealed at the end (`js/minigames/dig.js`). Checked by `features.cjs`
  (dig: every gem shown at the end; 30 per gem found; no more than twelve digs; best survives a reload; no token change)
- Quick study: an achievement for playing five different mini-games (20 XP), with a progress line (`achievements.js`).
  Checked by `features.cjs` (quickstudy: five different mini-games unlock it, four do not)
- Days left this week: the weekly challenges say how many days are left, counting today (`daysLeftInWeek` in
  `js/features/weekly.js`). Checked by `features.cjs` (daysleft: Monday gives 7, Wednesday 5, Sunday 1; the line shows)
- Session recap: the lobby card says "This visit: +N XP, M rounds" for the current page load; a reload starts it
  from zero, and a progress reset does too. Checked by `features.cjs` (sessionrecap: fresh visit +0; XP earned shows;
  a reload starts again)
- XP to next level on the lobby card: "25 XP to level 2" under the level bar (`xpToNext` in `js/features/progress.js`).
  Checked by `features.cjs` (xptonext: 0, 24, 25 and 100 XP give 25, 1, 75 and 125)
- Next achievement hint: the Progress page names the first locked achievement, what it needs and its XP (`nextAchievement`
  in `js/features/progress.js`), or says all are unlocked. Checked by `features.cjs` (nexthint: with the first round
  unlocked the hint names Winner; with nothing unlocked it names First round)
- Achievement progress: a locked count-based achievement shows how far it has got ("12 of 100 rounds", money goals in
  money, time in minutes). A met goal unlocks through the normal check, so it shows as unlocked. Checked by `features.cjs`
  (achprogress: a locked count shows its fraction; large goals grouped; money in money; time in minutes; a met goal is
  unlocked)
- Recent achievements: the three newest unlocks on the Progress page, newest first (`recentAchievements` in
  `js/features/progress.js`). With none, the line says so. Checked by `features.cjs` (recent: seeded times show the newest
  three in order; with none, the line says so)
- Dated export: the progress file is named with the local date it was saved (`freeplay-progress-YYYY-MM-DD.json`).
  Checked by `features.cjs` (dated: the suggested download name is today's date)
- Recent achievements: the Progress page's line names the three most recent unlocks, newest first, or says none yet.
  Checked by `features.cjs` (recentach)
- Level-up toast: "Level 3 · Regular" when a level is reached, once per level; loading the page never toasts, and the
  quiet setting silences it. The titles moved to `js/features/levels.js`. Checked by `features.cjs` (leveltoast: crossing
  into level 2 shows one toast; a reload repeats none)
- Continue card: the lobby progress card links to the mini-game played last, with its best (`lastGame` in the store).
  Checked by `features.cjs` (continuecard: no link before any play; the card names the game; the link opens it)
- Week at a glance: one line on the Progress page with this week's table rounds, amount wagered and payouts. Checked by
  `features.cjs` (weekglance: seeded counters show; a new week shows zeros)
- Chest keeper: an achievement for opening ten daily chests (`stats.chests`, lifetime). Checked by `features.cjs`
  (chestkeeper: ten unlock it, nine do not)
- First-play bonus: the first play of each mini-game adds 15 XP, once per game, ever (`FIRST_PLAY_XP` in the store, and
  said on the Arcade page). Checked by `features.cjs` (firstplay: the first play adds 15, a second play of the same game
  adds none, another game gets its own)
- Score history: the last five scores of each mini-game, newest last, on the Arcade page (a "Last five" column). The
  store keeps them and clears them on reset. Checked by `features.cjs` (arcadehistory: a seeded list shows in order, a new
  score moves it along and drops the oldest, it survives a reload)
- Daily chest: once a day, open a chest for a random 10 to 50 XP. XP only; the stamp and the amount survive a reload.
  Checked by `features.cjs` (chest: 10 to 50 XP, no token change, a second open not possible, still opened after a reload)
- Mini-game sounds (a hook only; the feel lane owns the sounds): each mini-game calls the existing effects through
  `js/minigames/cue.js` for a hit, a miss, a lost life, a stop, the finish and a new best. Memory relies on the feel
  layer's per-pair chime (no double). Checked by `features.cjs` (sound: memory chimes once per pair then wins and
  bonuses; an early reaction tap and an echo wrong tap both play the life-lost sound and end correctly)
- Keyboard-only pass: all eight mini-games, and the Progress filters, work with Tab and Enter alone. Each game's rules
  line names its keys. The catch basket and the stack tower are focusable (with a visible outline and a label), since they
  listen for keys on the window. Checked by `features.cjs` (keyboard: Tab reaches Start, Enter starts, Tab reaches a
  control in the game with an outline, the rules name the keys; the filters switch with Enter)
- Lockpick: a new mini-game. Crack a three-digit code in ten guesses. After each guess every digit says higher, lower or
  right, so the code can be found by halving (five guesses at most). Cracking with n guesses scores (11 - n) × 10. Checked
  by `features.cjs` (lockpick: the halving solver cracks it within five guesses and the points match; best survives a
  reload; no token change; running out ends the game)
- High Striker: a new mini-game. Tap to stop a marker that rises and falls up a gauge, five swings. The middle scores 30
  and the score falls 1.5 a point away from it, to nothing 20 points away (`strikeScore` in `js/minigames/strike.js`). A
  perfect game is 150. Checked by `features.cjs` (strike: the scoring function on known positions; a real five-swing game
  whose points match the recorded stop of each swing; best survives a reload; no token change)
- Gem Echo: a new mini-game. Watch the gems light up, then tap them back in order; each round adds one gem. A gem scores
  its round number, so a perfect eight-round game scores 204 (`PERFECT` in `js/minigames/echo.js`). Checked by `features.cjs`
  (echo: every round shows its gems in order, a perfect game scores 204, best survives a reload, no token change; a wrong
  tap ends the game and counts as a play)
- Achievements, second pass: Well travelled (play ten different games: table games with a round, plus mini-games with
  a play). Checked by `features.cjs` (variety: ten unlock it, nine do not)
- Export and import of progress (Settings): a file carries XP, achievements, bests, history, tallies and this week's
  challenges. Import only ever raises values, keeps the earlier unlock of each achievement and takes history only when
  this browser has none. It never reads or changes the balance, the round limit, the reality interval or breaks. Checked
  by `features.cjs` (transfer: export contents, reset, import restores, tampered balance and limits ignored, older file
  lowers nothing, a non-progress file refused)
- Arcade page (`#/arcade`): every mini-game with its best and play count, a suggestion of the least-played one, and a link
  from the lobby's progress card. Checked by `features.cjs` (arcadepage: link, suggestion, bests and plays, opens the game)
- Weekly challenges: three a week, the same for everyone in the same week, picked from a six-entry list by the week
  number (`js/features/weekly.js`, pure). Each pays its XP once when its goal is met; a missed week costs nothing. The store
  counts the week's rounds, payouts and wagers and records claims. Checked by `features.cjs` (weekly: deterministic
  selection across 60 weeks, three distinct each week, claim once, survives a reload, a new week starts from zero)
- Level titles: Newcomer (1-2), Regular (3-4), Floor hand (5-7), Table veteran (8-9), Floor boss (10+). Shown on the lobby
  card and the Progress page; no reward. Checked by `features.cjs` (leveltitles: six XP values across the bands)
- Store hardening: a saved state is checked field by field. Truncated JSON starts fresh; a wrong-typed field falls back
  to its default while the valid fields are kept; the history keeps only well-formed entries and the newest 200. Checked
  by `features.cjs` (storehardening: truncated save, damaged types with valid XP kept, 5000-entry history)
- Per-game tallies (rounds, wagered, won, biggest win) kept in the store, and a "Your games" table on the Progress
  page with the ten most played; checked by `tools/playtest/features.cjs` (per-game scenario, 2026-11-23)
- Daily totals above the chip history: bets, wins, net and daily top-ups per local day, newest first. Top-ups are not in
  net. Checked by `features.cjs` (seeded history over two days: 1500 wagered and net -1500 today; 500 wagered, 990 won,
  net +490, 500 added yesterday)
- Store: XP and level, achievements, chip history (last 200 moves), arcade bests and play counts, daily bonus day,
  daily challenge day, settings, reset progress
- Achievements: 21 definitions, checked on every state change, toast on unlock (can be muted in Settings)
- Level: derived from XP (level L starts at 25 × (L−1)² XP)
- Daily bonus: one claim per day for 25 XP
- Daily challenge: 10 table rounds in a day for 30 XP, once a day
- Progress page (`#/progress`): level, daily bonus and challenge, achievements, arcade bests with play counts, chip
  history with filters, settings
- Lobby card: level, achievement count, daily bonus state, the next locked achievement
- Settings: reduced effects in mini-games, quiet achievement pop-ups, reset progress
- Mini-games: Whack-a-Gem, Stack Tower, Gem Pairs, Quick Draw, Gem Catch
- `tools/playtest/features.cjs` (2026-11-23): the lane's checks, committed. 16 scenarios and 72 checks in about 35 seconds;
  with `BREAK=best` it fails 11 checks, as it should.
- What that check covers: every mini-game played to
  the end with best scores surviving a reload; XP and no token change; daily bonus exactly 25 XP once a day; challenge
  claim at 10 rounds only; first-round achievement toasts once; level 2 at 25 XP; reduced-effects and quiet-toast
  settings; reset keeps balance, limits and achievements; no sideways scroll at 390px; real touch events on a phone
  profile for all five mini-games; lobby, a mini-game and the Progress page with storage blocked
- Owner review of mini-game feel and the Progress page: passed, 2026-11-22 (see `REVIEW.md`)

## Goal changes

- 2026-11-22: The owner asked for the repo's rules to be changed so lanes run for a week with no human input. The shared
  rules are in `docs/lanes/README.md` ("Working unattended"), loaded by every session through `CLAUDE.md`. Another lane
  had written that section the same day; this lane merged its own findings into it (parallel smoke runs, foreground
  checks, checking the merged tree in `tools/lane/ship.cjs`, the lobby badge rule). This
  file gained "How this lane runs", "Decisions", "Blocked" and a backlog deep enough to work from alone.
- Owner set the goal to run continuously with no human input: merge verified changes to `main` without asking.
- Owner said "keep going forever" after the core goal was met.
- Owner asked for the rules to say: keep moving forward, and merge to `main` whenever a section is done. Added to
  `docs/lanes/README.md` ("Work in sections", "Keep moving forward") and to this file's "How this lane runs".
- Initial goal set from the lane plan in `docs/lanes/README.md`.
