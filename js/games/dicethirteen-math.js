// Dice Thirteen: roll three dice. A total of exactly 13 (twenty-one of the 216 rolls) pays 8.9:1 (the stake back too). Otherwise it
// loses. The return is 21/216 × 9.9 = 96.25%. Pure functions only, so tools/simulate-dicethirteen.mjs can enumerate all 216 rolls.
export const PAY = 8.9;
// Player-favoured variant: 9.49:1 profit, for 21/216 × 10.49 = 101.99%.
export const BOOST_PAY = 9.49;
export const TARGET = 13;

/** True when the three dice total exactly 13. */
export const totals13 = (a, b, c) => a + b + c === TARGET;

/** Units returned for a stake and a result. Whole cents for whole-dollar stakes. */
export const returnFor = (stake, won, pay = PAY) => (won ? Math.round(stake * (1 + pay)) : 0);
