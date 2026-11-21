// Over Fourteen: two cards are dealt from a fresh deck. Their values (ace 1, two to ten face value, jack 11, queen 12, king 13) add
// up; 15 or more wins. The payout is set from the exact odds so the return is 96%. Pure functions only, so
// tools/simulate-over14.mjs can enumerate every ordered pair.
import { valueOf } from './thirteen-math.js';

export const PAY = 1.08;

/** True when the two values add up to 15 or more. */
export const isOver14 = (a, b) => valueOf(a) + valueOf(b) >= 15;

/** Units returned for a stake and a result. Whole cents for whole-dollar stakes. */
export const returnFor = (stake, won) => (won ? Math.round(stake * (1 + PAY)) : 0);
