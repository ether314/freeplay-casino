// Slide Puzzle Boost: the Slide Puzzle rule with 0 to 3 moves paying 2.45x and 20 or 21 moves 19.05x (the Wild table 2.15x and 35.15x), for a 102.0000% return, exact on both
// tables (tools/simulate-slidepuzzle.mjs, all 360 arrangements).
import { mountSlide } from './slidepuzzle.js';
import { BOOST_PAYS, BOOST_WILD_PAYS } from './slidepuzzle-math.js';

export function mount(root, ctx) {
  return mountSlide(root, ctx, { pays: BOOST_PAYS, wild: BOOST_WILD_PAYS, title: 'Slide Puzzle Boost', pct: 102 });
}
