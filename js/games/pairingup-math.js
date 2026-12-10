// Pairing Up: four people, A to D, and four jobs, 1 to 4. Each of the 16 possible pairs of a person and a job is a link or not, each on its own with equal chance, so there are 2^16 =
// 65,536 equally likely sets of links. The game finds the biggest set of links in which nobody and no job is used twice (a matching, found by augmenting paths) and shows it; if all four
// people can be given a job at once (a perfect matching) it also counts how many different ways there are. The result pays by band: the biggest matching of 0 or 1 links (105 sets), of 2
// (2,912), of 3 (24,696), or a perfect matching with 1, 2, 3, 4, 5 to 6, 7 to 9 or 10 or more ways (13,032, 10,800, 4,992, 4,254, 2,976, 1,248, 521). The pay is a multiple of the stake
// (stake back inside it). Exact over all 65,536 sets (tools/simulate-pairingup.mjs). Pure functions only, so the simulator runs the same code as the game.
export const PEOPLE = 4;
export const SETS = 65536;
export const PEOPLE_NAMES = ['A', 'B', 'C', 'D'];

export const BAND_LABELS = ['Biggest pairing 0 or 1', 'Biggest pairing 2', 'Biggest pairing 3', 'Everyone paired, 1 way', 'Everyone paired, 2 ways', 'Everyone paired, 3 ways', 'Everyone paired, 4 ways', 'Everyone paired, 5 or 6 ways', 'Everyone paired, 7 to 9 ways', 'Everyone paired, 10 or more ways'];
/** Sets of links by band, counted in tools/simulate-pairingup.mjs. */
export const COUNTS = [105, 2912, 24696, 13032, 10800, 4992, 4254, 2976, 1248, 521];
/** Pay (a multiple of the stake) by band. 96.0000%: 62,914.56 = 0.96 x 65,536 over the ten counts. */
export const PAYS = [3, 1.5, 0.5, 0.6, 0.8, 1, 1.07, 1.9, 4.01, 17.7];
/** The Boost: the last three bands pay 1.94, 4.26 and 24.42, for a 102.0000% return (2,976 x 0.04 + 1,248 x 0.25 + 521 x 6.72 = 3,932.16 more). */
export const BOOST_PAYS = [3, 1.5, 0.5, 0.6, 0.8, 1, 1.07, 1.94, 4.26, 24.42];
/** The Wild table: the same 96% return, but a biggest pairing of 3 and everyone paired in just 1 or 2 ways (48,528 sets in 65,536) pay nothing. */
export const WILD_PAYS = [5, 3, 0, 0, 0, 1.5, 2.38, 3.97, 7.89, 27.6];
/** The Boost's Wild table: the same +0.04, +0.25 and +6.72, for an exact 102.0000%. */
export const BOOST_WILD_PAYS = [5, 3, 0, 0, 0, 1.5, 2.38, 4.01, 8.14, 34.32];

/** The jobs (a 4-bit mask) each person can do, from a set of links `n` (0 to 65,535: bits 0 to 3 are person A's jobs, 4 to 7 person B's, and so on). */
export const adjOf = (n) => [n & 15, (n >> 4) & 15, (n >> 8) & 15, (n >> 12) & 15];

/** The biggest matching, by augmenting paths: { size, pairs } with each pair [person, job]. */
export function maxMatching(adj) {
  const jobOwner = [-1, -1, -1, -1];
  const tryPerson = (p, seen) => {
    for (let j = 0; j < 4; j++) {
      if (!(adj[p] >> j & 1) || seen[j]) continue;
      seen[j] = true;
      if (jobOwner[j] < 0 || tryPerson(jobOwner[j], seen)) { jobOwner[j] = p; return true; }
    }
    return false;
  };
  let size = 0;
  for (let p = 0; p < PEOPLE; p++) if (tryPerson(p, [false, false, false, false])) size++;
  const pairs = [];
  jobOwner.forEach((p, j) => { if (p >= 0) pairs.push([p, j]); });
  pairs.sort((a, b) => a[0] - b[0]);
  return { size, pairs };
}

/** The number of different perfect matchings (ways to give every person a different job they are linked to): the permanent of the link matrix, by a bitmask count. */
export function perfectCount(adj) {
  const ways = new Array(16).fill(0);
  ways[0] = 1;
  for (let mask = 0; mask < 16; mask++) {
    if (!ways[mask]) continue;
    let used = 0;
    for (let m = mask; m; m &= m - 1) used++;
    if (used >= PEOPLE) continue;
    for (let j = 0; j < 4; j++) if ((adj[used] >> j & 1) && !(mask >> j & 1)) ways[mask | 1 << j] += ways[mask];
  }
  return ways[15];
}

/** The pay band 0 to 9. */
export function bandOf(adj) {
  const m = maxMatching(adj).size;
  if (m <= 1) return 0;
  if (m === 2) return 1;
  if (m === 3) return 2;
  const p = perfectCount(adj);
  return p === 1 ? 3 : p === 2 ? 4 : p === 3 ? 5 : p === 4 ? 6 : p <= 6 ? 7 : p <= 9 ? 8 : 9;
}

/** Units returned for a stake in units (whole ₿) and a set of links. Whole cents for whole-₿ stakes. */
export const returnFor = (stake, n, pays = PAYS) => Math.round(stake * pays[bandOf(adjOf(n))]);
