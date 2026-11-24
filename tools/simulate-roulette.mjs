// Exact check of European Roulette and European Roulette Boost. Every bet is enumerated over the 37 equally likely numbers,
// using the pays in js/games/roulette-math.js. A bet's return is its total multiple summed over the 37 numbers, divided by 37.
import { BASE_TOTALS, BOOST_TOTALS, multipleFor } from '../js/games/roulette-math.js';

const STRAIGHT = Array.from({ length: 37 }, (_, n) => 'n:' + n);
const EVEN_MONEY = ['red', 'black', 'even', 'odd', 'low', 'high'];
const DOZENS_AND_COLUMNS = ['d1', 'd2', 'd3', 'c1', 'c2', 'c3'];
const GROUPS = [
  ['straight-up', STRAIGHT],
  ['even-money', EVEN_MONEY],
  ['dozen or column', DOZENS_AND_COLUMNS],
];

/** Return of a bet on `key`, as a fraction of the stake. */
const returnOf = (key, totals) => {
  let sum = 0;
  for (let n = 0; n < 37; n++) sum += multipleFor(key, n, totals);
  return sum / 37;
};

for (const [name, totals] of [['European Roulette', BASE_TOTALS], ['European Roulette Boost', BOOST_TOTALS]]) {
  for (const [group, keys] of GROUPS) {
    const values = keys.map((k) => returnOf(k, totals));
    const lo = Math.min(...values);
    const hi = Math.max(...values);
    const range = hi - lo < 1e-12 ? '' : ` to ${(hi * 100).toFixed(4)}%`;
    console.log(`${name} return on ${group} bets: ${(lo * 100).toFixed(4)}%${range}`);
  }
}
