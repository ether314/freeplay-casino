// Pair Parity: two cards are dealt from a fresh deck. Their values (ace 1, two to ten face value, jack 11, queen 12, king 13) are
// both odd or both even: that wins and pays 0.95:1 (the stake back too). Otherwise it loses. Pure functions only, so
// tools/simulate-pairparity.mjs can enumerate every ordered pair.
import { valueOf } from './thirteen-math.js';

export const BOOST_PAY = 1.07;
// Player-favoured variant: 1.07 is the closest two-decimal pay to 102% (1.02 × 2652 ÷ 1308 − 1 = 1.0679), so the return is 102.0950%.
export const PAY = 0.95;

/** True when the two values share parity (both odd or both even). */
export const sameParity = (a, b) => (valueOf(a) % 2) === (valueOf(b) % 2);

/** Units returned for a stake and a result. Whole cents for whole-dollar stakes. */
export const returnFor = (stake, won, pay = PAY) => (won ? Math.round(stake * (1 + pay)) : 0);
