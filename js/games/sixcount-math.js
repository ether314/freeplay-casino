// Six Count: roll four dice and pay by how many show a six. One six pays 0.2:1, two 1.62:1, three 9:1, four 50:1 (the stake
// comes back on a win as well). No sixes loses. Exact odds: the number of sixes is binomial(4, 1/6).
// Pure functions only, so tools/simulate-sixcount.mjs can enumerate all 1,296 rolls.
export const BOOST_PAY = { 0: 0, 1: 0.28, 2: 1.77, 3: 9.61, 4: 53.22 };
// Player-favoured variant: the base pays scaled by one factor (1.0626 on each 1 + pay), rounded to pennies. This table is the one
// closest to 102% within 0.03 of that scale, and it is exact: (500 × 1.28 + 150 × 2.77 + 20 × 10.61 + 1 × 54.22) / 1,296 = 1.02.
export const PAY = { 0: 0, 1: 0.2, 2: 1.62, 3: 9, 4: 50 };

/** Number of dice showing a six. */
export const sixes = (faces) => faces.filter((f) => f === 6).length;

/** Units returned for a stake and a count of sixes. Whole cents for whole-dollar stakes. */
export const returnFor = (stake, k, table = PAY) => (k === 0 ? 0 : Math.round(stake * (1 + table[k])));
