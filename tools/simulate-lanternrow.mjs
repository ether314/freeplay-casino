// Exact check of Lantern Row: enumerates all 2^12 = 4,096 rows of twelve lanterns (lit or dark), finds the longest run of dark lanterns, and adds up what its band pays. Independent checks: (1) a
// recurrence: the number of binary strings of length n with no run of k+1 dark lanterns is a(n) = a(n-1) + a(n-2) + ... + a(n-k-1) (the string ends in a lit lantern preceded by 0 to k dark ones),
// with a(m) = 2^m for m <= k; the rows whose longest gap is exactly g are a_g(12) - a_(g-1)(12), in exact BigInt; (2) the rows with a gap of at least 9 number 2^12 - a_8(12) = 20, by the same recurrence; (3) the counts are 377, 1,328, 1,167, 653, 315, 144, 64, 28, 20; (4) the picks lit by the game are a real
// all-dark stretch of that length. The rule and the pays come from js/games/lanternrow-math.js, the code the game runs.
import { LANTERNS, ROWS, BANDS, COUNTS, PAYS, BOOST_PAYS, WILD_PAYS, BOOST_WILD_PAYS, allRows, longestDark, bandOf, returnFor } from '../js/games/lanternrow-math.js';

const count = Array(BANDS.length).fill(0);
const byLen = Array(LANTERNS + 1).fill(0);
let n = 0, back = 0, boostBack = 0, wildBack = 0, boostWildBack = 0, gapOk = true;
for (const row of allRows()) {
  n++;
  const g = longestDark(row);
  byLen[g.length]++;
  count[bandOf(g.length)]++;
  if (g.length > 0 && row.slice(g.start, g.start + g.length).some((v) => v !== 0)) gapOk = false;
  back += returnFor(100, row, PAYS);
  boostBack += returnFor(100, row, BOOST_PAYS);
  wildBack += returnFor(100, row, WILD_PAYS);
  boostWildBack += returnFor(100, row, BOOST_WILD_PAYS);
}
// a_k(m): strings of length m with no run of k+1 dark lanterns
const a = (k, m) => { const f = [1n]; for (let i = 1; i <= m; i++) { let s = 0n; for (let j = 0; j <= k && j < i; j++) s += f[i - 1 - j]; if (i <= k) s = 2n ** BigInt(i); f.push(s); } return f[m]; };
// check the recurrence base: a_k(m) = 2^m for m <= k, and the next value subtracts the one all-dark string
const exact = Array.from({ length: LANTERNS + 1 }, (_, g) => (g === 0 ? a(0, LANTERNS) : a(g, LANTERNS) - a(g - 1, LANTERNS)));
const recOk = exact.every((v, g) => Number(v) === byLen[g]);
const atLeast9 = 4096n - a(8, LANTERNS);
const okCount = n === ROWS && count.every((c, i) => c === COUNTS[i]) && recOk && Number(atLeast9) === COUNTS[8] && gapOk && count.reduce((x, y) => x + y) === ROWS && byLen[0] === 1 && byLen[12] === 1;
console.log(`rows: ${n}; by band ${BANDS.join(' | ')}: ${count.join(', ')} (${okCount ? 'match the no-long-run recurrence; the lone all-lit and all-dark rows are the extremes' : 'MISMATCH'})`);
console.log(`Lantern Row return: ${((back / 100 / n) * 100).toFixed(4)}%  (exact over all ${n} rows; pays ${PAYS.join(', ')})`);
console.log(`Lantern Row Boost return: ${((boostBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_PAYS.join(', ')})`);
console.log(`Lantern Row Wild return: ${((wildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${WILD_PAYS.join(', ')})`);
console.log(`Lantern Row Boost Wild return: ${((boostWildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_WILD_PAYS.join(', ')})`);
if (!okCount || back !== ROWS * 96 || boostBack !== ROWS * 102 || wildBack !== back || boostWildBack !== boostBack) process.exit(1);
