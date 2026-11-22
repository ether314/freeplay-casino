// Odd Three: three cards are dealt from a fresh deck. The values (ace 1, two to ten face value, jack 11, queen 12, king 13) add
// up; an odd total wins. The payout is set from the exact odds, so the return is 96%. Pure functions only, so
// tools/simulate-oddthree.mjs can enumerate every three-card hand.
import { valueOf } from './thirteen-math.js';

export const PAY = 0.93;

/** True when the three values add up to an odd number. */
export const isOdd = (a, b, c) => (valueOf(a) + valueOf(b) + valueOf(c)) % 2 === 1;

/** Units returned for a stake and a result. Whole cents for whole-dollar stakes. */
export const returnFor = (stake, won) => (won ? Math.round(stake * (1 + PAY)) : 0);
