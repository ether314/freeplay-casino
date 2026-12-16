// Exact check of Dice Order: enumerates all 6^3 = 216 rolls of three dice in order and sorts each into its pattern (three alike, a straight, in order, a pair, mixed), then adds up what each roll pays.
// Independent checks, without looking at a roll: (1) three alike 6; (2) straights are the 4 sets of consecutive faces x 3! orders = 24; (3) strict climbs plus strict falls are 2 x C(6,3) = 40, of which the 8
// that are straights in order are removed: 32; (4) pairs are 6 x 5 x 3 = 90; (5) the rest is 216 - 6 - 24 - 32 - 90 = 64; (6) the lit dice are all three for the first three patterns, the matching two for a
// pair and none for mixed. The rule and the pays come from js/games/diceorder-math.js, the code the game runs.
import { ROLLS, HANDS, COUNTS, PAYS, BOOST_PAYS, WILD_PAYS, BOOST_WILD_PAYS, handOf, rollOf, scoringAt, returnFor } from '../js/games/diceorder-math.js';

const count = Array(HANDS.length).fill(0);
let n = 0, back = 0, boostBack = 0, wildBack = 0, boostWildBack = 0, litOk = true;
for (let id = 0; id < ROLLS; id++) {
  n++;
  const d = rollOf(id);
  const h = handOf(d);
  count[h]++;
  const lit = scoringAt(d);
  { const want = h <= 2 ? [0, 1, 2] : h === 4 ? [] : d.map((x, j2) => (d.filter((y) => y === x).length === 2 ? j2 : -1)).filter((j2) => j2 >= 0); if (lit.join() !== want.join()) litOk = false; }
  back += returnFor(100, id, PAYS);
  boostBack += returnFor(100, id, BOOST_PAYS);
  wildBack += returnFor(100, id, WILD_PAYS);
  boostWildBack += returnFor(100, id, BOOST_WILD_PAYS);
}
const byRule = [6n, 4n * 6n, 2n * 20n - 8n, 6n * 5n * 3n, 0n];
byRule[4] = 216n - byRule[0] - byRule[1] - byRule[2] - byRule[3];
const mnOk = byRule.every((w, k) => w === BigInt(COUNTS[k]));
const okCount = n === ROLLS && count.every((c, i) => c === COUNTS[i]) && mnOk && litOk && count.reduce((a, b) => a + b) === ROLLS;
console.log(`rolls: ${n}; by pattern (${HANDS.join(' | ')}): ${count.join(', ')} (${okCount ? 'match the pattern counts 6, 4 x 3!, 2 x C(6,3) - 8, 6 x 5 x 3 and the rest; the lit dice are the pattern dice' : 'MISMATCH'})`);
console.log(`Dice Order return: ${((back / 100 / n) * 100).toFixed(4)}%  (exact over all ${n} rolls; pays ${PAYS.join(', ')})`);
console.log(`Dice Order Boost return: ${((boostBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_PAYS.join(', ')})`);
console.log(`Dice Order Wild return: ${((wildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${WILD_PAYS.join(', ')})`);
console.log(`Dice Order Boost Wild return: ${((boostWildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_WILD_PAYS.join(', ')})`);
if (!okCount || back !== ROLLS * 96 || boostBack !== ROLLS * 102 || wildBack !== back || boostWildBack !== boostBack) process.exit(1);
