// Heads and Red: flip one coin and draw one card from a fresh deck. Heads with a red card (hearts or diamonds) pays 2.84:1 (the stake back
// too). Anything else loses. Half the coin results and half the cards are red, so the return is 1/4 × 3.84 = 96%. Pure functions only, so
// tools/simulate-headsred.mjs can enumerate every coin result against every card.
export const PAY = 2.84;
// Player-favoured variant: 3.08:1 profit, for a 102.00% return, exact.
export const BOOST_PAY = 3.08;

/** True when the card is red (hearts or diamonds). A card is 0..51, suit = floor(card / 13). */
export const isRed = (card) => Math.floor(card / 13) === 1 || Math.floor(card / 13) === 2;

/** True for heads with a red card (heads encoded as true). */
export const headsAndRed = (heads, card) => heads && isRed(card);

/** Units returned for a stake and a result. Whole cents for whole-dollar stakes. */
export const returnFor = (stake, won, pay = PAY) => (won ? Math.round(stake * (1 + pay)) : 0);
