// Card Run: deal three different cards from a 52-card deck. Three consecutive ranks, any suits, win (704 of the 22,100
// hands: 11 rank windows, two-three-four up to Q-K-A, each with 4 × 4 × 4 suit choices). Ace is high and does not wrap.
// Pays 29.14:1 (the stake back too). Anything else loses. The return is 96.0116% exact.
// Cards are numbered 0..51: rank = card % 13 (0 = two … 12 = ace), suit = floor(card / 13). Pure functions only, so
// tools/simulate-cardrun.mjs can enumerate all 22,100 hands.
export const PAY = 29.14;
// Player-favoured variant: a run pays 31.02:1, for a return of 102.00% to within 0.001%.
export const BOOST_PAY = 31.02;
export const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
export const SUITS = ['♠', '♥', '♦', '♣'];

export const rankOf = (card) => card % 13;
export const suitOf = (card) => Math.floor(card / 13);

/** True when the three cards have three consecutive ranks (no wrap). Suits do not matter. */
export const isRun = (a, b, c) => {
  const [x, y, z] = [rankOf(a), rankOf(b), rankOf(c)].sort((p, q) => p - q);
  return y === x + 1 && z === y + 1;
};

/** Units returned for a stake and a result. Whole cents for whole-dollar stakes. */
export const returnFor = (stake, won, pay = PAY) => (won ? Math.round(stake * (1 + pay)) : 0);
