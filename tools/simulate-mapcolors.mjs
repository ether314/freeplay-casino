// Exact check of Map Colors: enumerates all 2^15 = 32,768 equally likely maps of six regions (each of the 15 pairs touches or not), finds the fewest colors each needs and adds up
// what each band pays. The number of colors is also found a second way, as the fewest independent sets (groups of regions that touch nobody in the group) that cover all six regions,
// by a bitmask search, and the coloring the game shows is checked to be proper. The rule and the pays come from js/games/mapcolors-math.js.
import { REGIONS, OUTCOMES, BAND_LABELS, PAYS, BOOST_PAYS, WILD_PAYS, BOOST_WILD_PAYS, PAIRS, allOutcomes, edgesOf, colorMap, bandOf, returnFor } from '../js/games/mapcolors-math.js';

// second method: partition the regions into the fewest independent sets, by dynamic programming over subsets
function chromaticBySets(map) {
  const adj = Array(REGIONS).fill(0);
  PAIRS.forEach(([a, b], k) => { if ((map >> k) & 1) { adj[a] |= 1 << b; adj[b] |= 1 << a; } });
  const full = (1 << REGIONS) - 1;
  const independent = (s) => { for (let v = 0; v < REGIONS; v++) if ((s >> v) & 1 && (adj[v] & s)) return false; return true; };
  const best = Array(full + 1).fill(Infinity);
  best[0] = 0;
  for (let s = 1; s <= full; s++) {
    // the lowest region in s goes into some independent subset of s that contains it
    const low = s & -s;
    for (let sub = s; sub > 0; sub = (sub - 1) & s) {
      if (!(sub & low) || !independent(sub)) continue;
      best[s] = Math.min(best[s], best[s ^ sub] + 1);
    }
  }
  return best[full];
}

const count = Array(BAND_LABELS.length).fill(0);
const byColors = Array(REGIONS + 1).fill(0);
let n = 0, back = 0, boostBack = 0, wildBack = 0, boostWildBack = 0, bad = 0;
for (const map of allOutcomes()) {
  n++;
  const { colors, coloring } = colorMap(map);
  if (colors !== chromaticBySets(map)) bad++;
  else if (edgesOf(map).some(([a, b]) => coloring[a] === coloring[b]) || new Set(coloring).size !== colors) bad++;
  byColors[colors]++;
  count[bandOf(colors)]++;
  back += returnFor(100, map);
  boostBack += returnFor(100, map, BOOST_PAYS);
  wildBack += returnFor(100, map, WILD_PAYS);
  boostWildBack += returnFor(100, map, BOOST_WILD_PAYS);
}
console.log(`maps: ${n}; by colors needed (1..6): ${byColors.slice(1).join(', ')}; by band (${BAND_LABELS.join(' / ')}): ${count.join(', ')}; pays ${PAYS.join(', ')}`);
console.log(`two methods agree on every map and every coloring is proper and uses exactly that many colors: ${bad === 0 ? 'yes' : 'NO (' + bad + ')'}`);
console.log(`Map Colors return: ${((back / 100 / n) * 100).toFixed(4)}%  (exact over all ${n} maps)`);
console.log(`Map Colors Boost return: ${((boostBack / 100 / n) * 100).toFixed(4)}%  (exact; 1 or 6 colors pay ${BOOST_PAYS[0]}x, 5 colors ${BOOST_PAYS[4]}x)`);
console.log(`Map Colors Wild return: ${((wildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${WILD_PAYS.join(', ')})`);
console.log(`Map Colors Boost Wild return: ${((boostWildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_WILD_PAYS.join(', ')})`);
if (n !== OUTCOMES || bad) process.exit(1);
