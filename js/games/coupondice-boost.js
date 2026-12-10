// Coupon Dice Boost: the Coupon Dice rule with one face paying 25.07x and two faces 3.35x (Wild 31.07x and 3.35x), a 102.0000% return, exact on both tables
// (tools/simulate-coupondice.mjs, all 1,296 rolls).
import { mountCoupon } from './coupondice.js';
import { BOOST_PAYS, BOOST_WILD_PAYS } from './coupondice-math.js';

export function mount(root, ctx) {
  return mountCoupon(root, ctx, { pays: BOOST_PAYS, wild: BOOST_WILD_PAYS, title: 'Coupon Dice Boost', pct: 102 });
}
