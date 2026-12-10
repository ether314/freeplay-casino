// Exact check of Pairing Dice: enumerates all 6^6 = 46,656 rolls of six dice, counts the pairs (floor(count / 2) summed over the faces) and adds up what each roll pays. Independent checks: (1) the counts
// agree with the multinomial count of every partition of 6 into face counts, 6!/(product of the counts!) x 6!/((6 - parts)! x product of the multiplicities!), summed by pair count in BigInt without
// looking at a roll (the partitions' ways add to 46,656); (2) the lit dice are exactly the dice whose face shows on two or more dice. The rule and the pays come from js/games/pairingdice-math.js,
// the code the game runs.
import { ROLLS, HANDS, COUNTS, PAYS, BOOST_PAYS, WILD_PAYS, BOOST_WILD_PAYS, handOf, rollOf, scoringAt, returnFor } from '../js/games/pairingdice-math.js';

const count = Array(HANDS.length).fill(0);
let n = 0, back = 0, boostBack = 0, wildBack = 0, boostWildBack = 0, litOk = true;
for (let id = 0; id < ROLLS; id++) {
  n++;
  const d = rollOf(id);
  const h = handOf(d);
  count[h]++;
  const lit = scoringAt(d);
  if (lit.some((i) => d.filter((x) => x === d[i]).length < 2) || lit.length !== d.filter((x) => d.filter((y) => y === x).length >= 2).length) litOk = false;
  back += returnFor(100, id, PAYS);
  boostBack += returnFor(100, id, BOOST_PAYS);
  wildBack += returnFor(100, id, WILD_PAYS);
  boostWildBack += returnFor(100, id, BOOST_WILD_PAYS);
}
const fact = (k) => { let r = 1n; for (let i = 2n; i <= BigInt(k); i++) r *= i; return r; };
// every partition of 6 into face counts, largest first
const parts = [];
const gen = (rem, max, cur) => { if (rem === 0) { parts.push(cur.slice()); return; } for (let c = Math.min(rem, max); c >= 1; c--) { cur.push(c); gen(rem - c, c, cur); cur.pop(); } };
gen(6, 6, []);
const ways = (cs) => { const mult = {}; cs.forEach((c) => { mult[c] = (mult[c] || 0) + 1; }); return (fact(6) / cs.reduce((a2, c) => a2 * fact(c), 1n)) * (fact(6) / (fact(6 - cs.length) * Object.values(mult).reduce((a2, m) => a2 * fact(m), 1n))); };
const byPairs = [0n, 0n, 0n, 0n];
let allWays = 0n;
for (const cs of parts) { const w = ways(cs); allWays += w; byPairs[cs.reduce((a2, c) => a2 + Math.floor(c / 2), 0)] += w; }
const mnOk = allWays === 46656n && byPairs.every((w, k) => w === BigInt(COUNTS[k]));
const okCount = n === ROLLS && count.every((c, i) => c === COUNTS[i]) && mnOk && litOk && count.reduce((a, b) => a + b) === ROLLS;
console.log(`rolls: ${n}; by pairs 0..3 (${HANDS.join(' | ')}): ${count.join(', ')} (${okCount ? 'match the multinomial counts over every partition of 6; the lit dice are the paired ones' : 'MISMATCH'})`);
console.log(`Pairing Dice return: ${((back / 100 / n) * 100).toFixed(4)}%  (exact over all ${n} rolls; pays ${PAYS.join(', ')})`);
console.log(`Pairing Dice Boost return: ${((boostBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_PAYS.join(', ')})`);
console.log(`Pairing Dice Wild return: ${((wildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${WILD_PAYS.join(', ')})`);
console.log(`Pairing Dice Boost Wild return: ${((boostWildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_WILD_PAYS.join(', ')})`);
if (!okCount || back !== ROLLS * 96 || boostBack !== ROLLS * 102 || wildBack !== back || boostWildBack !== boostBack) process.exit(1);
