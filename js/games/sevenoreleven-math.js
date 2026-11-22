// Seven or Eleven: roll two dice. A total of 7 (six rolls) or 11 (two rolls) pays 3.32:1 (the stake back too). Otherwise it loses.
// Eight of the 36 rolls win, so the return is 8/36 × 4.32 = 96%. Pure functions only, so tools/simulate-sevenoreleven.mjs can enumerate
// all 36 rolls.
export const PAY = 3.32;

/** True when the total is 7 or 11. */
export const sevenOrEleven = (a, b) => a + b === 7 || a + b === 11;

/** Units returned for a stake and a result. Whole cents for whole-dollar stakes. */
export const returnFor = (stake, won) => (won ? Math.round(stake * (1 + PAY)) : 0);
