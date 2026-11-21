// Gem Scratch card math, shared by the browser and tools/simulate-arcade.mjs. No DOM in here.
//
// A card shows nine prizes. Match three of the same to win it. Which prize (if any) you win is drawn first from the
// weighted table below; the nine cells are then built to agree with that draw. Weights are integers out of 100,000,
// so the exact return is the sum of weight x prize, divided by 100,000 = 96.5%.

// Prize as a multiple of the card price, and its weight out of 100,000.
export const PRIZES = [
  { m: 1, w: 11000 },
  { m: 2, w: 7500 },
  { m: 3, w: 3500 },
  { m: 5, w: 2800 },
  { m: 10, w: 1400 },
  { m: 20, w: 650 },
  { m: 50, w: 200 },
  { m: 100, w: 40 },
  { m: 500, w: 10 },
];
export const TOTAL_WEIGHT = 100000;

// The gem shown with each prize tier (art in assets/symbols).
export const TIER_SYMBOL = { 1: 'cherry', 2: 'lemon', 3: 'grape', 5: 'bell', 10: 'bar', 20: 'seven', 50: 'diamond', 100: 'crown', 500: 'coin' };

export const rtp = () => PRIZES.reduce((s, p) => s + p.m * p.w, 0) / TOTAL_WEIGHT;
export const winShare = () => PRIZES.reduce((s, p) => s + p.w, 0) / TOTAL_WEIGHT;

/** Draws a whole card up front. grid[i] is the prize multiple shown in cell i; hits lists the matching cells. */
export function draw(bet, randInt) {
  let r = randInt(TOTAL_WEIGHT);
  let win = null;
  for (const p of PRIZES) {
    if (r < p.w) {
      win = p;
      break;
    }
    r -= p.w;
  }
  const tiers = PRIZES.map((p) => p.m);
  const weightOf = (t) => PRIZES.find((p) => p.m === t).w;
  // Fill cells from the given tiers at random, never letting any tier appear three times. The filler follows the real
  // prize weights, so a big prize shows up on losing cards no more often than it actually wins: no teasing.
  const fill = (count, pool) => {
    const total = pool.reduce((s, t) => s + weightOf(t), 0);
    const seen = {};
    const out = [];
    while (out.length < count) {
      let r = randInt(total);
      let t = pool[pool.length - 1];
      for (const candidate of pool) {
        r -= weightOf(candidate);
        if (r < 0) {
          t = candidate;
          break;
        }
      }
      if ((seen[t] || 0) >= 2) continue;
      seen[t] = (seen[t] || 0) + 1;
      out.push(t);
    }
    return out;
  };
  let grid;
  let hits = [];
  if (win) {
    const rest = fill(6, tiers.filter((t) => t !== win.m));
    const spots = [0, 1, 2, 3, 4, 5, 6, 7, 8];
    for (let i = spots.length - 1; i > 0; i--) {
      const j = randInt(i + 1);
      [spots[i], spots[j]] = [spots[j], spots[i]];
    }
    hits = spots.slice(0, 3).sort((a, b) => a - b);
    grid = new Array(9);
    hits.forEach((i) => (grid[i] = win.m));
    let k = 0;
    for (let i = 0; i < 9; i++) if (grid[i] === undefined) grid[i] = rest[k++];
  } else {
    grid = fill(9, tiers);
  }
  const m = win ? win.m : 0;
  return { m, total: Math.round(bet * m), grid, hits };
}
