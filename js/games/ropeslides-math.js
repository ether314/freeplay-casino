// Ropes and Slides: a token starts on square 0 of a track of squares 0 to 12 and moves by two dice rolled one after the other (6^2 = 36 equally likely rolls). A move stops at square 12 at most. Squares 3 and 5
// are the foot of a rope that lifts the token to 8 and 10; squares 7 and 11 are the top of a slide that drops it to 2 and 4. Where the token ends after the second roll pays: square 2 (5 rolls), 4 (5), 6 (3), 8 (5),
// 9 (3), 10 (6) or 12 (9). Pays are multiples of the stake (stake back inside), exact over all rolls (tools/simulate-ropeslides.mjs). Pure functions only.
export const DICE = 2;
export const ROLLS = 36;
export const END = 12;
/** Ropes (foot to top) and slides (top to foot). */
export const JUMPS = { 3: 8, 5: 10, 7: 2, 11: 4 };
/** The final squares that can happen, in the order of COUNTS and the pay tables. */
export const SQUARES = [2, 4, 6, 8, 9, 10, 12];
export const HANDS = SQUARES.map((s) => `Square ${s}`);
/** Rolls by final square, counted in tools/simulate-ropeslides.mjs. */
export const COUNTS = [5, 5, 3, 5, 3, 6, 9];
/** 96.0000%: 5 x 0.3 + 5 x 0.4 + 3 x 0.6 + 5 x 0.8 + 3 x 1 + 6 x 1.4 + 9 x 1.54 = 34.56 = 0.96 x 36. */
export const PAYS = [0.3, 0.4, 0.6, 0.8, 1, 1.4, 1.54];
/** 102.0000%: 0.24 more on square 12 (9 x 0.24 = 2.16 more). */
export const BOOST_PAYS = [0.3, 0.4, 0.6, 0.8, 1, 1.4, 1.78];
/** Wild, 96.0000%: squares 2 and 4 (10 rolls in 36) pay nothing. */
export const WILD_PAYS = [0, 0, 0.6, 0.9, 1.1, 1.4, 1.84];
/** Boost Wild, 102.0000%: 0.24 more on square 12. */
export const BOOST_WILD_PAYS = [0, 0, 0.6, 0.9, 1.1, 1.4, 2.08];

/** One move: the square after adding a die from a square (capped at 12), then any rope or slide. Returns { to, landed } (landed is the square before the jump). */
export function move(from, die) {
  const landed = Math.min(END, from + die);
  return { landed, to: JUMPS[landed] !== undefined ? JUMPS[landed] : landed };
}
/** The squares visited for a roll [a, b]: start 0, then after each move (the landed square and where a jump leads). */
export function route(dice) {
  const first = move(0, dice[0]);
  const second = move(first.to, dice[1]);
  return { first, second };
}
export const finalOf = (dice) => route(dice).second.to;
export const handOf = (dice) => SQUARES.indexOf(finalOf(dice));
/** Dice to light: both. */
export const scoringAt = () => [0, 1];
export const rollOf = (n) => Array.from({ length: DICE }, (_, i) => (Math.floor(n / 6 ** i) % 6) + 1);
export const returnFor = (stake, n, pays = PAYS) => Math.round(stake * pays[handOf(rollOf(n))]);
