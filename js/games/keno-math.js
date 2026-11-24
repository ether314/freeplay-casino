// Keno: pick 10 of 80; 20 are drawn. The pay is a multiple of the stake by how many of your 10 picks come up (4 to 9), and the
// 10-match jackpot is solved so the return is 96% (checked in tools/simulate-keno.mjs with exact hypergeometric odds). The player-
// favoured table raises every prize so the return is 102%: 4 → 1.07, 5 → 3.17, 6 → 15.92, 7 → 106.25, 8 → 1062.47, 9 → 10625.01,
// jackpot 1216414.26, which gives 102.000001% (the simulator prints 102.0000%). Pure functions only.
export const PAY = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 1, 5: 3, 6: 15, 7: 100, 8: 1000, 9: 10000 };
export const JACKPOT = 1144860.51;
export const BOOST_PAY = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 1.07, 5: 3.17, 6: 15.92, 7: 106.25, 8: 1062.47, 9: 10625.01 };
export const BOOST_JACKPOT = 1216414.26;

/** Multiple of the stake paid for a number of matches, given a pay table and the jackpot for all 10. */
export const payMultiple = (matches, pay = PAY, jackpot = JACKPOT) => (matches === 10 ? jackpot : pay[matches] ?? 0);
