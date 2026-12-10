// Hat Check: seven guests hand in their hats and the hats are given back in a random order (7! = 5,040 equally likely returns). The number of guests who get their own hat back, 0 to 7, pays:
// 1,854 / 1,855 / 924 / 315 / 70 / 21 / 0 / 1 returns (exactly six right is impossible: the seventh must be right too). Pays are multiples of the stake (stake back inside), exact over all returns
// (tools/simulate-hatcheck.mjs). Pure functions only, so the simulator runs the same code as the game.
export const GUESTS = 7;
export const RETURNS = 5040;

/** Returns by guests who got their own hat, 0..7, counted in tools/simulate-hatcheck.mjs. */
export const COUNTS = [1854, 1855, 924, 315, 70, 21, 0, 1];
/** Pay (a multiple of the stake) by guests right, 0..7. 96.0000%: 1,854 x 0.4 + 1,855 x 0.5 + 924 x 1.2 + 315 x 3 + 70 x 10 + 21 x 15 + 1 x 100.5 = 4,838.4 = 0.96 x 5,040. */
export const PAYS = [0.4, 0.5, 1.2, 3, 10, 15, 0, 100.5];
/** The Boost: 3, 4, 5 and 7 right pay 3.2x, 11x, 16x and 248.9x, for a 102.0000% return (315 x 0.2 + 70 x 1 + 21 x 1 + 148.4 = 302.4 more). */
export const BOOST_PAYS = [0.4, 0.5, 1.2, 3.2, 11, 16, 0, 248.9];
/** The Wild table: the same 96% return, but 0 or 1 right (3,709 returns in 5,040) pays nothing and the money moves to the others. */
export const WILD_PAYS = [0, 0, 2, 5, 10, 20, 0, 295.4];
/** The Boost's Wild table: the same +0.2, +1, +1 and +148.4 on 3, 4, 5 and 7 right, for an exact 102.0000%. */
export const BOOST_WILD_PAYS = [0, 0, 2, 5.2, 11, 21, 0, 443.8];

/** The guests who got their own hat in a return (an array of GUESTS hats, hat i given to guest i): the guests' numbers 0 to 6. */
export const rightAt = (hats) => hats.map((hat, guest) => (hat === guest ? guest : -1)).filter((g) => g >= 0);
export const rightCount = (hats) => rightAt(hats).length;

/** Units returned for a stake in units (whole ₿) and a return. Whole cents for whole-₿ stakes. */
export const returnFor = (stake, hats, pays = PAYS) => Math.round(stake * pays[rightCount(hats)]);

/** Every return, as arrays of the hats 0 to 6 (Heap's algorithm). */
export function* allReturns() {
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
