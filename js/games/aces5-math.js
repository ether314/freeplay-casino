// Five Card Aces: five cards are dealt from a fresh deck. Two aces pay 18:1, three aces 100:1 and four aces 1,500:1 (the stake
// comes back too). Anything else loses. Four of the 52 cards are aces. Pure functions only, so tools/simulate-aces5.mjs can
// enumerate all 2,598,960 five-card hands.
export const PAY = { 2: 18, 3: 100, 4: 1500 };

/** True for an ace. A card is 0..51; rank 12 is the ace. */
export const isAce = (card) => card % 13 === 12;

/** Number of aces in a hand. */
export const aceCount = (hand) => hand.filter(isAce).length;

/** Units returned for a stake and an ace count. Whole cents for whole-dollar stakes. */
export const returnFor = (stake, k) => (PAY[k] ? Math.round(stake * (1 + PAY[k])) : 0);
