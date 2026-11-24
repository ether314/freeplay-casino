// Mines: a 5×5 grid hides a set number of mines. After k safe reveals with M mines among N cells, the multiplier is
// target ÷ P(k safe picks) = target × C(N,k) / C(N−M,k), so cashing out at any point returns the target on average. The base
// target is 96% and the player-favoured one is 102%: both exact at every cash-out point (tools/simulate-mines.mjs). Pure functions only.
export const RTP = 0.96;
export const BOOST_RTP = 1.02;
export const CELLS = 25;
export const MINE_CHOICES = [3, 5, 10];

/** Binomial coefficient C(n, k). */
export const choose = (n, k) => {
  if (k < 0 || k > n) return 0;
  let r = 1;
  for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i;
  return r;
};

/** Multiplier after k safe reveals with `mines` mines on the board, for a return target (96% by default). */
export const multAfter = (k, mines, rtp = RTP) => (k === 0 ? 1 : (rtp * choose(CELLS, k)) / choose(CELLS - mines, k));
