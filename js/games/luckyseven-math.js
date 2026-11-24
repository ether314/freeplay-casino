// Lucky Seven Cards: two cards are dealt from a fresh deck. Their values (ace 1, two to ten face value, jack 11, queen 12, king 13)
// add up to exactly 7 and win; the payout is set from the exact odds so the return is 96%. Pure functions only, so
// tools/simulate-luckyseven.mjs can enumerate every ordered pair.
import { valueOf } from './thirteen-math.js';

export const BOOST_PAY = 27.18;
// Player-favoured variant: 27.18 is the closest two-decimal pay to 102% (1.02 × 2652 ÷ 96 − 1 = 27.1775), so the return is 102.0090%.
export const PAY = 25.52;

/** True when the two values total exactly 7. */
export const isSeven = (a, b) => valueOf(a) + valueOf(b) === 7;

/** Units returned for a stake and a result. Whole cents for whole-dollar stakes. */
export const returnFor = (stake, won, pay = PAY) => (won ? Math.round(stake * (1 + pay)) : 0);
