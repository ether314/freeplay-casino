// Three of a Color: three cards, all one color (red: hearts or diamonds; black: spades or clubs). It pays 3.08 to 1 on your
// stake, the stake back too. Return 96.0000%, exact over all 132,600 deals (tools/simulate-threecolor.mjs). Player-favored
// variant: 3.34 to 1, for 102.1176%, the closest two-decimal pay to 102%.
export const PAY = 3.08;
export const BOOST_PAY = 3.34;

/** Color of a card: 0 black (spades, clubs), 1 red (hearts, diamonds). */
export const colorOf = (card) => {
  const suit = Math.floor(card / 13);
  return suit === 1 || suit === 2 ? 1 : 0;
};

/** True when all three cards share a color. */
export const allSameColor = (a, b, c) => colorOf(a) === colorOf(b) && colorOf(b) === colorOf(c);

/** Stake back plus the pay when all three match; 0 otherwise. */
export function returnFor(stake, a, b, c, pay = PAY) {
  return allSameColor(a, b, c) ? Math.round(stake * (1 + pay)) : 0;
}
