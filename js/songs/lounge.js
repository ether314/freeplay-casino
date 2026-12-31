// Songs: sunny lounge (bossa, swing, light funk). See js/songs/index.js for the shape of a pack.
//
// Ten original songs written out note by note, and Velvet Corner: the casino-lounge tune of 2026-12-17, which used to play under
// every screen's own loop, now a song of its own.

// Velvet Corner: A minor, four chords over two bars each (Am, F, Dm, E7), 96 BPM. The melody comes from a fixed seed
// (mulberry32), so it is the same on every load.

// a small seeded generator: the same numbers every time
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const CHORDS = [
  { root: 45, notes: [57, 60, 64, 67] }, // Am
  { root: 41, notes: [53, 57, 60, 65] }, // F
  { root: 38, notes: [50, 53, 57, 60] }, // Dm
  { root: 40, notes: [52, 56, 59, 62] }, // E7
];
const SCALE = [69, 72, 74, 76, 79, 81, 84]; // A4 up to C6, the minor pentatonic with the passing notes
const MOVES = [-2, -1, -1, 0, 1, 1, 2]; // a gentle random walk: small steps, the odd leap

// eight bars of sixteen steps; the tune moves in eighths, so its notes sit on the even steps
function melody() {
  const r = rng(0x5eed);
  let idx = 2;
  return Array.from({ length: 8 }, () => {
    const bar = new Array(16).fill(null);
    for (let beat = 0; beat < 8; beat++) {
      const roll = r();
      if (!(beat === 0 || beat === 4 ? roll < 0.6 : roll < 0.34)) continue;
      idx = Math.max(0, Math.min(SCALE.length - 1, idx + MOVES[Math.floor(r() * MOVES.length)]));
      bar[beat * 2] = { m: SCALE[idx], len: 2 };
    }
    return bar;
  });
}

const velvet = {
  title: 'Velvet Corner',
  gain: 1.05,
  bpm: 96,
  swing: 0,
  bars: 8,
  chords: [0, 0, 1, 1, 2, 2, 3, 3].map((i) => CHORDS[i]),
  drums: { shaker: 'g...g...g...g...' },
  bassInst: 'upright',
  // root, fifth, root, then the third an octave up
  bass: (c, nc, s) => ({ 0: [c.root, 3], 6: [c.root + 7, 3], 8: [c.root, 3], 12: [c.root + 15, 3] })[s],
  pad: true,
  leadInst: 'flute',
  melody: melody(),
};

// ---------------------------------------------------------------------------------------------
// The written songs. Each is eight bars of sixteen steps; the engine adds a second tune for the next time round (js/audio-extra.js).
// A chord is its bass note, its third (3 minor, 4 major) and four voices; [a, b] is a bar split in two.
// The bossa and funk songs count a step as a sixteenth. The swing songs count it as an eighth (bpm is twice the felt tempo), so
// the late off-steps swing the eighths and each bar holds two bars of the tune.
// ---------------------------------------------------------------------------------------------
const c = (root, third, ...notes) => ({ root, third, notes });

// bossa: root and fifth on a dotted pulse, each pushed by a short pickup
const bossaBass = (k, next, s) => ({ 0: [k.root, 5], 6: [k.root + 7, 2], 8: [k.root + 7, 5], 14: [k.root, 2] })[s];
const bossaDrums = { kick: 'g..gx..gg..gx..g', rim: 'x..x..x...x..x..', shaker: 'xgggxgggxgggxggg' };

// swing: four to the bar walking bass (every other step), its last note leaning into the next chord
const walk = (k, next, s) => {
  if (s % 2) return undefined;
  if (s === 14) return [next.root + (next.root > k.root ? -1 : 1), 2];
  return [k.root + [0, k.third, 7, 9][(s % 8) / 2], 2];
};
// the ride cymbal's "ding, ding-a" and the foot hat on two and four
const swingDrums = { kick: 'g.g.g.g.g.g.g.g.', hat: '..x...x...x...x.' };
const ride = (kit, pat) => (inst, t, s) => { if (pat[s] !== '.') kit.DRUM.ride(t, s % 4 === 2 ? 0.9 : 0.6, inst.bus); };
const RIDE = 'x.xxx.xxx.xxx.xx';

function written(kit) {
  const { parseMelody } = kit;
  return {
    // ----- bossa -----
    harbor: {
      title: 'Harbor Breeze', gain: 0.9, bpm: 124, swing: 0, bars: 8,
      chords: [
        c(41, 4, 57, 60, 64, 65), c(41, 4, 57, 60, 64, 65), c(43, 4, 59, 62, 65, 67), c(43, 4, 59, 62, 65, 67),
        c(43, 3, 58, 62, 65, 67), c(36, 4, 58, 60, 64, 67), [c(45, 3, 57, 60, 64, 67), c(38, 4, 57, 60, 62, 66)], [c(43, 3, 58, 62, 65, 67), c(36, 4, 58, 60, 64, 67)],
      ],
      drums: bossaDrums, bass: bossaBass, bassInst: 'upright', comp: { inst: 'epiano', pat: 'x..x..x...x..x..', vel: 0.4 }, pad: true, leadInst: 'flute',
      melody: parseMelody([
        'A5 - - - . . C6 . . . E6 - - - . .',
        'D6 . . C6 . . A5 - - - . . . . . .',
        'B5 - - - . . D6 . . . F6 - - - . .',
        'E6 . . D6 . . B5 - - - . . . . . .',
        'Bb5 . . D6 . . F6 - - . . D6 . . . .',
        'E6 . . G6 . . E6 . . C6 - - - . . .',
        'C6 . . E6 . . C6 . F#5 . . A5 . . C6 .',
        'Bb5 - - . A5 . G5 . . . E5 - - . . .',
      ]),
    },
    terrace: {
      title: 'Terrace Siesta', gain: 1, bpm: 112, swing: 0, bars: 8,
      chords: [
        c(46, 4, 57, 62, 65, 69), c(43, 3, 58, 62, 65, 67), c(36, 3, 58, 60, 63, 67), c(41, 4, 57, 60, 63, 65),
        c(38, 3, 57, 60, 62, 65), c(43, 4, 59, 62, 65, 67), c(36, 3, 58, 60, 63, 67), c(41, 4, 57, 60, 63, 65),
      ],
      drums: { kick: 'g..gg..gg..gg..g', rim: 'x..x..x...x..x..', shaker: 'g.g.g.g.g.g.g.g.' }, bass: bossaBass, bassInst: 'upright',
      comp: { inst: 'pluck', pat: 'X..x..x.x..x..x.', vel: 0.5 }, pad: true, leadInst: 'vibes',
      melody: parseMelody([
        'D6 - - - - - . . F6 . . D6 . . . .',
        'Bb5 - - - . . G5 . . . Bb5 . . D6 . .',
        'Eb6 - - - - - . . G6 . . Eb6 . . . .',
        'C6 - - - . . A5 - - - . . . . . .',
        'F5 . . A5 . . C6 - - - . . D6 . . .',
        'B5 - - - . . D6 . . F6 - - - . . .',
        'Eb6 . . D6 . . C6 . . Bb5 . . G5 . . .',
        'A5 . . . . . F5 - - - - - . . . .',
      ]),
    },
    lemongrove: {
      title: 'Lemon Grove', gain: 1.15, bpm: 132, swing: 0, bars: 8,
      chords: [
        c(43, 4, 59, 62, 66, 67), c(40, 3, 59, 62, 64, 67), c(45, 3, 57, 60, 64, 67), c(38, 4, 57, 60, 62, 66),
        c(47, 3, 57, 59, 62, 66), c(40, 4, 56, 59, 62, 64), c(45, 3, 57, 60, 64, 67), c(38, 4, 57, 60, 62, 66),
      ],
      drums: bossaDrums, bass: bossaBass, bassInst: 'upright', comp: { inst: 'pluck', pat: 'x.x..x..x.x..x..', vel: 0.45 }, pad: false, leadInst: 'marimba',
      melody: parseMelody([
        'B5 . . D6 . . B5 . G5 . . . D5 . . .',
        'E5 . . G5 . . B5 - - - . . . . . .',
        'C6 . . E6 . . C6 . A5 . . . E5 . . .',
        'F#5 . . A5 . . D6 - - - . . . . . .',
        'D6 . . F#6 . . D6 . B5 . . . F#5 . . .',
        'G#5 . . B5 . . D6 . . E6 - - - . . .',
        'C6 . . . B5 . . A5 . . G5 . . E5 . .',
        'F#5 . . A5 . . D6 . . . . . . . . .',
      ]),
    },
    cabana: {
      title: 'Cabana Nights', gain: 0.9, bpm: 118, swing: 0, bars: 8,
      chords: [
        c(45, 3, 57, 60, 64, 67), c(38, 3, 57, 60, 62, 65), c(43, 4, 59, 62, 65, 67), c(36, 4, 59, 60, 64, 67),
        c(41, 4, 57, 60, 64, 65), c(35, 3, 57, 59, 62, 65), c(40, 4, 56, 59, 62, 64), c(45, 3, 57, 60, 64, 67),
      ],
      drums: { kick: 'g..gx..gg..gx..g', rim: '..x...x...x...x.', shaker: 'xgggxgggxgggxggg' }, conga: '......x.......xx', bass: bossaBass, bassInst: 'upright',
      comp: { inst: 'vibes', pat: 'x..x..x...x..x..', vel: 0.35 }, pad: true, leadInst: 'epiano',
      melody: parseMelody([
        'E5 . . A5 . . C6 - - - . . B5 . . .',
        'A5 - - - . . F5 . . . D5 - - - . .',
        'D6 . . B5 . . G5 - - - . . . . . .',
        'E5 . . G5 . . B5 . . C6 - - - . . .',
        'A5 . . C6 . . E6 - - - . . C6 . . .',
        'D6 - - - . . A5 . . . F5 . . . . .',
        'G#5 . . B5 . . D6 - - - . . E6 . . .',
        'A5 - - - - - - - . . . . . . . .',
      ]),
    },

    // ----- swing -----
    goldenhour: {
      title: 'Golden Hour Stroll', gain: 0.5, bpm: 236, swing: 0.32, bars: 8,
      chords: [
        [c(48, 4, 59, 64, 67, 69), c(45, 4, 55, 61, 64, 67)], [c(38, 3, 57, 60, 62, 65), c(43, 4, 59, 62, 65, 69)],
        [c(40, 3, 59, 62, 64, 67), c(45, 4, 55, 61, 64, 67)], [c(38, 3, 57, 60, 62, 65), c(43, 4, 59, 62, 65, 69)],
        [c(48, 4, 59, 64, 67, 69), c(36, 4, 58, 60, 64, 67)], [c(41, 4, 57, 60, 64, 65), c(41, 3, 56, 60, 62, 65)],
        [c(48, 4, 59, 64, 67, 69), c(45, 4, 55, 61, 64, 67)], [c(38, 3, 57, 60, 62, 65), c(43, 4, 59, 62, 65, 69)],
      ],
      drums: swingDrums, bass: walk, bassInst: 'upright', comp: { inst: 'epiano', pat: 'X..x....X..x....', vel: 0.45 }, pad: false, leadInst: 'vibes',
      extra: ride(kit, RIDE),
      melody: parseMelody([
        'E5 . G5 A5 . . G5 . C#5 . E5 . G5 - - .',
        'F5 . A5 . D6 - C6 . B5 . . G5 - - . .',
        'G5 . B5 . D6 - - . C#6 . A5 . E5 - . .',
        'F5 E5 D5 . F5 . A5 . G5 - - - . . . .',
        'C6 . G5 . E5 . G5 . Bb5 - - . G5 . E5 .',
        'A5 - . C6 . . A5 . Ab5 - . C6 . . . .',
        'G5 . E5 G5 . C6 - . E6 . C#6 . A5 - . .',
        'D6 . C6 A5 . F5 . D5 C5 - - - . . . .',
      ]),
    },
    promenade: {
      title: 'Promenade Swing', gain: 0.6, bpm: 264, swing: 0.28, bars: 8,
      chords: [
        [c(43, 4, 59, 62, 64, 67), c(40, 4, 56, 59, 62, 64)], [c(45, 3, 57, 60, 64, 67), c(38, 4, 57, 60, 62, 66)],
        [c(43, 4, 59, 62, 64, 67), c(43, 4, 59, 62, 65, 67)], [c(36, 4, 55, 60, 64, 67), c(36, 3, 55, 60, 63, 67)],
        [c(43, 4, 59, 62, 64, 67), c(40, 4, 56, 59, 62, 64)], [c(45, 4, 55, 61, 64, 67), c(38, 4, 57, 60, 62, 66)],
        [c(43, 4, 59, 62, 64, 67), c(40, 4, 56, 59, 62, 64)], [c(45, 3, 57, 60, 64, 67), c(38, 4, 57, 60, 62, 66)],
      ],
      drums: { ...swingDrums, snare: '......g.......g.' }, bass: walk, bassInst: 'upright', comp: { inst: 'epiano', pat: '..x...x...x...x.', vel: 0.5 }, pad: false, leadInst: 'organ',
      extra: ride(kit, RIDE),
      melody: parseMelody([
        'D5 . G5 . B5 A5 G5 . G#5 . B5 . E5 - . .',
        'C6 . . A5 . E5 . . F#5 . A5 . C6 - - .',
        'B5 - - . D6 . B5 . G5 . F5 . D5 - . .',
        'E5 . G5 . C6 - - . Eb6 . C6 . G5 - . .',
        'D6 . B5 . G5 . D5 . E5 . G#5 . B5 - . .',
        'C#6 - . A5 . . G5 . F#5 . A5 . C6 . D6 .',
        'B5 . G5 A5 . B5 . . G#5 . . E5 . . . .',
        'A5 . C6 . E6 . C6 . A5 . F#5 . G5 - - -',
      ]),
    },
    strawhat: {
      title: 'Straw Hat Shuffle', gain: 0.65, bpm: 224, swing: 0.36, bars: 8,
      chords: [
        c(39, 4, 55, 58, 60, 63), c(44, 4, 56, 60, 63, 67), [c(39, 4, 55, 58, 62, 63), c(36, 4, 55, 58, 60, 64)], [c(41, 3, 56, 60, 63, 65), c(46, 4, 56, 58, 62, 65)],
        [c(39, 4, 55, 58, 62, 63), c(43, 4, 55, 59, 62, 65)], [c(36, 3, 55, 58, 60, 63), c(41, 4, 57, 60, 63, 65)], [c(41, 3, 56, 60, 63, 65), c(46, 4, 56, 58, 62, 65)], [c(39, 4, 55, 58, 60, 63), c(46, 4, 56, 58, 62, 65)],
      ],
      drums: { kick: 'x...x...x...x...', clap: '..x...x...x...x.', hat: 'x.xxx.xxx.xxx.xx' }, bass: walk, bassInst: 'upright', comp: { inst: 'pluck', pat: '..x...x...x...x.', vel: 0.55 }, pad: false, leadInst: 'honky',
      melody: parseMelody([
        'G5 . Bb5 . C6 Bb5 G5 . Eb5 . F5 G5 - - . .',
        'Ab5 . C6 . Eb6 . C6 . Ab5 . . F5 - - . .',
        'Bb5 . G5 . Eb5 . G5 . E5 . G5 . Bb5 - . .',
        'Ab5 . F5 Ab5 . C6 . . D6 . Bb5 . F5 - . .',
        'Eb6 - - . Bb5 . G5 . B5 . D6 . F6 - . .',
        'Eb6 . C6 . G5 . C6 . A5 . C6 . Eb6 - . .',
        'F6 . Eb6 C6 . Ab5 . . D6 . F6 . Ab5 - . .',
        'G5 . Bb5 . Eb6 - - - . . . . D5 . F5 .',
      ]),
    },

    // ----- light funk -----
    boardwalk: {
      title: 'Boardwalk Strut', gain: 1, bpm: 104, swing: 0.1, bars: 8,
      chords: [
        c(40, 3, 55, 59, 62, 64), c(45, 4, 55, 57, 61, 64), c(40, 3, 55, 59, 62, 64), c(45, 4, 55, 57, 61, 64),
        c(36, 4, 55, 59, 60, 64), c(45, 4, 55, 57, 61, 64), c(40, 3, 55, 59, 62, 64), c(35, 4, 54, 57, 59, 63),
      ],
      drums: { kick: 'x..x..x...x.....', snare: '....X..g.g..X...', hat: 'xgxgxgxgxgxgxgxg', ohat: '..............o.' },
      bass: (k, next, s) => ({ 0: [k.root, 2], 3: [k.root + 12, 1], 6: [k.root, 1], 7: [k.root + 10, 1], 10: [k.root + 7, 2], 12: [k.root, 1], 14: [next.root - 1, 1] })[s],
      bassInst: 'bass', comp: { inst: 'stab', pat: '..x..x....x..x..', vel: 0.35 }, pad: false, leadInst: 'steel',
      melody: parseMelody([
        'E5 . . G5 . A5 . . B5 . . . D6 . B5 .',
        'C#6 . . A5 . . G5 - . . E5 . . . . .',
        'E5 . . G5 . A5 . . B5 . D6 . E6 - . .',
        'C#6 . B5 . . A5 . . G5 . . A5 . . . .',
        'E6 . . D6 . . C6 . . G5 - - . . . .',
        'C#6 . . E6 . . C#6 . A5 - - . . . . .',
        'B5 . . D6 . B5 . . G5 . . E5 . . . .',
        'F#5 . . A5 . . B5 . . D#6 - - - . . .',
      ]),
    },
    citrus: {
      title: 'Citrus Soda', gain: 1, bpm: 108, swing: 0.12, bars: 8,
      chords: [
        c(38, 4, 57, 61, 62, 66), c(43, 4, 59, 62, 65, 67), c(38, 4, 57, 61, 62, 66), c(43, 4, 59, 62, 65, 67),
        c(42, 3, 57, 61, 64, 66), c(47, 4, 57, 59, 63, 66), c(40, 3, 59, 62, 66, 67), c(45, 4, 55, 61, 64, 66),
      ],
      drums: { kick: 'x.....x.x.x.....', snare: '....X.......X..g', clap: '............x...', hat: 'x.x.x.x.x.x.x.x.', shaker: 'gggggggggggggggg' },
      bass: (k, next, s) => ({ 0: [k.root, 1], 2: [k.root, 1], 5: [k.root + 12, 1], 8: [k.root + 7, 2], 11: [k.root + 10, 1], 12: [k.root + 12, 1], 14: [k.root + 7, 1] })[s],
      bassInst: 'bass', comp: { inst: 'pluck', pat: 'x.xx..x.x.xx..x.', vel: 0.45 }, pad: false, leadInst: 'glock',
      melody: parseMelody([
        'F#5 . A5 . . F#5 . . D5 . . A5 - . . .',
        'B5 . . D6 . . F6 . . D6 . B5 . . . .',
        'F#5 . A5 . . D6 . . C#6 . . A5 - . . .',
        'G5 . . B5 . D6 . . F5 . . G5 . . . .',
        'A5 . . C#6 . . E6 - - . . C#6 . . . .',
        'B5 . D#6 . . F#6 . . D#6 . B5 . . . . .',
        'G5 . . B5 . . D6 . E6 . . . D6 . B5 .',
        'C#6 . . A5 . . E5 . . . . . . . . .',
      ]),
    },
    sundeck: {
      title: 'Sundeck Groove', gain: 0.75, bpm: 98, swing: 0.14, bars: 8,
      chords: [
        c(36, 3, 55, 58, 62, 63), c(41, 4, 57, 60, 63, 67), c(36, 3, 55, 58, 62, 63), c(41, 4, 57, 60, 63, 67),
        c(44, 4, 55, 60, 63, 67), c(43, 4, 53, 59, 62, 67), c(36, 3, 55, 58, 62, 63), c(43, 4, 53, 59, 62, 67),
      ],
      drums: { kick: 'x......x..x.....', snare: '....x.......x...', hat: 'x.x.x.xgx.x.x.xg' }, conga: '..x..x....x..xx.',
      bass: (k, next, s) => ({ 0: [k.root, 3], 3: [k.root + 7, 1], 6: [k.root + 12, 2], 10: [k.root + 10, 2], 12: [k.root + 7, 1], 14: [next.root + 1, 1] })[s],
      bassInst: 'bass', comp: { inst: 'epiano', pat: '..x...x..x....x.', vel: 0.4 }, pad: true, leadInst: 'flute',
      melody: parseMelody([
        '. . G5 . Bb5 . . C6 . . . Eb6 . C6 . .',
        'A5 . . . F5 . . . C6 . A5 . . . . .',
        '. . G5 . Bb5 . . C6 . . . G6 . Eb6 . .',
        'F6 . . . Eb6 . . C6 . . A5 - - . . .',
        'Eb6 . . C6 . . G5 . . Ab5 . . C6 . . .',
        'B5 . . D6 . . F6 - - . . D6 . . . .',
        'C6 . . G5 . . Eb5 . . G5 . . C6 . . .',
        'D6 . . B5 . . G5 - - - . . . . . .',
      ]),
    },
  };
}

// Where they play. '' is the lobby, which takes its four in turn, one each time it opens. The Arcade hub and Play money have songs
// the lobby never plays. The rest are table games, each with a pick of its own that its Boost shares.
const TABLES = { andarbahar: 'lemongrove', fantan: 'promenade', shutbox: 'citrus', yacht: 'velvet', reddog: 'cabana', letitride: 'sundeck', threecard: 'strawhat' };
const screens = { '': ['lobby', 'harbor', 'goldenhour', 'velvet'], arcade: 'boardwalk', 'play-money': 'terrace' };
for (const [id, name] of Object.entries(TABLES)) Object.assign(screens, { [id]: name, [id + 'boost']: name });

export default (kit) => ({ songs: { velvet, ...written(kit) }, screens });
