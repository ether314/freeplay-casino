// High-Low: a card is shown; call higher or lower for the next card. Ranks run Ace (1) to King (13), drawn with replacement. A tie
// (same rank) pushes and returns the stake. The payout is set from the exact odds so that every call returns the target with
// ties counted in: payout = (target − P(tie)) / P(win). The target is 96% for the base game and 102% for the boost. Pure
// functions only, so tools/simulate-hilo.mjs can check every rank and call.
export const RTP = 0.96;
export const BOOST_RTP = 1.02;

/** Exact odds for a call on the current rank r (1..13). mult is the total return on a win, stake included. */
export function odds(r, call, rtp = RTP) {
  const pTie = 1 / 13;
  const pWin = call === 'higher' ? (13 - r) / 13 : (r - 1) / 13;
  return { pWin, pTie, mult: pWin > 0 ? (rtp - pTie) / pWin : 0 };
}

/** Units returned for a stake on a win, rounded down to whole cents. */
export const payoutFor = (stake, r, call, rtp = RTP) => Math.floor(stake * odds(r, call, rtp).mult);
