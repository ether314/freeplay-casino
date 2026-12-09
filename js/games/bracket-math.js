// Bracket: eight teams, seeded 1 (strongest) to 8, are drawn into the eight slots of a knockout bracket at random (all 8! orders equally likely).
// Slots 1-2, 3-4, 5-6 and 7-8 play each other in round 1; the winners of slots 1-4 and of slots 5-8 meet in round 2, and the two halves meet in the final, round 3.
// The two strongest teams, seeds 1 and 2, can only meet in one round: round 1 if they share a first-round pair (1 in 7), round 2 if they share a half but not a pair
// (2 in 7), the final if they are in opposite halves (4 in 7). The earlier they meet, the more it pays, as a multiple of the stake (stake back inside it).
// Exact over all 8 x 7 = 56 position pairs of seeds 1 and 2, and cross-checked over all 40,320 orders (tools/simulate-bracket.mjs). Pure functions only.
export const SLOTS = 8;
export const ROUNDS = 3;

/** Pay (a multiple of the stake) by the round in which seeds 1 and 2 would meet (1, 2 or 3). */
export const PAYS = { 1: 3.12, 2: 1, 3: 0.4 };
/** The Boost: a round-1 meeting pays 3.54, for a 102% return. */
export const BOOST_PAYS = { 1: 3.54, 2: 1, 3: 0.4 };
/** The Wild table: the same 96% return, but a meeting in the final (32 of the 56 slot pairs) pays nothing and the money moves to rounds 1 and 2.
 * 8 x 3.72 + 16 x 1.5 = 53.76 = 0.96 x 56, exact (tools/simulate-bracket.mjs). */
export const WILD_PAYS = { 1: 3.72, 2: 1.5, 3: 0 };
/** The Boost's Wild table: the same +0.42 on a round-1 meeting as the Calm Boost, so 4.14 for an exact 102.0000%. */
export const BOOST_WILD_PAYS = { 1: 4.14, 2: 1.5, 3: 0 };

/** The round (1 to 3) in which the teams in slots a and b (0 to 7, a different from b) would meet. */
export function meetRound(a, b) {
  if (a >> 1 === b >> 1) return 1;
  if (a >> 2 === b >> 2) return 2;
  return 3;
}

/** The round in which seeds 1 and 2 meet, for a draw: `order[slot]` is the seed (1 to 8) placed in that slot. */
export function strongestMeet(order) {
  return meetRound(order.indexOf(1), order.indexOf(2));
}

/** Units returned for a stake in units (whole ₿) and a draw. Whole cents for whole-₿ stakes. */
export const returnFor = (stake, order, pays = PAYS) => Math.round(stake * pays[strongestMeet(order)]);
