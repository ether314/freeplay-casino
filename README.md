# Freeplay

A private, local, **play-money** casino floor. Amounts are shown as dollar tokens ($), which have
no cash value. No accounts, no store, no cash-out, no prizes.
Plain HTML, CSS and JavaScript: no build step, nothing leaves your machine.

```powershell
docker compose up -d --build     # http://localhost:8082
docker compose down
```

Any static file server works too (serve this folder). Use `$env:PORT = 9000` to change the port.
After changing files, hard-refresh the page (Ctrl+F5): a change after the `#` in the address does not reload scripts.

## Games

Every slot, table and wheel is real 3D (Three.js) with an automatic flat fallback if WebGL is unavailable.
The arcade games are drawn on canvas.

| Game | Rules | Honest long-run return |
|---|---|---|
| Gem Rush (slots) | 5 reels, 10 paylines, crown wild, star scatter. **3+ stars start Free Spins**: 8 / 12 / 20 spins, with a win multiplier that climbs by 1 on every spin (×1 up to ×8). Flat version, plus **Gem Rush 3D** on real 3D drum reels | about 93.1% (simulated, 100M spins) |
| Vault Rush (Hold & Win) | 3D drum reels, same lines, plus bonus coins: 6+ start respins, 3 respins reset by each new coin, MINI/MINOR/MAJOR coins, GRAND for a full grid | about 93.2% (simulated, 8M spins) |
| Blackjack | 3D table: 6 decks, dealer stands on all 17s, 3:2, double any two cards, no split yet | about 99% with perfect basic strategy |
| European Roulette | 3D wheel and ball; single zero, straight 35:1, dozens/columns 2:1, even money 1:1 | 97.3% |
| Plinko | Drop a ball through 8 or 12 rows of pegs; Low or Medium risk (no High on purpose). Where it lands is your multiplier | 96.25% / 96.56% (8 rows), 96.56% / 95.86% (12 rows), exact |
| Fortune Wheel | 32 equal wedges, so every wedge is exactly 1 in 32. Best wedge pays 10×, half the wedges pay nothing | 96.875% (31/32), exact |
| Gem Scratch | Scratch a card, match three of the same prize to win it. Top prize 500× | 96.5%, exact |

Outcomes use the browser's crypto RNG (`js/rng.js`), and every game **draws the whole outcome first**; the animation
only replays it. Leaving a game mid-round still pays what was already decided. Check the math any time:

```powershell
node tools/simulate-slots.mjs      # Gem Rush incl. Free Spins: return split, trigger odds, win spread
node tools/simulate-holdwin.mjs    # Vault Rush Hold & Win
node tools/simulate-arcade.mjs     # Plinko, Fortune Wheel, Gem Scratch: exact return vs simulation, card layouts
```

Gem Rush in more detail (100M spins): lines return 62.8%, star scatter pays 2.6%, Free Spins return 27.7%. Free Spins
start about once in 95 spins and pay 26× the bet on average; 65% of rounds return nothing and a further 18% return less
than the bet. Vault Rush uses the generic Hold & Win respin mechanic with an original name, theme and art. It is not a
copy of any commercial game, and the exact rules of any specific game were not verified.

## Turbo and Auto spins (slots only)

Both are optional tools with limits, because the research says speed and automation are what raise the number of rounds
you play an hour. Great Britain and Ontario ban both for real money. See `docs/slot-fun-and-safeguards.md`.

- **Normal speed is about 2.5 seconds a spin** (the regulators' floor). **Turbo** is about twice as fast, never instant.
- **An Auto run** has a spin count (10 or 25) and a loss limit it can never go past: it will not start a spin that could
  take the run beyond the limit. Your bet is locked, and it stops by itself on a big win (default 10× the bet), a bonus
  feature, a dialog, a reality check, the daily round limit, or when you leave the tab. Space, Esc or the big Stop button end it.
- **Turbo and Auto still count toward the daily round limit** and the reality check, and "Your numbers" shows how much of
  your play was on them.
- **One master switch in "Your numbers" turns both off.** Off works at once; turning it back on only takes effect tomorrow.
- Holding Space does not repeat spins: one press, one spin.
- The arcade games have **no Turbo and no autoplay**, and a round always takes at least 5 seconds.

## Honest presentation

- A win that pays no more than your bet (a loss in disguise) is shown quietly: no win sound, no sparkles, no pulsing,
  just "Returned $0.80 of your $2.00 bet". Celebration is saved for rounds that really paid more than they cost.
- Free Spins celebrate only once the whole round has paid more than it cost.
- Scratch cards fill the other cells from the real prize odds, so a big prize never appears on a losing card more
  often than it actually wins. No teasing.
- Every game shows its own return in the help screen and in the page.

## Look and feel

- **Art:** every symbol is hand-built vector art in `assets/symbols/` (faceted gems, gold bars, lucky seven,
  crown, star, coin). The file names keep the original internal keys (`cherry` is the ruby, `lemon` the topaz,
  `grape` the amethyst, `bell` the emerald, `bar` the gold bars); the labels in the game use the gem names.
  Illustrated stage backdrops are in `assets/bg-gem.svg` and `assets/bg-vault.svg`.
- **3D:** [Three.js](https://threejs.org) 0.187 (MIT, self-hosted in `assets/vendor/three/` with its license),
  loaded only when a 3D scene opens.
  - **Slots** (`js/games/gem3d.js`, reused by `vault3d.js`): 16-face drum reels, a beveled gold bezel with chasing
    bulbs, glowing 3D paylines, pointer parallax.
  - **Blackjack** (`js/bj3d.js`): a padded leather rail with a gold inlay, felt with arched lettering, cards dealt
    from a shoe with soft shadows, a flipping hole card, chip stacks that pay out or get swept.
  - **Roulette** (`js/wheel3d.js`): wooden bowl, gold frets, a ball that spirals in and bounces into its pocket.
  - **Lobby** (`js/hero3d.js`): a spinning gold coin with orbiting gems.
- **Slots (flat):** gold-bevel cabinet, animated sunburst stage, payline overlay, sparkle bursts, big-win screen
  with a coin fountain (`js/games/slotkit.js`, `js/fx.js`), and the Free Spins bar with its climbing multiplier.
- **Arcade:** a Plinko board with glowing pegs and a trailing ball, a lit gold-rim Fortune Wheel with a kicked pointer,
  and a scratch card with real scratch-off foil (`js/games/plinko.js`, `wheel.js`, `scratch.js`, shared shell `arcade-kit.js`).
- **Type:** [Lilita One](https://fonts.google.com/specimen/Lilita+One) (SIL Open Font License 1.1), self-hosted in
  `assets/fonts/` with its license. No external fonts, scripts or CDNs.
- **Motion** respects the system "reduce motion" setting. Reduced motion never shortens the 5-second arcade round.

## Music and sound effects

All original, synthesized live in the browser with the Web Audio API (`js/audio.js`): no samples, no existing songs.

- **Off by default.** Use the Sound button in the top bar: Music, Sound effects, and a volume slider. Your choice is
  remembered, and it quiets itself during reality-check, break and limit dialogs.
- **Four tracks:** *Lobby Groove* (jazzy funk), *Gem Rush Anthem* (driving arcade electro), *Vault Heist* (funk,
  brass stabs), *Velvet Table* (lounge swing for blackjack and roulette). The track changes with the screen.
- **Effects:** reel spin and stop, win jingles, a big-win fanfare, coin showers, chips, cards, roulette ball ticks,
  Plinko peg ticks, wheel ticks, scratching.
- The equalizer bars on the Sound button follow the real output level.

## Built-in guardrails

- **Daily tokens, once a day, no instant refill.** The balance tops up to $100.00 when you collect.
  Hit zero and you are done until tomorrow.
- **Daily round limit** (default 300). Lowering it works immediately; raising it only takes effect tomorrow.
- **Reality check** every 20 minutes of play, with "I am done for today" as the first option.
- **Take a break** (30 minutes, 2 hours, rest of today) locks every table.
- **Your numbers**: lifetime wagered, paid back, net, time played, pace, and how much was Turbo or Auto, so the house
  edge is visible in your own data.
- **Turbo and Auto spins are opt-in tools with limits**, with a master off-switch that only re-enables the next day
  (see above).
- **Left out on purpose:** sound that starts by itself, buying tokens, redeeming, fake winner tickers,
  jackpot counters, streak bonuses, daily-reward wheels, crash and mines games, buy-a-bonus, and gamble or double-up
  features.

These are speed bumps, not a lock: they live in this browser's storage, so clearing site data resets them.
They work best if you treat that as a line you do not cross.

## Support

In the US, call or text **1-800-GAMBLER** (1-800-426-2537), free, confidential, 24/7.

## Notes

All art, music and code here are original, apart from the two open-licensed pieces above (Three.js, Lilita One).
Nothing is copied from any casino site or game provider.
Amounts are stored as integer units internally (100 units = $1.00).
The research behind the design choices is in `docs/slot-fun-and-safeguards.md`.
