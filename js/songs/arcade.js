// Songs: bright arcade pop. See js/songs/index.js for the shape of a pack.
//
// Ten original synth and chiptune loops, eight bars each, for the free-play arcade games, Crash, Plinko and their Boosts (a Boost
// plays its base game's song). The tunes are written out below; the engine gives each a second tune for its next time round
// (addSecondTune, js/audio-extra.js). The voices are this pack's own: a pulse lead, a soft triangle, a triangle bass, a short blip
// for arpeggios and a sine sparkle, all the same Web Audio synthesis as the rest.

const voices = ({ tone, mtof }) => ({
  arcpulse(t, m, dur, v, bus) {
    const f = mtof(m);
    tone(t, dur, bus, { type: 'square', f, gain: 0.085 * v, a: 0.003, d: 0.09, s: 0.5, r: 0.07, lp: 4600, rev: 0.12, del: 0.2 });
    tone(t, dur, bus, { type: 'square', f, detune: 9, gain: 0.035 * v, a: 0.003, d: 0.09, s: 0.5, r: 0.07, lp: 3200 });
  },
  arctri(t, m, dur, v, bus) {
    const f = mtof(m);
    tone(t, dur, bus, { type: 'triangle', f, gain: 0.26 * v, a: 0.008, d: 0.14, s: 0.55, r: 0.1, rev: 0.2, del: 0.18 });
    tone(t, dur, bus, { type: 'square', f: f * 2, gain: 0.018 * v, a: 0.008, d: 0.1, s: 0.3, r: 0.06, lp: 4000 });
  },
  arcbass(t, m, dur, v, bus) {
    const f = mtof(m);
    tone(t, dur, bus, { type: 'triangle', f, gain: 0.4 * v, a: 0.002, d: 0.1, s: 0.65, r: 0.04 });
    tone(t, dur, bus, { type: 'square', f: f * 2, gain: 0.03 * v, a: 0.002, d: 0.08, s: 0.3, r: 0.03, lp: 1400 });
  },
  arcblip(t, m, dur, v, bus) {
    tone(t, 0.06, bus, { type: 'square', f: mtof(m), gain: 0.04 * v, a: 0.001, d: 0.055, s: 0.001, r: 0.02, lp: 5200, del: 0.15 });
  },
  arcspark(t, m, dur, v, bus) {
    const f = mtof(m);
    tone(t, 0.3, bus, { f, gain: 0.17 * v, a: 0.002, d: 0.34, s: 0.001, r: 0.12, rev: 0.35, del: 0.28 });
    tone(t, 0.12, bus, { type: 'triangle', f: f * 2, gain: 0.05 * v, a: 0.001, d: 0.1, s: 0.001, r: 0.04, rev: 0.2 });
  },
});

// a chord in the shape the scheduler reads: 'C' is C major, 'Am' A minor. The bass note sits between E2 and D#3, the four voices
// (root, third, fifth, octave) from F#3 to F#5
const PITCH = { C: 0, 'C#': 1, D: 2, Eb: 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, Bb: 10, B: 11 };
const chord = (name) => {
  const minor = name.endsWith('m');
  const pc = PITCH[minor ? name.slice(0, -1) : name];
  const third = minor ? 3 : 4;
  const low = 60 + pc > 66 ? 48 + pc : 60 + pc;
  return { root: 40 + ((pc + 8) % 12), third, notes: [low, low + third, low + 7, low + 12] };
};

// bass lines: [midi, steps] on the steps that sound
const BASS = {
  octaves: (c, nc, s) => (s % 2 === 0 ? [c.root + (s % 4 === 2 ? 12 : 0), 1] : undefined),
  march: (c, nc, s) => (s % 4 === 0 ? [c.root + (s % 8 === 4 ? 7 : 0), 2] : undefined),
  bounce: (c, nc, s) => ({ 0: [c.root, 2], 4: [c.root + 12, 1], 6: [c.root + 7, 2], 8: [c.root, 2], 12: [c.root + 12, 1], 14: [c.root + 7, 1] })[s],
  drive: (c, nc, s) => (s % 2 === 0 ? [c.root + (s === 14 ? 7 : 0), 2] : undefined),
  skip: (c, nc, s) => ({ 0: [c.root, 3], 6: [c.root + 12, 1], 8: [c.root + 7, 3], 14: [nc.root, 1] })[s],
  disco: (c, nc, s) => (s % 2 === 0 ? [c.root + (s % 4 === 2 ? 12 : 0), 1] : s === 15 ? [nc.root, 1] : undefined),
  walk: (c, nc, s) => ({ 0: [c.root, 4], 4: [c.root + c.third, 4], 8: [c.root + 7, 4], 12: [nc.root - 1, 4] })[s],
  drift: (c, nc, s) => ({ 0: [c.root, 6], 8: [c.root + 7, 6] })[s],
};

export default ({ tone, mtof, parseMelody, INST }) => {
  Object.assign(INST, voices({ tone, mtof }));
  const song = ({ chords, bass, melody, ...rest }) => ({
    swing: 0,
    bars: 8,
    ...rest,
    chords: chords.split(' ').map(chord),
    bass: BASS[bass],
    melody: parseMelody(melody),
  });
  // the fast chip arpeggio some songs run under the tune
  const blips = (when, v) => (inst, t, s, bar, loop, c) => {
    if (when(s)) INST.arcblip(t, c.notes[(s >> 1) % 4] + 12, 0.1, v, inst.pump);
  };

  const songs = {
    coinop: song({
      title: 'Coin Op Sunrise', gain: 1, bpm: 132, chords: 'C G Am F C G F G',
      drums: { kick: 'x...x...x.x.x...', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.' },
      bass: 'octaves', bassInst: 'arcbass', leadInst: 'arcpulse', extra: blips((s) => s % 4 === 2, 0.8),
      melody: [
        'E5 . G5 . C6 - . . G5 . A5 . G5 - . .',
        'D5 . G5 . B5 - . . A5 . G5 . D5 - . .',
        'C5 . E5 . A5 - . . B5 . C6 . A5 - . .',
        'A5 - G5 . F5 - . . C5 . F5 . A5 - . .',
        'E5 . G5 . C6 - . . D6 . E6 . D6 - C6 .',
        'B5 - . . G5 . B5 . D6 - - . B5 . . .',
        'C6 . A5 . F5 . A5 . C6 - . . A5 . . .',
        'B5 . D6 . G5 - - - . . . . G5 . . .',
      ],
    }),
    parade: song({
      title: 'Pixel Parade', gain: 0.95, bpm: 120, chords: 'F C Dm Bb F Dm Gm C',
      drums: { kick: 'x...x...x...x...', snare: '....x..g....x.gg', rim: '..x...x...x...x.' },
      bass: 'march', bassInst: 'arcbass', leadInst: 'arcpulse',
      comp: { inst: 'arctri', pat: '..x...x...x...x.', vel: 0.28 },
      melody: [
        'F5 - . F5 A5 - . . C6 - . . A5 . F5 .',
        'G5 - . G5 E5 - . . C5 - . . E5 . G5 .',
        'F5 - . F5 A5 - . . D6 - . . C6 . A5 .',
        'Bb5 - - . D6 - . . Bb5 . A5 . G5 - . .',
        'A5 . C6 . F6 - . . E6 . D6 . C6 - . .',
        'D6 - . . A5 - . . F5 . A5 . D6 - . .',
        'Bb5 . D6 . G5 - . . A5 . Bb5 . D6 - . .',
        'C6 . . G5 E5 . . G5 C6 - - - . . . .',
      ],
    }),
    bubble: song({
      title: 'Bubblegum Bounce', gain: 0.95, bpm: 114, swing: 0.16, chords: 'D Bm G A D F#m G A',
      drums: { kick: 'x.....x.x.......', clap: '....x.......x...', shaker: 'g.g.g.g.g.g.g.g.' },
      bass: 'bounce', bassInst: 'arcbass', leadInst: 'arctri',
      comp: { inst: 'epiano', pat: '..x...x...x...x.', vel: 0.34 },
      melody: [
        'F#5 . . A5 . . D6 . . A5 . . F#5 - . .',
        'D5 . . F#5 . . B5 . . A5 . . F#5 - . .',
        'G5 . . B5 . . D6 . . B5 . . G5 - . .',
        'A5 . C#6 . E6 - . . C#6 . B5 . A5 - . .',
        'D6 - . . A5 . F#5 . A5 - . . D6 . E6 .',
        'C#6 - . . A5 . F#5 . C#5 - . . F#5 . A5 .',
        'B5 . G5 . D5 . G5 . B5 . D6 . B5 - . .',
        'A5 - - . E5 - - . A5 - . . . . . .',
      ],
    }),
    turbo: song({
      title: 'Turbo Token', gain: 0.83, bpm: 150, chords: 'Em C G D Em C D B',
      drums: { kick: 'x...x...x...x...', snare: '....X.......X...', hat: 'g.g.g.g.g.g.g.g.', ohat: '..o...o...o...o.' },
      bass: 'drive', bassInst: 'arcbass', leadInst: 'arcpulse', extra: blips((s) => s % 2 === 1, 0.6),
      melody: [
        'E5 . B5 . E5 . G5 . B5 - . . A5 . G5 .',
        'E5 . C6 . E5 . G5 . C6 - . . B5 . G5 .',
        'D5 . B5 . D5 . G5 . B5 - . . D6 . B5 .',
        'A5 - . . F#5 . A5 . D6 - . . F#6 - . .',
        'G6 - . . E6 . B5 . E6 - . . G5 . B5 .',
        'E6 - . . C6 . G5 . C6 - . . E5 . G5 .',
        'F#5 . A5 . D6 . A5 . F#6 . D6 . A5 . D6 .',
        'D#6 - - . B5 - - . F#5 - . . . . . .',
      ],
    }),
    pegs: song({
      title: 'Peg Cascade', gain: 1.1, bpm: 112, chords: 'A E F#m D A E D E',
      drums: { kick: 'x.......x.x.....', rim: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.' },
      bass: 'skip', bassInst: 'arcbass', leadInst: 'arcspark', pad: true,
      melody: [
        'E6 . C#6 . A5 . E5 . . . A5 . C#6 - . .',
        'B5 . G#5 . E5 . B4 . . . E5 . G#5 - . .',
        'C#6 . A5 . F#5 . C#5 . . . F#5 . A5 - . .',
        'D6 . A5 . F#5 . D5 . . . F#5 . A5 - . .',
        'A6 . E6 . C#6 . A5 . E6 - . . C#6 . . .',
        'G#6 . E6 . B5 . G#5 . E6 - . . B5 . . .',
        'F#6 . D6 . A5 . F#5 . A5 . D6 . F#6 - . .',
        'E6 - - . B5 - - . G#5 - - . . . . .',
      ],
    }),
    powerup: song({
      title: 'Power-Up Pop', gain: 0.9, bpm: 128, chords: 'Bb F Gm Eb Bb Gm Eb F',
      drums: { kick: 'x...x...x...x...', clap: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.', ohat: '..o...o...o...o.' },
      bass: 'disco', bassInst: 'arcbass', leadInst: 'arcpulse',
      comp: { inst: 'stab', pat: '..x...x...x...x.', vel: 0.3 },
      melody: [
        'Bb5 - . D6 - . F6 - . . D6 . Bb5 . . .',
        'A5 - . C6 - . F6 - . . C6 . A5 . . .',
        'Bb5 - . D6 - . G6 - . . F6 . D6 . . .',
        'Eb6 - - - . . D6 . Eb6 . G6 . Eb6 - . .',
        'F6 . D6 . . Bb5 . . D6 . F6 . . D6 . .',
        'G6 . D6 . . Bb5 . . D6 . G5 . . Bb5 . .',
        'G5 . Bb5 . Eb6 . G6 . F6 . Eb6 . Bb5 - . .',
        'A5 . C6 . F6 - - - . . . . . . . .',
      ],
    }),
    joystick: song({
      title: 'Joystick Jive', gain: 0.9, bpm: 138, swing: 0.2, chords: 'G G C D Em C A D',
      drums: { kick: 'x.......x.......', snare: '....x.......x..g', hat: 'x.x.x.x.x.x.x.x.' },
      bass: 'walk', bassInst: 'arcbass', leadInst: 'arcpulse',
      comp: { inst: 'pizz', pat: '....x.......x...', vel: 0.5 },
      melody: [
        'D5 . G5 . B5 . D6 . . B5 . G5 A5 . B5 .',
        'D6 - . . B5 . G5 . . . D5 . E5 . G5 .',
        'E5 . G5 . C6 . E6 . . C6 . G5 A5 . C6 .',
        'D6 - . . A5 . F#5 . . . A5 . D6 . . .',
        'G6 . E6 . B5 - . . G5 . B5 . E6 - . .',
        'E6 . C6 . G5 - . . E5 . G5 . C6 - . .',
        'C#6 . E6 . A5 . C#6 . E6 - . . C#6 . A5 .',
        'F#6 - . . D6 - . . A5 . D6 . . . . .',
      ],
    }),
    highscore: song({
      title: 'High Score Skyline', gain: 0.8, bpm: 104, pump: 0.7, chords: 'Dm Bb F C Dm Bb Gm A',
      drums: { kick: 'x...x...x...x...', clap: '....x.......x...', hat: '..x...x...x...x.' },
      bass: 'drive', bassInst: 'arcbass', leadInst: 'supersaw', pad: true,
      arp: (c, s) => (s % 2 === 0 ? c.notes[(s >> 1) % 4] + 12 : null),
      melody: [
        'A5 - - - - - . . D6 - - . C6 - A5 .',
        'Bb5 - - - - - . . F5 - . . Bb5 - D6 .',
        'C6 - - - - - . . A5 - - . F5 - A5 .',
        'G5 - - - - - . . E5 - . . G5 - C6 .',
        'F6 - - . E6 - D6 . A5 - - - . . . .',
        'D6 - - . C6 - Bb5 . F5 - - - . . . .',
        'G5 - Bb5 . D6 - G6 - - - . . F6 - D6 .',
        'E6 - - - - - . . C#6 - - - . . . .',
      ],
    }),
    extralife: song({
      title: 'Extra Life', gain: 1.05, bpm: 140, chords: 'E B C#m A E G#m A B',
      drums: { kick: 'x.....x...x.....', snare: '....x..x.g..x...', hat: 'x.x.x.x.x.x.x.x.' },
      bass: 'octaves', bassInst: 'arcbass', leadInst: 'arcpulse', extra: blips((s) => s % 4 === 3, 0.9),
      melody: [
        'G#5 . B5 G#5 . . E5 . G#5 . B5 . E6 - . .',
        'F#5 . B5 F#5 . . D#5 . F#5 . B5 . D#6 - . .',
        'E5 . G#5 E5 . . C#5 . E5 . G#5 . C#6 - . .',
        'E6 . C#6 . A5 - . . C#6 . E6 . A6 - . .',
        'B6 - . . G#6 . E6 . . . B5 . E6 . G#6 .',
        'D#6 - . . B5 . G#5 . . . D#5 . G#5 . B5 .',
        'C#6 . A5 . C#6 . E6 . A6 . E6 . C#6 - . .',
        'D#6 . F#6 . B5 - - - . . . . . . . .',
      ],
    }),
    softreset: song({
      title: 'Soft Reset', gain: 1, bpm: 92, chords: 'F G Em Am F G C C',
      drums: { kick: 'x.......x.......', rim: '....x.......x...', shaker: 'g...g...g...g...' },
      bass: 'drift', bassInst: 'arcbass', leadInst: 'arctri', pad: true,
      melody: [
        'A5 - - . . . C6 - - . . . G5 - . .',
        'B5 - - . . . D6 - - . . . G5 - . .',
        'G5 - - . . . B5 - - . . . E5 - . .',
        'C6 - - . . . A5 - - . . . E5 - . .',
        'F5 . A5 . C6 - - - . . E6 - - . . .',
        'D6 . B5 . G5 - - - . . D5 - - . . .',
        'E5 . G5 . C6 - - - . . G5 - - . . .',
        'C6 - - - - - - - . . . . . . . .',
      ],
    }),
  };

  // each route's song; neighbors in the arcade shelf get different ones
  const screens = {
    crash: 'turbo', crashboost: 'turbo',
    plinko: 'pegs', plinkoboost: 'pegs',
    gemstack: 'coinop',
    gembreaker: 'powerup',
    bingo: 'parade',
    marbles: 'bubble',
    lottery: 'highscore',
    penalty: 'joystick',
    gemswap: 'extralife',
    pachinko: 'pegs',
    coinpusher: 'coinop',
    whack: 'joystick',
    stack: 'powerup',
    reaction: 'extralife',
    catch: 'bubble',
    echo: 'softreset',
    strike: 'highscore',
    lockpick: 'softreset',
    dig: 'coinop',
    memory: 'softreset',
  };

  return { songs, screens };
};
