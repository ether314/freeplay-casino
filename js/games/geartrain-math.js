// Gear Train: three gears in a row mesh, each with 4, 6, 8, 9, 10 or 12 teeth, every gear drawn on its own (all 216 outcomes equally likely, repeats allowed).
// A mark sits at the top of each gear. The first gear turns until all three marks are back at the top together: that takes lcm(a, b, c) teeth, so the first gear
// makes lcm(a, b, c) / a turns. The longer the gears take to line up again, the more it pays, as a multiple of the stake (stake back inside it). Seven bands of
// turns pay 0.1, 0.3, 0.6, 1, 1.6, 2.5 and 7.77 times the stake. Exact over all 216 outcomes (tools/simulate-geartrain.mjs). Pure functions only, so the
// simulator runs the same code as the game.
export const TEETH = [4, 6, 8, 9, 10, 12];
export const GEARS = 3;
export const OUTCOMES = 216;

/** The bands of turns, in order. A band holds every whole number of turns up to its `max`. */
export const BANDS = [
  { max: 2, label: '1 to 2 turns' },
  { max: 4, label: '3 to 4 turns' },
  { max: 6, label: '5 to 6 turns' },
  { max: 10, label: '8 to 10 turns' },
  { max: 15, label: '12 to 15 turns' },
  { max: 20, label: '18 to 20 turns' },
  { max: Infinity, label: '36 or more turns' },
];
/** Pay (a multiple of the stake) by band. Return 96.0000%. */
export const PAYS = [0.1, 0.3, 0.6, 1, 1.6, 2.5, 7.77];
/** The Boost: the top band pays 9.39x instead of 7.77x, for a 102% return. */
export const BOOST_PAYS = [0.1, 0.3, 0.6, 1, 1.6, 2.5, 9.39];
/** The Wild table (the player's choice, 2026-12-09): the same 96.0000% return with the money moved to the long trains. Up to 6 turns pay nothing (more than three deals in five); 8 to 10 pay 0.4x, 12 to 15 pay 2x, 18 to 20 pay 5x and 36 or more 11.77x. */
export const WILD_PAYS = [0, 0, 0, 0.4, 2, 5, 11.77];
/** The Boost's Wild table: the same 102.0000% return, 36 or more turns pay 13.39x. */
export const BOOST_WILD_PAYS = [0, 0, 0, 0.4, 2, 5, 13.39];

const gcd = (a, b) => (b ? gcd(b, a % b) : a);
const lcm = (a, b) => (a / gcd(a, b)) * b;

/** Turns the first gear makes before all three marks are home together. */
export const turnsFor = (teeth) => teeth.reduce(lcm) / teeth[0];

/** The band (0..6) a number of turns falls in. */
export const bandOf = (turns) => BANDS.findIndex((b) => turns <= b.max);

/** Units returned for a stake in units (whole ₿) and the three tooth counts. Whole cents for whole-₿ stakes. */
export const returnFor = (stake, teeth, pays = PAYS) => Math.round(stake * pays[bandOf(turnsFor(teeth))]);

/** Every outcome of the three gears, each as [a, b, c] tooth counts. */
export function* allOutcomes() {
  for (const a of TEETH) for (const b of TEETH) for (const c of TEETH) yield [a, b, c];
}
