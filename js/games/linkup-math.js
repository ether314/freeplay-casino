// Link Up: eight points stand on a ring, numbered 1 to 8. Seven links are drawn at random among the 28 possible pairs of points (all C(28, 7) = 1,184,040 sets of
// links equally likely, no pair twice). Points joined by links, directly or through others, form a group; a point with no link is a group of one. The size of
// the biggest group, 3 to 8, pays: a biggest group of 8 means every point is connected (seven links, eight points: a tree), the most common outcomes are 7 and 8,
// and a scattered picture, with the biggest group only 3 or 4 points, is rare and pays most. The pay is a multiple of the stake (stake back inside it).
// Sets by biggest group 3..8: 280, 27,720, 85,456, 262,080, 546,360, 262,144. Exact over all 1,184,040 sets (tools/simulate-linkup.mjs). Pure functions only.
export const POINTS = 8;
export const LINKS = 7;
export const SETS = 1184040;

/** The 28 possible links, as [a, b] with a < b, points numbered 0 to 7. */
export const PAIRS = [];
for (let a = 0; a < POINTS; a++) for (let b = a + 1; b < POINTS; b++) PAIRS.push([a, b]);

/** Sets of links by size of the biggest group, 3..8 (counted in tools/simulate-linkup.mjs). */
export const COUNTS = { 3: 280, 4: 27720, 5: 85456, 6: 262080, 7: 546360, 8: 262144 };
export const SIZES = [3, 4, 5, 6, 7, 8];

/** Pay (a multiple of the stake) by size of the biggest group (indexes 0 to 2 unused). 96.0000%: 280 x 830.78 + 27,720 x 6 + 85,456 x 1.5 + 262,080 x 0.8 + 546,360 x 0.54 + 262,144 x 0.4 = 1,136,678.4. */
export const PAYS = [0, 0, 0, 830.78, 6, 1.5, 0.8, 0.54, 0.4];
/** The Boost: a biggest group of 3 pays 990.88 and of 8 pays 0.5, for a 102.0000% return (280 x 160.10 + 262,144 x 0.10 = 71,042.4 more). */
export const BOOST_PAYS = [0, 0, 0, 990.88, 6, 1.5, 0.8, 0.54, 0.5];
/** The Wild table: the same 96% return, but a biggest group of 7 (46% of sets) pays nothing and the money moves to the other sizes. */
export const WILD_PAYS = [0, 0, 0, 1263.92, 6, 2, 1.5, 0, 0.2];
/** The Boost's Wild table: the same +160.10 and +0.10 as the Calm Boost, for an exact 102.0000%. */
export const BOOST_WILD_PAYS = [0, 0, 0, 1424.02, 6, 2, 1.5, 0, 0.3];

/** The groups made by a set of links (an array of indexes into PAIRS), each a sorted list of points, the biggest first. */
export function groupsOf(linkIdx) {
  const parent = Array.from({ length: POINTS }, (_, i) => i);
  const find = (x) => { while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x]; } return x; };
  for (const i of linkIdx) { const [a, b] = PAIRS[i]; parent[find(a)] = find(b); }
  const by = new Map();
  for (let p = 0; p < POINTS; p++) { const r = find(p); if (!by.has(r)) by.set(r, []); by.get(r).push(p); }
  return [...by.values()].sort((x, y) => y.length - x.length || x[0] - y[0]);
}

/** The size of the biggest group. */
export const biggest = (linkIdx) => groupsOf(linkIdx)[0].length;

/** Units returned for a stake in units (whole ₿) and a set of links. Whole cents for whole-₿ stakes. */
export const returnFor = (stake, linkIdx, pays = PAYS) => Math.round(stake * pays[biggest(linkIdx)]);

/** Every set of seven links, as ascending arrays of indexes into PAIRS. */
export function* allSets() {
  const pick = [];
  function* go(start) {
    if (pick.length === LINKS) { yield pick.slice(); return; }
    for (let i = start; i <= PAIRS.length - (LINKS - pick.length); i++) { pick.push(i); yield* go(i + 1); pick.pop(); }
  }
  yield* go(0);
}
