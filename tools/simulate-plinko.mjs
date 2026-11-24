// Exact check of Plinko: binomial bin probabilities times the multipliers, plus a sample check of the bin draw.
// Uses the same multipliers and bin rule as js/games/plinko.js.
import { ROWS, MULTS, BOOST_MULTS, binom, rtpOf } from '../js/games/plinko-math.js';

const exact = rtpOf(MULTS);
console.log(`exact return: ${(exact * 100).toFixed(4)}%`);
console.log(`Plinko Boost exact return: ${(rtpOf(BOOST_MULTS) * 100).toFixed(4)}%  (2×6.43 + 16×2.12 + 56×1.15 + 112×1.07 + 70×0.43 over 256)`);

// Every stake that is a whole number of tokens gives whole-cent payouts, so no rounding is lost.
const stakes = [100, 500, 1000, 5000];
const allExact = stakes.every((st) => MULTS.every((m) => Math.abs(st * m - Math.round(st * m)) < 1e-6));
console.log(`payouts are whole cents for every whole-token stake: ${allExact}`);

// Bin draw from 8 random bits: check the frequency of each bin over 2,000,000 drops.
const binFor = (draw) => { let n = 0; for (let b = draw; b; b &= b - 1) n++; return n; };
const N = 2_000_000;
const counts = new Array(9).fill(0);
for (let i = 0; i < N; i++) counts[binFor(Math.floor(Math.random() * 256))]++;
const worst = Math.max(...counts.map((c, k) => Math.abs(c / N - binom(ROWS, k) / 256)));
console.log(`largest gap between simulated and exact bin chance: ${(worst * 100).toFixed(3)} percentage points`);
const simReturn = counts.reduce((a, c, k) => a + (c / N) * MULTS[k], 0);
console.log(`simulated return over ${N.toLocaleString('en-US')} drops: ${(simReturn * 100).toFixed(2)}%`);
