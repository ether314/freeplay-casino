// Nim Heaps: three heaps of sticks, each with 1 to 7 sticks drawn on its own (7^3 = 343 equally likely positions). In the game of Nim two players take turns removing
// any number of sticks (at least one) from a single heap, and whoever takes the last stick wins. The game plays the winning move for you, if there is one: a move that
// leaves a position the other player cannot win from. Such a move exists exactly when the heap sizes, written in binary, do not add up to zero without carrying (their
// XOR, the nim-sum, is not 0); a position with nim-sum 0 is lost for the player to move. When there are winning moves, the game takes the one that removes the fewest
// sticks, and the number of sticks it takes, 1 to 7, pays: the more sticks the smallest winning move has to take, the rarer and the better it pays. A lost position
// pays a little. The pay is a multiple of the stake (stake back inside it). Positions by band (lost, then 1 to 7 sticks taken): 42, 82, 67, 52, 43, 28, 19, 10.
// Exact over all 343 positions (tools/simulate-nimheaps.mjs). Pure functions only, so the simulator runs the same code as the game.
export const HEAPS = 3;
export const MAX_STICKS = 7;
export const POSITIONS = 343;

/** The bands: 0 is a lost position (nim-sum 0), 1 to 7 the number of sticks the smallest winning move takes. */
export const BAND_LABELS = ['Lost position (no winning move)', 'Smallest winning move takes 1', 'takes 2', 'takes 3', 'takes 4', 'takes 5', 'takes 6', 'takes 7'];
export const COUNTS = [42, 82, 67, 52, 43, 28, 19, 10];
/** Pay (a multiple of the stake) by band. 96.0000%: 42 x 0.2 + 82 x 0.3 + 67 x 0.4 + 52 x 0.5 + 43 x 0.7 + 28 x 1 + 19 x 3.02 + 10 x 12.8 = 329.28 = 0.96 x 343. */
export const PAYS = [0.2, 0.3, 0.4, 0.5, 0.7, 1, 3.02, 12.8];
/** The Boost: 6 and 7 sticks pay 3.04 and 14.82, for a 102.0000% return (19 x 0.02 + 10 x 2.02 = 20.58 more). */
export const BOOST_PAYS = [0.2, 0.3, 0.4, 0.5, 0.7, 1, 3.04, 14.82];
/** The Wild table: the same 96% return, but a lost position and a smallest winning move of 1, 2 or 3 sticks (243 positions in 343) pay nothing. */
export const WILD_PAYS = [0, 0, 0, 0, 1, 2, 3.02, 17.29];
/** The Boost's Wild table: the same +0.02 and +2.02 on 6 and 7 sticks, for an exact 102.0000%. */
export const BOOST_WILD_PAYS = [0, 0, 0, 0, 1, 2, 3.04, 19.31];

/** The nim-sum of a position (an array of three heap sizes). */
export const nimSum = (heaps) => heaps.reduce((a, b) => a ^ b, 0);

/** Every winning move of a position, each { heap, take }, by the nim-sum rule: heap i can be cut to size heap ^ nimSum when that is smaller. */
export function winningMoves(heaps) {
  const s = nimSum(heaps);
  if (s === 0) return [];
  const out = [];
  heaps.forEach((x, heap) => { if ((x ^ s) < x) out.push({ heap, take: x - (x ^ s) }); });
  return out;
}

/** The move the game plays: the winning move that takes the fewest sticks (the first heap on a tie), or null for a lost position. */
export function bestMove(heaps) {
  const w = winningMoves(heaps);
  if (!w.length) return null;
  return w.reduce((a, b) => (b.take < a.take ? b : a));
}

/** The pay band: 0 for a lost position, otherwise the sticks the best move takes. */
export const bandOf = (heaps) => { const m = bestMove(heaps); return m ? m.take : 0; };

/** Units returned for a stake in units (whole ₿) and a position. Whole cents for whole-₿ stakes. */
export const returnFor = (stake, heaps, pays = PAYS) => Math.round(stake * pays[bandOf(heaps)]);

/** Every position, as arrays of three heap sizes. */
export function* allPositions() {
  for (let a = 1; a <= MAX_STICKS; a++) for (let b = 1; b <= MAX_STICKS; b++) for (let c = 1; c <= MAX_STICKS; c++) yield [a, b, c];
}
