// Six Symbols: three dice, each with six symbol faces. Bet on one symbol. Each die showing it pays 1.08:1 (the stake comes
// back as well), so the return is 96.13%: the chance of a match per die is 1/6, and the expected number of matches is 0.5,
// plus the chance of at least one match (91/216 of rolls win). Pure functions only, so tools/simulate-symbols.mjs can
// enumerate all 216 rolls.

export const SYMBOLS = ['cherry', 'lemon', 'grape', 'bell', 'seven', 'diamond'];
export const PER_MATCH = 1.08; // profit per matching die, in multiples of the stake

/** Matching dice for a bet symbol and three faces (indices into SYMBOLS). */
export const matches = (bet, faces) => faces.filter((f) => f === bet).length;

/** Units returned for a stake and a number of matches. Whole cents for whole-dollar stakes. */
export const returnFor = (stake, k) => (k === 0 ? 0 : Math.round(stake * (1 + PER_MATCH * k)));
