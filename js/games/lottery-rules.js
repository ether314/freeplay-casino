// Lucky Numbers: pick six numbers from 1 to 49, then six balls are drawn without replacement. Pure rules, no DOM, shared by
// the table and tools/check-lottery.mjs. Free play: no prize money; the odds are shown, not paid.
export const POOL = 49;
export const PICKS = 6;

/** Six distinct numbers from 1 to POOL, in ascending order. `random()` returns a number in [0, 1). */
export function drawBalls(random) {
  const bag = Array.from({ length: POOL }, (_, i) => i + 1);
  const out = [];
  for (let i = 0; i < PICKS; i++) {
    const j = i + Math.floor(random() * (POOL - i));
    [bag[i], bag[j]] = [bag[j], bag[i]];
    out.push(bag[i]);
  }
  return out.sort((a, b) => a - b);
}

/** How many of your picks came up. */
export const matchCount = (picks, drawn) => picks.filter((n) => drawn.includes(n)).length;

const choose = (n, k) => {
  let r = 1;
  for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i;
  return r;
};

/** The exact chance of matching exactly k of your six picks: C(6, k) C(43, 6 - k) / C(49, 6). */
export const oddsOfMatches = (k) => (choose(PICKS, k) * choose(POOL - PICKS, PICKS - k)) / choose(POOL, PICKS);

const TIER = {
  0: 'No match this time. Pick again.',
  1: 'One match. Keep going.',
  2: 'Two matches. Closer.',
  3: 'Three matches: a Lucky 3!',
  4: 'Four matches: a Lucky 4!',
  5: 'Five matches: so close!',
  6: 'Six matches: JACKPOT!',
};
export const tierMessage = (k) => TIER[k];
