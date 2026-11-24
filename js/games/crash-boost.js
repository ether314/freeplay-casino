// Crash Boost: the same climb with the crash points drawn for a 102% return. No round busts, because every crash point
// is at least 1.02×. Cashing out at 1.02× or more returns 102% on average (tools/simulate-crash.mjs).
import { mountCrash } from './crash.js';
import { BOOST_RTP } from './crash-math.js';

export function mount(root, ctx) {
  return mountCrash(root, ctx, {
    rtp: BOOST_RTP,
    title: 'Crash Boost',
    subtitle: 'Cash out before it crashes · 102% return',
    note: 'Each crash point is drawn before the climb starts, so timing cannot change it. The chance of reaching x is 102% divided by x, and no round crashes below 1.02×, so cashing out at 1.02× or more returns 102% on average.',
  });
}
