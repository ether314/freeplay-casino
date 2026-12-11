// Dice Order: three dice are rolled in order (6^3 = 216 equally likely rolls) and the pattern pays, checked in this order: three alike (6 rolls); a straight, three consecutive faces in any order
// (24 rolls); a strict climb or fall in the order rolled that is not a straight (32 rolls); a pair (90 rolls); or anything else (64 rolls: all different, not a straight, not in order). Pays are multiples
// of the stake (stake back inside), exact over all rolls (tools/simulate-diceorder.mjs). Pure functions only.
export const DICE = 3;
export const ROLLS = 216;
/** The bands, in the order of COUNTS and the pay tables. */
export const HANDS = ['Three alike', 'Straight', 'In order', 'Pair', 'Mixed'];
/** Rolls by pattern, counted in tools/simulate-diceorder.mjs. */
export const COUNTS = [6, 24, 32, 90, 64];
/** 96.0000%: 6 x 10 + 24 x 1.6 + 32 x 1 + 90 x 0.4 + 64 x 0.64 = 207.36 = 0.96 x 216. */
export const PAYS = [10, 1.6, 1, 0.4, 0.64];
/** 102.0000%: 0.14 more on a straight and 0.3 more on in order (24 x 0.14 + 32 x 0.3 = 12.96 more). */
export const BOOST_PAYS = [10, 1.74, 1.3, 0.4, 0.64];
/** Wild, 96.0000%: a pair (90 rolls in 216) pays nothing. */
export const WILD_PAYS = [10, 1.1, 1.3, 0, 1.24];
/** Boost Wild, 102.0000%: the same increments. */
export const BOOST_WILD_PAYS = [10, 1.24, 1.6, 0, 1.24];

const sorted = (d) => d.slice().sort((a, b) => a - b);
export const isTriple = (d) => d[0] === d[1] && d[1] === d[2];
export const isStraight = (d) => { const s = sorted(d); return s[1] === s[0] + 1 && s[2] === s[1] + 1; };
export const isInOrder = (d) => (d[0] < d[1] && d[1] < d[2]) || (d[0] > d[1] && d[1] > d[2]);
export const isPair = (d) => new Set(d).size === 2;
/** The pattern of a roll (array of 3 faces): its index in HANDS. */
export const handOf = (d) => (isTriple(d) ? 0 : isStraight(d) ? 1 : isInOrder(d) ? 2 : isPair(d) ? 3 : 4);
/** Dice to light: all three for three alike, a straight or in order; the two matching dice for a pair; none for mixed. */
export function scoringAt(d) {
  const h = handOf(d);
  if (h <= 2) return [0, 1, 2];
  if (h === 4) return [];
  return d.map((x, i) => (d.filter((y) => y === x).length === 2 ? i : -1)).filter((i) => i >= 0);
}
export const rollOf = (n) => Array.from({ length: DICE }, (_, i) => (Math.floor(n / 6 ** i) % 6) + 1);
export const returnFor = (stake, n, pays = PAYS) => Math.round(stake * pays[handOf(rollOf(n))]);
