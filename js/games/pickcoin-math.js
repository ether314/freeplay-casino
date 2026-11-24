// Pick a Coin: three coins, one hides a win. You choose one; the winning coin is placed at random when you deal, so every choice is equally
// likely. A win pays 1.88:1 (the stake back too). One of the three wins, so the return is 1/3 × 2.88 = 96%. Pure functions only, so
// tools/simulate-pickcoin.mjs can check every choice.
export const BOOST_PAY = 2.06; // 1.02 × 3 − 1, so the boost returns 102.0000% exactly
export const PAY = 1.88;
export const COINS = 3;

/** Units returned for a stake and a result. Whole cents for whole-dollar stakes. */
export const returnFor = (stake, won, pay = PAY) => (won ? Math.round(stake * (1 + pay)) : 0);
