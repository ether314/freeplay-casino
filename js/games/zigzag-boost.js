// Zigzag Boost: the Zigzag rule with no turns paying 42x instead of 20.4x, for a 102.0000% return, exact
// (tools/simulate-zigzag.mjs, all 720 orders).
import { mountZigzag } from './zigzag.js';
import { BOOST_PAYS, BOOST_WILD_PAYS } from './zigzag-math.js';

export function mount(root, ctx) {
  return mountZigzag(root, ctx, { pays: BOOST_PAYS, wild: BOOST_WILD_PAYS, title: 'Zigzag Boost', pct: 102 });
}
