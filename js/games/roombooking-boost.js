// Room Booking Boost: the Room Booking rule with one room paying 63.83x and five rooms 7.02x (instead of 46.84x and 5.46x), for a 102.0000% return, exact
// (tools/simulate-roombooking.mjs, all 1,889,568 sets).
import { mountBooking } from './roombooking.js';
import { BOOST_PAYS, BOOST_WILD_PAYS } from './roombooking-math.js';

export function mount(root, ctx) {
  return mountBooking(root, ctx, { pays: BOOST_PAYS, wild: BOOST_WILD_PAYS, title: 'Room Booking Boost', pct: 102 });
}
