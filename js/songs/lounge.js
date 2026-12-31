// Songs: sunny lounge. See js/songs/index.js for the shape of a pack.
//
// Velvet Corner: the casino-lounge tune of 2026-12-17, which used to play under every screen's own loop, now a song of its own.
// A minor, four chords over two bars each (Am, F, Dm, E7), 96 BPM. The melody comes from a fixed seed (mulberry32), so it is the
// same on every load.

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

export default () => ({
  songs: { velvet },
  screens: { andarbahar: 'velvet', andarbaharboost: 'velvet', fantan: 'velvet', fantanboost: 'velvet', shutbox: 'velvet', shutboxboost: 'velvet', yacht: 'velvet', yachtboost: 'velvet' },
});
