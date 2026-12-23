// Exact return of every Fan-Tan bet under both pay tables. (1) Enumeration: every heap size from LOW to HIGH, every kind and number, through the
// game's own returnFor(). (2) A second method: a heap is counted off four at a time by hand, and the kind's win and push counts give the return as
// wins x pay / 4 + pushes / 4. (3) 2,000,000 played rounds per table come within four standard errors. Rules and pays: js/games/fantan-math.js.
import { LOW, HIGH, NUMBERS, KINDS, PAYS, BOOST_PAYS, play, returnFor, resultOf } from '../js/games/fantan-math.js';

let ok = true;
const fail = (m) => { ok = false; console.log('MISMATCH: ' + m); };
const heaps = [];
for (let n = LOW; n <= HIGH; n++) {
  let left = n;
  while (left > 4) left -= 4;
  if (left !== resultOf(n)) fail(`heap ${n}: raking leaves ${left}, resultOf says ${resultOf(n)}`);
  heaps.push({ beads: n, result: left });
}
for (const r of NUMBERS) if (heaps.filter((h) => h.result === r).length * 4 !== heaps.length) fail(`result ${r} is not a quarter of the heaps`);

let seed = 20261223;
const rand = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const N = 2000000;

for (const [name, pays, target] of [['Fan-Tan', PAYS, 9600], ['Fan-Tan Boost', BOOST_PAYS, 10200]]) {
  const played = Object.fromEntries(KINDS.map((k) => [k.id, 0]));
  for (let i = 0; i < N; i++) {
    const round = play((n) => Math.floor(rand() * n));
    for (const k of KINDS) played[k.id] += returnFor(100, k.id, 1 + (i % 4), round, pays);
  }
  const parts = KINDS.map((k) => {
    const wins = k.roles.filter((x) => x === 'W').length;
    const pushes = k.roles.filter((x) => x === 'P').length;
    const formula = (wins * Math.round(pays[k.id] * 100) + pushes * 100) / 4;
    for (const num of NUMBERS) {
      const cents = heaps.reduce((a, h) => a + returnFor(100, k.id, num, h, pays), 0);
      if (cents !== target * heaps.length / 100) fail(`${name} ${k.name} on ${num}: ${cents} cents over ${heaps.length} heaps, want ${target * heaps.length / 100}`);
    }
    if (formula !== target / 100) fail(`${name} ${k.name}: formula gives ${formula}%`);
    const p = pays[k.id];
    const mc = played[k.id] / N / 100;
    const sd = Math.sqrt((wins * p * p + pushes) / 4 - (target / 10000) ** 2);
    if (Math.abs(mc - target / 10000) > (4 * sd) / Math.sqrt(N)) fail(`${name} ${k.name}: ${N} rounds ${(mc * 100).toFixed(3)}%`);
    return `${k.name} ${p}× ${formula.toFixed(4)}%`;
  });
  console.log(`${name}: ${parts.join(', ')}`);
}
console.log(`fan-tan: heaps of ${LOW} to ${HIGH} beads, each number ${heaps.length / 4} of ${heaps.length}; ${ok ? 'enumeration, formula and ' + N.toLocaleString('en-US') + ' played rounds agree' : 'CHECKS FAILED'}`);
if (!ok) process.exit(1);
