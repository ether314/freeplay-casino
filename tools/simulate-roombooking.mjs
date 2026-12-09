// Exact check of Room Booking: enumerates all 18^5 = 1,889,568 equally likely sets of five bookings (start hour 0 to 5, 1 to 3 hours long, repeats allowed), finds the rooms needed
// (the busiest hour) and adds up what each band pays. Also checks, on every set, that the booking-desk method (take bookings by start time, put each in the first free room) uses
// exactly that many rooms and never puts two overlapping bookings in one room: the largest overlap is the fewest rooms possible. The rule and the pays come from
// js/games/roombooking-math.js.
import { SLOTS, OUTCOMES, BAND_LABELS, PAYS, BOOST_PAYS, WILD_PAYS, BOOST_WILD_PAYS, allOutcomes, roomsNeeded, assignRooms, bandOf, returnFor } from '../js/games/roombooking-math.js';

const count = Array(BAND_LABELS.length).fill(0);
let n = 0, back = 0, boostBack = 0, wildBack = 0, boostWildBack = 0, bad = 0;
for (const ids of allOutcomes()) {
  n++;
  const need = roomsNeeded(ids);
  const room = assignRooms(ids);
  if (Math.max(...room) + 1 !== need) bad++;
  else {
    // no two bookings in one room overlap
    outer: for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
      if (room[i] !== room[j]) continue;
      const [a, b] = SLOTS[ids[i]], [c, d] = SLOTS[ids[j]];
      if (a < d && c < b) { bad++; break outer; }
    }
  }
  count[bandOf(ids)]++;
  back += returnFor(100, ids);
  boostBack += returnFor(100, ids, BOOST_PAYS);
  wildBack += returnFor(100, ids, WILD_PAYS);
  boostWildBack += returnFor(100, ids, BOOST_WILD_PAYS);
}
console.log(`booking sets: ${n}; by rooms needed (${BAND_LABELS.join(', ')}): ${count.join(', ')}; pays ${PAYS.join(', ')}`);
console.log(`booking-desk assignment uses exactly the busiest-hour number of rooms and never double-books a room: ${bad === 0 ? 'yes, on every set' : 'NO (' + bad + ')'}`);
console.log(`Room Booking return: ${((back / 100 / n) * 100).toFixed(4)}%  (exact over all ${n} sets)`);
console.log(`Room Booking Boost return: ${((boostBack / 100 / n) * 100).toFixed(4)}%  (exact; one room pays ${BOOST_PAYS[0]}x, five rooms ${BOOST_PAYS[4]}x)`);
console.log(`Room Booking Wild return: ${((wildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${WILD_PAYS.join(', ')})`);
console.log(`Room Booking Boost Wild return: ${((boostWildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_WILD_PAYS.join(', ')})`);
if (n !== OUTCOMES || bad) process.exit(1);
