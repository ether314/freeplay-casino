// Exact check of Domino Chain: enumerates all 3,276 hands of three dominoes from the double-six set and adds up what each pays.
// The rule and the pays come from js/games/dominochain-math.js, the code the game runs.
import { HANDS, PAYS, BOOST_PAYS, allHands, classify, returnFor } from '../js/games/dominochain-math.js';

const kinds = { ring: 0, chain: 0, link: 0, none: 0 };
let back = 0, boostBack = 0, n = 0;
for (const hand of allHands()) {
  n++;
  kinds[classify(hand).kind]++;
  back += returnFor(100, hand);
  boostBack += returnFor(100, hand, BOOST_PAYS);
}
if (n !== HANDS) { console.log(`FAIL: ${n} hands, expected ${HANDS}`); process.exit(1); }
console.log(`hands: ${n}; ` + Object.entries(kinds).map(([k, v]) => `${k} ${v} (pays ${PAYS[k]}x)`).join(', '));
console.log(`Domino Chain return: ${((back / 100 / n) * 100).toFixed(4)}%  (exact over all ${n} hands)`);
console.log(`Domino Chain Boost return: ${((boostBack / 100 / n) * 100).toFixed(4)}%  (exact; a ring pays ${BOOST_PAYS.ring}x)`);
