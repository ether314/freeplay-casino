// Sic Bo, Big or Small: three dice. Big is a total of 11 to 17, Small a total of 4 to 10. A triple (all three dice alike)
// loses both bets. Pure functions only, so tools/simulate-sicbo.mjs can enumerate all 216 rolls.

export const PROFIT = 1; // a win pays 1:1; the stake comes back as well

export const isTriple = (d) => d[0] === d[1] && d[1] === d[2];
export const total = (d) => d[0] + d[1] + d[2];

/** True when the roll wins the side: 'big' or 'small'. Triples lose both. */
export function wins(dice, side) {
  if (isTriple(dice)) return false;
  return side === 'big' ? total(dice) >= 11 : total(dice) <= 10;
}

/** Units returned on a win for a whole-cent stake: the stake plus the 1:1 profit. */
export const returnFor = (stake, won) => (won ? stake * (PROFIT + 1) : 0);
