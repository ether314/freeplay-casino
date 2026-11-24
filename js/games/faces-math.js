// Face Cards: three cards are dealt from a fresh deck. Two face cards (jack, queen or king) pay 6:1; three face cards pay 11.5:1
// (the stake comes back too). Anything else loses. Twelve of the 52 cards are face cards. Pure functions only, so
// tools/simulate-faces.mjs can enumerate all 22,100 three-card hands.
export const BOOST_PAY = { 2: 6.43, 3: 12.3 };
// Player-favoured variant: each pay is close to one scale factor (1.0618 on each 1 + pay); 6.43 and 12.30 are the pair of two-decimal pays
// closest to 102% within 0.03 of that scale: (2640 × 7.43 + 220 × 13.30) / 22,100 = 101.9964%.
export const PAY = { 2: 6, 3: 11.5 };

/** True for a jack, queen or king. A card is 0..51; rank = card % 13, and ranks 9, 10 and 11 are J, Q and K. */
export const isFace = (card) => [9, 10, 11].includes(card % 13);

/** Number of face cards in a hand. */
export const faceCount = (hand) => hand.filter(isFace).length;

/** Units returned for a stake and a face count. Whole cents for whole-dollar stakes. */
export const returnFor = (stake, k, table = PAY) => (table[k] ? Math.round(stake * (1 + table[k])) : 0);
