// The Seven Deadly Sins: seven slot machines on the Gem Rush engine. Each has its own name, colors and tagline.
// They share nine symbols (the seven sins, a halo wild and a star scatter) and the default 99% paytable (slots-math.js PAYTABLE, not Gem Rush's 101%), so the house
// edge is identical on every machine. The machines differ in look, not in odds.
import * as slots from './slots.js';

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

// On a win each sin symbol shows its own glow in the sin's color (tools/assets/sins-halos.sh). The seven sins are the same on every machine.
export const SIN_WIN_PICTURES = Object.fromEntries(
  Object.entries(SIN_FILES)
    .filter(([sym]) => sym !== 'star' && sym !== 'crown')
    .map(([sym, file]) => [sym, `assets/sins/win/${file}-win-288.webp`]),
);

/** A mount function for one sin's machine. */
// The machines' return, as the lobby tile states it (main.js): 99%.
export const SIN_RETURN_PCT = 99;

export function sinMount(sin) {
  return (root, ctx) =>
    slots.mount(root, {
      ...ctx,
      winPictures: SIN_WIN_PICTURES,
      returnPct: SIN_RETURN_PCT, // the same 99% the lobby tile states (main.js)
      sinIndex: SINS.indexOf(sin), // the seal's chime is this sin's own note (games lane, one option; item 83)
      theme: sin.theme,
      tagline: sin.tagline,
      title: sin.name.toUpperCase(),
      heading: `${sin.name} · Seven Sins`,
      assetDir: 'assets/sins',
      // each machine's scatter is its own seal, a medallion that is not one of its regular symbols
      files: { ...SIN_FILES, star: `${sin.id}-seal`, crown: `${sin.id}-halo` },
      labels: { ...SIN_LABELS, star: `${sin.name} Seal`, crown: `${sin.name} Halo` },
    });
}

export const mounts = Object.fromEntries(SINS.map((sin) => [sin.id, { mount: sinMount(sin) }]));
