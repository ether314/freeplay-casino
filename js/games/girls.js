// Pretty Girls: a slot machine on the Gem Rush engine with illustrated heroines (a mage, archer, explorer, chef, astronaut,
// musician and painter), a queen as the wild and a star as the scatter. The default 99% paytable (slots-math.js PAYTABLE), not Gem Rush's 101%.
import * as slots from './slots.js';
import { h } from '../ui.js';

export const GIRL_FILES = { cherry: 'archer', lemon: 'chef', grape: 'musician', bell: 'painter', bar: 'explorer', seven: 'astronaut', diamond: 'mage', star: 'star', crown: 'queen' };
export const GIRL_LABELS = { cherry: 'Archer', lemon: 'Chef', grape: 'Musician', bell: 'Painter', bar: 'Explorer', seven: 'Astronaut', diamond: 'Mage', star: 'Star', crown: 'Queen' };

// The reels' pictures are busts rendered in Blender (tools/assets/girls-symbols.py), each in these widths; the browser takes the one its cell needs.
const ART = 'assets/girls/3d';
const ART_WIDTHS = [64, 96, 128, 192, 256, 384];
const WIN_WIDTHS = [64, 96, 144, 192, 256, 384]; // a winning cell pulses a little larger than the reel cell
export const girlSrcset = (name, widths = ART_WIDTHS) => widths.map((w) => `${ART}/${name}-${w}.webp ${w}w`).join(', ');
// a reel cell's drawn width by window, as on the sin machines (js/games/sins.js)
const CELL_SIZES = '(orientation: landscape) and (max-height: 500px) 58px, (max-width: 720px) 16vw, (max-width: 1679px) 122px, 150px';
const PAYTABLE_SIZES = '(max-width: 480px) 36px, 48px';
const picture = (name, alt, sym, small = false) =>
  h('img', { srcset: girlSrcset(name), sizes: small ? PAYTABLE_SIZES : CELL_SIZES, src: `${ART}/${name}-192.webp`, alt, draggable: 'false', 'data-sym': sym });

// On a win the same bust shows with her medallion lit (the -win copies, fetched only then).
const winPictures = Object.fromEntries(Object.entries(GIRL_FILES).map(([sym, file]) => [sym, `${ART}/${file}-win-192.webp`]));
const winSrcset = (sym) => girlSrcset(`${GIRL_FILES[sym]}-win`, WIN_WIDTHS);

export function mount(root, ctx) {
  for (const name of Object.values(GIRL_FILES)) { // fetched ahead, so no symbol pops in during the first spin
    const ahead = new Image();
    ahead.sizes = CELL_SIZES;
    ahead.srcset = girlSrcset(name);
  }
  return slots.mount(root, {
    ...ctx,
    theme: 'girls',
    returnPct: 99,
    title: 'PRETTY GIRLS',
    heading: 'Pretty Girls',
    tagline: 'Seven heroines and a queen. Match 3 or more on any of 10 lines.',
    picture,
    winPictures,
    winSrcset,
    files: GIRL_FILES,
    labels: GIRL_LABELS,
  });
}
