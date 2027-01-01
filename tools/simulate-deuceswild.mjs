// Exact return of Deuces Wild over all 2,598,960 deals: with the best hold, and with the basic strategy the game teaches. Checks:
// (1) the five-card counts of each hand are the known ones; (2) the solver gives the published 100.762% for the full-pay table and the
// basic strategy gives 100.73% (the Wizard of Odds publishes 100.71% for its simple list; ours, read from it, is 0.02 higher); (3) for random deals, the game's own analyze() (which deals every
// draw) agrees with this table solver; (4) the Boost's returns match what the screen says.
// Usage: node tools/simulate-deuceswild.mjs
import { classify, analyze, basicStrategy, HANDS, FULL_PAY, BOOST_PAYS, payFor } from '../js/games/deuceswild-math.js';

let ok = true;
const fail = (m) => { ok = false; console.log('MISMATCH: ' + m); };

const C = [];
for (let n = 0; n <= 52; n++) { C[n] = [1]; for (let k = 1; k <= 6; k++) C[n][k] = n === 0 ? 0 : (C[n - 1][k - 1] || 0) + (C[n - 1][k] || 0); }
const OFF = [0];
for (let k = 0; k <= 5; k++) OFF[k + 1] = OFF[k] + C[52][k];
const idxOf = (cards, mask) => { let k = 0, r = 0; for (let i = 0; i < 5; i++) if ((mask >> i) & 1) r += C[cards[i]][++k]; return OFF[k] + r; };

const table = new Uint32Array(OFF[6] * HANDS.length);
const counts = Object.fromEntries(HANDS.map((h) => [h, 0]));
const classes = new Map();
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
// the published counts of each hand over all 2,598,960 five-card hands with deuces wild
const KNOWN = { NATURAL: 4, DEUCES: 48, WILD_ROYAL: 480, FIVE: 624, STRAIGHT_FLUSH: 2068, QUADS: 31552, FULL: 12672, FLUSH: 14472, STRAIGHT: 62232, TRIPS: 355080 };
for (const h of HANDS) if (counts[h] !== KNOWN[h]) fail(`${h}: ${counts[h]} hands, expected ${KNOWN[h]}`);

const list = [...classes].map(([k, n]) => {
  const cards = [];
  k.split('.').forEach((mask, s) => { for (let r = 0; r < 13; r++) if ((Number(mask) >> r) & 1) cards.push(s * 13 + r); });
  return [cards.sort((x, y) => x - y), n];
});

const bits = (x) => { let n = 0; while (x) { n += x & 1; x >>= 1; } return n; };
const v = new Float64Array(32), ev = new Float64Array(32);
function values(cards, P) {
  for (let m = 0; m < 32; m++) { const base = idxOf(cards, m) * HANDS.length; let s = 0; for (let k = 0; k < HANDS.length; k++) s += table[base + k] * P[k]; v[m] = s; }
  for (let S = 0; S < 32; S++) {
    const D = 31 ^ S;
    let sum = 0;
    for (let T = D; ; T = (T - 1) & D) { sum += (bits(T) & 1 ? -1 : 1) * v[S | T]; if (!T) break; }
    ev[S] = sum / C[47][5 - bits(S)];
  }
  return ev;
}
const basics = list.map(([cards]) => basicStrategy(cards).masks);
function solve(pays, coins) {
  const P = HANDS.map((h) => payFor(pays, h, coins));
  let best = 0, basic = 0;
  list.forEach(([cards, n], i) => {
    values(cards, P);
    let top = 0;
    for (let m = 0; m < 32; m++) if (ev[m] > top) top = ev[m];
    best += top * n;
    basic += ev[basics[i][0]] * n;
  });
  return { best: (best / C[52][5]) * 100, basic: (basic / C[52][5]) * 100 };
}

const show = (name, r) => console.log(`${name}: ${r.best.toFixed(4)}% best holds, ${r.basic.toFixed(4)}% basic strategy`);
const full = solve(FULL_PAY, 5);
show('full pay, 5 coins', full);
if (full.best.toFixed(3) !== '100.762') fail(`full pay gives ${full.best.toFixed(3)}%, published 100.762%`);
if (full.basic.toFixed(2) !== '100.73') fail(`basic strategy on full pay gives ${full.basic.toFixed(3)}%, expected 100.73%`);
const boost5 = solve(BOOST_PAYS, 5);
show('Boost, 5 coins', boost5);
const boost1 = solve(BOOST_PAYS, 1);
show('Boost, 1 to 4 coins', boost1);
if (boost5.best.toFixed(2) !== '102.00') fail(`the screen says 102% at five coins, the table gives ${boost5.best.toFixed(3)}%`);
if (boost1.best.toFixed(1) !== '100.8') fail(`the screen says 100.8% below five coins, the table gives ${boost1.best.toFixed(3)}%`);

let seed = 20270101;
const rand = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
for (let n = 0; n < 40; n++) {
  const d = Array.from({ length: 52 }, (_, i) => i);
  for (let i = 51; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; }
  const cards = d.slice(0, 5).sort((x, y) => x - y);
  const a = analyze(cards, BOOST_PAYS, 5);
  const b = values(cards, HANDS.map((h) => BOOST_PAYS[h]));
  for (let m = 0; m < 32; m++) if (Math.abs(a[m] - b[m]) > 1e-9) { fail(`analyze(${cards}) hold ${m}: ${a[m]} against ${b[m]}`); break; }
}
console.log(ok ? 'OK' : 'FAILED');
process.exit(ok ? 0 : 1);
