// Songs: big casino orchestra. See js/songs/index.js for the shape of a pack.
//
// Sixteen original pieces for brass, strings, winds and timpani, all synthesized by the engine's instruments: two for the grand screens
// (Roulette and Baccarat) and two for each sound mode (js/sound-modes.js), which picks between a mode's own loop and its two pieces here.
// Each is eight bars of sixteen steps with a written melody; the engine derives a second tune for the odd repeats, as for every loop.

const PC = { C: 0, Db: 1, D: 2, Eb: 3, E: 4, F: 5, 'F#': 6, G: 7, Ab: 8, A: 9, Bb: 10, B: 11 };
const QUALITY = { '': [0, 4, 7, 12], m: [0, 3, 7, 12], 6: [0, 4, 7, 9], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], dim: [0, 3, 6, 9] };

// a chord by its name: the bass note in the second octave, and four voices from G3 up
function chord(name) {
  const [, root, quality] = /^([A-G][b#]?)(.*)$/.exec(name);
  const steps = QUALITY[quality];
  const notes = steps.map((i) => 55 + ((PC[root] + i + 5) % 12)).sort((a, b) => a - b);
  return { root: 36 + PC[root], third: steps[1] === 3 ? 3 : 4, notes };
}

// the bass lines: each returns [midi, steps] on the steps it plays
const BASS = {
  march: (c, nc, s) => ({ 0: [c.root, 3], 8: [c.root + 7, 3] })[s], // oom-pah
  walk: (c, nc, s) => ({ 0: [c.root, 4], 4: [c.root + c.third, 4], 8: [c.root + 7, 4], 12: [nc.root + (nc.root > c.root ? -1 : 1), 4] })[s],
  gallop: (c, nc, s) => ([0, 2, 3].includes(s % 4) ? [c.root + (s >= 8 ? 7 : 0), s % 4 ? 1 : 2] : undefined),
  habanera: (c, nc, s) => ({ 0: [c.root, 3], 3: [c.root, 1], 4: [c.root + 7, 2], 8: [c.root + 12, 4], 12: [c.root + 7, 3] })[s],
  hold: (c, nc, s) => (s === 0 ? [c.root, 16] : undefined),
  eighths: (c, nc, s) => (s % 2 === 0 ? [c.root + (s % 4 === 2 ? 12 : 0), 2] : undefined),
};

export default ({ INST, DRUM, parseMelody }) => {
  // `strings` is the octave shift of a held string chord under the tune; `timp` a pattern of kettledrum strokes (x loud, g soft);
  // `sparkle` a glockenspiel note on the beats of every other bar; `gong` rings at the top of the loop
  const piece = ({ chords, melody, bass, strings, timp, sparkle, gong, ...rest }) => ({
    swing: 0,
    ...rest,
    bars: 8,
    chords: chords.map((bar) => {
      const [first, second] = bar.split(' ').map(chord);
      return second ? [first, second] : first;
    }),
    bass: BASS[bass],
    melody: parseMelody(melody),
    extra(inst, t, s, bar, loop, c) {
      const sd = 60 / rest.bpm / 4;
      const split = Array.isArray(inst.def.chords[bar]);
      if (strings != null && (s === 0 || (split && s === 8))) c.notes.forEach((n) => INST.strings(t, n + strings, sd * (split ? 7 : 15), 1, inst.pump));
      if (timp && timp[s] !== '.') DRUM.timp(t, timp[s] === 'x' ? 0.55 : 0.28, inst.bus);
      if (sparkle && bar % 2 === 1 && s % 4 === 0) INST.glock(t, c.notes[s / 4] + 24, sd * 2, 0.45, inst.pump);
      if (gong && bar === 0 && s === 0) DRUM.gong(t, 0.3, inst.bus);
    },
  });

  const songs = {
    // ----- the grand screens -----
    orchgrandhall: piece({
      title: 'Grand Hall Overture', gain: 1.1, bpm: 96,
      chords: ['C', 'F', 'G', 'C', 'Am', 'Dm', 'G7', 'C'],
      bass: 'march', bassInst: 'tuba', leadInst: 'brass', strings: 0, timp: 'x.......g.......',
      drums: { snare: '....g.......g.gg' },
      melody: [
        'C5 - - - . . G4 - C5 - - - E5 - - -',
        'F5 - - - - - E5 - D5 - C5 - D5 - - -',
        'D5 - - - . . G4 - D5 - - - G5 - - -',
        'E5 - - - - - - - . . . . C5 - D5 -',
        'E5 - - - . . A4 - C5 - - - E5 - - -',
        'F5 - - - E5 - - - D5 - - - A4 - - -',
        'B4 - - - D5 - - - F5 - - - E5 - D5 -',
        'C5 - - - - - - - - - - - . . . .',
      ],
    }),
    orchchandelier: piece({
      title: 'Chandelier Promenade', gain: 1.3, bpm: 84,
      chords: ['F', 'Dm', 'Gm7', 'C7', 'F', 'Am', 'Bb C7', 'F'],
      bass: 'walk', bassInst: 'upright', leadInst: 'fiddle', strings: 0,
      comp: { inst: 'pizz', pat: '..x...x...x...x.', vel: 0.5 },
      drums: { shaker: 'g...g...g...g...' },
      melody: [
        'A4 - - - C5 - - - F5 - - - - - E5 -',
        'D5 - - - - - - - F5 - E5 - D5 - C5 -',
        'Bb4 - - - D5 - - - G5 - - - - - F5 -',
        'E5 - - - - - D5 - C5 - - - - - - -',
        'A4 - - - C5 - - - A5 - - - - - G5 -',
        'E5 - - - - - - - C5 - E5 - A5 - - -',
        'F5 - - - D5 - - - E5 - - - G5 - - -',
        'F5 - - - - - - - - - - - . . . .',
      ],
    }),
    // ----- jackpot -----
    orchfanfare: piece({
      title: 'Golden Fanfare', gain: 0.98, bpm: 132,
      chords: ['Bb', 'Eb', 'Bb', 'F7', 'Bb', 'Gm', 'Eb F7', 'Bb'],
      bass: 'march', bassInst: 'tuba', leadInst: 'brass', timp: 'x...x...x...x.gg', sparkle: true,
      comp: { inst: 'brass', pat: '....x.......x...', vel: 0.4 },
      drums: { snare: '....X..g....X.gg', hat: 'x.x.x.x.x.x.x.x.' },
      melody: [
        'Bb4 . Bb4 Bb4 D5 - F5 - Bb5 - - - F5 - - -',
        'G5 - - - Eb5 - G5 - Bb5 - - - G5 - - -',
        'F5 . F5 F5 F5 - D5 - Bb4 - D5 - F5 - - -',
        'Eb5 - - - C5 - Eb5 - A4 - C5 - F5 - - -',
        'Bb4 . Bb4 Bb4 D5 - F5 - Bb5 - - - D6 - - -',
        'D6 - - - Bb5 - - - G5 - - - Bb5 - - -',
        'G5 - Bb5 - Eb6 - - - C6 - A5 - F5 - A5 -',
        'Bb5 - - - - - - - . . F5 . Bb5 - - -',
      ],
    }),
    orchcoronation: piece({
      title: 'Coronation Gold', gain: 0.98, bpm: 112,
      chords: ['D', 'A', 'Bm', 'G', 'D', 'G', 'A7', 'D'],
      bass: 'march', bassInst: 'tuba', leadInst: 'brass', strings: 12, timp: 'x.......x.....gg', gong: true,
      drums: { snare: 'x..gx.g.x..gx.gg', kick: 'x.......x.......' },
      melody: [
        'F#5 - - . D5 . E5 . F#5 - - - A5 - - -',
        'E5 - - . C#5 . D5 . E5 - - - A4 - - -',
        'D5 - - . B4 . C#5 . D5 - F#5 - B5 - - -',
        'G5 - - - - - F#5 - E5 - D5 - B4 - - -',
        'F#5 - - . D5 . E5 . F#5 - A5 - D6 - - -',
        'B5 - - - A5 - G5 - B5 - - - D6 - - -',
        'C#6 - - - B5 - A5 - G5 - E5 - C#5 - E5 -',
        'D5 - - - - - - - D6 - - - . . . .',
      ],
    }),
    // ----- high stakes -----
    orchwager: piece({
      title: 'Midnight Wager', gain: 1.3, bpm: 78,
      chords: ['Cm', 'Ab', 'Fm', 'G7', 'Cm', 'Eb', 'Fm G7', 'Cm'],
      bass: 'walk', bassInst: 'upright', leadInst: 'brass', strings: -12, timp: 'g..g............',
      drums: { hat: 'g...g...g...g...' },
      melody: [
        'G4 - - - - - Ab4 - G4 - - - Eb4 - - -',
        'C5 - - - - - - - Bb4 - Ab4 - Eb4 - - -',
        'F4 - - - Ab4 - - - C5 - - - Db5 - C5 -',
        'B4 - - - - - - - G4 - - - . . . .',
        'G4 - - - - - Ab4 - G4 - C5 - Eb5 - - -',
        'D5 - - - - - - - Bb4 - - - G4 - - -',
        'Ab4 - - - F4 - - - B4 - - - D5 - - -',
        'C5 - - - - - - - - - - - . . . .',
      ],
    }),
    orchnerves: piece({
      title: 'Nerves of Brass', gain: 1.33, bpm: 100,
      chords: ['Gm', 'Gm', 'Cm', 'D7', 'Gm', 'Eb', 'Cm D7', 'Gm'],
      bass: 'habanera', bassInst: 'upright', leadInst: 'brass',
      comp: { inst: 'pizz', pat: '..x.x.x...x.x.x.', vel: 0.5 },
      drums: { kick: 'x.......x.......', rim: '...x..x....x..x.' },
      melody: [
        'D5 - - D5 Eb5 - D5 - C5 - Bb4 - A4 - Bb4 -',
        'G4 - - - - - . . Bb4 - D5 - G5 - - -',
        'G5 - - F5 Eb5 - D5 - C5 - - - Eb5 - - -',
        'D5 - - - A4 - - - F#4 - A4 - C5 - - -',
        'D5 - - D5 Eb5 - D5 - C5 - Bb4 - D5 - G5 -',
        'G5 - - - Eb5 - - - Bb4 - - - G5 - - -',
        'Eb5 - - D5 C5 - - - A4 - C5 - D5 - F#5 -',
        'G5 - - - - - - - . . . . . . . .',
      ],
    }),
    // ----- big win -----
    orchchampagne: piece({
      title: 'Champagne March', gain: 1.17, bpm: 120,
      chords: ['G', 'D7', 'D7', 'G', 'C', 'G', 'A7 D7', 'G'],
      bass: 'march', bassInst: 'tuba', leadInst: 'brass', sparkle: true,
      comp: { inst: 'pizz', pat: '....x.......x...', vel: 0.55 },
      drums: { kick: 'x.......x.......', snare: '....x..g....x.gg', hat: 'x.x.x.x.x.x.x.x.' },
      melody: [
        'D5 . G5 - . . B5 - A5 . G5 - D5 - - -',
        'C5 . D5 - . . F#5 - A5 . F#5 - D5 - - -',
        'F#5 . A5 - . . C6 - B5 . A5 - F#5 - - -',
        'G5 - - - - - - - D5 - - - B4 - D5 -',
        'E5 . G5 - . . C6 - B5 . C6 - G5 - - -',
        'D5 . G5 - . . B5 - D6 . B5 - G5 - - -',
        'C#5 . E5 - . . A5 - F#5 . D5 - C5 - A4 -',
        'G5 - - - - - - - . . D5 . G5 - - -',
      ],
    }),
    orchbravo: piece({
      title: 'Bravo Encore', gain: 0.9, bpm: 126,
      chords: ['A', 'F#m', 'D', 'E7', 'A', 'Dbm', 'D E7', 'A'],
      bass: 'eighths', bassInst: 'upright', leadInst: 'fiddle', strings: 0, timp: 'x.......x.......',
      comp: { inst: 'brass', pat: 'X.....x.....x...', vel: 0.35 },
      drums: { snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.' },
      melody: [
        'E5 - - - C#5 - E5 - A5 - - - G#5 - A5 -',
        'F#5 - - - - - E5 - C#5 - - - A4 - - -',
        'D5 - - - F#5 - - - A5 - B5 - A5 - F#5 -',
        'G#5 - - - E5 - - - B4 - D5 - E5 - - -',
        'E5 - - - C#5 - E5 - A5 - - - B5 - C#6 -',
        'C#6 - - - - - B5 - G#5 - - - E5 - - -',
        'F#5 - A5 - D6 - - - B5 - G#5 - E5 - G#5 -',
        'A5 - - - - - - - E5 - - - A5 - - -',
      ],
    }),
    // ----- hot streak -----
    orchgallop: piece({
      title: 'Galloping Strings', gain: 0.72, bpm: 138,
      chords: ['Em', 'C', 'D', 'Bm', 'Em', 'C', 'Am B7', 'Em'],
      bass: 'gallop', bassInst: 'upright', leadInst: 'fiddle', strings: 0,
      comp: { inst: 'brass', pat: 'X.......x.......', vel: 0.35 },
      drums: { kick: 'x...x...x...x...', hat: 'x.xxx.xxx.xxx.xx' },
      melody: [
        'E5 . E5 E5 G5 . E5 . B5 - - - A5 . G5 .',
        'E5 . E5 E5 G5 . E5 . C6 - - - B5 . G5 .',
        'F#5 . F#5 F#5 A5 . F#5 . D6 - - - C6 . A5 .',
        'B5 - - - F#5 - - - D5 . F#5 . B5 - - -',
        'E5 . E5 E5 G5 . B5 . E6 - - - D6 . B5 .',
        'C6 . G5 . E5 . G5 . C6 . G5 . E6 - - -',
        'C6 . B5 . A5 . E5 . D#5 . F#5 . A5 . B5 .',
        'E5 - - - - - - - . . . . B4 . D5 .',
      ],
    }),
    orchcavalry: piece({
      title: 'Cavalry Charge', gain: 0.55, bpm: 144,
      chords: ['D', 'D', 'G', 'D', 'Bm', 'G', 'E7 A7', 'D'],
      bass: 'gallop', bassInst: 'tuba', leadInst: 'brass', timp: 'x.......x.......',
      drums: { snare: 'x.ggx.ggx.ggx.gg', kick: 'x.......x.......' },
      melody: [
        'A4 . A4 A4 D5 - - - F#5 . F#5 F#5 A5 - - -',
        'A5 . F#5 . D5 . F#5 . A5 . F#5 . D6 - - -',
        'B5 . B5 B5 D6 - - - B5 . G5 . D5 - - -',
        'F#5 - - - A5 - - - F#5 - - - D5 - - -',
        'B4 . B4 B4 D5 - - - F#5 . F#5 F#5 B5 - - -',
        'G5 . B5 . D6 . B5 . G5 . B5 . G6 - - -',
        'E5 . G#5 . B5 . D6 . C#6 . A5 . G5 . E5 .',
        'D5 . D5 D5 D5 - - - D6 - - - . . . .',
      ],
    }),
    // ----- low key: after a run of losses, slow and kind -----
    orchnocturne: piece({
      title: 'Quiet Nocturne', gain: 0.9, bpm: 70,
      chords: ['Am', 'F', 'C', 'G', 'Dm', 'Am', 'Dm E7', 'Am'],
      bass: 'hold', bassInst: 'upright', leadInst: 'flute', strings: 0,
      drums: {},
      melody: [
        'E5 - - - - - - - C5 - - - D5 - E5 -',
        'F5 - - - - - E5 - C5 - - - - - - -',
        'G5 - - - - - - - E5 - - - D5 - C5 -',
        'D5 - - - - - - - . . . . G4 - B4 -',
        'F5 - - - - - E5 - D5 - - - A4 - - -',
        'C5 - - - - - - - E5 - - - A5 - - -',
        'F5 - - - D5 - - - B4 - - - G#4 - - -',
        'A4 - - - - - - - - - - - . . . .',
      ],
    }),
    orchlantern: piece({
      title: 'Lantern Serenade', gain: 1.6, bpm: 66, swing: 0.1,
      chords: ['F', 'C', 'Dm', 'Bb', 'F', 'Gm', 'C7', 'F'],
      bass: 'march', bassInst: 'upright', leadInst: 'fiddle', strings: 0,
      comp: { inst: 'pizz', pat: '....x.x.....x.x.', vel: 0.45 },
      drums: { shaker: 'g.......g.......' },
      melody: [
        'C5 - - - - - F5 - A5 - - - - - G5 -',
        'G5 - - - - - E5 - C5 - - - - - - -',
        'A4 - - - D5 - - - F5 - - - E5 - D5 -',
        'D5 - - - - - - - F5 - - - Bb4 - - -',
        'C5 - - - - - F5 - C6 - - - - - A5 -',
        'Bb5 - - - - - A5 - G5 - - - D5 - - -',
        'E5 - - - G5 - - - Bb5 - - - G5 - E5 -',
        'F5 - - - - - - - - - - - . . . .',
      ],
    }),
    // ----- suspense -----
    orchbreath: piece({
      title: 'Held Breath', gain: 1.15, bpm: 90,
      chords: ['Bm', 'Bm', 'C', 'C', 'Bm', 'Bm', 'Em', 'F#7'],
      bass: 'hold', bassInst: 'upright', leadInst: 'flute', strings: -12, timp: 'g.g.g...........',
      drums: {},
      melody: [
        'B4 . . . B4 . . . D5 . . . B4 . . .',
        'F#5 - - - - - - - . . . . E5 - D5 -',
        'C5 . . . C5 . . . E5 . . . C5 . . .',
        'G5 - - - - - - - . . . . F#5 - E5 -',
        'B4 . . . D5 . . . F#5 . . . B5 . . .',
        'B5 - - - - - - - A5 - - - F#5 - - -',
        'G5 - - - E5 - - - B4 - - - E5 - - -',
        'F#5 - - - - - - - A#4 - - - C#5 - - -',
      ],
    }),
    orchlastcard: piece({
      title: 'The Last Card', gain: 1.05, bpm: 104,
      chords: ['Dm', 'Dm', 'Eb', 'Eb', 'Gm', 'Gm', 'A7', 'A7'],
      bass: 'eighths', bassInst: 'upright', leadInst: 'brass', timp: 'x..x............',
      comp: { inst: 'pizz', pat: '..x...x...x...x.', vel: 0.45 },
      drums: { hat: 'g.g.g.g.g.g.g.g.' },
      melody: [
        'D4 - - - - - - - F4 - - - - - E4 -',
        'D4 - - - A4 - - - . . . . G#4 - A4 -',
        'Eb4 - - - - - - - G4 - - - - - F4 -',
        'Eb4 - - - Bb4 - - - . . . . A4 - Bb4 -',
        'G4 - - - Bb4 - - - D5 - - - - - C#5 -',
        'D5 - - - - - - - Bb4 - - - G4 - - -',
        'A4 - - - C#5 - - - E5 - - - G5 - - -',
        'A5 - - - - - - - . . . . C#5 - E5 -',
      ],
    }),
    // ----- bonus rush -----
    orchgalop: piece({
      title: 'Carnival Galop', gain: 1.15, bpm: 148,
      chords: ['F', 'C7', 'C7', 'F', 'Bb', 'F', 'G7 C7', 'F'],
      bass: 'march', bassInst: 'tuba', leadInst: 'fiddle',
      comp: { inst: 'brass', pat: '....x.......x...', vel: 0.4 },
      drums: { kick: 'x.......x.......', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.' },
      melody: [
        'C5 . F5 . A5 . F5 . C6 . A5 . F5 . A5 .',
        'Bb5 . G5 . E5 . G5 . Bb5 - - - G5 - - -',
        'E5 . G5 . Bb5 . G5 . C6 . Bb5 . G5 . E5 .',
        'F5 . A5 . C6 - - - A5 - - - F5 - - -',
        'D5 . F5 . Bb5 . F5 . D6 . Bb5 . F5 . Bb5 .',
        'C6 . A5 . F5 . A5 . C6 - - - F6 - - -',
        'D6 . B5 . G5 . B5 . C6 . Bb5 . G5 . E5 .',
        'F5 . F5 . F5 - - - C6 - - - . . . .',
      ],
    }),
    orchconfetti: piece({
      title: 'Confetti Scherzo', gain: 0.82, bpm: 140,
      chords: ['Bb', 'Gm', 'Cm', 'F7', 'Bb', 'D7', 'Eb F7', 'Bb'],
      bass: 'eighths', bassInst: 'upright', leadInst: 'glock', strings: 0,
      comp: { inst: 'brass', pat: 'X..x..x...x.x...', vel: 0.35 },
      drums: { kick: 'x...x...x...x...', clap: '....x.......x...', shaker: 'gggggggggggggggg' },
      melody: [
        'F5 . . D5 . . Bb4 . D5 . F5 . Bb5 - - .',
        'G5 . . D5 . . Bb4 . D5 . G5 . Bb5 - - .',
        'Eb5 . . G5 . . C6 . Bb5 . G5 . Eb5 - - .',
        'F5 . . A5 . . C6 . Eb6 . C6 . A5 - - .',
        'Bb5 . . F5 . . D5 . F5 . Bb5 . D6 - - .',
        'C6 . . A5 . . F#5 . A5 . C6 . D6 - - .',
        'Eb6 . . Bb5 . . G5 . F5 . A5 . C6 . Eb6 .',
        'D6 . . . Bb5 . . . . . F5 . Bb5 - - .',
      ],
    }),
  };

  return {
    songs,
    screens: { roulette: 'orchgrandhall', rouletteboost: 'orchgrandhall', baccarat: 'orchchandelier', baccaratboost: 'orchchandelier' },
    modes: {
      jackpot: ['orchfanfare', 'orchcoronation'],
      bigwin: ['orchchampagne', 'orchbravo'],
      highroller: ['orchwager', 'orchnerves'],
      hotstreak: ['orchgallop', 'orchcavalry'],
      lowkey: ['orchnocturne', 'orchlantern'],
      suspense: ['orchbreath', 'orchlastcard'],
      bonusrush: ['orchgalop', 'orchconfetti'],
    },
  };
};
