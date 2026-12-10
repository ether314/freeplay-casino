// Exact check of Stable Marriage: enumerates all 6^6 = 46,656 sets of rankings (three men rank three women and three women rank three men), runs man-proposing Gale-Shapley, finds every stable
// matching by brute force over the six matchings, and adds up what the pair (stable matchings, men on their first choice in the Gale-Shapley result) pays. Independent checks: (1) the Gale-
// Shapley matching is stable and is the best stable matching for every man at once (man-optimal: no stable matching gives any man a better partner), on every set; (2) the number of stable
// matchings is 1 exactly when the man-proposing result equals the woman-proposing result (the same method with the sides swapped, written separately here), on every set; (3) the sides are
// symmetric: the count of sets with k stable matchings is the same however it is read (1: 34,080, 2: 11,484, 3: 1,092); (4) every set has at least one stable matching; (5) the 11 band counts
// add up to 6^6. The rule and the pays come from js/games/stablematch-math.js, the code the game runs.
import { N, PROFILES, BANDS, COUNTS, PAYS, BOOST_PAYS, WILD_PAYS, BOOST_WILD_PAYS, profileOf, galeShapley, stableMatchings, outcomeOf, returnFor } from '../js/games/stablematch-math.js';

const count = Array(BANDS.length).fill(0);
const byK = [0, 0, 0, 0];
let n = 0, back = 0, boostBack = 0, wildBack = 0, boostWildBack = 0, gsStable = true, manOpt = true, womanIff = true, atLeastOne = true;
// woman-proposing, written separately (not through galeShapley): women propose, men keep the best
const womanProposing = ({ men, women }) => {
  const rank = men.map((p) => { const r = []; p.forEach((w, k) => { r[w] = k; }); return r; });
  const nextW = [0, 0, 0], held = [-1, -1, -1]; let queue = [0, 1, 2];
  while (queue.length) {
    const w = queue.shift();
    const m = women[w][nextW[w]++];
    if (held[m] < 0) held[m] = w;
    else if (rank[m][w] < rank[m][held[m]]) { queue.push(held[m]); held[m] = w; }
    else queue.push(w);
  }
  return held; // held[man] = woman
};
for (let id = 0; id < PROFILES; id++) {
  n++;
  const o = outcomeOf(id);
  count[o.band]++;
  byK[o.stable.length]++;
  const key = (m) => m.join('');
  if (!o.stable.some((m) => key(m) === key(o.match))) gsStable = false;
  const rank = o.profile.men.map((p) => { const r = []; p.forEach((w, k) => { r[w] = k; }); return r; });
  for (const m of o.stable) for (let i = 0; i < N; i++) if (rank[i][m[i]] < rank[i][o.match[i]]) manOpt = false;
  if (o.stable.length < 1) atLeastOne = false;
  const wp = womanProposing(o.profile);
  if ((o.stable.length === 1) !== (key(wp) === key(o.match))) womanIff = false;
  back += returnFor(100, id, PAYS);
  boostBack += returnFor(100, id, BOOST_PAYS);
  wildBack += returnFor(100, id, WILD_PAYS);
  boostWildBack += returnFor(100, id, BOOST_WILD_PAYS);
}
const okCount = n === PROFILES && count.every((c, i) => c === COUNTS[i]) && count.reduce((a, b) => a + b) === PROFILES && byK[1] === 34080 && byK[2] === 11484 && byK[3] === 1092 && gsStable && manOpt && womanIff && atLeastOne;
console.log(`sets of lists: ${n}; by (stable matchings, first choices) ${BANDS.map((b) => b.join('/')).join(' ')}: ${count.join(', ')} (${okCount ? 'match; Gale-Shapley is stable and man-optimal on every set, one stable matching exactly when the two proposing sides agree' : 'MISMATCH'}); by stable matchings 1, 2, 3: ${byK.slice(1).join(', ')}`);
console.log(`Stable Marriage return: ${((back / 100 / n) * 100).toFixed(4)}%  (exact over all ${n} sets; pays ${PAYS.join(', ')})`);
console.log(`Stable Marriage Boost return: ${((boostBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_PAYS.join(', ')})`);
console.log(`Stable Marriage Wild return: ${((wildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${WILD_PAYS.join(', ')})`);
console.log(`Stable Marriage Boost Wild return: ${((boostWildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_WILD_PAYS.join(', ')})`);
if (!okCount || back !== PROFILES * 96 || boostBack !== PROFILES * 102 || wildBack !== back || boostWildBack !== boostBack) process.exit(1);
