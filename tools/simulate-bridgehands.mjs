// Exact check of Bridge Hands: enumerates all C(52,5) = 2,598,960 five-card hands and adds up what the suit shape pays. Independent checks: (1) the composition count: for each way to split 5
// cards over the four suits (a, b, c, d), the hands are C(13,a) C(13,b) C(13,c) C(13,d), added by shape, with no hand looked at; (2) the generating function (1 + x)^13 raised to the 4th power
// by polynomial multiplication per suit gives the same totals as the coefficient of x^5 (2,598,960); (3) the six shapes are the only partitions of 5 into at most 4 parts; (4) a flush hand
// is a 5-0-0-0 hand: 4 x C(13,5) = 5,148. The rule and the pays come from js/games/bridgehands-math.js, the code the game runs.
import { HANDS, SHAPES, COUNTS, PAYS, BOOST_PAYS, WILD_PAYS, BOOST_WILD_PAYS, shapeIndex } from '../js/games/bridgehands-math.js';

const count = Array(SHAPES.length).fill(0);
let n = 0, back = 0, boostBack = 0, wildBack = 0, boostWildBack = 0;
const pay = (tbl, i) => Math.round(100 * tbl[i]);
for (let a = 0; a < 48; a++) for (let b = a + 1; b < 49; b++) for (let c = b + 1; c < 50; c++) for (let d = c + 1; d < 51; d++) for (let e = d + 1; e < 52; e++) {
  const s = shapeIndex([a, b, c, d, e]);
  n++; count[s]++;
}
for (let i = 0; i < SHAPES.length; i++) { back += count[i] * pay(PAYS, i); boostBack += count[i] * pay(BOOST_PAYS, i); wildBack += count[i] * pay(WILD_PAYS, i); boostWildBack += count[i] * pay(BOOST_WILD_PAYS, i); }
// composition counts
const C = (m, k) => { let r = 1n; for (let i = 0n; i < BigInt(k); i++) r = (r * (BigInt(m) - i)) / (i + 1n); return r; };
const comp = {};
for (let a = 0; a <= 5; a++) for (let b = 0; b <= 5 - a; b++) for (let c = 0; c <= 5 - a - b; c++) { const d = 5 - a - b - c; const key = [a, b, c, d].sort((x, y) => y - x).join('-'); comp[key] = (comp[key] || 0n) + C(13, a) * C(13, b) * C(13, c) * C(13, d); }
const compOk = SHAPES.every((s, i) => Number(comp[s]) === count[i]) && Object.keys(comp).length === SHAPES.length;
// generating function: (sum_k C(13,k) x^k)^4, coefficient of x^5
let poly = [1n];
const one = Array.from({ length: 14 }, (_, k) => C(13, k));
for (let s = 0; s < 4; s++) { const nx = new Array(poly.length + 13).fill(0n); poly.forEach((v, i) => one.forEach((w, j) => { nx[i + j] += v * w; })); poly = nx; }
const gfOk = Number(poly[5]) === HANDS && Number(C(52, 5)) === HANDS;
const okCount = n === HANDS && count.every((c, i) => c === COUNTS[i]) && compOk && gfOk && count[5] === 4 * Number(C(13, 5));
console.log(`hands: ${n}; by shape ${SHAPES.join(' ')}: ${count.join(', ')} (${okCount ? 'match the composition counts and the generating function; a flush is 4 x C(13,5) = 5,148' : 'MISMATCH'})`);
console.log(`Bridge Hands return: ${((back / 100 / n) * 100).toFixed(4)}%  (exact over all ${n} hands; pays ${PAYS.join(', ')})`);
console.log(`Bridge Hands Boost return: ${((boostBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_PAYS.join(', ')})`);
console.log(`Bridge Hands Wild return: ${((wildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${WILD_PAYS.join(', ')})`);
console.log(`Bridge Hands Boost Wild return: ${((boostWildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_WILD_PAYS.join(', ')})`);
if (!okCount || back !== HANDS * 96 || boostBack !== HANDS * 102 || wildBack !== back || boostWildBack !== boostBack) process.exit(1);
