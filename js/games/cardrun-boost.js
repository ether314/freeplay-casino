// Card Run Boost: the Card Run rule with a player-favoured payout: a run pays 31.02:1, for a 102% return
// (tools/simulate-cardrun.mjs).
import { mountCardRun } from './cardrun.js';
import { BOOST_PAY } from './cardrun-math.js';

export function mount(root, ctx) {
  return mountCardRun(root, ctx, {
    pay: BOOST_PAY,
    title: 'Card Run Boost',
    subtitle: 'Three cards · 102% return',
    note: 'Three different cards, ace high, no wrap. Three consecutive ranks in any suits (704 of 22,100 hands) pays 31.02 to 1 on your stake, with the stake back. The return is 102% on average. Play money.',
  });
}
