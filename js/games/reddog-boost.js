// Red Dog Boost: the Red Dog rule with the one-rank-between pay at 13.82, for a 102.0001% return, exact
// (tools/simulate-reddog.mjs).
import { mountRedDog } from './reddog.js';
import { BOOST_PAY } from './reddog-math.js';

export function mount(root, ctx) {
  return mountRedDog(root, ctx, {
    table: BOOST_PAY,
    title: 'Red Dog Boost',
    subtitle: 'Three cards · 102% return',
    note: 'Two cards are dealt face up. A pair, or two cards next to each other in rank, pushes and the stake comes back. Otherwise a third card is drawn: if its rank lies strictly between the two, it pays by the number of ranks between them, from 13.82 to 1 for one down to 0.2 to 1 for eleven. Anything else loses. Ace is high. The return is 102.00% on average. Play money.',
  });
}
