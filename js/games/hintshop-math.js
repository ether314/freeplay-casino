// Hint Shop: a die is rolled under a cup. After Deal the player buys no hint, a parity hint or a pair hint, then guesses the face. The choice is how much to be told:
// no hint (guess from 6 faces: wins 1 in 6, pays 5.76x), odd or even (guess from the 3 faces of that parity: wins 1 in 3, pays 2.88x), or the pair of faces (1-2, 3-4 or 5-6: guess from 2, wins 1 in 2, pays 1.92x).
// A hint that leaves s faces pays 0.96 x s, an exact hundredth, and every strategy returns exactly 96.0000% (Boost 6.12x, 3.06x, 2.04x = 1.02 x s, exactly 102.0000%). A strategy is the hint plus a guess for each hint value
// the cup can show. Pays are multiples of the stake (stake back inside), exact over the 6 faces for every strategy (tools/simulate-hintshop.mjs). Pure functions only.
export const FACES = 6;
/** The three hints: how many faces are left to guess from. */
export const HINTS = [{ name: 'No hint', size: 6 }, { name: 'Odd or even', size: 3 }, { name: 'A pair of faces', size: 2 }];
/** Pay for a win by hint. 96.0000%: 1 / s x 0.96 x s = 0.96. */
export const PAYS = [5.76, 2.88, 1.92];
/** Boost, 102.0000%: 1.02 x s = 6.12, 3.06, 2.04. */
export const BOOST_PAYS = [6.12, 3.06, 2.04];
/** What a hint shows for a face (0 to 5, face 1 to 6): nothing, parity (0 odd face, 1 even face) or the pair index (0, 1, 2). */
export const hintValue = (hint, face) => (hint === 0 ? 0 : hint === 1 ? face % 2 : Math.floor(face / 2));
/** The faces still possible after a hint shows a value. */
export const candidates = (hint, value) => Array.from({ length: FACES }, (_, f) => f).filter((f) => hintValue(hint, f) === value);
/** Units returned for a stake, the face rolled, the hint bought and the face guessed. */
export const returnFor = (stake, face, hint, guess, pays = PAYS) => (guess === face ? Math.round(stake * pays[hint]) : 0);
