// Ladder: climb up to five rungs. Each rung holds on with a 4-in-5 chance (0.8). Cash out after any rung to keep its
// multiplier; a failed rung loses the stake. The multiplier after k rungs is 0.96 ÷ 0.8^k, so cashing out at any rung
// returns 96% on average (before cent rounding). Pure functions only, so tools/simulate-ladder.mjs can check each rung.
export const RUNGS = 5;
export const P_HOLD = 0.8;
export const TARGET = 0.96;

/** Multiplier to cash out after k rungs (k = 1 to 5) for a target return. */
export const multiplierAt = (k, target = TARGET, p = P_HOLD) => target / p ** k;

/** Units returned for a stake cashed out after k rungs, rounded to the nearest whole cent. The epsilon stops 0.96 / 0.64 (1.4999… in floats) from losing a cent. */
export const returnFor = (stake, k, target = TARGET, p = P_HOLD) => Math.round(stake * multiplierAt(k, target, p) + 1e-9);

// Player-favoured: a 102% target. Each rung's multiplier is 1.02 ÷ 0.8^k, so cashing out at any rung returns about 102%.
export const BOOST_TARGET = 1.02;
