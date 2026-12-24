// Red Five: five cards are dealt from a fresh deck. Four red cards pay 4:1 and five red cards pay 7.4:1 (the stake comes back
// too). Anything else loses. Red cards are hearts and diamonds (suits 1 and 2), 26 of the 52. Pure functions only, so
// tools/simulate-redfive.mjs can enumerate all 2,598,960 five-card hands.
export const PAY = { 4: 4, 5: 7.4 };
// Player-favored: four reds pay 4.4:1 (a 102% return, checked in tools/simulate-redfive.mjs).
export const BOOST_PAY = { 4: 4.4, 5: 7.4 };

/** Number of red cards (hearts or diamonds) in a hand of cards 0..51. */
export const redCount = (hand) => hand.filter((c) => Math.floor(c / 13) === 1 || Math.floor(c / 13) === 2).length;

/** Units returned for a stake and a red count. Whole cents for whole-dollar stakes. */
export const returnFor = (stake, k, pay = PAY) => (pay[k] ? Math.round(stake * (1 + pay[k])) : 0);
