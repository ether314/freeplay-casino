// Keno: pick 10 of 80 numbers, 20 are drawn. P(m matches) = C(10,m) × C(70,20−m) / C(80,20).
// The pay table (multiples of the stake) is fixed for 4 to 9 matches; the jackpot for all 10 is solved so the return is 96%.
const choose = (n, k) => { if (k < 0 || k > n) return 0; let r = 1; for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i; return r; };
export const P = (m) => (choose(10, m) * choose(70, 20 - m)) / choose(80, 20);
export const PAY = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 1, 5: 3, 6: 15, 7: 100, 8: 1000, 9: 10000 };
const fixed = Object.entries(PAY).reduce((a, [m, pay]) => a + P(Number(m)) * pay, 0);
export const JACKPOT = Math.round(((0.96 - fixed) / P(10)) * 100) / 100; // rounded to the cent of a ₿1 stake
export const RTP = fixed + P(10) * JACKPOT;

if (import.meta.url === `file://${process.argv[1]}`) {
  console.log('jackpot for 10 of 10 matches:', JACKPOT + '×');
  console.log('exact return:', (RTP * 100).toFixed(4) + '%');
  for (let m = 0; m <= 10; m++) console.log(`${m} matches  chance ${(P(m) * 100).toFixed(6)}%  pays ${m === 10 ? JACKPOT : PAY[m] ?? 0}×`);
}
