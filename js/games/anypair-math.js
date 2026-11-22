// Any Pair: roll three dice. If at least two faces match (a pair or three of a kind: 96 of the 216 rolls), the bet pays 1.16:1 (the
// stake back too). All three different loses. The return is 96/216 × 2.16 = 96%. Pure functions only, so tools/simulate-anypair.mjs
// can enumerate all 216 rolls.
export const PAY = 1.16;

/** True when at least two of the three dice show the same face. */
export const anyPair = (a, b, c) => a === b || b === c || a === c;

/** Units returned for a stake and a result. Whole cents for whole-dollar stakes. */
export const returnFor = (stake, won) => (won ? Math.round(stake * (1 + PAY)) : 0);
