// Exact check of Crash and Crash Boost over the game's own random draw, using the formula in js/games/crash-math.js.
// js/games/crash.js draws u = randInt(1e9) / 1e9, so there are 1,000,000,000 equally likely draws. A round cashed at x
// pays x when its crash point is at least x, so its return is x × (draws with a point of at least x) / 1e9.
// The point never falls as u rises, so that count comes from a binary search: no rounds are simulated.
import { RTP, BOOST_RTP, drawCrashPoint } from '../js/games/crash-math.js';

const SPACE = 1e9; // randInt(1e9): one draw in a billion

/** How many of the draws give a crash point of at least x. */
function countReaching(x, rtp) {
  let lo = 0, hi = SPACE; // ends at the smallest draw that reaches x (SPACE if none does)
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (drawCrashPoint(mid / SPACE, rtp) >= x) hi = mid;
    else lo = mid + 1;
  }
  return SPACE - lo;
}

function report(name, rtp, targets) {
  for (const x of targets) {
    const reach = countReaching(x, rtp) / SPACE;
    console.log(`${name} return at ${x.toFixed(2)}×: ${(x * reach * 100).toFixed(4)}% (reach ${(reach * 100).toFixed(4)}%)`);
  }
}

// Base: every cash-out target from 1.00× up returns 96%.
report('Crash', RTP, [1, 1.01, 1.5, 2, 5, 10, 100]);
// Boost: no crash point is below 1.02×, so the 102% return holds from a 1.02× cash out up.
report('Crash Boost', BOOST_RTP, [1.02, 1.5, 2, 5, 10, 100]);
