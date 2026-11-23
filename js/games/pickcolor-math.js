// Pick a Color: choose red or black, then draw two cards from a fresh deck. If both cards are your color (650 of the
// 2,652 ordered pairs, about 1 in 4) it pays 2.92:1 (the stake back too). Anything else loses. The return is
// 650/2652 × 3.92 = 96.0784%, the closest two-decimal pay to 96%. Player-favored variant: 3.16:1, for 650/2652 × 4.16
// = 101.9608%, the closest two-decimal pay to 102%.
// Cards are numbered 0..51: suit = floor(card / 13) (0 spades, 1 hearts, 2 diamonds, 3 clubs). Pure functions only.
export const PAY = 2.92;
export const BOOST_PAY = 3.16;

/** Color of a card: 0 black (spades, clubs), 1 red (hearts, diamonds). */
export const colorOf = (card) => {
  const suit = Math.floor(card / 13);
  return suit === 1 || suit === 2 ? 1 : 0;
};

/** True when both cards are the chosen color. */
export const bothColor = (color, a, b) => colorOf(a) === color && colorOf(b) === color;

/** Stake back plus the pay, in whole units; 0 when the round is lost. */
export const returnFor = (stake, won, pay = PAY) => (won ? Math.round(stake * (1 + pay)) : 0);
