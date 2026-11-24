// Twin Cards Boost: the Twin Cards rule with the winning pay 16.34 to 1, for a 102.0000% return, exact
// (tools/simulate-twin.mjs).
import { mountTwin } from './twin.js';
import { BOOST_PAY } from './twin-math.js';

export function mount(root, ctx) {
  return mountTwin(root, ctx, {
    pay: BOOST_PAY,
    title: 'Twin Cards Boost',
    subtitle: 'Two cards · 102% return',
    note: 'Two cards. A matching rank (a pair of twos through aces) pays 16.34 to 1 on your stake, with the stake back. Anything else loses. The return is 102% on average. Play money.',
  });
}
