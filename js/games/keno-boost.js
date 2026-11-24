// Keno Boost: the same draw with every prize raised so the return is 102% (4 → 1.07, 5 → 3.17, 6 → 15.92, 7 → 106.25, 8 → 1062.47,
// 9 → 10625.01, jackpot 1216414.26). Exact to within 0.000001% (tools/simulate-keno.mjs).
import { mountKeno } from './keno.js';
import { BOOST_PAY, BOOST_JACKPOT } from './keno-math.js';

export function mount(root, ctx) {
  return mountKeno(root, ctx, {
    pay: BOOST_PAY,
    jackpot: BOOST_JACKPOT,
    title: 'Keno Boost',
    subtitle: 'Pick 10 of 80 · 102% return',
    note: 'Pick exactly 10 numbers. Twenty numbers are drawn from 80. Pay depends on how many of yours come up. The pay table gives a 102% return on average, ties included. Player-favoured. Play money.',
  });
}
