// Exact check of Heads Row: enumerates all 2^8 = 256 flips of eight coins, finds the longest row of heads side by side and adds up what each flip pays. Independent checks: (1) the counts agree with the
// recurrence for binary strings with no run of k + 1 heads, f_k(n) = f_k(n-1) + ... + f_k(n-k-1) (and 2^n for n <= k), in BigInt, without looking at a flip: the flips with a longest row of exactly k number
// f_k(8) - f_(k-1)(8); (2) the same counts by a dynamic program over the eight coins (state: current row, longest row); (3) the lit coins are one row of heads of the longest length, all heads, first such row
// (none when all are tails). The rule and the pays come from js/games/headsrow-math.js, the code the game runs.
import { ROLLS, HANDS, COUNTS, PAYS, BOOST_PAYS, WILD_PAYS, BOOST_WILD_PAYS, handOf, rowOf, rollOf, scoringAt, returnFor } from '../js/games/headsrow-math.js';


const count = Array(HANDS.length).fill(0);
let n = 0, back = 0, boostBack = 0, wildBack = 0, boostWildBack = 0, litOk = true;
for (let id = 0; id < ROLLS; id++) {
  n++;
  const d = rollOf(id);
  const h = handOf(d);
  count[h]++;
  const lit = scoringAt(d);
  { const c = rowOf(d); if (lit.length !== c.len || lit.some((p, j2) => p !== c.start + j2 || d[p] !== 2) || c.len !== h) litOk = false; }
  back += returnFor(100, id, PAYS);
  boostBack += returnFor(100, id, BOOST_PAYS);
  wildBack += returnFor(100, id, WILD_PAYS);
  boostWildBack += returnFor(100, id, BOOST_WILD_PAYS);
}
// f_k(n): strings of n coins with no run of k + 1 heads
const f = (k, n) => { const memo = []; const g = (m) => { if (m < 0) return 0n; if (memo[m] !== undefined) return memo[m]; let r; if (m <= k) r = 2n ** BigInt(m); else { r = 0n; for (let j = 1; j <= k + 1; j++) r += g(m - j); } return (memo[m] = r); }; return g(n); };
const byRec = [];
for (let k = 0; k <= 8; k++) byRec.push(f(k, 8) - (k > 0 ? f(k - 1, 8) : 0n));
let st = new Map([['0,0', 1n]]);
for (let pos = 0; pos < 8; pos++) {
  const nx = new Map();
  for (const [key, v] of st) {
    const [cur, best] = key.split(',').map(Number);
    const tails = `0,${best}`; nx.set(tails, (nx.get(tails) || 0n) + v);
    const heads = `${cur + 1},${Math.max(best, cur + 1)}`; nx.set(heads, (nx.get(heads) || 0n) + v);
  }
  st = nx;
}
const byDp = Array(9).fill(0n); for (const [key, v] of st) byDp[Number(key.split(',')[1])] += v;
const mnOk = byRec.every((w, k) => w === BigInt(COUNTS[k]) && byDp[k] === w);
const okCount = n === ROLLS && count.every((c, i) => c === COUNTS[i]) && mnOk && litOk && count.reduce((a, b) => a + b) === ROLLS;
console.log(`rolls: ${n}; by longest row of heads (${HANDS.join(' | ')}): ${count.join(', ')} (${okCount ? 'match the no-long-run recurrence and the dynamic program; the lit coins are the longest row of heads' : 'MISMATCH'})`);
console.log(`Heads Row return: ${((back / 100 / n) * 100).toFixed(4)}%  (exact over all ${n} rolls; pays ${PAYS.join(', ')})`);
console.log(`Heads Row Boost return: ${((boostBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_PAYS.join(', ')})`);
console.log(`Heads Row Wild return: ${((wildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${WILD_PAYS.join(', ')})`);
console.log(`Heads Row Boost Wild return: ${((boostWildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_WILD_PAYS.join(', ')})`);
if (!okCount || back !== ROLLS * 96 || boostBack !== ROLLS * 102 || wildBack !== back || boostWildBack !== boostBack) process.exit(1);
