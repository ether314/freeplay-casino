// Exact check of Tide Pools: enumerates all 4^6 = 4,096 equally likely sets of six column heights (0 to 3 blocks), finds the water the pools hold and adds up what each band
// pays. The water is also counted a second way, row by row: at each level from 1 to 3 a column holds a unit of water when it is shorter than that level and has a column at
// least that tall somewhere on its left and somewhere on its right. The two counts must agree on every set. The rule and the pays come from js/games/tidepools-math.js.
import { COLUMNS, MAX_HEIGHT, OUTCOMES, BAND_LABELS, PAYS, BOOST_PAYS, WILD_PAYS, BOOST_WILD_PAYS, allOutcomes, totalWater, bandOf, returnFor } from '../js/games/tidepools-math.js';

const rowByRow = (hs) => {
  let w = 0;
  for (let level = 1; level <= MAX_HEIGHT; level++) {
    for (let i = 0; i < COLUMNS; i++) {
      if (hs[i] >= level) continue;
      const wallLeft = hs.slice(0, i).some((h) => h >= level);
      const wallRight = hs.slice(i + 1).some((h) => h >= level);
      if (wallLeft && wallRight) w++;
    }
  }
  return w;
};

const count = Array(BAND_LABELS.length).fill(0);
let n = 0, back = 0, boostBack = 0, wildBack = 0, boostWildBack = 0, bad = 0, most = 0;
for (const hs of allOutcomes()) {
  n++;
  const w = totalWater(hs);
  if (w !== rowByRow(hs)) bad++;
  most = Math.max(most, w);
  count[bandOf(w)]++;
  back += returnFor(100, hs);
  boostBack += returnFor(100, hs, BOOST_PAYS);
  wildBack += returnFor(100, hs, WILD_PAYS);
  boostWildBack += returnFor(100, hs, BOOST_WILD_PAYS);
}
console.log(`column sets: ${n}; by band of water (${BAND_LABELS.join(', ')}): ${count.join(', ')}; most water ${most}; pays ${PAYS.join(', ')}`);
console.log(`row-by-row count agrees with the left/right-wall count on every set: ${bad === 0 ? 'yes' : 'NO (' + bad + ')'}`);
console.log(`Tide Pools return: ${((back / 100 / n) * 100).toFixed(4)}%  (exact over all ${n} column sets)`);
console.log(`Tide Pools Boost return: ${((boostBack / 100 / n) * 100).toFixed(4)}%  (exact; 7 units pay ${BOOST_PAYS[7]}x, 8 or more ${BOOST_PAYS[8]}x)`);
console.log(`Tide Pools Wild return: ${((wildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${WILD_PAYS.join(', ')})`);
console.log(`Tide Pools Boost Wild return: ${((boostWildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_WILD_PAYS.join(', ')})`);
if (n !== OUTCOMES || bad) process.exit(1);
