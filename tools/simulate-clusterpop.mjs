// Exact check of Cluster Pop: enumerates all 4^9 = 262,144 grids of a 3 by 3 board in four colours and adds up what each pays.
// The rule and the pays come from js/games/clusterpop-math.js, the code the game runs.
import { SETS, gridCount, GRIDS, GRIDS_WITH_AT_LEAST, PAYS, BOOST_PAYS, gridFromNumber, clusters, returnFor } from '../js/games/clusterpop-math.js';

const bySize = {};
const atLeast = {};
let back = 0, boostBack = 0, paying = 0;
for (let n = 0; n < GRIDS; n++) {
  const g = gridFromNumber(n);
  const cs = clusters(g);
  const mx = cs.reduce((a, c) => Math.max(a, c.size), 0);
  for (let k = 2; k <= mx; k++) atLeast[k] = (atLeast[k] || 0) + 1;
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
let okAt = true;
for (const k of Object.keys(GRIDS_WITH_AT_LEAST)) if (atLeast[k] !== GRIDS_WITH_AT_LEAST[k]) { okAt = false; console.log(`MISMATCH size ${k}: enumerated ${atLeast[k]}, Paytable says ${GRIDS_WITH_AT_LEAST[k]}`); }
console.log(`Paytable grid counts (at least one cluster of each size): ${okAt ? 'ok, match the enumeration' : 'FAIL'}`);
if (!okAt) process.exit(1);

// the 3 and 5 colour sets, and the 4 colour set again by the same path: each returns exactly 96% and 102%, and its grid counts match
let setFail = 0;
for (const colors of [3, 4, 5]) {
  const set = SETS[colors], total = gridCount(colors);
  let b = 0, bb = 0;
  const atl = {};
  for (let n = 0; n < total; n++) {
    const g = gridFromNumber(n, colors);
    const cs = clusters(g);
    const mx = cs.reduce((a, c) => Math.max(a, c.size), 0);
    for (let k = 2; k <= mx; k++) atl[k] = (atl[k] || 0) + 1;
    b += returnFor(100, g, set.pays);
    bb += returnFor(100, g, set.boost);
  }
  const r = b / 100 / total, rb = bb / 100 / total;
  const okSet = Math.abs(r - 0.96) < 0.00005 && Math.abs(rb - 1.02) < 0.00005 && Object.keys(set.withAtLeast).every((k) => atl[k] === set.withAtLeast[k]);
  if (!okSet) setFail++;
  console.log(`${colors} colours (${total.toLocaleString('en-US')} grids): return ${(r * 100).toFixed(4)}%, Boost ${(rb * 100).toFixed(4)}%, whole grid pays ${set.pays[9]}x / ${set.boost[9]}x, grid counts ${Object.keys(set.withAtLeast).every((k) => atl[k] === set.withAtLeast[k]) ? 'match' : 'MISMATCH'}  ${okSet ? 'ok' : 'FAIL'}`);
}
if (setFail) process.exit(1);
