// Stable Marriage: three men (A, B, C) and three women (X, Y, Z). Each of the six ranks the three people on the other side, best first, at random: 6^6 = 46,656 equally likely sets of
// lists. A matching is stable when no man and woman would both rather be with each other than with their partners. The game runs the man-proposing Gale-Shapley method (each free man
// proposes to the best woman he has not tried; a woman keeps the best proposer so far) and counts the stable matchings (1, 2 or 3). The result is the pair (stable matchings, men who got their
// first choice in the Gale-Shapley result): 11 outcomes. Pays are multiples of the stake (stake back inside), exact over all lists (tools/simulate-stablematch.mjs). Pure functions only,
// so the simulator runs the same code as the game.
export const N = 3;
export const PROFILES = 46656;
export const MEN = ['A', 'B', 'C'];
export const WOMEN = ['X', 'Y', 'Z'];
/** The six rankings of three people, best first (indexes 0 to 2). */
export const PERMS = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
/** The 11 outcomes: [stable matchings, men with their first choice]. */
export const BANDS = [[1, 0], [1, 1], [1, 2], [1, 3], [2, 0], [2, 1], [2, 2], [2, 3], [3, 1], [3, 2], [3, 3]];

/** Sets of lists by outcome, in BANDS order, counted in tools/simulate-stablematch.mjs. */
export const COUNTS = [1188, 10332, 17496, 5064, 108, 1296, 5508, 4572, 36, 324, 732];
/** Pay (a multiple of the stake) by outcome. 96.0000%: 1,188 x 3 + 10,332 x 0.5 + 17,496 x 0.6 + 5,064 x 0.8 + 108 x 20 + 1,296 x 2 + 5,508 x 0.9 + 4,572 x 1 + 36 x 27.16 + 324 x 8 + 732 x 5 = 44,789.76 = 0.96 x 46,656. */
export const PAYS = [3, 0.5, 0.6, 0.8, 20, 2, 0.9, 1, 27.16, 8, 5];
/** The Boost: outcomes (2 stable, 0 first choices), (3, 1), (3, 2) and (3, 3) pay 28, 33.18, 11 and 6.02, for a 102.0000% return (108 x 8 + 36 x 6.02 + 324 x 3 + 732 x 1.02 = 2,799.36 more). */
export const BOOST_PAYS = [3, 0.5, 0.6, 0.8, 28, 2, 0.9, 1, 33.18, 11, 6.02];
/** The Wild table: the same 96% return, but one stable matching with 1 or 2 men on their first choice (27,828 sets in 46,656) pays nothing. */
export const WILD_PAYS = [5, 0, 0, 1.5, 15, 3, 1.5, 1.6, 29.59, 10, 8.01];
/** The Boost's Wild table: the same +8, +6.02, +3 and +1.02 on the same four outcomes, for an exact 102.0000%. */
export const BOOST_WILD_PAYS = [5, 0, 0, 1.5, 23, 3, 1.5, 1.6, 35.61, 13, 9.03];

/** Split a profile number n (0 to 46,655) into the men's rankings and the women's rankings, each an array of three arrays of three. */
export function profileOf(n) {
  const d = [];
  for (let i = 0; i < 6; i++) { d.push(PERMS[n % 6]); n = Math.floor(n / 6); }
  return { men: d.slice(0, 3), women: d.slice(3) };
}
/** rank[i][j]: the place person j holds on person i's list (0 = best). */
const ranksOf = (prefs) => prefs.map((p) => { const r = []; p.forEach((x, k) => { r[x] = k; }); return r; });

/** Man-proposing Gale-Shapley. Returns the steps { man, woman, result: 'held' | 'bumped' | 'rejected', bumped } and the matching (match[man] = woman). */
export function galeShapley({ men, women }) {
  const rw = ranksOf(women);
  const next = [0, 0, 0], hold = [-1, -1, -1], free = [0, 1, 2], steps = [];
  while (free.length) {
    const m = free.shift();
    const w = men[m][next[m]++];
    if (hold[w] < 0) { hold[w] = m; steps.push({ man: m, woman: w, result: 'held', bumped: -1 }); }
    else if (rw[w][m] < rw[w][hold[w]]) { const old = hold[w]; free.push(old); hold[w] = m; steps.push({ man: m, woman: w, result: 'bumped', bumped: old }); }
    else { free.push(m); steps.push({ man: m, woman: w, result: 'rejected', bumped: -1 }); }
  }
  const match = [];
  hold.forEach((m, w) => { match[m] = w; });
  return { steps, match };
}
/** Every stable matching, by brute force over the six matchings (match[man] = woman). */
export function stableMatchings({ men, women }) {
  const rm = ranksOf(men), rw = ranksOf(women);
  return PERMS.filter((m) => {
    const inv = []; m.forEach((w, i) => { inv[w] = i; });
    for (let i = 0; i < N; i++) for (let w = 0; w < N; w++) if (m[i] !== w && rm[i][w] < rm[i][m[i]] && rw[w][i] < rw[w][inv[w]]) return false;
    return true;
  });
}
/** The outcome of a profile: the Gale-Shapley run, the stable matchings, the men on their first choice and the band index. */
export function outcomeOf(n) {
  const p = profileOf(n);
  const gs = galeShapley(p);
  const stable = stableMatchings(p);
  const first = [0, 1, 2].filter((m) => gs.match[m] === p.men[m][0]).length;
  const band = BANDS.findIndex(([k, f]) => k === stable.length && f === first);
  return { profile: p, steps: gs.steps, match: gs.match, stable, first, band };
}

/** Units returned for a stake in units (whole ₿) and a profile number. Whole cents for whole-₿ stakes. */
export const returnFor = (stake, n, pays = PAYS) => Math.round(stake * pays[outcomeOf(n).band]);
