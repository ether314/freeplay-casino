// Pick Three of Ten: choose three numbers from 1 to 10. Three numbers are then drawn without replacement. Two of your numbers
// among the drawn three pay 4:1; all three pay 9.2:1 (the stake comes back on a win). One match or none loses.
// Exact odds: C(3,2)·C(7,1)/C(10,3) = 21/120 for two matches, 1/120 for three, so the return is (21×5 + 1×10.2)/120 = 96%.
// Pure functions only, so tools/simulate-pickthree.mjs can enumerate every pick against every draw.
export const PAY = { 0: 0, 1: 0, 2: 4, 3: 9.2 };

/** Number of your picks that appear among the drawn numbers. */
export const matches = (picks, drawn) => picks.filter((n) => drawn.includes(n)).length;

/** Units returned for a stake and a match count. Whole cents for whole-dollar stakes. */
export const returnFor = (stake, k) => (PAY[k] > 0 ? Math.round(stake * (1 + PAY[k])) : 0);
