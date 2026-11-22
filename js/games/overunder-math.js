// Over or Under Seven: roll two dice. Over wins on a total of 8 to 12, Under on 2 to 6. A total of 7 loses both bets.
// Over and Under each hit 15 of the 36 rolls. A win pays 1.3:1 (the stake comes back too), so the return is
// 15/36 × 2.3 = 95.83%. Pure functions only, so tools/simulate-overunder.mjs can enumerate all 36 rolls.

export const PAY = 1.3;
// Player-favoured: 1.45:1 pays 15/36 × 2.45 = 102.08%.
export const BOOST_PAY = 1.45;

/** True when the total wins the side ('over' or 'under'). Seven loses both. */
export const wins = (total, side) => (side === 'over' ? total >= 8 : total <= 6);

/** Units returned for a stake on a win (stake back plus profit). Whole cents for whole-dollar stakes. */
export const returnFor = (stake, total, side, pay = PAY) => (wins(total, side) ? Math.round(stake * (1 + pay)) : 0);
