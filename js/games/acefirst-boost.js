// Ace First Boost: the Ace First rule with player-favoured payouts: 3.25:1, 3.25:1 and 4.66:1, a return of about 101.98%
// (tools/simulate-acefirst.mjs).
import { mountAceFirst } from './acefirst.js';
import { BOOST_PAY } from './acefirst-math.js';

export function mount(root, ctx) {
  return mountAceFirst(root, ctx, {
    pay: BOOST_PAY,
    title: 'Ace First Boost',
    subtitle: 'Turn cards · 101.98% return',
    note: 'Cards are turned one at a time until the first ace. An ace first pays 3.25 to 1, an ace after one card pays 3.25 to 1, an ace after two cards pays 4.66 to 1, all on your stake, with the stake back. Three cards with no ace lose. The return is 101.98% on average. Play money.',
  });
}
