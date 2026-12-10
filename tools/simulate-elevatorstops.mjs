// Exact check of Elevator Stops: enumerates all 8^6 = 262,144 lists of floors pressed by six riders and adds up what the number of different floors pays. Independent checks: (1) the occupancy
// formula: lists with exactly k different floors are S(6,k) x 8!/(8-k)!, with the Stirling numbers of the second kind S(6,k) built by the recurrence S(n,k) = k S(n-1,k) + S(n-1,k-1) (1, 31, 90,
// 65, 15, 1); (2) inclusion-exclusion: the lists using exactly k floors are sum_j (-1)^(k-j) C(8,k) C(k,j) j^6, in exact BigInt; (3) the lists with one stop are the 8 where everyone
// presses the same button; (4) the counts add up to 8^6. The rule and the pays come from js/games/elevatorstops-math.js, the code the game runs.
import { RIDERS, FLOORS, LISTS, COUNTS, PAYS, BOOST_PAYS, WILD_PAYS, BOOST_WILD_PAYS, allLists, countOf, returnFor } from '../js/games/elevatorstops-math.js';

const count = Array(RIDERS + 1).fill(0);
let n = 0, back = 0, boostBack = 0, wildBack = 0, boostWildBack = 0;
for (const l of allLists()) {
  n++;
  count[countOf(l)]++;
  back += returnFor(100, l, PAYS);
  boostBack += returnFor(100, l, BOOST_PAYS);
  wildBack += returnFor(100, l, WILD_PAYS);
  boostWildBack += returnFor(100, l, BOOST_WILD_PAYS);
}
// Stirling numbers of the second kind
const S = [[1n]];
for (let m = 1; m <= RIDERS; m++) { S[m] = []; for (let k = 0; k <= m; k++) S[m][k] = BigInt(k) * (S[m - 1][k] || 0n) + (k > 0 ? S[m - 1][k - 1] || 0n : 0n); }
const falling = (k) => { let r = 1n; for (let i = 0; i < k; i++) r *= BigInt(FLOORS - i); return r; };
const stirOk = count.every((c, k) => k === 0 ? c === 0 : BigInt(c) === S[RIDERS][k] * falling(k));
// inclusion-exclusion
const C = (a, b) => { let r = 1n; for (let i = 0n; i < BigInt(b); i++) r = (r * (BigInt(a) - i)) / (i + 1n); return r; };
const ie = (k) => { let s = 0n; for (let j = 0; j <= k; j++) s += (((k - j) % 2) ? -1n : 1n) * C(FLOORS, k) * C(k, j) * BigInt(j) ** BigInt(RIDERS); return s; };
const ieOk = count.every((c, k) => k === 0 ? c === 0 : BigInt(c) === ie(k));
const okCount = n === LISTS && count.every((c, i) => c === COUNTS[i]) && stirOk && ieOk && count[1] === FLOORS && count.reduce((a, b) => a + b) === LISTS;
console.log(`lists: ${n}; by stops 1..6: ${count.slice(1).join(', ')} (${okCount ? 'match S(6,k) x 8!/(8-k)! and inclusion-exclusion; 8 lists with one stop' : 'MISMATCH'})`);
console.log(`Elevator Stops return: ${((back / 100 / n) * 100).toFixed(4)}%  (exact over all ${n} lists; pays ${PAYS.slice(1).join(', ')})`);
console.log(`Elevator Stops Boost return: ${((boostBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_PAYS.slice(1).join(', ')})`);
console.log(`Elevator Stops Wild return: ${((wildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${WILD_PAYS.slice(1).join(', ')})`);
console.log(`Elevator Stops Boost Wild return: ${((boostWildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_WILD_PAYS.slice(1).join(', ')})`);
if (!okCount || back !== LISTS * 96 || boostBack !== LISTS * 102 || wildBack !== back || boostWildBack !== boostBack) process.exit(1);
