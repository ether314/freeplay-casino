// Exact check of Rope Knots: enumerates all 13!! = 135,135 ways to tie the 14 ends of seven ropes in pairs, counts the loops, and adds up what the number of loops pays. Independent checks:
// (1) the recurrence c(n, k) = c(n-1, k-1) + 2(n-1) c(n-1, k): the end of the new rope is tied either to its own other end (a new loop) or to one of the 2(n-1) other ends (joining two ropes into
// one longer rope), in exact BigInt; (2) the same counts are the coefficients of the polynomial x (x + 2) (x + 4) ... (x + 12); (3) one loop happens in 2^6 x 6! = 46,080 pairings, seven loops
// in 1; (4) the total number of pairings is 13!! = 135,135; (5) the expected number of loops is 1 + 1/3 + 1/5 + ... + 1/13 (summed from the counts, as an exact fraction). The rule and the
// pays come from js/games/ropeknots-math.js, the code the game runs.
import { ROPES, PAIRINGS, COUNTS, PAYS, BOOST_PAYS, WILD_PAYS, BOOST_WILD_PAYS, allChoices, pairingOf, loopsOf, returnFor } from '../js/games/ropeknots-math.js';

const count = Array(ROPES + 1).fill(0);
let n = 0, back = 0, boostBack = 0, wildBack = 0, boostWildBack = 0, tiesOk = true;
for (const ch of allChoices()) {
  n++;
  const pair = pairingOf(ch);
  const { ties, loops } = loopsOf(pair);
  count[loops.length]++;
  if (ties.length !== ROPES || pair.some((b, a) => b < 0 || pair[b] !== a || b === a) || loops.flat().length !== ROPES) tiesOk = false;
  back += returnFor(100, ch, PAYS);
  boostBack += returnFor(100, ch, BOOST_PAYS);
  wildBack += returnFor(100, ch, WILD_PAYS);
  boostWildBack += returnFor(100, ch, BOOST_WILD_PAYS);
}
// recurrence
let c = [1n]; // c(0, 0) = 1
for (let m = 1; m <= ROPES; m++) { const nx = new Array(m + 1).fill(0n); for (let k = 0; k <= m; k++) nx[k] = (k > 0 ? c[k - 1] || 0n : 0n) + BigInt(2 * (m - 1)) * (c[k] || 0n); c = nx; }
// polynomial x (x+2) ... (x+12)
let poly = [0n, 1n];
for (let j = 1; j < ROPES; j++) { const nx = new Array(poly.length + 1).fill(0n); poly.forEach((v, i) => { nx[i + 1] += v; nx[i] += BigInt(2 * j) * v; }); poly = nx; }
const recOk = count.every((v, i) => BigInt(v) === (c[i] || 0n)) && count.every((v, i) => BigInt(v) === (poly[i] || 0n));
const fact = (k) => { let r = 1; for (let i = 2; i <= k; i++) r *= i; return r; };
const okCount = n === PAIRINGS && count.every((v, i) => v === COUNTS[i]) && recOk && tiesOk && count[1] === 2 ** 6 * fact(6) && count[7] === 1 && count.reduce((a, b) => a + b) === PAIRINGS;
// expected loops: sum k c_k / 135135 = 1 + 1/3 + ... + 1/13
let numer = 0; count.forEach((v, k) => { numer += k * v; });
let h = 0; for (let j = 1; j <= 13; j += 2) h += 1 / j;
const expOk = Math.abs(numer / PAIRINGS - h) < 1e-12;
console.log(`pairings: ${n}; by loops 1..7: ${count.slice(1).join(', ')} (${okCount && expOk ? 'match the recurrence and the polynomial x(x+2)...(x+12); expected loops ' + (numer / PAIRINGS).toFixed(6) + ' = 1 + 1/3 + ... + 1/13' : 'MISMATCH'})`);
console.log(`Rope Knots return: ${((back / 100 / n) * 100).toFixed(4)}%  (exact over all ${n} pairings; pays ${PAYS.slice(1).join(', ')})`);
console.log(`Rope Knots Boost return: ${((boostBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_PAYS.slice(1).join(', ')})`);
console.log(`Rope Knots Wild return: ${((wildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${WILD_PAYS.slice(1).join(', ')})`);
console.log(`Rope Knots Boost Wild return: ${((boostWildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_WILD_PAYS.slice(1).join(', ')})`);
if (!okCount || !expOk || back !== PAIRINGS * 96 || boostBack !== PAIRINGS * 102 || wildBack !== back || boostWildBack !== boostBack) process.exit(1);
