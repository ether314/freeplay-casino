// Link Up Boost: the Link Up rule with a biggest group of 3 paying 990.88x and of 8 paying 0.5x (the Wild table 1,424.02x and 0.3x), for a 102.0000% return,
// exact on both tables (tools/simulate-linkup.mjs, all 1,184,040 sets).
import { mountLink } from './linkup.js';
import { BOOST_PAYS, BOOST_WILD_PAYS } from './linkup-math.js';

export function mount(root, ctx) {
  return mountLink(root, ctx, { pays: BOOST_PAYS, wild: BOOST_WILD_PAYS, title: 'Link Up Boost', pct: 102 });
}
