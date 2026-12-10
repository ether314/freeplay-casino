// Exact check of Longest Climb: enumerates all 9! = 362,880 orders of the tiles 1 to 9 and adds up what the longest climb (longest increasing subsequence) pays. Independent checks: (1) the Robinson-
// Schensted-Knuth correspondence: the number of orders whose longest climb is k equals the sum, over partitions of 9 with first row k, of (f^lambda)^2, where f^lambda is the number of standard Young
// tableaux, computed here by the hook length formula; this gives 1, 4,861, 89,497, 167,449, 83,029, 16,465, 1,513, 64, 1 without looking at any order; (2) a second climb finder, patience sorting with
// binary search, agrees on the length of every order; (3) the picks the game lights are a real increasing subsequence of that length in every order; (4) the counts add up to 9!. The rule
// and the pays come from js/games/longestclimb-math.js, the code the game runs.
import { TILES, ORDERS, COUNTS, PAYS, BOOST_PAYS, WILD_PAYS, BOOST_WILD_PAYS, allRows, longestClimb, returnFor } from '../js/games/longestclimb-math.js';

const patience = (row) => {
  const tails = [];
  for (const x of row) { let lo = 0, hi = tails.length; while (lo < hi) { const m = (lo + hi) >> 1; if (tails[m] < x) lo = m + 1; else hi = m; } tails[lo] = x; }
  return tails.length;
};
const count = Array(TILES + 1).fill(0);
let n = 0, back = 0, boostBack = 0, wildBack = 0, boostWildBack = 0, patOk = true, picksOk = true;
for (const row of allRows()) {
  n++;
  const c = longestClimb(row);
  count[c.length]++;
  if (patience(row) !== c.length) patOk = false;
  if (c.picks.length !== c.length || c.picks.some((p, i) => i > 0 && (p <= c.picks[i - 1] || row[p] <= row[c.picks[i - 1]]))) picksOk = false;
  back += returnFor(100, row, PAYS);
  boostBack += returnFor(100, row, BOOST_PAYS);
  wildBack += returnFor(100, row, WILD_PAYS);
  boostWildBack += returnFor(100, row, BOOST_WILD_PAYS);
}
// RSK: sum of (f^lambda)^2 over partitions of 9 by first row, f by the hook length formula
const fact = (k) => { let r = 1n; for (let i = 2n; i <= BigInt(k); i++) r *= i; return r; };
const partitions = (m, max = m) => { if (m === 0) return [[]]; const out = []; for (let k = Math.min(m, max); k >= 1; k--) for (const p of partitions(m - k, k)) out.push([k, ...p]); return out; };
const hook = (lam) => { let prod = 1n; const conj = lam[0] ? Array.from({ length: lam[0] }, (_, j) => lam.filter((r) => r > j).length) : []; lam.forEach((r, i) => { for (let j = 0; j < r; j++) prod *= BigInt(r - j - 1 + conj[j] - i - 1 + 1); }); return fact(TILES) / prod; };
const rsk = Array(TILES + 1).fill(0n);
for (const lam of partitions(TILES)) { const f = hook(lam); rsk[lam[0]] += f * f; }
const rskOk = rsk.every((c, i) => Number(c) === count[i]) || false;
const okCount = n === ORDERS && count.every((c, i) => c === COUNTS[i]) && rskOk && patOk && picksOk && count.reduce((a, b) => a + b) === ORDERS;
console.log(`orders: ${n}; by longest climb 1..9: ${count.slice(1).join(', ')} (${okCount ? 'match the Robinson-Schensted count and the patience-sorting length on every order' : 'MISMATCH'})`);
console.log(`Longest Climb return: ${((back / 100 / n) * 100).toFixed(4)}%  (exact over all ${n} orders; pays ${PAYS.slice(1).join(', ')})`);
console.log(`Longest Climb Boost return: ${((boostBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_PAYS.slice(1).join(', ')})`);
console.log(`Longest Climb Wild return: ${((wildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${WILD_PAYS.slice(1).join(', ')})`);
console.log(`Longest Climb Boost Wild return: ${((boostWildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_WILD_PAYS.slice(1).join(', ')})`);
if (!okCount || back !== ORDERS * 96 || boostBack !== ORDERS * 102 || wildBack !== back || boostWildBack !== boostBack) process.exit(1);
