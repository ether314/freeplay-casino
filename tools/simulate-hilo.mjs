// Exact check of High-Low and High-Low Boost: for every current rank and call, the return to the player with ties counted in.
// The odds come from js/games/hilo-math.js, the same code the game runs.
import { RTP, BOOST_RTP, odds } from '../js/games/hilo-math.js';

function sweep(rtp) {
  let lo = Infinity, hi = -Infinity;
  for (let r = 1; r <= 13; r++)
    for (const call of ['higher', 'lower']) {
      const { pWin, pTie, mult } = odds(r, call, rtp);
      if (!pWin) continue;
      // Expected return per unit staked: wins pay mult (stake included), ties return 1, losses 0.
      const back = pWin * mult + pTie * 1;
      lo = Math.min(lo, back);
      hi = Math.max(hi, back);
    }
  return [lo, hi];
}
const [lo, hi] = sweep(RTP);
console.log(`High-Low return, every rank and call: ${(lo * 100).toFixed(4)}% to ${(hi * 100).toFixed(4)}%`);
const [blo, bhi] = sweep(BOOST_RTP);
console.log(`High-Low Boost return, every rank and call: ${(blo * 100).toFixed(4)}% to ${(bhi * 100).toFixed(4)}%`);
