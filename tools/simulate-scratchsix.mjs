// Exact check of Scratch Six: enumerates all 3^6 = 729 cards of six cells with three symbols and adds up what each pays under all four pay tables (Calm, Wild, Boost, Boost Wild). Independent checks: (1) the cards with exactly
// k alike of one symbol (k = 4, 5, 6) are counted by a formula in BigInt, 3 x C(6,k) x 2^(6-k) = 180, 36, 3, with no card looked at, and the rest are 729 - 219 = 510; (2) the same counts come from a dynamic program over the six
// cells (state: how many of each symbol so far); (3) the lit cells are exactly the cells of the most alike symbol when four or more match, none otherwise. Returns: Calm 96.0000%, Wild 96.0000%, Boost 102.0000%,
// Boost Wild 102.0000%. The rule and the pays come from js/games/scratchsix-math.js, the code the game runs.
import { CARDS, HANDS, COUNTS, PAYS, BOOST_PAYS, WILD_PAYS, BOOST_WILD_PAYS, cardOf, handOf, scoringAt, returnFor } from '../js/games/scratchsix-math.js';

const count = Array(HANDS.length).fill(0);
const back = { calm: 0, wild: 0, boost: 0, boostWild: 0 };
let litOk = true;
for (let n = 0; n < CARDS; n++) {
  const cells = cardOf(n);
  const hand = handOf(cells);
  count[hand]++;
  const lit = scoringAt(cells);
  const top = [0, 1, 2].map((s) => cells.filter((c) => c === s).length);
  const m = Math.max(...top);
  const want = m >= 4 ? cells.map((c, i) => (top[c] === m ? i : -1)).filter((i) => i >= 0) : [];
  if (lit.join() !== want.join() || (m >= 4 ? hand !== m - 3 : hand !== 0)) litOk = false;
  back.calm += returnFor(100, n, PAYS);
  back.wild += returnFor(100, n, WILD_PAYS);
  back.boost += returnFor(100, n, BOOST_PAYS);
  back.boostWild += returnFor(100, n, BOOST_WILD_PAYS);
}
const C = (a, b) => { let r = 1n; for (let k = 1; k <= b; k++) r = (r * BigInt(a - b + k)) / BigInt(k); return r; };
const byFormula = [0n, 3n * C(6, 4) * 4n, 3n * C(6, 5) * 2n, 3n * C(6, 6) * 1n];
byFormula[0] = BigInt(CARDS) - byFormula[1] - byFormula[2] - byFormula[3];
let st = new Map([['0,0,0', 1n]]);
for (let i = 0; i < 6; i++) {
  const nx = new Map();
  for (const [key, v] of st) {
    const a = key.split(',').map(Number);
    for (let s = 0; s < 3; s++) { const b = [...a]; b[s]++; const k = b.join(','); nx.set(k, (nx.get(k) || 0n) + v); }
  }
  st = nx;
}
const byDp = [0n, 0n, 0n, 0n];
for (const [key, v] of st) { const m = Math.max(...key.split(',').map(Number)); byDp[m >= 4 ? m - 3 : 0] += v; }
const okCount = count.every((c, i) => c === COUNTS[i] && BigInt(c) === byFormula[i] && byDp[i] === byFormula[i]) && litOk && count.reduce((a, b) => a + b) === CARDS;
const pct = (x) => ((x / 100 / CARDS) * 100).toFixed(4);
const okRet = back.calm === CARDS * 96 && back.wild === CARDS * 96 && back.boost === CARDS * 102 && back.boostWild === CARDS * 102;
console.log(`cards: ${CARDS}; by most alike (${HANDS.join(' | ')}): ${count.join(', ')} (${okCount ? 'match 3 x C(6,k) x 2^(6-k) and the dynamic program; the lit cells are the most alike symbol' : 'MISMATCH'})`);
console.log(`Scratch Six return: Calm ${pct(back.calm)}%, Wild ${pct(back.wild)}%, Boost ${pct(back.boost)}%, Boost Wild ${pct(back.boostWild)}%  (exact over all ${CARDS} cards)`);
if (!okCount || !okRet) process.exit(1);
