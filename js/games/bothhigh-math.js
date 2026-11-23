// Both High: two cards are dealt from a fresh deck. If both have a value of 10 or more (ten, jack, queen, king; ace is 1) the bet pays 9.6:1
// (the stake back too). Otherwise the stake is lost. Sixteen cards qualify, so 240 of the 2,652 ordered pairs win. Pure functions only, so
// tools/simulate-bothhigh.mjs can enumerate every ordered pair.
import { isTop } from './topcard-math.js';

export const PAY = 9.6;
// Player-favoured variant: 10.27:1 profit, for a 102.00% return, exact.
export const BOOST_PAY = 10.27;

/** True when both cards have a value of 10 or more. */
export const bothHigh = (a, b) => isTop(a) && isTop(b);

/** Units returned for a stake and a result. Whole cents for whole-dollar stakes. */
export const returnFor = (stake, won, pay = PAY) => (won ? Math.round(stake * (1 + pay)) : 0);
