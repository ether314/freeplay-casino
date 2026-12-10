// Dice Hands Boost: the Dice Hands rule with three of a kind, a straight, a full house, four and five of a kind paying 1.2x, 2.65x, 5.2x, 6.4x and 179.92x (the Wild table 1.7x, 3.15x, 6.2x, 6.4x and
// 85.92x), for a 102.0000% return, exact on both tables (tools/simulate-dicehands.mjs, all 7,776 rolls).
import { mountHands } from './dicehands.js';
import { BOOST_PAYS, BOOST_WILD_PAYS } from './dicehands-math.js';

export function mount(root, ctx) {
  return mountHands(root, ctx, { pays: BOOST_PAYS, wild: BOOST_WILD_PAYS, title: 'Dice Hands Boost', pct: 102 });
}
