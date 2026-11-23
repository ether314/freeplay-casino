// High Total: roll three dice. A total of 15 or more pays 9.37:1 (the stake comes back too); anything less loses. Twenty of the
// 216 rolls total 15 or more, so the return is 20/216 × 10.37 = 96.02%. Pure functions only, so tools/simulate-hightotal.mjs can
// enumerate all 216 rolls.
export const PAY = 9.37;
// Player-favoured variant: 10.02:1 profit, for a 102.00% return, exact.
export const BOOST_PAY = 10.02;
export const THRESHOLD = 15;

/** Total of three dice. */
export const totalOf = (a, b, c) => a + b + c;

/** Units returned for a stake and a result. Whole cents for whole-dollar stakes. */
export const returnFor = (stake, won, pay = PAY) => (won ? Math.round(stake * (1 + pay)) : 0);
