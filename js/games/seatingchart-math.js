// Seating Chart: five couples (ten guests, A1 A2 B1 B2 ... E1 E2) are seated at random in a row of ten seats (10! = 3,628,800 equally likely seatings). The game counts the couples sitting
// side by side, 0 to 5. The count pays: 1,263,360 / 1,401,600 / 710,400 / 211,200 / 38,400 / 3,840 seatings (all five couples together is 5! x 2^5 = 3,840). Pays are multiples of the stake
// (stake back inside), exact over all seatings (tools/simulate-seatingchart.mjs). Pure functions only, so the simulator runs the same code as the game.
export const COUPLES = 5;
export const GUESTS = 10;
export const SEATINGS = 3628800;
export const NAMES = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2', 'D1', 'D2', 'E1', 'E2'];

/** Seatings by couples together 0..5, counted in tools/simulate-seatingchart.mjs. */
export const COUNTS = [1263360, 1401600, 710400, 211200, 38400, 3840];
/** Pay (a multiple of the stake) by couples together 0..5. 96.0000%: 1,263,360 x 0.4 + 1,401,600 x 0.6 + 710,400 x 1 + 211,200 x 2.5 + 38,400 x 15 + 3,840 x 84.1 = 3,483,648 = 0.96 x 3,628,800. */
export const PAYS = [0.4, 0.6, 1, 2.5, 15, 84.1];
/** The Boost: 2, 3, 4 and 5 couples pay 1.02x, 2.9x, 18x and 85.1x, for a 102.0000% return (710,400 x 0.02 + 211,200 x 0.4 + 38,400 x 3 + 3,840 x 1 = 217,728 more). */
export const BOOST_PAYS = [0.4, 0.6, 1.02, 2.9, 18, 85.1];
/** The Wild table: the same 96% return, but 0 or 1 couples together (2,664,960 seatings in 3,628,800) pays nothing and the money moves to the others. */
export const WILD_PAYS = [0, 0, 2.5, 6, 8, 34.7];
/** The Boost's Wild table: the same +0.02, +0.4, +3 and +1 on 2 to 5 couples, for an exact 102.0000%. */
export const BOOST_WILD_PAYS = [0, 0, 2.52, 6.4, 11, 35.7];

/** The couples sitting side by side in a seating (an array of 10 guests 0 to 9, seat by seat): the left seat of each such pair. */
export function togetherAt(seating) {
  const at = [];
  for (let i = 0; i < seating.length - 1; i++) if ((seating[i] >> 1) === (seating[i + 1] >> 1)) at.push(i);
  return at;
}
export const togetherCount = (seating) => togetherAt(seating).length;

/** Units returned for a stake in units (whole ₿) and a seating. Whole cents for whole-₿ stakes. */
export const returnFor = (stake, seating, pays = PAYS) => Math.round(stake * pays[togetherCount(seating)]);

/** Every seating, as arrays of the guests 0 to 9 (Heap's algorithm). */
export function* allSeatings() {
  const a = Array.from({ length: GUESTS }, (_, i) => i);
  const c = new Array(GUESTS).fill(0);
  yield a.slice();
  let i = 0;
  while (i < GUESTS) {
    if (c[i] < i) {
      const k = i % 2 ? c[i] : 0;
      [a[k], a[i]] = [a[i], a[k]];
      yield a.slice();
      c[i]++;
      i = 0;
    } else { c[i] = 0; i++; }
  }
}
