// Exact check of Domino Links: enumerates all 3^10 = 59,049 deals of five dominoes with colored ends, finds the links between neighbors, and adds up what the pair (longest chain, links) pays.
// Independent checks: (1) a dynamic program over the five dominoes carrying (color of the last right end, current run, best run, links) in exact BigInt, written separately, must give the same
// counts per outcome; (2) the number of links k in 4 joins is binomial: C(4,k) x 2^(4-k) x 3^6 (each join matches with 1 of 3 colors, and six of the ten ends are otherwise free): 11,664, 23,328,
// 17,496, 5,832, 729; (3) every count is a multiple of 729 = 3^6; (4) the 7 outcomes are the only (chain, links) pairs that can occur. The rule and the pays come from js/games/dominolinks-math.js,
// the code the game runs.
import { DEALS, BANDS, COUNTS, PAYS, BOOST_PAYS, WILD_PAYS, BOOST_WILD_PAYS, outcomeOf, returnFor } from '../js/games/dominolinks-math.js';

const count = Array(BANDS.length).fill(0);
const byLinks = [0, 0, 0, 0, 0];
const pairs = new Set();
let n = 0, back = 0, boostBack = 0, wildBack = 0, boostWildBack = 0;
for (let id = 0; id < DEALS; id++) {
  n++;
  const o = outcomeOf(id);
  count[o.band]++;
  byLinks[o.count]++;
  pairs.add(`${o.chain}/${o.count}`);
  back += returnFor(100, id, PAYS);
  boostBack += returnFor(100, id, BOOST_PAYS);
  wildBack += returnFor(100, id, WILD_PAYS);
  boostWildBack += returnFor(100, id, BOOST_WILD_PAYS);
}
// dynamic program over the dominoes: state = (last right color, run, best, links)
let dp = new Map();
for (let l = 0; l < 3; l++) for (let r = 0; r < 3; r++) dp.set(`${r},0,0,0`, (dp.get(`${r},0,0,0`) || 0n) + 1n);
for (let i = 1; i < 5; i++) {
  const nx = new Map();
  for (const [k, c] of dp) {
    const [last, run, best, links] = k.split(',').map(Number);
    for (let l = 0; l < 3; l++) for (let r = 0; r < 3; r++) {
      const hit = last === l;
      const run2 = hit ? run + 1 : 0;
      const key = `${r},${run2},${Math.max(best, run2)},${links + (hit ? 1 : 0)}`;
      nx.set(key, (nx.get(key) || 0n) + c);
    }
  }
  dp = nx;
}
const dpCount = Array(BANDS.length).fill(0n);
for (const [k, c] of dp) { const [, , best, links] = k.split(',').map(Number); const b = BANDS.findIndex(([ch, li]) => ch === best && li === links); dpCount[b] += c; }
const dpOk = dpCount.every((c, i) => Number(c) === count[i]);
const C = (a, b) => { let r = 1; for (let i = 0; i < b; i++) r = (r * (a - i)) / (i + 1); return r; };
const binOk = byLinks.every((c, k) => c === C(4, k) * 2 ** (4 - k) * 3 ** 6);
const okCount = n === DEALS && count.every((c, i) => c === COUNTS[i]) && dpOk && binOk && count.every((c) => c % 729 === 0) && pairs.size === BANDS.length && !count.includes(0) && count.reduce((a, b) => a + b) === DEALS;
console.log(`deals: ${n}; by (chain, links) ${BANDS.map((b) => b.join('/')).join(' ')}: ${count.join(', ')} (${okCount ? 'match the dynamic program and the binomial link counts; all multiples of 729' : 'MISMATCH'})`);
console.log(`Domino Links return: ${((back / 100 / n) * 100).toFixed(4)}%  (exact over all ${n} deals; pays ${PAYS.join(', ')})`);
console.log(`Domino Links Boost return: ${((boostBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_PAYS.join(', ')})`);
console.log(`Domino Links Wild return: ${((wildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${WILD_PAYS.join(', ')})`);
console.log(`Domino Links Boost Wild return: ${((boostWildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_WILD_PAYS.join(', ')})`);
if (!okCount || back !== DEALS * 96 || boostBack !== DEALS * 102 || wildBack !== back || boostWildBack !== boostBack) process.exit(1);
