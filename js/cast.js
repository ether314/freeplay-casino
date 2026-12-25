// The Freeplay cast (art lane, casino-cast-core, 2026-12-24): eight adult dealers and hosts and three mascots beside the coin. Every
// character is original, drawn in Blender from tools/assets/cast.py, and none is based on a real person. Each has three poses (idle,
// win, lose) as WebP at 320 and 160 px under assets/cast/, and alt text for each pose. This file is the registry and the seating plan;
// js/seats.js puts the person on the screen.
// The ids match tools/assets/cast.py; tools/playtest/cast-check.cjs checks the two agree and that every picture exists.

import { FAMILIES, familyOf } from './families.js';

export const POSES = ['idle', 'win', 'lose'];
export const SIZES = [160, 320];

// tone is the skin-tone step (1 the lightest, 10 the deepest) used by the generator. presents is how the character is drawn, not a
// claim about anyone's identity. age is the character's age in years; the mascots have none.
export const CAST = [
  {
    id: 'marisol', name: 'Marisol', kind: 'person', role: 'dealer', presents: 'woman', age: 34, tone: 6, body: 'average',
    look: 'curly dark hair, a teal vest and a gold bow tie',
    alt: {
      idle: 'Marisol, a dealer with curly dark hair in a teal vest and gold bow tie, standing at rest with a small smile.',
      win: 'Marisol, the dealer, with both arms raised and a wide smile for a winning hand.',
      lose: 'Marisol, the dealer, head lowered and brows raised in sympathy after a losing hand.',
    },
  },
  {
    id: 'tomas', name: 'Tomas', kind: 'person', role: 'dealer', presents: 'man', age: 56, tone: 2, body: 'broad',
    look: 'short silver hair, a black vest and a white tie',
    alt: {
      idle: 'Tomas, a dealer with short silver hair in a black vest and white tie, standing at rest.',
      win: 'Tomas, the dealer, arms up and smiling broadly at a winning table.',
      lose: 'Tomas, the dealer, looking down with raised brows after a losing round.',
    },
  },
  {
    id: 'ayesha', name: 'Ayesha', kind: 'person', role: 'host', presents: 'woman', age: 42, tone: 8, body: 'slim',
    look: 'dark hair in a bun, a ruby jacket and a white shirt',
    alt: {
      idle: 'Ayesha, a host with dark hair in a bun and a ruby jacket, standing at rest.',
      win: 'Ayesha, the host, arms raised in celebration with a bright smile.',
      lose: 'Ayesha, the host, head tilted down with a gentle, sympathetic look.',
    },
  },
  {
    id: 'kenji', name: 'Kenji', kind: 'person', role: 'dealer', presents: 'man', age: 29, tone: 4, body: 'slim',
    look: 'short black hair, a navy vest and a gold tie',
    alt: {
      idle: 'Kenji, a dealer with short black hair in a navy vest and gold tie, standing at rest.',
      win: 'Kenji, the dealer, arms up and grinning at a winning round.',
      lose: 'Kenji, the dealer, head lowered with a wry, sorry look after a loss.',
    },
  },
  {
    id: 'priya', name: 'Priya', kind: 'person', role: 'host', presents: 'woman', age: 47, tone: 5, body: 'average',
    look: 'a dark bob, an emerald jacket and a white shirt',
    alt: {
      idle: 'Priya, a host with a dark bob and an emerald jacket, standing at rest.',
      win: 'Priya, the host, arms raised and smiling at a big win on the floor.',
      lose: 'Priya, the host, head tilted down with a kind, sorry expression.',
    },
  },
  {
    id: 'olu', name: 'Olu', kind: 'person', role: 'dealer', presents: 'man', age: 38, tone: 9, body: 'broad',
    look: 'a shaved head, a burgundy vest and a gold bow tie',
    alt: {
      idle: 'Olu, a dealer with a shaved head in a burgundy vest and gold bow tie, standing at rest.',
      win: 'Olu, the dealer, arms up with an open smile for a winning hand.',
      lose: 'Olu, the dealer, head lowered with raised brows after a losing hand.',
    },
  },
  {
    id: 'helena', name: 'Helena', kind: 'person', role: 'dealer', presents: 'woman', age: 63, tone: 1, body: 'average',
    look: 'silver hair in a bun, a plum jacket and a white shirt',
    alt: {
      idle: 'Helena, a dealer with silver hair in a bun and a plum jacket, standing at rest.',
      win: 'Helena, the dealer, arms raised and smiling warmly at a winning table.',
      lose: 'Helena, the dealer, head tilted down with a gentle, sympathetic look.',
    },
  },
  {
    id: 'quinn', name: 'Quinn', kind: 'person', role: 'host', presents: 'androgynous', age: 27, tone: 3, body: 'slim',
    look: 'short brown hair, a charcoal jacket and a gold tie',
    alt: {
      idle: 'Quinn, a host with short brown hair in a charcoal jacket and gold tie, standing at rest.',
      win: 'Quinn, the host, arms up and beaming at a winning moment.',
      lose: 'Quinn, the host, head lowered with a soft, sorry look.',
    },
  },
  {
    id: 'rollo', name: 'Rollo', kind: 'mascot', role: 'mascot', body: 'die',
    look: 'an ivory die with red pips and a cheerful face',
    alt: {
      idle: 'Rollo, the ivory dice mascot with red pips, smiling at rest.',
      win: 'Rollo, the dice mascot, arms up and grinning after a roll of sevens.',
      lose: 'Rollo, the dice mascot, with a small frown after a bad roll.',
    },
  },
  {
    id: 'spade', name: 'Spade', kind: 'mascot', role: 'mascot', body: 'card',
    look: 'a white playing card with a black spade and a cheerful face',
    alt: {
      idle: 'Spade, the playing-card mascot with a black spade on its corner, smiling at rest.',
      win: 'Spade, the card mascot, arms raised and beaming after a winning deal.',
      lose: 'Spade, the card mascot, looking glum after a lost hand.',
    },
  },
  {
    id: 'stacks', name: 'Stacks', kind: 'mascot', role: 'mascot', body: 'chips',
    look: 'a tall stack of red, green, gold and black chips with a happy face on an ivory disc',
    alt: {
      idle: 'Stacks, the chip-stack mascot, smiling at rest.',
      win: 'Stacks, the chip-stack mascot, arms raised with a wide open grin.',
      lose: 'Stacks, the chip-stack mascot, with a small frown after a loss.',
    },
  },
];

/** The cast entry for an id, or undefined. */
export function castById(id) {
  return CAST.find((c) => c.id === id);
}

/** The picture path for a character in one pose at one width (320 or 160). */
export function castImage(id, pose = 'idle', size = 320) {
  if (!POSES.includes(pose)) throw new RangeError(`unknown pose: ${pose}`);
  if (!SIZES.includes(size)) throw new RangeError(`unknown size: ${size}`);
  return `assets/cast/${id}-${pose}-${size}.webp`;
}

// Who hosts which family of games (casino-cast-tables): three faces each, a dealer or host first. They take turns down the
// family's list in js/families.js, which is in lobby order, and a Boost the list does not name takes another turn, so tiles
// that sit side by side in the lobby nearly always have different hosts (tools/playtest/cast-seats.cjs counts them).
export const SEATS = {
  cards: ['marisol', 'tomas', 'spade'],
  dice: ['olu', 'rollo', 'kenji'],
  wheels: ['ayesha', 'kenji', 'helena'],
  slots: ['priya', 'quinn', 'stacks'],
  arcade: ['quinn', 'marisol', 'ayesha'],
  numbers: ['helena', 'tomas', 'priya'],
};

/** The cast id seated at a game route, or null for the lobby and the other pages. */
export function seatFor(route) {
  const family = familyOf(route);
  if (!family) return null;
  const list = FAMILIES[family];
  let at = list.indexOf(route);
  let turn = 0;
  if (at < 0) { // a Boost the list does not name sits by its base game
    at = list.indexOf(route.slice(0, -5));
    turn = 2;
  }
  return SEATS[family][(at + turn) % SEATS[family].length];
}
