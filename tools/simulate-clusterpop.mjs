// Exact check of Cluster Pop: enumerates all 4^9 = 262,144 grids of a 3 by 3 board in four colours and adds up what each pays.
// The rule and the pays come from js/games/clusterpop-math.js, the code the game runs.
import { GRIDS, PAYS, BOOST_PAYS, gridFromNumber, clusters, returnFor } from '../js/games/clusterpop-math.js';

const bySize = {};
let back = 0, boostBack = 0, paying = 0;
for (let n = 0; n < GRIDS; n++) {
  const g = gridFromNumber(n);
  const cs = clusters(g);
  for (const c of cs) bySize[c.size] = (bySize[c.size] || 0) + 1;
  const r = returnFor(100, g); // a stake of 100 units
  back += r;
  boostBack += returnFor(100, g, BOOST_PAYS);
  if (r > 0) paying++;
}
console.log(`grids: ${GRIDS}; grids that pay: ${paying} (${((paying / GRIDS) * 100).toFixed(2)}%)`);
console.log('clusters by size: ' + Object.keys(bySize).map((k) => `${k}: ${bySize[k]} (pays ${PAYS[k]}x)`).join(', '));
console.log(`Cluster Pop return: ${((back / 100 / GRIDS) * 100).toFixed(4)}%  (exact over all ${GRIDS} grids)`);
console.log(`Cluster Pop Boost return: ${((boostBack / 100 / GRIDS) * 100).toFixed(4)}%  (exact; the whole grid pays ${BOOST_PAYS[9]}x)`);
