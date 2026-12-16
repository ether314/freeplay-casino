// Exact check of Hint Shop: a strategy is a hint (none, parity, pair) plus a guess for each value the hint can show. Every strategy is enumerated below (1 x 6 for no hint, 3 x 3 = 9 for parity, 2 x 2 x 2 = 8 for pairs),
// and each is played against all 6 faces of the die. Every strategy must return exactly 96.0000% (Boost 102.0000%). Independent checks, without the game's helpers: (1) a strategy with a hint of s faces left wins on
// exactly 6 / s of the 6 faces (one face per hint value); (2) the pay is 0.96 x s (Boost 1.02 x s), an exact hundredth, and pay x wins = 5.76 (Boost 6.12). The rule and the pays come from js/games/hintshop-math.js.
import { FACES, HINTS, PAYS, BOOST_PAYS, hintValue, candidates, returnFor } from '../js/games/hintshop-math.js';

let ok = true;
const rows = [];
for (let hint = 0; hint < HINTS.length; hint++) {
  const values = [...new Set(Array.from({ length: FACES }, (_, f) => hintValue(hint, f)))];
  const opts = values.map((v) => candidates(hint, v));
  let strategies = [[]];
  for (const o of opts) strategies = strategies.flatMap((s) => o.map((g) => [...s, g]));
  let n = 0, bad = 0;
  for (const s of strategies) {
    let calm = 0, boost = 0, wins = 0;
    for (let face = 0; face < FACES; face++) {
      const guess = s[values.indexOf(hintValue(hint, face))];
      const c = returnFor(100, face, hint, guess, PAYS), b = returnFor(100, face, hint, guess, BOOST_PAYS);
      calm += c; boost += b; if (c) wins++;
    }
    n++;
    if (wins !== FACES / HINTS[hint].size || calm !== FACES * 96 || boost !== FACES * 102) bad++;
  }
  const size = HINTS[hint].size;
  if (opts.some((o) => o.length !== size)) ok = false;
  if (Math.round(PAYS[hint] * 100) !== 96 * size || Math.round(BOOST_PAYS[hint] * 100) !== 102 * size) ok = false;
  if (bad) ok = false;
  rows.push(`${HINTS[hint].name}: ${n} strategies, each wins ${FACES / size} of 6 faces; return 96.0000%, Boost 102.0000% (pays ${PAYS[hint]}x, ${BOOST_PAYS[hint]}x) ${bad ? 'MISMATCH' : 'exact'}`);
}
console.log(`strategies enumerated: ${ok ? 'every one returns 96.0000% (Boost 102.0000%); pay = 0.96 x s' : 'MISMATCH'}`);
rows.forEach((r) => console.log(r));
if (!ok) process.exit(1);
