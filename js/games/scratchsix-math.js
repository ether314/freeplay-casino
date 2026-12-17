// Scratch Six: a card with six covered cells, each hiding one of three symbols (a star, a moon or a sun) at random: 3^6 = 729 equally likely cards. After Deal the player scratches the cells; four or more of the
// same symbol pay. The bands by the most alike: three or fewer alike (510 cards: 90 with at most two, 420 with three), four alike (180), five alike (36), six alike (3). Calm pays 0, 2.50x, 5.00x and 23.28x
// (96.0000%: 180 x 2.5 + 36 x 5 + 3 x 23.28 = 699.84 = 0.96 x 729). Wild pays nothing for four alike: 0, 0, 15x, 53.28x (also 699.84). Boost: 0, 2.70x, 5.00x, 25.86x and Wild 0, 0, 15x, 67.86x (743.58 = 1.02 x 729,
// 102.0000%). Pays are multiples of the stake (stake back inside), exact over all 729 cards (tools/simulate-scratchsix.mjs). A card is stored as its cell symbols, 0 to 2 (star, moon, sun). Pure functions only.
export const CELLS = 6;
export const SYMBOLS = 3;
export const CARDS = 729;
/** The bands, in the order of COUNTS and the pay tables: the most alike. */
export const HANDS = ['Three or fewer alike', 'Four alike', 'Five alike', 'Six alike'];
/** Cards by band, counted in tools/simulate-scratchsix.mjs. */
export const COUNTS = [510, 180, 36, 3];
export const PAYS = [0, 2.5, 5, 23.28];
export const BOOST_PAYS = [0, 2.7, 5, 25.86];
/** Wild: four alike pays nothing. */
export const WILD_PAYS = [0, 0, 15, 53.28];
export const BOOST_WILD_PAYS = [0, 0, 15, 67.86];
/** The cells of card number n (0 to 728): cell i is the symbol (n / 3^i) mod 3. */
export const cardOf = (n) => Array.from({ length: CELLS }, (_, i) => Math.floor(n / 3 ** i) % SYMBOLS);
/** The symbol most alike on a card (the lowest symbol wins a tie, which only happens below four alike). */
export const topSymbol = (cells) => [0, 1, 2].reduce((best, s) => (cells.filter((c) => c === s).length > cells.filter((c) => c === best).length ? s : best), 0);
/** The band of a card: 0 three or fewer alike, 1 four, 2 five, 3 six. */
export const handOf = (cells) => { const m = cells.filter((c) => c === topSymbol(cells)).length; return m >= 4 ? m - 3 : 0; };
/** The cells to light: those of the most alike symbol, when four or more match. */
export const scoringAt = (cells) => (handOf(cells) > 0 ? cells.map((c, i) => (c === topSymbol(cells) ? i : -1)).filter((i) => i >= 0) : []);
/** Units returned for a stake, the card number and the pay table. */
export const returnFor = (stake, n, pays = PAYS) => Math.round(stake * pays[handOf(cardOf(n))]);
