// Exact check of Cheapest Route: enumerates all 3^9 = 19,683 equally likely grids of tolls (each cell 1, 2 or 3), finds the cheapest of the six right-or-down routes
// (also checked by a dynamic-programming sweep over the grid), and adds up what each band of cost pays. The rule and the pays come from js/games/cheapestroute-math.js.
import { OUTCOMES, BAND_LABELS, PAYS, BOOST_PAYS, WILD_PAYS, BOOST_WILD_PAYS, allOutcomes, cheapestCost, bandOf, returnFor } from '../js/games/cheapestroute-math.js';

// dynamic programming: the cheapest cost to reach each cell is its toll plus the cheaper of the cell above and the cell to the left
function dp(g) {
  const best = Array(9).fill(0);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
    const i = r * 3 + c;
    const from = r === 0 && c === 0 ? 0 : Math.min(r > 0 ? best[i - 3] : Infinity, c > 0 ? best[i - 1] : Infinity);
    best[i] = g[i] + from;
  }
  return best[8];
}

const count = Array(BAND_LABELS.length).fill(0);
let n = 0, back = 0, boostBack = 0, wildBack = 0, boostWildBack = 0, bad = 0;
for (const g of allOutcomes()) {
  n++;
  const cost = cheapestCost(g);
  if (dp(g) !== cost) bad++;
  count[bandOf(cost)]++;
  back += returnFor(100, g);
  boostBack += returnFor(100, g, BOOST_PAYS);
  wildBack += returnFor(100, g, WILD_PAYS);
  boostWildBack += returnFor(100, g, BOOST_WILD_PAYS);
}
console.log(`grids: ${n}; by band (cost ${BAND_LABELS.join(', ')}): ${count.join(', ')}; pays ${PAYS.join(', ')}`);
console.log(`dynamic-programming cost agrees with the six-route minimum on every grid: ${bad === 0 ? 'yes' : 'NO (' + bad + ')'}`);
console.log(`Cheapest Route return: ${((back / 100 / n) * 100).toFixed(4)}%  (exact over all ${n} grids)`);
console.log(`Cheapest Route Boost return: ${((boostBack / 100 / n) * 100).toFixed(4)}%  (exact; costs 12 and 13+ pay ${BOOST_PAYS[7]}x and ${BOOST_PAYS[8]}x)`);
console.log(`Cheapest Route Wild return: ${((wildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${WILD_PAYS.join(', ')})`);
console.log(`Cheapest Route Boost Wild return: ${((boostWildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_WILD_PAYS.join(', ')})`);
if (n !== OUTCOMES || bad) process.exit(1);
