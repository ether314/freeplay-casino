// Top Card: one card is dealt from a fresh deck. A value of 10 or more (ten, jack, queen, king; ace counts as 1) pays 2.12:1 (the
// stake back too). Otherwise it loses. Sixteen of the 52 cards qualify, so the return is 16/52 × 3.12 = 96%. Pure functions only,
// so tools/simulate-topcard.mjs can check every card.
import { valueOf } from './thirteen-math.js';

export const PAY = 2.12;
// Player-favoured variant: 2.32:1 profit, for a 102.00% return, exact.
export const BOOST_PAY = 2.32;

/** True when the card's value is 10 or more. */
export const isTop = (card) => valueOf(card) >= 10;

/** Units returned for a stake and a result. Whole cents for whole-dollar stakes. */
export const returnFor = (stake, won, pay = PAY) => (won ? Math.round(stake * (1 + pay)) : 0);
