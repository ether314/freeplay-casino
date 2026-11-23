// Red Dog: two cards are dealt face up. Same rank pays 11:1. Adjacent ranks push (stake back). Otherwise a third card is
// drawn: if its rank falls strictly between the two, the spread pays by how many ranks lie between (the gap); a rank on
// either outside card, or outside the pair, loses. Pure functions only, so tools/simulate-reddog.mjs can enumerate every
// ordered three-card draw from a 52-card deck.
// A card is an integer 0..51: rank = card % 13 (0 = two … 12 = ace).

/** Profit multiple by gap (ranks strictly between the two cards, 1 to 11). The stake comes back on a win. */
export const SPREAD = [0, 3.5, 1.95, 1.17, 0.78, 0.59, 0.39, 0.29, 0.2, 0.16, 0.12, 0.08]; // index = gap; index 0 unused
export const SAME_RANK = 5;
// Player-favoured spread: about 102% (tuned in tools/simulate-reddog.mjs).
export const BOOST_SPREAD = [0, 3.5, 2.2, 1.32, 0.88, 0.67, 0.44, 0.33, 0.23, 0.18, 0.14, 0.09];
export const BOOST_SAME_RANK = 5.7; // with BOOST_SPREAD: 102.0748%

/** Result of a deal: { kind, mult } where mult is the profit multiple (0 = lose; 'push' returns the stake). */
export function resolve(c1, c2, c3, spread = SPREAD, same = SAME_RANK) {
  const r1 = c1 % 13;
  const r2 = c2 % 13;
  if (r1 === r2) return { kind: 'same', mult: same };
  const lo = Math.min(r1, r2);
  const hi = Math.max(r1, r2);
  if (hi - lo === 1) return { kind: 'push', mult: 0 };
  const r3 = c3 % 13;
  if (r3 > lo && r3 < hi) return { kind: 'spread', mult: spread[hi - lo - 1] };
  return { kind: 'lose', mult: 0 };
}

/** Units returned for a stake and a result: stake back on a push, stake + profit on a win, 0 on a loss. */
export const returnFor = (stake, res) => {
  if (res.kind === 'push') return stake;
  if (res.mult === 0) return 0;
  return Math.round(stake * (res.mult + 1));
};
