// Hot and Cold: a number from 1 to 9 is hidden (9 equally likely numbers). The player picks any number. An exact pick is a hit; a pick one away is hot; two or three away is warm; four or more away is cold.
// The pay depends on the number picked, and is set per number so that EVERY number returns 96.0000%: the edge numbers 1 and 9 have 1 exact, 1 hot, 2 warm and 5 cold places and pay 6.14x / 1.60x / 0.20x /
// 0.10x; 2 and 8 have 1, 2, 2 and 4 (5.84x / 1.00x / 0.20x / 0.10x); 3 and 7 have 1, 2, 3 and 3 (5.44x / 1.00x / 0.30x / 0.10x); 4 and 6 have 1, 2, 4 and 2 (4.64x / 1.00x / 0.40x / 0.20x); 5 has the same
// counts (4.24x / 1.00x / 0.50x / 0.20x). Pays are multiples of the stake (stake back inside), exact over all nine hidden numbers for each pick (tools/simulate-hotcold.mjs). Pure functions only.
export const COUNT = 9;
export const PLACES = 9;
/** Number classes by how far the pick is from the nearer end: 0 for the numbers 1 and 9, up to 4 for the number 5. */
export const CLASSES = [0, 1, 2, 3, 4];
export const BANDS = ['Exact', 'Hot', 'Warm', 'Cold'];
/** Pay (exact, hot, warm, cold) by class. Each sums, with the place counts, to 8.64 = 0.96 x 9. */
export const PAYS = [[6.14, 1.6, 0.2, 0.1], [5.84, 1, 0.2, 0.1], [5.44, 1, 0.3, 0.1], [4.64, 1, 0.4, 0.2], [4.24, 1, 0.5, 0.2]];
/** Boost, 102%: every class sums to 9.18 = 1.02 x 9 (0.54 more on the exact pick). */
export const BOOST_PAYS = [[6.68, 1.6, 0.2, 0.1], [6.38, 1, 0.2, 0.1], [5.98, 1, 0.3, 0.1], [5.18, 1, 0.4, 0.2], [4.78, 1, 0.5, 0.2]];
/** The class of a pick (an index 0 to 8 for the number 1 to 9). */
export const classOf = (pick) => Math.min(pick, 8 - pick);
/** The band of a pick against the hidden number (both indexes 0 to 8): 0 exact, 1 hot, 2 warm, 3 cold. */
export const bandOf = (pick, hidden) => { const d = Math.abs(pick - hidden); return d === 0 ? 0 : d === 1 ? 1 : d <= 3 ? 2 : 3; };
/** Units returned for a stake, the hidden number's index and the pick's index. */
export const returnFor = (stake, hidden, pick, pays = PAYS) => Math.round(stake * pays[classOf(pick)][bandOf(pick, hidden)]);
