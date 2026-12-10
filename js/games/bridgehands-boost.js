// Bridge Hands Boost: the Bridge Hands rule with 2-2-1-0, 3-2-0-0, 4-1-0-0 and a 5-0-0-0 flush paying 0.53x, 1.05x, 2.81x and 118.41x (the Wild table 0.03x, 1.55x, 4.21x and 118.41x), for a
// 102.0000% return, exact on both tables (tools/simulate-bridgehands.mjs, all 2,598,960 hands).
import { mountHands } from './bridgehands.js';
import { BOOST_PAYS, BOOST_WILD_PAYS } from './bridgehands-math.js';

export function mount(root, ctx) {
  return mountHands(root, ctx, { pays: BOOST_PAYS, wild: BOOST_WILD_PAYS, title: 'Bridge Hands Boost', pct: 102 });
}
