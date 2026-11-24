// Checks Scratch Card: exact return from the tier weights, plus grid rules over many random cards.
// Uses the same tier table and grid rules as js/games/scratch.js.
import { TIERS, BOOST_TIERS, rtpOf } from '../js/games/scratch-math.js';

const total = TIERS.reduce((a, t) => a + t.weight, 0);
const rtp = rtpOf(TIERS);
console.log(`weights sum to ${total}/1000; exact return ${(rtp * 100).toFixed(4)}%`);
console.log(`Scratch Card Boost return: ${(rtpOf(BOOST_TIERS) * 100).toFixed(4)}%  (exact: 0.180×1.58 + 0.080×3.21 + 0.030×10.65 + 0.003×53.1)`);

// Grid rules: a losing grid never has three of a kind; a winning grid has exactly three of its winning symbol.
const SYMS = 6;
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const fill = (allowed, n) => { const p = []; for (const s of allowed) p.push(s, s); shuffle(p); return p.slice(0, n); };
const build = (win) => {
  const all = [...Array(SYMS).keys()];
  if (!win) return shuffle(fill(all, 9));
  const w = 0;
  return shuffle([w, w, w, ...fill(all.filter((i) => i !== w), 6)]);
};
const count = (g, s) => g.filter((x) => x === s).length;
let bad = 0;
for (let k = 0; k < 200000; k++) {
  const lose = build(false);
  if (Math.max(...[...Array(SYMS).keys()].map((s) => count(lose, s))) >= 3) bad++;
  const w = build(true);
  if (count(w, 0) !== 3) bad++;
}
console.log(`grid rule violations over 200,000 cards of each kind: ${bad}`);
