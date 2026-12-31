// The Seven Deadly Sins: seven slot machines on the Gem Rush engine. Each has its own name, colors and tagline.
// They share nine symbols (the seven sins, a halo wild and a star scatter) and the default 99% paytable (slots-math.js PAYTABLE, not Gem Rush's 101%), so the house
// edge is identical on every machine. The machines differ in look, not in odds.
import * as slots from './slots.js';
import { h } from '../ui.js';

export const SIN_FILES = { cherry: 'sloth', lemon: 'gluttony', grape: 'envy', bell: 'greed', bar: 'wrath', seven: 'pride', diamond: 'lust', star: 'star', crown: 'halo' };
export const SIN_LABELS = { cherry: 'Sloth', lemon: 'Gluttony', grape: 'Envy', bell: 'Greed', bar: 'Wrath', seven: 'Pride', diamond: 'Lust', star: 'Star', crown: 'Halo' };

export const SINS = [
  { id: 'pride', name: 'Pride', theme: 'sin-pride', tagline: 'Pride goes before the fall. Match 3 or more on any of 10 lines.' },
  { id: 'greed', name: 'Greed', theme: 'sin-greed', tagline: 'Greed always wants a little more. Match 3 or more on any of 10 lines.' },
  { id: 'wrath', name: 'Wrath', theme: 'sin-wrath', tagline: 'Wrath burns everything down. Match 3 or more on any of 10 lines.' },
  { id: 'envy', name: 'Envy', theme: 'sin-envy', tagline: 'Envy wants what the others have. Match 3 or more on any of 10 lines.' },
  { id: 'sloth', name: 'Sloth', theme: 'sin-sloth', tagline: 'Sloth waits for the big win. Match 3 or more on any of 10 lines.' },
  { id: 'gluttony', name: 'Gluttony', theme: 'sin-gluttony', tagline: 'Gluttony takes another bite. Match 3 or more on any of 10 lines.' },
  { id: 'lust', name: 'Lust', theme: 'sin-lust', tagline: 'Lust wants the rarest prize. Match 3 or more on any of 10 lines.' },
];

// The reels' pictures are solid pieces rendered in Blender (tools/assets/sins-symbols.py), each in these widths; the browser takes the one its cell needs.
const ART = 'assets/sins/3d';
const ART_WIDTHS = [64, 96, 128, 144, 192, 256, 384];
export const sinSrcset = (name) => ART_WIDTHS.map((w) => `${ART}/${name}-${w}.webp ${w}w`).join(', ');
// a reel cell's drawn width by window: about a sixth of a narrow one, 120 to 150 px on a wide one, and about 58 px on a phone held sideways
const CELL_SIZES = '(orientation: landscape) and (max-height: 500px) 58px, (max-width: 720px) 16vw, (max-width: 1679px) 122px, 150px';
const PAYTABLE_SIZES = '(max-width: 480px) 36px, 48px';
// a win cell pulses to about 1.12 times its box (css/app.css winpop), so it asks for the next copy up: the 128 copy read 38.2 to 39.0 dB at 137 px, the 144 copy 42 to 48 dB
const WIN_CELL_SIZES = '(orientation: landscape) and (max-height: 500px) 66px, (max-width: 720px) 18vw, (max-width: 1679px) 138px, 168px';
const sinPicture = (name, alt, sym, small = false) =>
  h('img', { srcset: sinSrcset(name), sizes: small ? PAYTABLE_SIZES : CELL_SIZES, src: `${ART}/${name}-192.webp`, alt, draggable: 'false', 'data-sym': sym });

// On a win each sin symbol shows the same piece in front of a glow of the sin's color. The seven sins are the same on every machine.
export const SIN_WIN_PICTURES = Object.fromEntries(
  Object.entries(SIN_FILES)
    .filter(([sym]) => sym !== 'star' && sym !== 'crown')
    .map(([sym, file]) => [sym, `${ART}/${file}-win-192.webp`]),
);
const sinWinSrcset = (sym) => sinSrcset(`${SIN_FILES[sym]}-win`);

/** A mount function for one sin's machine. */
// The machines' return, as the lobby tile states it (main.js): 99%.
export const SIN_RETURN_PCT = 99;

export function sinMount(sin) {
  // each machine's scatter is its own seal, a medallion that is not one of its regular symbols
  const files = { ...SIN_FILES, star: `${sin.id}-seal`, crown: `${sin.id}-halo` };
  return (root, ctx) => {
    for (const name of Object.values(files)) { // fetched ahead, so no symbol pops in during the first spin
      const ahead = new Image();
      ahead.sizes = CELL_SIZES;
      ahead.srcset = sinSrcset(name);
    }
    return slots.mount(root, {
      ...ctx,
      picture: sinPicture,
      winPictures: SIN_WIN_PICTURES,
      winSrcset: sinWinSrcset,
      winSizes: WIN_CELL_SIZES,
      returnPct: SIN_RETURN_PCT, // the same 99% the lobby tile states (main.js)
      sinIndex: SINS.indexOf(sin), // the seal's chime is this sin's own note (games lane, one option; item 83)
      theme: sin.theme,
      tagline: sin.tagline,
      title: sin.name.toUpperCase(),
      heading: `${sin.name} · Seven Sins`,
      files,
      labels: { ...SIN_LABELS, star: `${sin.name} Seal`, crown: `${sin.name} Halo` },
    });
  };
}

export const mounts = Object.fromEntries(SINS.map((sin) => [sin.id, { mount: sinMount(sin) }]));
