// Exact check of Gear Train: enumerates all 6 x 6 x 6 = 216 equally likely outcomes of three gears (4, 6, 8, 9, 10 or 12 teeth), finds how many turns the first gear
// makes until all three marks line up again (lcm of the tooth counts divided by the first gear's teeth, also checked by turning the gears tooth by tooth), and adds up
// what each band pays. The rule and the pays come from js/games/geartrain-math.js.
import { TEETH, OUTCOMES, BANDS, PAYS, BOOST_PAYS, WILD_PAYS, BOOST_WILD_PAYS, allOutcomes, turnsFor, bandOf, returnFor } from '../js/games/geartrain-math.js';

const count = Array(BANDS.length).fill(0);
let n = 0, back = 0, boostBack = 0, wildBack = 0, boostWildBack = 0, bad = 0;
for (const o of allOutcomes()) {
  n++;
  const t = turnsFor(o);
  // brute force: pass teeth one at a time until every gear is at a whole number of turns
  let passed = 0;
  do { passed++; } while (o.some((g) => passed % g !== 0));
  if (passed / o[0] !== t) bad++;
  count[bandOf(t)]++;
  back += returnFor(100, o);
  boostBack += returnFor(100, o, BOOST_PAYS);
  wildBack += returnFor(100, o, WILD_PAYS);
  boostWildBack += returnFor(100, o, BOOST_WILD_PAYS);
}
console.log(`gears: ${TEETH.join(', ')} teeth; outcomes: ${n}; by band: ${count.join(', ')}; pays ${PAYS.join(', ')}`);
console.log(`brute-force turn count agrees with lcm on every outcome: ${bad === 0 ? 'yes' : 'NO (' + bad + ')'}`);
console.log(`Gear Train return: ${((back / 100 / n) * 100).toFixed(4)}%  (exact over all ${n} outcomes)`);
console.log(`Gear Train Boost return: ${((boostBack / 100 / n) * 100).toFixed(4)}%  (exact; the top band pays ${BOOST_PAYS[6]}x)`);
console.log(`Gear Train Wild return: ${((wildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${WILD_PAYS.join(', ')})`);
console.log(`Gear Train Boost Wild return: ${((boostWildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_WILD_PAYS.join(', ')})`);
if (n !== OUTCOMES || bad) process.exit(1);
