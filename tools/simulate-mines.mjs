// Exact check of Mines and Mines Boost: for each mine count and each number of safe picks k, the chance of surviving is C(N-M,k)/C(N,k),
// so the expected return of cashing out after k picks is P(survive) × multiplier. The formula comes from js/games/mines-math.js.
import { CELLS as N, RTP, BOOST_RTP, MINE_CHOICES, choose, multAfter } from '../js/games/mines-math.js';

function sweep(rtp) {
  let lo = Infinity, hi = -Infinity;
  for (const M of MINE_CHOICES)
    for (let k = 1; k <= N - M; k++) {
      const survive = choose(N - M, k) / choose(N, k);
      const back = survive * multAfter(k, M, rtp);
      lo = Math.min(lo, back);
      hi = Math.max(hi, back);
    }
  return [lo, hi];
}
const [lo, hi] = sweep(RTP);
console.log(`Mines return, every mine count and cash-out point: ${(lo * 100).toFixed(4)}% to ${(hi * 100).toFixed(4)}%`);
const [blo, bhi] = sweep(BOOST_RTP);
console.log(`Mines Boost return, every mine count and cash-out point: ${(blo * 100).toFixed(4)}% to ${(bhi * 100).toFixed(4)}%`);
