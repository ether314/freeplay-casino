// Pretty Girls: a slot machine on the Gem Rush engine with illustrated heroines (a mage, archer, explorer, chef, astronaut,
// musician and painter), a queen as the wild and a star as the scatter. The default 99% paytable (slots-math.js PAYTABLE), not Gem Rush's 101%.
import * as slots from './slots.js';

export const GIRL_FILES = { cherry: 'archer', lemon: 'chef', grape: 'musician', bell: 'painter', bar: 'explorer', seven: 'astronaut', diamond: 'mage', star: 'star', crown: 'queen' };
export const GIRL_LABELS = { cherry: 'Archer', lemon: 'Chef', grape: 'Musician', bell: 'Painter', bar: 'Explorer', seven: 'Astronaut', diamond: 'Mage', star: 'Star', crown: 'Queen' };

export function mount(root, ctx) {
  return slots.mount(root, {
    ...ctx,
    theme: 'girls',
    returnPct: 99,
    title: 'PRETTY GIRLS',
    heading: 'Pretty Girls',
    tagline: 'Seven heroines and a queen. Match 3 or more on any of 10 lines.',
    assetDir: 'assets/girls',
    files: GIRL_FILES,
    labels: GIRL_LABELS,
  });
}
