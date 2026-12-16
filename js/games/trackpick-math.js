// Track Pick: three runners race down a ten-step track, Turtle, Fox and Falcon. Each runner spins its own wheel for its distance: Turtle's wheel has 5 sectors (0 to 4 steps), Fox's has 8 (0 to 7) and Falcon's has 10 (0 to 9).
// That is 5 x 8 x 10 = 400 equally likely outcomes, numbered n = turtle + 5 x (fox + 8 x falcon). The farthest runner wins; if the two farthest are level it is a photo finish and nobody wins. Turtle wins 30 of the 400,
// Fox 120, Falcon 200 and 50 are photo finishes. The player chooses the winner before the race. A runner who wins w of 400 pays 384 / w: 12.80x Turtle, 3.20x Fox, 1.92x Falcon, an exact hundredth each, and every choice
// returns exactly 96.0000%. Pays are multiples of the stake (stake back inside), exact over the 400 outcomes for each choice (tools/simulate-trackpick.mjs). Pure functions only.
export const OUTCOMES = 400;
export const RUNNERS = 3;
export const NAMES = ['Turtle', 'Fox', 'Falcon'];
/** Sectors on each runner's wheel: distances 0 to size - 1. */
export const SIZES = [5, 8, 10];
/** Outcomes in which each runner wins outright: 30, 120, 200 (50 are photo finishes), counted in tools/simulate-trackpick.mjs. */
export const COUNTS = [30, 120, 200];
/** Pay for a win by runner. 96.0000%: w / 400 x 384 / w = 0.96. */
export const PAYS = [12.8, 3.2, 1.92];
/** Boost, 102.0000%: 408 / w = 13.60, 3.40, 2.04. */
export const BOOST_PAYS = [13.6, 3.4, 2.04];
/** The distances of an outcome and the winner (-1 for a photo finish). */
export const raceOf = (n) => {
  const d = [n % 5, Math.floor(n / 5) % 8, Math.floor(n / 40)];
  const top = Math.max(...d);
  const lead = d.filter((x) => x === top).length;
  return { d, top, winner: lead === 1 ? d.indexOf(top) : -1 };
};
/** The winner of an outcome: 0, 1, 2, or -1 for a photo finish. */
export const winnerOf = (n) => raceOf(n).winner;
/** Units returned for a stake, the outcome and the runner chosen. */
export const returnFor = (stake, n, pick, pays = PAYS) => (winnerOf(n) === pick ? Math.round(stake * pays[pick]) : 0);
