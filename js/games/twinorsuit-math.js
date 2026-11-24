// Twin or Suit: two cards are dealt from a fresh deck. They win if they share a rank or share a suit (not both; two different cards
// cannot share both). Pays 2.26:1 (the stake back too); otherwise the stake is lost. Pure functions only, so
// tools/simulate-twinorsuit.mjs can enumerate every ordered pair.
export const BOOST_PAY = 2.47;
// Player-favoured variant: 2.47 is the closest two-decimal pay to 102% (1.02 × 2652 ÷ 780 − 1 = 2.468), so the return is 102.0588%.
export const PAY = 2.26;

/** True when the two cards share a rank or a suit. */
export const twinOrSuit = (a, b) => a % 13 === b % 13 || Math.floor(a / 13) === Math.floor(b / 13);

/** Units returned for a stake and a result. Whole cents for whole-dollar stakes. */
export const returnFor = (stake, won, pay = PAY) => (won ? Math.round(stake * (1 + pay)) : 0);
