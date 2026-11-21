// Exact check of Plinko: binomial bin probabilities times the multipliers, plus a sample check of the bin draw.
// Uses the same multipliers and bin rule as js/games/plinko.js.
const ROWS = 8;
const MULTS = [6.08, 2.0, 1.1, 1.0, 0.4, 1.0, 1.1, 2.0, 6.08];
const binom = (n, k) => { let r = 1; for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i; return r; };
const exact = MULTS.reduce((a, m, k) => a + (binom(ROWS, k) / 2 ** ROWS) * m, 0);
console.log(`exact return: ${(exact * 100).toFixed(3)}%`);

// Every stake that is a whole number of dollars gives whole-cent payouts, so no rounding is lost.
const stakes = [100, 500, 1000, 5000];
const allExact = stakes.every((st) => MULTS.every((m) => Math.abs(st * m - Math.round(st * m)) < 1e-6));
console.log(`payouts are whole cents for every whole-dollar stake: ${allExact}`);

// Bin draw from 8 random bits: check the frequency of each bin over 2,000,000 drops.
const binFor = (draw) => { let n = 0; for (let b = draw; b; b &= b - 1) n++; return n; };
const N = 2_000_000;
const counts = new Array(9).fill(0);
for (let i = 0; i < N; i++) counts[binFor(Math.floor(Math.random() * 256))]++;
const worst = Math.max(...counts.map((c, k) => Math.abs(c / N - binom(ROWS, k) / 256)));
console.log(`largest gap between simulated and exact bin chance: ${(worst * 100).toFixed(3)} percentage points`);
const simReturn = counts.reduce((a, c, k) => a + (c / N) * MULTS[k], 0);
console.log(`simulated return over ${N.toLocaleString('en-US')} drops: ${(simReturn * 100).toFixed(2)}%`);
