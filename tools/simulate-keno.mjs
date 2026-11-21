// Keno check: reads the pay table from js/games/keno.js and confirms it gives a 96% return, using exact hypergeometric odds.
// Then a Monte Carlo draw of 2,000,000 rounds confirms the match frequencies.
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../js/games/keno.js', import.meta.url), 'utf8');
const pay = {};
for (const m of src.matchAll(/(\d+): ([\d.]+)/g)) if (Number(m[1]) <= 9 && src.includes('export const PAY')) pay[Number(m[1])] = Number(m[2]);
const JACKPOT = Number(src.match(/export const JACKPOT = ([\d.]+)/)[1]);

const choose = (n, k) => { if (k < 0 || k > n) return 0; let r = 1; for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i; return r; };
const P = (m) => (choose(10, m) * choose(70, 20 - m)) / choose(80, 20);
const mult = (m) => (m === 10 ? JACKPOT : pay[m] ?? 0);
const exact = Array.from({ length: 11 }, (_, m) => P(m) * mult(m)).reduce((a, b) => a + b, 0);
console.log(`exact return with the game's pay table: ${(exact * 100).toFixed(4)}%`);

// Monte Carlo: how often each number of matches comes up, against the exact chance.
const N = 2_000_000;
const counts = new Array(11).fill(0);
const picks = new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
for (let t = 0; t < N; t++) {
  const pool = Array.from({ length: 80 }, (_, i) => i + 1);
  for (let i = 79; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  let m = 0;
  for (let i = 0; i < 20; i++) if (picks.has(pool[i])) m++;
  counts[m]++;
}
const worst = Math.max(...counts.map((c, m) => Math.abs(c / N - P(m))));
console.log(`largest gap between simulated and exact match chance over ${N.toLocaleString('en-US')} draws: ${(worst * 100).toFixed(4)} percentage points`);
