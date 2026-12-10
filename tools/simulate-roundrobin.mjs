// Exact check of Round Robin: enumerates all 2^10 = 1,024 sets of results of the ten matches among five players and adds up what the class of the final table pays. Independent checks:
// (1) every set gives wins that add up to 10 and satisfy Landau's condition for a tournament (the k lowest scores add up to at least k(k-1)/2 for every k, with equality for k = 5);
// (2) two known counts of labeled tournaments on five players: the transitive ones, where the scores are 0, 1, 2, 3, 4, number 5! = 120, and the regular ones, where every player
// has 2 wins, number 24; (3) no set has two players on 4 wins; (4) the classes are 320, 280, 360, 40, 24. The rule and the pays come from js/games/roundrobin-math.js, the code the
// game runs.
import { OUTCOMES, PLAYERS, COUNTS, PAYS, BOOST_PAYS, WILD_PAYS, BOOST_WILD_PAYS, allResults, winsOf, bandOf, returnFor } from '../js/games/roundrobin-math.js';

const count = Array(5).fill(0);
let n = 0, back = 0, boostBack = 0, wildBack = 0, boostWildBack = 0, landauOk = true, noTwoFours = true, transitive = 0, regular = 0;
for (const bits of allResults()) {
  n++;
  const w = winsOf(bits);
  const s = [...w].sort((a, b) => a - b);
  let sum = 0;
  s.forEach((x, k) => { sum += x; if (sum < ((k + 1) * k) / 2 || (k === PLAYERS - 1 && sum !== 10)) landauOk = false; });
  if (w.filter((x) => x === 4).length > 1) noTwoFours = false;
  if (s.join() === '0,1,2,3,4') transitive++;
  if (s.every((x) => x === 2)) regular++;
  count[bandOf(w)]++;
  back += returnFor(100, bits);
  boostBack += returnFor(100, bits, BOOST_PAYS);
  wildBack += returnFor(100, bits, WILD_PAYS);
  boostWildBack += returnFor(100, bits, BOOST_WILD_PAYS);
}
const okCount = n === OUTCOMES && count.every((c, i) => c === COUNTS[i]) && transitive === 120 && regular === 24 && landauOk && noTwoFours;
console.log(`sets: ${n}; by class (lone champion, lone leader, two tied at 3, three tied at 3, everyone level): ${count.join(', ')} (${okCount ? 'match, 120 transitive and 24 regular tournaments, Landau holds on every set' : 'MISMATCH'})`);
console.log(`Round Robin return: ${((back / 100 / n) * 100).toFixed(4)}%  (exact over all ${n} sets; pays ${PAYS.join(', ')})`);
console.log(`Round Robin Boost return: ${((boostBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_PAYS.join(', ')})`);
console.log(`Round Robin Wild return: ${((wildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${WILD_PAYS.join(', ')})`);
console.log(`Round Robin Boost Wild return: ${((boostWildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_WILD_PAYS.join(', ')})`);
if (!okCount || back !== 98304 || boostBack !== 104448 || wildBack !== back || boostWildBack !== boostBack) process.exit(1);
