// Exact check of Tile Spiral: enumerates all 9! = 362,880 boards (the tiles 1 to 9 on a 3x3 grid), reads each in spiral order and counts the ascents, and adds up what the count pays. Independent
// checks: (1) the Eulerian numbers by their recurrence A(n,k) = (k+1) A(n-1,k) + (n-k) A(n-1,k-1) give 1, 502, 14,608, 88,234, 156,190, 88,234, 14,608, 502, 1 for n = 9 without looking at any
// board; (2) Worpitzky's identity: sum over k of A(n,k) C(x+k, n) = x^n, checked at x = 1..9 in exact BigInt; (3) the symmetry A(n,k) = A(n,n-1-k): the counts of k and 8-k ascents are equal
// (reading backwards turns ascents into descents); (4) the spiral order is a permutation of the nine cells, so the count does not depend on which order is used (the row-by-row reading gives the
// same counts). The rule and the pays come from js/games/tilespiral-math.js, the code the game runs.
import { TILES, BOARDS, SPIRAL, COUNTS, PAYS, BOOST_PAYS, WILD_PAYS, BOOST_WILD_PAYS, allBoards, ascentCount, returnFor } from '../js/games/tilespiral-math.js';

const count = Array(TILES).fill(0);
const rowCount = Array(TILES).fill(0);
let n = 0, back = 0, boostBack = 0, wildBack = 0, boostWildBack = 0;
for (const b of allBoards()) {
  n++;
  count[ascentCount(b)]++;
  let k = 0; for (let i = 0; i < TILES - 1; i++) if (b[i] < b[i + 1]) k++;
  rowCount[k]++;
  back += returnFor(100, b, PAYS);
  boostBack += returnFor(100, b, BOOST_PAYS);
  wildBack += returnFor(100, b, WILD_PAYS);
  boostWildBack += returnFor(100, b, BOOST_WILD_PAYS);
}
// Eulerian numbers by recurrence
let A = [[1n]];
for (let m = 2; m <= TILES; m++) { const prev = A[A.length - 1]; const row = []; for (let k = 0; k < m; k++) row.push(BigInt(k + 1) * (prev[k] || 0n) + BigInt(m - k) * (k > 0 ? prev[k - 1] || 0n : 0n)); A.push(row); }
const E = A[TILES - 1];
const eulerOk = E.length === TILES && E.every((v, k) => Number(v) === count[k]);
// Worpitzky: x^n = sum_k A(n,k) C(x+k, n)
const C = (a, b) => { if (b < 0 || a < b) return 0n; let r = 1n; for (let i = 0n; i < BigInt(b); i++) r = (r * (BigInt(a) - i)) / (i + 1n); return r; };
let worp = true;
for (let x = 1; x <= TILES; x++) { let s = 0n; E.forEach((v, k) => { s += v * C(x + k, TILES); }); if (s !== BigInt(x) ** BigInt(TILES)) worp = false; }
const symOk = count.every((c, k) => c === count[TILES - 1 - k]);
const rowOk = rowCount.every((c, k) => c === count[k]);
const okCount = n === BOARDS && count.every((c, k) => c === COUNTS[k]) && eulerOk && worp && symOk && rowOk && new Set(SPIRAL).size === 9 && count.reduce((a, b) => a + b) === BOARDS;
console.log(`boards: ${n}; by ascents 0..8: ${count.join(', ')} (${okCount ? 'match the Eulerian recurrence and Worpitzky\'s identity; symmetric; the row-by-row reading gives the same counts' : 'MISMATCH'})`);
console.log(`Tile Spiral return: ${((back / 100 / n) * 100).toFixed(4)}%  (exact over all ${n} boards; pays ${PAYS.join(', ')})`);
console.log(`Tile Spiral Boost return: ${((boostBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_PAYS.join(', ')})`);
console.log(`Tile Spiral Wild return: ${((wildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${WILD_PAYS.join(', ')})`);
console.log(`Tile Spiral Boost Wild return: ${((boostWildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_WILD_PAYS.join(', ')})`);
if (!okCount || back !== BOARDS * 96 || boostBack !== BOARDS * 102 || wildBack !== back || boostWildBack !== boostBack) process.exit(1);
