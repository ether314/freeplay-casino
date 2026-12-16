// Exact check of Balloon Pump: for each of the six targets and each of the 24 equally likely pop pumps (1 to 24), adds up what the target pays. Every target must return exactly 96.0000% (Boost 102.0000%).
// Independent checks, without the game's win helper: (1) a target of k wins when the pop pump is k + 1 .. 24, which is 24 - k cases, counted here from the range; (2) the pay times that count is 23.04 for every target
// (and 24.48 for the Boost), so the pays are 23.04 / (24 - k) and 24.48 / (24 - k), each an exact hundredth: 1.28, 1.92, 2.88, 3.84, 5.76, 11.52 and 1.36, 2.04, 3.06, 4.08, 6.12, 12.24; (3) a larger target wins in
// fewer cases and pays more. The rule and the pays come from js/games/balloonpump-math.js, the code the game runs.
import { POPS, TARGETS, PAYS, BOOST_PAYS, returnFor } from '../js/games/balloonpump-math.js';

let ok = true;
const backCalm = [], backBoost = [], winCases = [];
TARGETS.forEach((k, t) => {
  let calm = 0, boost = 0, w = 0;
  for (let pop = 1; pop <= POPS; pop++) {
    calm += returnFor(100, pop, t, PAYS);
    boost += returnFor(100, pop, t, BOOST_PAYS);
    if (pop > k) w++;
  }
  backCalm.push(calm); backBoost.push(boost); winCases.push(w);
  if (w !== POPS - k) ok = false;
  if (Math.round(PAYS[t] * (POPS - k) * 100) !== 2304 || Math.round(BOOST_PAYS[t] * (POPS - k) * 100) !== 2448) ok = false;
  if (t > 0 && (winCases[t] >= winCases[t - 1] || PAYS[t] <= PAYS[t - 1])) ok = false;
});
const exact = backCalm.every((b) => b === POPS * 96) && backBoost.every((b) => b === POPS * 102);
console.log(`targets ${TARGETS.join(', ')}: winning cases of 24 ${winCases.join(', ')} (${ok ? 'match 24 - k; pay x cases is 23.04 (Boost 24.48); more pumps win less and pay more' : 'MISMATCH'})`);
TARGETS.forEach((k, t) => console.log(`target ${k}: return ${(backCalm[t] / POPS).toFixed(4)}%, Boost ${(backBoost[t] / POPS).toFixed(4)}% (pays ${PAYS[t]}x, ${BOOST_PAYS[t]}x)`));
if (!ok || !exact) process.exit(1);
