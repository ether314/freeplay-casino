// Chuck-a-luck: pure rules, with no DOM, so the screen and tools/simulate-chuck.mjs share one set of pays. Three dice are rolled
// and each die that shows your number is a match. One match pays 1 to 1, two matches 2 to 1, three matches 11.36 to 1 (96%).
// The boost pays two matches 2.88\u00a0to\u00a01 and three matches 11.12 to 1: the return is exactly 102% (tools/simulate-chuck.mjs).

/** Profit multiple by the number of matches (the stake comes back on a win as well). */
export const PROFIT = { 1: 1, 2: 2, 3: 11.36 };
/** The boost: two matches 2.88\u00a0to\u00a01 and three matches 11.12 to 1 (the one-match pay is unchanged). */
export const BOOST_PROFIT = { 1: 1, 2: 2.88, 3: 11.12 };

/** Units returned on a win: the stake plus the profit. Whole cents for whole-token stakes. */
export const returnFor = (stake, matches, profit = PROFIT) => (matches === 0 ? 0 : Math.round(stake * (profit[matches] + 1)));
