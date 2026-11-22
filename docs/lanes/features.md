# Lane: features

## Goal

Give players reasons to come back. Small skill or arcade mini-games, plus platform features: achievements, a player
level, a daily bonus, chip history and settings. Everything stays play money and local-only.

Owns: `js/store.js`, `js/features/`, `js/minigames/`, `css/minigames.css`.
Does not touch: `js/games/` (except adding a hook), `css/app.css`, `js/audio.js`.

Done when each mini-game and feature works in the lobby, survives a page reload, and passes `tools/playtest/smoke.cjs`.

## Design rules this lane keeps

- Mini-games and the daily bonus pay **XP and arcade points, never dollar tokens**. Tokens keep their one daily top-up
  and no instant refill, so the play-money guardrails in the README still hold.
- **No streak bonuses.** The README lists them as left out on purpose.
- Achievements are permanent. "Reset progress" clears XP, level, chip history, arcade bests and the daily bonus
  day. It does not touch the balance, limits, breaks or lifetime stats, so it cannot be used to get around self-limits.
- Mini-games do not change the balance or the daily round count. They are still blocked by the same lock screen as
  the tables (break, daily limit, out of tokens), because the floor closes as a whole.
- Arcade mini-games use `Math.random`. They pay no money, so they do not need the money RNG in `js/rng.js`.

## Backlog

- [x] Store: XP and level, achievements, chip history (ledger), arcade bests, daily bonus day, settings, reset progress
- [x] Achievements: 16 definitions, checked on every state change, toast on unlock
- [x] Level: derived from XP (level L starts at 25 × (L−1)² XP)
- [x] Daily bonus: one claim per day for XP, shown on the Progress page
- [x] Chip history: last 200 bets, wins, claims, newest first, on the Progress page
- [x] Settings: reduced effects in mini-games, reset progress
- [x] Whack-a-Gem: 30-second mini-game, gems, a crown, bombs
- [x] Stack Tower: a stacking game, drop on the beat, cut the overhang
- [x] Per-game play counts in the Arcade bests table; browser-checked (seeded count shows, a full Quick Draw game counts 1)
- [x] Daily challenge: 10 table rounds in a day for 30 XP, once a day; browser-checked (9 vs 10 rounds, claim once, survives reload)
- [x] Lobby card names the next locked achievement; browser-checked
- [x] Gem Catch: continuous control (mouse, touch drag, arrow keys), three lives; Steady basket achievement at 150; browser-checked (keys move the basket, lives drain, catching scores, XP not tokens, best survives reload)
- [x] Sampler achievement: play all four mini-games once; browser-checked
- [x] Chip history filters on the Progress page (All, Bets, Wins, Daily tokens); browser-checked
- [x] Quiet achievement pop-ups setting (achievements still recorded, XP still counts); browser-checked, persists after reload
- [x] Arcade bests table on the Progress page: best per mini-game and total plays (browser-checked at 390px)
- [x] Quick Draw: reaction test, five rounds, tap on green; browser-checked (early-tap restart, scoring, reload, 390px)
- [x] Gem Pairs: a memory match, 4×4, eight pairs; fewer attempts score more; browser-checked to a perfect run
- [x] Browser-checked: both mini-games play to the end and keep best scores across reloads; the daily bonus adds exactly 25 XP
      and no tokens; the first-round achievement toasts once and not again after reload; level 2 appears on the lobby card
      at 25 XP; the reduced-effects setting reaches the mini-game frame; reset keeps balance, limits and achievements
- [x] Phone width (390px): no sideways scroll on the lobby, Progress, Whack-a-Gem or Stack Tower (headless, not a real phone)
- [x] Touch input (headless, phone profile with real touch events): Whack-a-Gem, Stack Tower, Gem Pairs and Quick Draw respond to taps; no sideways scroll at 390px
- [x] Storage blocked (private-window case): lobby, a mini-game and the Progress page render and play with no page errors; progress is kept in memory for that visit only
- [x] Mini-game feel and the Progress page: owner review passed, 2026-11-22 (see REVIEW.md)

## Goal changes

- Owner set the goal to run continuously with no human input: keep merging verified changes to `main` without asking, and handle review questions from the evidence, recorded in REVIEW.md. The lane keeps adding small features that give players a reason to return, and records each one here.

- Owner said "keep going forever" after the core goal was met. The lane keeps adding small, verified mini-games and features, and records each one here. Feel and real-phone checks stay with a person.

- Initial goal set from the lane plan in `docs/lanes/README.md`.
- Decision: the daily bonus is XP, not tokens, and there are no streaks (see the design rules above). This follows
  from the README's "left out on purpose" list.
