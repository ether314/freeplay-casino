# Lane: features

## Goal

Give players reasons to come back. Small skill or arcade mini-games, plus platform features: achievements, a player
level, a daily bonus, chip history and settings. Everything stays play money and local-only.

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

The lane's own check is `node tools/playtest/features.cjs` (16 scenarios, 72 checks, about 35 seconds). Run it before
every ship that touches `js/store.js`, `js/features/` or `js/minigames/`, and add a scenario for each new feature.
`BREAK=best node tools/playtest/features.cjs` must fail: it proves the check still notices a broken store.

## Design rules this lane keeps

- Mini-games and the daily bonus pay **XP and arcade points, never dollar tokens**. Tokens keep their one daily top-up
  and no instant refill, so the play-money guardrails in the README still hold.
- **No streak bonuses.** The README lists them as left out on purpose.
- Achievements are permanent. "Reset progress" clears XP, level, chip history, arcade bests and the daily bonus
  day. It does not touch the balance, limits, breaks or lifetime stats, so it cannot be used to get around self-limits.
- Mini-games do not change the balance or the daily round count. They are still blocked by the same lock screen as
  the tables (break, daily limit, out of tokens), because the floor closes as a whole.
- Arcade mini-games use `Math.random`. They pay no money, so they do not need the money RNG in `js/rng.js`.

## Backlog (open, top first)

Each item is one cycle and names the check that proves it.

- [ ] **XP to next level.** The lobby progress card and the Progress page show how much XP the next level needs. Check:
      a pure helper gives the right remainder at level boundaries (0, 24, 25, 100 XP).
- [ ] **Days left this week.** The weekly challenges section says how many days are left in the week. Check: the helper
      gives 7 on the first day, 1 on the last, and the label reads correctly for each.
- [ ] **Quick study.** An achievement for playing five different mini-games. Check: five seeded mini-game plays unlock
      it, four do not.
- [ ] **Achievement progress.** A locked count-based achievement shows its progress ("12 of 100 rounds"). Check: seeded
      rounds show the right fraction on the Regular and Old hand cards; a met goal shows as unlocked, not as a fraction.
- [ ] **Session recap.** The lobby card shows what this visit has added so far ("This visit: +40 XP, 6 rounds"), reset when
      the page is reloaded fresh. Check: seeded session counters show; a reload starts the recap from zero.
- [ ] **Gem Dig.** New mini-game: a 5×5 field of cells with three hidden gems; dig cells with 12 digs. A gem is worth 30,
      a dig that finds nothing costs nothing. Check: a scripted dig on the known gem cells scores 90, and a dig that
      finds nothing adds nothing.
- [ ] **Whole-lobby smoke.** `GAMES=all SMOKE_JOBS=12 SMOKE_STRICT=1 node tools/playtest/smoke.cjs`, at most once every
      few hours. Record the result under "Whole-lobby runs" below. This item stays open.

## Decisions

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

## Blocked

Nothing is blocked.

## Whole-lobby runs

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
