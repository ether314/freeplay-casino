// Pick a Rank: choose one rank (two to ace), then draw two cards from a fresh deck. If both cards are your rank (6 of the
// 1,326 pairs, 1 in 221) it pays 211.16:1 (the stake back too). Anything else loses. The return is 6/1326 × 212.16 = 96.00%,
// exact. Player-favoured variant: 224.42:1, for 6/1326 × 225.42 = 102.00% exactly.
// Cards are numbered 0..51: rank = card % 13 (0 = two … 12 = ace). Pure functions only.
export const PAY = 211.16;
export const BOOST_PAY = 224.42;

/** Rank of a card (0 = two … 12 = ace). */
export const rankOf = (card) => card % 13;

/** True when both cards are the chosen rank. */
export const bothRank = (rank, a, b) => rankOf(a) === rank && rankOf(b) === rank;

/** Units returned for a stake and a result. Whole cents for whole-dollar stakes. */
export const returnFor = (stake, won, pay = PAY) => (won ? Math.round(stake * (1 + pay)) : 0);
