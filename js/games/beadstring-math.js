// Bead String: twelve beads, each one of two colors with equal chance (2^12 = 4,096 equally likely strings), are threaded onto a necklace. The game finds how symmetric the necklace is: its
// period (the smallest turn, in beads, that leaves the pattern unchanged: 1, 2, 3, 4, 6 or 12) and whether it can also be flipped over onto itself (a mirror axis). The eight outcomes
// 12 turns no mirror / 12 with a mirror / 6 with a mirror / 4 with a mirror / 6 no mirror / 3 with a mirror / 2 with a mirror / 1 (all one color) happen in 3,048 / 972 / 42 / 12 / 12 / 6 / 2 / 2 strings.
// Pays are multiples of the stake (stake back inside), exact over all strings (tools/simulate-beadstring.mjs). Pure functions only, so the simulator runs the same code as the game.
export const BEADS = 12;
export const STRINGS = 4096;
/** The eight outcomes [period, mirror], commonest first. */
export const BANDS = [[12, false], [12, true], [6, true], [4, true], [6, false], [3, true], [2, true], [1, true]];
export const bandLabel = ([p, m]) => (p === 1 ? 'one color' : `period ${p}${m ? ', mirror' : ', no mirror'}`);

/** Strings by outcome (BANDS order), counted in tools/simulate-beadstring.mjs. */
export const COUNTS = [3048, 972, 42, 12, 12, 6, 2, 2];
/** Pay (a multiple of the stake) by outcome. 96.0000%: 3,048 x 0.6 + 972 x 1 + 42 x 5 + 12 x 10 + 12 x 12 + 6 x 30 + 2 x 100 + 2 x 138.68 = 3,932.16 = 0.96 x 4,096. */
export const PAYS = [0.6, 1, 5, 10, 12, 30, 100, 138.68];
/** The Boost: the six rare outcomes pay 5.5x, 11x, 13x, 32x, 110x and 223.06x, for a 102.0000% return (42 x 0.5 + 12 x 1 + 12 x 1 + 6 x 2 + 2 x 10 + 2 x 84.38 = 245.76 more). */
export const BOOST_PAYS = [0.6, 1, 5.5, 11, 13, 32, 110, 223.06];
/** The Wild table: the same 96% return, but the commonest outcome (3,048 strings in 4,096) pays nothing and the money moves to the others. */
export const WILD_PAYS = [0, 2.5, 12, 15, 18, 30, 100, 111.08];
/** The Boost's Wild table: the same increments as the Boost table on the six rare outcomes, for an exact 102.0000%. */
export const BOOST_WILD_PAYS = [0, 2.5, 12.5, 16, 19, 32, 110, 195.46];

/** The beads of a string number n (0 to 4,095): bit i of n is bead i (0 or 1). */
export const beadsOf = (n) => Array.from({ length: BEADS }, (_, i) => (n >> i) & 1);
/** The smallest turn (a divisor of 12) that leaves the necklace unchanged. */
export function periodOf(b) {
  for (let p = 1; p <= BEADS; p++) { if (BEADS % p) continue; if (b.every((v, i) => v === b[(i + p) % BEADS])) return p; }
  return BEADS;
}
/** The mirror axes of a necklace: the r (0 to 11) for which bead i equals bead (r - i) mod 12 for every i. */
export const mirrorsOf = (b) => Array.from({ length: BEADS }, (_, r) => r).filter((r) => b.every((v, i) => v === b[(((r - i) % BEADS) + BEADS) % BEADS]));
/** The outcome of a string: period, mirror axes, the BANDS index. */
export function outcomeOf(n) {
  const beads = beadsOf(n);
  const period = periodOf(beads);
  const mirrors = mirrorsOf(beads);
  return { beads, period, mirrors, mirror: mirrors.length > 0, band: BANDS.findIndex(([p, m]) => p === period && m === mirrors.length > 0) };
}

/** Units returned for a stake in units (whole ₿) and a string number. Whole cents for whole-₿ stakes. */
export const returnFor = (stake, n, pays = PAYS) => Math.round(stake * pays[outcomeOf(n).band]);
