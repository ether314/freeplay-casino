// Exact return of Video Poker (Jacks or Better) with the best hold on every deal, for both pay tables, and independent checks of it.
// (1) Solve: a table of, for every set of 0 to 5 cards, how many five-card hands contain it and make each paying hand. A hold's expected pay over the
//     draws from the 47 unseen cards follows from it by inclusion-exclusion on the discards, so all 32 holds of all 2,598,960 deals (grouped into the
//     134,459 classes that differ only in suits) are solved exactly. The return is the average over deals of the best hold's expectation.
// (2) Checks, without that table: the counts of each paying hand over all 2,598,960 hands equal the known combinatorics; the same solver gives the
//     published 99.5439% for the full-pay 9/6 table; for 12 random deals the best expectation found by dealing every possible draw equals the
//     solver's; and 2,000,000 rounds played with the best holds come within four standard errors of the exact return.
// The hand ranking and the pays come from js/games/videopoker-math.js, the code the game runs.
import { classify, returnFor, drawHand, HANDS, PAYS, BOOST_PAYS } from '../js/games/videopoker-math.js';

let ok = true;
const fail = (m) => { ok = false; console.log('MISMATCH: ' + m); };

// binomials
const C = [];
for (let n = 0; n <= 52; n++) { C[n] = [1]; for (let k = 1; k <= 6; k++) C[n][k] = n === 0 ? 0 : (C[n - 1][k - 1] || 0) + (C[n - 1][k] || 0); }
const OFF = [0];
for (let k = 0; k <= 5; k++) OFF[k + 1] = OFF[k] + C[52][k];
/** The index of the cards of `cards` picked by `mask` among all sets of that size (cards ascending: the combinatorial number system). */
const idxOf = (cards, mask) => { let k = 0, r = 0; for (let i = 0; i < 5; i++) if ((mask >> i) & 1) r += C[cards[i]][++k]; return OFF[k] + r; };

const table = new Uint32Array(OFF[6] * HANDS.length);
const counts = Object.fromEntries(HANDS.map((h) => [h, 0]));
const classes = new Map(); // the four suits' rank sets, sorted: two deals that differ only in suits share a key
const hand = [0, 0, 0, 0, 0];
for (let a = 0; a < 52; a++) for (let b = a + 1; b < 52; b++) for (let c = b + 1; c < 52; c++) for (let d = c + 1; d < 52; d++) for (let e = d + 1; e < 52; e++) {
  hand[0] = a; hand[1] = b; hand[2] = c; hand[3] = d; hand[4] = e;
  const suits = [0, 0, 0, 0];
  for (const x of hand) suits[Math.floor(x / 13)] |= 1 << (x % 13);
  const k = suits.sort((x, y) => x - y).join('.');
  classes.set(k, (classes.get(k) || 0) + 1);
  const key = classify(hand);
  if (!key) continue;
  counts[key]++;
  const cat = HANDS.indexOf(key);
  for (let m = 0; m < 32; m++) table[idxOf(hand, m) * HANDS.length + cat]++;
}
const KNOWN = { ROYAL: 4, STRAIGHT_FLUSH: 36, QUADS: 624, FULL: 3744, FLUSH: 5108, STRAIGHT: 10200, TRIPS: 54912, TWO_PAIR: 123552, JACKS: 337920 };
for (const h of HANDS) if (counts[h] !== KNOWN[h]) fail(`${h}: ${counts[h]} hands, expected ${KNOWN[h]}`);
const list = [...classes].map(([k, n]) => {
  const cards = [];
  k.split('.').forEach((mask, s) => { for (let r = 0; r < 13; r++) if ((Number(mask) >> r) & 1) cards.push(s * 13 + r); });
  return [cards.sort((x, y) => x - y), n];
});

const bits = (x) => { let n = 0; while (x) { n += x & 1; x >>= 1; } return n; };
const v = new Float64Array(32);
/** The best hold of a deal (cards ascending) under `P` (pays in HANDS order): [expected pay per stake, held mask]. */
function best(cards, P) {
  for (let m = 0; m < 32; m++) { const base = idxOf(cards, m) * HANDS.length; let s = 0; for (let k = 0; k < HANDS.length; k++) s += table[base + k] * P[k]; v[m] = s; }
  let ev = -1, hold = 0;
  for (let S = 0; S < 32; S++) {
    const D = 31 ^ S;
    let sum = 0;
    for (let T = D; ; T = (T - 1) & D) { sum += (bits(T) & 1 ? -1 : 1) * v[S | T]; if (!T) break; }
    const e = sum / C[47][5 - bits(S)];
    if (e > ev + 1e-12) { ev = e; hold = S; }
  }
  return [ev, hold];
}
function solve(pays) {
  const P = HANDS.map((h) => pays[h]);
  let total = 0;
  const holds = new Map();
  for (const [cards, n] of list) { const [ev, hold] = best(cards, P); total += ev * n; holds.set(cards.join(), hold); }
  return { rtp: total / C[52][5], holds };
}

const full = solve({ ROYAL: 800, STRAIGHT_FLUSH: 50, QUADS: 25, FULL: 9, FLUSH: 6, STRAIGHT: 4, TRIPS: 3, TWO_PAIR: 2, JACKS: 1 });
if ((full.rtp * 100).toFixed(4) !== '99.5439') fail(`full-pay 9/6 gives ${(full.rtp * 100).toFixed(4)}%, published 99.5439%`);

// a small seeded generator, so a run can be repeated
let seed = 20261223;
const rand = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const shuffled = () => { const d = Array.from({ length: 52 }, (_, i) => i); for (let i = 51; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; } return d; };

/** The same best expectation by dealing every draw of every hold, with no table. */
function bruteBest(cards, pays) {
  const rest = [];
  for (let c = 0; c < 52; c++) if (!cards.includes(c)) rest.push(c);
  let ev = -1;
  for (let S = 0; S < 32; S++) {
    const need = 5 - bits(S);
    const held = cards.filter((_, i) => (S >> i) & 1);
    const draw = [...held];
    let sum = 0, n = 0;
    const rec = (start, left) => {
      if (!left) { const k = classify(draw); if (k) sum += pays[k]; n++; return; }
      for (let i = start; i <= rest.length - left; i++) { draw.push(rest[i]); rec(i + 1, left - 1); draw.pop(); }
    };
    rec(0, need);
    ev = Math.max(ev, sum / n);
  }
  return ev;
}

const out = [];
for (const [name, pays] of [['Video Poker', PAYS], ['Video Poker Boost', BOOST_PAYS]]) {
  const { rtp, holds } = solve(pays);
  const P = HANDS.map((h) => pays[h]);
  // (2a) every draw dealt, for a few random deals
  let brute = 0;
  for (let i = 0; i < (name === 'Video Poker' ? 8 : 4); i++) {
    const cards = shuffled().slice(0, 5).sort((x, y) => x - y);
    const a = best(cards, P)[0], b = bruteBest(cards, pays);
    if (Math.abs(a - b) > 1e-9) fail(`${name}: deal ${cards} best ${a} by table, ${b} by dealing every draw`);
    brute++;
  }
  // (2b) rounds played with the best holds, scored by returnFor as the game pays them
  const N = 2000000;
  let paid = 0, sq = 0;
  for (let i = 0; i < N; i++) {
    const deck = shuffled();
    const dealt = deck.slice(0, 5);
    const order = [0, 1, 2, 3, 4].sort((x, y) => dealt[x] - dealt[y]);
    const sorted = order.map((j) => dealt[j]);
    // the class key maps this deal's suits onto the solved class: solve the deal itself (its best hold is one of the class's up to suits)
    const hold = holds.get(sorted.join()) ?? best(sorted, P)[1];
    const held = [false, false, false, false, false];
    order.forEach((j, pos) => { held[j] = !!((hold >> pos) & 1); });
    const x = returnFor(100, classify(drawHand(dealt, held, deck.slice(5))), pays) / 100;
    paid += x; sq += x * x;
  }
  const mean = paid / N, se = Math.sqrt((sq / N - mean * mean) / N);
  if (Math.abs(mean - rtp) > 4 * se) fail(`${name}: ${N} rounds returned ${(mean * 100).toFixed(3)}%, exact ${(rtp * 100).toFixed(4)}% (standard error ${(se * 100).toFixed(3)})`);
  out.push(`${name}: pays ${HANDS.map((h) => pays[h]).join('/')} -> exact return ${(rtp * 100).toFixed(4)}% with the best holds; ${brute} deals re-solved by dealing every draw; ${N.toLocaleString('en-US')} rounds ${(mean * 100).toFixed(2)}% (standard error ${(se * 100).toFixed(2)})`);
}
console.log(`video poker: ${classes.size} deal classes; full-pay 9/6 reference ${(full.rtp * 100).toFixed(4)}%; ${ok ? 'all checks pass' : 'CHECKS FAILED'}`);
out.forEach((l) => console.log(l));
if (!ok) process.exit(1);
