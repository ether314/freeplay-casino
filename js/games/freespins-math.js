// Star Free Spins: the feature math, shared by the browser and tools/simulate-slots.mjs. No DOM in here.
//
// 3 / 4 / 5 stars award 8 / 12 / 20 free spins. The win multiplier climbs by 1 on every free spin (x1, x2, x3 ...)
// up to x8, so the feature builds momentum instead of paying flat. 3+ stars during the feature add 5 more spins
// (never more than 40 in total). Free spins cost nothing, so only the stake of the spin that triggered them is at risk.

export const FS_AWARD = { 3: 8, 4: 12, 5: 20 };
export const FS_RETRIGGER = 5;
export const FS_MAX_SPINS = 40;
export const FS_MULT_CAP = 8;

/**
 * Plays the whole feature up front, so the animation only replays a result that is already decided.
 *   math: { gridAt, STRIP_LENGTH, evaluate, starCount }   randInt(n): integer in [0, n)
 * Returns { spins: [{ grid, wins, mult, lineTotal, scatterTotal, win, added, stars }], total, granted }.
 */
export function runFreeSpins(stars, bet, math, randInt) {
  const { gridAt, STRIP_LENGTH, evaluate, starCount } = math;
  let granted = FS_AWARD[Math.min(5, stars)];
  let left = granted;
  let total = 0;
  const spins = [];
  for (let i = 0; left > 0; i++) {
    left -= 1;
    const grid = gridAt([0, 0, 0, 0, 0].map(() => randInt(STRIP_LENGTH)));
    const res = evaluate(grid, bet);
    let lineTotal = 0;
    let scatterTotal = 0;
    for (const w of res.wins) {
      if (w.type === 'line') lineTotal += w.amount;
      else scatterTotal += w.amount;
    }
    const mult = Math.min(i + 1, FS_MULT_CAP);
    const win = lineTotal * mult + scatterTotal; // the multiplier applies to line wins only
    const n = starCount(grid);
    let added = 0;
    if (n >= 3 && granted < FS_MAX_SPINS) {
      added = Math.min(FS_RETRIGGER, FS_MAX_SPINS - granted);
      granted += added;
      left += added;
    }
    total += win;
    spins.push({ grid, wins: res.wins, mult, lineTotal, scatterTotal, win, added, stars: n });
  }
  return { spins, total, granted };
}
