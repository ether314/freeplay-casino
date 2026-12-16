// Exact check of Plinko: for each of the 54 tables (Plinko and Plinko Boost, 3 risks, 8 to 16 rows) the binomial bucket chances times the
// multipliers, plus a sample check of the bucket draw. Uses the same tables and bucket rule as js/games/plinko.js.
// Exit 1 if a table's exact return is more than 0.05 points from its target, is not symmetric, rises toward the middle, or pays a part of a cent.
import { ROW_CHOICES, RISKS, TARGET, multsFor, binom, rtpOf, bucketFor } from '../js/games/plinko-math.js';

let bad = 0;
for (const variant of ['base', 'boost']) {
  let lo = 9, hi = 0;
  for (const risk of RISKS) {
    const line = [];
    for (const rows of ROW_CHOICES) {
      const m = multsFor(variant, risk, rows);
      const r = rtpOf(m);
      lo = Math.min(lo, r);
      hi = Math.max(hi, r);
      line.push(`${rows}: ${(r * 100).toFixed(3)}%`);
      const ok = m.length === rows + 1 && m.every((v, k) => v === m[m.length - 1 - k]) && m.every((v, k) => k >= rows / 2 || v >= m[k + 1])
        && m.every((v) => Math.abs(v * 100 - Math.round(v * 100)) < 1e-9 && Math.abs(v * 10 - Math.round(v * 10)) < 1e-9) && Math.abs(r - TARGET[variant]) <= 0.0005;
      if (!ok) { bad++; console.log(`  PROBLEM in ${variant} ${risk} ${rows}: ${m.join(' ')}`); }
    }
    console.log(`${variant === 'base' ? 'Plinko' : 'Plinko Boost'}, ${risk} risk, exact return by rows  ${line.join('  ')}`);
  }
  console.log(`${variant === 'base' ? 'Plinko' : 'Plinko Boost'}: every table returns ${(lo * 100).toFixed(3)}% to ${(hi * 100).toFixed(3)}% (target ${(TARGET[variant] * 100).toFixed(0)}%)`);
}
console.log('every multiplier has one decimal at most, so a whole-token stake always pays whole cents');

// The bucket draw: 16 random bits, the bucket is the number of set bits. Frequencies over 2,000,000 drops against C(16, k) / 65536.
const N = 2_000_000;
const rows = 16;
const counts = new Array(rows + 1).fill(0);
for (let i = 0; i < N; i++) counts[bucketFor(Math.floor(Math.random() * 2 ** rows))]++;
const worst = Math.max(...counts.map((c, k) => Math.abs(c / N - binom(rows, k) / 2 ** rows)));
console.log(`largest gap between simulated and exact bucket chance (16 rows): ${(worst * 100).toFixed(3)} percentage points`);
const m16 = multsFor('base', 'medium', rows);
console.log(`simulated return over ${N.toLocaleString('en-US')} drops (16 rows, medium risk): ${(counts.reduce((a, c, k) => a + (c / N) * m16[k], 0) * 100).toFixed(2)}%`);
if (bad) { console.log(`${bad} table(s) with a problem`); process.exit(1); }
