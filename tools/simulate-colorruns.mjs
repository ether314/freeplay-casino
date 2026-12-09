// Exact check of Color Runs: enumerates all 3^7 = 2,187 rows of seven gems in three colors and adds up what each pays. Also checks the number of rows
// with each count of runs against the closed form 3 x 2^(r-1) x C(6, r-1). The rule and the pays come from js/games/colorruns-math.js.
import { ROWS, LENGTH, PAYS, BOOST_PAYS, WILD_PAYS, BOOST_WILD_PAYS, runs, rowFromNumber, returnFor } from '../js/games/colorruns-math.js';

const count = Array(LENGTH + 1).fill(0);
let back = 0, boostBack = 0, wildBack = 0, boostWildBack = 0;
for (let n = 0; n < ROWS; n++) {
  const row = rowFromNumber(n);
  count[runs(row)]++;
  back += returnFor(100, row);
  boostBack += returnFor(100, row, BOOST_PAYS);
  wildBack += returnFor(100, row, WILD_PAYS);
  boostWildBack += returnFor(100, row, BOOST_WILD_PAYS);
}
const choose = (n, k) => (k < 0 || k > n ? 0 : k === 0 ? 1 : (choose(n - 1, k - 1) * n) / k);
let okForm = true;
for (let r = 1; r <= LENGTH; r++) if (count[r] !== 3 * 2 ** (r - 1) * choose(LENGTH - 1, r - 1)) okForm = false;
console.log(`rows: ${ROWS}; rows by number of runs 1..7: ${count.slice(1).join(', ')}  (closed form 3 x 2^(r-1) x C(6, r-1): ${okForm ? 'matches' : 'MISMATCH'})`);
console.log(`Color Runs return: ${((back / 100 / ROWS) * 100).toFixed(4)}%  (exact over all ${ROWS} rows; pays by runs ${PAYS.slice(1).join(', ')})`);
console.log(`Color Runs Boost return: ${((boostBack / 100 / ROWS) * 100).toFixed(4)}%  (exact; one run pays ${BOOST_PAYS[1]}x)`);
console.log(`Color Runs Wild return: ${((wildBack / 100 / ROWS) * 100).toFixed(4)}%  (exact; pays ${WILD_PAYS.slice(1).join(', ')})`);
console.log(`Color Runs Boost Wild return: ${((boostWildBack / 100 / ROWS) * 100).toFixed(4)}%  (exact; pays ${BOOST_WILD_PAYS.slice(1).join(', ')})`);
if (!okForm || wildBack !== back || boostWildBack !== boostBack) process.exit(1);
