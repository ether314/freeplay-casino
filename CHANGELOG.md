# Changelog

Every merge adds an entry here: what changed, how it was checked, and what has not been checked. Return figures are
long-run averages. "Exact" means every outcome was enumerated; "simulated" means a Monte Carlo run, with its noise stated.

## Feel lane

### Added

- **Result glow on every game:** a round that returns more than the stake gets a short gold glow on its stage; a round
  that returns less gets a brief dim. A push shows nothing. Off with reduced motion.
- **Spin shimmer:** the slot machines (Gem Rush, the Sins, Vault Rush) get a light sheen across the cabinet while a spin runs.
- **Crash climb tick:** a soft tick every 0.4 s while the multiplier climbs, so the climb has sound.
- Sound stays as before: each game already had its win and loss sounds, and the Sound button still mutes everything.

### Checked

- Smoke test (`tools/playtest/smoke.cjs`): 23 routes with no page errors (f60b5f8); crash, roulette, plinko, keno and dice again after the crash tick.
- Roulette round (headless): a losing spin shows the dim; with reduced motion the animation is off and the sound still plays.
- Not checked: how the glow looks on a real phone, and whether the sheen is distracting on the 3D reels.

## Unreleased: games lane, thirty-seven new games

- **Five Card Deal** (card): five cards dealt face up, paid by the best hand: pair of jacks or better 2:1, two pair 3:1,
  three of a kind 8:1, straight 12:1, flush 18:1, full house 40:1, four of a kind 150:1, straight flush 500:1.
  Return 96.1768%, exact over all 2,598,960 hands (`tools/simulate-fivecard.mjs`).
- **Pick a Box** (instant win): six boxes hold 0×, 0.96×, 1.92× or 2.88×; the prizes are shuffled when you deal.
  Return 96.0000%, exact over all 720 arrangements (`tools/simulate-pickbox.mjs`).
- **Pick a Box Boost** (player-favoured, instant win): Pick a Box on prizes scaled by 1.02/0.96, so the return is exactly
  102.0000% (`tools/simulate-pickbox.mjs`).
- **Triple Seven** (slot): three reels, one payline, 20 stops per reel. Return 96.1125%, exact over all 8,000 stops
  (`tools/simulate-triple.mjs`).
- **Triple Seven Boost** (player-favoured, slot): Triple Seven on a boosted paytable. Return 102.0500%, exact over all 8,000 stops
  (`tools/simulate-triple.mjs`).
- **Red Dog** (table, card): two cards face up; same rank pays 5:1, adjacent ranks push, and a third card landing between them
  pays by the gap. Return 96.0014%, exact over all 132,600 three-card draws (`tools/simulate-reddog.mjs`).
- **Red Dog Boost** (player-favoured, card): Red Dog on a boosted spread. Return 102.0748%, exact over all 132,600 draws
  (`tools/simulate-reddog.mjs`).
- **Six Symbols** (table, dice): bet on one of six symbols; each of three dice showing it pays 1.08:1. Return 96.1296%,
  exact over all 216 rolls (`tools/simulate-symbols.mjs`).
- **Six Symbols Boost** (player-favoured, dice): Six Symbols at 1.2:1 per matching die. Return 102.1296%, exact over all
  216 rolls (`tools/simulate-symbols.mjs`).
- **Two Dice Total Boost** (player-favoured, dice): Two Dice Total with payouts 2% richer. Return 101.94% to 102.00% by total,
  exact (`tools/simulate-twodice.mjs`).
- **Ladder** (table): climb up to five rungs (each holds 4 times in 5) and cash out after any rung. Return 95.85% to 96.26%
  depending on the cash-out point, exact, cents rounded to the nearest (`tools/simulate-ladder.mjs`).
- **Ladder Boost** (player-favoured, climb): Ladder with a 102% target. Return 101.76% to 102.40% by cash-out point
  (`tools/simulate-ladder.mjs`).
- **Over or Under Seven** (table, dice): over (8 to 12) or under (2 to 6) on two dice; a seven loses both. A win pays 1.3:1.
  Return 95.8333%, exact over all 36 rolls (`tools/simulate-overunder.mjs`).
- **Over or Under Seven Boost** (player-favoured, dice): the same bets at 1.45:1. Return 102.0833%, exact (`tools/simulate-overunder.mjs`).
- **Lucky Five Boost** (player-favoured, slot): Lucky Five with lemons paying 29:1 for three in a row. Return 101.9506%, exact over
  all 3,200,000 stops (`tools/simulate-lucky5.mjs`).
- **Same Colour Pair** (table, card): two cards; both red or both black pays 0.96:1, a mixed pair loses. Return 96.0784%,
  exact over all 2,652 ordered pairs (`tools/simulate-samecolor.mjs`).
- **Six Count** (table, dice): roll four dice and bet on sixes: one pays 0.2:1, two 1.62:1, three 9:1, four 50:1. Return
  95.9877%, exact over all 1,296 rolls (`tools/simulate-sixcount.mjs`).
- **Coin Streak** (table): five fair coin flips; cash out after any flip. 96.0000% at every cash-out point, exact
  (`tools/simulate-coinstreak.mjs`). Shares the Ladder screen, which now takes its hold chance and rung count as options.
- **Dice Duel** (table, dice): you and the house each roll two dice; higher wins 0.91:1, equal pushes. Return 96.0069%,
  exact over all 1,296 pairs of rolls (`tools/simulate-diceduel.mjs`).
- **Pick Three of Ten** (table): pick three numbers from 1 to 10; two of yours among three drawn pay 4:1, all three 9.2:1.
  Return 96.0000%, exact over all 14,400 pick-and-draw pairs (`tools/simulate-pickthree.mjs`).
- **Lucky Doubles** (table, dice): roll two dice; a matching pair pays 4.76:1 (6 of 36 rolls). Return 96.0000%, exact
  over all 36 rolls (`tools/simulate-doubles.mjs`).
- **Ace Hunt** (table, card): one card from a fresh deck; an ace pays 11.5:1. Return 96.1538%, exact over all 52 cards
  (`tools/simulate-acehunt.mjs`).
- **Suit Hunt** (table, card): pick a suit; one card from a fresh deck. Your suit (13 of 52) pays 2.84:1. Return 96.0000%,
  exact over every card for every suit (`tools/simulate-suithunt.mjs`).
- **Crown Wild Triple** (slot): three reels, one payline; the crown is wild and stands in for any symbol. Return 95.9000%,
  exact over all 8,000 stops (`tools/simulate-wildtriple.mjs`).
- **Bell Bonus** (slot): three reels, one payline; three bells give one free spin on the same reels. Return 96.0275%, exact
  over all 8,000 stops with the free spin added (`tools/simulate-bellbonus.mjs`).
- **Star Double** (slot): three reels, one payline; stars are wild and double any win on their line. Return 96.1750%, exact
  over all 8,000 stops (`tools/simulate-stardouble.mjs`).
- **Rising Three** (table, card): three cards dealt one at a time; each must rank higher than the one before. A win pays
  5.95:1. Return 95.9373%, exact over all 132,600 ordered draws (`tools/simulate-rising.mjs`).
- **Twin Cards** (table, card): two cards face up; a matching rank pays 15.32:1. Return 96.0000%, exact over all 2,652
  ordered pairs (`tools/simulate-twin.mjs`).
- **Twin Reels** (slot): two reels, one payline; two matching symbols win (sevens 36:1, bars 16:1, bells 5:1, cherries 1:1).
  Return 96.0000%, exact over all 100 stops (`tools/simulate-tworeel.mjs`).
- **Twin Reels Boost** (player-favoured, slot): Twin Reels on a boosted paytable (sevens 38:1, bars 18:1, bells 5.5:1, cherries
  1:1). Return 102.0000%, exact over all 100 stops (`tools/simulate-tworeel.mjs`).
- **Neighbour Dice** (table, dice): two dice; faces that differ by exactly one pay 2.46:1 (10 of 36 rolls). Return 96.1111%,
  exact over all 36 rolls (`tools/simulate-neighbour.mjs`).
- **All Different** (table, dice): three dice; three different faces (120 of 216 rolls) pay 0.73:1. Return 96.1111%,
  exact over all 216 rolls (`tools/simulate-alldiff.mjs`).
- **Red Five** (table, card): five cards; four reds pay 4:1, five reds 7.4:1. Return 96.0404%, exact over all 2,598,960
  hands (`tools/simulate-redfive.mjs`).
- **Face Cards** (table, card): three cards; two faces pay 6:1, three faces 11.5:1. Return 96.0633%, exact over all 22,100
  hands (`tools/simulate-faces.mjs`).
- **Red Five Boost** (player-favoured, card): Red Five with four reds paying 4.4:1. Return 102.0228%, exact
  (`tools/simulate-redfive.mjs`).
- **Two Dice Total** (dice): pick a total of two dice from 2 to 12; each total pays its odds. Return 96.00% on most totals and
  95.97% on 5 and 9, because payouts are rounded down to whole cents (`tools/simulate-twodice.mjs`).
- **Lucky Five** (slot): five reels, three paylines, each line pays its own bet from the left. Return 96.1906%, exact over all
  3,200,000 stops (`tools/simulate-lucky5.mjs`).

Not checked by a person yet: how the screens look on a phone, the lobby tiles by eye, and the sounds (the games reuse
existing effects). Sic Bo is the version already on main; the games lane did not add a second one.

## Unreleased: the slots checked, brilliant-cut gems, and 3D art on the lobby

### Checked: the slots and the new symbols on the reels

- Gem Rush 3D HD: eight spins through the SPIN button, then four more, with no errors. The 7, bars, crown and star render on the
  reels. The 7 and the bars read small next to the gems, so their sprites were measured (visible footprint) and re-rendered
  larger; the gold was too pale (clipping), so the view exposure was lowered.
- Vault Rush 3D: spins with no errors, and the reels now show the rendered 3D symbols: the coin, 7, crown, bars and gems.
  Each sprite's visible footprint was measured and the coin and crown were re-rendered to match the gems. The coin keeps the
  default camera: a higher camera turned its gold pale.

### Changed: Vault Rush reels use the 3D symbols

- Vault Rush 3D (and Vault Rush Boost) draws its reels from `assets/symbols-3d/`, the same Blender sprites as Gem Rush 3D HD.
  Its paytable still uses the flat SVG icons.
- The coin sprite is re-rendered larger (visible width about 290 of 384 px, up from 198) and the crown slightly larger
  (about 245 of 384, up from 225), so the reel symbols are closer to one size. The bars, the 7 and the coin were then
  enlarged a few percent more (bars 294 px, 7 202 px, coin 312 px wide); the diamond stays small on purpose, because it
  dominated the lobby tiles.

### Changed: paytables show the reel symbols

- The Gem Rush 3D HD and Vault Rush 3D paytables show the same rendered sprites as their reels. Gem Rush 3D keeps the flat
  art, because its reels do. Screenshots of both paytables were checked with no page errors.

### Changed: dialogs and the Gem Rush 3D paytable

- The Gem Rush 3D paytable has a Star row: its scatter pays (×2, ×12, ×60) match the text beneath the table.
- Dialogs no longer scroll themselves to the foot on open. Focusing the button there hid a tall dialog's title on a 900 px
  screen. The action row is now a sticky footer, so Close stays in reach while the dialog scrolls.

### Changed: the lobby hero uses the Blender models

- The lobby hero's 3D scene loads the Blender coin (`assets/3d/coin-gold.glb`) and the diamond and ruby (`gem-*.glb`), in place of
  the procedural placeholders. GLTFLoader and its two helpers are vendored from three.js r187 (MIT) in `assets/vendor/three/`.
- The hero was dim because a narrow-card rule (meant for phones) also caught a 1280 px laptop, and faded the 3D layer to 32%.
  That rule now applies only at phone widths. On a laptop the copy takes 60% of the card and the coin gets its own column,
  at full brightness.
- Checked in headless Chromium at 1280 px: the scene loads with no errors, the coin is clear beside the copy, and the ruby is
  no longer clipped at the card's edge.
- At 390 px the 3D layer moves up and to the right, behind the title, so the body copy stays clear.
- At phone and tablet-portrait widths the 3D coin sits in the top-right corner, clear of the title and the body copy. At 834 px
  (a tablet, portrait, where the card is about 454 px wide) it no longer overlaps the title. Checked at 390 and 834 px.
- The hero's ruby and diamond orbit inside the card and its 3D layer, so neither is clipped at the card's edge (checked at 1280 px).
- The hero diamond was tilted toward the camera and enlarged a little (0.8 to 0.95), so its table and facets show, instead of the thin edge
  it showed while it spun. Checked at 1280 px in headless Chromium.

### Changed: the Lust tile's rose is the same size as the other sins

- The rose's artwork has more empty space round it than the apple or the eye, so it drew at about half their size. It is drawn
  at 160 px against 112 px for the others. Checked in a headless Chromium screenshot at 1280 px.

### Changed: the Crash tile shows a multiplier

- The Crash tile had a curve and a generic star under its NEW badge. The star is now a ×3.42 multiplier bubble at the end of the
  curve, in the same style as the Vault tiles' coin bubbles. Checked in a headless Chromium screenshot at 1280 px.

### Changed: lobby tile art fits inside its tile

- On the Gem Rush and Vault Rush tiles, the side symbols touched or passed the tile edges: three 108 px symbols plus a larger centre
  need about 340 px, and the art area is about 318 px. The side symbols are now 92 px and the centre is 124 px (Gem Rush) or 116 px
  (Vault Rush). Measured in headless Chromium at 1280 px: every tile's symbols sit at least 6 px inside the edge.

### Checked: tablet widths

- All 35 game routes were loaded at 768 and 834 px. At 768 px every route overflowed by 4 px, from the top bar: "Your numbers"
  sat past the right edge. Between 761 and 900 px the top bar now wraps, so "Your numbers" drops to a second row. Re-checked:
  all 35 routes at 768 px, and five routes at 768, 834, 900 and 1024 px, with no overflow and no page errors.
- The lobby's decorative ray elements extend past the screen, but each sits inside a box that clips it, so nothing overflows.

### Fixed: phone top bar hid "Your numbers" and the sound options

- Below 760 px the top bar hid every icon button. That removed "Your numbers" (the balance history, the session and the
  pace figures) and the "⋯" button that opens the music, sound-effects and volume controls. Phones could turn sound on and
  off, but could not reach the music, effects or volume. Both buttons now show. On screens 560 px and narrower, "Your numbers"
  sits on its own right-aligned second row, the brand and balance shrink a little, and the sound panel opens below the bar.
- Checked at 360 and 390 px: the top bar has no overflow, "Your numbers" opens and fits, and the sound panel shows Music,
  Sound effects and Volume below the bar.

### Checked: every game at phone width

- All 35 game routes were loaded at 390 px wide (phone emulation). None overflowed horizontally, and none threw a page error.
- The 3D slots' paytables (Gem Rush 3D HD and Vault Rush) were wider than a phone dialog, so the ×5 column was cut off. On
  screens 480 px and narrower the table shrinks (icons, type, padding), and it now fits with all five columns visible.
  Vault Rush Boost's larger decimal multipliers (×26550.79) overhung by 13 px, so its table is set a little smaller still,
  and its dialog is now titled "Vault Rush Boost 3D paytable" instead of the base game's name.
  The spin button and the Auto spins dialog were also checked at 390 px: no overflow and no page errors.
- On the phone lobby, the hero's eyebrow wrapped, leaving "ONLY" alone on a second line inside its pill. It now fits on one
  line at phone width, with slightly tighter type. Desktop is unchanged.

### Changed: gems and the lobby

- The five gems (ruby, emerald, topaz, amethyst, diamond) are now round brilliant cuts built from their real proportions: a 16-sided
  table, crown, girdle, pavilion and culet with sharp flat facets, each stone with its own refractive index. They are rendered from
  above, so the table and the facets show, and at a larger size to match the other symbols.
- The slot tiles and the lobby hero use the rendered 3D symbols instead of the flat vector art.

### How it was checked

- Normals: every face of the brilliant points outward, with the table facing up.
- Browser: spins on both 3D slots with no errors; the reel screenshots show the new symbols in their cells; the lobby renders with
  the new tiles; all 43 screens mount.

### Not verified

- An artist's judgement, and the diamond: it renders very bright and dominates the tiles that show it.

## Unreleased: sound on by default, and realistic reel symbols

### Changed: sound

- Music and sound effects are on by default. The first tap, click or key press starts the music on every screen (browsers allow
  no audio before that).
- One clear switch in the top bar turns sound on and off (a speaker with waves, or a slashed speaker), and M does the same from
  anywhere except a text field. The "..." button beside it opens music, effects and volume.
- A visitor with an older "off" setting gets the new default once (the settings are versioned).

### Changed: the reel symbols (3D)

- The seven, crown, star and gold bars were plain. They are rebuilt in Blender (`tools/assets/symbols-studio.py`, with the shared
  studio in `tools/assets/studio.py`): a gold-rimmed red 7 from a bold glyph, a crown with smooth gold spikes, glass stones with
  each stone's real refractive index, a bevelled star, and gold bars stamped with ₿.
- Materials are physically based: gold uses its real reflectance (F0 in linear light) with a clear coat and fine surface grain;
  lacquer is a dielectric with a coat; gems are glass with their own IOR.
- Rendered at 1152 pixels with 1024 samples, denoised, caustics through glass on, then downscaled to 384 with Lanczos, so the
  edges are anti-aliased.
- The coin is re-rendered under the same studio, so the reels match.

### Not verified

- An artist's judgement. These are procedural: the studio is lit by soft boxes, not a photographed environment, and the gems are
  simple cut shapes rather than scanned stones. The gem sprites (ruby, emerald, topaz, amethyst, diamond) still use the older
  render.

## Unreleased: Bingo (free play, a card game)

### Added: Bingo

- A 5x5 card (B 1 to 15, I 16 to 30, N 31 to 45, G 46 to 60, O 61 to 75; the centre is free) and balls called from 1 to 75,
  either one at a time or by the caller. A row, column or diagonal of five is a BINGO, and its squares light up.
- Auto-dab (on by default) marks each called number on your card. Turn it off and tap your own squares once they are called; a
  bingo then depends on your own marks.
- Free play: no prizes. The quickest bingo, in balls called, is kept in this browser.
- Rules in `js/games/bingo-rules.js` (no DOM).

### How it was checked

- Properties, `tools/check-bingo.mjs`, over 20,000 random cards: the column ranges, the free centre and distinct numbers on every
  card; every draw order is a permutation of 1 to 75; the twelve lines are right; the line detection agrees with a direct test.
  A line completes after 41.5 balls on average.
- Browser (headless Chromium): two games, one with auto-dab and one with manual dabs. Each ended in a bingo (42 and 46 balls),
  and the page's own marks formed a complete line in both. No page errors.
- The first version of the test read the whole card's text, where the letters B, I, N, G, O run together into "BINGO", so it
  stopped before calling anything. Fixed in the test by reading the message line.

### Not verified

- How the caller's pace and the auto-dab default feel to a person.

## Unreleased: Marble Race (free play, a race)

### Added: Marble Race

- Back one of five marbles, then start the race. The marbles roll down a zig-zag of four ramps under Matter.js physics; the first
  across the finish line wins. The standings show the finishing order. Free play: no return to set, nothing is staked or paid.
- A marble that stalls is nudged; after 45 seconds the rest are placed by how far down they are, so a race always ends.

### Fixed while testing

- The first version never finished a race on its own: all four test races ended on the 45-second fallback. Tracing the marbles in
  Node showed they stopped on the first ramp. Matter's default static friction (0.5) holds a round body on a gentle slope, so the
  marbles and the ramps now have zero static friction, and the slope is 0.3 rad rather than 0.2 (at 0.2 two marbles still crept).
- After the fix the four races finished on their own in 14 to 21 seconds, with each result consistent with its message.

### How it was checked

- Browser (headless Chromium): four races through the real controls; each placed all five marbles, the message agreed with who was
  first, and there were no page errors. The physics cannot be checked exactly, so the checks are that a race finishes and that the
  result is reported correctly.

### Not verified

- Whether the races are fun to watch, and how often the backed marble wins (the physics decides, and four races are too few to say).

## Unreleased: Lucky Numbers (free play, a lottery)

### Added: Lucky Numbers

- Pick six numbers from 1 to 49 (or use Quick pick), then press Draw. Six balls come out one at a time, your matches are
  highlighted, and the result is named ("Lucky 3", "Lucky 4", ... "JACKPOT!" for six).
- The screen shows the exact odds of 3, 4, 5 and 6 matches, computed from the formula. Free play: nothing is paid out.
- Rules in `js/games/lottery-rules.js` (no DOM). The odds are C(6,k) C(43,6-k) / C(49,6): three matches 1 in 57, four 1 in 1,032,
  five 1 in 54,201, six 1 in 13,983,816.

### How it was checked

- Odds: `tools/check-lottery.mjs` checks the formula against 2,000,000 simulated draws and that the eight chances sum to one. The
  rare outcomes (five and six matches) are too rare for that simulation to resolve, so they rest on the formula and the sum.
- Browser (headless Chromium): 12 draws through the real controls, each checked on screen against the rules (the six balls, the
  matched balls and the message for the match count): no mismatches, no page errors.

### Not verified

- Whether the balls and the highlights read clearly on a phone (the screenshot was at phone width).

## Unreleased: Penalty Shootout (free play, a sports mini game)

### Added: Penalty Shootout

- Shoot at one of six zones of the goal (high or low, left, centre or right). The keeper dives one way at random. A shot into the
  side he dives to is saved 80% of the time if it is low, 60% if high; every other shot is a goal. Build a streak; your best
  streak is kept in this browser. Free play: nothing is staked or paid.
- The kick rule is in `js/games/penalty-rules.js` (no DOM). `tools/check-penalty.mjs` plays 300,000 kicks per zone and checks the
  save rates (79.9% to 80.1% low, 59.8% to 60.3% high) and that every off-side shot is a goal.
- The keeper and the ball are SVG; the first version used the HTML helper for SVG, so nothing drew. That was caught in a screenshot
  and fixed (`s()` is the SVG helper).

### How it was checked

- Odds: `tools/check-penalty.mjs`, 300,000 kicks for each of the six zones.
- Browser (headless Chromium): 20 kicks through the real zone buttons, with the goal counter agreeing with every banner, and the
  streak and best streak reading correctly. The keeper and ball are visible mid-kick. No page errors.

### Not verified

- How the keeper feels: he dives at random, so a player cannot read him. Whether that is fun or frustrating is for a person to decide.

## Unreleased: the coin, with a raised ₿

### Changed: the 3D coin

- The gold coin had no design. It now has a raised ₿ on the face (set in Inter ExtraBold, SIL OFL 1.1) and a raised rim bead on
  each side, so the coin on the Vault Rush reels shows the same mark as the rest of the app.
- The model is built by `tools/assets/coin.py` with the `bpy` package. The parts are joined into one mesh first: the sprite script
  moves each mesh in a file to the origin, which had sunk the emblem and the rims into the disc in the first attempt.
- `symbols-3d/coin.png` is re-rendered from the new model.

### How it was checked

- The exported file was inspected in Blender (four meshes before joining, one after; the ₿ is 1.2 units tall).
- The reel sprite was rendered and viewed; the Vault Rush 3D screen was screenshotted at 1280px with no errors and no overflow.

### Not verified

- An artist's judgement of the coin. This is a first design built from a font glyph.

## Unreleased: Gem Swap (free play, a puzzle)

### Added: Gem Swap, a match-three puzzle

- Tap a gem, then a neighbour to swap them. Three or more in a row or column clear, the gems above fall, and new matches cascade
  for more points (ten per gem, times the cascade level). Hint shows a legal swap; a board with no moves reshuffles.
- Free play: no tokens, no payout, and rounds do not count toward the daily limit. Your best score is kept in this browser.
- Rules in `js/games/swap-rules.js` (no DOM). `resolve()` returns the board after each clear, so the screen replays exactly what
  was computed rather than re-rolling new gems.

### How it was checked

- Property checks, `tools/check-swap.mjs`, over 3,000 random boards: no board starts with a match, every board has a legal move
  (9.1 on average, at least 2), every resolved swap ends with no match left, the replayed steps end where the rules say, and a
  legal swap always makes a match while an illegal one never does. The tool fails if any of these breaks.
- Browser (headless Chromium): a bot played 20 hinted swaps (score 1,660), the board stayed full, and an illegal swap was refused
  with a nudge and a message. No page errors.

### Not verified

- How it feels to play by hand, and whether the cascade animation reads clearly. The timings were not tuned by a person.

## Unreleased: lobby polish

### Changed: the lobby

- Every game tile reserves two lines for its description, so the PLAY buttons line up across a row. Before, a two-line
  description (Gem Rush 3D) pushed its PLAY button about nine pixels lower than its neighbours.
- The daily-tokens card now shows a **featured game** for the day: one pick all day, a different one tomorrow. It is only a
  shortcut to a game.

### How it was checked

- Browser (headless Chromium, 1280px and 390px): across all 37 tiles, the PLAY button sits at the same height in every row (zero
  spread). The featured link opens the game it names. No page errors and no sideways overflow.

### Not verified

- Whether the featured pick is useful to anyone, or just decoration.

## Unreleased: Sic Bo

### Added: Sic Bo, three dice

- Three bets, one a roll: Small (total 4 to 10), Big (11 to 17), or a single number 1 to 6. Small and Big pay 1 to 1 and lose on
  any triple. A single number pays 1 to 1 for each die showing it.
- The dice roll first and then show in turn, with the total and any triple read out. The bet that hit lights up.
- Odds: `tools/simulate-sicbo.mjs` enumerates all 216 outcomes. Small and Big return 97.2222% (210 of 216 counted with the stake),
  and a single number 92.1296% (199 of 216). These are the standard figures for these bets.

### How it was checked

- Math: the exact enumeration above, and the Small and Big counts must agree (the tool exits with an error if not).
- Browser (headless Chromium): 30 rounds through the real controls, cycling through all eight bets. Each round's dice were read
  from the screen and the win or loss shown was checked against the rules: no mismatches, no page errors.

### Not verified

- Nobody has played it. The dice animation and the bet highlight have been checked from screenshots only.

## Unreleased: Pachinko (free play)

### Added: Pachinko, a free-play board

- Tap the board to drop a ball. It bounces down through the staggered pins into one of seven bins. Each bin keeps a count,
  and a histogram under the board shows where the balls land. Nothing is staked or paid.
- Physics: Matter.js, the shared loader. Pins and balls have low bounce and some air drag, and each drop gets a little random
  spawn offset and sideways push, so no two balls take the same path.

### Fixed while tuning

- The first version bounced too hard. Balls clipped the central pin, were kicked sideways, and ricocheted off the walls into
  the two outer bins: 153 of 200 test balls dropped at the centre landed in the outer bins. Lower bounce and drag, plus a small
  random start, moved the spread to the middle (in the browser test, the middle three bins held 24 of 36 balls).

### How it was checked

- Physics harness in Node (same Matter build): the bounce and drag sweep, the spawn-offset and sideways-push variants, and a
  per-ball trace that showed the wall ricochet.
- Browser (headless Chromium): 36 balls dropped at the centre; all 36 landed, the bin counts summed to 36, nothing was left in
  play, and there were no page errors.

### Not verified

- Whether the spread feels fair to play, and whether the bin counts make players want to keep dropping.

## Unreleased: 3D table visual pass

### Fixed: the 3D Blackjack table

- A dark rectangle showed behind the table, with hard edges at the canvas border. The cause was a floor plane that drew a
  radial shadow, still dark at the canvas edges. It is now a shadow-only plane (`ShadowMaterial`), so the table's own shadow
  falls on it and nothing else is drawn.
- The near rail was cut off flat at the bottom of the canvas. The camera now looks a little toward the player's rail and sits
  further back, so the whole table fits the frame.
- The table body now casts a shadow, like the rail and the shoe already did.

### How it was checked

- Screenshots at 1280px and 390px for Blackjack, Roulette, Gem Rush 3D and Vault Rush. The rectangle is gone, and the table
  fits at both widths. No page errors.
- Pixel samples of the Roulette screen with and without its canvas: the only difference is the soft contact shadow under the
  wheel (2 to 6 units darker), not a box.

### Not verified

- The phone view of Blackjack is smaller than the desktop one. It fits, but the table could be larger on a phone; that is a
  layout choice nobody has made yet.

## Unreleased: Three Card Poker

### Added: Three Card Poker (ante, then play or fold)

- An ante, then a decision: play (a second bet equal to the ante) or fold. The dealer's hand is revealed after the decision.
  Hands are named (for example "pair" or "straight") and the table shows the suggested play.
- Rules (`js/games/tcp-rules.js`, no DOM): the dealer qualifies with Queen high or better; if not, the ante pays 1 to 1 and the
  play bet is returned. The ante bonus pays on your own hand whether you play or fold: straight flush 5 to 1, three of a kind
  4 to 1, straight 1 to 1. The suggested rule is to play on Queen-6-4 or better, and fold otherwise.
- Leaving the page during a decision folds the hand: the ante is settled (the bonus still pays) rather than lost without a result.
- Odds: `tools/simulate-tcp.mjs` deals every player hand (22,100) against every dealer hand from the 49 cards left (407 million
  deals), scoring each with the same rules. The return is 97.9853% on the total wagered, with the ante bonus and the suggested
  play. The hand-category counts match the known distribution of three-card hands exactly, and a random-sampling cross-check
  through the same rules agrees (98.0%).

### How it was checked

- Math: the exact enumeration above, the category counts, the sampling cross-check, and a check of the fast score table
  against the rules on 20,000 random deals (the tool exits with an error if they ever disagree).
- Browser (headless Chromium): 25 hands played through the real buttons, following the suggestion, with no page errors; a
  hand left mid-decision was settled as one round.

### Not verified

- Nobody has played it, and the 97.99% figure assumes the suggested play rule is followed. It is higher than a typical casino
  game. That is what these rules compute; it has not been compared with a published figure.

## Unreleased: Gem Breaker (free play)

### Added: Gem Breaker, a breakout game

- Steer the paddle with the pointer or the arrow keys (or A and D), and launch with a tap or Space. Break the gems for points
  (the top row is worth most). Clear the wall for a new level with a faster ball. Three lives.
- Physics: Matter.js collisions (`collisionStart`), with the ball's speed held constant so it can neither stall nor run away.
  Bricks are removed after each physics step, never during one.
- Free play, like the other arcade games: no tokens, no payout, and rounds do not count toward the daily limit.

### How it was checked

- Headless Chromium: the paddle moves with the arrow keys; a steering bot broke bricks, lost lives when the ball got past the
  paddle, and ran with no page errors. A 150-second bot run did not clear a wall, so the level-up path was tested separately:
  clearing the wall moved the game to Level 2 with a rebuilt wall, and a second clear reached Level 3, with no errors.
- All screens mount.

### Not verified

- How the angle off the paddle feels to play, and whether the level speed-up is too steep.

## Unreleased: lobby search and polish

### Changed: the lobby

- A **search box** above the game list filters tiles by name and blurb, together with the category filter. A message appears
  when nothing matches.
- Each filter tab shows how many games it holds (for example "Table games · 14").
- Game tiles have a visible keyboard focus ring.

### How it was checked

- Browser (headless Chromium, 390px wide): searching "craps" shows only Craps; "coin" shows Coin Flip and Coin Pusher; a query
  with no match shows the message and no tiles; the Table filter shows 14 tiles; Tab moves focus onto a tile with a solid
  outline; no page errors.

### Not verified

- How the search and counts read to a person, and whether the focus ring is easy to see on every tile colour.

## Unreleased: Coin Rush music

### Added: a fifth track, Coin Rush

- A bright 138 bpm arcade pulse in C major (C, Am, F, G), with straight sixteenths, a bass pulse, plucked arpeggios and an
  8-bar lead line. The free-play games (Gem Stack, Coin Pusher) use it in place of the Gem Rush and Vault tracks.
- `TRACK_DEFS` is now exported from `js/audio.js` so a check can read the tracks.

### How it was checked

- Structure: every track's melody has 16 steps a bar and matches its bar count (a Node check on the exported definitions).
- Browser (headless Chromium): with music on, Coin Pusher and Gem Stack show "Now playing: Coin Rush" in the Sound panel, and
  craps keeps its lounge track. Three craps rolls ran with no failed sound effects and no page errors.

### Not verified

- Nobody has listened to Coin Rush. Its loudness and its mix with the sound effects are untested.

## Unreleased: Craps, a dice sound and "Jump back in"

### Added: Craps (pass line)

- One pass-line bet, resolved in one press of Roll. The come-out and every point roll are shown in turn in the roll log.
- The round is decided first (`js/games/craps-rules.js`, no DOM), then each roll is animated, so a round cannot be left half
  done when the player leaves.
- Odds: `tools/simulate-craps.mjs`. The chance of winning is 244/495 (exact), so the return is 98.5859% (house edge 1.41%).
  A million rounds through the same rules agree within 0.02 points.
- Sound: a new dice rattle (`dice` in `js/audio.js`), plus the existing point chime.

### Added: "Jump back in" in the lobby

- The last four games opened on this device are shown above the game list. It is kept in local storage only, and the row
  does not appear if storage is blocked.

### How it was checked

- Math: the enumeration above and the Monte Carlo cross-check.
- Browser (headless Chromium): twelve craps rounds played through the real buttons, the balance moved with the wins and losses,
  and there were no page errors. The jump row listed the last four games I opened, newest first. All 34 screens mount.

### Not verified

- The dice rattle and the point chime have not been listened to.
- The roll animation and the log have been checked from screenshots only.

## Unreleased: Gem Stack (free play) and Matter.js

### Added: Gem Stack, a free-play arcade game

- Drop gem blocks onto a tower. Each one that lands on the stack adds a level; a miss or a tower that leans past its base
  ends the run. A drop placed close to the middle of the tower earns a "Perfect!".
- Physics from Matter.js 0.20.0 (MIT), vendored in `assets/vendor/matter/` with its licence. It loads the first time the
  screen opens.
- Free play: no tokens are staked or paid, and rounds do not count toward the daily limit. The only stored value is your best
  height, in local storage (and kept in memory if storage is blocked).
- A new "Free play" filter in the lobby.

### Added: Coin Pusher, a free-play arcade game

- Tap the shelf to drop a coin where you want it. A plate sweeps back and forth and pushes coins off the front edge into the tray.
  The number pushed off is counted for the visit, and the shelf can be cleared. Nothing is staked or paid.
- Physics: the same Matter.js build, now loaded through `js/physics.js`, which both physics games share.
- Lobby tile in the "Free play" filter, with its own art.
- Checked: a headless browser tapped the shelf for 40 seconds; the count rose as coins left the shelf, Clear emptied the shelf and kept the count, and there were no page errors. All 33 screens mount. Nobody has played it yet.
- The collapse test judges sideways slide and tilt, not total movement, because blocks sink a few pixels under load and that is
  normal. The first version counted the sinking and ended runs early; the bot test exposed it.

### How it was checked

- Physics harness (Node, the same Matter.js build): centred drops stack 12 blocks with at most 5 px of drift. A 12 px random
  error per drop is what separates a stable tower from one that leans.
- Browser (headless Chromium): an aiming bot that predicts the sway over its click latency reached a height of 11 and ended on
  a real lean. A random dropper fell at 6, set a new best, and Play again restarted at zero with no page errors.
- The lobby's "Free play" filter shows only Gem Stack, with its tile art.

### Not verified

- Feel: how the sway and the difficulty curve play for a person. The sway is slowed so a quarter-second reaction is about 20 px,
  but nobody has played it yet.
- Touch: tapping the play area drops a block, but only the headless browser has tried it.

## Unreleased: crypto currency symbol

### Changed: ₿ instead of $

- Every amount in the app now shows the ₿ symbol: chips, balances, payouts, the coin icon, the "Your numbers" panel and the
  copy. The unit is called "crypto tokens" in the text. Play money, no cash value, is unchanged.
- The symbol is one constant, `CURRENCY` in `js/ui.js`. Change it there to change it everywhere.
- The two coin artworks (`assets/symbols/coin.svg` and `assets/sins/greed.svg`) show ₿ instead of $.
- Older entries below still say $ and "dollar tokens": they describe what shipped at the time, so they are left as written.

### How it was checked

- Syntax: every module under `js/` and `tools/` parses (`node --check`).
- Browser (headless Chromium): all 31 screens (the lobby and every game) mount with no page or console errors, and the
  lobby and the chip row show ₿. The glyph renders in the fallback font used here.
- Math: the dice, plinko, bonus and Baccarat checks still give their stated figures (the change touched strings only).

### Not verified

- Whether ₿ renders on every phone and operating system: the glyph is in the fallback font here, not in the game's font.
- `screenshots/` still shows the old $ screens. They were not regenerated.

## Unreleased: Baccarat

### Added: Baccarat (punto banco)

- Bet on the Player (pays 1 to 1), the Banker (pays 0.95 to 1 after a 5% commission) or a Tie (pays 8 to 1). A Player or
  Banker bet is returned on a tie.
- Both hands are dealt one card at a time in deal order, with running totals, a natural call-out, and a winning-hand glow.
- A road of the last 30 results (session only, not saved) sits under the table.
- Odds: `tools/simulate-baccarat.mjs` enumerates every possible hand exactly on an endless deck. Banker 98.94%, Player 98.77%,
  Tie 85.88%. A Monte Carlo of one million hands through the same rules agrees to within 0.04 points.
- The rules live in `js/games/baccarat-rules.js` with no DOM, so the game and the math check share one implementation.
  Hand-traced checks covered the natural rule, the player's third-card draw and the banker's third-card table.

### How it was checked

- Math: the enumeration above (total probability 1.000000000000), and the Monte Carlo cross-check.
- Browser (headless Chromium): the smoke test deals six rounds with no page or console errors. Screenshots at 1280px and
  390px show no sideways overflow.

### Not verified

- Sound: the card and win sounds on this table have not been listened to.
- Motion: the card reveal has been measured from screenshots only; nobody has watched it.
- The road and the zone glow have not been checked on a touch device.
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
- All four are in the lobby under the **Free play** filter, next to the other points-only games, keep their best score across reloads, and respect the same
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
