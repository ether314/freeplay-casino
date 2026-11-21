# Changelog

Every merge adds an entry here: what changed, how it was checked, and what has not been checked. Return figures are
long-run averages. "Exact" means every outcome was enumerated; "simulated" means a Monte Carlo run, with its noise stated.

## UI lane

### Changed: phone-width lobby

- The hero eyebrow ("Dollar tokens · play money only") stays on one line at phone width.
- Filter chips are smaller on phones, so they take fewer rows.
- The sound button shows a speaker icon while sound is off, instead of three flat bars that read as "...".
- Blackjack and roulette on desktop: the 3D scenes no longer sit on a faint dark rectangle. The contact shadow under the table or wheel is smaller, so it no longer tints the whole canvas.
- Blackjack on desktop: the 3D table shows its whole rail instead of being cut off along the bottom (the felt is 16:12 rather than 16:10).
- On phones the crown logo (the link back to the lobby) is a 44px square target.
- Paytables on 320px phones: the symbol column is hidden and the dialog is tighter, so the boosted machines' biggest prizes fit.
- On a 320px phone the lobby no longer scrolls sideways: "Your numbers" wraps onto two lines inside its button.
- Chuck-a-luck on a 360px phone: the three dice fit on the screen (they overflowed by 10px).
- Paytables on phones: the last column (the biggest prizes) no longer runs past the edge of the dialog.
- "Your numbers" is back in the top bar on phones. It had been hidden on every screen 760px wide or narrower, so phone players could not open their numbers from the lobby.
- The top bar no longer runs past the edge of the screen on phones: the word "Freeplay" is hidden below 640px (the crown stays).
- Keno on phones: the 80 numbers sit in 8 columns instead of 10, so the cells are 38px at 390px (was 30px). They are still under the 44px target: 44px cells would need a scrolling board.
- Crash: the auto cash-out buttons are 44px tall on phones.
- Phone touch targets: the filter chips, sound button, brand link, back and Paytable links, all buttons, bet steppers and the slot Turbo and Auto buttons are at least 44px.
- Keyboard focus on a game tile is a lavender ring that keeps the tile's rounded corners (the old focus style squared them off).
- The hero coin is narrower and sits at the right edge, so less of it shows behind the title.
- Lobby tile titles and PLAY buttons line up across a row, even when one description wraps to two lines.
- Lobby tiles in a row share one height: no gold gap under tiles with short descriptions.
- European Roulette: the betting grid scales down to fit phone widths instead of scrolling sideways and cutting off the right-hand columns. Cells are smaller on phones; a tap target redesign would be a games-lane change.

How it was checked: headless Chromium at 390px and 1280px, with no page errors and no sideways overflow.
`tools/playtest/smoke.cjs` passed on dice, keno, slots and blackjack. Not checked on a real phone.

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
