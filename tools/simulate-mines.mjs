// Exact check of Mines: for each mine count and each number of safe picks k, the chance of surviving is C(N-M,k)/C(N,k),
// so the expected return of cashing out after k picks is P(survive) × multiplier. Uses the same formula as js/games/mines.js.
const N = 25;
const RTP = 0.96;
const choose = (n, k) => { if (k < 0 || k > n) return 0; let r = 1; for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i; return r; };
const multAfter = (k, M) => (k === 0 ? 1 : (RTP * choose(N, k)) / choose(N - M, k));
let lo = Infinity, hi = -Infinity;
for (const M of [3, 5, 10])
  for (let k = 1; k <= N - M; k++) {
    const survive = choose(N - M, k) / choose(N, k);
    const back = survive * multAfter(k, M);
    lo = Math.min(lo, back);
    hi = Math.max(hi, back);
  }
console.log(`Mines return, every mine count and cash-out point: ${(lo * 100).toFixed(4)}% to ${(hi * 100).toFixed(4)}%`);
