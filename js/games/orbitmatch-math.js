// Orbit Match: two rings of six slots, each slot holding one of four symbols, every slot drawn on its own. The inner ring can turn. The score is the
// best number of matching positions (inner slot and outer slot holding the same symbol) over the six rotations of the inner ring. The score
// pays by a table, as a multiple of the stake (stake back inside it). The return is the exact average over all 4^12 = 16,777,216 equally likely
// pairs of rings (tools/simulate-orbitmatch.mjs). Pure functions only, so the simulator runs the code the game runs.
export const SYMBOLS = 4;
export const SLOTS = 6;

/** Pay (a multiple of the stake) for each best score 0..6. A score of 6 is 1 pair of rings in about 690. */
export const PAYS = [0, 0, 0.2, 0.6, 1.8, 6, 104.15];
/** The Boost: a score of 6 pays 145.52, for a 101.9993% return. */
export const BOOST_PAYS = [0, 0, 0.2, 0.6, 1.8, 6, 145.52];
/** The Wild table: scores 0 to 2 (about 33% of pairs) pay nothing and the money moves to scores 3 to 6. Solved so the sum over all 16,777,216 pairs equals
 * the Calm table's to the hundredth of a stake unit (tools/simulate-orbitmatch.mjs checks it equals exactly), so the return is the same 96.0004%. */
export const WILD_PAYS = [0, 0, 0, 0.2, 2.16, 12.98, 105.65];
/** The Boost's Wild table: the same +41.37 on a score of 6 as the Calm Boost, so the same 101.9993%. */
export const BOOST_WILD_PAYS = [0, 0, 0, 0.2, 2.16, 12.98, 147.02];

/** { score, rotation, matches } for an outer ring and an inner ring (arrays of six symbol indexes): the best score, the smallest rotation that gets it,
 * and the outer positions that match at that rotation. Inner slot (i + rotation) mod 6 meets outer slot i. */
export function best(outer, inner) {
  let top = { score: -1, rotation: 0, matches: [] };
  for (let r = 0; r < SLOTS; r++) {
    const matches = [];
    for (let i = 0; i < SLOTS; i++) if (inner[(i + r) % SLOTS] === outer[i]) matches.push(i);
    if (matches.length > top.score) top = { score: matches.length, rotation: r, matches };
  }
  return top;
}

/** Units returned for a stake in units (whole ₿) and the two rings. Whole cents for whole-₿ stakes. */
export const returnFor = (stake, outer, inner, pays = PAYS) => Math.round(stake * pays[best(outer, inner).score]);

/** The ring with number n (0 .. 4^6 - 1) as six symbol indexes. */
export function ringFromNumber(n) {
  const a = [];
  for (let i = 0; i < SLOTS; i++) { a.push(n % SYMBOLS); n = Math.floor(n / SYMBOLS); }
  return a;
}
