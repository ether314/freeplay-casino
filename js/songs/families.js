// Songs: a style per game family. See js/songs/index.js for the shape of a pack.
//
// Twenty-eight loops, built with kit.build (js/audio-extra.js): nineteen in the styles of the card tables, the dice hall, the puzzle
// rooms (the "numbers" family), the wheels and the arcade, and nine for the slots (one for each of the seven Sins, one for Pretty
// Girls and one for the six-cell scratch card). Every one is synthesized in code from a seed, so it is the same on every load.
//
// Who plays what: down each family's list in js/families.js (lobby order), the games take turns through the family's songs, so two
// games side by side in that list do not play the same one. A Boost plays its base game's song. A game with a song of its own keeps
// it (OWN), and so does a route the lounge pack claims.
import { FAMILIES } from '../families.js';
import lounge from './lounge.js';

// each family's turn-taking: the loops the floor already had in that family's style, then the new ones
export const TURNS = {
  cards: ['felt', 'poker', 'banker', 'parlorstroll', 'dealerbossa', 'chamberdeal', 'midnightdeal'],
  dice: ['tumble', 'rally', 'cointoss', 'patterns', 'totals', 'bonesfunk', 'luckycubes', 'shooters', 'cuprattle'],
  numbers: ['thinkcap', 'clockwork', 'quiettiles', 'braingym', 'abacus', 'graphpaper', 'origami', 'chalkdust'],
  wheels: ['carousel', 'spindlesamba', 'fortunesround'],
  arcade: ['arcade', 'pixelhop', 'tokenpop', 'highscore', 'bouncepad'],
};
// games with a loop of their own (the slot machines are not in turns at all: see SLOTS)
const OWN = new Set(['rps', 'walk', 'edgewalk', 'twobag', 'keno', 'roulette', 'wheel', 'respinwheel', 'crash', 'mines', 'horses']);
// Boost Dice is Dice's Boost under a name of its own
const BOOST_OF = { boostdice: 'dice' };
// the slot machines that get a song here; the other machines keep their own
const SLOTS = {
  pride: 'sinpride', greed: 'singreed', wrath: 'sinwrath', envy: 'sinenvy', sloth: 'sinsloth', gluttony: 'singluttony', lust: 'sinlust',
  girls: 'showtime', scratchsix: 'silverfoil',
};

function songsFor({ build, DRUM }) {
  // one of the drums a drum pattern cannot name (timp, anvil, cowbell ...), struck from a song's extra()
  const hit = (name, inst, t, v, hi) => DRUM[name](t, v, inst.bus, hi);
  return {
    // ----- cards: the card room, small jazz and parlor music -----
    parlorstroll: build({
      title: 'Parlor Stroll', gain: 0.8, bpm: 108, swing: 0.26, seed: 211, scale: 'maj', key: 10, center: 72, density: 'mid', range: 4,
      prog: [[10, 'maj6'], [7, 'min'], [0, 'min'], [5, 'dom'], [10, 'maj6'], [3, 'maj'], [[0, 'min'], [5, 'dom']], [10, 'maj6']],
      bass: 'walk', bassInst: 'upright', leadInst: 'vibes',
      comp: { inst: 'epiano', pat: '....x.......x...', vel: 0.45, up: 0 },
      drums: { kick: 'g.......g.......', hat: 'x...x.x.x...x.x.', rim: '....g.......g...' },
    }),
    dealerbossa: build({
      title: "Dealer's Bossa", gain: 0.8, bpm: 120, swing: 0, seed: 223, scale: 'min', key: 7, center: 74, density: 'mid', range: 4,
      prog: [[7, 'min9'], [7, 'min9'], [0, 'min'], [2, 'dom'], [7, 'min9'], [3, 'maj'], [2, 'dom'], [7, 'min']],
      bass: 'sync', bassInst: 'upright', leadInst: 'flute',
      comp: { inst: 'epiano', pat: 'x..x..x...x..x..', vel: 0.35, up: 0 },
      drums: { kick: 'x..xx..xx..xx..x', rim: 'x..x..x...x..x..', shaker: 'gggggggggggggggg' },
    }),
    chamberdeal: build({
      title: 'Chamber Deal', gain: 0.8, bpm: 88, swing: 0, seed: 227, scale: 'harm', key: 9, center: 74, density: 'mid', range: 5,
      prog: [[9, 'mtri'], [4, 'dom'], [9, 'mtri'], [2, 'min'], [7, 'dom'], [0, 'maj'], [[2, 'min'], [4, 'dom']], [9, 'mtri']],
      bass: 'stride', bassInst: 'upright', leadInst: 'fiddle', arpInst: 'harpsi', arp: 'up8',
      drums: { shaker: 'g.......g.......' },
      extra(inst, t, s) { if (s === 0) hit('clave', inst, t, 0.25); },
    }),
    midnightdeal: build({
      title: 'Midnight Deal', gain: 1.0, bpm: 68, swing: 0.3, seed: 229, scale: 'pmin', key: 0, center: 72, density: 'sparse', range: 4,
      prog: [[0, 'min'], [5, 'dom'], [0, 'min'], [0, 'dom'], [5, 'min'], [0, 'min'], [7, 'dom'], [[0, 'min'], [7, 'dom']]],
      bass: 'walk', bassInst: 'upright', leadInst: 'epiano', pad: true,
      drums: { kick: 'x.........x.....', snare: '....g.......g...', hat: 'x..gx..gx..gx..g' },
    }),
    // ----- dice: the dice hall, funk, calypso and shuffles with plenty of wood -----
    bonesfunk: build({
      title: 'Rolling Bones', gain: 0.7, bpm: 104, swing: 0.14, seed: 233, scale: 'dor', key: 4, center: 72, density: 'mid', range: 4,
      prog: [[4, 'min'], [4, 'min'], [9, 'dom'], [9, 'dom'], [4, 'min'], [7, 'maj'], [9, 'dom'], [[4, 'min'], [11, 'dom']]],
      bass: 'sync', bassInst: 'bass', leadInst: 'brass',
      comp: { inst: 'organ', pat: '..x..x....x..x..', vel: 0.35, up: 0 },
      drums: { kick: 'x.....x.x.x.....', snare: '....x..g....x..g', hat: 'x.x.x.x.x.x.x.x.' },
    }),
    luckycubes: build({
      title: 'Lucky Cubes', gain: 0.8, bpm: 112, swing: 0.08, seed: 239, scale: 'maj', key: 2, center: 74, density: 'mid', range: 4,
      prog: [[2, 'maj'], [7, 'maj'], [9, 'dom'], [2, 'maj'], [2, 'maj'], [11, 'min'], [[7, 'maj'], [9, 'dom']], [2, 'maj6']],
      bass: 'root4', bassInst: 'upright', leadInst: 'steel',
      comp: { inst: 'marimba', pat: '..x.x...x..x.x..', vel: 0.4, up: 0 },
      drums: { kick: 'x.......x.......', shaker: 'g.g.g.g.g.g.g.g.' },
      conga: '..x..x.o..x..xo.',
    }),
    shooters: build({
      title: "Shooter's Shuffle", gain: 0.8, bpm: 132, swing: 0.3, seed: 241, scale: 'mix', key: 7, center: 72, density: 'mid', range: 4,
      prog: [[7, 'dom'], [7, 'dom'], [0, 'dom'], [7, 'dom'], [2, 'dom'], [0, 'dom'], [7, 'dom'], [2, 'dom']],
      bass: 'walk', bassInst: 'upright', leadInst: 'honky',
      comp: { inst: 'honky', pat: '..x...x...x...x.', vel: 0.4, up: -12 },
      drums: { kick: 'x...x...x...x...', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.' },
    }),
    cuprattle: build({
      title: 'Cup and Rattle', gain: 0.8, bpm: 140, swing: 0, seed: 251, scale: 'maj', key: 8, center: 72, density: 'mid', range: 4,
      prog: [[8, 'maj'], [1, 'maj'], [8, 'maj'], [3, 'dom'], [8, 'maj'], [1, 'maj'], [3, 'dom'], [8, 'maj']],
      bass: 'drive', bassInst: 'bass', leadInst: 'marimba',
      comp: { inst: 'stab', pat: '..x...x...x...x.', vel: 0.45, up: 0 },
      drums: { kick: 'x.......x.......', snare: '....x.......x...', hat: '..x...x...x...x.' },
      extra(inst, t, s) { if (s % 16 === 3 || s % 16 === 11) hit('clave', inst, t, 0.5); },
    }),
    // ----- numbers: the puzzle rooms, light and unhurried -----
    abacus: build({
      title: 'Abacus Garden', gain: 0.8, bpm: 96, swing: 0, seed: 257, scale: 'pmaj', key: 4, center: 74, density: 'mid', range: 4,
      prog: [[4, 'add9'], [1, 'min'], [9, 'maj'], [11, 'sus'], [4, 'add9'], [6, 'min'], [9, 'maj'], [11, 'sus']],
      bass: 'pedal', bassInst: 'sub', pad: true, leadInst: 'koto', arpInst: 'marimba', arp: 'sparse',
      drums: { shaker: 'g...g...g...g...' },
    }),
    graphpaper: build({
      title: 'Graph Paper', gain: 0.8, bpm: 104, swing: 0, seed: 263, scale: 'maj', key: 9, center: 72, density: 'sparse', range: 4,
      prog: [[9, 'add9'], [6, 'min'], [2, 'maj'], [4, 'sus'], [9, 'add9'], [1, 'min'], [2, 'maj'], [4, 'sus']],
      bass: 'root4', bassInst: 'upright', leadInst: 'flute', arpInst: 'pluck', arp: 'updown',
      drums: { kick: 'x.......x.......', rim: '....g.......g...' },
    }),
    origami: build({
      title: 'Origami', gain: 0.8, bpm: 82, swing: 0, seed: 269, scale: 'hira', key: 9, center: 76, density: 'sparse', range: 4,
      prog: [[9, 'min'], [5, 'maj'], [2, 'min'], [4, 'sus'], [9, 'min'], [5, 'maj'], [2, 'min'], [9, 'min']],
      bass: 'pedal', bassInst: 'sub', pad: true, leadInst: 'glock', arpInst: 'koto', arp: 'sparse',
      drums: { shaker: 'g.......g.......' },
    }),
    chalkdust: build({
      title: 'Chalk Dust', gain: 0.9, bpm: 116, swing: 0.2, seed: 271, scale: 'maj', key: 3, center: 72, density: 'mid', range: 4,
      prog: [[3, 'maj6'], [0, 'min'], [5, 'min'], [10, 'dom'], [3, 'maj6'], [8, 'maj'], [[5, 'min'], [10, 'dom']], [3, 'maj6']],
      bass: 'walk', bassInst: 'upright', leadInst: 'organ',
      comp: { inst: 'pizz', pat: '....x.......x...', vel: 0.55, up: 0 },
      drums: { kick: 'g.......g.......', hat: 'x...x.x.x...x.x.' },
    }),
    // ----- wheels: the fairground, things that go round -----
    carousel: build({
      title: 'Carousel Turn', gain: 0.7, bpm: 118, swing: 0, seed: 277, scale: 'maj', key: 5, center: 74, density: 'busy', range: 4,
      prog: [[5, 'maj'], [0, 'dom'], [0, 'dom'], [5, 'maj'], [5, 'maj'], [10, 'maj'], [0, 'dom'], [5, 'maj']],
      bass: 'stride', bassInst: 'tuba', leadInst: 'organ',
      comp: { inst: 'organ', pat: '....x.......x...', vel: 0.35, up: 0 },
      drums: { kick: 'x.......x.......', snare: '....g.......g...', hat: 'g.g.g.g.g.g.g.g.' },
      extra(inst, t, s, bar) { if (s === 0 && bar % 4 === 0) hit('ride', inst, t, 0.7); },
    }),
    spindlesamba: build({
      title: 'Spindle Samba', gain: 0.7, bpm: 108, swing: 0, seed: 281, scale: 'mix', key: 0, center: 72, density: 'mid', range: 4,
      prog: [[0, 'maj'], [10, 'maj'], [5, 'maj'], [0, 'maj'], [0, 'maj'], [10, 'maj'], [7, 'min'], [0, 'dom']],
      bass: 'octaves', bassInst: 'bass', leadInst: 'steel',
      comp: { inst: 'brass', pat: 'x..x..x.....x.x.', vel: 0.4, up: 0 },
      drums: { kick: 'x..x..x.x..x..x.', shaker: 'gggggggggggggggg' },
      conga: 'x.o..x.ox.o..xoo',
      extra(inst, t, s) { if (s % 8 === 6) hit('cowbell', inst, t, 0.4); },
    }),
    fortunesround: build({
      title: "Fortune's Round", gain: 0.8, bpm: 92, swing: 0, seed: 283, scale: 'harm', key: 4, center: 74, density: 'mid', range: 5,
      prog: [[4, 'mtri'], [0, 'maj'], [9, 'min'], [11, 'dom'], [4, 'mtri'], [7, 'maj'], [9, 'min'], [11, 'dom']],
      bass: 'root4', bassInst: 'upright', pad: true, leadInst: 'strings', arpInst: 'harpsi', arp: 'updown',
      drums: { kick: 'x.......x.......', shaker: 'g...g...g...g...' },
      extra(inst, t, s, bar) { if (s === 0 && bar % 2 === 0) hit('timp', inst, t, 0.6); },
    }),
    // ----- arcade: bright pop with a square-wave edge -----
    pixelhop: build({
      title: 'Pixel Hop', gain: 0.7, bpm: 130, swing: 0, seed: 293, scale: 'maj', key: 0, center: 76, density: 'busy', range: 4,
      prog: [[0, 'maj'], [9, 'min'], [5, 'maj'], [7, 'maj'], [0, 'maj'], [4, 'min'], [5, 'maj'], [7, 'maj']],
      bass: 'eighths', bassInst: 'bass', leadInst: 'lead',
      drums: { kick: 'x...x...x...x...', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.' },
    }),
    tokenpop: build({
      title: 'Token Pop', gain: 0.6, bpm: 118, swing: 0, seed: 307, scale: 'maj', key: 9, center: 72, density: 'mid', range: 4, pump: 0.75,
      prog: [[9, 'maj'], [1, 'min'], [6, 'min'], [2, 'maj'], [9, 'maj'], [1, 'min'], [2, 'maj'], [4, 'dom']],
      bass: 'disco', bassInst: 'bass', leadInst: 'supersaw', arpInst: 'pluck', arp: 'up8',
      drums: { kick: 'x...x...x...x...', clap: '....x.......x...', hat: '..x...x...x...x.', ohat: '..............o.' },
    }),
    highscore: build({
      title: 'High Score', gain: 0.6, bpm: 144, swing: 0, seed: 311, scale: 'min', key: 2, center: 74, density: 'mid', range: 5,
      prog: [[2, 'min'], [10, 'maj'], [0, 'maj'], [9, 'min'], [2, 'min'], [10, 'maj'], [0, 'maj'], [9, 'dom']],
      bass: 'drive', bassInst: 'bass', leadInst: 'lead', arp: 'up16',
      drums: { kick: 'x.....x.x.....x.', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.' },
    }),
    bouncepad: build({
      title: 'Bounce Pad', gain: 0.8, bpm: 136, swing: 0.1, seed: 313, scale: 'mix', key: 10, center: 74, density: 'mid', range: 4,
      prog: [[10, 'maj'], [8, 'maj'], [3, 'maj'], [10, 'maj'], [10, 'maj'], [5, 'min'], [3, 'maj'], [5, 'dom']],
      bass: 'octaves', bassInst: 'pluck', leadInst: 'bubble',
      comp: { inst: 'pizz', pat: '..x...x...x...x.', vel: 0.5, up: 0 },
      drums: { kick: 'x...x...x...x...', clap: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.' },
    }),
    // ----- the seven Sins, each in character -----
    // pride: a stately march with brass and timpani
    sinpride: build({
      title: 'Peacock March', gain: 0.6, bpm: 96, swing: 0, seed: 317, scale: 'maj', key: 3, center: 72, density: 'mid', range: 5,
      prog: [[3, 'maj'], [8, 'maj'], [10, 'dom'], [3, 'maj'], [0, 'min'], [8, 'maj'], [10, 'sus'], [3, 'maj']],
      bass: 'root4', bassInst: 'tuba', leadInst: 'brass', pad: true,
      comp: { inst: 'brass', pat: 'X..xx...X..xx...', vel: 0.4, up: -12 },
      drums: { kick: 'x.......x.......', snare: '....x..x....x.xx' },
      extra(inst, t, s, bar) { if (s === 0 && bar % 2 === 0) hit('timp', inst, t, 0.7); },
    }),
    // greed: a restless hustle with coins ringing over it
    singreed: build({
      title: 'Gold Fever', gain: 0.7, bpm: 126, swing: 0.1, seed: 331, scale: 'harm', key: 7, center: 76, density: 'busy', range: 4,
      prog: [[7, 'min'], [7, 'min'], [0, 'min'], [2, 'dom'], [7, 'min'], [3, 'maj'], [2, 'dom'], [2, 'dom']],
      bass: 'octaves', bassInst: 'bass', leadInst: 'pizz', arpInst: 'glock', arp: 'up8',
      drums: { kick: 'x...x...x...x...', snare: '....g.......g...', hat: 'x.x.x.x.x.x.x.x.' },
      extra(inst, t, s) { if (s === 7 || s === 15) hit('cowbell', inst, t, 0.3); },
    }),
    // wrath: heavy and fast, anvil and toms
    sinwrath: build({
      title: 'Red Anvil', gain: 0.7, bpm: 138, swing: 0, seed: 337, scale: 'phr', key: 2, center: 62, density: 'busy', range: 4,
      prog: [[2, 'pow'], [2, 'pow'], [3, 'maj'], [2, 'pow'], [2, 'pow'], [5, 'min'], [3, 'maj'], [0, 'min']],
      bass: 'heavy', bassInst: 'bass', leadInst: 'supersaw',
      comp: { inst: 'brass', pat: 'X..X..X.....X...', vel: 0.55, up: -12 },
      drums: { kick: 'x..x..x.x..x..x.', snare: '....X.......X...', ohat: '..o...o...o...o.' },
      extra(inst, t, s, bar) {
        if (s === 8) hit('anvil', inst, t, 0.4);
        if (bar % 4 === 3 && s >= 12) hit('tom', inst, t, 0.45 + (s - 12) * 0.1, s % 2);
      },
    }),
    // envy: a sly slink, plucked strings on diminished chords
    sinenvy: build({
      title: 'Green Eyes', gain: 0.9, bpm: 92, swing: 0.24, seed: 347, scale: 'harm', key: 4, center: 72, density: 'mid', range: 4,
      prog: [[4, 'min'], [3, 'dim'], [4, 'min'], [9, 'min'], [6, 'dim'], [11, 'dom'], [4, 'min'], [[3, 'dim'], [11, 'dom']]],
      bass: 'sync', bassInst: 'upright', leadInst: 'pizz',
      comp: { inst: 'vibes', pat: '......x.......x.', vel: 0.35, up: 0 },
      drums: { kick: 'x.......x.......', rim: '....x.......x..x', shaker: 'g..g..g.g..g..g.' },
    }),
    // sloth: the slowest song on the floor, barely getting up
    sinsloth: build({
      title: 'Hammock Hours', gain: 0.9, bpm: 60, swing: 0.3, seed: 349, scale: 'pmaj', key: 7, center: 72, density: 'sparse', range: 3,
      prog: [[7, 'maj6'], [7, 'maj6'], [0, 'maj'], [0, 'maj'], [7, 'maj6'], [4, 'min'], [2, 'sus'], [7, 'maj6']],
      bass: 'pedal', bassInst: 'sub', pad: true, leadInst: 'flute',
      comp: { inst: 'epiano', pat: 'X.......x.......', vel: 0.35, up: 0 },
      drums: { kick: 'g...............', shaker: 'g.......g.......' },
    }),
    // gluttony: a fat oom-pah polka, tuba and bar piano
    singluttony: build({
      title: 'Second Helpings', gain: 0.8, bpm: 122, swing: 0.06, seed: 353, scale: 'maj', key: 10, center: 70, density: 'busy', range: 4,
      prog: [[10, 'maj'], [5, 'dom'], [5, 'dom'], [10, 'maj'], [3, 'maj'], [10, 'maj'], [5, 'dom'], [10, 'maj']],
      bass: 'stride', bassInst: 'tuba', leadInst: 'honky',
      comp: { inst: 'honky', pat: '....x.x.....x.x.', vel: 0.45, up: -12 },
      drums: { kick: 'x.......x.......', clap: '....g.......g...', hat: '....x.......x...' },
      extra(inst, t, s, bar) { if (bar === 7 && s === 12) hit('tom', inst, t, 0.6, 0); },
    }),
    // lust: a slow, warm rumba
    sinlust: build({
      title: 'Crimson Rumba', gain: 0.8, bpm: 84, swing: 0, seed: 359, scale: 'harm', key: 0, center: 72, density: 'sparse', range: 4,
      prog: [[0, 'min9'], [5, 'min'], [7, 'dom'], [0, 'min9'], [8, 'maj'], [5, 'min'], [7, 'dom'], [0, 'mtri']],
      bass: 'sync', bassInst: 'upright', pad: true, leadInst: 'strings',
      comp: { inst: 'epiano', pat: 'x..x..x...x..x..', vel: 0.35, up: 0 },
      drums: { kick: 'x.......x.......', rim: '......x.......x.' },
      conga: '..x...o...x...oo',
    }),
    // ----- the other two machines -----
    showtime: build({
      title: 'Showtime Strut', gain: 0.7, bpm: 128, swing: 0.28, seed: 367, scale: 'mix', key: 8, center: 72, density: 'mid', range: 5,
      prog: [[8, 'maj6'], [5, 'dom'], [10, 'min'], [3, 'dom'], [8, 'maj6'], [1, 'maj'], [[10, 'min'], [3, 'dom']], [8, 'maj6']],
      bass: 'walk', bassInst: 'upright', leadInst: 'brass',
      comp: { inst: 'brass', pat: '..x...x.....x...', vel: 0.35, up: 0 },
      drums: { kick: 'x...x...x...x...', snare: '....x.......x...', hat: 'x...x.x.x...x.x.' },
    }),
    silverfoil: build({
      title: 'Silver Foil', gain: 0.8, bpm: 112, swing: 0.16, seed: 373, scale: 'lyd', key: 0, center: 76, density: 'mid', range: 4,
      prog: [[0, 'maj'], [2, 'dom'], [0, 'maj'], [2, 'dom'], [9, 'min'], [4, 'min'], [2, 'dom'], [7, 'sus']],
      bass: 'root4', bassInst: 'upright', leadInst: 'glock',
      comp: { inst: 'epiano', pat: '..x.....x.x.....', vel: 0.4, up: 0 },
      drums: { kick: 'x.......x.......', hat: 'x.x.x.x.x.x.x.x.', rim: '....x.......x...' },
    }),
  };
}

function screensFor(claimed) {
  const screens = {};
  const put = (id, song) => {
    screens[id] = song;
    screens[`${id}boost`] = song; // a route that does not exist is never asked for
  };
  for (const [family, songs] of Object.entries(TURNS)) {
    let turn = 0;
    for (const id of FAMILIES[family]) {
      if (OWN.has(id) || BOOST_OF[id] || claimed[id]) continue;
      put(id, songs[turn++ % songs.length]);
    }
  }
  for (const [id, base] of Object.entries(BOOST_OF)) screens[id] = screens[base];
  for (const [id, song] of Object.entries(SLOTS)) screens[id] = song; // none of these machines has a Boost
  return screens;
}

export default (kit) => ({ songs: songsFor(kit), screens: screensFor(lounge(kit).screens) });
