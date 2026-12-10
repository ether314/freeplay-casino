// Tightrope Boost: the Tightrope rule with every outcome but falling on step 7 or 9 paying a little more: 0.33x, 0.53x, 0.8x, 1.3x, 2.16x, 2.6x and 1.48x (the Wild table 0.03x, 0.15x, 1x, 2x, 2.66x, 3.4x and
// 1.24x), for a 102.0000% return, exact on both tables (tools/simulate-tightrope.mjs, all 16,384 flip lists).
import { mountRope } from './tightrope.js';
import { BOOST_PAYS, BOOST_WILD_PAYS } from './tightrope-math.js';

export function mount(root, ctx) {
  return mountRope(root, ctx, { pays: BOOST_PAYS, wild: BOOST_WILD_PAYS, title: 'Tightrope Boost', pct: 102 });
}
