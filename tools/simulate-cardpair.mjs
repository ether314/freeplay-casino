// Exact check of Card Pair Draw: enumerates all C(12,5) = 792 hands of five cards from twelve (ranks 1 to 6, each in red and black) as bit masks with five bits set, sorts each into its kind and adds up what each hand
// pays. Independent checks: (1) the kind counts by combinatorics, in BigInt, without looking at a hand: all one color 2 x C(6,5) = 12; two pairs C(6,2) x C(4,1) x 2 = 120; one pair 6 x C(5,3) x 2^3 = 480; no pair
// and not one color C(6,5) x 2^5 - 12 = 180; (2) the counts add up to 792; (3) the lit cards are exactly the paired cards (all five for one color, none for no pair). The rule and the pays come from
// js/games/cardpair-math.js, the code the game runs.
import { HANDS_TOTAL, HANDS, COUNTS, PAYS, BOOST_PAYS, WILD_PAYS, BOOST_WILD_PAYS, handOf, rollOf, scoringAt, returnFor, rankOf, colorOf } from '../js/games/cardpair-math.js';

const popcount = (m) => { let c = 0; for (let b = 0; b < 12; b++) c += (m >> b) & 1; return c; };
const count = Array(HANDS.length).fill(0);
let n = 0, back = 0, boostBack = 0, wildBack = 0, boostWildBack = 0, litOk = true;
for (let mask = 0; mask < 4096; mask++) {
  if (popcount(mask) !== 5) continue;
  n++;
  const cards = rollOf(mask);
  const h = handOf(cards);
  count[h]++;
  const lit = scoringAt(cards);
  const ranks = cards.map(rankOf);
  const paired = cards.map((c, i) => (ranks.filter((r) => r === ranks[i]).length === 2 ? i : -1)).filter((i) => i >= 0);
  const oneColor = cards.every((c) => colorOf(c) === colorOf(cards[0]));
  const want = oneColor ? [0, 1, 2, 3, 4] : paired;
  if (lit.join() !== want.join()) litOk = false;
  back += returnFor(100, mask, PAYS);
  boostBack += returnFor(100, mask, BOOST_PAYS);
  wildBack += returnFor(100, mask, WILD_PAYS);
  boostWildBack += returnFor(100, mask, BOOST_WILD_PAYS);
}
const choose = (a, b) => { let r = 1n; for (let k = 1; k <= b; k++) r = (r * BigInt(a - b + k)) / BigInt(k); return r; };
const byComb = [2n * choose(6, 5), choose(6, 2) * choose(4, 1) * 2n, choose(6, 5) * 2n ** 5n - 2n * choose(6, 5), 6n * choose(5, 3) * 2n ** 3n];
const mnOk = byComb.every((w, k) => w === BigInt(COUNTS[k])) && byComb.reduce((a, b) => a + b, 0n) === 792n && choose(12, 5) === 792n;
const okCount = n === HANDS_TOTAL && count.every((c, k) => c === COUNTS[k]) && mnOk && litOk;
console.log(`hands: ${n}; by kind (${HANDS.join(' | ')}): ${count.join(', ')} (${okCount ? 'match the combinatorial counts; the lit cards are the paired ones' : 'MISMATCH'})`);
console.log(`Card Pair Draw return: ${((back / 100 / n) * 100).toFixed(4)}%  (exact over all ${n} hands; pays ${PAYS.join(', ')})`);
console.log(`Card Pair Draw Boost return: ${((boostBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_PAYS.join(', ')})`);
console.log(`Card Pair Draw Wild return: ${((wildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${WILD_PAYS.join(', ')})`);
console.log(`Card Pair Draw Boost Wild return: ${((boostWildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_WILD_PAYS.join(', ')})`);
if (!okCount || back !== n * 96 || boostBack !== n * 102 || wildBack !== back || boostWildBack !== boostBack) process.exit(1);
