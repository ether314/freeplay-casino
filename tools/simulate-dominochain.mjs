// Exact check of Domino Chain: enumerates all 3,276 hands of three dominoes from the double-six set and adds up what each pays.
// The rule and the pays come from js/games/dominochain-math.js, the code the game runs.
import { HANDS, PAYS, BOOST_PAYS, WILD_PAYS, BOOST_WILD_PAYS, allHands, classify, returnFor } from '../js/games/dominochain-math.js';

const kinds = { ring: 0, chain: 0, link: 0, none: 0 };
let back = 0, boostBack = 0, wildBack = 0, boostWildBack = 0, n = 0;
for (const hand of allHands()) {
  n++;
  kinds[classify(hand).kind]++;
  back += returnFor(100, hand);
  boostBack += returnFor(100, hand, BOOST_PAYS);
  wildBack += returnFor(100, hand, WILD_PAYS);
  boostWildBack += returnFor(100, hand, BOOST_WILD_PAYS);
}
if (n !== HANDS) { console.log(`FAIL: ${n} hands, expected ${HANDS}`); process.exit(1); }
console.log(`hands: ${n}; ` + Object.entries(kinds).map(([k, v]) => `${k} ${v} (pays ${PAYS[k]}x)`).join(', '));
console.log(`Domino Chain return: ${((back / 100 / n) * 100).toFixed(4)}%  (exact over all ${n} hands)`);
console.log(`Domino Chain Boost return: ${((boostBack / 100 / n) * 100).toFixed(4)}%  (exact; a ring pays ${BOOST_PAYS.ring}x)`);
// the Wild tables: a link pays nothing; the sum over all hands equals the Calm table's, so the return is the same
console.log(`Domino Chain Wild return: ${((wildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${JSON.stringify(WILD_PAYS)})`);
console.log(`Domino Chain Boost Wild return: ${((boostWildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${JSON.stringify(BOOST_WILD_PAYS)})`);
if (wildBack !== back || boostWildBack !== boostBack) { console.log('FAIL: a Wild table does not sum to its Calm table'); process.exit(1); }
console.log('Wild tables sum exactly to the Calm tables: ok');
