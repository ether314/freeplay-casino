// Ace First: shuffle a 52-card deck and turn cards over until the first ace. The pay depends on how many cards came before
// that ace: none pays 3:1, one card before it pays 3:1, two cards before it pays 4.33:1 (stakes back too). Three or more
// cards before the ace lose. The return is 96.0014% exact (tools/simulate-acefirst.mjs enumerates all C(52,4) ace positions).
// Cards are numbered 0..51: rank = card % 13 (0 = two … 12 = ace), suit = floor(card / 13). Pure functions only.
export const PAY = [3, 3, 4.33]; // profit multiple by cards before the first ace: 0, 1, 2
// Player-favoured variant: 3.25, 3.25 and 4.66, for a return of about 101.98%.
export const BOOST_PAY = [3.25, 3.25, 4.66];

export const rankOf = (card) => card % 13;
export const isAce = (card) => rankOf(card) === 12;

/** Cards turned before the first ace in a deck order (every one of them is not an ace). -1 if the deck has no ace. */
export const cardsBeforeAce = (deck) => deck.findIndex(isAce);

/** Units returned for a stake and a count of cards before the ace. Zero when three or more came first. */
export const returnFor = (stake, before, pay = PAY) => (before >= 0 && before < pay.length ? Math.round(stake * (1 + pay[before])) : 0);
