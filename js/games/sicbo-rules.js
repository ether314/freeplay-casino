// Sic Bo: three dice, a few bets. Pure rules with no DOM, shared by the table and tools/simulate-sicbo.mjs.
//
//  - Small: the total is 4 to 10. Big: the total is 11 to 17. Both pay 1 to 1, and both lose on any triple (all three dice
//    alike; the house takes them).
//  - Single number n (1 to 6): pays 1 to 1 for each die showing n, so one match pays 1:1, two 2:1, three 3:1. No match loses.
//
// The return on a bet is the multiplier times the stake, counting the stake itself (see multiplier()).

export const BETS = ['small', 'big', 1, 2, 3, 4, 5, 6];
export const isTriple = (dice) => dice[0] === dice[1] && dice[1] === dice[2];

/** The multiplier the stake returns: 0 for a loss, 2 for a 1:1 win (stake back plus the same again), and so on. */
export function multiplier(bet, dice) {
  if (bet === 'small' || bet === 'big') {
    if (isTriple(dice)) return 0;
    const total = dice[0] + dice[1] + dice[2];
    const hit = bet === 'small' ? total >= 4 && total <= 10 : total >= 11 && total <= 17;
    return hit ? 2 : 0;
  }
  const matches = dice.filter((d) => d === bet).length;
  return matches === 0 ? 0 : matches + 1;
}

/** Describes a roll for the table: the total, whether it is a triple, and the dice in order. */
export function describeRoll(dice) {
  const total = dice[0] + dice[1] + dice[2];
  return { total, triple: isTriple(dice), size: total >= 11 ? 'big' : 'small' };
}
