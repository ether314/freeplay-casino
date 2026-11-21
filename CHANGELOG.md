# Changelog

Every merge adds an entry here: what changed, how it was checked, and what has not been checked. Return figures are
long-run averages. "Exact" means every outcome was enumerated; "simulated" means a Monte Carlo run, with its noise stated.

## Games lane: seven new games

- **Sic Bo, Big or Small** (table, dice): three dice; Big (11 to 17) or Small (4 to 10) pays 1:1, and a triple loses both.
  Return 97.2222%, exact over all 216 rolls (`tools/simulate-sicbo.mjs`).
- **Five Card Deal** (table, cards): five cards dealt face up, paid by the best hand: pair of jacks or better 2:1, two pair 3:1,
  three of a kind 8:1, straight 12:1, flush 18:1, full house 40:1, four of a kind 150:1, straight flush 500:1.
  Return 96.1768%, exact over all 2,598,960 hands (`tools/simulate-fivecard.mjs`). The hand classifier matches the known hand counts.
- **Triple Seven** (slot): three reels, one payline, 20 stops per reel. Three sevens 200:1, bars 25:1, bells 15:1, cherries
  10:1; a cherry on the first reel pays 3:1. Return 96.1125%, exact over all 8,000 stops (`tools/simulate-triple.mjs`).
- **Pick a Box Boost** (player-favoured, instant win): Pick a Box on prizes scaled by 1.02/0.96, so the return is exactly 102.0000%
  (`tools/simulate-pickbox.mjs`).
- **Lucky Five** (slot): five reels, three paylines, each line pays its own bet from the left. Return 96.1906%, exact over all
  3,200,000 stops (`tools/simulate-lucky5.mjs`).
- **Two Dice Total** (table, dice): pick a total of two dice from 2 to 12; each total pays its odds. Return 96.00% on most totals
  and 95.97% on 5 and 9, because payouts are rounded down to whole cents (exact, `tools/simulate-twodice.mjs`).
- **Pick a Box** (table, instant win): six boxes hold 0×, 0.96×, 1.92× or 2.88×; the prizes are shuffled when you deal.
  Return 96.0000%, exact over all 720 arrangements (`tools/simulate-pickbox.mjs`).

Not checked by a person yet: how the three screens look on a phone (390px), the lobby tiles, and the sounds (they reuse
existing effects). The games reuse the existing dice, card and scratch styles, so no new stylesheet was added.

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
