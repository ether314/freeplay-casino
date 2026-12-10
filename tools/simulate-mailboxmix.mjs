// Exact check of Mailbox Mix: enumerates all 6! = 720 ways to put six letters into six mailboxes and counts the loops (cycles) each mix forms, then adds up what the count pays. Independent checks:
// (1) the unsigned Stirling numbers of the first kind by their recurrence c(n,k) = c(n-1,k-1) + (n-1) c(n-1,k) in BigInt, without looking at any mix: 120 / 274 / 225 / 85 / 15 / 1; (2) the coefficients of
// x (x+1) (x+2) (x+3) (x+4) (x+5), multiplied out; (3) the mean number of cycles is exactly the harmonic number H6 = 49/20 (the sum of k x count is 720 x 49/20 = 1,764); (4) the counts add up to 6!;
// (5) the lit boxes are one loop (each lit box holds a letter whose own box is also lit), the longest one. The rule and the pays come from js/games/mailboxmix-math.js, the code the game runs.
import { BOXES, MIXES, COUNTS, PAYS, BOOST_PAYS, WILD_PAYS, BOOST_WILD_PAYS, allMixes, cycleCount, cyclesOf, litAt } from '../js/games/mailboxmix-math.js';

const count = Array(BOXES).fill(0);
let n = 0, litOk = true;
for (const perm of allMixes()) {
  n++;
  const k = cycleCount(perm);
  count[k - 1]++;
  const lit = litAt(perm);
  const longest = Math.max(...cyclesOf(perm).map((c) => c.length));
  if (longest < 2 ? lit.length !== 0 : (lit.length !== longest || lit.some((b) => !lit.includes(perm[b])))) litOk = false;
}
const pays = { calm: PAYS, boost: BOOST_PAYS, wild: WILD_PAYS, boostWild: BOOST_WILD_PAYS };
const back = {};
for (const [name, tbl] of Object.entries(pays)) back[name] = count.reduce((s, c, k) => s + c * Math.round(100 * tbl[k]), 0);
// (1) Stirling recurrence
const c1 = [[1n]];
for (let m = 1; m <= BOXES; m++) { c1[m] = Array(m + 1).fill(0n); for (let k = 1; k <= m; k++) c1[m][k] = (c1[m - 1][k - 1] || 0n) + BigInt(m - 1) * (c1[m - 1][k] || 0n); }
const recOk = count.every((c, k) => BigInt(c) === c1[BOXES][k + 1]);
// (2) polynomial x (x+1) ... (x+5)
let poly = [1n];
for (let r = 0; r < BOXES; r++) { const nx = Array(poly.length + 1).fill(0n); poly.forEach((co, d) => { nx[d + 1] += co; nx[d] += co * BigInt(r); }); poly = nx; }
const polyOk = count.every((c, k) => BigInt(c) === poly[k + 1]) && poly[0] === 0n;
// (3) mean cycles = H6 = 49/20
const meanOk = count.reduce((s, c, k) => s + (k + 1) * c, 0) * 20 === MIXES * 49;
const okCount = n === MIXES && count.every((c, k) => c === COUNTS[k]) && recOk && polyOk && meanOk && litOk && count.reduce((a, b) => a + b) === MIXES;
console.log(`mixes: ${n}; by cycles 1..6: ${count.join(', ')} (${okCount ? 'match the Stirling numbers of the first kind by recurrence and by x(x+1)...(x+5); the mean is exactly 49/20; the lit boxes are the longest loop' : 'MISMATCH'})`);
console.log(`Mailbox Mix return: ${((back.calm / 100 / n) * 100).toFixed(4)}%  (exact over all ${n} mixes; pays ${PAYS.join(', ')})`);
console.log(`Mailbox Mix Boost return: ${((back.boost / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_PAYS.join(', ')})`);
console.log(`Mailbox Mix Wild return: ${((back.wild / 100 / n) * 100).toFixed(4)}%  (exact; pays ${WILD_PAYS.join(', ')})`);
console.log(`Mailbox Mix Boost Wild return: ${((back.boostWild / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_WILD_PAYS.join(', ')})`);
if (!okCount || back.calm !== MIXES * 96 || back.boost !== MIXES * 102 || back.wild !== back.calm || back.boostWild !== back.boost) process.exit(1);
