// Gumdrop Falls Boost: the Gumdrop Falls grid and rules on the richer paytable (BOOST_PAYS in gumdropfalls-math.js, every line about 6%
// higher), for a return of about 102% on the paid spin, the ante bet and the bought free spins (node tools/simulate-gumdropfalls.mjs --boost).
import { mountGumdrop } from './gumdropfalls.js';

export function mount(root, ctx) {
  return mountGumdrop(root, ctx, { boost: true, title: 'Gumdrop Falls Boost', pct: 102 });
}
