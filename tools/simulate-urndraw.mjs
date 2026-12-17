// Exact check of Urn Draw: enumerates every ordered draw of three different balls from an urn of three red, two blue and one gold ball (6 x 5 x 4 = 120 equally likely draws, as numbers 36a + 6b + c with a, b, c
// all different), sorts each by the colors drawn and adds up what each pays. Independent checks, without drawing: (1) the counts by combinatorics, in BigInt: the ways to pick balls of a given color mix,
// C(3,r) x C(2,b) x C(1,g), times 3! orders: 6, 36, 18, 18, 36, 6; (2) the counts add up to 120 = 6 x 5 x 4; (3) the lit balls are the gold one when it is drawn, else the balls that share a color. The rule and
// the pays come from js/games/urndraw-math.js, the code the game runs.
import { ROLLS, HANDS, COUNTS, PAYS, BOOST_PAYS, WILD_PAYS, BOOST_WILD_PAYS, BALLS, handOf, rollOf, scoringAt, returnFor } from '../js/games/urndraw-math.js';

const count = Array(HANDS.length).fill(0);
let n = 0, back = 0, boostBack = 0, wildBack = 0, boostWildBack = 0, litOk = true;
for (let id = 0; id < ROLLS; id++) {
  const d = rollOf(id);
  if (!d) continue;
  n++;
  count[handOf(d)]++;
  const lit = scoringAt(d);
  const g = d.findIndex((x) => BALLS[x] === 'G');
  const want = g >= 0 ? [g] : d.map((x, i) => (d.filter((y) => BALLS[y] === BALLS[x]).length >= 2 ? i : -1)).filter((i) => i >= 0);
  if (lit.join() !== want.join()) litOk = false;
  back += returnFor(100, id, PAYS);
  boostBack += returnFor(100, id, BOOST_PAYS);
  wildBack += returnFor(100, id, WILD_PAYS);
  boostWildBack += returnFor(100, id, BOOST_WILD_PAYS);
}
const C = (a, b) => { let r = 1n; for (let k = 1; k <= b; k++) r = (r * BigInt(a - b + k)) / BigInt(k); return r; };
// (red, blue, gold) mixes in HANDS order: RRR, RRB, RRG, BBR, RBG, BBG
const mixes = [[3, 0, 0], [2, 1, 0], [2, 0, 1], [1, 2, 0], [1, 1, 1], [0, 2, 1]];
const byComb = mixes.map(([r, b, g]) => C(3, r) * C(2, b) * C(1, g) * 6n);
const mnOk = byComb.every((w, k) => w === BigInt(COUNTS[k])) && byComb.reduce((a, b) => a + b, 0n) === 120n;
const okCount = n === 120 && count.every((c, k) => c === COUNTS[k]) && mnOk && litOk;
console.log(`draws: ${n}; by colors (${HANDS.join(' | ')}): ${count.join(', ')} (${okCount ? 'match C(3,r) x C(2,b) x C(1,g) x 3!; the lit balls are the gold one or the matching ones' : 'MISMATCH'})`);
console.log(`Urn Draw return: ${((back / 100 / n) * 100).toFixed(4)}%  (exact over all ${n} draws; pays ${PAYS.join(', ')})`);
console.log(`Urn Draw Boost return: ${((boostBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_PAYS.join(', ')})`);
console.log(`Urn Draw Wild return: ${((wildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${WILD_PAYS.join(', ')})`);
console.log(`Urn Draw Boost Wild return: ${((boostWildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_WILD_PAYS.join(', ')})`);
if (!okCount || back !== n * 96 || boostBack !== n * 102 || wildBack !== back || boostWildBack !== boostBack) process.exit(1);
