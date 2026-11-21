# Changelog

Every merge adds an entry here: what changed, how it was checked, and what has not been checked. Return figures are
long-run averages. "Exact" means every outcome was enumerated; "simulated" means a Monte Carlo run, with its noise stated.

## Features lane: mini-games and player progress

### Added: arcade mini-games (points and XP only, no tokens)

- **Whack-a-Gem:** nine holes, 30 seconds. Gems are worth 10, crowns 30, bombs cost 15. Misses are free.
- **Stack Tower:** drop each slab on the one below. The overhang is cut away, a perfect drop keeps its full width, and a
  miss ends the tower. Press, tap or Space to drop.
- **Gem Pairs:** a 4×4 memory game with eight pairs of the casino symbols. Fewer attempts score more (120 for a perfect run).
- **Quick Draw:** five rounds of tap-on-green. Tapping early restarts the round. Score is 600 minus your average reaction in ms.
- **Settings:** a "Quiet achievement pop-ups" switch. Achievements are still recorded and their XP still counts.
- **Progress page:** the Arcade bests table shows how many times each mini-game has been played.
- **Daily challenge:** play 10 table rounds in one day to claim 30 XP, once a day. Mini-games do not count.
- **Lobby:** the progress card names your next locked achievement.
- **Progress page:** chip history can be filtered to All, Bets, Wins or Daily tokens.
- **Progress page:** an Arcade bests table lists each mini-game's best score and the total number of plays.
- All four are in the lobby under a new **Arcade** filter, keep their best score across reloads, and respect the same
  break and limit lock as the tables.

### Added: progress

- **Progress page** (`#/progress`, also linked from a card at the top of the lobby): level and XP bar, the daily bonus,
  20 achievements (Sharp eyes for Gem Pairs, Lightning for Quick Draw, Sampler for playing all four mini-games), and chip history (the last 200 bets, wins and daily top-ups, with the game each one was placed in).
- **Level:** one XP per round, plus XP from mini-games and achievements. Level L starts at 25 × (L−1)² XP.
- **Daily bonus:** one claim a day for 25 XP. It is XP, not tokens, and there are no streaks.
- **Achievements** are permanent. Each one grants a little XP, and a toast announces it when it unlocks.
- **Settings:** fewer flashes and shakes in mini-games (the system reduce-motion setting is always honoured), and
  **Reset progress**, which clears XP, level, chip history, arcade bests and the daily bonus day. It keeps the balance,
  limits, breaks, lifetime stats and achievements.

### How it was checked

- `tools/playtest/smoke.cjs` on Whack-a-Gem, Stack Tower, Dice Roll and Blackjack: no page errors.
- A headless-browser run of the features (not committed): both mini-games play to the end, best scores survive a reload,
  the daily bonus and Progress page work, reset keeps the balance and limits, and the new screens have no sideways scroll
  at 390px.

### Not checked

- Nobody has played either mini-game for feel. Timing, hit size and the Stack Tower drop window need a person (see `REVIEW.md`).
- The Progress page has not been checked on a real phone.

## PR 1: new games, rebalanced slots, themed machines, 3D asset pipeline

### Added: table games (each has a math check in `tools/`)

| Game | Return | Check |
|---|---|---|
| Dice Roll | 96% at every win chance | exact, `tools/simulate-dice.mjs` |
| Crash | 96% at every cash-out target | simulated, `tools/simulate-crash.mjs` |
| High-Low | 96% on every call (ties counted) | exact, `tools/simulate-hilo.mjs` |
| Scratch Card | 96% | exact, `tools/simulate-scratch.mjs` |
| Plinko | 96% | exact, `tools/simulate-plinko.mjs` |
| Mines | 96% at every cash-out point | exact, `tools/simulate-mines.mjs` |
| Keno | 96% | exact, `tools/simulate-keno.mjs` |
| Horse Race | 96.0000% (one in six, win returns 5.76x) | exact, `tools/simulate-horses.mjs` |
| Chuck-a-luck | 96.0000% (one match 1:1, two 2:1, three 11.36:1) | exact, `tools/simulate-chuck.mjs` |
| Dragon Tiger | 96.15% (a tie returns half the stake) | exact, `tools/simulate-dragon.mjs` |

### Added: player-favoured games (return above 100%, marked in the lobby)

Boost Dice, Coin Flip and Lucky Wheel at 102% (exact, `tools/simulate-bonus.mjs`), Gem Rush Boost at exactly 102.0000%
and Vault Rush Boost at about 102%. The "Your numbers" note says these pay back more than they take.

### Changed: slots rebalanced for high volatility

- **Gem Rush and Gem Rush 3D:** exactly 99.0000%, from enumerating all 79,235,168 reel-stop combinations
  (`tools/simulate-slots-exact.mjs`). Cherry and lemon no longer pay on three of a kind. Hit rate fell from about 36% to
  about 25%. The top prize is 25,718 per line bet for five wild crowns.
- **Vault Rush:** line pays are exact at 67.514%. The Hold & Win bonus is simulated at about 31.5% (grand prize 257x the
  bet, round coin values), so the total is about 99%, within about 0.1 points. An exact figure would need the bonus
  enumerated too.

### Added: themed machines

- **Seven Deadly Sins:** one slot machine per sin on the Gem Rush engine, with its own colours, its own scatter seal and its own halo wild.
  They share the same nine symbols and the same 99% paytable, so the odds are identical. No demonic imagery.
- **Pretty Girls:** illustrated heroines in clothing (mage, archer, explorer, chef, astronaut, musician, painter), a queen
  wild and a star scatter. 99%, same paytable.
- **Gem Rush 3D HD:** the 3D reels with every symbol rendered from a Blender model.

### Added: sound, interaction and layout

New synthesized effects (coin flip, dice tick, bust, cash-out, scratch). Space is the main action on the new games.
A visible keyboard focus ring. The background gradient no longer stops at the first screen height on long pages.

### Added: asset and test tooling

- `tools/assets/`: Blender (via the `bpy` package) builds the gem, coin, star, seven, crown and gold-bar models as
  `.glb` files in `assets/3d/` and renders sprites to `assets/symbols-3d/`. `tools/assets/gimp/polish.sh` polishes a
  sprite with GIMP in batch mode.
- `tools/playtest/smoke.cjs` plays rounds on any game in a headless browser and reports page errors.
  `tools/playtest/bonus.cjs` forces a Hold & Win round on the 3D Vault Rush and screenshots it frame by frame.

### How it was checked

- Math: the `tools/simulate-*.mjs` scripts above. All return figures match the stated values.
- Static: every import, stylesheet link, asset path and lobby tile resolves.
- Browser (headless Chromium): the lobby and every new game screen load without console errors. Each game takes rounds
  without page errors, including all seven sin machines, Gem Rush 3D HD and Pretty Girls (6 rounds each, 4 on HD). A forced Hold & Win round on the 3D Vault Rush was played through: reels spin, eight coins trigger
  the feature, the board fills, the reels return and the win is paid. Screenshots are in `screenshots/`.

- Motion (measured, not watched): frame-to-frame change in the 3D reel area during a forced Hold & Win round is high for
  the first few half-second frames (the reels spinning), drops to near-still as the reels stop, then rises again for the
  bonus animation. A person still needs to watch it.

### Not verified

- Sound: nobody has listened to the new effects or the music on the new screens.
- Motion: spin and reveal animations were measured from still frames, not watched as motion.
- Touch devices and phone widths beyond what the layout CSS implies.
- The 3D and flat symbol art mix on the HD reels, and the shared regular symbols on the seven sin machines.
- The boosted Vault Rush bonus (about 102%) and the default Vault Rush bonus are simulated, not exact.
