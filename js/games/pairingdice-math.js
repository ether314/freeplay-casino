// Pairing Dice: six dice are rolled (6^6 = 46,656 equally likely rolls). Dice that show the same face pair up, two at a time: a face on 2 or 3 dice makes one pair, on 4 or 5 dice two pairs, on 6 dice three
// pairs. The number of pairs, 0 to 3, pays: 720 / 18,000 / 25,680 / 2,256 rolls. Pays are multiples of the stake (stake back inside), exact over all rolls (tools/simulate-pairingdice.mjs).
export const DICE = 6;
export const ROLLS = 46656;
/** The bands, in the order of COUNTS and the pay tables: pairs 0..3. */
export const HANDS = ['No pairs', 'One pair', 'Two pairs', 'Three pairs'];
/** Rolls by number of pairs, counted in tools/simulate-pairingdice.mjs. */
export const COUNTS = [720, 18000, 25680, 2256];
/** 96.0000%: 720 x 3 + 18,000 x 0.4 + 25,680 x 0.9 + 2,256 x 5.46 = 44,789.76 = 0.96 x 46,656. */
export const PAYS = [3, 0.4, 0.9, 5.46];
/** 102.0000%: 0.01 more with no pairs, 0.02 more on two pairs and 1.01 more on three (7.2 + 513.6 + 2,278.56 = 2,799.36 more). */
export const BOOST_PAYS = [3.01, 0.4, 0.92, 6.47];
/** Wild, 96.0000%: one pair (18,000 rolls in 46,656) pays nothing. */
export const WILD_PAYS = [3, 0, 1.4, 2.96];
/** Boost Wild, 102.0000%: the same increments. */
export const BOOST_WILD_PAYS = [3.01, 0, 1.42, 3.97];

const faceCounts = (dice) => { const n = new Array(7).fill(0); for (const d of dice) n[d]++; return n; };
/** The number of pairs in a roll (array of 6 faces). */
export const pairsOf = (dice) => faceCounts(dice).reduce((s, c) => s + Math.floor(c / 2), 0);
export const handOf = (dice) => pairsOf(dice);
/** Dice to light: every die whose face shows on at least two dice (none with no pairs). */
export const scoringAt = (dice) => { const n = faceCounts(dice); return dice.map((d, i) => (n[d] >= 2 ? i : -1)).filter((i) => i >= 0); };
export const rollOf = (n) => Array.from({ length: DICE }, (_, i) => (Math.floor(n / 6 ** i) % 6) + 1);
export const returnFor = (stake, n, pays = PAYS) => Math.round(stake * pays[handOf(rollOf(n))]);
