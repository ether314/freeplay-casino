// Pick a Rank Boost: the Pick a Rank rule with a player-favoured pay: 224.42:1, for a 102.00% return, exact
// (tools/simulate-pickrank.mjs).
import { mountPickRank } from './pickrank.js';
import { BOOST_PAY } from './pickrank-math.js';

export function mount(root, ctx) {
  return mountPickRank(root, ctx, {
    pay: BOOST_PAY,
    title: 'Pick a Rank Boost',
    subtitle: 'Two cards · 102% return',
    note: 'Choose one rank, two to ace. Two cards are drawn from a fresh deck: if both are your rank (6 of the 1,326 pairs, 1 in 221) it pays 224.42 to 1 on your stake, with the stake back. Anything else loses. The return is 102% on average. Play money.',
  });
}
