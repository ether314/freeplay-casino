# Games lane: notes and backlog

Owns: `js/games/`, `tools/simulate-*.mjs`, the README game table.
Goal (set by the user): grow the library with new games of different types (table, slot, card, dice, instant-win), plus
player-favoured variants where they fit the existing pattern. For each new game: `js/games/<name>.js`, a simulator in
`tools/simulate-<name>.mjs` that proves the return (exact enumeration preferred), a README row and a lobby entry.
Done when each new game plays in the lobby and its simulator output matches the README claim.

## Done

weekly figure: not visible (this session shows no usage display; working as usual, 2026-11-24).

- Sic Bo: the version on main (another session's, with single-number bets too). This lane's copy was dropped in the merge.
- Five Card Deal (card): 96.1768% exact over all hands. `js/games/fivecard.js`, `fivecard-math.js`, `tools/simulate-fivecard.mjs`.
- Pick a Box (instant win): 96.0000% exact. `js/games/pickbox.js`, `pickbox-math.js`, `tools/simulate-pickbox.mjs`.
- Dice Run Boost (three dice, player-favoured 8.18:1): 102.0000% exact over all 216 rolls. `js/games/dicerun-boost.js`, shared screen in `dicerun.js`.
- Star Pair Boost (ten tiles, three stars, both stars return 6.9×): 102.0000% exact over all 5,400 cases. `js/games/starpair-boost.js`, shared screen in `starpair.js`.
- Star Pair (ten tiles, three stars, pick two): 96.0000% exact over all 5,400 layout and pick cases. `js/games/starpair.js`, `starpair-math.js`, `tools/simulate-starpair.mjs`.
- Ace First Boost (cards turned until the first ace, player-favoured): 101.9803% exact over all 270,725 ace placements. `js/games/acefirst-boost.js`, shared screen in `acefirst.js`.
- Ace First (cards turned until the first ace): 96.0014% exact over all 270,725 ace placements. `js/games/acefirst.js`, `acefirst-math.js`, `tools/simulate-acefirst.mjs`.
- Card Run Boost (three cards, player-favoured 31.02:1): 102.0004% exact over all 22,100 hands. `js/games/cardrun-boost.js`, shared screen in `cardrun.js`.
- Card Run (three cards, three consecutive ranks): 96.0116% exact over all 22,100 hands. `js/games/cardrun.js`, `cardrun-math.js`, `tools/simulate-cardrun.mjs`.
- Dice Run (three dice, three consecutive values): 96.0000% exact over all 216 rolls. `js/games/dicerun.js`, `dicerun-math.js`, `tools/simulate-dicerun.mjs`.
- No Six Boost (101.8519%) and Either Big Boost (102.2222%): `js/games/{nosix,eitherbig}-boost.js`, shared screens in the base games.
- Pick a Rank (choose one rank; both drawn cards must match it, 1 pair in 221, 211.16:1): 96.0000% exact over all 13 ranks and 2,652 ordered pairs; Pick a Rank Boost (224.42:1): 102.0000%. `js/games/pickrank*.js`, `tools/simulate-pickrank.mjs`, `tools/playtest/pickrank.cjs`.
- Pick a Suit (choose one suit; both drawn cards must match it, 1 pair in 17, 15.32:1): 96.0000% exact over all 4 suits and 2,652 ordered pairs; Pick a Suit Boost (16.34:1): 102.0000%. `js/games/picksuit*.js`, `tools/simulate-picksuit.mjs`, `tools/playtest/picksuit.cjs`.
- Pick a Color (choose red or black; both drawn cards must match it, about 1 in 4, 2.92:1): 96.0784% exact over both colors and 2,652 ordered pairs; Pick a Color Boost (3.16:1, the closest two-decimal pay to 102%): 101.9608%. `js/games/pickcolor*.js`, `tools/simulate-pickcolor.mjs`, `tools/playtest/pickcolor.cjs`.
- Rock Paper Scissors (you pick a hand, the house picks one at random; a win pays 0.88:1, a tie gives the stake back): 96.0000% exact over all nine pairs; Rock Paper Scissors Boost (1.06:1): 102.0000%. `js/games/rps*.js`, `tools/simulate-rps.mjs`, `tools/playtest/rps.cjs`.
- 21 Plus Three (your two cards and the dealer's up card make a three-card hand; straight flush 40:1, trips 30:1, straight 9.16:1, flush 5:1, pair returns the stake): 95.9964% exact over all 132,600 deals; 21 Plus Three Boost (straight 11:1): 101.9910%. `js/games/plus3*.js`, `js/games/plus3-math.js`, `tools/simulate-plus3.mjs`, `tools/playtest/plus3.cjs`. Reuses the Three Card Poker hand ranking in `js/games/tcp-rules.js`.
- Three of a Color (three cards, all one color pays 3.08:1; the three-card version of Same Colour Pair and the same-color version of Flush Three): 96.0000% exact over all 132,600 deals; Three of a Color Boost (3.34:1): 102.1176%, the closest two-decimal pay to 102%. `js/games/threecolor*.js`, `tools/simulate-threecolor.mjs`, `tools/playtest/threecolor.cjs`.
- First Tail (pick the flip on which the first tail of up to six coins lands; flip n pays 0.96 × 2^n − 1): 96.0000% exact on every pick; First Tail Boost (1.02 × 2^n − 1): 102.0000% on every pick. `js/games/firsttail*.js`, `js/games/firsttail-math.js`, `tools/simulate-firsttail.mjs`, `tools/playtest/firsttail.cjs`. Not Coin Streak: that is a cash-out ladder, and this is a prediction of where the first tail lands.
- Coin Pattern (pick one of the eight ways three coins can fall, in order; the exact match pays 6.68:1): 96.0000% exact, every pattern is 1 in 8; Coin Pattern Boost (7.16:1): 102.0000%. `js/games/coinpattern*.js`, `js/games/coinpattern-math.js`, `tools/simulate-coinpattern.mjs`, `tools/playtest/coinpattern.cjs`.
- Random Walk (three fair steps of +1 or -1; predict the end: -1 or +1 pays 1.56:1, -3 or +3 pays 6.68:1): 96.0000% exact, every end is 96%; Random Walk Boost (1.72:1 and 7.16:1): 102.0000%. `js/games/walk*.js`, `js/games/walk-math.js`, `tools/simulate-walk.mjs`, `tools/playtest/walk.cjs`. A number-line family, not dice, cards or coins as the outcome.
- Coin Streak Boost (the Coin Streak climb at 1.02 ÷ 0.5^k): 102.0000% at every cash-out point (exact, whole cents). `js/games/coinstreak-boost.js`, `tools/simulate-coinstreak.mjs`, `tools/playtest/coinstreakboost.cjs`. Shares the ladder screen with Coin Streak; the screen takes the hold chance from its options.
- Pick a Coin Boost (the hidden coin pays 2.06:1) and Pick a Card Boost (the hidden card pays 3.08:1): 102.0000% exact, each choice equally likely (1/3 × 3.06 and 1/4 × 4.08). Both base screens now share `mountPickCoin` and `mountPickCard`, which take the pay, title and note. `js/games/pickcoin*.js`, `js/games/pickcard*.js`, `tools/simulate-pickcoin.mjs`, `tools/simulate-pickcard.mjs`, `tools/playtest/pickboosts.cjs`.
- Horse Race Boost (back one of six horses; a win returns 6.12 times the stake): 102.0000% exact, (1/6) × 6.12. Horse Race and its boost now share `mountHorses`; the multiples and `returnFor` moved to `js/games/horses-math.js`, so the simulator runs the same code as the game. `js/games/horses*.js`, `tools/simulate-horses.mjs`, `tools/playtest/horses.cjs`.
- Neighbour Dice Boost (faces one apart pay 2.67:1): 101.9444%, the closest two-decimal pay to 102% (1.02 × 36 ÷ 10 = 3.672, not a two-decimal figure). The base is exact at 96.1111%. `js/games/neighbour*.js`, `js/games/neighbour-math.js`, `tools/simulate-neighbour.mjs`, `tools/playtest/neighbour.cjs`.
- Double Ace Boost (both aces pay 224.42:1) and Twin Cards Boost (a matching rank pays 16.34:1): 102.0000% each, exact, since each chance is a whole fraction of 2,652 ordered pairs (12 and 156). `js/games/doubleace*.js`, `js/games/twin*.js`, `tools/simulate-doubleace.mjs`, `tools/simulate-twin.mjs`, `tools/playtest/pairboosts.cjs`.
- Same Suit Boost (a matching suit pays 3.34:1): 102.1176%, the closest two-decimal pay to 102% (1.02 × 51 ÷ 12 − 1 = 3.335 falls between 3.33 and 3.34, which are equally far; 3.34 is taken, as in Three of a Color). The base is exact at 96.0000%. `js/games/samesuit*.js`, `tools/simulate-samesuit.mjs`, `tools/playtest/pairboosts.cjs` (`IDS=samesuit,samesuitboost`).
- Both Black Boost (both black pays 3.16:1): 101.9608%, the closest two-decimal pay to 102% (1.02 × 2652 ÷ 650 − 1 = 3.1616). The base is 96.0784%. `js/games/bothblack*.js`, `tools/simulate-bothblack.mjs`, `tools/playtest/pairboosts.cjs` (`IDS=bothblack,bothblackboost`). The two-card boost refactor now runs from a reusable script (scratchpad `pair_boost.py`, one JSON spec per game).
- Over Fourteen Boost (a total of 15 or more pays 1.21:1): 102.0000% exact. Lucky Seven Cards Boost (values totalling 7 pay 27.18:1): 102.0090%, and Thirteen Boost (values adding to 13 pay 13.09:1): 102.0090%, the closest two-decimal pays to 102%. The bases are 96.0000% each. `js/games/over14*.js`, `js/games/luckyseven*.js`, `js/games/thirteen*.js`, `tools/simulate-over14.mjs`, `tools/simulate-luckyseven.mjs`, `tools/simulate-thirteen.mjs`, `tools/playtest/pairboosts.cjs` (`IDS=over14,over14boost,luckyseven,luckysevenboost,thirteen,thirteenboost`).
- Pair Parity Boost (both odd or both even pays 1.07:1): 102.0950%; Twin or Suit Boost (a matching rank or suit pays 2.47:1): 102.0588%; Same Colour Pair Boost (both red or both black pays 1.08:1): 101.9608%. The closest two-decimal pays to 102% in each case (the bases are 96.1765%, 95.8824% and 96.0784%, as their README rows already said). `js/games/pairparity*.js`, `js/games/twinorsuit*.js`, `js/games/samecolor*.js`, the three `tools/simulate-*.mjs`, `tools/playtest/pairboosts.cjs` (`IDS=pairparity,pairparityboost,twinorsuit,twinorsuitboost,samecolor,samecolorboost`).
- Odd Three Boost (an odd total pays 1.05:1): 102.0733%; Flush Three Boost (all one suit pays 18.70:1): 101.9765%. The closest two-decimal pays to 102%, from the exact counts of 22,100 hands (the bases are 96.0983% and 96.0235%, as their README rows said). `js/games/oddthree*.js`, `js/games/flushthree*.js`, `tools/simulate-oddthree.mjs`, `tools/simulate-flushthree.mjs`, `tools/playtest/pairboosts.cjs` (`IDS=oddthree,oddthreeboost,flushthree,flushthreeboost`). The simulator sweep now takes a `denom` in the reusable script, so a three-card game can share it.
- All Different Boost (three different faces pay 0.84:1): 102.2222%, the closest two-decimal pay to 102% (1.02 × 216 ÷ 120 − 1 = 0.836). The base is 96.1111%. `js/games/alldiff*.js`, `tools/simulate-alldiff.mjs`, `tools/playtest/pairboosts.cjs` (`IDS=alldiff,alldiffboost`).
- Rising Three Boost (a rising run pays 6.39:1): 102.0110%, the closest two-decimal pay to 102% (1.02 × 132600 ÷ 18304 − 1 = 6.3892). The base is 95.9373%, as its README row said. `js/games/rising*.js`, `tools/simulate-rising.mjs` (now prints both), `tools/playtest/pairboosts.cjs` (`IDS=rising,risingboost`).
- Dice Duel Boost (a higher total pays 1.05:1, equal totals push): 102.2184%, the closest two-decimal pay to 102% (575 wins, 575 losses and 146 pushes in 1,296 pairs; the pay that gives exactly 102% is 1.0451). The base is 96.0069%. `js/games/diceduel*.js`, `tools/simulate-diceduel.mjs` (now prints both), `tools/playtest/pairboosts.cjs` (`IDS=diceduel,diceduelboost`). The reusable spec script takes optional overrides for games whose result is a string rather than a won flag.
- Six Count Boost (one six 0.28:1, two 1.77:1, three 9.61:1, four 53.22:1): 102.0000% exact. The boost keeps the base's shape: each pay is within 0.03 of one scale factor (1.0626 on each 1 + pay), rounded to pennies, and that table is exact. The base is 95.9877%. `js/games/sixcount*.js`, `tools/simulate-sixcount.mjs` (now prints both), `tools/playtest/pairboosts.cjs` (`IDS=sixcount,sixcountboost`). The spec script now takes pay-table and text overrides too.
- Face Cards Boost (two faces pay 6.43:1, three pay 12.3:1): 101.9964%, the closest pair of two-decimal pays to 102% within 0.03 of one scale factor (1.0618 on each 1 + pay). The base is 96.0633%. `js/games/faces*.js`, `tools/simulate-faces.mjs` (now prints both), `tools/playtest/pairboosts.cjs` (`IDS=faces,facesboost`).
- Five Card Aces Boost (two aces 19.15:1, three 106.15:1, four 1,590.91:1): 102.0008%, the closest two-decimal pays to 102% within 0.03 of one scale factor (1.0606 on each 1 + pay). The base is 96.1732%. `js/games/aces5*.js`, `tools/simulate-aces5.mjs` (now prints both, runs in under a second), `tools/playtest/pairboosts.cjs` (`IDS=aces5,aces5boost`).
- Five Card Deal Boost (eight hand pays scaled by 1.0605 and rounded to two decimals; a jacks-or-better pair 2.18:1, straight flush 530.36:1): 102.0000% (exactly 101.999954%). The base is 96.1768%. `js/games/fivecard*.js`, `tools/simulate-fivecard.mjs` (now prints both, about three seconds), `tools/playtest/pairboosts.cjs` (`IDS=fivecard,fivecardboost`). The pays were chosen by a coordinate search over the exact hand counts, each pay within 0.03 of the scale.
- Dragon Tiger Boost (the higher card pays 1.13:1; a tie still returns half): 102.1538%, the closest two-decimal pay to 102%. The base is 96.1538% (exact, 6/13 × 2 + 1/13 × 0.5). The pay now lives in `js/games/dragontiger-math.js`, and the screen is shared (`mountDragonTiger`). `js/games/dragontiger*.js`, `tools/simulate-dragon.mjs` (now prints both), `tools/playtest/pairboosts.cjs` (`IDS=dragontiger,dragontigerboost`).
- High-Low Boost (the payout set for 102% on every call, ties counted in: (1.02 − P(tie)) / P(win)): 102.0000% exact on every rank and call. The base is exact at 96.0000%. The odds moved to `js/games/hilo-math.js`, and the screen is shared (`mountHiLo`). `js/games/hilo*.js`, `tools/simulate-hilo.mjs` (now prints both), `tools/playtest/hilo.cjs`. Note: on High-Low a win on a low rank can return less than the stake (the base's 96% needs it), so many wins show as quiet lines and the 'You win' count in a playtest understates them.
- Scratch Card Boost (prizes 1.58×, 3.21×, 10.65× and 53.1× for three of a kind): 102.0000% exact (the four pays add up to exactly 1.02 per mille-weighted card). The base is 96.0000%. The tier table moves to `js/games/scratch-math.js`; the screen is shared (`mountScratch`) and takes the tier table. `js/games/scratch*.js`, `tools/simulate-scratch.mjs` (now prints both, and still checks the grid rules), `tools/playtest/scratch.cjs`.
- Plinko Boost (edges 6.43×, then 2.12×, 1.15×, 1.07×, centre 0.43×): 102.0000% exact over the binomial bins (2×6.43 + 16×2.12 + 56×1.15 + 112×1.07 + 70×0.43 = 256 × 1.02). The base is 96.0000%. The multipliers and the binomial helper move to `js/games/plinko-math.js`; the screen is shared (`mountPlinko`). `js/games/plinko*.js`, `tools/simulate-plinko.mjs` (now prints both), `tools/playtest/plinko.cjs`. A first draft of the shared screen left the table out of the board builder (`mults is not defined` on load); the browser check caught it and the table is now passed in. The ship smoke for plinko routes runs after the fix.
- Keno Boost (every prize raised: 4 hits 1.07×, 5 hits 3.17×, 6 hits 15.92×, 7 hits 106.25×, 8 hits 1062.47×, 9 hits 10625.01×, all ten 1216414.26×): 102.0000% exact over the hypergeometric odds (102.000001% before rounding). The base is 96.0000%. The tables move to `js/games/keno-math.js`; the screen is shared (`mountKeno`) and takes the table and jackpot. `js/games/keno*.js`, `tools/simulate-keno.mjs` (now imports the tables and prints both), `tools/playtest/keno.cjs`. The search was a coordinate-free grid over ±0.03 of one scale factor (1.0625 on each prize).
- Mines Boost (cash-out multiplier target × C(25,k) / C(25−M,k) with the target 102%): 102.0000% at every cash-out point for 3, 5 and 10 mines (exact). The base is 96.0000% at every point. The formula moves to `js/games/mines-math.js` (the target is a parameter); the screen is shared (`mountMines`). `js/games/mines*.js`, `tools/simulate-mines.mjs` (now prints both), `tools/playtest/mines.cjs`.
- Three Card Poker Boost (a win pays 1.10 to 1 on the play bet and the ante, and the ante pays 1.10 to 1 when the dealer does not qualify): 102.0958% with the suggested play and the ante bonus, the closest two-decimal pay to 102%. The base stays 97.9853%. `settlePlayed` takes the pay (`BOOST_PAY` in `js/games/tcp-rules.js`); the screen is shared (`mountThreeCard`). `tools/simulate-tcp.mjs` prints both, searches the closest pay from the exact counts and checks `BOOST_PAY` (about 6.5 s). `tools/playtest/threecard-boost.cjs`: 12 hands on each route, 6 played and 6 folded, no page errors; 320 px and audit clean. The first check missed the 'Deal again' button that appears after each hand, and the pay read 1.1 instead of 1.10 in the message; both fixed.
- Sic Bo Boost (Small and Big 1.10 to 1, 102.0833%; a single number 1.20 to 1 for each die that shows it, 102.1296%): exact over the 216 outcomes. The base is unchanged. `multiplier` takes the pays (`BASE_PAYS`, `BOOST_PAYS` in `js/games/sicbo-rules.js`); the screen is shared (`mountSicBo`). `tools/simulate-sicbo.mjs` prints both; `tools/playtest/sicbo-boost.cjs`: 12 fresh rolls on each route, no page errors (6 and 8 wins); 320 px and audit clean. The first browser run showed the table ignoring input for 300 ms after each result, because the unlock came after the highlight pause. That gap was in the game, not only the check, so the unlock now comes first.
- Baccarat Boost (the closest two-decimal pay to 102% on each bet: Player 1.07 to 1 (101.8949%), Banker 1.02 to 1 with no commission (102.1450%), Tie 9.69 to 1 (102.0099%)), exact over the endless-deck hands. The base is unchanged. The screen is shared (`mountBaccarat`); the odds labels and the tie message read the return table, so the boost shows its own pays. `tools/simulate-baccarat.mjs` prints both; `tools/playtest/baccarat-boost.cjs`: 12 fresh hands on each route, all three bets, no page errors (7 and 5 wins); 320 px and audit clean. The first draft's tie message still said 8 to 1 on the boost; a playtest tail showed it, and the message now reads the table.
- Craps Boost (pass line paying 1.07 to 1 for the boost; a 2.07 total returns 244/495 × 2.07 = 102.0364%, the closest two-decimal pay to 102%): exact. The base stays 98.5859%. The screen is shared (`mountCraps`), and the pay is `BOOST_PASS_LINE_RETURN` in `js/games/craps-rules.js`. `tools/simulate-craps.mjs` prints both; `tools/playtest/craps-boost.cjs`: 12 fresh rounds on each route, no page errors (5 and 6 wins); 320 px and audit clean. A first draft of this note and the CHANGELOG said 102.0202%, a hand-multiplication error; the simulator's 102.0364% is the figure used everywhere now.
- European Roulette Boost (straight-up 36.74:1, even money 1.10:1, dozens and columns 2.15:1): straight-up exact at 102.0000%; outside bets 102.1622%, the closest two-decimal pays (2.15:1 chosen over 2.14:1 because the two are equally close and the higher favors the player). The base is now exact at 97.2973% on every bet (the README said 97.3%). The pays move to `js/games/roulette-math.js`; the screen is shared (`mountRoulette`). `tools/simulate-roulette.mjs` prints both. `tools/playtest/roulette-boost.cjs`: 12 new results on each route (7 and 6 wins on red), no page errors; 320 px and audit clean. The first check counted stale messages as results and clicked with the pointer, which waits on the animating winning spot; it now counts only results that changed and clicks through the DOM.
- Crash Boost (crash points drawn for 102%: no busts, every point at least 1.02×, so a cash out from 1.02× up returns 102.0000%): exact over the game's 1,000,000,000 draws (`tools/simulate-crash.mjs`). The base is now exact too: 96.0000% at every target (the old check sampled). Below 1.02× the boost returns the target itself, under 102%. Decision: I left the draw alone rather than re-draw sub-1.02 rounds, which would change the bust rate, not just the pay. The formula moves to `js/games/crash-math.js`; the screen is shared (`mountCrash`). `tools/playtest/crash.cjs`: 12 rounds each (base 10 cashed, boost 7), no page errors; 320 px: no overflow; `tools/ui/audit.cjs --ids crash,crashboost`: clean.
- Triple Pick (choose one face; all three dice show it, 1 roll in 216, 206.36:1): 96.0000% exact over all 1,296 cases; Triple Pick Boost (219.32:1): 102.0000%. `js/games/triplepick*.js`, `tools/simulate-triplepick.mjs`.
- Double Pick (choose one face; both dice show it, 1 roll in 36, 33.56:1): 96.0000% exact over all 216 cases; Double Pick Boost (35.72:1): 102.0000%. `js/games/doublepick.js`, `doublepick-math.js`, `doublepick-boost.js`, `tools/simulate-doublepick.mjs`, `tools/playtest/doublepick.cjs`.
- Pick Three of Ten Boost (4.25:1 and 11.15:1, exact 102%): `js/games/pickthree-boost.js`, shared screen in `pickthree.js`.
- Ace Hunt Boost (12.26:1, exact 102%), High Total Boost (10.02:1, 102.0370%), Dice Thirteen Boost (9.49:1, 101.9861%): `js/games/{acehunt,hightotal,dicethirteen}-boost.js`, shared screens in the base games.
- Both Low Boost (6.12:1, 102.0211%) and Both High Boost (10.27:1, 101.9910%): the closest two-decimal pays to 102%. `js/games/{bothlow,bothhigh}-boost.js`, shared screens in the base games.
- Five Faces Boost (one of five faces at 0.22:1 profit, 101.6667%): `js/games/fivefaces-boost.js`, shared screen in `fivefaces.js`.
- Top Card Boost (a ten or higher at 2.32:1 profit, 102.1538%): `js/games/topcard-boost.js`, shared screen in `topcard.js`.
- Just One Big Boost and Any Pair Boost (1.3:1 profit, 102.2222%): the closest two-decimal pay to 102%, so the boost is above 102%, not exact. `js/games/{justonebig,anypair}-boost.js`, shared screens in the base games.
- Heads and Red Boost (1/4 at 3.08:1 profit): 102.0000% exact. `js/games/headsred-boost.js`, shared screen in `headsred.js`.
- Lucky Doubles, Low Dice, Suit Hunt and Ace or King boosts (5.12:1, 5.12:1, 3.08:1, 5.63:1 profit): each 102.0000% exact. `js/games/{doubles,lowdice,suithunt,aceorking}-boost.js`, shared screens in the base games.
- Odd Total Boost, Mixed Coins Boost, Heads and High Boost (1.04:1, 1.04:1, 3.08:1 profit): each 102.0000% exact. `js/games/{oddtotal,mixedcoins,headshigh}-boost.js`, shared screens in the base games.
- Four Faces Boost and Tails and Even Boost (0.53:1 and 3.08:1 profit): each 102.0000% exact. `js/games/{fourfaces,tailseven}-boost.js`, shared screens in the base games.
- Three Faces Boost, Seven or Eleven Boost, Same Half Boost (1.04:1, 3.59:1, 1.04:1 profit): each 102.0000% exact. `js/games/{threefaces,sevenoreleven,samehalf}-boost.js`, shared screens in the base games.
- Two Faces Boost and All Same Boost (2.06:1 and 35.72:1 profit): each 102.0000% exact. `js/games/{twofaces,allsame}-boost.js`, shared screens in the base games.
- Big Die Boost, Odd Die Boost, Both Big Boost, Small Doubles Boost (dice, 2.06:1 / 1.04:1 / 8.18:1 / 11.24:1 profit): each 102.0000% exact. `js/games/{bigdie,odddie,bothbig,smalldoubles}-boost.js`, shared screens in the base games.
- Double Heads Boost, Triple Heads Boost, Majority Coins Boost (coins, 3.08:1 / 7.16:1 / 1.04:1 profit): each 102.0000% exact. `js/games/{doubleheads,tripleheads,majoritycoins}-boost.js`, shared screens in the base games.
- Exactly Two Boost (three coins, exactly two heads 1.72:1): 102.0000% exact over all eight outcomes. `js/games/exactlytwo-boost.js`, shared screen in `exactlytwo.js`.
- Coin Match Three Boost (three coins, all the same 3.08:1): 102.0000% exact over all eight outcomes. `js/games/coinmatch3-boost.js`, shared screen in `coinmatch3.js`.
- Quad Heads Boost (four coins, all heads pays 15.32:1): 102.0000% exact over all sixteen outcomes. `js/games/quadheads-boost.js`, shared screen in `quadheads.js`.
- Longest Run Boost (four coins, pays 1.3×, 3.2×, 3.42×): 102.0000% exact over all 16 flips. `js/games/longestrun-boost.js`, shared screen in `longestrun.js`.
- Longest Run (four coins, pays by the longest run of heads): 96.0000% exact over all 16 flips. `js/games/longestrun.js`, `longestrun-math.js`, `tools/simulate-longestrun.mjs`.
- Four Dice Hands Boost (four of a kind returns 76.32×): 102.0000% exact over all 1,296 rolls. `js/games/fourdice-boost.js`, shared screen in `fourdice.js`.
- Four Dice Hands (four dice ranked like poker): 96.0000% exact over all 1,296 rolls. `js/games/fourdice.js`, `fourdice-math.js`, `tools/simulate-fourdice.mjs`.
- Cherry Scatter Boost (slot, pays 1.6×, 3.2×, 12.8×, 68.6×): 101.9925% exact over all 8,000 reel stops. `js/games/cherryscatter-boost.js`, shared screen in `cherryscatter.js`.
- Cherry Scatter (slot, two-row window, cherries pay anywhere): 96.0187% exact over all 8,000 reel stops. `js/games/cherryscatter.js`, `cherryscatter-math.js`, `tools/simulate-cherryscatter.mjs`.
- Vault Key Boost (two-step reveal, doors 2.04×, 4.08×, 6.12×): 102.0000% exact over all 288 cases. `js/games/vaultkey-boost.js`, shared screen in `vaultkey.js`.
- Vault Key (two-step reveal: find the key, then pick a vault door): 96.0000% exact over all 288 cases. `js/games/vaultkey.js`, `vaultkey-math.js`, `tools/simulate-vaultkey.mjs`.
- Low Three Boost (three dice, total 7 or less, 5.29:1): 101.9213% exact over all 216 rolls. `js/games/lowthree-boost.js`, shared screen in `lowthree.js`.
- Low Three (three dice, total 7 or less): 96.0880% exact over all 216 rolls. `js/games/lowthree.js`, `lowthree-math.js`, `tools/simulate-lowthree.mjs`.
- Exactly Two (three coins, exactly two heads): 96.0000% exact over all eight outcomes. `js/games/exactlytwo.js`, `exactlytwo-math.js`, `tools/simulate-exactlytwo.mjs`.
- Coin Match Three (three coins, all the same): 96.0000% exact over all eight outcomes. `js/games/coinmatch3.js`, `coinmatch3-math.js`, `tools/simulate-coinmatch3.mjs`.
- Same Half (two dice, same half): 96.0000% exact over all 36 rolls. `js/games/samehalf.js`, `samehalf-math.js`, `tools/simulate-samehalf.mjs`.
- Seven or Eleven (two dice, total 7 or 11): 96.0000% exact over all 36 rolls. `js/games/sevenoreleven.js`, `sevenoreleven-math.js`, `tools/simulate-sevenoreleven.mjs`.
- Both High (two cards, both 10 or higher): 95.9276% exact over all 2,652 ordered pairs. `js/games/bothhigh.js`, `bothhigh-math.js`, `tools/simulate-bothhigh.mjs`.
- Both Low (two cards, both 5 or less): 96.0030% exact over all 2,652 ordered pairs. `js/games/bothlow.js`, `bothlow-math.js`, `tools/simulate-bothlow.mjs`.
- Ace or King (one card, ace or king): 96.0000% exact over all 52 cards. `js/games/aceorking.js`, `aceorking-math.js`, `tools/simulate-aceorking.mjs`.
- Tails and Even (coin and die, combined): 96.0000% exact over all 12 combinations. `js/games/tailseven.js`, `tailseven-math.js`, `tools/simulate-tailseven.mjs`.
- Heads and Red (coin and card, combined): 96.0000% exact over all 104 combinations. `js/games/headsred.js`, `headsred-math.js`, `tools/simulate-headsred.mjs`.
- Heads and High (coin and die, combined): 96.0000% exact over all 12 combinations. `js/games/headshigh.js`, `headshigh-math.js`, `tools/simulate-headshigh.mjs`.
- Five Faces (one die, choose five faces): 95.8333% exact over all choices and rolls. `js/games/fivefaces.js`, `fivefaces-math.js`, `tools/simulate-fivefaces.mjs`.
- Face Pick Boost (player-favoured one die): 102.0000% exact. `js/games/facepick-boost.js`, shares `mountFacePick` in `facepick.js`.
- Four Faces (one die, choose four faces): 96.0000% exact over all choices and rolls. `js/games/fourfaces.js`, `fourfaces-math.js`, `tools/simulate-fourfaces.mjs`.
- Three Faces (one die, choose three faces): 96.0000% exact over all choices and rolls. `js/games/threefaces.js`, `threefaces-math.js`, `tools/simulate-threefaces.mjs`.
- Two Faces (one die, choose two faces): 96.0000% exact over all pick pairs and rolls. `js/games/twofaces.js`, `twofaces-math.js`, `tools/simulate-twofaces.mjs`.
- Face Pick (one die, choose a face): 96.0000% exact over all 36 pick-and-roll pairs. `js/games/facepick.js`, `facepick-math.js`, `tools/simulate-facepick.mjs`.
- Pick a Card (four cards, pick the hidden winner): 96.0000% exact. `js/games/pickcard.js`, `pickcard-math.js`, `tools/simulate-pickcard.mjs`.
- Pick a Coin (three coins, pick the hidden winner): 96.0000% exact. `js/games/pickcoin.js`, `pickcoin-math.js`, `tools/simulate-pickcoin.mjs`.
- Both Black (two cards, both black): 96.0784% exact over all 2,652 ordered pairs. `js/games/bothblack.js`, `bothblack-math.js`, `tools/simulate-bothblack.mjs`.
- Dice Thirteen (three dice, total exactly 13): 96.2500% exact over all 216 rolls. `js/games/dicethirteen.js`, `dicethirteen-math.js`, `tools/simulate-dicethirteen.mjs`.
- No Six (three dice, no 6): 96.0648% exact over all 216 rolls. `js/games/nosix.js`, `nosix-math.js`, `tools/simulate-nosix.mjs`.
- Small Doubles (two dice, double of 1, 2 or 3): 96.0000% exact over all 36 rolls. `js/games/smalldoubles.js`, `smalldoubles-math.js`, `tools/simulate-smalldoubles.mjs`.
- Lone One Boost (player-favoured three dice): 102.0833% exact. `js/games/loneone-boost.js`, shares `mountLoneOne` in `loneone.js`.
- Flush Three (three cards, one suit): 96.0235% exact over all 22,100 hands. `js/games/flushthree.js`, `flushthree-math.js`, `tools/simulate-flushthree.mjs`.
- Quad Heads (four coins, all heads): 96.0000% exact over all sixteen outcomes. `js/games/quadheads.js`, `quadheads-math.js`, `tools/simulate-quadheads.mjs`.
- Double Ace (two cards, both aces): 96.0000% exact over all 2,652 ordered pairs. `js/games/doubleace.js`, `doubleace-math.js`, `tools/simulate-doubleace.mjs`.
- All Same (three dice, three alike): 96.0000% exact over all 216 rolls. `js/games/allsame.js`, `allsame-math.js`, `tools/simulate-allsame.mjs`.
- Any Pair (three dice, at least two alike): 96.0000% exact over all 216 rolls. `js/games/anypair.js`, `anypair-math.js`, `tools/simulate-anypair.mjs`.
- Lone One (three dice, exactly one 1): 95.8333% exact over all 216 rolls. `js/games/loneone.js`, `loneone-math.js`, `tools/simulate-loneone.mjs`.
- Mixed Coins (two coins, one heads one tails): 96.0000% exact over all four outcomes. `js/games/mixedcoins.js`, `mixedcoins-math.js`, `tools/simulate-mixedcoins.mjs`.
- Just One Big (two dice, exactly one 5 or 6): 96.0000% exact over all 36 rolls. `js/games/justonebig.js`, `justonebig-math.js`, `tools/simulate-justonebig.mjs`.
- Either Big (two dice, at least one 5 or 6): 96.1111% exact over all 36 rolls. `js/games/eitherbig.js`, `eitherbig-math.js`, `tools/simulate-eitherbig.mjs`.
- Both Big (two dice, both 5 or 6): 96.0000% exact over all 36 rolls. `js/games/bothbig.js`, `bothbig-math.js`, `tools/simulate-bothbig.mjs`.
- Odd Die (one die, odd face): 96.0000% exact over all six faces. `js/games/odddie.js`, `odddie-math.js`, `tools/simulate-odddie.mjs`.
- Big Die (one die, 5 or 6): 96.0000% exact over all six faces. `js/games/bigdie.js`, `bigdie-math.js`, `tools/simulate-bigdie.mjs`.
- Double Heads (two coins, two heads): 96.0000% exact over all four outcomes. `js/games/doubleheads.js`, `doubleheads-math.js`, `tools/simulate-doubleheads.mjs`.
- Majority Coins (three coins, two or more heads): 96.0000% exact over all eight outcomes. `js/games/majoritycoins.js`, `majoritycoins-math.js`, `tools/simulate-majoritycoins.mjs`.
- Triple Heads (three coins, three heads): 96.0000% exact over all eight outcomes. `js/games/tripleheads.js`, `tripleheads-math.js`, `tools/simulate-tripleheads.mjs`.
- Twin or Suit (two cards, same rank or suit): 95.8824% exact over all 2,652 ordered pairs. `js/games/twinorsuit.js`, `twinorsuit-math.js`, `tools/simulate-twinorsuit.mjs`.
- Lucky Seven Cards (two cards, values total 7): 96.0000% exact over all 2,652 ordered pairs. `js/games/luckyseven.js`, `luckyseven-math.js`, `tools/simulate-luckyseven.mjs`.
- Odd Total (two dice, odd total): 96.0000% exact over all 36 rolls. `js/games/oddtotal.js`, `oddtotal-math.js`, `tools/simulate-oddtotal.mjs`.
- Pair Parity (two cards, same parity): 96.1765% exact over all 2,652 ordered pairs. `js/games/pairparity.js`, `pairparity-math.js`, `tools/simulate-pairparity.mjs`.
- Top Card (one card, value 10 or more): 96.0000% exact over all 52 cards. `js/games/topcard.js`, `topcard-math.js`, `tools/simulate-topcard.mjs`.
- Low Dice (two dice, total 4 or less): 96.0000% exact over all 36 rolls. `js/games/lowdice.js`, `lowdice-math.js`, `tools/simulate-lowdice.mjs`.
- Over Fourteen (two cards, values 15 or more): 96.0000% exact over all 2,652 ordered pairs. `js/games/over14.js`, `over14-math.js`, `tools/simulate-over14.mjs`.
- Same Suit (two cards, matching suit): 96.0000% exact over all 2,652 ordered pairs. `js/games/samesuit.js`, `samesuit-math.js`, `tools/simulate-samesuit.mjs`.
- Odd Three (three cards, odd total): 96.0983% exact over all 22,100 hands. `js/games/oddthree.js`, `oddthree-math.js`, `tools/simulate-oddthree.mjs`.
- High Total (three dice, total 15 or more): 96.0185% exact over all 216 rolls. `js/games/hightotal.js`, `hightotal-math.js`, `tools/simulate-hightotal.mjs`.
- Thirteen (two cards, values add to 13): 96.0000% exact over all 2,652 ordered pairs. `js/games/thirteen.js`, `thirteen-math.js`, `tools/simulate-thirteen.mjs`.
- Five Card Aces (five cards, count the aces): 96.1732% exact over all 2,598,960 hands. `js/games/aces5.js`, `aces5-math.js`, `tools/simulate-aces5.mjs`.
- Red Five Boost (player-favoured five cards): 102.0228% exact. `js/games/redfive-boost.js`, shares `mountRedFive` in `redfive.js`.
- Face Cards (three cards, count the faces): 96.0633% exact over all 22,100 hands. `js/games/faces.js`, `faces-math.js`, `tools/simulate-faces.mjs`.
- Red Five (five cards, count the reds): 96.0404% exact over all 2,598,960 hands. `js/games/redfive.js`, `redfive-math.js`, `tools/simulate-redfive.mjs`.
- All Different (three dice): 96.1111% exact over all 216 rolls. `js/games/alldiff.js`, `alldiff-math.js`, `tools/simulate-alldiff.mjs`.
- Neighbour Dice (dice): 96.1111% exact over all 36 rolls. `js/games/neighbour.js`, `neighbour-math.js`, `tools/simulate-neighbour.mjs`.
- Twin Reels Boost (player-favoured two-reel slot): 102.0000% exact. `js/games/tworeel-boost.js`, shares `mountTwoReel` in `tworeel.js`.
- Twin Reels (two-reel slot): 96.0000% exact over all 100 stops. `js/games/tworeel.js`, `tworeel-math.js`, `tools/simulate-tworeel.mjs`.
- Twin Cards (card pair): 96.0000% exact over all 2,652 ordered pairs. `js/games/twin.js`, `twin-math.js`, `tools/simulate-twin.mjs`.
- Rising Three (card sequence): 95.9373% exact over all 132,600 ordered draws. `js/games/rising.js`, `rising-math.js`, `tools/simulate-rising.mjs`.
- Star Double (slot: wild star that doubles a win): 96.1750% exact. `js/games/stardouble.js`, `stardouble-math.js`, `tools/simulate-stardouble.mjs`.
- Bell Bonus (slot with a free spin): 96.0275% exact. `js/games/bellbonus.js`, `bellbonus-math.js`, `tools/simulate-bellbonus.mjs`.
- Crown Wild Triple (slot with a wild): 95.9000% exact over all 8,000 stops. `js/games/wildtriple.js`, `wildtriple-math.js`, `tools/simulate-wildtriple.mjs`.
- Suit Hunt (pick a suit, one card): 96.0000% exact. `js/games/suithunt.js`, `suithunt-math.js`, `tools/simulate-suithunt.mjs`.
- Ace Hunt (one card): 96.1538% exact over all 52 cards. `js/games/acehunt.js`, `acehunt-math.js`, `tools/simulate-acehunt.mjs`.
- Lucky Doubles (dice): 96.0000% exact over all 36 rolls. `js/games/doubles.js`, `doubles-math.js`, `tools/simulate-doubles.mjs`.
- Pick Three of Ten (lottery-style pick): 96.0000% exact over all 14,400 pick-and-draw pairs. `js/games/pickthree.js`, `pickthree-math.js`, `tools/simulate-pickthree.mjs`.
- Dice Duel (dice, you vs the house): 96.0069% exact over all 1,296 pairs. `js/games/diceduel.js`, `diceduel-math.js`, `tools/simulate-diceduel.mjs`.
- Coin Streak (flip-and-cash-out): 96.0000% at every cash-out point, exact. `js/games/coinstreak.js`, `coinstreak-math.js`, `tools/simulate-coinstreak.mjs`; shares `mountLadder`.
- Six Count (dice): 95.9877% exact over all 1,296 rolls. `js/games/sixcount.js`, `sixcount-math.js`, `tools/simulate-sixcount.mjs`.
- Same Colour Pair (card): 96.0784% exact over all 2,652 ordered pairs. `js/games/samecolor.js`, `samecolor-math.js`, `tools/simulate-samecolor.mjs`.
- Lucky Five Boost (player-favoured five-reel slot): 101.9506% exact. `js/games/lucky5-boost.js`, shares `mountLucky5` in `lucky5.js`.
- Lucky Five (five-reel slot, three paylines): 96.1906% exact over 3,200,000 stops. `js/games/lucky5.js`, `lucky5-math.js`, `tools/simulate-lucky5.mjs`.
- Over or Under Seven Boost (player-favoured dice): 102.0833% exact. `js/games/overunder-boost.js`, shares `mountOverUnder` in `overunder.js`.
- Over or Under Seven (dice): 95.8333% exact over all 36 rolls. `js/games/overunder.js`, `overunder-math.js`, `tools/simulate-overunder.mjs`.
- Ladder (climb with cash-out): 95.85% to 96.26% by cash-out point, cents rounded to nearest.
- Ladder Boost (player-favoured climb): 101.76% to 102.40%. `js/games/ladder-boost.js`, shares `mountLadder` in `ladder.js`. `js/games/ladder.js`, `ladder-math.js`, `tools/simulate-ladder.mjs`.
- Two Dice Total Boost (player-favoured dice): 101.94% to 102.00% by total. `js/games/twodice-boost.js`, shares `mountTwoDice` in `twodice.js`.
- Two Dice Total (dice): about 96% (96.00% or 95.97% by total after cent rounding). `js/games/twodice.js`, `twodice-math.js`, `tools/simulate-twodice.mjs`.
- Pick a Box Boost (player-favoured): 102.0000% exact. `js/games/pickbox-boost.js`, shares `pickbox.js` and `BOOST_PRIZES` in `pickbox-math.js`.
- Six Symbols Boost (player-favoured dice): 102.1296% exact. `js/games/symbols-boost.js`, shares `mountSymbols` in `symbols.js`.
- Six Symbols (dice): 96.1296% exact over all 216 rolls. `js/games/symbols.js`, `symbols-math.js`, `tools/simulate-symbols.mjs`.
- Red Dog Boost (player-favoured card): 102.0748% exact. `js/games/reddog-boost.js`, shares `mountRedDog` in `reddog.js`.
- Red Dog (card): 96.0014% exact over all 132,600 three-card draws. `js/games/reddog.js`, `reddog-math.js`, `tools/simulate-reddog.mjs`.
- Triple Seven Boost (player-favoured slot): 102.0500% exact. `js/games/triple-boost.js`, shares `mountTriple` in `triple.js`.
- Triple Seven (slot): 96.1125% exact over all 8,000 stops. `js/games/triple.js`, `triple-math.js`, `tools/simulate-triple.mjs`.

## Done-condition check (games lane)

Checked in a headless browser at 390px, each lobby tile opens its own screen with no page errors and no sideways overflow:
Triple Seven, Sic Bo, Five Card Deal, Pick a Box, Pick a Box Boost, Two Dice Total. Each simulator matches its README row.
Not checked by a person: how the tiles and screens look by eye, the sounds, and a real phone.

## Backlog

- Player-favoured variant of Sic Bo or Five Card Deal, if it fits the 102% pattern (Boost Dice, Coin Flip, Lucky Wheel, Pick a Box Boost).
- Baccarat or Three Card Poker, if an exact enumeration can be written for the rules used.

## Constraints I work within

- No new stylesheet: `css/` belongs to the ui and feel lanes, so the new games reuse existing classes
  (`ck-*` dice, `hl-*` cards, `sc-*` grid, `dice-mode`, `bj-panel`).
- Lobby art functions live in `js/lobby.js` (shared). Each new game adds one `art*` function and one `BADGE` entry.

## Backlog

Keep at least three open items here (see Working unattended in `docs/lanes/README.md`). Tick an item when its game plays
in the lobby and its simulator matches the README.

- [x] Star Pair Boost: player-favoured, both stars return 6.9×, which is exactly 102.0000%.
- [x] Low Three Boost: player-favoured, a total of 7 or less pays 5.29:1, about 101.92%.
- [x] A slot-type game that is not a one-line three-reel strip (held reels, or a two-row display), with a strip-enumeration simulator. (Cherry Scatter)
- [x] An instant-win game whose result is not a single pick (a two-step reveal), with exact enumeration. (Vault Key)
- [x] Vault Key Boost: player-favoured, doors return 2.04×, 4.08× and 6.12×, which is exactly 102.0000% (0.25 × 4.08).
- [x] Dropped: a dealer-versus-player card game (Casino War style). Dragon Tiger already is a one-card dealer duel, so it would be a near-duplicate.
- [x] Cherry Scatter Boost: player-favoured, three 1.6×, four 3.2×, five 12.8×, six 68.6×, 101.9925%.
- [x] Four Dice Hands: roll four dice and pay by hand (two pair, three of a kind, straight, four of a kind), enumerated over all 1,296 rolls.
- [x] Four Dice Hands Boost: player-favoured, four of a kind returns 76.32×, the other hands unchanged, exactly 102.0000%.
- [x] Lobby check: the new bonus and slots entries show under the right category tabs and in search (the lobby belongs to the ui lane, so only verify and report). Result: all 15 new names are in the lobby (tabs: All, Slots, Table games, Player-favoured, Free play) and search finds them. The eight new boost games had a generic PLAY badge instead of BOOSTED like the older boosts; fixed by adding them to the BADGE table in `js/lobby.js` (one line, announced in the commit).
- [x] Lobby check, round two: the BOOSTED badge shows on all eight new boost tiles (one tile each) and the Player-favoured tab lists all eight.
- [x] `tools/simulate-all.mjs`: runs every simulator and checks each exact README figure against its output at the README's own precision. First full run: 92 pass, 0 fail, 0 error, 10 rows with no exact figure. Two early failures (Baccarat and Ladder) were the checker comparing at four decimals against two-decimal README figures; both now pass.
- [x] Dropped: a scatter slot with a wild that counts as a cherry. With two wilds per strip, the three-cherry pay must be under 1× for the return to reach 96%, or the six-cherry pay goes past 180×; with one wild, five cherries pay nothing. Neither is a game a player would want, so the idea is recorded as a dead end.
- [x] Dropped: Dice Climb (a push-your-luck ladder on dice). Ladder already holds a 4-in-5 rung chance with cash-out after any rung; dice odds would be the same mechanic, a near-duplicate.
- [x] Longest Run Boost: player-favoured, runs pay 1.3×, 3.2× and 3.42×, exactly 102.0000% (the earlier 3.6× figure would have given 103.1%).
- [x] Dropped: the dice-and-coin parity match. It is Heads and High with a die, so a near-duplicate.
- [x] A coin game with a tiered streak pay, after checking Coin Streak and Triple Heads so it is not a near-duplicate. (Longest Run: pays by the longest run of heads, not a cash-out.)
- [x] Quad Heads Boost: four coins, all heads pays 15.32× profit (16.32× back), exactly 102.0000%. Done with the shared-screen refactor.
- [x] Exactly Two Boost: three coins, exactly two heads pays 1.72× profit (2.72× back), exactly 102.0000%.
- [x] Coin Match Three Boost: three coins, all the same pays 3.08× profit (4.08× back), exactly 102.0000%.
- [x] Double Heads Boost: two coins, both heads pays 3.08:1 profit (4.08× back), exactly 102.0000%.
- [x] Triple Heads Boost: three coins, three heads pays 7.16:1 profit (8.16× back), exactly 102.0000%.
- [x] Majority Coins Boost: three coins, two or three heads pays 1.04:1 profit (2.04× back), exactly 102.0000%.
- [x] Big Die Boost: one die, a 5 or 6 pays 2.06:1 profit (3.06× back), exactly 102.0000%.
- [x] Odd Die Boost: one die, an odd face pays 1.04:1 profit (2.04× back), exactly 102.0000%.
- [x] Both Big Boost: two dice, both 5 or 6 pays 8.18:1 profit (9.18× back), exactly 102.0000%.
- [x] Small Doubles Boost: two dice, a double of 1, 2 or 3 pays 11.24:1 profit (12.24× back), exactly 102.0000%.
- [x] Two Faces Boost: a die with two chosen faces pays 2.06:1 profit (3.06× back), exactly 102.0000% (2/6 × 3.06).
- [x] All Same Boost: three dice, all matching pays 35.72:1 profit (36.72× back), exactly 102.0000% (6/216 × 36.72).
- [x] Three Faces Boost: a die with three chosen faces pays 1.04:1 profit (2.04× back), exactly 102.0000% (3/6 × 2.04).
- [x] Seven or Eleven Boost: two dice, a total of 7 or 11 pays 3.59:1 profit (4.59× back), exactly 102.0000% (8/36 × 4.59).
- [x] Same Half Boost: two dice, both 1 to 3 or both 4 to 6 pays 1.04:1 profit (2.04× back), exactly 102.0000% (18/36 × 2.04).
- [x] Four Faces Boost: a die with four chosen faces pays 0.53:1 profit (1.53× back), exactly 102.0000% (4/6 × 1.53).
- [x] Tails and Even Boost: a coin and a die, tails with an even face pays 3.08:1 profit (4.08× back), exactly 102.0000% (3/12 × 4.08).
- [x] Odd Total Boost: two dice, an odd total pays 1.04:1 profit (2.04× back), exactly 102.0000% (18/36 × 2.04).
- [x] Mixed Coins Boost: two coins, one head pays 1.04:1 profit (2.04× back), exactly 102.0000% (2/4 × 2.04).
- [x] Heads and High Boost: a coin and a die, heads with a 4, 5 or 6 pays 3.08:1 profit (4.08× back), exactly 102.0000% (3/12 × 4.08).
- [x] Lucky Doubles Boost: exactly 102.0000% at 5.12:1 profit (6/36 × 6.12).
- [x] Low Dice Boost: exactly 102.0000% at 5.12:1 profit (6/36 × 6.12).
- [x] Suit Hunt Boost: exactly 102.0000% at 3.08:1 profit (13/52 × 4.08).
- [x] Ace or King Boost: exactly 102.0000% at 5.63:1 profit (8/52 × 6.63).
- [x] `tools/check-sfx.mjs`: every sound name the games call exists in `js/audio.js`. Passes (20 names); a misspelled name fails it (checked with a deliberate typo).
- [x] Win banner on Lucky Doubles (DOUBLE SIX) and Low Dice (SNAKE EYES). Decision: keep. The banner fires only on a double six or snake eyes (1 roll in 36), not on every win, so it is a deliberate celebration and the Roll button is covered rarely. Ace or King and Suit Hunt were different: their banner fired on most wins, so they were gated at 10×.
- [x] Phone width at 320px: all 34 games-lane routes added this session show no sideways overflow (headless, `narrow` check).
- [x] Space-key check: on 14 table and dice games, pressing Space starts a round (the `onSpace` hotkey), verified in a headless browser, with no errors.
- [x] Boost pairing: every boost tile in the lobby (48) has its base game in the lobby. Two of them, Over or Under Seven Boost and Lucky Five Boost, had no README row; rows are added with the figures their simulators print (102.0833% and 101.9506%).
- [x] Boost pairing, both ways: all 52 lobby boost tiles have a README row, and every README player-favoured row is a lobby game (Boost Dice, Coin Flip and Lucky Wheel are player-favoured under their own names).
- [x] Rerun `stardouble` on its own: passes (the earlier error came from a merge in progress). Note: Star Double has no boost; the rerun name was a typo. its one error in the background run ("Unexpected token '<<'") came from loading files during a merge, and it passes when rerun on its own.
- [x] The 320px overflow check over every lobby route (174 routes, run while the regression pass was still going): no sideways overflow.
- [x] README gap: 18 lobby games had no README row under the same name. Checked one by one: Six Symbols (paid, 96.1296%) and Gem Rush 3D (same paytable as Gem Rush) got rows with their simulator figures; 14 free-play games got a row saying there is no return, with the rule checker named where one exists (Bingo, Gem Swap, Lucky Numbers, Penalty Shootout). Gem Rush and Vault Rush already had rows under longer names.
- [x] Run `node tools/simulate-all.mjs` after the Heads and Red batch: 92 pass, 0 fail, 0 error, 10 rows with no exact figure.
- [x] No Six Boost: 125 of 216 rolls (no six on three dice) at 0.76:1 profit, 101.8519% (done).
- [x] Either Big Boost: two dice, at least one 5 or 6, at 0.84:1 profit, 102.2222% (done).
- [x] Regression pass over all lobby routes (`GAMES=all`, 152 unique routes): one error, the `stardouble` transient (passes on rerun), and 14 routes with no action button in the smoke test. Of those, Suit Hunt, Ace or King, Top Card and Ace Hunt were played with a Draw check (no errors); the rest are free play or need their own check (see the next item).
- [x] Custom check for the two paid routes the smoke test cannot press: European Roulette and Pick a Three of Ten (8 rounds each, headless, no errors; Roulette spins with results, Pick Three pays on two matches). Play 12 rounds each with their own buttons in a headless browser and report messages and page errors.
- [x] Regression pass (superseded: the run finished, see above): the smoke test over every games-lane route in batches of ten, in the background with `PROGRESS=<file>`.

## Merging

- The user authorised merging lane branches to `main` without asking. After each push to `claude/wonderful-planck-r6l76f`, fast-forward `main` to the same commit (no pull requests).
- No person gates the lane. Items marked "not checked by a person" (here, in `REVIEW.md`, and in the changelog) are open notes, not blockers. The lane runs with no human input, and no step waits on a reply.
- No time gates. Nothing in the lane stops or pauses on a date, a week, a waiting window or a count of check-ins. Only the usage budget ends the work.

## Goal changes

- None. The slot type was missing in the first pass; Triple Seven fills it, so the goal is unchanged.

## Backlog (round after the banner rule)

- [x] `tools/check-blurbs.mjs`: each lobby blurb's return figure agrees with its README row at the blurb's own precision (161 checked, 0 mismatches; Star Double's 96.175% rounds to its blurb's 96.18%).
- [x] Simulator check after the latest boosts: 92 pass, 0 fail, 0 error, 10 with no exact figure.
- [x] Second full regression (`GAMES=all`, progress file `scratchpad/regress-2.jsonl`): 189 routes, 0 errors, 0 non-clean, and the run has ended (no process left).
- [x] Star Double Boost: seven 190, bar 36, bell 18, cherry 9.5, three stars 355 gives exactly 102.0000% (solved from the win counts: 13p7 + 44pb + 99pbl + 184pc + ps = 7939).
- [x] Free-play routes (Gem Breaker, Bingo, Marble Race, Penalty Shootout, Gem Swap, Pachinko, Coin Pusher): their own buttons pressed and the play area tapped for 10 rounds each, no page errors (`tools/playtest/freeplay.cjs`).
- [x] Lobby tabs: 93 table, 14 free play and 64 player-favoured entries in `js/main.js`; the Player-favoured tab shows 64 tiles, each with a BOOSTED badge (`tools/playtest/tabs.cjs`).
- [x] Boost candidates: none left with a two-decimal pay within 0.3% of 102% (rescanned after Star Double).
- [x] The six checks written this round are now in `tools/playtest/` (draw-flow, freeplay, narrow, space, tabs, roulette-pick), so a later session can rerun them.
- [x] `tools/check-freeplay.mjs`: none of the 14 free-play games calls `placeBet`, `payout` or `finishRound`. A deliberate balance call in Whack-a-Gem fails it (checked, then restored).
- [x] `tools/check-lane.mjs`: one command runs the blurb, sound and free-play checks (`--quick`), plus the simulator check (all four pass).
- [x] Phone-width screenshots of six new games saved to `docs/review/` for a person to look at (open item in REVIEW.md, unchecked).
- [x] `tools/check-tracks.mjs`: every one of the 184 lobby games has a music track (added to `tools/check-lane.mjs`).
- [x] Full lane check: `node tools/check-lane.mjs` passes all five checks (blurbs, sounds, free-play balance, music tracks, and every README figure against its simulator: 104 simulators, 94 pass, 0 fail, 0 error, 10 with no exact figure). Run now, not after the regression: the simulator check does not touch the browser run.
- [x] Triage the second regression's zero-click routes: any paid route with no action pressed gets a custom check in `tools/playtest/` (as for Roulette and Pick Three); free-play routes are covered by `tools/playtest/freeplay.cjs`. Done: see the regression count line above.
- [x] Double Pick (new mechanic: a single chosen face, both dice must show it) and its boost, both exact. Browser check: 12 rounds each, results shown, a win paid, no errors (`tools/playtest/doublepick.cjs`). The check-lane run includes the simulator.
- [x] `tools/playtest/blackjack.cjs`: Blackjack (a paid route the smoke test cannot press): 10 hands dealt and stood, results shown, no page errors. Triage item from the second regression.
- [x] Second regression's final counts: 189 routes, 0 errors, 20 zero-click routes. Each has a check now: blackjack.cjs; roulette-pick.cjs (pickthree, pickthreeboost); freeplay.cjs (Gem Breaker, Bingo, Marble Race, Penalty Shootout, Gem Swap, Pachinko, Coin Pusher); draw-flow.cjs (Suit Hunt, Ace or King, Ace Hunt, Ace Hunt Boost, Top Card, Top Card Boost, Ace or King Boost, Suit Hunt Boost). Correction: an earlier triage note said Ace Hunt and Top Card had checks; they had none until this run.
- [x] Add a `--browser` mode to `tools/check-lane.mjs` that runs the headless checks (`tools/playtest/doublepick.cjs`, `triplepick.cjs`, `blackjack.cjs`, `roulette-pick.cjs`, `freeplay.cjs`), so one command covers the browser checks too. Report each result and exit 1 on a failure.
- [x] `tools/check-lane.mjs --browser`: runs the five headless checks; a page error in any of them fails the run (the scripts exit 0 on their own, so the runner reads their errors lists). Run in the background; the result is recorded when it finishes.
- [x] 320px overflow for the Double Pick and Triple Pick routes (both, with their boosts): none (`tools/playtest/narrow.cjs`).
- [x] Third regression after the second finishes: Double Pick, Triple Pick, the Blackjack check and the banner-rule changes were added or edited after the second run started, so run the smoke test on them and the routes changed since (`GAMES=doublepick,doublepickboost,triplepick,triplepickboost,blackjack,...`), and record the result. Done for efa67f1 (shipped as 4186afd): the ship's smoke on picksuit, picksuitboost, doublepick, doublepickboost, triplepick, triplepickboost, pickrank, pickrankboost, dice and slots passed, six at once.
- [x] Pick a Rank (new rule: one chosen rank, both of two cards must match) and its boost, both exact. Browser check: 12 rounds each, results shown, no page errors (`tools/playtest/pickrank.cjs`).
- [x] Pick a Suit (new rule: one chosen suit, both of two cards must match) and its boost, both exact. Browser check: 12 rounds each, results shown, no page errors (`tools/playtest/picksuit.cjs`).
- [x] Browser lane check (`node tools/check-lane.mjs --quick --browser`, run in the background earlier): all five headless checks passed, "all checks passed" (Double Pick, Triple Pick, Blackjack, Roulette and Pick a Three, free-play routes).
- [x] Simulator checker after Pick a Rank: 105 simulators, 95 pass, 0 fail, 0 error, 10 with no exact figure.

- [x] Pick a Color (choose red or black; both drawn cards must match it, about 1 in 4, 2.92:1): 96.0784% exact over both colors and 2,652 ordered pairs. Browser check: 12 rounds each, no page errors (`tools/playtest/pickcolor.cjs`).
- [x] Pick a Color Boost (3.16:1, the closest two-decimal pay to 102%): 101.9608% exact (`tools/simulate-pickcolor.mjs`). The blurb says 102%, which rounds to it at the blurb's precision.
- [x] Pick a Suit, Pick a Suit Boost, Pick a Color and its boost at 320 px (`IDS=picksuit,picksuitboost,pickcolor,pickcolorboost node tools/playtest/narrow.cjs`): 4 routes checked, none with sideways overflow.
- Dropped: Dice Total Pick. Totals 6 and 8 (5 of 36 each) need a pay of 5.912 for an exact 96%; the payout rounds to whole units at a 100-unit stake, so those totals would return 95.97%. Not built.
- [x] Incident: commit d35dc35 (Red Dog) overwrote the existing Red Dog and Red Dog Boost files from earlier games-lane commits without reading them, and duplicated their lobby, README, CHANGELOG and track entries. It reached main in a4b934f. Reverted in 6cdf4f0 with a normal commit (no history rewrite): `git diff d35dc35^ HEAD` is empty for those files, and the original simulator prints 96.0014% and 102.0748%, matching its README rows.
- Rule from that incident: before writing a game's files, read them and run `git log -- <file>`; before adding a lobby entry, check `js/main.js` for the id.
- [x] Rock Paper Scissors and its boost, both exact: 96.0000% and 102.0000% (`tools/simulate-rps.mjs`, nine equal pairs). Browser check: 12 rounds each (`tools/playtest/rps.cjs`).
- [x] Rock Paper Scissors and its boost at 320 px (`IDS=rps,rpsboost node tools/playtest/narrow.cjs`): 2 routes checked, none with sideways overflow.
- [x] Next game: Three of a Color, the three-card color family (see the Done list). The lobby already had close neighbours (Flush Three, Same Colour Pair, Pick a Color), so the next game should be a different mechanic.
- [x] Sweep after the revert and Rock Paper Scissors: `node tools/simulate-all.mjs`: 108 simulators, 98 pass, 0 fail, 10 with no exact figure, 0 error. `node tools/check-lane.mjs --quick`: all checks passed.
- [x] Phone-width layout audit (`node tools/ui/audit.cjs --ids` on the lobby's games added this session, 14 game screens and the lobby at 320 and 390 px): clean.
- [x] Added `tools/check-unique.mjs` (lobby game ids, module imports, TRACK_FOR keys and BADGE keys listed once) to `tools/check-lane.mjs`. It found `TRACK_FOR.dragontiger` set twice, to 'lounge' (Dragon Tiger) and 'banker' (Banker Waltz); 'banker' was already in effect, so the stale 'lounge' line is removed and nothing changes at runtime.
- [x] Full lobby smoke after the revert (`GAMES=all SMOKE_JOBS=12 SMOKE_STRICT=1`, progress file in the scratchpad): 206 routes, 0 errors, 0 non-clean. 30 zero-click routes (no action pressed by the smoke test); each is named by a playtest script in `tools/playtest/` (the free-play routes by `freeplay.cjs`, the Draw routes by `draw-flow.cjs`, the Pick routes by `roulette-pick.cjs` and `triplepick.cjs`, and so on).
- [ ] For the art lane: at 390 px, the Pick a Rank, Pick a Suit, Pick a Color and Rock Paper Scissors tiles show the same picture (A♠, K♥, Q♦ from `lobby.artFiveCard`), and 21 Plus Three and Three of a Color use it as well. Checked by screenshot of each tile. This lane does not own the art, so the art lane needs a distinct picture for each family. Nothing here edits art. Also checked: First Tail and Coin Pattern use `lobby.artCoinFlip`, which is the same coin picture as Coin Flip's tile. Random Walk uses `lobby.artLadder`, whose picture carries a "2.93×" multiplier badge that belongs to Ladder, so the Random Walk tile reads as a Ladder game. A picture that shows a number line of three steps would fix it.
- [x] 21 Plus Three and its boost, both exact: 95.9964% and 101.9910% over all 132,600 deals (`tools/simulate-plus3.mjs`). Pays chosen: a pair returns the stake (the standard 3-card table returns 81.79% without it), and the straight pays 9.16 (base) or 11 (boost), the closest two-decimal pays to 96% and 102%.
- [x] Three of a Color and its boost: 96.0000% and 102.1176% (`tools/simulate-threecolor.mjs`). Browser check: `tools/playtest/threecolor.cjs`.
- [x] Next game, a different mechanic: First Tail, a prediction on where the first tail of a coin run lands. Every pick is exact, so no pay had to be rounded. Browser check and 320 px check below.
- [x] Three of a Color and its boost at 320 px (`IDS=threecolor,threecolorboost node tools/playtest/narrow.cjs`): no sideways overflow. The Draw-route playtest (`tools/playtest/draw-flow.cjs`) now names all six Draw routes in its default list, so Ace Hunt and Top Card are covered without an IDS argument.
- [x] First Tail and its boost: 96.0000% and 102.0000% on every pick (`tools/simulate-firsttail.mjs`, all 64 coin runs). Browser check: 12 rounds each, no page errors (`tools/playtest/firsttail.cjs`). 320 px: no sideways overflow.
- [x] Next game: Coin Pattern, an exact prediction of a three-coin sequence (eight patterns, each 1 in 8). First Tail and Coin Pattern both use coins; the next game should move away from coins and cards.
- [x] `tools/check-unique.mjs` now also checks that no README game row is named twice (202 rows, all unique). The quick lane checks pass (`node tools/check-lane.mjs --quick`).
- [x] `node tools/check-lane.mjs --quick --browser` after First Tail and Three of a Color (run in the background, output in the scratchpad): all checks passed, exit 0. That covers the blurb, sound, free-play, track and id checks, Double Pick, Triple Pick, Blackjack, Roulette and Pick a Three, and the free-play routes.
- [x] Coin Pattern and its boost: 96.0000% and 102.0000% (`tools/simulate-coinpattern.mjs`, all eight patterns). Browser check: 12 rounds each, no page errors (`tools/playtest/coinpattern.cjs`). 320 px: no sideways overflow.
- [x] Next game, away from coins and cards: Random Walk, the end of three steps on a number line. Exact on every end, because the chances are 3/8 and 1/8.
- [x] Random Walk and its boost: 96.0000% and 102.0000% on every end (`tools/simulate-walk.mjs`, all eight walks). Browser check: 12 rounds each, no page errors (`tools/playtest/walk.cjs`). 320 px: no sideways overflow.
- [ ] Next game: the lobby covers most classic mechanics. Checked and rejected so far: a grid pick (Pick a Box already does it), a dice-total board (its 5.912× pays hit the rounding problem noted above), and a four-step walk (the same family as Random Walk). Next: find a new family (for example a race with stages, a timed push-your-luck, or a hand built over several draws). Write its simulator first; it goes in the lobby only once the simulator prints an exact figure.
- [x] Simulator sweep (`node tools/simulate-all.mjs`): 113 simulators, 103 pass, 0 fail, 10 with no exact figure, 0 error. The First Tail rows had their figure in the description rather than the return column, so the sweep could not read it; the rows are fixed.
- [x] Browser checks for the eight newest games are in `tools/check-lane.mjs --browser`. Run in the background (`check-browser-3.out`): all checks passed, exit 0. That covers the static checks, the id check, Double Pick, Triple Pick, Blackjack, Roulette and Pick a Three, the free-play routes, and First Tail, Coin Pattern, Random Walk, Three of a Color, 21 Plus Three, Rock Paper Scissors, Pick a Suit and Pick a Color, with their boosts.
- [x] Tile check for First Tail, Coin Pattern and Random Walk at 390 px: found the duplicate and mismatched art described in the art-lane request above. Nothing edited here (art belongs to the art lane).
- [ ] Blocked on the art lane: the tiles for First Tail, Coin Pattern and Random Walk need their own pictures. Until the art lane answers, this lane takes the next backlog item (below).
- [x] Layout audit across every route (`node tools/ui/audit.cjs`, report in the scratchpad): AUDIT clean, 216 game screens and the lobby at 320 and 390 px.
- [x] Contrast and keyboard audits (run in the background): contrast clean (434 screens at 390 and 1280 px, WCAG AA); keyboard clean (217 screens, every visible control reachable with Tab and outlined when focused).
- [x] Coin Streak Boost: 102.0000% at every cash-out point (`tools/simulate-coinstreak.mjs`). Browser check: 12 rounds, one rung then cash out, 6 wins, no page errors (`tools/playtest/coinstreakboost.cjs`). 320 px: no sideways overflow. The first two browser runs had too few wins because the check clicked Cash out before the rung had settled; fixed in the check, not the game.
- [ ] Boosts for the base games with no boost id (about 21 at the last count). Done with the reusable spec script and by hand: the single-pay two-card and dice games, the multi-pay games (Six Count, Face Cards, Five Card Aces, Five Card Deal, Scratch Card) where the pays are scaled by one factor and rounded, and the one-rule games (High-Low, whose payout is set from the odds, and Dragon Tiger). Left, one at a time, each needing its own look: the cash-out and board and slot games (Bingo, Blackjack). For each: decide the boost rule, write its simulator first, and take the closest two-decimal pay where exact 102% is unreachable.
- [x] Pick a Coin Boost and Pick a Card Boost: 102.0000% each (`tools/simulate-pickcoin.mjs`, `tools/simulate-pickcard.mjs`). Browser check: 12 rounds each on all four routes, no page errors (`tools/playtest/pickboosts.cjs`). 320 px: no sideways overflow.
- [x] Horse Race Boost: 102.0000% (`tools/simulate-horses.mjs`, which now prints both returns). Browser check: 12 rounds on each route, no page errors (`tools/playtest/horses.cjs`); 3 and 2 wins at one in six. 320 px: no sideways overflow. A first draft used 5.12 as the multiple, which returns 85.33%: the multiple here is the total returned, not the profit. Fixed before shipping.
- [x] Neighbour Dice Boost: 101.9444% (closest two-decimal pay to 102%), `tools/simulate-neighbour.mjs`, which now prints both returns. Browser check: 12 rounds on each route, no page errors (`tools/playtest/neighbour.cjs`). 320 px: no sideways overflow. The README row says the figure is the closest pay, not an exact 102%.
- [x] Double Ace Boost and Twin Cards Boost: 102.0000% each (`tools/simulate-doubleace.mjs`, `tools/simulate-twin.mjs`, both now print the boost). Browser check: 12 rounds on each of four routes, no page errors (`tools/playtest/pairboosts.cjs`); the wins are rare (1 in 221 and 1 in 17), so 0 or 1 is expected. 320 px: no sideways overflow.
- [x] Same Suit Boost: 102.1176% (closest pay, `tools/simulate-samesuit.mjs`, which now prints the boost). Browser check: 12 rounds on each route, no page errors (`tools/playtest/pairboosts.cjs` with `IDS=samesuit,samesuitboost`). 320 px: no sideways overflow.
- [x] Merge with main (UI lane's play-money and layout change): the Same Suit screen kept its shared mount, and the new notes dropped the trailing play-money sentence to match main. Sweep after the merge: 113 simulators, 103 pass, 0 fail, 10 with no exact figure, 0 error. `node tools/check-lane.mjs --quick`: all checks passed.
- [x] Both Black Boost: 101.9608% (closest pay, `tools/simulate-bothblack.mjs`, which now prints both). Browser check: 12 rounds on each route, no page errors (`tools/playtest/pairboosts.cjs`). 320 px: no sideways overflow.
- [x] Review: answered the win-banner question (REVIEW.md, under the item) with the facts: the overlay is full-page and blocks the next button for up to 3.8 s, with three options for the feel lane. The decision stays with the feel lane; the item stays unticked.
- [x] Over Fourteen, Lucky Seven Cards and Thirteen boosts: browser check 12 rounds on each of six routes, no page errors; 320 px: no sideways overflow. The worker restart interrupted the first run; the check was rerun in full.
- [x] Pair Parity, Twin or Suit and Same Colour Pair boosts: browser check 12 rounds on each of six routes, no page errors; 320 px: no sideways overflow. A first draft wrote 102.0793% for Pair Parity by hand; the simulator says 102.0950%, and the README, changelog and comments were corrected to the simulator's figure. A broad text replace also touched the Lone One and Over or Under files; those were restored from git before commit.
- [x] Odd Three and Flush Three boosts: browser check 12 rounds on each of four routes, no page errors; 320 px: no sideways overflow.
- [x] All Different Boost: browser check 12 rounds on each route, no page errors; wins 8 and 7 of 12. The first run showed zero wins because the pair check only pressed Deal and Play; it now presses Roll too (`tools/playtest/pairboosts.cjs`), so a zero from a dice game with a Roll button is not evidence of a bug. 320 px: no sideways overflow.
- [x] Rising Three Boost: browser check 12 rounds on each route, no page errors (wins 4 and 1, expected about 1.7 a route); 320 px: no sideways overflow. A hand figure of 102.0119% was wrong; the simulator's 102.0110% is in the README, changelog and comments.
- [x] Dice Duel Boost: browser check 12 rounds on each route, no page errors (wins 8 and 8); 320 px: no sideways overflow.
- [x] Six Count Boost: browser check 12 rounds on each route, no page errors (wins 7 and 2); 320 px: no sideways overflow.
- [x] Face Cards Boost: browser check 12 rounds on each route, no page errors (wins 2 and 1, expected about 1.6); 320 px: no sideways overflow. The first apply stopped at the track step and left partial edits; they were reverted from git before the full apply, so no partial state was committed.
- [x] Five Card Aces Boost: browser check 12 rounds on each route, no page errors (wins 1 and 2); 320 px: no sideways overflow.
- [x] Five Card Deal Boost: browser check 12 rounds on each route, no page errors (wins 3 and 1); 320 px: no sideways overflow.
- [x] Dragon Tiger Boost: browser check 12 rounds on each route, no page errors (wins 5 and 6). The first run threw 'PAY is not defined' on the base route, because the shared screen used PAY without importing it; the check caught it and the import is added. 320 px: no sideways overflow.
- [x] High-Low Boost: browser check 12 rounds on each route, no page errors (the Deal, then a call, flow in `tools/playtest/hilo.cjs`). 320 px: no sideways overflow.
- [x] Sweep after High-Low Boost (`node tools/simulate-all.mjs`): 113 simulators, 104 pass, 0 fail, 9 with no exact figure, 0 error. `node tools/check-lane.mjs --quick`: all checks passed.
- [x] Scratch Card Boost: browser check 12 rounds on each route (buy, then reveal all), no page errors (wins 3 and 3); 320 px: no sideways overflow. The first module-split attempt left the old tierFor behind; a parse check caught it and it is removed.
- [x] Plinko Boost: browser check 12 rounds on each route, no page errors (wins 4 and 12; the boost wins often, since eight of its nine bins pay more than 1×); 320 px: no sideways overflow.
- [x] Keno Boost: browser check 12 rounds on each route (quick pick, then play), no page errors (results 12 and 12; wins 1 and 0). The first playtest counted 'Drawing…' as a win (it contains 'win') and waited too short; both fixed. 320 px: no sideways overflow.
- [x] Mines Boost: browser check 12 rounds on each route (start, open two cells, cash out), no page errors; 320 px: no sideways overflow.
- [x] Crash Boost: 102.0000% at every cash-out point from 1.02× up (`tools/simulate-crash.mjs`, which now counts the game's own draws instead of sampling; the base reads 96.0000%). Browser check 12 rounds on each route, no page errors (`tools/playtest/crash.cjs`); 320 px: no sideways overflow; audit clean.
- [x] Three Card Poker Boost: 102.0958% with the suggested play and the ante bonus, pay 1.10 to 1 (`tools/simulate-tcp.mjs`, exact over all 407 million deals, which also checks the closest pay). Browser check 12 hands on each route, 6 played and 6 folded, no page errors (`tools/playtest/threecard-boost.cjs`); 320 px and audit clean.
- [x] Sic Bo Boost: Small and Big 102.0833%, single number 102.1296% (`tools/simulate-sicbo.mjs`, exact over the 216 outcomes). Browser check 12 fresh rolls on each route, no page errors (`tools/playtest/sicbo-boost.cjs`); 320 px and audit clean. The unlock-before-highlight fix is in the game (see the Done line).
- [x] Baccarat Boost: Player 101.8949%, Banker 102.1450%, Tie 102.0099%, each the closest two-decimal pay to 102% (`tools/simulate-baccarat.mjs`, exact over the endless-deck hands). Browser check 12 fresh hands on each route, all three bets, no page errors (`tools/playtest/baccarat-boost.cjs`); 320 px and audit clean.
- [x] Craps Boost: 102.0364% (`tools/simulate-craps.mjs`, exact over the 244/495 chance of winning). Browser check 12 fresh rounds on each route, no page errors (`tools/playtest/craps-boost.cjs`); 320 px and audit clean.
- [x] European Roulette Boost: 102.0000% straight-up and 102.1622% on even-money and dozen or column bets (`tools/simulate-roulette.mjs`, exact over the 37 numbers). Browser check 12 new results on each route, no page errors (`tools/playtest/roulette-boost.cjs`); 320 px and audit clean.
- [ ] Next section: Blackjack Boost. Read `js/games/blackjack.js` and any rules module beside it, and find the base return under the table's play rules. Choose one lever for the boost (the blackjack pay, the win pay or the dealer rule) and take the closest two-decimal pay to 102%. Write the exact check first, in `tools/simulate-blackjack.mjs` (or the existing blackjack simulator if there is one), then split the screen and add the boost. Bingo is free play and has no return to boost, so it stays out of the list.