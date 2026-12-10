# Freeplay

A private, local, **play-money** casino floor. Amounts are shown as crypto tokens (₿), which have
no cash value. No accounts, no store, no cash-out, no prizes.
Plain HTML, CSS and JavaScript: no build step, nothing leaves your machine.

```powershell
docker compose up -d --build     # http://localhost:8082
docker compose down
```

Any static file server works too (serve this folder). Use `$env:PORT = 9000` to change the port.
After changing files, hard-refresh the page (Ctrl+F5): a change after the `#` in the address does not reload scripts.

## Games

Most games here pay the house's edge, usually a 96% long-run return. The **Player-favored** games (the lobby's "Player-favored"
filter, each marked in the table below) return about 102% on average, so the house loses money on them over time. They are
there for fun and are marked as such. Every return in the table is a stated number that a simulator in `tools/` proves, exactly
where the game can be enumerated.

Every table and machine is now real 3D (Three.js) with an automatic flat fallback if WebGL is unavailable.

| Game | Rules | Honest long-run return |
|---|---|---|
| Hailstone | A number from 1 to 63 is drawn (63 equally likely). The game follows the hailstone rule, halving an even number and tripling an odd one and adding 1, until it reaches 1, drawing the path as a line, and the number of steps pays: 0 to 10 steps (18 numbers) 0.4×, 11 to 20 (25) 0.5×, 21 to 30 (9) 0.7×, 31 to 60 (3) 1.2×, 61 or more (8: 27, 31, 41, 47, 54, 55, 62, 63) 3.86×. The player picks Calm (these pays) or Wild before each deal; Wild pays nothing for 20 steps or fewer, then 1×, 3× and 5.31× for 21 to 30, 31 to 60 and 61 or more, with the same return | 96.0000% exact on both pay tables (`node tools/simulate-hailstone.mjs`, enumerates all 63 numbers and counts the steps a second way, by memoized recursion, with known values such as 27 taking 111 steps) |
| Hailstone Boost (player-favored) | Hailstone with 31 to 60 steps paying 1.26× and 61 or more paying 4.31× on the Calm table (the other bands unchanged); its Wild table pays 3.06× and 5.76× for 31 to 60 and 61 or more | 102.0000% exact on both tables (`node tools/simulate-hailstone.mjs`) |
| Map Colors | Six regions on a map, each of the 15 pairs of regions touching or not, drawn on its own (32,768 equally likely maps). The game colors the map so no two touching regions share a color, using as few as it can, and that number pays: 1 or 6 colors (one map each, 2 in all) 1,058.24×, 2 colors (5,176 maps) 1×, 3 colors (22,377) 0.4×, 4 colors (5,042) 2×, 5 colors (171) 30×. The player picks Calm (these pays) or Wild before each deal; Wild pays 930.64× for 1 or 6 colors, 0.5× for 2, nothing for 3, 4× for 4 and 40× for 5, with the same return | 96.0000% exact on both pay tables (`node tools/simulate-mapcolors.mjs`, enumerates all 32,768 maps, finds the colors two ways, by search and by the fewest independent sets, and checks every coloring) |
| Map Colors Boost (player-favored) | Map Colors with 1 or 6 colors paying 1,699.28× and 5 colors paying 34× on the Calm table (the other bands unchanged); its Wild table pays 1,571.68× and 44× | 102.0000% exact on both tables (`node tools/simulate-mapcolors.mjs`) |
| Room Booking | Five bookings are made on an 8-hour day, each starting at hour 0 to 5 and lasting 1, 2 or 3 hours, drawn on its own from the 18 possible slots (1,889,568 equally likely sets, repeats allowed). The booking desk sorts them into rooms, two bookings sharing a room only if they do not overlap; the fewest rooms that will do is the most bookings in progress at any hour, 1 to 5, and it pays: 1 room (3,600 sets) 46.84×, 2 rooms (557,640) 0.9×, 3 rooms (981,540) 0.5×, 4 rooms (313,320) 1.5×, 5 rooms (33,468) 5.46×. The player picks Calm (these pays) or Wild before each deal; Wild pays 119.21× for 1 room, 0.2× for 2, nothing for 3, 3× for 4 and 9.96× for 5, with the same return | 96.0000% exact on both pay tables (`node tools/simulate-roombooking.mjs`, enumerates all 1,889,568 sets and checks that the booking-desk method uses exactly the busiest-hour number of rooms and never double-books one) |
| Room Booking Boost (player-favored) | Room Booking with one room paying 63.83× and five rooms paying 7.02× on the Calm table (the other bands unchanged); its Wild table pays 136.2× and 11.52× | 102.0000% exact on both tables (`node tools/simulate-roombooking.mjs`) |
| Tide Pools | Six columns stand side by side, each 0, 1, 2 or 3 blocks tall and drawn on its own (4,096 equally likely sets). Rain fills every dip between taller columns, one unit at a time: a column holds water up to the lower of the tallest column on its left and on its right, minus its own height. The total water, 0 to 12 units, pays: 0 nothing (610 sets), 1 0.2× (788), 2 0.4× (851), 3 0.7× (674), 4 1× (481), 5 1.6× (306), 6 2.4× (193), 7 4.12× (98), 8 or more 11.84× (95). The player picks Calm (these pays) or Wild before each deal; Wild pays nothing for 0, 1 or 2 units and 0.3×, 0.8×, 1.6×, 4×, 6.72× and 15× for 3, 4, 5, 6, 7 and 8 or more, with the same return | 96.0000% exact on both pay tables (`node tools/simulate-tidepools.mjs`, enumerates all 4,096 sets and counts the water a second way, level by level) |
| Tide Pools Boost (player-favored) | Tide Pools with 7 units paying 5.29× and 8 or more paying 13.22× on the Calm table (the other bands unchanged); its Wild table pays 6.94× and 17.36× for 7 and 8 or more | 102.0000% exact on both tables (`node tools/simulate-tidepools.mjs`) |
| Mirror Maze | A 3×3 grid in which each cell is empty, a "/" mirror or a "\" mirror, drawn on its own (19,683 equally likely layouts). A beam of light enters the left edge of the middle row heading right and turns a quarter turn at every mirror until it leaves the grid, and the number of mirrors it bounces off pays: 0 bounces (729 layouts) 5×, 1 (6,318) 0.2×, 2 (6,372) 0.4×, 3 (3,636) 0.7×, 4 (950) 1.5×, 5 (714) 2.2×, 6 or 7 (762) 4.24×, 8 or more (202) 13.2×. The player picks Calm (these pays) or Wild before each deal; Wild pays 5× for no bounce, nothing for 1 or 2, then 0.5×, 2×, 4×, 5.56× and 21.98× for 3, 4, 5, 6 to 7 and 8 or more, with the same return | 96.0000% exact on both pay tables (`node tools/simulate-mirrormaze.mjs`, enumerates all 19,683 layouts and checks that every beam retraces itself from its exit) |
| Mirror Maze Boost (player-favored) | Mirror Maze with 6 or 7 bounces paying 5.09× and 8 or more paying 15.84× on the Calm table (the other bands unchanged); its Wild table pays 6.41× and 24.62× | 102.0000% exact on both tables (`node tools/simulate-mirrormaze.mjs`) |
| Symmetry Grid | A 3×3 grid of light and dark cells, each drawn on its own (512 equally likely patterns). The game turns and flips the grid, testing six moves (quarter turn, half turn, two straight mirrors, two diagonal mirrors), and the set of moves that leave it looking the same pays: no symmetry (288 patterns) 0.2×, one mirror line (192) 1×, half turn only (8) 3×, two diagonal mirrors (8) 6×, two straight mirrors (8) 6×, all eight (8) 15.24×. The player picks Calm (these pays) or Wild before each deal; Wild pays nothing for no symmetry, then 0.5×, 5×, 12×, 12× and 20.44× up the bands, with the same return | 96.0000% exact on both pay tables (`node tools/simulate-symmetrygrid.mjs`, enumerates all 512 patterns and checks the symmetry counts by Burnside's lemma) |
| Symmetry Grid Boost (player-favored) | Symmetry Grid with all eight symmetries paying 19.08× on the Calm table (the other bands unchanged); its Wild table pays 24.28× | 102.0000% exact on both tables (`node tools/simulate-symmetrygrid.mjs`) |
| Cheapest Route | A 3×3 grid of tolls, each 1, 2 or 3 and drawn on its own (19,683 equally likely grids). A traveler goes from the top-left to the bottom-right cell, right or down only, paying every cell on the way; the game walks the cheapest of the six routes. The cost, 5 to 15, pays: 5 pays 12×, 6 3×, 7 0.9×, 8 0.4×, 9 0.2×, 10 0.3×, 11 0.8×, 12 3.02×, 13 or more 6.32×. The player picks Calm (these pays) or Wild before each deal; Wild pays nothing for costs 8, 9 and 10, 0.2× for 7, 2× for 6, 10× for 5, 0.6× for 11, 6.02× for 12 and 41.44× for 13 or more, with the same return | 96.0000% exact on both pay tables (`node tools/simulate-cheapestroute.mjs`, enumerates all 19,683 grids and checks each cost with a dynamic-programming sweep) |
| Cheapest Route Boost (player-favored) | Cheapest Route with a cost of 12 paying 4.34× and 13 or more paying 8.06× on the Calm table (the other bands unchanged); its Wild table pays 7.34× and 43.18× | 102.0000% exact on both tables (`node tools/simulate-cheapestroute.mjs`) |
| Gear Train | Three gears mesh in a row, each with 4, 6, 8, 9, 10 or 12 teeth, drawn on its own (216 equally likely outcomes). A mark sits at the top of every gear. The first gear turns until all three marks are home together: that takes the least common multiple of the tooth counts, so the first gear makes lcm / its teeth turns. Seven bands pay by turns: 1 to 2 turns 0.1×, 3 to 4 0.3×, 5 to 6 0.6×, 8 to 10 1×, 12 to 15 1.6×, 18 to 20 2.5×, 36 or more 7.77×. The player picks Calm (these pays) or Wild before each spin; Wild pays nothing for 6 turns or fewer, then 0.4×, 2×, 5× and 11.77× for 8 to 10, 12 to 15, 18 to 20 and 36 or more, with the same return | 96.0000% exact on both pay tables (`node tools/simulate-geartrain.mjs`, enumerates all 216 outcomes and turns the gears tooth by tooth to check the lcm rule) |
| Gear Train Boost (player-favored) | Gear Train with the top band (36 or more turns) paying 9.39× on the Calm table (the other bands unchanged); its Wild table pays 13.39× | 102.0000% exact on both tables (`node tools/simulate-geartrain.mjs`) |
| Switch Grid | A 4×4 grid of lights, scrambled by a random set of presses on a dark grid (pressing a light toggles it and the lights above, below, left and right). That gives 4,096 equally likely boards (each reached by 16 press sets). The game plays the fewest presses that clear the grid, 0 to 7, and the count pays: 0 presses (already dark, 1 in 4,096) 176.06×, 1 press (16 boards) 40×, 2 presses (120) 5×, 3 presses (560) 1×, 4 presses (1,387) 0.3×, 5 presses (1,440) 0.25×, 6 presses (540) 1×, 7 presses (32) 20×; stake back included | 96.0000% exact (`node tools/simulate-switchgrid.mjs`, enumerates all 65,536 press sets) |
| Switch Grid Boost (player-favored) | Switch Grid with an already dark grid paying 421.82× (the other pays unchanged) | 102.0000% exact (`node tools/simulate-switchgrid.mjs`, enumerates all 65,536 press sets) |
| Dial Spread | Three dials each show a digit 0 to 9, every dial drawn on its own (1,000 outcomes, repeats allowed). The spread is the highest digit minus the lowest. Tight and wide spreads both pay: spread 0 (three alike, 10 outcomes, 1 in 100) 20.7×, 1 or 9 (54 each) 3×, 2 or 8 (96) 1.2×, 3 or 7 (126) 0.5×, 4 or 6 (144) 0.2×, 5 (150) 0.1×; stake back included | 96.0000% exact (`node tools/simulate-dialspread.mjs`, enumerates all 1,000 outcomes) |
| Dial Spread Boost (player-favored) | Dial Spread with three alike paying 26.7× (the other pays unchanged) | 102.0000% exact (`node tools/simulate-dialspread.mjs`, enumerates all 1,000 outcomes) |
| Bracket | Eight teams seeded 1 (strongest) to 8 are drawn at random into the eight slots of a knockout bracket (slots 1-2, 3-4, 5-6, 7-8 play in round 1; each half of four meets in round 2; the halves meet in the final). The round in which seeds 1 and 2 can meet pays: round 1 (same pair, 1 in 7) 3.12×, round 2 (same half, 2 in 7) 1×, the final (opposite halves, 4 in 7) 0.4×; stake back included | 96.0000% exact (`node tools/simulate-bracket.mjs`, enumerates the 56 slot pairs and cross-checks all 40,320 draws) |
| Bracket Boost (player-favored) | Bracket with a round-1 meeting paying 3.54× (the other pays unchanged) | 102.0000% exact (`node tools/simulate-bracket.mjs`, enumerates the 56 slot pairs and cross-checks all 40,320 draws) |
| Balance Beam | Six chips numbered 1 to 6 (they weigh their numbers, 21 in all) are split at random, three on each pan of a seesaw (all 20 splits equally likely). The beam tips toward the heavier pan; the pay grows with the difference between the pans: 1 pays 0.1× (6 splits), 3 pays 0.4× (6), 5 pays 1× (4), 7 pays 2× (2), 9 (1-2-3 against 4-5-6) pays 4.1× (2, 1 in 10); stake back included | 96.0000% exact (`node tools/simulate-balancebeam.mjs`, enumerates all 20 splits) |
| Balance Beam Boost (player-favored) | Balance Beam with a difference of 9 paying 4.7× (the other pays unchanged) | 102.0000% exact (`node tools/simulate-balancebeam.mjs`, enumerates all 20 splits) |
| Cycle Count | Five tiles numbered 1 to 5 are dealt into five slots (all 120 arrangements equally likely). Follow the tiles (slot 1 holds a tile, go to that slot, and so on): the slots split into 1 to 5 cycles, drawn as chains. More cycles pay more: 1 cycle 0.2× (24 arrangements), 2 cycles 0.4× (50), 3 cycles 1× (35), 4 cycles 3× (10), 5 cycles (every tile in its own slot) 25.4× (1 in 120); stake back included | 96.0000% exact (`node tools/simulate-cyclecount.mjs`, enumerates all 120 arrangements) |
| Cycle Count Boost (player-favored) | Cycle Count with five cycles paying 32.6× (the other pays unchanged) | 102.0000% exact (`node tools/simulate-cyclecount.mjs`, enumerates all 120 arrangements) |
| Tangle | Five tiles numbered 1 to 5 are shuffled into a row (all 120 orders equally likely). An inversion is a pair in the wrong order (a bigger number left of a smaller one), 0 to 10 in all. The pay depends on min(inversions, 10 − inversions): 0 or 10 inversions (2 orders) 27.5×, 1 or 9 (8 orders) 3×, 2 or 8 (18) 1×, 3 or 7 (30) 0.4×, 4 to 6 (62) 0.1×; stake back included | 96.0000% exact (`node tools/simulate-tangle.mjs`, enumerates all 120 orders) |
| Tangle Boost (player-favored) | Tangle with a perfectly tidy or perfectly backwards row paying 31.1× (the other pays unchanged) | 102.0000% exact (`node tools/simulate-tangle.mjs`, enumerates all 120 orders) |
| Zigzag | Six bars of heights 1 to 6 in a random order (all 720 orders equally likely). A turn is an inner bar higher than both neighbors or lower than both, so there are 0 to 4 turns. Fewer turns pay more: 0 turns 20.4× (2 orders, 1 in 360), 1 turn 4× (60), 2 turns 1× (236), 3 turns 0.5× (300), 4 turns 0.2× (122); stake back included | 96.0000% exact (`node tools/simulate-zigzag.mjs`, enumerates all 720 orders) |
| Zigzag Boost (player-favored) | Zigzag with no turns paying 42× (the other pays unchanged) | 102.0000% exact (`node tools/simulate-zigzag.mjs`, enumerates all 720 orders) |
| Gap Fill | Three different numbers are drawn from 1 to 9 (all 84 draws equally likely). Sorted, the smaller gap between neighbors pays: gap 1 (49 of 84 draws) 0.2×, gap 2 (25) 1×, gap 3 (9) 4×, gap 4 (only 1-5-9, 1 in 84) 9.84×; stake back included | 96.0000% exact (`node tools/simulate-gapfill.mjs`, enumerates all 84 draws) |
| Gap Fill Boost (player-favored) | Gap Fill with a smallest gap of 4 paying 14.88× (the other pays unchanged) | 102.0000% exact (`node tools/simulate-gapfill.mjs`, enumerates all 84 draws) |
| Compass Pick | Pick one of eight compass directions; a needle then lands on each direction 1 time in 8. The pay depends on the steps around the compass from your pick: exact hit 4× (1 in 8), one step away 1.2× (2 in 8), two steps 0.64× (2 in 8), three or four steps lose; stake back included. The circle looks the same from every direction, so every pick returns the same | 96.0000% exact for every pick (`node tools/simulate-compasspick.mjs`, enumerates all 8 picks and 8 landings) |
| Compass Pick Boost (player-favored) | Compass Pick with an exact hit paying 4.48× (the other pays unchanged) | 102.0000% exact for every pick (`node tools/simulate-compasspick.mjs`, enumerates all 8 picks and 8 landings) |
| Color Runs | Seven gems in a row, each one of three colors, every gem drawn on its own. A run is a block of neighboring gems of one color; fewer runs pay more: 1 run 180.64× (3 rows in 2,187), 2 runs 10×, 3 runs 3×, 4 runs 0.8×, 5 runs 0.3×, 6 runs 0.1×, 7 runs loses; stake back included | 96.0000% exact (`node tools/simulate-colorruns.mjs`, enumerates all 2,187 rows) |
| Color Runs Boost (player-favored) | Color Runs with one run paying 224.38× (the other pays unchanged) | 102.0000% exact (`node tools/simulate-colorruns.mjs`, enumerates all 2,187 rows) |
| Orbit Match | Two rings of six slots, each slot one of four symbols (star, crown, gem, coin), every slot drawn on its own. The inner ring turns to the position where the most slots match the outer ring; that count pays: 2 matches 0.2×, 3 0.6×, 4 1.8×, 5 6×, 6 104.15× (1 pair of rings in 690); 0 or 1 loses; stake back included | 96.0004% exact (`node tools/simulate-orbitmatch.mjs`, enumerates all 16,777,216 pairs of rings) |
| Orbit Match Boost (player-favored) | Orbit Match with six matches paying 145.52× (the other pays unchanged) | 101.9993% exact (`node tools/simulate-orbitmatch.mjs`, enumerates all 16,777,216 pairs of rings) |
| Tile Flip | Eight face-down tiles hold four symbols, two of each, shuffled when you deal. You flip any three; a pair among them pays by its symbol (star 5×, crown 2×, gem 1.2×, coin 0.76×, stake back included), no pair loses. A pair shows in 24 of the 56 possible picks. Which tiles you tap cannot change the odds | 96.0000% exact (`node tools/simulate-tileflip.mjs`, enumerates all 56 picks and all 2,520 arrangements) |
| Tile Flip Boost (player-favored) | Tile Flip with the pair pays star 5.5×, crown 2.1×, gem 1.2×, coin 0.72× | 102.0000% exact (`node tools/simulate-tileflip.mjs`, enumerates all 56 picks and all 2,520 arrangements) |
| Multiplier Duo | Two cards are turned over, a prize card (ten-card strip: five blanks, ×0.4 twice, ×0.8 twice, ×2.4) and a multiplier card (ten-card strip: ×1 eight times, ×2, ×10). The pay is prize times multiplier, stake back included; the best pair pays 24× (1 pair in 100) | 96.0000% exact (`node tools/simulate-multiplierduo.mjs`, enumerates all 100 pairs) |
| Multiplier Duo Boost (player-favored) | Multiplier Duo with the top prize card ×2.7 instead of ×2.4 (best pair 27×) | 102.0000% exact (`node tools/simulate-multiplierduo.mjs`, enumerates all 100 pairs) |
| Ring Echo | A ring of 12 segments (values ×0.1, 0, 0.3, 0, 0.6, 0, 0.3, 0, 0.1, 0, 4.36, 0); the pointer lands on each 1 time in 12. A stop pays its segment's value plus half of each neighbor's (the ring wraps), stake back included | 96.0000% exact (`node tools/simulate-ringecho.mjs`, enumerates all 12 stops) |
| Ring Echo Boost (player-favored) | Ring Echo with the big segment worth 4.72× instead of 4.36× | 102.0000% exact (`node tools/simulate-ringecho.mjs`, enumerates all 12 stops) |
| Domino Chain | Three dominoes from the 28-tile double-six set. Two tiles connect when they share a pip count. A ring (all three join in a loop, 35 of 3,276 hands) pays 33.66×, a chain (all three in a line, 756 hands) 2×, a link (two connect, 1,820 hands) 0.25×; no connection (665 hands) loses; stake back included | 96.0043% exact (`node tools/simulate-dominochain.mjs`, enumerates all 3,276 hands) |
| Domino Chain Boost (player-favored) | Domino Chain with the ring paying 39.27× (chain and link unchanged) | 101.9979% exact (`node tools/simulate-dominochain.mjs`, enumerates all 3,276 hands) |
| Cluster Pop | A 3×3 grid of gems in three, four or five colors (your choice), each drawn on its own. Gems of one color touching along a side form a cluster; each cluster pays by its size and all clusters add up. Four colors: 2 pays 0.1×, 3 0.4×, 4 1×, 5 2.5×, 6 6×, 7 20×, 8 100×, all 9 4,302.06× (stake back included); three colors pay less and often (all 9 703.36×), five pay more and rarely (all 9 64,811.2×) | 96.0000% exact for every color count (`node tools/simulate-clusterpop.mjs`, enumerates all 19,683, 262,144 and 1,953,125 grids) |
| Cluster Pop Boost (player-favored) | Cluster Pop with the whole-grid pay raised for a 102% return: 8,234.22× on four colors, 1,097.02× on three, 88,248.7× on five (all other pays unchanged) | 102.0000% exact for every color count (`node tools/simulate-clusterpop.mjs`, enumerates all 19,683, 262,144 and 1,953,125 grids) |
| Pack Rip (player-favored) | Trading-card packs of original creatures. Pick a Sprout (₿1), Ember (₿5) or Prism (₿25) pack, tear it open and flip five cards, rarest last. Six rarities pay a multiple of the stake (common 0.05× up to mythic 100×); the pack pays the sum of its five cards. The cards are a collection for show and have no value; seven sets, Glowfen (81 creatures), Starfall (54), Frostveil (45), Tidepool (45), Cindervale (45), Cloudreach (45) and Gearwick (45), switched on the set rack of mini packs beside the pack, each with a Binder kept in this browser (filters, missing-only, most pulled) | 102.0000% exact on every tier (`node tools/simulate-packrip.mjs`, exact by the slot odds and 4 million packs played per tier) |
| Gem Rush Boost (player-favored) | Gem Rush on a boosted paytable: every payout scaled by 1.02/0.99, so the house pays back more than it takes | 102.0000% exact (`node tools/simulate-slots-exact.mjs`) |
| Pretty Girls | Slot machine with illustrated heroines (mage, archer, explorer, chef, astronaut, musician, painter), a queen wild and a star scatter | 99.0000% (the default paytable, not Gem Rush's; exact, `node tools/simulate-slots-exact.mjs`) |
| Seven Deadly Sins (7 machines) | Pride, Greed, Wrath, Envy, Sloth, Gluttony, Lust: one slot machine each, sharing nine symbols (a halo wild, a star scatter) | 99.0000% each (the default paytable, not Gem Rush's; exact, `node tools/simulate-slots-exact.mjs`) |
| Gem Rush 3D HD | Gem Rush 3D with five of its symbols rendered from Blender models (tools/assets/): ruby, topaz, amethyst, emerald and diamond. Same math as Gem Rush 3D | 101.0000% (the Gem Rush paytable; exact, `node tools/simulate-slots-exact.mjs`) |
| Horse Race | Back one of six horses; each has a one-in-six chance and a win returns 5.76 times the stake | 96.0000% exact (`node tools/simulate-horses.mjs`) |
| Horse Race Boost (player-favored) | Horse Race at 102%: a win returns 6.12 times the stake (back one of six horses, one in six) | 102.0000% exact (`node tools/simulate-horses.mjs`) |
| Three Card Poker | Ante, then play (a second bet equal to the ante) or fold. Dealer needs Queen high or better; the ante pays 1 to 1 if the dealer does not qualify. An ante bonus pays on your hand either way: straight flush 5 to 1, three of a kind 4 to 1, straight 1 to 1. Suggested play: Queen-6-4 or better | 97.9853% exact with the suggested play and the ante bonus (`node tools/simulate-tcp.mjs`) |
| Three Card Poker Boost (player-favored) | Three Card Poker with a win paying 1.10 to 1, and the ante paying 1.10 to 1 when the dealer does not qualify. Same ante bonus and suggested play (Queen-6-4 or better) | 102.0958% with the suggested play and the ante bonus (exact, `node tools/simulate-tcp.mjs`) |
| Sic Bo | Three dice, one bet a roll. Small (total 4 to 10) and Big (11 to 17) pay 1 to 1 and lose on any triple. A single number pays 1 to 1 for each die showing it (2 to 1 for two, 3 to 1 for three) | Small and Big 97.2222%; a single number 92.1296% (exact, `node tools/simulate-sicbo.mjs`) |
| Sic Bo Boost (player-favored) | Sic Bo with the pays raised: Small and Big 1.10 to 1, a single number 1.20 to 1 for each die that shows it (2.40 to 1 for two, 3.60 to 1 for three) | Small and Big 102.0833%; a single number 102.1296% (exact, `node tools/simulate-sicbo.mjs`) |
| Craps | Pass line: a 7 or 11 on the come-out wins, 2, 3 or 12 loses; otherwise roll the point again before a 7. Pays 1 to 1 | 98.5859% exact (chance of winning 244/495, `node tools/simulate-craps.mjs`) |
| Craps Boost (player-favored) | Pass line with a win paying 1.07 to 1, the closest two-decimal pay to 102% | 102.0364% exact (chance of winning 244/495, `node tools/simulate-craps.mjs`) |
| Baccarat | Bet on the Player, the Banker or a Tie. Two cards each, closest to nine wins. Player pays 1 to 1, Banker 0.95 to 1 (5% commission), Tie 8 to 1 | Banker 98.94%, Player 98.77%, Tie 85.88% (exact on an endless deck, `node tools/simulate-baccarat.mjs`) |
| Baccarat Boost (player-favored) | The same table with the closest two-decimal pays to 102% on each bet: Player 1.07 to 1, Banker 1.02 to 1 with no commission, Tie 9.69 to 1 | Banker 102.1450%, Player 101.8949%, Tie 102.0099% (exact on an endless deck, `node tools/simulate-baccarat.mjs`) |
| Chuck-a-luck | Bet on a number from 1 to 6; three dice are rolled. One match pays 1:1, two 2:1, three 11.36:1 | 96.0000% exact (`node tools/simulate-chuck.mjs`) |
| Chuck-a-luck Boost (player-favored) | Chuck-a-luck with two matches paying 2.88:1 and three matches 11.12:1 (one match stays 1:1) | 102.0000% exact (`node tools/simulate-chuck.mjs`, enumerates all 216 rolls) |
| Dragon Tiger | One card to the Dragon and one to the Tiger; higher card wins, ties return half the stake | 96.15% (exact, `node tools/simulate-dragon.mjs`) |
| Dragon Tiger Boost (player-favored) | Dragon Tiger at the closest two-decimal pay to 102%: the higher card pays 1.13:1, a tie returns half the stake | 102.1538% (`node tools/simulate-dragon.mjs`, exact over the 13 ranks) |
| Gem Rush (slots) | 5 reels, 10 paylines, crown wild, star scatter. Flat version, plus **Gem Rush 3D** on real 3D drum reels | 101.0000% exact (`node tools/simulate-slots-exact.mjs`, enumerates all 79 million reel stops; the paytable scaled by 1.01/0.99 from the old 99%) |
| Vault Rush Boost (player-favored) | Vault Rush 3D on a boosted paytable and coin scale (coins and the grand prize × 1.0314): lines 69.5617%, Hold & Win 32.5263% | 102.0880% exact (`node tools/simulate-holdwin.mjs`) |
| Vault Rush (Hold & Win) | 3D drum reels, same lines, plus bonus coins: 6+ start respins, 3 respins reset by each new coin, MINI/MINOR/MAJOR coins, GRAND for a full grid | 99.0499% exact (lines 67.5139%, Hold & Win 31.5361%, `node tools/simulate-holdwin.mjs`) |
| Blackjack | 3D table: 6 decks, dealer stands on all 17s, 3:2, double any two cards, no split yet; each hand from a fresh six-deck shoe | 99.0993% under the suggested chart (exact, `node tools/simulate-blackjack.mjs`) |
| Blackjack Boost (player-favored) | Blackjack with naturals paying 2.2 to 1 | 101.9892% under the suggested chart (exact, closest pay to 102%, `node tools/simulate-blackjack.mjs`) |
| European Roulette | 3D wheel and ball; single zero, straight 35:1, dozens/columns 2:1, even money 1:1 | 97.2973% on every bet (exact, `node tools/simulate-roulette.mjs`) |
| European Roulette Boost (player-favored) | The same wheel with the pays raised: straight-up 36.74:1, dozens and columns 2.15:1, even money 1.10:1 | 102.0000% straight-up, 102.1622% on outside bets (exact, closest pays, `node tools/simulate-roulette.mjs`) |
| Boost Dice (player-favored) | Dice Roll at a 102% return. The house loses money on average here | 101.99% to 102.00% (exact, `node tools/simulate-bonus.mjs`; the other boost rows name their own simulators) |
| Coin Flip (player-favored) | Call heads or tails; a right call pays 2.04×. Calls are right half the time | 102.0000% (exact, `node tools/simulate-bonus.mjs`) |
| Lucky Wheel (player-favored) | One spin, five segments: 0×, 1.25×, 2.2×, 4.5× and 12×, with a 102% return | 102.0000% (exact, all 100 draws, `node tools/simulate-bonus.mjs`) |
| Keno | Pick 10 of 80; 20 are drawn. Pay depends on how many of your picks come up. The top prize is about one round in nine million | 96% (exact, `node tools/simulate-keno.mjs`) |
| Keno Boost (player-favored) | Keno with every prize raised: 4 hits 1.07×, 5 hits 3.17×, 6 hits 15.92×, 7 hits 106.25×, 8 hits 1062.47×, 9 hits 10625.01×, all 10 hit 1216414.26× | 102.0000% exact (`node tools/simulate-keno.mjs`) |
| Mines | 5×5 grid with 3, 5 or 10 mines. Reveal safe cells to raise the multiplier, then cash out or hit a mine | 96% at every cash-out point (exact, `node tools/simulate-mines.mjs`) |
| Mines Boost (player-favored) | Mines with the cash-out multiplier set for 102% at every cash-out point | 102.0000% at every cash-out point, exact (`node tools/simulate-mines.mjs`) |
| Plinko | Drop a ball through eight rows of pegs into nine bins; the bin follows a binomial distribution. Edge bins pay 6.08×, center 0.4× | 96% (exact, `node tools/simulate-plinko.mjs`) |
| Plinko Boost (player-favored) | The same nine bins with the multipliers raised: edges 6.43×, center 0.43× | 102.0000% exact (`node tools/simulate-plinko.mjs`) |
| Scratch Card | Scratch a 3×3 grid; three of a kind wins 1.5×, 3×, 10× or 50×. The prize is set when you buy | 96% (exact, `node tools/simulate-scratch.mjs`) |
| Scratch Card Boost (player-favored) | The same grid with the prize table raised to 102%: three of a kind pays 1.58×, 3.21×, 10.65× or 53.1× | 102.0000% exact (`node tools/simulate-scratch.mjs`) |
| High-Low | Call higher or lower than a card; equal ranks push. The payout is set from the exact odds, ties counted in | 96% for every call (exact, `node tools/simulate-hilo.mjs`) |
| High-Low Boost (player-favored) | High-Low with the payout set for a 102% return on every call, ties counted in | 102.0000% for every call, exact (`node tools/simulate-hilo.mjs`) |
| Crash | A multiplier climbs from 1.00×; cash out before it crashes. Auto cash out at 1.5×, 2×, 5× or 10×. The crash point is drawn before the climb | 96.0000% at every cash-out target (exact, `node tools/simulate-crash.mjs`) |
| Crash Boost (player-favored) | Crash with the crash points drawn for 102%. No round busts: every crash point is at least 1.02×. Cash out at 1.02× or more and each point returns 102% | 102.0000% at every cash-out target from 1.02× up, exact (`node tools/simulate-crash.mjs`) |
| Five Card Deal | Five cards dealt face up, no draw. Best hand pays: pair of jacks or better 2:1 up to straight flush 500:1. A pair below jacks loses | 96.1768% exact (`node tools/simulate-fivecard.mjs`, enumerates all 2,598,960 hands) |
| Five Card Deal Boost (player-favored) | Five Card Deal at the closest two-decimal pays to 102%: jacks or better pair 2.18:1, two pair 3.25:1, three of a kind 8.54:1, straight 12.77:1, flush 19.16:1, full house 42.48:1, four of a kind 159.13:1, straight flush 530.36:1 (stake back too) | 102.0000% (`node tools/simulate-fivecard.mjs`, enumerates all 2,598,960 hands) |
| Pick a Box | Six boxes hold 0×, 0.96×, 1.92× or 2.88× of the stake (three empty). Prizes are shuffled when you deal; you open one box | 96.0000% exact (`node tools/simulate-pickbox.mjs`) |
| Triple Seven | Three reels, one payline, 20 stops each. Three sevens 200:1, bars 25:1, bells 15:1, cherries 10:1; a cherry on the first reel pays 3:1 | 96.1125% exact (`node tools/simulate-triple.mjs`, enumerates all 8,000 stops) |
| Pick a Box Boost (player-favored) | Pick a Box on a boosted prize list: 3.06×, 2.04×, 1.02× or empty, three of six boxes empty | 102.0000% exact (`node tools/simulate-pickbox.mjs`) |
| Two Dice Total | Two dice; pick a total from 2 to 12. Each total pays its odds (2 or 12 pays 34.56×, 7 pays 5.76×) | 95.9722% on totals 6 and 8, 96.0000% on the others (cents rounded down; exact, `node tools/simulate-twodice.mjs`) |
| Lucky Five | Five reels, three paylines (top, middle, bottom). Each line takes its own bet and pays from the left: three or more of one symbol. Diamonds pay 200:1 for three, 2000:1 for five | 96.1906% exact (`node tools/simulate-lucky5.mjs`, enumerates all 3,200,000 stops) |
| Lucky Five Boost (player-favored) | Lucky Five on a boosted paytable: lemon pays 29, 50 and 150 (three, four, five) instead of the base pays; about 102% | 101.9506% exact (`node tools/simulate-lucky5.mjs`, enumerates all 3,200,000 reel stops) |
| Triple Seven Boost (player-favored) | Triple Seven on a boosted paytable: cherries 17:1, bells 16:1, sevens 200:1 | 102.0500% exact (`node tools/simulate-triple.mjs`) |
| Nudge Reels | Three reels, one payline, 20 stops each. Three sevens 200:1, bars 25:1, bells 15:1, cherries 10:1; a pair of sevens 5:1 and a pair of bells 2:1; a pair of bars or cherries returns the stake; a pair one stop from a match is nudged to three | 96.0000% exact (`node tools/simulate-nudge.mjs`, all 8,000 stops) |
| Nudge Reels Boost (player-favored) | Nudge Reels on a boosted paytable: cherries 13:1 | 102.0000% exact (`node tools/simulate-nudge.mjs`) |
| Red Dog | Two cards face up. Same rank pays 5:1; adjacent ranks push; otherwise a third card between them pays by the gap (3.5:1 for one rank between, down to 0.08:1 for ten). Outside or on an edge loses | 96.0014% exact (`node tools/simulate-reddog.mjs`, enumerates all 132,600 three-card draws) |
| Red Dog Boost (player-favored) | Red Dog on a boosted spread: same rank 5.7:1, gap 1 pays 3.5:1 down to 0.09:1 for gap 11 | 102.0748% exact (`node tools/simulate-reddog.mjs`) |
| Six Symbols Boost (player-favored) | Six Symbols at 1.2:1 per matching die | 102.1296% exact (`node tools/simulate-symbols.mjs`) |
| Two Dice Total Boost (player-favored) | Two Dice Total with each payout 2% richer | 101.94% to 102.00% by total (exact, cents rounded down, `node tools/simulate-twodice.mjs`) |
| Ladder | Climb up to five rungs; each holds 4 times in 5. Cash out after any rung to keep its multiplier (1.2× to 2.93×); a failed rung loses the stake | 95.85% to 96.26% by cash-out point (exact, cents rounded to nearest, `node tools/simulate-ladder.mjs`) |
| Ladder Boost (player-favored) | Ladder with richer multipliers for a 102% target | 101.76% to 102.40% by cash-out point (exact, cents rounded to nearest, `node tools/simulate-ladder.mjs`) |
| Over or Under Seven | Two dice. Over wins on 8 to 12, Under on 2 to 6; a seven loses both. A win pays 1.3:1 (stake back too) | 95.8333% exact (`node tools/simulate-overunder.mjs`, enumerates all 36 rolls) |
| Over or Under Seven Boost (player-favored) | Over or Under Seven at a 102% return: a win pays 1.45:1 (stake back too) | 102.0833% exact (`node tools/simulate-overunder.mjs`, enumerates all 36 rolls) |
| Same Color Pair | Two cards face up. Both red or both black pays 0.96:1 (stake back too); a mixed pair loses | 96.0784% exact (`node tools/simulate-samecolor.mjs`, enumerates all 2,652 ordered pairs) |
| Same Color Pair Boost (player-favored) | Same Color Pair at the closest two-decimal pay to 102%: both red or both black pays 1.08:1 (stake back too) | 101.9608% (`node tools/simulate-samecolor.mjs`, enumerates all 2,652 ordered pairs) |
| Six Count | Four dice; bet on sixes. One six pays 0.2:1, two 1.62:1, three 9:1, four 50:1; no six loses | 95.9877% exact (`node tools/simulate-sixcount.mjs`, enumerates all 1,296 rolls) |
| Six Count Boost (player-favored) | Six Count with the pays raised to 102%: one six 0.28:1, two 1.77:1, three 9.61:1, four 53.22:1 (stake back too) | 102.0000% exact (`node tools/simulate-sixcount.mjs`, enumerates all 1,296 rolls) |
| Coin Streak | Five fair coin flips. Each flip that holds pays more (1.92× after one, 30.72× after five); cash out after any flip, or lose on a miss | 96.0000% at every cash-out point (exact, `node tools/simulate-coinstreak.mjs`) |
| Coin Streak Boost (player-favored) | Coin Streak at 102%: 2.04× after one flip, 32.64× after five; cash out after any flip, or lose on a miss | 102.0000% at every cash-out point (exact, `node tools/simulate-coinstreak.mjs`) |
| Dice Duel | You and the house each roll two dice. Higher total wins 0.91:1; equal totals push; lower loses | 96.0069% exact (`node tools/simulate-diceduel.mjs`, enumerates all 1,296 pairs of rolls) |
| Dice Duel Boost (player-favored) | Dice Duel at the closest two-decimal pay to 102%: a higher total pays 1.05:1, equal totals push | 102.2184% (`node tools/simulate-diceduel.mjs`, enumerates all 1,296 pairs of rolls) |
| Pick Three of Ten | Pick three numbers from 1 to 10; three are drawn. Two of yours among them pay 4:1, all three pay 9.2:1; fewer than two loses | 96.0000% exact (`node tools/simulate-pickthree.mjs`, enumerates all 14,400 pick-and-draw pairs) |
| Pick Three of Ten Boost (player-favored) | Pick Three of Ten at 102%: two of yours among the drawn pay 4.25:1, all three 11.15:1 (stake back too) | 102.0000% exact (`node tools/simulate-pickthree.mjs`, enumerates all 14,400 pick-and-draw pairs) |
| Lucky Doubles | Roll two dice; a matching pair (6 of 36 rolls) pays 4.76:1 (stake back too). Anything else loses | 96.0000% exact (`node tools/simulate-doubles.mjs`, enumerates all 36 rolls) |
| Double Pick | Choose one face, then roll two dice; both dice show your face (1 roll in 36) pays 33.56:1 (stake back too); anything else loses | 96.0000% exact (`node tools/simulate-doublepick.mjs`, enumerates all six faces and 36 rolls) |
| Double Pick Boost (player-favored) | Double Pick at 102%: both dice showing your face pays 35.72:1 (stake back too) | 102.0000% exact (`node tools/simulate-doublepick.mjs`, enumerates all six faces and 36 rolls) |
| Triple Pick | Choose one face, then roll three dice; all three show your face (1 roll in 216) pays 206.36:1 (stake back too); anything else loses | 96.0000% exact (`node tools/simulate-triplepick.mjs`, enumerates all six faces and 216 rolls) |
| Triple Pick Boost (player-favored) | Triple Pick at 102%: all three showing your face pays 219.32:1 (stake back too) | 102.0000% exact (`node tools/simulate-triplepick.mjs`, enumerates all six faces and 216 rolls) |
| Pick a Rank | Choose one rank (two to ace); two cards are drawn from a fresh deck; both your rank (6 of 1,326 pairs) pays 211.16:1 (stake back too); anything else loses | 96.0000% exact (`node tools/simulate-pickrank.mjs`, enumerates all 13 ranks and 2,652 ordered pairs) |
| Pick a Rank Boost (player-favored) | Pick a Rank at 102%: both cards your rank pays 224.42:1 (stake back too) | 102.0000% exact (`node tools/simulate-pickrank.mjs`, enumerates all 13 ranks and 2,652 ordered pairs) |
| Pick a Suit | Choose one suit; two cards are drawn from a fresh deck; both your suit (78 of 1,326 pairs) pays 15.32:1 (stake back too); anything else loses | 96.0000% exact (`node tools/simulate-picksuit.mjs`, enumerates all 4 suits and 2,652 ordered pairs) |
| Pick a Suit Boost (player-favored) | Pick a Suit at 102%: both cards your suit pays 16.34:1 (stake back too) | 102.0000% exact (`node tools/simulate-picksuit.mjs`, enumerates all 4 suits and 2,652 ordered pairs) |
| Pick a Color | Choose red or black; two cards are drawn from a fresh deck; both your color (650 of 2,652 ordered pairs, about 1 in 4) pays 2.92:1 (stake back too); anything else loses | 96.0784% exact (`node tools/simulate-pickcolor.mjs`, enumerates both colors and 2,652 ordered pairs) |
| Pick a Color Boost (player-favored) | Pick a Color at the closest two-decimal pay to 102%: both cards your color pays 3.16:1 (stake back too) | 101.9608% exact (`node tools/simulate-pickcolor.mjs`, enumerates both colors and 2,652 ordered pairs) |
| Rock Paper Scissors | Pick rock, paper or scissors against a random house hand; a win pays 0.88:1 (stake back too), a tie returns the stake, a loss loses it | 96.0000% exact (`node tools/simulate-rps.mjs`, enumerates all nine pairs) |
| Rock Paper Scissors Boost (player-favored) | The same hands with a win paying 1.06:1: 102.0000% exact (`node tools/simulate-rps.mjs`, enumerates all nine pairs) |
| 21 Plus Three | Your two cards and the dealer's up card make a three-card poker hand: straight flush 40:1, three of a kind 30:1, straight 9.16:1, flush 5:1; a pair returns the stake (push); anything else loses | 95.9964% exact (`node tools/simulate-plus3.mjs`, enumerates all 132,600 deals) |
| 21 Plus Three Boost (player-favored) | The same hands with the straight paying 11:1: 101.9910% exact (`node tools/simulate-plus3.mjs`, enumerates all 132,600 deals) |
| Three of a Color | Three cards dealt from a fresh deck; if all three are one color (red or black) it pays 3.08:1 (stake back too); anything else loses | 96.0000% exact (`node tools/simulate-threecolor.mjs`, enumerates all 132,600 deals) |
| Three of a Color Boost (player-favored) | The same deal with a pay of 3.34:1 for one color: 102.1176% exact (`node tools/simulate-threecolor.mjs`, enumerates all 132,600 deals) |
| First Tail | Pick the flip (1 to 6) on which the first tail of up to six coins lands; a pick of flip n pays 0.96 × 2^n − 1 (0.92:1 for flip one, 60.44:1 for flip six) | 96.0000% exact on every pick (`node tools/simulate-firsttail.mjs`) |
| First Tail Boost (player-favored) | The same coins with each pick paying 1.02 × 2^n − 1 (1.04:1 for flip one, 64.28:1 for flip six) | 102.0000% exact on every pick (`node tools/simulate-firsttail.mjs`) |
| Coin Pattern | Pick one of the eight ways three coins can fall, in order; if the flips match it exactly, the pay is 6.68:1 (stake back too); anything else loses | 96.0000% exact (`node tools/simulate-coinpattern.mjs`, every pattern is 1 in 8) |
| Coin Pattern Boost (player-favored) | The same patterns with a pay of 7.16:1: 102.0000% exact (`node tools/simulate-coinpattern.mjs`) |
| Random Walk | Three fair steps of +1 or -1; pick where the walk ends: -1 or +1 pays 1.56:1 (stake back too), -3 or +3 pays 6.68:1; any other end loses | 96.0000% exact (`node tools/simulate-walk.mjs`, enumerates all eight walks; every pick returns 96%) |
| Random Walk Boost (player-favored) | The same walks with pays of 1.72:1 (ends at -1 or +1) and 7.16:1 (ends at -3 or +3): 102.0000% exact (`node tools/simulate-walk.mjs`) |
| Ace Hunt | One card from a fresh deck. An ace (4 of 52) pays 11.5:1 (stake back too); any other card loses | 96.1538% exact (`node tools/simulate-acehunt.mjs`, enumerates all 52 cards) |
| Ace Hunt Boost (player-favored) | One card from a fresh deck; an ace pays 12.26:1 (stake back too), a 102% return | 102.0000% exact (`node tools/simulate-acehunt.mjs`, enumerates all 52 cards) |
| Suit Hunt | Pick a suit; one card is drawn from a fresh deck. Your suit (13 of 52) pays 2.84:1 (stake back too); any other card loses | 96.0000% exact (`node tools/simulate-suithunt.mjs`, every card for every suit) |
| Crown Wild Triple | Three reels, one payline. The crown is wild and stands in for any symbol; three of a kind pays by symbol (sevens 270:1, bars 54:1, bells 27:1, cherries 14:1); three crowns pay 720:1 | 95.9000% exact (`node tools/simulate-wildtriple.mjs`, enumerates all 8,000 stops) |
| Crown Wild Triple Boost (player-favored) | Crown Wild Triple with three cherries paying 17.94:1 instead of 14:1 (the closest two-decimal pay to 102%); the reels, the wild rule and the other pays are unchanged | 102.0070% exact (`node tools/simulate-wildtriple.mjs`, enumerates all 8,000 stops) |
| Bell Bonus | Three reels, one payline. Sevens 200:1, bars 25:1, cherries 10:1, a lone first-reel cherry 3.26:1. Three bells give one free spin on the same reels | 96.0275% exact (`node tools/simulate-bellbonus.mjs`, enumerates all 8,000 stops; the free spin is added exactly) |
| Bell Bonus Boost (player-favored) | Bell Bonus with a lone first-reel cherry paying 3.57:1 instead of 3.26:1 (the closest two-decimal pay to 102%); the reels and the free spin are unchanged | 101.9996% with the free spin (exact, `node tools/simulate-bellbonus.mjs`, enumerates all 8,000 reel stops) |
| Star Double | Three reels, one payline. Stars are wild and double any win on their line. Sevens 173:1, bars 35:1, bells 17:1, cherries 9:1, three stars 345:1 | 96.1750% exact (`node tools/simulate-stardouble.mjs`, enumerates all 8,000 stops) |
| Star Double Boost (player-favored) | Star Double at 102%: seven 190:1, bar 36:1, bell 18:1, cherry 9.5:1, three stars 355:1 (a winning line with a star pays double, as in Star Double) | 102.0000% exact (`node tools/simulate-stardouble.mjs`, enumerates all 8,000 reel stops) |
| Rising Three | Three cards dealt one at a time; each must rank higher than the one before (13.80% of draws). A rising run pays 5.95:1 (stake back too) | 95.9373% exact (`node tools/simulate-rising.mjs`, enumerates all 132,600 ordered draws) |
| Rising Three Boost (player-favored) | Rising Three at the closest two-decimal pay to 102%: a rising run pays 6.39:1 (stake back too) | 102.0110% (`node tools/simulate-rising.mjs`, enumerates all 132,600 ordered draws) |
| Twin Cards | Two cards face up. A matching rank pays 15.32:1 (stake back too); different ranks lose | 96.0000% exact (`node tools/simulate-twin.mjs`, enumerates all 2,652 ordered pairs) |
| Twin Cards Boost (player-favored) | Twin Cards at 102%: a matching rank pays 16.34:1 (stake back too) | 102.0000% exact (`node tools/simulate-twin.mjs`, enumerates all 2,652 ordered pairs) |
| Twin Reels | Two reels, one payline. Two matching symbols win: sevens 36:1, bars 16:1, bells 5:1, cherries 1:1 | 96.0000% exact (`node tools/simulate-tworeel.mjs`, enumerates all 100 stops) |
| Twin Reels Boost (player-favored) | Twin Reels on a boosted paytable: sevens 38:1, bars 18:1, bells 5.5:1, cherries 1:1 | 102.0000% exact (`node tools/simulate-tworeel.mjs`, enumerates all 100 stops) |
| Neighbor Dice | Roll two dice; faces that differ by exactly one (10 of 36 rolls) pay 2.46:1 (stake back too); otherwise lose | 96.1111% exact (`node tools/simulate-neighbour.mjs`, enumerates all 36 rolls) |
| Neighbor Dice Boost (player-favored) | Neighbor Dice at the closest two-decimal pay to 102%: faces one apart pay 2.67:1 (stake back too) | 101.9444% (`node tools/simulate-neighbour.mjs`, enumerates all 36 rolls; 2.67 is the closest pay to 102%) |
| All Different | Roll three dice; three different faces (120 of 216 rolls) pay 0.73:1 (stake back too); any match loses | 96.1111% exact (`node tools/simulate-alldiff.mjs`, enumerates all 216 rolls) |
| All Different Boost (player-favored) | All Different at the closest two-decimal pay to 102%: three different faces pay 0.84:1 (stake back too) | 102.2222% (`node tools/simulate-alldiff.mjs`, enumerates all 216 rolls) |
| Red Five | Five cards; four red cards pay 4:1, five red cards pay 7.4:1 (stake back too); anything else loses | 96.0404% exact (`node tools/simulate-redfive.mjs`, enumerates all 2,598,960 hands) |
| Face Cards | Three cards; two jacks, queens or kings pay 6:1, three pay 11.5:1 (stake back too); anything else loses | 96.0633% exact (`node tools/simulate-faces.mjs`, enumerates all 22,100 hands) |
| Face Cards Boost (player-favored) | Face Cards at the closest two-decimal pays to 102%: two faces pay 6.43:1, three pay 12.3:1 (stake back too) | 101.9964% (`node tools/simulate-faces.mjs`, enumerates all 22,100 hands) |
| Red Five Boost (player-favored) | Red Five with four reds paying 4.4:1 (five reds 7.4:1) | 102.0228% exact (`node tools/simulate-redfive.mjs`) |
| Five Card Aces | Five cards; two aces pay 18:1, three pay 100:1, four pay 1,500:1 (stake back too); anything else loses | 96.1732% exact (`node tools/simulate-aces5.mjs`, enumerates all 2,598,960 hands) |
| Five Card Aces Boost (player-favored) | Five Card Aces at the closest two-decimal pays to 102%: two aces pay 19.15:1, three pay 106.15:1, four pay 1,590.91:1 (stake back too) | 102.0008% (`node tools/simulate-aces5.mjs`, enumerates all 2,598,960 hands) |
| Thirteen | Two cards; ace is 1, king 13. If the values add to 13 (192 of 2,652 ordered pairs) the bet pays 12.26:1 (stake back too); otherwise it loses | 96.0000% exact (`node tools/simulate-thirteen.mjs`, enumerates all 2,652 ordered pairs) |
| Thirteen Boost (player-favored) | Thirteen at the closest two-decimal pay to 102%: values adding to 13 pay 13.09:1 (stake back too) | 102.0090% (`node tools/simulate-thirteen.mjs`, enumerates all 2,652 ordered pairs) |
| High Total | Roll three dice; a total of 15 or more (20 of 216 rolls) pays 9.37:1 (stake back too); under 15 loses | 96.0185% exact (`node tools/simulate-hightotal.mjs`, enumerates all 216 rolls) |
| High Total Boost (player-favored) | Roll three dice; a total of 15 or more pays 10.02:1 (stake back too), about 102% | 102.0370% exact (`node tools/simulate-hightotal.mjs`, enumerates all 216 rolls) |
| Odd Three | Three cards; ace 1, king 13. An odd total (49.79% of hands) pays 0.93:1 (stake back too); an even total loses | 96.0983% exact (`node tools/simulate-oddthree.mjs`, enumerates all 22,100 hands) |
| Odd Three Boost (player-favored) | Odd Three at the closest two-decimal pay to 102%: an odd total pays 1.05:1 (stake back too) | 102.0733% (`node tools/simulate-oddthree.mjs`, enumerates all 22,100 hands) |
| Same Suit | Two cards; a matching suit (12 of the 51 cards that can follow) pays 3.08:1 (stake back too); different suits lose | 96.0000% exact (`node tools/simulate-samesuit.mjs`, enumerates all 2,652 ordered pairs) |
| Same Suit Boost (player-favored) | Same Suit at 102%: a matching suit pays 3.34:1 (stake back too), the closest two-decimal pay to 102% | 102.1176% (`node tools/simulate-samesuit.mjs`, enumerates all 2,652 ordered pairs) |
| Over Fourteen | Two cards; ace 1, king 13. A total of 15 or more (1,224 of 2,652 ordered pairs) pays 1.08:1 (stake back too); under 15 loses | 96.0000% exact (`node tools/simulate-over14.mjs`, enumerates all 2,652 ordered pairs) |
| Over Fourteen Boost (player-favored) | Over Fourteen at 102%: a total of 15 or more pays 1.21:1 (stake back too) | 102.0000% exact (`node tools/simulate-over14.mjs`, enumerates all 2,652 ordered pairs) |
| Low Dice | Roll two dice; a total of 4 or less (6 of 36 rolls) pays 4.76:1 (stake back too); anything else loses | 96.0000% exact (`node tools/simulate-lowdice.mjs`, enumerates all 36 rolls) |
| Top Card | One card; ace is 1, king 13. Ten or higher (16 of 52 cards) pays 2.12:1 (stake back too); lower loses | 96.0000% exact (`node tools/simulate-topcard.mjs`, enumerates all 52 cards) |
| Pair Parity | Two cards; both values odd or both even (1,308 of 2,652 ordered pairs) pays 0.95:1 (stake back too); mixed loses | 96.1765% exact (`node tools/simulate-pairparity.mjs`, enumerates all 2,652 ordered pairs) |
| Pair Parity Boost (player-favored) | Pair Parity at the closest two-decimal pay to 102%: both odd or both even pays 1.07:1 (stake back too) | 102.0950% (`node tools/simulate-pairparity.mjs`, enumerates all 2,652 ordered pairs) |
| Odd Total | Roll two dice; an odd total (18 of 36 rolls) pays 0.92:1 (stake back too); an even total loses | 96.0000% exact (`node tools/simulate-oddtotal.mjs`, enumerates all 36 rolls) |
| Lucky Seven Cards | Two cards; values total exactly 7 (96 of 2,652 ordered pairs) pays 25.52:1 (stake back too); anything else loses | 96.0000% exact (`node tools/simulate-luckyseven.mjs`, enumerates all 2,652 ordered pairs) |
| Lucky Seven Cards Boost (player-favored) | Lucky Seven Cards at the closest two-decimal pay to 102%: values totalling 7 pay 27.18:1 (stake back too) | 102.0090% (`node tools/simulate-luckyseven.mjs`, enumerates all 2,652 ordered pairs) |
| Twin or Suit | Two cards; same rank or same suit (780 of 2,652 ordered pairs) pays 2.26:1 (stake back too); neither loses | 95.8824% exact (`node tools/simulate-twinorsuit.mjs`, enumerates all 2,652 ordered pairs) |
| Twin or Suit Boost (player-favored) | Twin or Suit at the closest two-decimal pay to 102%: a matching rank or suit pays 2.47:1 (stake back too) | 102.0588% (`node tools/simulate-twinorsuit.mjs`, enumerates all 2,652 ordered pairs) |
| Triple Heads | Three fair coins; three heads (1 in 8) pays 6.68:1 (stake back too); anything else loses | 96.0000% exact (`node tools/simulate-tripleheads.mjs`, enumerates all eight outcomes) |
| Majority Coins | Three fair coins; two or three heads (4 of 8 outcomes) pays 0.92:1 (stake back too); one head or none loses | 96.0000% exact (`node tools/simulate-majoritycoins.mjs`, enumerates all eight outcomes) |
| Double Heads Boost (player-favored) | Double Heads at a 102% return: two heads pays 3.08:1 (stake back too); anything else loses | 102.0000% exact (`node tools/simulate-doubleheads.mjs`, enumerates all four outcomes) |
| Triple Heads Boost (player-favored) | Triple Heads at a 102% return: three heads pays 7.16:1 (stake back too); anything else loses | 102.0000% exact (`node tools/simulate-tripleheads.mjs`, enumerates all eight outcomes) |
| Majority Coins Boost (player-favored) | Majority Coins at a 102% return: two or three heads pays 1.04:1 (stake back too); one head or none loses | 102.0000% exact (`node tools/simulate-majoritycoins.mjs`, enumerates all eight outcomes) |
| Double Heads | Two fair coins; two heads (1 in 4) pays 2.84:1 (stake back too); anything else loses | 96.0000% exact (`node tools/simulate-doubleheads.mjs`, enumerates all four outcomes) |
| Big Die Boost (player-favored) | Big Die at a 102% return: a 5 or 6 pays 2.06:1 (stake back too) | 102.0000% exact (`node tools/simulate-bigdie.mjs`, enumerates all six faces) |
| Odd Die Boost (player-favored) | Odd Die at a 102% return: an odd face pays 1.04:1 (stake back too) | 102.0000% exact (`node tools/simulate-odddie.mjs`, enumerates all six faces) |
| Both Big Boost (player-favored) | Both Big at a 102% return: both 5 or 6 pays 8.18:1 (stake back too) | 102.0000% exact (`node tools/simulate-bothbig.mjs`, enumerates all 36 rolls) |
| Small Doubles Boost (player-favored) | Small Doubles at a 102% return: a double of 1, 2 or 3 pays 11.24:1 (stake back too) | 102.0000% exact (`node tools/simulate-smalldoubles.mjs`, enumerates all 36 rolls) |
| Big Die | One die; a 5 or 6 (2 of 6 faces) pays 1.88:1 (stake back too); 1 to 4 loses | 96.0000% exact (`node tools/simulate-bigdie.mjs`, enumerates all six faces) |
| Odd Die | One die; an odd face (1, 3 or 5) pays 0.92:1 (stake back too); an even face loses | 96.0000% exact (`node tools/simulate-odddie.mjs`, enumerates all six faces) |
| Both Big | Roll two dice; both show 5 or 6 (4 of 36 rolls) pays 7.64:1 (stake back too); anything else loses | 96.0000% exact (`node tools/simulate-bothbig.mjs`, enumerates all 36 rolls) |
| Either Big | Roll two dice; at least one shows 5 or 6 (20 of 36 rolls) pays 0.73:1 (stake back too); otherwise loses | 96.1111% exact (`node tools/simulate-eitherbig.mjs`, enumerates all 36 rolls) |
| Either Big Boost (player-favored) | Roll two dice; at least one shows 5 or 6 pays 0.84:1 (stake back too), about 102%: 102.2222% | 102.2222% exact (`node tools/simulate-eitherbig.mjs`, enumerates all 36 rolls) |
| Just One Big | Roll two dice; exactly one shows 5 or 6 (16 of 36 rolls) pays 1.16:1 (stake back too); none or both loses | 96.0000% exact (`node tools/simulate-justonebig.mjs`, enumerates all 36 rolls) |
| Mixed Coins | Two fair coins; one heads and one tails (2 of 4 outcomes) pays 0.92:1 (stake back too); matching faces lose | 96.0000% exact (`node tools/simulate-mixedcoins.mjs`, enumerates all four outcomes) |
| Lone One | Roll three dice; exactly one shows a 1 (75 of 216 rolls) pays 1.76:1 (stake back too); none or two or more loses | 95.8333% exact (`node tools/simulate-loneone.mjs`, enumerates all 216 rolls) |
| Any Pair | Roll three dice; at least two alike (96 of 216 rolls) pays 1.16:1 (stake back too); all different loses | 96.0000% exact (`node tools/simulate-anypair.mjs`, enumerates all 216 rolls) |
| All Same | Roll three dice; three matching faces (6 of 216 rolls) pay 33.56:1 (stake back too); anything else loses | 96.0000% exact (`node tools/simulate-allsame.mjs`, enumerates all 216 rolls) |
| Double Ace | Two cards; both aces (12 of 2,652 ordered pairs) pay 211.16:1 (stake back too); anything else loses | 96.0000% exact (`node tools/simulate-doubleace.mjs`, enumerates all 2,652 ordered pairs) |
| Double Ace Boost (player-favored) | Double Ace at 102%: both aces pay 224.42:1 (stake back too) | 102.0000% exact (`node tools/simulate-doubleace.mjs`, enumerates all 2,652 ordered pairs) |
| Quad Heads Boost (player-favored) | Quad Heads at a 102% return: four heads pays 15.32:1 (stake back too) | 102.0000% exact (`node tools/simulate-quadheads.mjs`, enumerates all sixteen outcomes) |
| Exactly Two Boost (player-favored) | Exactly Two at a 102% return: exactly two heads pays 1.72:1 (stake back too) | 102.0000% exact (`node tools/simulate-exactlytwo.mjs`, enumerates all eight outcomes) |
| Coin Match Three Boost (player-favored) | Coin Match Three at a 102% return: all three the same pays 3.08:1 (stake back too) | 102.0000% exact (`node tools/simulate-coinmatch3.mjs`, enumerates all eight outcomes) |
| Quad Heads | Four fair coins; all four heads (1 in 16) pays 14.36:1 (stake back too); anything else loses | 96.0000% exact (`node tools/simulate-quadheads.mjs`, enumerates all sixteen outcomes) |
| Flush Three | Three cards; all one suit (1,144 of 22,100 hands) pays 17.55:1 (stake back too); mixed suits lose | 96.0235% exact (`node tools/simulate-flushthree.mjs`, enumerates all 22,100 hands) |
| Flush Three Boost (player-favored) | Flush Three at the closest two-decimal pay to 102%: all one suit pays 18.70:1 (stake back too) | 101.9765% (`node tools/simulate-flushthree.mjs`, enumerates all 22,100 hands) |
| Lone One Boost (player-favored) | Lone One dice at 1.94:1 for exactly one 1 | 102.0833% exact (`node tools/simulate-loneone.mjs`) |
| Small Doubles | Roll two dice; a double of 1, 2 or 3 (3 of 36 rolls) pays 10.52:1 (stake back too); anything else loses | 96.0000% exact (`node tools/simulate-smalldoubles.mjs`, enumerates all 36 rolls) |
| No Six | Roll three dice; none shows a 6 (125 of 216 rolls) pays 0.66:1 (stake back too); any 6 loses | 96.0648% exact (`node tools/simulate-nosix.mjs`, enumerates all 216 rolls) |
| No Six Boost (player-favored) | Roll three dice; none shows a 6 pays 0.76:1 (stake back too), about 102%: 101.8519% | 101.8519% exact (`node tools/simulate-nosix.mjs`, enumerates all 216 rolls) |
| Dice Thirteen | Roll three dice; a total of exactly 13 (21 of 216 rolls) pays 8.9:1 (stake back too); any other total loses | 96.2500% exact (`node tools/simulate-dicethirteen.mjs`, enumerates all 216 rolls) |
| Dice Thirteen Boost (player-favored) | Roll three dice; a total of exactly 13 pays 9.49:1 (stake back too), about 102% | 101.9861% exact (`node tools/simulate-dicethirteen.mjs`, enumerates all 216 rolls) |
| Both Black | Two cards; both black (650 of 2,652 ordered pairs) pays 2.92:1 (stake back too); any red card loses | 96.0784% exact (`node tools/simulate-bothblack.mjs`, enumerates all 2,652 ordered pairs) |
| Both Black Boost (player-favored) | Both Black at the closest two-decimal pay to 102%: both black pays 3.16:1 (stake back too) | 101.9608% (`node tools/simulate-bothblack.mjs`, enumerates all 2,652 ordered pairs) |
| Pick a Coin | Three coins; one hides the win, placed at random when you play. Picking it pays 1.88:1 (stake back too); the other two lose | 96.0000% exact (`node tools/simulate-pickcoin.mjs`, enumerates all choices) |
| Pick a Coin Boost (player-favored) | Pick a Coin at 102%: the hidden coin pays 2.06:1 (stake back too) | 102.0000% exact (`node tools/simulate-pickcoin.mjs`, enumerates all choices) |
| Pick a Card | Four cards; one hides the win, placed at random when you play. Picking it pays 2.84:1 (stake back too); the other three lose | 96.0000% exact (`node tools/simulate-pickcard.mjs`, enumerates all choices) |
| Pick a Card Boost (player-favored) | Pick a Card at 102%: the hidden card pays 3.08:1 (stake back too) | 102.0000% exact (`node tools/simulate-pickcard.mjs`, enumerates all choices) |
| Face Pick | Choose one face of a die; if your face comes up (1 in 6) it pays 4.76:1 (stake back too); any other face loses | 96.0000% exact (`node tools/simulate-facepick.mjs`, enumerates all 36 pick-and-roll pairs) |
| Two Faces Boost (player-favored) | Two Faces at a 102% return: either chosen face pays 2.06:1 (stake back too) | 102.0000% exact (`node tools/simulate-twofaces.mjs`, enumerates all pick pairs and rolls) |
| All Same Boost (player-favored) | All Same at a 102% return: three matching faces pay 35.72:1 (stake back too) | 102.0000% exact (`node tools/simulate-allsame.mjs`, enumerates all 216 rolls) |
| Two Faces | Choose two faces of a die; if either comes up (2 in 6) it pays 1.88:1 (stake back too); any other face loses | 96.0000% exact (`node tools/simulate-twofaces.mjs`, enumerates all pick pairs and rolls) |
| Three Faces | Choose three faces of a die; if one of them comes up (3 in 6) it pays 0.92:1 (stake back too); the other three lose | 96.0000% exact (`node tools/simulate-threefaces.mjs`, enumerates all choices and rolls) |
| Three Faces Boost (player-favored) | Three Faces at a 102% return: one of the three chosen faces pays 1.04:1 (stake back too) | 102.0000% exact (`node tools/simulate-threefaces.mjs`, enumerates all choices and rolls) |
| Seven or Eleven Boost (player-favored) | Seven or Eleven at a 102% return: a total of 7 or 11 pays 3.59:1 (stake back too) | 102.0000% exact (`node tools/simulate-sevenoreleven.mjs`, enumerates all 36 rolls) |
| Same Half Boost (player-favored) | Same Half at a 102% return: both 1 to 3 or both 4 to 6 pays 1.04:1 (stake back too) | 102.0000% exact (`node tools/simulate-samehalf.mjs`, enumerates all 36 rolls) |
| Four Faces | Choose four faces of a die; if one of them comes up (4 in 6) it pays 0.44:1 (stake back too); the other two lose | 96.0000% exact (`node tools/simulate-fourfaces.mjs`, enumerates all choices and rolls) |
| Face Pick Boost (player-favored) | Face Pick at 5.12:1 for your face | 102.0000% exact (`node tools/simulate-facepick.mjs`) |
| Four Faces Boost (player-favored) | Four Faces at a 102% return: one of the four chosen faces pays 0.53:1 (stake back too) | 102.0000% exact (`node tools/simulate-fourfaces.mjs`, enumerates all choices and rolls) |
| Tails and Even Boost (player-favored) | Tails and Even at a 102% return: tails with a 2, 4 or 6 pays 3.08:1 (stake back too) | 102.0000% exact (`node tools/simulate-tailseven.mjs`, enumerates all 12 combinations) |
| Five Faces | Choose five faces of a die; if one of them comes up (5 in 6) it pays 0.15:1 (stake back too); the face you left out loses | 95.8333% exact (`node tools/simulate-fivefaces.mjs`, enumerates all choices and rolls) |
| Heads and High | Flip a coin and roll a die; heads with a 4, 5 or 6 (3 of 12 combinations) pays 2.84:1 (stake back too); anything else loses | 96.0000% exact (`node tools/simulate-headshigh.mjs`, enumerates all 12 combinations) |
| Heads and Red | Flip a coin and draw a card; heads with a red card (1 in 4 combinations) pays 2.84:1 (stake back too); anything else loses | 96.0000% exact (`node tools/simulate-headsred.mjs`, enumerates all 104 combinations) |
| Lucky Doubles Boost (player-favored) | Lucky Doubles at a 102% return: any double pays 5.12:1 (stake back too) | 102.0000% exact (`node tools/simulate-doubles.mjs`, enumerates all 36 rolls) |
| Low Dice Boost (player-favored) | Low Dice at a 102% return: a total of 4 or less pays 5.12:1 (stake back too) | 102.0000% exact (`node tools/simulate-lowdice.mjs`, enumerates all 36 rolls) |
| Suit Hunt Boost (player-favored) | Suit Hunt at a 102% return: your suit pays 3.08:1 (stake back too) | 102.0000% exact (`node tools/simulate-suithunt.mjs`, enumerates all suit and card pairs) |
| Ace or King Boost (player-favored) | Ace or King at a 102% return: an ace or a king pays 5.63:1 (stake back too) | 102.0000% exact (`node tools/simulate-aceorking.mjs`, enumerates all 52 cards) |
| Heads and Red Boost (player-favored) | Heads and Red at a 102% return: heads with a red card pays 3.08:1 (stake back too) | 102.0000% exact (`node tools/simulate-headsred.mjs`, enumerates all 52 cards and both coin faces) |
| Just One Big Boost (player-favored) | Just One Big at 102.22%: exactly one 5 or 6 pays 1.3:1 (stake back too) | 102.2222% exact (`node tools/simulate-justonebig.mjs`, enumerates all 36 rolls) |
| Any Pair Boost (player-favored) | Any Pair at 102.22%: two or three alike pays 1.3:1 (stake back too) | 102.2222% exact (`node tools/simulate-anypair.mjs`, enumerates all 216 rolls) |
| Top Card Boost (player-favored) | Top Card at about 102%: a card of ten or higher pays 2.32:1 (stake back too) | 102.1538% exact (`node tools/simulate-topcard.mjs`, enumerates all 52 cards) |
| Five Faces Boost (player-favored) | Five Faces at about 101.67%: one of the five chosen faces pays 0.22:1 (stake back too) | 101.6667% exact (`node tools/simulate-fivefaces.mjs`, enumerates all choices and rolls) |
| Both Low Boost (player-favored) | Both Low at about 102%: both 5 or lower pays 6.12:1 (stake back too) | 102.0211% exact (`node tools/simulate-bothlow.mjs`, enumerates all 2,652 ordered pairs) |
| Both High Boost (player-favored) | Both High at about 102%: both 10 or higher pays 10.27:1 (stake back too) | 101.9910% exact (`node tools/simulate-bothhigh.mjs`, enumerates all 2,652 ordered pairs) |
| Odd Total Boost (player-favored) | Odd Total at a 102% return: an odd total pays 1.04:1 (stake back too) | 102.0000% exact (`node tools/simulate-oddtotal.mjs`, enumerates all 36 rolls) |
| Mixed Coins Boost (player-favored) | Mixed Coins at a 102% return: one head and one tail pays 1.04:1 (stake back too) | 102.0000% exact (`node tools/simulate-mixedcoins.mjs`, enumerates all four outcomes) |
| Heads and High Boost (player-favored) | Heads and High at a 102% return: heads with a 4, 5 or 6 pays 3.08:1 (stake back too) | 102.0000% exact (`node tools/simulate-headshigh.mjs`, enumerates all 12 combinations) |
| Tails and Even | Flip a coin and roll a die; tails with a 2, 4 or 6 (3 of 12 combinations) pays 2.84:1 (stake back too); anything else loses | 96.0000% exact (`node tools/simulate-tailseven.mjs`, enumerates all 12 combinations) |
| Ace or King | One card; an ace or a king (8 of 52) pays 5.24:1 (stake back too); any other card loses | 96.0000% exact (`node tools/simulate-aceorking.mjs`, enumerates all 52 cards) |
| Both Low | Two cards; ace is 1, two to five at face value. Both 5 or lower (380 of 2,652 ordered pairs) pays 5.7:1 (stake back too); otherwise loses | 96.0030% exact (`node tools/simulate-bothlow.mjs`, enumerates all 2,652 ordered pairs) |
| Both High | Two cards; both 10 or higher (240 of 2,652 ordered pairs) pays 9.6:1 (stake back too); otherwise loses | 95.9276% exact (`node tools/simulate-bothhigh.mjs`, enumerates all 2,652 ordered pairs) |
| Seven or Eleven | Roll two dice; a total of 7 or 11 (8 of 36 rolls) pays 3.32:1 (stake back too); any other total loses | 96.0000% exact (`node tools/simulate-sevenoreleven.mjs`, enumerates all 36 rolls) |
| Same Half | Roll two dice; both 1 to 3 or both 4 to 6 (18 of 36 rolls) pays 0.92:1 (stake back too); a split roll loses | 96.0000% exact (`node tools/simulate-samehalf.mjs`, enumerates all 36 rolls) |
| Coin Match Three | Three fair coins; all the same (2 of 8 outcomes) pays 2.84:1 (stake back too); any mix loses | 96.0000% exact (`node tools/simulate-coinmatch3.mjs`, enumerates all eight outcomes) |
| Exactly Two | Three fair coins; exactly two heads (3 of 8 outcomes) pays 1.56:1 (stake back too); zero, one or three heads lose | 96.0000% exact (`node tools/simulate-exactlytwo.mjs`, enumerates all eight outcomes) |
| Dice Run Boost (player-favored) | Dice Run at a 102% return: three consecutive values pay 8.18:1 (stake back too) | 102.0000% exact (`node tools/simulate-dicerun.mjs`, enumerates all 216 rolls) |
| Ace First | Turn cards until the first ace; an ace first or after one card pays 3:1, after two cards pays 4.33:1 (stake back too); three cards with no ace lose | 96.0014% exact (`node tools/simulate-acefirst.mjs`, enumerates all 270,725 ace placements) |
| Star Pair | Ten face-down tiles hide three stars; you pick two. Both stars (360 of 5,400 cases) return 6× the stake, one star (2,520 cases) returns 1.2×, none (2,520 cases) loses | 96.0000% exact (`node tools/simulate-starpair.mjs`, enumerates all 5,400 layout and pick cases) |
| Cherry Scatter | Three reels with a two-row window (six cells); cherries pay anywhere: three 1.5×, four 3×, five 12×, six 65.5× the stake; fewer than three lose | 96.0187% exact (`node tools/simulate-cherryscatter.mjs`, enumerates all 8,000 reel stops) |
| Four Dice Hands | Roll four dice; the hand pays like poker: four of a kind 63.36×, two pair 4×, three of a kind 3×, a straight (four in a row) 2× the stake; a pair or nothing loses | 96.0000% exact (`node tools/simulate-fourdice.mjs`, enumerates all 1,296 rolls) |
| Longest Run Boost (player-favored) | Longest Run at a 102% return: two in a row pays 1.3×, three 3.2×, four 3.42× the stake (stake back too) | 102.0000% exact (`node tools/simulate-longestrun.mjs`, enumerates all 16 flips) |
| Longest Run | Flip four coins; the longest run of heads pays: two in a row 1.2×, three 3×, four 3.36× the stake (stake back too); a single head or no run of two loses | 96.0000% exact (`node tools/simulate-longestrun.mjs`, enumerates all 16 flips) |
| Four Dice Hands Boost (player-favored) | Four Dice Hands at a 102% return: four of a kind returns 76.32×, the other hands unchanged | 102.0000% exact (`node tools/simulate-fourdice.mjs`, enumerates all 1,296 rolls) |
| Cherry Scatter Boost (player-favored) | Cherry Scatter at about 102%: three cherries 1.6×, four 3.2×, five 12.8×, six 68.6× the stake | 101.9925% exact (`node tools/simulate-cherryscatter.mjs`, enumerates all 8,000 reel stops) |
| Vault Key Boost (player-favored) | Vault Key at a 102% return: the three vault doors return 2.04×, 4.08× or 6.12× the stake | 102.0000% exact (`node tools/simulate-vaultkey.mjs`, enumerates all 288 cases) |
| Vault Key | Two steps: pick one of four cards (one hides the key); the key opens a vault whose three doors return 1.92×, 3.84× or 5.76× the stake in random order; a lock loses | 96.0000% exact (`node tools/simulate-vaultkey.mjs`, enumerates all 288 key, card, door-order and door cases) |
| Star Pair Boost (player-favored) | Star Pair at a 102% return: both stars return 6.9× the stake, one star 1.2× (stake included) | 102.0000% exact (`node tools/simulate-starpair.mjs`, enumerates all 5,400 layout and pick cases) |
| Ace First Boost (player-favored) | Ace First at about 102%: an ace first or after one card pays 3.25:1, after two cards pays 4.66:1 (stake back too) | 101.9803% exact (`node tools/simulate-acefirst.mjs`, enumerates all 270,725 ace placements) |
| Card Run Boost (player-favored) | Card Run at a 102% return: three consecutive ranks pay 31.02:1 (stake back too) | 102.0004% exact (`node tools/simulate-cardrun.mjs`, enumerates all 22,100 hands) |
| Card Run | Deal three different cards; three consecutive ranks in any suits (704 of 22,100 hands; ace high, no wrap) pays 29.14:1 (stake back too); anything else loses | 96.0116% exact (`node tools/simulate-cardrun.mjs`, enumerates all 22,100 hands) |
| Dice Run | Roll three dice; three consecutive values in any order (24 of 216 rolls) pays 7.64:1 (stake back too); anything else loses | 96.0000% exact (`node tools/simulate-dicerun.mjs`, enumerates all 216 rolls) |
| Low Three Boost (player-favored) | Low Three at about 102%: a total of 7 or less pays 5.29:1 (stake back too) | 101.9213% exact (`node tools/simulate-lowthree.mjs`, enumerates all 216 rolls) |
| Low Three | Roll three dice; a total of 7 or less (35 of 216 rolls) pays 4.93:1 (stake back too); anything higher loses | 96.0880% exact (`node tools/simulate-lowthree.mjs`, enumerates all 216 rolls) |
| Dice Roll | Roll 1 to 100 and bet under or over a chance you pick (1% to 98%); payout is 96 divided by the chance | 95.991% to 96.000% at every chance on a ₿100 stake (exact over all 100 rolls; each payout is floored to the cent, so smaller stakes return a little less, `node tools/simulate-dice.mjs`) |
| Repeat Roll | Roll a six-sided die until a face repeats, then pick how many rolls it takes (2 to 7). The chances are 1/6, 5/18, 5/18, 5/27, 25/324 and 5/324; each pick pays the closest two-decimal multiple to 96% | 95.9259% to 96.1111% by pick: 2 rolls 96.0000%, 3 or 4 rolls 96.1111%, 5 rolls 95.9259%, 6 rolls 95.9877%, 7 rolls 96.0031% (exact, `node tools/simulate-repeatroll.mjs`) |
| Repeat Roll Boost (player-favored) | The same dice with each pick paying the closest two-decimal multiple to 102% | 101.9444% to 102.0370% by pick: 2 rolls 102.0000%, 3 or 4 rolls 101.9444%, 5 rolls 102.0370%, 6 or 7 rolls 102.0062% (exact, `node tools/simulate-repeatroll.mjs`) |
| Top Die | Roll three dice and predict the highest face (1 to 6). The chances are 1/216, 7/216, 19/216, 37/216, 61/216 and 91/216; each pick pays the closest two-decimal multiple to 96% | 95.9259% to 96.0556% by pick: highest 1 96.0000%, 2 95.9907%, 3 95.9676%, 4 95.9259%, 5 96.0185%, 6 96.0556% (exact, `node tools/simulate-topdie.mjs`) |
| Top Die Boost (player-favored) | The same three dice with each pick paying the closest two-decimal multiple to 102% | 101.9213% to 102.0370% by pick: highest 1 102.0000%, 2 101.9861%, 3 102.0370%, 4 101.9213%, 5 101.9491%, 6 101.9537% (exact, `node tools/simulate-topdie.mjs`) |
| Dice Climb | Pick 1 to 5 safe rolls. A 1 or 2 busts a six-sided die, 3 to 6 are safe, and you win if your rolls are all safe; the chance of k safe rolls is (2/3) to the power k | 96.0000% at every pick (exact, `node tools/simulate-diceclimb.mjs`) |
| Dice Climb Boost (player-favored) | The same climb with each pick paying the closest two-decimal multiple to 102% | 101.9259% to 102.2222% by pick (exact, `node tools/simulate-diceclimb.mjs`) |
| Sum to Ten | Roll a six-sided die until the rolls add up to 10 or more; predict how many rolls it takes (2, 3, 4, or 5 or more). The chances are 1/6, 11/24, 5/18 and 7/72 | 95.7917% to 96.1111% by pick: 2 rolls 96.0000%, 3 rolls 95.7917%, 4 rolls 96.1111%, 5 or more 95.9583% (exact, `node tools/simulate-sumtoten.mjs`) |
| Sum to Ten Boost (player-favored) | The same rule with each pick paying the closest two-decimal multiple to 102% | 101.9444% to 102.2083% by pick: 2 rolls 102.0000%, 3 rolls 102.2083%, 4 rolls 101.9444%, 5 or more 101.9861% (exact, `node tools/simulate-sumtoten.mjs`) |
| Dice Race | You and the house take turns rolling a die; the first total to reach 10 wins, and you roll first. Pick the winner. You win 66.0891% of races | 95.8292% for you (returns 1.45 times the stake), 95.9678% for the house (returns 2.83 times the stake) (exact, `node tools/simulate-dicerace.mjs`) |
| Dice Race Boost (player-favored) | The same race with each pick paying the closest two-decimal multiple to 102% | 101.7772% for you, 102.0718% for the house (exact, `node tools/simulate-dicerace.mjs`) |
| New High | Three dice are shown, then a fourth. Bet whether the fourth beats the high (more than the highest of the first three; a tie does not). The chance is 25 in 144 | 96.0069% if the fourth beats the high (returns 5.53 times the stake), 95.8611% if it does not (returns 1.16 times the stake) (exact, `node tools/simulate-newhigh.mjs`) |
| New High Boost (player-favored) | The same dice with each pick paying the closest two-decimal multiple to 102% | 102.0833% if the fourth beats the high, 101.6458% if it does not (exact, `node tools/simulate-newhigh.mjs`) |
| Roll and Flip | A die is rolled, and that many coins are flipped. Pick all heads, or at least one tail. The chance of all heads is 21 in 128 | 95.9766% for all heads (returns 5.85 times the stake), 96.1328% for at least one tail (returns 1.15 times the stake) (exact, `node tools/simulate-rollflip.mjs`) |
| Roll and Flip Boost (player-favored) | The same die and coins with each pick paying the closest two-decimal multiple to 102% | 102.0469% for all heads, 101.9844% for at least one tail (exact, `node tools/simulate-rollflip.mjs`) |
| Two From the Bag | A bag holds two red and four blue balls. Two are drawn without replacement. Pick no red, one red or both red. The chances are 6 in 15, 8 in 15 and 1 in 15 | 96.0000% for no red (returns 2.4 times the stake), 96.0000% for one red (returns 1.8 times), 96.0000% for both red (returns 14.4 times) (exact, `node tools/simulate-twobag.mjs`) |
| Two From the Bag Boost (player-favored) | The same bag with each pick paying the closest two-decimal multiple to 102%: no red 2.55 times the stake, one red 1.91 times, both red 15.3 times | 102.0000% for no red, 101.8667% for one red, 102.0000% for both red (exact, `node tools/simulate-twobag.mjs`) |
| Six Again | A die is rolled. A six adds to the total and rolls again; any other face adds and ends the roll. Pick whether the total reaches 10, or stays under 10. The chance of reaching 10 is 1 in 12 | 96.0000% if the total reaches 10 (returns 11.52 times the stake), 96.2500% if it stays under 10 (returns 1.05 times the stake, the closest two-decimal pay, since 11/12 is not exact) (exact, `node tools/simulate-sixagain.mjs`) |
| Six Again Boost (player-favored) | The same dice and rule with each pick paying the closest two-decimal multiple to 102% | 102.0000% if the total reaches 10, 101.7500% if it stays under 10 (exact, `node tools/simulate-sixagain.mjs`) |
| Let It Ride | Three equal bets. Three cards are dealt face up, then two community cards. Ride or withdraw the first bet after the third card, and the second after the fourth; the third bet always stays. Pays: a pair of tens or better 1 to 1, two pair 2 to 1, three of a kind 3 to 1, a straight 5 to 1, a flush 8 to 1, a full house 11 to 1, four of a kind 50 to 1, a straight flush 200 to 1 and a royal flush 1,000 to 1. A withdrawn bet returns its stake | 96.6597% under the suggested strategy (ride the first bet on a pair of tens or better or three cards of one suit; ride the second on a pair of tens or better, four cards of one suit or four ranks within a span of five). Exact over all 51,979,200 deals (`node tools/simulate-letitride.mjs`) |
| Let It Ride Boost (player-favored) | The same deal and strategy, with a pair of tens or better paying 1.5 to 1 (the closest two-decimal pay to 102%) | 101.9903% under the suggested strategy (exact, `node tools/simulate-letitride.mjs`) |
| Edge Walk | A counter starts at 0 and moves one step on each fair flip, up on heads and down on tails. The walk ends at the first edge reached, +2 or -4. Pick the edge it reaches first. The chances are 2 in 3 for +2 and 1 in 3 for -4 | 96.0000% if it reaches +2 first (returns 1.44 times the stake), 96.0000% if it reaches -4 first (returns 2.88 times the stake) (exact, `node tools/simulate-edgewalk.mjs`) |
| Edge Walk Boost (player-favored) | The same walk with each pick paying exactly 102%: +2 first returns 1.53 times the stake, -4 first returns 3.06 times | 102.0000% for each pick (exact, `node tools/simulate-edgewalk.mjs`) |
| Six Symbols | Pick one of six symbols; roll three dice. Each die showing your symbol pays 1.08:1 on your stake, with the stake back as well; no match loses | 96.1296% exact (`node tools/simulate-symbols.mjs`, enumerates all 216 rolls) |
| Gem Rush 3D | The Gem Rush math on real 3D drum reels; same paytable as Gem Rush | 101.0000% (the Gem Rush paytable, `node tools/simulate-slots-exact.mjs`) |
| Bingo | Free play: a 5x5 card and 75 balls; no prizes | No return: free play. The rules are checked by `node tools/check-bingo.mjs` |
| Coin Pusher | Free play: coins dropped onto a sliding plate; the count is for fun | No return: free play |
| Gem Breaker | Free play: a breakout game; no tokens are staked | No return: free play |
| Gem Catch | Free play: a catch game for points and XP | No return: free play |
| Gem Dig | Free play: three gems hidden in a 5 × 5 field; twelve digs, and a gem scores 30 points | No return: free play |
| Gem Echo | Free play: repeat a sequence of lit gems; each round adds one, and points are scored per gem | No return: free play |
| Gem Pairs | Free play: a memory game for points and XP | No return: free play |
| Gem Stack | Free play: drop gem blocks onto a tower; no tokens are staked | No return: free play |
| Gem Swap | Free play: a match-three puzzle for points; no tokens are staked | No return: free play. The rules are checked by `node tools/check-swap.mjs` |
| High Striker | Free play: five swings of a marker; stop it near the middle of the gauge, points only | No return: free play |
| Lockpick | Free play: crack a three-digit code in at most ten guesses, points only | No return: free play |
| Lucky Numbers | Free play: pick six numbers from 49; the odds are shown, no prize money | No return: free play. The odds are checked by `node tools/check-lottery.mjs` |
| Marble Race | Free play: back a marble; the physics decides the order | No return: free play |
| Pachinko | Free play: drop balls through the pins into seven bins | No return: free play |
| Penalty Shootout | Free play: shoot at a goal zone; the keeper dives at random | No return: free play. The kick rule is checked by `node tools/check-penalty.mjs` |
| Quick Draw | Free play: tap when the stage turns green; points and XP only | No return: free play |
| Stack Tower | Free play: stack the slabs; points and XP only | No return: free play |
| Whack-a-Gem | Free play: whack the gems for points and XP only | No return: free play |

Outcomes use the browser's crypto RNG (`js/rng.js`). Check the math any time with
`node tools/simulate-slots.mjs`, `node tools/simulate-holdwin.mjs`, `node tools/simulate-dice.mjs`, `node tools/simulate-crash.mjs`, `node tools/simulate-hilo.mjs`, `node tools/simulate-scratch.mjs`, `node tools/simulate-plinko.mjs`, `node tools/simulate-mines.mjs`, `node tools/simulate-keno.mjs`, `node tools/simulate-baccarat.mjs`, `node tools/simulate-craps.mjs`, `node tools/simulate-tcp.mjs`, `node tools/simulate-sicbo.mjs`, `node tools/check-lottery.mjs` and `node tools/simulate-bonus.mjs`.

Vault Rush uses the generic Hold & Win respin mechanic with an original name, theme and art. It is
not a copy of any commercial game, and the exact rules of any specific game were not verified.

## Free play

Not every game here is for money. The lobby's "Free play" filter holds arcade games with no tokens. They do not stake or pay
anything, so there is no return to measure, and their rounds are not counted in Your numbers.

- **Gem Stack:** stack gem blocks on a tower with real physics. Your best height is kept in this browser.
- **Coin Pusher:** tap the shelf to drop coins; a plate sweeps back and forth and pushes them off the front edge. The number
  pushed off is counted for the visit.
- **Gem Breaker:** a breakout game. Steer the paddle with the pointer or the arrow keys, break the gems, and clear the wall
  for a faster level. Three lives.
- **Pachinko:** tap the board to drop balls through the pins into seven bins. The bins keep a count, so the histogram shows
  where the balls land.
- **Gem Swap:** a match-three puzzle. Swap neighbouring gems to make lines of three; the gems fall and cascades score more.
  Hint shows a legal move.
- **Penalty Shootout:** a sports mini game. Shoot at one of six zones; the keeper dives one way at random. Build a streak of goals.
- **Bingo:** a 5x5 card and 75 balls. Call the balls (or let the caller run) and complete a row, column or diagonal. Auto-dab marks
  your numbers for you, or turn it off and tap them yourself. Free play: no prizes.
- **Marble Race:** back one of five marbles and watch them roll down a zig-zag of ramps. Free play: the physics decides.
- **Lucky Numbers:** a lottery-style game. Pick six of forty-nine, then watch six balls come out. The screen shows the exact
  odds of each number of matches (six matches is 1 in 13,983,816). Free play: no prize money.

The lobby's **Jump back in** row lists the last four games you opened on this device (kept in this browser only).

Their physics come from [Matter.js](https://brm.io/matter-js/) 0.20.0 (MIT), self-hosted in `assets/vendor/matter/` with its
licence and loaded only when one of these games opens.

## Look and feel

- **Art:** every symbol is hand-built vector art in `assets/symbols/` (faceted gems, gold bars, lucky seven,
  crown, star, coin). The file names keep the original internal keys (`cherry` is the ruby, `lemon` the topaz,
  `grape` the amethyst, `bell` the emerald, `bar` the gold bars); the labels in the game use the gem names.
  Illustrated stage backdrops are in `assets/bg-gem.svg`, `assets/bg-vault.svg`, `assets/bg-table.svg` (the card-table felt), `assets/bg-pegs.svg` (Plinko and Pachinko), `assets/bg-crash.svg` (Crash), `assets/bg-pusher.svg` (Coin Pusher) and `assets/bg-track.svg` (Horse Race lanes), `assets/bg-stadium.svg` and `assets/bg-pitch.svg` (Penalty Shootout), `assets/bg-marbles.svg` (Marble Race) and `assets/bg-sin-<name>.svg` (one per Sins machine).
- **3D:** [Three.js](https://threejs.org) 0.187 (MIT, self-hosted in `assets/vendor/three/` with its license),
  loaded only when a 3D scene opens.
  - **Slots** (`js/games/gem3d.js`, reused by `vault3d.js`): 16-face drum reels, a beveled gold bezel with chasing
    bulbs, glowing 3D paylines, pointer parallax.
  - **Blackjack** (`js/bj3d.js`): a padded leather rail with a gold inlay, felt with arched lettering, cards dealt
    from a shoe with soft shadows, a flipping hole card, chip stacks that pay out or get swept.
  - **Roulette** (`js/wheel3d.js`): wooden bowl, gold frets, a ball that spirals in and bounces into its pocket.
  - **Lobby** (`js/hero3d.js`): a spinning gold coin with orbiting gems.
- **Slots (flat):** gold-bevel cabinet, animated sunburst stage, payline overlay, sparkle bursts, big-win screen
  with a coin fountain (`js/games/slotkit.js`, `js/fx.js`).
- **Type:** [Cinzel](https://fonts.google.com/specimen/Cinzel) for titles, buttons and the balance plaque, and [EB Garamond](https://fonts.google.com/specimen/EB+Garamond) for the lobby's prose (both SIL Open Font License 1.1). Lilita One (also OFL) still sets the canvas lettering in a few games. All are self-hosted in `assets/fonts/` with their licences. No external fonts, scripts or CDNs.
- **Motion** respects the system "reduce motion" setting.

## Asset tools

The 3D assets in `assets/3d/` and the sprites in `assets/symbols-3d/` are built from scripts in `tools/assets/`:

- **Blender (open source), as a Python module:** `pip install bpy` in a virtual environment. The reel symbols (seven, crown, star, bars, and the coin) are built and rendered with `python tools/assets/symbols-studio.py` (shared studio and materials in `tools/assets/studio.py`), at high quality: it takes a few minutes per symbol. `coin.py` builds the coin model. The gems are built inside `symbols-studio.py` as round brilliant cuts (`build_brilliant`), so `gem.py` is no longer needed. `symbols3d.py` was written for an older `bpy` that provided a `bmesh` module, which this Blender does not, so it needs porting before it runs.
- **GIMP (open source, the free alternative to Photoshop):** `sudo apt-get install gimp`, then `tools/assets/gimp/polish.sh input.png [output.png]` polishes a sprite in batch mode.
- **ImageMagick and Inkscape** are installed for scripted raster and SVG work.
- **The coin** (`tools/assets/coin.py`) is built with `pip install bpy`, then `python tools/assets/coin.py`. Its raised ₿ is set in
  Inter ExtraBold (SIL Open Font License 1.1, licence in `assets/fonts/INTER-OFL.txt`): install the `fonts-inter` package or set
  `COIN_FONT` to the font file. The reel sprite is then re-rendered with `python tools/assets/sprite.py assets/3d/coin-gold.glb assets/symbols-3d/coin.png`.
- **Plain-Python generators** (no Blender needed): `python tools/assets/backdrops.py` writes the stage and lobby backdrops, `girls.py` the character busts and the scatter star, `coinfaces.py` the Coin Flip faces, `horses.py` the Horse
  Race runners and `icons.py` the app icon. Every generator and the files it writes are listed in `docs/lanes/art.md`.
- **Guards for the art:** `node tools/assets/check-all.cjs --quick` (about 3 minutes; the full run is about 20) checks that every referenced asset exists and loads, that no CSS 3D flip has been flattened by a filter, that the lobby
  hero is never cut off by its card, that the 3D and flat reels land on the symbols the game's own math says, that no raster image is drawn soft on a 2x screen, and that all text has at least 4.5:1 contrast against what is behind it. Each guard is a script in `tools/assets/` and is
  run with Playwright and Chromium. Two more tools report rather than fix: `node tools/assets/weight.cjs` (each route's cold gzipped first-load weight, with `--budget` limits) and
  `node tools/assets/fingerprint.cjs --check` (which routes look different at 390 px from `tools/assets/fingerprints.json`; run `--update <routeId>` after a change you meant to make).
  How to add art for a new game, and the mistakes to avoid, is in `docs/lanes/art-howto.md`.

## Music and sound effects

All original, synthesized live in the browser with the Web Audio API (`js/audio.js`): no samples, no existing songs.

- **On by default.** Music and sound effects start with your first tap, click or key press, on every screen. The Sound
  button in the top bar turns both off and on; press **M** from anywhere (except a text field) to do the same. The small
  ⋯ button beside it opens Music, Sound effects and a volume slider. Your choice is remembered, and sound quiets itself
  during reality-check, break and limit dialogs.
- **A loop for each game family:** *Lobby Groove* (jazzy funk) on the lobby, and its own loop for the dice rolls, the coin
  games, the card games, roulette, baccarat, the vault bonus, the sins and more. The track changes with the screen, and a
  big win briefly steps the music back so its fanfare reads over it.
- **Effects:** reel spin and stop, win jingles, a big-win fanfare, coin showers, chips, cards, roulette ball ticks. A win, a
  loss or a bust also lights the game view; a slot win that pays no more than the bet stays quiet (see Turbo and Auto spins).
- The equalizer bars on the Sound button follow the real output level. Browsers allow no sound before a visitor's first
  interaction with the page, so the music starts at that first press rather than at page load.

## Built-in guardrails

- **Daily tokens, once a day.** The balance tops up to ₿100.00 when you collect.
- **Add tokens under ₿100.00, any time.** The Add button (in the lobby, and on the Out of tokens screen) adds ₿100.00 at once,
  so the purse can go above ₿100.00. At ₿100.00 or more there is no Add button.
- **Reality check** every 20 minutes of play, with "I am done for today" as the first option.
- **Take a break** (30 minutes, 2 hours, rest of today) locks every table.
- **Your numbers**: lifetime wagered, paid back, net, time played, so the house edge is visible in your own data.
- **Turbo and Auto spins (slots only) are opt-in tools with limits.** Turbo is about twice as fast, never instant.
  An Auto run has a spin count (10, 25, 50 or Infinite), a loss limit it can never go past, a locked bet, and it stops on a big
  win, a bonus, a dialog, a reality check or when you leave the tab. An Infinite run has no spin count: it runs until one of
  those stops, the loss limit or Stop ends it. Both count in Your numbers.
  One switch in Your numbers turns both off at once; turning them back on only takes effect tomorrow.
  Wins that pay no more than the bet are shown quietly, with no win sound or sparkles.
- **Left out on purpose:** buying tokens, redeeming, fake winner tickers,
  jackpot counters, streak bonuses.

These are speed bumps, not a lock: they live in this browser's storage, so clearing site data resets them.
They work best if you treat that as a line you do not cross.

## Support

In the US, call or text **1-800-GAMBLER** (1-800-426-2537), free, confidential, 24/7.

## Notes

All art, music and code here are original, apart from the open-licensed libraries above (Three.js, Matter.js, Lilita One). The coin's ₿ is drawn from Inter (SIL OFL 1.1).
Nothing is copied from any casino site or game provider.
Amounts are stored as integer units internally (100 units = ₿1.00).
