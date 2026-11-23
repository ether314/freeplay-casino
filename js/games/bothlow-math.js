// Both Low: two cards are dealt from a fresh deck. If both have a value of 5 or less (ace is 1; two to five at face value) the bet pays
// 5.7:1 (the stake back too). Otherwise the stake is lost. Twenty cards qualify, so 380 of the 2,652 ordered pairs win. Pure functions only,
// so tools/simulate-bothlow.mjs can enumerate every ordered pair.
import { valueOf } from './thirteen-math.js';

export const PAY = 5.7;
// Player-favoured variant: 6.12:1 profit, for a 102.00% return, exact.
export const BOOST_PAY = 6.12;

/** True for a value of 5 or less. */
export const isLow = (card) => valueOf(card) <= 5;

/** True when both cards are low. */
export const bothLow = (a, b) => isLow(a) && isLow(b);

/** Units returned for a stake and a result. Whole cents for whole-dollar stakes. */
export const returnFor = (stake, won, pay = PAY) => (won ? Math.round(stake * (1 + pay)) : 0);
