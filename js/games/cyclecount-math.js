// Cycle Count: five tiles numbered 1 to 5 are dealt into five slots numbered 1 to 5, all 120 arrangements equally likely. Follow the tiles: slot 1 holds
// some tile t, so go to slot t, which holds another tile, and so on until you are back at slot 1. That chain is a cycle; every slot belongs to exactly one
// cycle, so the slots split into 1 to 5 cycles. A tile sitting in its own slot is a cycle of its own. The number of arrangements with 1, 2, 3, 4, 5 cycles is
// 24, 50, 35, 10, 1 (the Stirling numbers of the first kind). More cycles is rarer and pays more: 5 cycles is the tiles all in their own slots. The pay is a multiple
// of the stake (stake back inside it). Exact over all 120 arrangements (tools/simulate-cyclecount.mjs). Pure functions only.
export const SLOTS = 5;
export const ARRANGEMENTS = 120;

/** Pay (a multiple of the stake) by number of cycles, index 1 to 5 (index 0 unused). */
export const PAYS = [0, 0.2, 0.4, 1, 3, 25.4];
/** The Boost: five cycles (every tile in its own slot) pays 32.6, for a 102% return. */
export const BOOST_PAYS = [0, 0.2, 0.4, 1, 3, 32.6];
/** The Wild table: the same 96% return, but one and two cycles (74 arrangements in 120) pay nothing and the money moves to three, four and five cycles.
 * 35 x 0.5 + 10 x 6 + 1 x 37.7 = 115.2 = 0.96 x 120, exact (tools/simulate-cyclecount.mjs). */
export const WILD_PAYS = [0, 0, 0, 0.5, 6, 37.7];
/** The Boost's Wild table: the same +7.2 on five cycles as the Calm Boost, so 44.9 for an exact 102.0000%. */
export const BOOST_WILD_PAYS = [0, 0, 0, 0.5, 6, 44.9];

/** The cycles of an arrangement `tiles` (tiles[i] is the tile in slot i + 1): each as a list of slot numbers in the order they are visited. */
export function cycleLists(tiles) {
  const seen = new Array(tiles.length).fill(false);
  const out = [];
  for (let start = 0; start < tiles.length; start++) {
    if (seen[start]) continue;
    const cycle = [];
    let at = start;
    while (!seen[at]) { seen[at] = true; cycle.push(at + 1); at = tiles[at] - 1; }
    out.push(cycle);
  }
  return out;
}

export const cycles = (tiles) => cycleLists(tiles).length;

/** Units returned for a stake in units (whole ₿) and an arrangement. Whole cents for whole-₿ stakes. */
export const returnFor = (stake, tiles, pays = PAYS) => Math.round(stake * pays[cycles(tiles)]);

/** Every arrangement of the tiles 1..5, as arrays. */
export function* allArrangements() {
  const a = [1, 2, 3, 4, 5];
  function* go(k) {
    if (k === a.length) { yield a.slice(); return; }
    for (let i = k; i < a.length; i++) {
      [a[k], a[i]] = [a[i], a[k]];
      yield* go(k + 1);
      [a[k], a[i]] = [a[i], a[k]];
    }
  }
  yield* go(0);
}
