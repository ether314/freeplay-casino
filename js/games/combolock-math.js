// Combo Lock: a lock has three dials, each set to a digit 0 to 4. The player sets a guess for each dial; Deal picks a secret code of three digits, 5^3 = 125 equally likely codes, and opens the dials one by one. The dials
// that match the secret count: no match (64 codes), one (48), two (12) or all three (1), by 4^(3-k) x C(3,k). Calm pays 0, 1.25x, 2.00x and 36.00x (96.0000%: 48 x 1.25 + 12 x 2 + 36 = 120 = 0.96 x 125). Wild pays nothing
// for one match: 0, 0, 5x, 60x (also 120). Boost: 0, 1.25x, 2.00x, 43.50x with Wild 0, 0, 5x, 67.50x (127.5 = 1.02 x 125, 102.0000%). Pays are multiples of the stake (stake back inside), exact over all 125 codes whatever
// the guess (tools/simulate-combolock.mjs). A code is stored as its digits. Pure functions only.
export const DIALS = 3;
export const DIGITS = 5;
export const CODES = 125;
/** The bands, in the order of COUNTS and the pay tables: dials matching the secret. */
export const HANDS = ['No dial', 'One dial', 'Two dials', 'All three dials'];
/** Codes by number of matching dials for any guess, counted in tools/simulate-combolock.mjs. */
export const COUNTS = [64, 48, 12, 1];
export const PAYS = [0, 1.25, 2, 36];
export const BOOST_PAYS = [0, 1.25, 2, 43.5];
/** Wild: one match pays nothing. */
export const WILD_PAYS = [0, 0, 5, 60];
export const BOOST_WILD_PAYS = [0, 0, 5, 67.5];
/** The digits of secret code number n (0 to 124): dial i is (n / 5^i) mod 5. */
export const codeOf = (n) => Array.from({ length: DIALS }, (_, i) => Math.floor(n / DIGITS ** i) % DIGITS);
/** The dials (indexes) that match the secret for a guess (an array of three digits). */
export const matchesAt = (guess, secret) => guess.map((g, i) => (g === secret[i] ? i : -1)).filter((i) => i >= 0);
/** The band: how many dials match. */
export const handOf = (guess, secret) => matchesAt(guess, secret).length;
/** Units returned for a stake, the guess, the secret code number and the pay table. */
export const returnFor = (stake, guess, n, pays = PAYS) => Math.round(stake * pays[handOf(guess, codeOf(n))]);
