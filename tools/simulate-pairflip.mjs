// Exact check of Pair Flip: for a layout of six symbols on twelve tiles (each symbol on two tiles), every choice of tiles to flip in each mode (2, 3 or 4 tiles) is enumerated and the wins counted, then paid at the mode's
// pay. A shuffle makes every layout equally likely, so for any fixed tiles the chance to win equals the share of winning choices of tiles for a fixed layout (the tiles and the layout play symmetric roles), and each mode must return
// exactly 96.0000% (Boost 102.0000%). Independent checks, by counting formulas in BigInt, without the game's win rule: (1) Flip 2 wins in 6 of C(12,2) = 66 (the six pairs); (2) Flip 3 wins in 6 x 10 = 60 of C(12,3) = 220 (a
// pair of tiles plus any of the ten others; three of a kind cannot happen); (3) Flip 4 wins in C(6,2) = 15 of C(12,4) = 495 (two of the six pairs); (4) the pays are 0.96 x the odds against: 10.56, 3.52 and 31.68, and for the Boost
// 1.02 x the odds against: 11.22, 3.74 and 33.66. The rule and the pays come from js/games/pairflip-math.js, the code the game runs.
import { TILES, MODES, PAYS, BOOST_PAYS, WINS_OF, SUBSETS_OF, orderedLayout, wins, returnFor } from '../js/games/pairflip-math.js';

const layout = orderedLayout();
const choose = (a, b) => { let r = 1n; for (let k = 1; k <= b; k++) r = (r * BigInt(a - b + k)) / BigInt(k); return r; };
const subsets = (k) => { const out = []; const rec = (start, cur) => { if (cur.length === k) { out.push(cur.slice()); return; } for (let i = start; i < TILES; i++) { cur.push(i); rec(i + 1, cur); cur.pop(); } }; rec(0, []); return out; };
let ok = true;
const rows = [];
MODES.forEach((k, m) => {
  const all = subsets(k);
  let w = 0, calm = 0, boost = 0;
  for (const s of all) {
    if (wins(layout, s, m)) w++;
    calm += returnFor(100, layout, s, m, PAYS);
    boost += returnFor(100, layout, s, m, BOOST_PAYS);
  }
  const byFormula = [choose(6, 1), 6n * choose(10, 1), choose(6, 2)][m];
  if (BigInt(w) !== byFormula || BigInt(all.length) !== choose(12, k) || w !== WINS_OF[m] || all.length !== SUBSETS_OF[m]) ok = false;
  if (Math.round(PAYS[m] * w * 100) !== Math.round(96 * all.length) || Math.round(BOOST_PAYS[m] * w * 100) !== Math.round(102 * all.length)) ok = false;
  const exact = calm === all.length * 96 && boost === all.length * 102;
  if (!exact) ok = false;
  rows.push(`Flip ${k}: wins ${w} of ${all.length} choices of tiles; return ${(calm / 100 / all.length * 100).toFixed(4)}%, Boost ${(boost / 100 / all.length * 100).toFixed(4)}% (pays ${PAYS[m]}x, ${BOOST_PAYS[m]}x)`);
});
console.log(`pair counts by formula ${ok ? 'match the enumeration (6/66, 60/220, 15/495)' : 'MISMATCH'}`);
rows.forEach((r) => console.log(r));
if (!ok) process.exit(1);
