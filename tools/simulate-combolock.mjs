// Exact check of Combo Lock: for EVERY guess (5^3 = 125 settings of the three dials) and every secret code (125), counts the dials that match and adds up what each pays under all four tables (Calm, Wild, Boost, Boost Wild). Whatever
// the guess, the codes by matching dials must be 64, 48, 12, 1, and every guess must return exactly 96.0000% (Boost 102.0000%). Independent checks, without the game's helpers: (1) the counts come from the formula 4^(3-k) x C(3,k) in BigInt;
// (2) the same counts come from a dynamic program over the three dials (state: matches so far); (3) the pay tables satisfy 48 x p1 + 12 x p2 + p3 = 120 (Boost 127.5) exactly in hundredths. The rule and the pays come from
// js/games/combolock-math.js, the code the game runs.
import { DIALS, DIGITS, CODES, HANDS, COUNTS, PAYS, BOOST_PAYS, WILD_PAYS, BOOST_WILD_PAYS, codeOf, handOf, matchesAt, returnFor } from '../js/games/combolock-math.js';

let ok = true;
const worst = { calm: [1e9, 0], wild: [1e9, 0], boost: [1e9, 0], boostWild: [1e9, 0] };
for (let g = 0; g < CODES; g++) {
  const guess = codeOf(g);
  const counts = [0, 0, 0, 0];
  const back = { calm: 0, wild: 0, boost: 0, boostWild: 0 };
  for (let n = 0; n < CODES; n++) {
    const secret = codeOf(n);
    const m = handOf(guess, secret);
    counts[m]++;
    if (matchesAt(guess, secret).some((i, j, a) => a.indexOf(i) !== j)) ok = false;
    back.calm += returnFor(100, guess, n, PAYS);
    back.wild += returnFor(100, guess, n, WILD_PAYS);
    back.boost += returnFor(100, guess, n, BOOST_PAYS);
    back.boostWild += returnFor(100, guess, n, BOOST_WILD_PAYS);
  }
  if (counts.some((c, i) => c !== COUNTS[i])) ok = false;
  for (const k of Object.keys(back)) { worst[k][0] = Math.min(worst[k][0], back[k]); worst[k][1] = Math.max(worst[k][1], back[k]); }
}
const C = (a, b) => { let r = 1n; for (let k = 1; k <= b; k++) r = (r * BigInt(a - b + k)) / BigInt(k); return r; };
const byFormula = [0, 1, 2, 3].map((k) => 4n ** BigInt(DIALS - k) * C(DIALS, k));
let st = [1n, 0n, 0n, 0n];
for (let d = 0; d < DIALS; d++) { const nx = [0n, 0n, 0n, 0n]; for (let m = 0; m <= d; m++) { nx[m] += st[m] * BigInt(DIGITS - 1); nx[m + 1] += st[m]; } st = nx; }
if (!COUNTS.every((c, i) => BigInt(c) === byFormula[i] && st[i] === byFormula[i]) || COUNTS.reduce((a, b) => a + b) !== CODES) ok = false;
const tot = (p) => Math.round(48 * p[1] * 100 + 12 * p[2] * 100 + p[3] * 100);
if (tot(PAYS) !== 12000 || tot(WILD_PAYS) !== 12000 || tot(BOOST_PAYS) !== 12750 || tot(BOOST_WILD_PAYS) !== 12750) ok = false;
const exact = worst.calm[0] === CODES * 96 && worst.calm[1] === CODES * 96 && worst.wild[0] === CODES * 96 && worst.wild[1] === CODES * 96 && worst.boost[0] === CODES * 102 && worst.boost[1] === CODES * 102 && worst.boostWild[0] === CODES * 102 && worst.boostWild[1] === CODES * 102;
console.log(`guesses: ${CODES} x codes ${CODES}; codes by matching dials (${HANDS.join(' | ')}): ${COUNTS.join(', ')} for every guess (${ok ? 'match 4^(3-k) x C(3,k) and the dynamic program' : 'MISMATCH'})`);
console.log(`Combo Lock return for every guess: Calm ${(worst.calm[0] / 125).toFixed(4)}%, Wild ${(worst.wild[0] / 125).toFixed(4)}%, Boost ${(worst.boost[0] / 125).toFixed(4)}%, Boost Wild ${(worst.boostWild[0] / 125).toFixed(4)}%  (min = max over all ${CODES} guesses: ${exact ? 'yes' : 'NO'})`);
if (!ok || !exact) process.exit(1);
