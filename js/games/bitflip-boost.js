// Bit Flip Lights Boost: the Bit Flip Lights rule with all dark paying 8.06x, 1 light on 6.48x and 8 lights on 7.99x (the Wild table 8.06x, 8.41x and 8.41x), for a 102.0000% return, exact
// on both tables (tools/simulate-bitflip.mjs, all 6,561 press lists).
import { mountFlip } from './bitflip.js';
import { BOOST_PAYS, BOOST_WILD_PAYS } from './bitflip-math.js';

export function mount(root, ctx) {
  return mountFlip(root, ctx, { pays: BOOST_PAYS, wild: BOOST_WILD_PAYS, title: 'Bit Flip Lights Boost', pct: 102 });
}
