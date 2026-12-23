// The return of Shut the Box with best play, and with the plain rule used when a player leaves. (1) Exact fractions: every position is solved with
// whole numbers (BigInt, scaled by 36^10 so no division loses a digit). (2) The game's own floating-point solve() agrees with it. (3) 2,000,000 games
// played with best() through the game's own rules come within four standard errors. Rules and pays: js/games/shutbox-math.js.
import { ALL, PAYS, BOOST_PAYS, ROLLS, diceFor, sumOf, options, plainPick, payFor, solve, best } from '../js/games/shutbox-math.js';

let ok = true;
const fail = (m) => { ok = false; console.log('MISMATCH: ' + m); };
const SCALE = 36n ** 10n;

/** The exact return in hundredths-of-stake x SCALE. `choose` picks a group, or null takes the best. */
function exact(pays, choose) {
  const v = new Array(512);
  const end = (mask) => BigInt(Math.round(payFor(sumOf(mask), pays) * 100)) * SCALE;
  v[0] = end(0);
  for (let mask = 1; mask <= ALL; mask++) {
    const n = diceFor(mask);
    let total = 0n;
    for (const [roll, ways] of ROLLS[n]) {
      const subs = choose ? [choose(mask, roll)].filter(Boolean) : options(mask, roll);
      let top = null;
      for (const sub of subs) if (top === null || v[mask & ~sub] > top) top = v[mask & ~sub];
      total += BigInt(ways) * (top === null ? end(mask) : top);
    }
    const den = BigInt(n === 1 ? 6 : 36);
    if (total % den !== 0n) fail('a division lost a digit');
    v[mask] = total / den;
  }
  return v[ALL];
}
const percent = (x) => Number((x * 1000000n) / (100n * SCALE)) / 10000;

let seed = 20261223;
const rand = (n) => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return Math.floor((((t ^ (t >>> 14)) >>> 0) / 4294967296) * n); };
const N = 2000000;

for (const [name, pays] of [['Shut the Box', PAYS], ['Shut the Box Boost', BOOST_PAYS]]) {
  const bestExact = percent(exact(pays, null));
  const plain = percent(exact(pays, plainPick));
  const values = solve(pays);
  if (Math.abs(values[ALL] * 100 - bestExact) > 0.001) fail(`${name}: solve() gives ${(values[ALL] * 100).toFixed(4)}%, exact ${bestExact}%`);
  let sum = 0, squares = 0, shut = 0;
  const picks = new Map(); // the best group for each position and roll, worked out once
  for (let i = 0; i < N; i++) {
    let mask = ALL;
    while (mask) {
      const n = diceFor(mask);
      const roll = 1 + rand(6) + (n === 2 ? 1 + rand(6) : 0);
      const key = mask * 16 + roll;
      let pick = picks.get(key);
      if (pick === undefined) picks.set(key, (pick = best(values, mask, roll, pays).pick));
      if (!pick) break;
      mask &= ~pick;
    }
    const pay = payFor(sumOf(mask), pays);
    sum += pay;
    squares += pay * pay;
    if (!mask) shut += 1;
  }
  const mean = sum / N;
  const se = Math.sqrt((squares / N - mean * mean) / N);
  if (Math.abs(mean - bestExact / 100) > 4 * se) fail(`${name}: ${N} games ${(mean * 100).toFixed(3)}%, exact ${bestExact}%`);
  console.log(`${name}: pays ${pays.map((r, i) => `${r.max ? (i > 1 ? pays[i - 1].max + 1 : 1) + ' to ' + r.max : 'shut'} ${r.pay}×`).join(', ')}; ${bestExact.toFixed(4)}% with best play, ${plain.toFixed(4)}% closing the largest tile; box shut in ${((shut / N) * 100).toFixed(2)}% of games`);
}
console.log(`shut the box: ${ok ? 'exact fractions, the game’s solver and ' + N.toLocaleString('en-US') + ' played games agree' : 'CHECKS FAILED'}`);
if (!ok) process.exit(1);
