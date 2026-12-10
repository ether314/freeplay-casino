// Exact check of Coin Towers: enumerates all 6^6 = 46,656 drops of six coins onto six piles, plays Bulgarian solitaire (one coin from every pile makes a new pile) to the staircase 3-2-1, and
// adds up what the number of rounds pays. Independent checks: (1) the partition graph: the 11 partitions of 6 are the only states; the number of drops that give a partition with part sizes
// lambda and multiplicities m is 6!/prod(lambda_i!) x 6!/((6 - length)! x prod(m_j!)) (which pile gets which coins), and the rounds of each partition come from walking the 11-state graph
// separately; summing the drop counts by rounds must match the enumeration; (2) 3-2-1 is the only fixed point and every partition reaches it in at most 6 = k^2 - k rounds (k = 3), the
// known bound; (3) the counts are 7,200, 450, 7,380, 12,606, 1,020, 1,800, 16,200 and add up to 6^6. The rule and the pays come from js/games/cointowers-math.js, the code the game runs.
import { COINS, PILES, DROPS, COUNTS, PAYS, BOOST_PAYS, WILD_PAYS, BOOST_WILD_PAYS, allDrops, play, round, isStairs, returnFor } from '../js/games/cointowers-math.js';

const count = Array(7).fill(0);
let n = 0, back = 0, boostBack = 0, wildBack = 0, boostWildBack = 0, maxRounds = 0;
for (const d of allDrops()) {
  n++;
  const r = play(d).rounds;
  count[r]++;
  maxRounds = Math.max(maxRounds, r);
  back += returnFor(100, d, PAYS);
  boostBack += returnFor(100, d, BOOST_PAYS);
  wildBack += returnFor(100, d, WILD_PAYS);
  boostWildBack += returnFor(100, d, BOOST_WILD_PAYS);
}
// the partition graph
const parts = (m, max = m) => { if (m === 0) return [[]]; const out = []; for (let k = Math.min(m, max); k >= 1; k--) for (const p of parts(m - k, k)) out.push([k, ...p]); return out; };
const fact = (k) => { let r = 1; for (let i = 2; i <= k; i++) r *= i; return r; };
const all = parts(COINS);
const roundsFrom = (p) => { let s = p, r = 0; const seen = new Set(); while (!isStairs(s)) { const key = s.join(); if (seen.has(key)) return -1; seen.add(key); s = round(s); r++; } return r; };
const byRounds = Array(7).fill(0);
let fixed = 0;
for (const p of all) {
  const mult = {}; p.forEach((v) => { mult[v] = (mult[v] || 0) + 1; });
  const coinWays = fact(COINS) / p.reduce((a, v) => a * fact(v), 1);
  const pileWays = fact(PILES) / (fact(PILES - p.length) * Object.values(mult).reduce((a, m) => a * fact(m), 1));
  const r = roundsFrom(p);
  if (r < 0 || r > 6) { byRounds[6] = -1e9; continue; }
  byRounds[r] += coinWays * pileWays;
  if (isStairs(round(p)) || (isStairs(p) && isStairs(round(p)))) fixed += isStairs(p) ? 1 : 0;
}
const graphOk = byRounds.every((c, i) => c === count[i]) && all.length === 11 && fixed === 1;
const okCount = n === DROPS && count.every((c, i) => c === COUNTS[i]) && graphOk && maxRounds === 6 && count.reduce((a, b) => a + b) === DROPS;
console.log(`drops: ${n}; by rounds 0..6: ${count.join(', ')} (${okCount ? 'match the 11-partition graph; 3-2-1 is the only fixed point; the longest is 6 rounds' : 'MISMATCH'})`);
console.log(`Coin Towers return: ${((back / 100 / n) * 100).toFixed(4)}%  (exact over all ${n} drops; pays ${PAYS.join(', ')})`);
console.log(`Coin Towers Boost return: ${((boostBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_PAYS.join(', ')})`);
console.log(`Coin Towers Wild return: ${((wildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${WILD_PAYS.join(', ')})`);
console.log(`Coin Towers Boost Wild return: ${((boostWildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_WILD_PAYS.join(', ')})`);
if (!okCount || back !== DROPS * 96 || boostBack !== DROPS * 102 || wildBack !== back || boostWildBack !== boostBack) process.exit(1);
