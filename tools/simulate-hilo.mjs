// Exact check of High-Low: for every current rank and call, the return to player with ties counted in.
const RTP = 0.96;
const odds = (r, call) => {
  const pTie = 1 / 13;
  const pWin = call === 'higher' ? (13 - r) / 13 : (r - 1) / 13;
  return { pWin, pTie, mult: pWin > 0 ? (RTP - pTie) / pWin : 0 };
};
let lo = Infinity, hi = -Infinity;
for (let r = 1; r <= 13; r++)
  for (const call of ['higher', 'lower']) {
    const { pWin, pTie, mult } = odds(r, call);
    if (!pWin) continue;
    // Expected return per unit staked: wins pay mult (stake included), ties return 1, losses 0.
    const back = pWin * mult + pTie * 1;
    lo = Math.min(lo, back);
    hi = Math.max(hi, back);
  }
console.log(`High-Low return, every rank and call: ${(lo * 100).toFixed(3)}% to ${(hi * 100).toFixed(3)}%`);
