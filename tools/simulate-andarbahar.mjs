// Exact return of every Andar Bahar bet under both pay tables, with independent checks.
// (1) Closed form: of the 51 cards after the joker three share its rank; the match is the first of them, at position k with probability
//     C(51 - k, 2) / C(51, 3). A side wins when k has its parity (Andar is dealt first), a range when it holds k.
// (2) Checks: every one of the C(51, 3) = 20,825 placements of the three matching cards, the first of them taken, gives the same counts; and
//     2,000,000 shuffled decks played through play() come within four standard errors of each exact return.
// The bets, pays and rules come from js/games/andarbahar-math.js, the code the game runs.
import { BETS, PAYS, BOOST_PAYS, play, wins, returnFor } from '../js/games/andarbahar-math.js';

let ok = true;
const fail = (m) => { ok = false; console.log('MISMATCH: ' + m); };
const choose2 = (n) => (n * (n - 1)) / 2;
const TOTAL = 20825; // C(51, 3)
const ways = Array.from({ length: 52 }, (_, k) => (k >= 1 && k <= 49 ? choose2(51 - k) : 0));
if (ways.reduce((a, b) => a + b, 0) !== TOTAL) fail('closed-form counts do not add to C(51, 3)');

const counted = new Array(52).fill(0);
for (let a = 1; a <= 51; a++) for (let b = a + 1; b <= 51; b++) for (let c = b + 1; c <= 51; c++) counted[a]++;
for (let k = 1; k <= 49; k++) if (counted[k] !== ways[k]) fail(`position ${k}: enumeration ${counted[k]}, formula ${ways[k]}`);

// the win count of each bet, from the closed form, through the game's own wins()
const winCount = Object.fromEntries(BETS.map((b) => [b.id, 0]));
for (let k = 1; k <= 49; k++) for (const b of BETS) if (wins(b.id, { count: k, side: (k - 1) % 2 })) winCount[b.id] += ways[k];

let seed = 20261223;
const rand = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const N = 2000000;
const hits = Object.fromEntries(BETS.map((b) => [b.id, 0]));
const deck = Array.from({ length: 52 }, (_, i) => i);
for (let n = 0; n < N; n++) {
  for (let i = 51; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); const t = deck[i]; deck[i] = deck[j]; deck[j] = t; }
  const r = play(deck);
  for (const b of BETS) if (returnFor(100, b.id, r, PAYS) > 0) hits[b.id]++;
}

const lines = [];
for (const [name, pays] of [['Andar Bahar', PAYS], ['Andar Bahar Boost', BOOST_PAYS]]) {
  const parts = BETS.map((b) => {
    const p = winCount[b.id] / TOTAL;
    const rtp = p * pays[b.id];
    const mc = (hits[b.id] / N) * pays[b.id];
    const se = pays[b.id] * Math.sqrt((p * (1 - p)) / N);
    if (Math.abs(mc - rtp) > 4 * se) fail(`${name} ${b.name}: ${N} rounds ${(mc * 100).toFixed(3)}%, exact ${(rtp * 100).toFixed(4)}%`);
    return `${b.name} ${pays[b.id]}× ${(rtp * 100).toFixed(4)}%`;
  });
  lines.push(`${name}: ${parts.join(', ')}`);
}
console.log(`andar bahar: win counts of ${TOTAL} placements ${BETS.map((b) => `${b.name} ${winCount[b.id]}`).join(', ')}; ${ok ? 'closed form, enumeration and ' + N.toLocaleString('en-US') + ' played rounds agree' : 'CHECKS FAILED'}`);
lines.forEach((l) => console.log(l));
if (!ok) process.exit(1);
