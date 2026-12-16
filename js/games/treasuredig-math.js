// Treasure Dig: a treasure is buried in one of the nine squares of a 3 by 3 field (9 equally likely places). The player chooses a square to dig. A dig on the treasure is a hit; a dig one square away in any
// direction (touching, diagonals too) is near; two squares away is far. The pay depends on the square dug, and is set per square so that EVERY square returns 96.0000%: a corner square has 1 hit, 3 near and
// 5 far places (pays 4.64x, 1.00x, 0.20x), an edge square 1, 5 and 3 (3.44x, 0.80x, 0.40x) and the center 1, 8 and 0 (2.24x, 0.80x). Pays are multiples of the stake (stake back inside), exact over all nine
// places for each square (tools/simulate-treasuredig.mjs). Pure functions only.
export const SIZE = 3;
export const PLACES = 9;
export const CLASSES = ['corner', 'edge', 'center'];
/** Pay (hit, near, far) by square class. Each sums to 8.64 = 0.96 x 9. */
export const PAYS = { corner: [4.64, 1, 0.2], edge: [3.44, 0.8, 0.4], center: [2.24, 0.8, 0] };
/** Boost, 102%: every class sums to 9.18 = 1.02 x 9 (0.54 more on the hit). */
export const BOOST_PAYS = { corner: [5.18, 1, 0.2], edge: [3.98, 0.8, 0.4], center: [2.78, 0.8, 0] };
export const DISTANCES = ['Hit', 'Near', 'Far'];
export const classOf = (cell) => { const r = Math.floor(cell / SIZE), c = cell % SIZE; return r === 1 && c === 1 ? 'center' : r === 1 || c === 1 ? 'edge' : 'corner'; };
/** The distance of a dig from the treasure: 0 hit, 1 near (touching, diagonals included), 2 far. */
export const distanceOf = (cell, treasure) => Math.max(Math.abs(Math.floor(cell / SIZE) - Math.floor(treasure / SIZE)), Math.abs((cell % SIZE) - (treasure % SIZE)));
/** Units returned for a stake, the treasure's place (0 to 8) and the square dug. */
export const returnFor = (stake, treasure, cell, pays = PAYS) => Math.round(stake * pays[classOf(cell)][distanceOf(cell, treasure)]);
