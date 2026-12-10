// Water Jugs: a 3-unit jug and a 5-unit jug, both empty. Six moves are drawn at random, each one of six equally likely actions: fill the 3 jug, fill the 5 jug, empty the 3 jug, empty
// the 5 jug, pour the 3 jug into the 5 jug (until the 5 is full or the 3 is empty), pour the 5 jug into the 3 jug. All 6^6 = 46,656 move lists are equally likely. The total water left in the
// two jugs, 0 to 8, pays: totals 0, 1, 2, 3, 5, 6, 7, 8 happen in 13,040, 16, 688, 11,632, 11,632, 688, 16, 8,944 lists, and a total of 4 cannot happen in six moves. Pays are multiples of
// the stake (stake back inside), exact over all lists (tools/simulate-waterjugs.mjs). Pure functions only, so the simulator runs the same code as the game.
export const JUG_A = 3;
export const JUG_B = 5;
export const MOVES = 6;
export const LISTS = 46656;
export const ACTIONS = ['Fill the 3', 'Fill the 5', 'Empty the 3', 'Empty the 5', 'Pour 3 into 5', 'Pour 5 into 3'];
/** The totals that can happen, in order. */
export const TOTALS = [0, 1, 2, 3, 5, 6, 7, 8];

/** Move lists by total water 0..8 (4 never happens), counted in tools/simulate-waterjugs.mjs. */
export const COUNTS = [13040, 16, 688, 11632, 0, 11632, 688, 16, 8944];
/** Pay (a multiple of the stake) by total water 0..8. 96.0000%: 13,040 x 0.5 + 16 x 114.18 + 688 x 5 + 11,632 x 1 + 11,632 x 1 + 688 x 5 + 16 x 114.18 + 8,944 x 0.5 = 44,789.76 = 0.96 x 46,656. */
export const PAYS = [0.5, 114.18, 5, 1, 0, 1, 5, 114.18, 0.5];
/** The Boost: totals 2 and 6 pay 6x and totals 1 and 7 pay 158.66x, for a 102.0000% return (2 x 688 x 1 + 2 x 16 x 44.48 = 2,799.36 more). */
export const BOOST_PAYS = [0.5, 158.66, 6, 1, 0, 1, 6, 158.66, 0.5];
/** The Wild table: the same 96% return, but a total of 0 or 8 (21,984 lists in 46,656) pays nothing and 3 or 5 pays 1.4x. */
export const WILD_PAYS = [0, 166.88, 5, 1.4, 0, 1.4, 5, 166.88, 0];
/** The Boost's Wild table: the same +1 and +44.48 on totals 2/6 and 1/7, for an exact 102.0000%. */
export const BOOST_WILD_PAYS = [0, 211.36, 6, 1.4, 0, 1.4, 6, 211.36, 0];

/** Apply action k (0 to 5) to the jugs [a, b]. */
export function apply([a, b], k) {
  switch (k) {
    case 0: return [JUG_A, b];
    case 1: return [a, JUG_B];
    case 2: return [0, b];
    case 3: return [a, 0];
    case 4: { const t = Math.min(a, JUG_B - b); return [a - t, b + t]; }
    default: { const t = Math.min(b, JUG_A - a); return [a + t, b - t]; }
  }
}
/** Play a move list (an array of MOVES actions): the jugs after each move, starting empty (MOVES + 1 states), and the total. */
export function run(moves) {
  const states = [[0, 0]];
  for (const k of moves) states.push(apply(states[states.length - 1], k));
  const [a, b] = states[states.length - 1];
  return { states, a, b, total: a + b };
}
export const totalOf = (moves) => run(moves).total;

/** Units returned for a stake in units (whole ₿) and a move list. Whole cents for whole-₿ stakes. */
export const returnFor = (stake, moves, pays = PAYS) => Math.round(stake * pays[totalOf(moves)]);

/** Every move list, as arrays of MOVES actions 0 to 5. */
export function* allLists() {
  for (let n = 0; n < LISTS; n++) {
    const a = [];
    let m = n;
    for (let i = 0; i < MOVES; i++) { a.push(m % 6); m = Math.floor(m / 6); }
    yield a;
  }
}
