// Exact check of Pairing Up: enumerates all 2^16 = 65,536 sets of links between four people and four jobs and adds up what the band of the biggest pairing pays. The game finds the biggest
// matching by augmenting paths and counts perfect matchings by a bitmask table. Independent checks, on every set: (1) the biggest matching is found again by brute force over every way to give
// each person a job or nothing (5^4 = 625 assignments, kept when no job is used twice and every pairing is a link); (2) Konig's theorem: the biggest matching equals the smallest vertex cover,
// found by brute force over all 2^8 sets of people and jobs; (3) the number of perfect matchings is found again as the permanent, by trying all 24 ways to line the four jobs up; (4) the bands are
// 105, 2,912, 24,696, 13,032, 10,800, 4,992, 4,254, 2,976, 1,248, 521. The rule and the pays come from js/games/pairingup-math.js, the code the game runs.
import { SETS, COUNTS, PAYS, BOOST_PAYS, WILD_PAYS, BOOST_WILD_PAYS, adjOf, maxMatching, perfectCount, bandOf, returnFor } from '../js/games/pairingup-math.js';

const perms = [];
{ const a = [0, 1, 2, 3]; (function go(k) { if (k === 4) { perms.push(a.slice()); return; } for (let i = k; i < 4; i++) { [a[k], a[i]] = [a[i], a[k]]; go(k + 1); [a[k], a[i]] = [a[i], a[k]]; } })(0); }
const brute = (adj) => {
  let best = 0;
  for (let n = 0; n < 625; n++) {
    let m = n, used = 0, count = 0, ok = true;
    for (let p = 0; p < 4; p++) { const j = m % 5; m = Math.floor(m / 5); if (j === 4) continue; if (!(adj[p] >> j & 1) || (used >> j & 1)) { ok = false; break; } used |= 1 << j; count++; }
    if (ok) best = Math.max(best, count);
  }
  return best;
};
const cover = (adj) => {
  let best = 8;
  for (let people = 0; people < 16; people++) for (let jobs = 0; jobs < 16; jobs++) {
    let ok = true;
    for (let p = 0; p < 4 && ok; p++) if (!(people >> p & 1) && (adj[p] & ~jobs & 15)) ok = false; // a link from an uncovered person must end at a covered job
    if (ok) { const size = people.toString(2).split('1').length - 1 + (jobs.toString(2).split('1').length - 1); best = Math.min(best, size); }
  }
  return best;
};
const permanent = (adj) => perms.filter((q) => q.every((j, p) => adj[p] >> j & 1)).length;
const band = Array(10).fill(0);
let back = 0, boostBack = 0, wildBack = 0, boostWildBack = 0, matchOk = true, konigOk = true, permOk = true;
for (let n = 0; n < SETS; n++) {
  const adj = adjOf(n);
  const m = maxMatching(adj).size;
  if (brute(adj) !== m) matchOk = false;
  if (cover(adj) !== m) konigOk = false;
  if (permanent(adj) !== perfectCount(adj)) permOk = false;
  band[bandOf(adj)]++;
  back += returnFor(100, n);
  boostBack += returnFor(100, n, BOOST_PAYS);
  wildBack += returnFor(100, n, WILD_PAYS);
  boostWildBack += returnFor(100, n, BOOST_WILD_PAYS);
}
const okCount = band.every((c, i) => c === COUNTS[i]) && COUNTS.reduce((a, b) => a + b) === SETS;
console.log(`sets: ${SETS}; by band: ${band.join(', ')} (${okCount ? 'match' : 'MISMATCH'}); brute-force matching agrees: ${matchOk ? 'yes' : 'NO'}; Konig (biggest matching = smallest vertex cover) holds: ${konigOk ? 'yes' : 'NO'}; perfect matchings = permanent: ${permOk ? 'yes' : 'NO'}`);
console.log(`Pairing Up return: ${((back / 100 / SETS) * 100).toFixed(4)}%  (exact over all ${SETS} sets; pays ${PAYS.join(', ')})`);
console.log(`Pairing Up Boost return: ${((boostBack / 100 / SETS) * 100).toFixed(4)}%  (exact; pays ${BOOST_PAYS.join(', ')})`);
console.log(`Pairing Up Wild return: ${((wildBack / 100 / SETS) * 100).toFixed(4)}%  (exact; pays ${WILD_PAYS.join(', ')})`);
console.log(`Pairing Up Boost Wild return: ${((boostWildBack / 100 / SETS) * 100).toFixed(4)}%  (exact; pays ${BOOST_WILD_PAYS.join(', ')})`);
if (!okCount || !matchOk || !konigOk || !permOk || back !== SETS * 96 || boostBack !== SETS * 102 || wildBack !== back || boostWildBack !== boostBack) process.exit(1);
