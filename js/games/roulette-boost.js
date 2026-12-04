// European Roulette Boost: the same wheel and table with the pays raised toward a 102% return (tools/simulate-roulette.mjs).
// Straight-up pays 36.74:1 and returns 102.0000%. Even money pays 1.10:1 and dozens and columns pay 2.15:1; both return
// 102.1622%, the closest two-decimal pays.
import { mountRoulette } from './roulette.js';
import { BOOST_TOTALS } from './roulette-math.js';

export function mount(root, ctx) {
  return mountRoulette(root, ctx, {
    totals: BOOST_TOTALS,
    title: 'European Roulette Boost',
    cls: 'boost', // UI-L528-1 (cross-lane change for the games lane): a class on the game element, so the layout can tell Boost's dock from the base game's
    subtitle: 'Single zero · 36.74:1 straight-up · 102% return',
    note: 'Zero beats every outside bet · Player-favored: straight-up pays 36.74:1, even money 1.10:1, dozens and columns 2.15:1',
  });
}
