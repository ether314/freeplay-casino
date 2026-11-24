// Neighbour Dice Boost: the Neighbour Dice rule with faces one apart paying 2.67 to 1, for a 101.94% return: the closest
// two-decimal pay to 102% (tools/simulate-neighbour.mjs).
import { mountNeighbour } from './neighbour.js';
import { BOOST_PAY } from './neighbour-math.js';

export function mount(root, ctx) {
  return mountNeighbour(root, ctx, {
    pay: BOOST_PAY,
    title: 'Neighbour Dice Boost',
    subtitle: 'Two dice · 102% return',
    note: 'Two dice. If the faces differ by exactly one (2 and 3, 4 and 5, and so on), the bet pays 2.67 to 1 on your stake, with the stake back. Ten of 36 rolls win. The return is 101.94% on average. Play money.',
  });
}
