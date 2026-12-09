// Hailstone: a starting number from 1 to 63 is drawn (all 63 equally likely). The game follows the hailstone rule until it reaches 1: if the number is even, halve it; if it is
// odd, triple it and add 1. The number of steps it takes, 0 to 112, decides the pay as a multiple of the stake (stake back inside it): most numbers fall to 1 in under 20 steps and
// pay little, and the few that climb high before they fall, such as 27 (111 steps), pay most. Exact over all 63 numbers (tools/simulate-hailstone.mjs). Pure functions only, so the
// simulator runs the same code as the game.
export const MAX_START = 63;
export const OUTCOMES = 63;

/** The bands of steps: 0 to 10, 11 to 20, 21 to 30, 31 to 60 and 61 or more. */
export const BAND_LABELS = ['0–10', '11–20', '21–30', '31–60', '61+'];
/** Pay (a multiple of the stake) by band. Return 96.0000%. */
export const PAYS = [0.4, 0.5, 0.7, 1.2, 3.86];
/** The Boost: 31 to 60 steps pay 1.26x and 61 or more pay 4.31x, for a 102% return. */
export const BOOST_PAYS = [0.4, 0.5, 0.7, 1.26, 4.31];

/** The next number in the hailstone rule. */
export const next = (n) => (n % 2 === 0 ? n / 2 : 3 * n + 1);

/** Every number the rule visits from a start, the start and the 1 included. */
export function path(start) {
  const out = [start];
  let n = start;
  while (n !== 1) { n = next(n); out.push(n); }
  return out;
}

/** The number of steps from a start to 1. */
export const stepsFor = (start) => path(start).length - 1;

/** The band (0..4) for a number of steps. */
export const bandOf = (steps) => (steps <= 10 ? 0 : steps <= 20 ? 1 : steps <= 30 ? 2 : steps <= 60 ? 3 : 4);

/** Units returned for a stake in units (whole ₿) and a starting number. Whole cents for whole-₿ stakes. */
export const returnFor = (stake, start, pays = PAYS) => Math.round(stake * pays[bandOf(stepsFor(start))]);

/** Every starting number, 1 to 63. */
export function* allOutcomes() {
  for (let n = 1; n <= MAX_START; n++) yield n;
}
