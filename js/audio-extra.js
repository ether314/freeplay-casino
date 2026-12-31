// The second sound bank (art lane, 2026-12-14; the owner: "make tons of new sounds based on different modes of the game like jackpot ... the music is
// just too monotonous"). js/audio.js hands its tables to installExtra() once, and this file adds to them:
//   - instruments and drums the first bank did not have (a harpsichord, honky-tonk piano, koto, supersaw, fiddle, flute, anvil, timpani, gong ...);
//   - sixteen new loops: nine slot worlds (one for each of the nine small slots' rendered worlds) and seven modes (jackpot, big win, hot streak,
//     high stakes, late night, suspense, free-spins rush) that js/sound-modes.js plays over the screen's own loop when the play calls for it;
//   - about ninety effects: jackpot tiers, risers, rolls and stingers, four sounds for each slot world, a dice cup, card deals, chips, plinko, crash, mines;
//   - remapSfx(): the same event sounds different on a different screen (a reel stop in the saloon is a piano key, in the deep sea a bubble; a chip never
//     sounds the same twice in a row), without any game changing.
// Nothing here uses a sample: every sound is the same Web Audio synthesis as the first bank. The melodies are written as a seed, a scale and a rhythm
// (genMelody) and come out the same on every load.
let A = null; // the engine's helpers, set by installExtra
const fxb = () => A.fxBus();
const tone = (...a) => A.tone(...a);
const noise = (...a) => A.noise(...a);
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

// ---------------------------------------------------------------------------------------------
// instruments and drums
// ---------------------------------------------------------------------------------------------
const NEW_INST = {
  harpsi(t, m, dur, v, bus) {
    const f = mtof(m);
    tone(t, 0.3, bus, { type: 'sawtooth', f, gain: 0.1 * v, a: 0.001, d: 0.38, s: 0.001, r: 0.05, lp: 4200, lpTo: 900, rev: 0.22 });
    tone(t, 0.2, bus, { type: 'square', f: f * 2, gain: 0.035 * v, a: 0.001, d: 0.2, s: 0.001, r: 0.03, lp: 5200 });
    noise(t, 0.015, bus, { freq: 5000, gain: 0.05 * v });
  },
  honky(t, m, dur, v, bus) {
    const f = mtof(m);
    [-15, 15].forEach((dt) => tone(t, dur, bus, { type: 'triangle', f, detune: dt, gain: 0.17 * v, a: 0.002, d: 0.5, s: 0.07, r: 0.12, lp: 3400, rev: 0.12 }));
    tone(t, 0.14, bus, { type: 'square', f: f * 2, gain: 0.04 * v, a: 0.001, d: 0.1, s: 0.001, r: 0.03, lp: 4200 });
    noise(t, 0.02, bus, { type: 'bandpass', freq: 2400, gain: 0.06 * v });
  },
  koto(t, m, dur, v, bus) {
    const f = mtof(m);
    tone(t, 0.9, bus, { type: 'triangle', f: f * 1.03, slide: f, gain: 0.24 * v, a: 0.001, d: 0.8, s: 0.001, r: 0.2, rev: 0.35, del: 0.15 });
    tone(t, 0.2, bus, { type: 'sawtooth', f: f * 2, gain: 0.04 * v, a: 0.001, d: 0.12, s: 0.001, r: 0.04, lp: 4200 });
  },
  supersaw(t, m, dur, v, bus) {
    const f = mtof(m);
    [-14, -5, 0, 6, 13].forEach((dt) => tone(t, dur, bus, { type: 'sawtooth', f, detune: dt, gain: 0.034 * v, a: 0.01, d: 0.15, s: 0.7, r: 0.15, lp: 2800, rev: 0.25, del: 0.25 }));
  },
  sub(t, m, dur, v, bus) {
    const f = mtof(m);
    tone(t, dur, bus, { f, gain: 0.52 * v, a: 0.005, d: 0.2, s: 0.8, r: 0.1 });
    tone(t, dur, bus, { type: 'triangle', f: f * 2, gain: 0.07 * v, a: 0.005, d: 0.15, s: 0.3, r: 0.05, lp: 900 });
  },
  organ(t, m, dur, v, bus) {
    const f = mtof(m);
    [1, 2, 3, 4].forEach((k, i) => tone(t, dur, bus, { f: f * k, gain: [0.13, 0.09, 0.05, 0.035][i] * v, a: 0.012, d: 0.05, s: 0.9, r: 0.09, rev: 0.15 }));
  },
  fiddle(t, m, dur, v, bus) {
    const f = mtof(m);
    [-6, 6].forEach((dt) => tone(t, dur, bus, { type: 'sawtooth', f, detune: dt, gain: 0.05 * v, a: 0.035, d: 0.1, s: 0.8, r: 0.1, lp: 2700, rev: 0.18 }));
    noise(t, 0.05, bus, { type: 'bandpass', freq: 3000, gain: 0.03 * v, a: 0.02 });
  },
  flute(t, m, dur, v, bus) {
    const f = mtof(m);
    tone(t, dur, bus, { f, gain: 0.2 * v, a: 0.06, d: 0.1, s: 0.8, r: 0.12, rev: 0.3, del: 0.15 });
    tone(t, dur, bus, { type: 'triangle', f: f * 2, gain: 0.025 * v, a: 0.08, d: 0.1, s: 0.7, r: 0.1 });
    noise(t, 0.12, bus, { type: 'bandpass', freq: f * 2, q: 3, gain: 0.04 * v, a: 0.04 });
  },
  glock(t, m, dur, v, bus) {
    const f = mtof(m);
    tone(t, 0.5, bus, { f, gain: 0.18 * v, a: 0.001, d: 0.55, s: 0.001, r: 0.2, rev: 0.45, del: 0.3 });
    tone(t, 0.25, bus, { f: f * 3, gain: 0.07 * v, a: 0.001, d: 0.25, s: 0.001, r: 0.1, rev: 0.3 });
  },
  steel(t, m, dur, v, bus) {
    const f = mtof(m);
    tone(t, 0.4, bus, { f, gain: 0.22 * v, a: 0.002, d: 0.35, s: 0.001, r: 0.1, rev: 0.25, del: 0.2 });
    tone(t, 0.25, bus, { f: f * 2, gain: 0.13 * v, a: 0.002, d: 0.2, s: 0.001, r: 0.06 });
  },
  pizz(t, m, dur, v, bus) {
    tone(t, 0.14, bus, { type: 'triangle', f: mtof(m), gain: 0.28 * v, a: 0.002, d: 0.13, s: 0.001, r: 0.03, lp: 1900, rev: 0.12 });
  },
  strings(t, m, dur, v, bus) {
    const f = mtof(m);
    [-8, 8].forEach((dt) => tone(t, dur, bus, { type: 'sawtooth', f, detune: dt, gain: 0.03 * v, a: 0.25, d: 0.3, s: 0.9, r: 0.45, lp: 1900, rev: 0.45 }));
  },
  stab(t, m, dur, v, bus) {
    const f = mtof(m);
    tone(t, 0.25, bus, { type: 'sawtooth', f, gain: 0.07 * v, a: 0.003, d: 0.16, s: 0.2, r: 0.08, lp: 3400, lpTo: 800, rev: 0.15 });
    tone(t, 0.25, bus, { type: 'square', f, detune: 8, gain: 0.04 * v, a: 0.003, d: 0.14, s: 0.2, r: 0.08, lp: 2600 });
  },
  tuba(t, m, dur, v, bus) {
    const f = mtof(m);
    tone(t, dur, bus, { type: 'triangle', f, gain: 0.36 * v, a: 0.02, d: 0.15, s: 0.6, r: 0.06, lp: 560 });
    tone(t, dur, bus, { f, gain: 0.16 * v, a: 0.02, d: 0.2, s: 0.5, r: 0.06 });
  },
  bubble(t, m, dur, v, bus) {
    const f = mtof(m);
    tone(t, 0.12, bus, { f: f * 0.8, slide: f * 1.7, gain: 0.17 * v, a: 0.003, d: 0.09, s: 0.001, r: 0.05, rev: 0.3 });
  },
};

const NEW_DRUM = {
  tom(t, v, bus, hi = 0) {
    tone(t, 0.22, bus, { f: hi ? 220 : 140, slide: hi ? 150 : 80, gain: 0.6 * v, d: 0.18, s: 0.001, r: 0.08, rev: 0.12 });
    noise(t, 0.03, bus, { type: 'bandpass', freq: 900, gain: 0.08 * v });
  },
  timp(t, v, bus) {
    tone(t, 0.5, bus, { f: 96, slide: 70, gain: 0.7 * v, d: 0.4, s: 0.001, r: 0.15, rev: 0.25 });
    noise(t, 0.03, bus, { type: 'bandpass', freq: 700, gain: 0.08 * v });
  },
  cowbell(t, v, bus) {
    tone(t, 0.2, bus, { type: 'square', f: 587, gain: 0.07 * v, d: 0.18, s: 0.001, r: 0.05, lp: 3000 });
    tone(t, 0.2, bus, { type: 'square', f: 845, gain: 0.06 * v, d: 0.15, s: 0.001, r: 0.05, lp: 3000 });
  },
  clave(t, v, bus) {
    tone(t, 0.05, bus, { f: 2500, gain: 0.14 * v, d: 0.04, s: 0.001, r: 0.02 });
  },
  gong(t, v, bus) {
    [[1, 0.2], [1.5, 0.12], [2.01, 0.1], [2.72, 0.07]].forEach(([k, g]) => tone(t, 2, bus, { f: 110 * k, gain: g * v, a: 0.01, d: 2.2, s: 0.001, r: 0.4, rev: 0.5 }));
  },
  anvil(t, v, bus) {
    tone(t, 0.5, bus, { type: 'square', f: 880, gain: 0.06 * v, d: 0.35, s: 0.001, r: 0.1, lp: 5000 });
    tone(t, 0.5, bus, { f: 1320, gain: 0.08 * v, d: 0.3, s: 0.001, r: 0.1, rev: 0.3 });
    tone(t, 0.15, bus, { f: 180, slide: 90, gain: 0.4 * v, d: 0.1, s: 0.001, r: 0.05 });
    noise(t, 0.03, bus, { freq: 3000, gain: 0.2 * v });
  },
  brush(t, v, bus) {
    noise(t, 0.14, bus, { type: 'bandpass', freq: 3500, q: 0.5, gain: 0.16 * v, a: 0.04 });
  },
  kick808(t, v, bus) {
    tone(t, 0.5, bus, { f: 120, slide: 38, gain: 0.95 * v, a: 0.001, d: 0.4, s: 0.001, r: 0.1 });
  },
  ride(t, v, bus) {
    noise(t, 0.35, bus, { type: 'bandpass', freq: 8500, q: 0.9, gain: 0.1 * v });
    tone(t, 0.3, bus, { type: 'square', f: 5200, gain: 0.012 * v, d: 0.25, s: 0.001, r: 0.05 });
  },
};

// ---------------------------------------------------------------------------------------------
// building a loop: chords from names, a bass and an arpeggio from a pattern name, a melody from a seed
// ---------------------------------------------------------------------------------------------
const SCALES = {
  maj: [0, 2, 4, 5, 7, 9, 11], min: [0, 2, 3, 5, 7, 8, 10], dor: [0, 2, 3, 5, 7, 9, 10], mix: [0, 2, 4, 5, 7, 9, 10], lyd: [0, 2, 4, 6, 7, 9, 11],
  phr: [0, 1, 3, 5, 7, 8, 10], harm: [0, 2, 3, 5, 7, 8, 11], pmaj: [0, 2, 4, 7, 9], pmin: [0, 3, 5, 7, 10], hira: [0, 2, 3, 7, 8],
};
const QUAL = {
  maj: [0, 4, 7, 11], maj6: [0, 4, 7, 9], dom: [0, 4, 7, 10], min: [0, 3, 7, 10], min9: [0, 3, 7, 14], sus: [0, 5, 7, 10], dim: [0, 3, 6, 9],
  add9: [0, 4, 7, 14], tri: [0, 4, 7, 12], mtri: [0, 3, 7, 12], pow: [0, 7, 12, 19],
};
// a chord in the shape the scheduler reads: its bass note, whether its third is minor (3) or major (4), and four voices from voiceBase up
function ch(pc, q, bassOct = 2, voiceBase = 60) {
  const iv = QUAL[q];
  const notes = iv.map((i) => {
    let n = 12 * 5 + pc + i;
    while (n - 12 >= voiceBase) n -= 12;
    while (n < voiceBase) n += 12;
    return n;
  }).sort((a, b) => a - b);
  return { root: 12 * (bassOct + 1) + pc, third: iv[1] === 3 ? 3 : 4, notes };
}

const BASS = {
  // each returns [midi, steps] for a step, or nothing
  root4: (c, nc, s) => (s % 4 === 0 ? [c.root, 3] : undefined),
  eighths: (c, nc, s) => (s % 2 === 0 ? [c.root, 2] : undefined),
  octaves: (c, nc, s) => (s % 2 === 0 ? [c.root + (s % 4 === 2 ? 12 : 0), 1] : undefined),
  disco: (c, nc, s) => (s % 2 === 0 ? [c.root + (s % 4 === 2 ? 12 : 0), 1] : s === 15 ? [nc.root, 1] : undefined),
  walk: (c, nc, s) => ({ 0: [c.root, 4], 4: [c.root + c.third, 4], 8: [c.root + 7, 4], 12: [nc.root + (nc.root > c.root ? -1 : 1), 4] })[s],
  pedal: (c, nc, s) => (s === 0 ? [c.root, 16] : undefined),
  sync: (c, nc, s) => ({ 0: [c.root, 3], 3: [c.root, 2], 6: [c.root + 12, 2], 10: [c.root + 7, 2], 12: [c.root, 3] })[s],
  dub: (c, nc, s) => ({ 0: [c.root, 5], 6: [c.root + 7, 3], 10: [c.root, 3], 14: [c.root + 12, 2] })[s],
  stride: (c, nc, s) => ({ 0: [c.root, 4], 8: [c.root + 7, 4] })[s],
  reel: (c, nc, s) => (s % 4 === 0 ? [c.root + (s === 8 ? 7 : 0), 2] : undefined),
  heavy: (c, nc, s) => ({ 0: [c.root, 3], 3: [c.root, 1], 6: [c.root, 2], 10: [c.root + 1 - 1, 2], 12: [c.root + 7, 3] })[s],
  drive: (c, nc, s) => (s % 2 === 0 ? [c.root + (s === 14 ? 7 : 0), 2] : undefined),
};
const ARP = {
  up8: (c, s) => (s % 2 === 0 ? c.notes[(s >> 1) % 4] + 12 : null),
  up16: (c, s) => c.notes[s % 4] + 12,
  updown: (c, s) => c.notes[[0, 1, 2, 3, 2, 1, 2, 1][(s >> 1) % 8]] + 12 * (s % 2 ? 1 : 0),
  sparse: (c, s) => ({ 0: c.notes[0] + 12, 3: c.notes[2] + 12, 6: c.notes[1] + 24, 10: c.notes[3] + 12, 13: c.notes[2] + 24 })[s] ?? null,
  gate: (c, s) => (s % 4 !== 3 ? c.notes[(s % 4)] + 12 : null),
  off: () => null,
};

const rng = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const RHYTHM = {
  sparse: ['x.......x.......', 'x.....x.x.......', 'x...x...x.......', 'x.......x...x...', 'x...........x...', 'x.x.....x.......'],
  mid: ['x.x.x...x.x.x...', 'x..x..x.x..x..x.', 'x.x...x.x.x.....', 'x...x.x.x...x.x.', 'x.x.x.x.x...x...', 'x..x.x..x.x...x.'],
  busy: ['xxx.x.xxx.x.x.x.', 'x.xxx.x.x.xxx.x.', 'x.x.xxx.x.x.xxx.', 'xx.xx.xxx.xx.x..', 'x.x.x.x.x.x.xxxx'],
};
// A melody the same on every load: bars share a phrase (A A B A style), each bar lands on a chord tone at its strong steps and walks the scale between
function genMelody({ seed, scale, key, center, density = 'mid', range = 5, chords, phrases = [0, 1, 0, 2, 0, 1, 0, 3] }) {
  const sc = SCALES[scale];
  const n = sc.length;
  const noteOf = (deg) => key + sc[((deg % n) + n) % n] + 12 * Math.floor(deg / n) + center;
  const rhythms = RHYTHM[density];
  const bars = [];
  let deg = Math.round(n / 2);
  chords.forEach((cd, bar) => {
    const r = rng(seed * 101 + phrases[bar] * 7919);
    const pat = rhythms[Math.floor(r() * rhythms.length)];
    const ev = new Array(16).fill(null);
    const onsets = [];
    for (let s = 0; s < 16; s++) if (pat[s] === 'x') onsets.push(s);
    const tones = (Array.isArray(cd) ? cd[0] : cd).notes.map((m) => m % 12);
    onsets.forEach((s, k) => {
      const next = onsets[k + 1] ?? 16;
      let d = deg;
      if (s % 8 === 0 && r() < 0.75) {
        // snap to the nearest scale degree that is a chord tone
        let best = d;
        let bestDist = 99;
        for (let c = d - 3; c <= d + 3; c++) {
          const pc = ((noteOf(c) % 12) + 12) % 12;
          if (tones.includes(pc) && Math.abs(c - d) < bestDist) { best = c; bestDist = Math.abs(c - d); }
        }
        d = best;
      } else {
        const steps = [-2, -1, -1, 0, 1, 1, 2, r() < 0.2 ? 3 : -3];
        d += steps[Math.floor(r() * steps.length)];
      }
      d = Math.max(Math.round(n / 2) - range, Math.min(Math.round(n / 2) + range, d));
      ev[s] = { m: noteOf(d), len: Math.min(8, next - s) };
      deg = d;
    });
    if (bar === chords.length - 1) {
      // the last bar settles: its first note is the key, held
      ev.fill(null);
      ev[0] = { m: noteOf(0 + n), len: 6 };
      ev[8] = { m: noteOf(2 + (n > 5 ? 0 : 0)), len: 6 };
    }
    bars.push(ev);
  });
  return bars;
}

// Two tunes for one loop: the engine reads def.melody[bar][step] with no repeat count, but it calls def.bass first on every step and passes the repeat,
// so the melody bars are getters that read the repeat the bass call has just noted (tune A on even repeats, tune B on odd ones)
function twoTunes(melodyA, melodyB) {
  const cur = { loop: 0 };
  const melody = melodyA.map((barA, b) => {
    const arr = new Array(16);
    for (let k = 0; k < 16; k++) Object.defineProperty(arr, k, { get: () => (cur.loop % 2 ? melodyB : melodyA)[b][k], enumerable: true });
    return arr;
  });
  const withLoop = (fn) => (c, nc, st, bar, loop) => { cur.loop = loop | 0; return fn ? fn(c, nc, st, bar, loop) : undefined; };
  return { melody, withLoop };
}

// A second tune for a loop the feel lane wrote: the same rhythm and the same chords, a different contour. On each strong beat it takes the chord tone nearest
// a shifted target; between them it steps through the notes the first tune uses (so the tune stays in the loop's own scale); the last bar is kept, so the
// tune still settles at home. Fixed by the loop's name: the same notes every time.
const SHIFTS = [4, -3, 2, -5, 7, -2, 3, -4];
function secondTune(name, def) {
  const bars = Array.from(def.melody, (b) => Array.from(b));
  const all = bars.flat().filter(Boolean);
  if (all.length < 6 || !bars.every((b) => b.length === 16)) return null;
  const pcs = new Set(all.map((e) => e.m % 12));
  const lo = Math.min(...all.map((e) => e.m));
  const hi = Math.max(...all.map((e) => e.m));
  const pool = [];
  for (let m = lo; m <= hi; m++) if (pcs.has(m % 12)) pool.push(m);
  if (pool.length < 4) return null;
  let seed = 7;
  for (const c of name) seed = (seed * 31 + c.charCodeAt(0)) >>> 0;
  const r = rng(seed);
  const near = (target, ok = () => true) => {
    let best = -1;
    for (let i = 0; i < pool.length; i++) if (ok(pool[i]) && (best < 0 || Math.abs(pool[i] - target) < Math.abs(pool[best] - target))) best = i;
    return best;
  };
  const chordAt = (bar, st) => { const c = def.chords[bar]; return Array.isArray(c) ? c[st < 8 ? 0 : 1] : c; };
  let idx = near(all[0].m);
  return bars.map((bar, b) => {
    if (b === bars.length - 1) return bar.map((e) => (e ? { ...e } : null));
    const out = new Array(16).fill(null);
    for (let st = 0; st < 16; st++) {
      const e = bar[st];
      if (!e) continue;
      let i;
      if (st % 4 === 0) {
        const tones = (chordAt(b, st)?.notes || []).map((m) => m % 12);
        i = near(e.m + SHIFTS[(b * 2 + (st >> 2)) % SHIFTS.length], (m) => tones.includes(m % 12));
        if (i < 0) i = near(e.m + SHIFTS[(b * 2 + (st >> 2)) % SHIFTS.length]);
      } else {
        i = Math.max(0, Math.min(pool.length - 1, idx + [-2, -1, 1, 2][Math.floor(r() * 4)]));
      }
      idx = i;
      out[st] = { m: pool[i], len: e.len };
    }
    return out;
  });
}

export function build(o) {
  const chords = o.prog.map((p) => (Array.isArray(p[0]) ? p.map((c) => ch(c[0], c[1], o.bassOct ?? 2, o.voiceBase ?? 60)) : ch(p[0], p[1], o.bassOct ?? 2, o.voiceBase ?? 60)));
  const gen = (seed) => genMelody({ seed, scale: o.scale, key: o.key, center: o.center ?? 72, density: o.density ?? 'mid', range: o.range ?? 5, chords, phrases: o.phrases });
  const silent = chords.map(() => new Array(16).fill(null));
  const melodyA = o.melody === false ? silent : gen(o.seed);
  // a second tune over the same chords: the loop plays tune A, then tune B on its next time round, so it takes 16 bars to repeat instead of 8
  const melodyB = o.melody === false ? silent : gen((o.seed ?? 1) + 5000);
  const { melody, withLoop } = twoTunes(melodyA, melodyB);
  const bassFn = o.bass ? BASS[o.bass] : () => undefined;
  const extra = o.extra;
  const arp = o.arpInst ? null : o.arp ? ARP[o.arp] : null;
  const arpInst = o.arpInst;
  const arpFn = o.arpInst && o.arp ? ARP[o.arp] : null;
  return {
    title: o.title,
    gain: o.gain,
    bpm: o.bpm,
    swing: o.swing ?? 0,
    bars: 8,
    pump: o.pump,
    chords,
    drums: o.drums,
    conga: o.conga,
    bass: withLoop(bassFn),
    bassInst: o.bassInst ?? 'bass',
    comp: o.comp,
    pad: !!o.pad,
    arp,
    leadInst: o.leadInst ?? 'lead',
    melody,
    melodyB, // for the checks in tools/: the tune the second time round
    extra(inst, t, s, bar, loop, chord) {
      if (arpFn) {
        const n = arpFn(chord, s);
        if (n != null) A.INST[arpInst](t, n, 0.2, 0.85, inst.pump);
      }
      extra?.(inst, t, s, bar, loop, chord);
    },
  };
}
const sd = (inst) => 60 / inst.def.bpm / 4;
const hash = (a, b) => ((a * 73856093) ^ (b * 19349663)) >>> 0;

// ---------------------------------------------------------------------------------------------
// the loops
// ---------------------------------------------------------------------------------------------
function newTracks() {
  const I = A.INST;
  const D = { ...A.DRUM, ...NEW_DRUM };
  const hitD = (name, t, v, inst, hi) => D[name](t, v, inst.bus, hi);
  return {
    // ----- the nine slot worlds -----
    vegas: build({
      title: 'Neon Lights Swing', gain: 0.8, bpm: 140, swing: 0.3, seed: 11, scale: 'maj', key: 5, center: 72, density: 'mid',
      prog: [[5, 'maj6'], [2, 'dom'], [[7, 'min'], [0, 'dom']], [5, 'maj'], [[9, 'min'], [2, 'dom']], [[7, 'min'], [0, 'dom']], [[5, 'maj'], [2, 'dom']], [[7, 'min'], [0, 'dom']]],
      bass: 'walk', bassInst: 'upright', leadInst: 'vibes',
      comp: { inst: 'brass', pat: 'X.....x...X.....', vel: 0.45, up: 0 },
      drums: { kick: 'g...g...g...g...', snare: '....g.......g...', hat: 'x...x.x.x...x.x.' },
      extra(inst, t, s, bar) { if (s === 0 && bar % 4 === 0) hitD('ride', t, 0.8, inst); },
    }),
    neon: build({
      title: 'Midnight Highway', gain: 0.58, bpm: 108, swing: 0, seed: 23, scale: 'pmin', key: 9, center: 72, density: 'mid', range: 4, pump: 0.75,
      prog: [[9, 'min'], [5, 'maj'], [0, 'maj'], [7, 'maj'], [9, 'min'], [5, 'maj'], [2, 'min'], [4, 'dom']],
      bass: 'eighths', bassInst: 'bass', pad: true, arp: 'up8', leadInst: 'supersaw',
      drums: { kick: 'x...x...x...x...', snare: '....X.......X...', hat: 'x.x.x.x.x.x.x.x.', ohat: '..o...o...o...o.' },
    }),
    royal: build({
      title: 'Palace Gavotte', gain: 0.8, bpm: 92, swing: 0, seed: 37, scale: 'harm', key: 2, center: 74, density: 'mid', range: 5,
      prog: [[2, 'min'], [7, 'min'], [9, 'dom'], [2, 'min'], [10, 'maj'], [7, 'min'], [9, 'dom'], [2, 'mtri']],
      bass: 'root4', bassInst: 'upright', pad: true, arpInst: 'harpsi', arp: 'updown', leadInst: 'flute',
      drums: { kick: 'x.......x.......', shaker: 'g...g...g...g...' },
      extra(inst, t, s, bar) { if (s === 0 && bar % 4 === 0) hitD('timp', t, 0.7, inst); },
    }),
    saloon: build({
      title: 'Dusty Piano Rag', gain: 0.8, bpm: 126, swing: 0.1, seed: 43, scale: 'maj', key: 0, center: 72, density: 'busy', range: 5,
      prog: [[0, 'maj'], [9, 'dom'], [2, 'dom'], [7, 'dom'], [0, 'maj'], [5, 'maj'], [[0, 'maj'], [7, 'dom']], [0, 'maj6']],
      bass: 'stride', bassInst: 'tuba', leadInst: 'honky',
      comp: { inst: 'honky', pat: '....x.......x...', vel: 0.5, up: -12 },
      drums: { kick: 'x.......x.......', snare: '....g.......g...', hat: 'g.g.g.g.g.g.g.g.' },
    }),
    cosmos: build({
      title: 'Orbit', gain: 0.43, bpm: 84, swing: 0, seed: 51, scale: 'lyd', key: 2, center: 76, density: 'sparse', range: 6,
      prog: [[2, 'maj'], [11, 'min'], [7, 'maj'], [9, 'maj'], [2, 'add9'], [4, 'sus'], [7, 'maj'], [9, 'sus']],
      bass: 'pedal', bassInst: 'sub', pad: true, arpInst: 'glock', arp: 'sparse', leadInst: 'vibes',
      drums: { kick: 'x.......x.......', shaker: 'g.g.g.g.g.g.g.g.' },
      extra(inst, t, s, bar) { if (bar === 7 && s === 0) noise(t, sd(inst) * 16, inst.bus, { type: 'bandpass', freq: 300, sweep: 6000, q: 0.8, gain: 0.08, a: 1.5, rev: 0.4 }); },
    }),
    deepsea: build({
      title: 'Blue Hole', gain: 0.49, bpm: 90, swing: 0.05, seed: 59, scale: 'dor', key: 9, center: 76, density: 'sparse', range: 5,
      prog: [[9, 'min'], [9, 'min'], [2, 'dom'], [2, 'dom'], [4, 'min'], [4, 'min'], [7, 'maj'], [9, 'min']],
      bass: 'dub', bassInst: 'sub', pad: true, arpInst: 'marimba', arp: 'sparse', leadInst: 'bubble',
      comp: { inst: 'epiano', pat: '..x...x...x...x.', vel: 0.4, up: 0 },
      drums: { kick: 'x.......x.....x.', snare: '........x.......', hat: 'x.x.x.x.x.x.x.x.' },
    }),
    emerald: build({
      title: 'Clover Reel', gain: 1.2, bpm: 146, swing: 0, seed: 67, scale: 'mix', key: 2, center: 74, density: 'busy', range: 5,
      prog: [[2, 'maj'], [0, 'maj'], [7, 'maj'], [2, 'maj'], [2, 'maj'], [0, 'maj'], [7, 'maj'], [[2, 'maj'], [9, 'dom']]],
      bass: 'reel', bassInst: 'upright', leadInst: 'fiddle',
      comp: { inst: 'pizz', pat: '..x...x...x...x.', vel: 0.55, up: 0 },
      drums: { kick: 'x.......x.......', hat: 'x.x.x.x.x.x.x.x.' },
      extra(inst, t, s) { if ([0, 3, 6, 8, 11, 14].includes(s)) hitD('tom', t, s === 0 ? 0.6 : 0.38, inst, s % 3 === 0 ? 1 : 0); },
    }),
    blossom: build({
      title: 'Petal Rain', gain: 0.41, bpm: 92, swing: 0, seed: 71, scale: 'hira', key: 2, center: 74, density: 'sparse', range: 4,
      prog: [[2, 'min'], [10, 'maj'], [5, 'maj'], [9, 'sus'], [2, 'min'], [10, 'maj'], [7, 'min'], [9, 'sus']],
      bass: 'pedal', bassInst: 'sub', pad: true, arpInst: 'koto', arp: 'sparse', leadInst: 'flute',
      drums: { kick: 'x.......x.......', shaker: 'g...g...g...g...' },
      extra(inst, t, s, bar) {
        if (s === 0 && bar % 2 === 0) hitD('timp', t, 0.55, inst);
        if (s === 8 && bar % 2 === 1) hitD('clave', t, 0.6, inst);
      },
    }),
    forge: build({
      title: 'Magma Works', gain: 0.8, bpm: 100, swing: 0, seed: 79, scale: 'phr', key: 4, center: 64, density: 'sparse', range: 4,
      prog: [[4, 'pow'], [4, 'pow'], [5, 'maj'], [4, 'pow'], [4, 'pow'], [7, 'maj'], [5, 'maj'], [[4, 'pow'], [3, 'maj']]],
      bass: 'heavy', bassInst: 'bass', leadInst: 'brass',
      comp: { inst: 'brass', pat: 'X.......x.......', vel: 0.6, up: -12 },
      drums: { kick: 'x..x..x...x.x...', snare: '........X.......', ohat: '..............o.' },
      extra(inst, t, s, bar) {
        if ((s === 4 || s === 12) && bar % 2 === 0) hitD('anvil', t, 0.45, inst);
        if (bar === 7 && s >= 12) hitD('tom', t, 0.4 + (s - 12) * 0.12, inst, s % 2);
      },
    }),
    // ----- the puzzle and logic rooms: four quiet loops for the games that think more than they spin -----
    thinkcap: build({
      title: 'Thinking Cap', gain: 1.07, bpm: 112, swing: 0.12, seed: 101, scale: 'maj', key: 0, center: 74, density: 'mid', range: 4,
      prog: [[0, 'maj6'], [9, 'min'], [5, 'maj'], [7, 'dom'], [0, 'maj6'], [4, 'min'], [5, 'maj'], [[7, 'dom'], [0, 'maj']]],
      bass: 'walk', bassInst: 'upright', leadInst: 'marimba', arpInst: 'pizz', arp: 'gate',
      comp: { inst: 'epiano', pat: '..x.....x.......', vel: 0.4, up: 0 },
      drums: { kick: 'x.......x.......', rim: '....x.......x...', shaker: 'g.g.g.g.g.g.g.g.' },
    }),
    clockwork: build({
      title: 'Clockwork', gain: 1.22, bpm: 124, swing: 0, seed: 107, scale: 'dor', key: 2, center: 76, density: 'mid', range: 4,
      prog: [[2, 'min'], [2, 'min'], [7, 'maj'], [7, 'maj'], [0, 'maj'], [0, 'maj'], [9, 'dom'], [[9, 'dom'], [2, 'min']]],
      bass: 'octaves', bassInst: 'pluck', leadInst: 'glock', arpInst: 'bell', arp: 'up8',
      drums: { kick: 'x.......x.......', clave: 'x..x..x...x.x...', hat: 'x.x.x.x.x.x.x.x.' },
      extra(inst, t, s) { if (s % 4 === 2) hitD('cowbell', t, 0.16, inst); },
    }),
    quiettiles: build({
      title: 'Quiet Tiles', gain: 0.42, bpm: 84, swing: 0, seed: 113, scale: 'lyd', key: 7, center: 76, density: 'sparse', range: 4,
      prog: [[7, 'maj'], [2, 'dom'], [4, 'min9'], [0, 'maj'], [7, 'maj'], [2, 'dom'], [9, 'min9'], [[0, 'maj'], [2, 'dom']]],
      bass: 'pedal', bassInst: 'sub', pad: true, leadInst: 'vibes', arpInst: 'glock', arp: 'sparse',
      drums: { brush: 'x...x...x...x...' },
    }),
    braingym: build({
      title: 'Brain Gym', gain: 0.57, bpm: 128, swing: 0.08, seed: 127, scale: 'mix', key: 5, center: 72, density: 'busy', range: 5,
      prog: [[5, 'dom'], [5, 'dom'], [10, 'maj'], [5, 'dom'], [5, 'dom'], [0, 'dom'], [10, 'maj'], [[5, 'dom'], [0, 'dom']]],
      bass: 'drive', bassInst: 'bass', leadInst: 'steel',
      comp: { inst: 'stab', pat: '..x...x...x...x.', vel: 0.32, up: 0 },
      drums: { kick: 'x...x...x...x...', snare: '....x.......x...', hat: '..x...x...x...x.' },
    }),
    // ----- the modes -----
    jackpot: build({
      title: 'Jackpot Parade', gain: 0.8, bpm: 152, swing: 0.04, seed: 31, scale: 'maj', key: 0, center: 76, density: 'busy', range: 6, pump: 0.8,
      prog: [[0, 'maj'], [7, 'maj'], [9, 'min'], [5, 'maj'], [0, 'maj'], [7, 'maj'], [5, 'maj'], [7, 'dom']],
      bass: 'octaves', bassInst: 'bass', leadInst: 'lead',
      comp: { inst: 'brass', pat: 'X...x...X...x...', vel: 0.55, up: 0 },
      drums: { kick: 'x...x...x...x...', snare: '....X.......X...', clap: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.', ohat: '..o...o...o...o.' },
      extra(inst, t, s, bar, loop, chord) {
        if (s % 4 === 0) I.bell(t, chord.notes[(s >> 2) % 4] + 24, 0.3, 0.45, inst.pump);
        if (s === 0) { D.crash(t, 0.35, inst.bus); hitD('timp', t, 0.6, inst); }
      },
    }),
    bigwin: build({
      title: 'Big Win Party', gain: 0.8, bpm: 126, swing: 0.06, seed: 83, scale: 'maj', key: 7, center: 74, density: 'mid', range: 5, pump: 0.8,
      prog: [[7, 'maj'], [4, 'min'], [0, 'maj'], [2, 'dom'], [7, 'maj'], [4, 'min'], [0, 'maj'], [2, 'dom']],
      bass: 'disco', bassInst: 'bass', leadInst: 'lead',
      comp: { inst: 'brass', pat: 'x.....x.x.....x.', vel: 0.5, up: 0 },
      drums: { kick: 'x...x...x...x...', clap: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.', ohat: '..o...o...o...o.', shaker: 'gggggggggggggggg' },
      extra(inst, t, s) { if (s % 8 === 4) hitD('cowbell', t, 0.55, inst); },
    }),
    hotstreak: build({
      title: 'On Fire', gain: 0.57, bpm: 134, swing: 0, seed: 89, scale: 'pmin', key: 4, center: 76, density: 'busy', range: 4, pump: 0.75,
      prog: [[4, 'min'], [0, 'maj'], [7, 'maj'], [2, 'dom'], [4, 'min'], [0, 'maj'], [9, 'min'], [[2, 'dom'], [11, 'dom']]],
      bass: 'drive', bassInst: 'bass', arp: 'up16', leadInst: 'lead',
      drums: { kick: 'x...x...x...x...', snare: '....X.......X...', hat: 'x.x.x.x.x.x.x.x.', shaker: 'gggggggggggggggg' },
    }),
    lowkey: build({
      title: 'Late Night', gain: 1.0, bpm: 74, swing: 0.2, seed: 97, scale: 'pmaj', key: 5, center: 76, density: 'sparse', range: 4,
      prog: [[5, 'maj'], [4, 'min'], [2, 'min'], [7, 'dom'], [5, 'maj'], [10, 'maj'], [[2, 'min'], [7, 'dom']], [0, 'maj6']],
      bass: 'sync', bassInst: 'upright', leadInst: 'vibes',
      comp: { inst: 'epiano', pat: 'X.......x.......', vel: 0.5, up: 0 },
      drums: { kick: 'x.......x.x.....', snare: '....g.......g...', hat: 'g.g.g.g.g.g.g.g.' },
    }),
    highroller: build({
      title: 'High Stakes', gain: 1.1, bpm: 88, swing: 0.22, seed: 101, scale: 'harm', key: 0, center: 72, density: 'sparse', range: 5,
      prog: [[0, 'min'], [5, 'min'], [[2, 'dim'], [7, 'dom']], [0, 'min'], [8, 'maj'], [5, 'min'], [[2, 'dim'], [7, 'dom']], [0, 'min']],
      bass: 'walk', bassInst: 'upright', leadInst: 'vibes',
      comp: { inst: 'brass', pat: 'X.....x.........', vel: 0.35, up: 0 },
      drums: { kick: 'g.......g.......', snare: '....g.......g...', hat: 'x...x.x.x...x.x.' },
    }),
    suspense: build({
      title: 'The Wire', gain: 0.44, bpm: 100, swing: 0, seed: 107, scale: 'harm', key: 0, center: 60, density: 'sparse', range: 3,
      prog: [[0, 'min'], [0, 'min'], [1, 'maj'], [1, 'maj'], [6, 'dim'], [6, 'dim'], [7, 'dom'], [7, 'dom']],
      bass: 'pedal', bassInst: 'sub', pad: true, leadInst: 'pizz',
      drums: { kick: 'x.x.............' },
      extra(inst, t, s, bar) { if (bar === 7 && s === 0) noise(t, sd(inst) * 16, inst.bus, { type: 'bandpass', freq: 200, sweep: 5000, q: 1, gain: 0.1, a: 2.5, rev: 0.3 }); },
    }),
    bonusrush: build({
      title: 'Free Spins Frenzy', gain: 0.8, bpm: 142, swing: 0, seed: 113, scale: 'maj', key: 9, center: 76, density: 'busy', range: 5, pump: 0.8,
      prog: [[9, 'maj'], [4, 'maj'], [6, 'min'], [2, 'maj'], [9, 'maj'], [4, 'maj'], [2, 'maj'], [4, 'dom']],
      bass: 'octaves', bassInst: 'bass', arp: 'up16', leadInst: 'marimba',
      comp: { inst: 'brass', pat: 'X.x.X.x.X.x.X.x.', vel: 0.45, up: 0 },
      drums: { kick: 'x...x...x...x...', snare: '....X.......X...', clap: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.', ohat: '..o...o...o...o.' },
    }),
  };
}

// ---------------------------------------------------------------------------------------------
// the effects
// ---------------------------------------------------------------------------------------------
const PENT = [72, 74, 76, 79, 81, 84, 86, 88];
const inst = (name, t, m, dur = 0.3, v = 0.8) => A.INST[name](t, m, dur, v, fxb());
const run = (name, t, notes, gap, dur = 0.3, v = 0.8) => notes.forEach((m, i) => inst(name, t + i * gap, m, dur, v));
const hit = (name, t, v = 0.8, hi = 0) => A.DRUM[name](t, v, fxb(), hi);
const SFX_EXTRA = {
  // ----- modes and big moments
  jackpot(t, tier = 0) {
    const b = fxb();
    const bell = (at, m, v) => A.ding(at, m, v);
    if (tier >= 2) {
      // grand: a rising siren and a timpani roll, then the whole band, a low boom and a cascade of bells
      tone(t, 0.55, b, { type: 'sawtooth', f: 300, slide: 1500, gain: 0.06, a: 0.05, d: 0.4, s: 0.5, r: 0.1, lp: 2400, rev: 0.3 });
      for (let i = 0; i < 9; i++) tone(t + i * 0.055, 0.1, b, { f: 110, slide: 80, gain: 0.1 + i * 0.028, d: 0.08, s: 0.001, r: 0.05 });
      const at = t + 0.5;
      [60, 64, 67, 72, 76].forEach((m) => inst('brass', at, m, 1.0, 1));
      for (let i = 0; i < 14; i++) bell(at + i * 0.045, PENT[i % 8] + 12 + (i > 7 ? 12 : 0), 0.6);
      tone(at, 0.1, b, { f: 80, slide: 40, gain: 0.4, a: 0.002, d: 0.8, s: 0.001, r: 0.1 });
      A.splash(at, 0.9);
    } else if (tier === 1) {
      // major: a timpani roll into a brass run and a held chord
      for (let i = 0; i < 6; i++) tone(t + i * 0.05, 0.1, b, { f: 110, slide: 80, gain: 0.1 + i * 0.024, d: 0.08, s: 0.001, r: 0.05 });
      run('brass', t + 0.3, [60, 64, 67, 72, 76, 79], 0.07, 0.15, 0.9);
      [60, 64, 67, 72].forEach((m) => inst('brass', t + 0.75, m + 12, 0.85, 1));
      bell(t + 0.75, 100, 0.8);
      A.splash(t + 0.75, 0.7);
    } else {
      // mini: an ascending bell arpeggio and a shimmer of coins
      [72, 76, 79, 84, 88, 91].forEach((m, i) => bell(t + i * 0.075, m, 0.8));
      for (let i = 0; i < 7; i++) tone(t + 0.45 + i * 0.05, 0.1, b, { f: 1760 + (i % 3) * 330, gain: 0.07, d: 0.08, s: 0.001, r: 0.12, rev: 0.3 });
    }
  },
  megawin(t) {
    const b = fxb();
    noise(t, 0.6, b, { type: 'bandpass', freq: 300, sweep: 6000, q: 1.1, gain: 0.18, a: 0.4, rev: 0.3 });
    [55, 62, 67, 71, 74].forEach((m) => inst('brass', t + 0.55, m, 0.95, 1));
    [91, 95, 98, 103].forEach((m, i) => A.ding(t + 0.55 + i * 0.09, m, 0.7));
    A.splash(t + 0.55, 0.75);
    hit('timp', t + 0.55, 0.8);
  },
  streakup(t) {
    noise(t, 0.5, fxb(), { type: 'bandpass', freq: 500, sweep: 4500, q: 1.2, gain: 0.14, a: 0.3, rev: 0.2 });
    run('stab', t + 0.3, [64, 67, 71, 76], 0.07, 0.2, 0.9);
    inst('bell', t + 0.6, 95, 0.5, 0.7);
  },
  streakend(t) {
    run('pizz', t, [67, 60], 0.12, 0.2, 0.9);
    tone(t + 0.1, 0.4, fxb(), { type: 'triangle', f: 98, slide: 70, gain: 0.2, d: 0.35, s: 0.001, r: 0.1 });
  },
  highrollin(t) {
    const b = fxb();
    hit('timp', t, 0.55);
    tone(t + 0.12, 0.08, b, { type: 'square', f: 300, slide: 220, gain: 0.1, d: 0.06, s: 0.001, r: 0.03, lp: 2000 });
    tone(t + 0.3, 0.08, b, { type: 'square', f: 420, slide: 300, gain: 0.1, d: 0.06, s: 0.001, r: 0.03, lp: 2000 });
    [48, 55, 60].forEach((m) => inst('brass', t + 0.5, m, 0.9, 0.55));
  },
  lowkeyin(t) {
    run('vibes', t, [76, 72, 69], 0.22, 0.6, 0.7);
    inst('pad', t, 57, 1.4, 0.8);
  },
  sting(t) {
    const b = fxb();
    [55, 58, 61].forEach((m) => tone(t, 0.9, b, { type: 'sawtooth', f: mtof(m), gain: 0.055, a: 0.01, d: 0.5, s: 0.15, r: 0.3, lp: 1400, rev: 0.4 }));
    hit('timp', t, 0.55);
    noise(t, 0.6, b, { type: 'lowpass', freq: 800, gain: 0.08, rev: 0.4 });
  },
  levelup(t) {
    run('bell', t, [72, 76, 79, 84, 88], 0.08, 0.3, 0.8);
    inst('brass', t + 0.45, 79, 0.6, 0.8);
    inst('brass', t + 0.45, 84, 0.6, 0.8);
    hit('crash', t + 0.45, 0.4);
  },
  drumroll(t, ms = 1200) {
    const b = fxb();
    const total = Math.max(0.4, Math.min(1.5, ms / 1000));
    const n = Math.floor(total * 22);
    for (let i = 0; i < n; i++) noise(t + (i / n) * total, 0.05, b, { type: 'bandpass', freq: 1900, q: 0.8, gain: 0.08 + (i / n) * 0.2, a: 0.001 });
  },
  riser(t, ms = 1500) {
    const b = fxb();
    const d = Math.max(0.4, Math.min(1.4, ms / 1000));
    noise(t, d, b, { type: 'bandpass', freq: 300, sweep: 7000, q: 1, gain: 0.2, a: d * 0.7, rev: 0.25 });
    tone(t, d, b, { type: 'sawtooth', f: 150, slide: 900, gain: 0.05, a: d * 0.6, d: d * 0.3, s: 0.5, r: 0.05, lp: 2000 });
  },
  impact(t) {
    const b = fxb();
    tone(t, 0.6, b, { f: 62, slide: 34, gain: 0.5, a: 0.001, d: 0.5, s: 0.001, r: 0.1 });
    noise(t, 0.5, b, { type: 'lowpass', freq: 1800, gain: 0.13, rev: 0.3 });
    hit('crash', t, 0.25);
  },
  whoosh(t) {
    noise(t, 0.35, fxb(), { type: 'bandpass', freq: 500, sweep: 3200, q: 0.9, gain: 0.16, a: 0.15, rev: 0.15 });
  },
  sparkle(t) {
    [0, 3, 1, 5, 2, 7, 4, 6].forEach((k, i) => inst('glock', t + i * 0.045, PENT[k] + 12, 0.2, 0.7));
  },
  cheer(t) {
    const b = fxb();
    noise(t, 1.5, b, { type: 'bandpass', freq: 1300, q: 0.6, gain: 0.12, a: 0.5, rev: 0.3 });
    noise(t, 1.5, b, { type: 'bandpass', freq: 2600, q: 0.7, gain: 0.07, a: 0.7, rev: 0.2 });
    for (let i = 0; i < 6; i++) hit('clap', t + 0.5 + i * 0.13, 0.35);
  },
  siren(t, ms = 1200) {
    const b = fxb();
    const n = Math.max(2, Math.min(4, Math.round(ms / 400)));
    for (let i = 0; i < n; i++) tone(t + i * 0.4, 0.4, b, { type: 'square', f: i % 2 ? 900 : 600, slide: i % 2 ? 600 : 900, gain: 0.05, a: 0.02, d: 0.3, s: 0.5, r: 0.05, lp: 2400 });
  },
  countup(t, n = 8) {
    const k = Math.max(3, Math.min(16, n | 0));
    for (let i = 0; i < k; i++) tone(t + i * 0.045, 0.04, fxb(), { f: 700 + i * 55, gain: 0.09, d: 0.035, s: 0.001, r: 0.02 });
  },
  reveal(t) {
    noise(t, 0.3, fxb(), { type: 'bandpass', freq: 600, sweep: 3600, q: 0.9, gain: 0.14, a: 0.12 });
    [72, 76, 79].forEach((m) => inst('bell', t + 0.28, m + 12, 0.4, 0.7));
  },
  freespin(t) {
    const b = fxb();
    noise(t, 0.7, b, { type: 'bandpass', freq: 400, sweep: 5500, q: 1.1, gain: 0.18, a: 0.45, rev: 0.3 });
    run('brass', t + 0.65, [67, 72, 76, 79], 0.06, 0.4, 0.9);
    inst('bell', t + 0.65, 103, 0.9, 0.8);
    hit('crash', t + 0.65, 0.6);
  },
  tally(t) {
    run('bell', t, [91, 88, 84, 79], 0.1, 0.3, 0.7);
    for (let i = 0; i < 9; i++) tone(t + 0.5 + i * 0.06, 0.1, fxb(), { f: 1568 + (i % 3) * 260, gain: 0.07, d: 0.08, s: 0.001, r: 0.12, rev: 0.3 });
  },
  scatter(t, i = 0) {
    const k = Math.max(0, Math.min(6, i | 0));
    inst('glock', t, PENT[k] + 12, 0.3, 0.9);
    inst('glock', t + 0.06, PENT[k] + 24, 0.3, 0.6);
    noise(t, 0.2, fxb(), { freq: 7000, gain: 0.06, rev: 0.4 });
  },
  wildland(t) {
    const b = fxb();
    tone(t, 0.2, b, { f: 150, slide: 60, gain: 0.5, d: 0.15, s: 0.001, r: 0.05 });
    run('glock', t + 0.05, [84, 88, 91, 96], 0.05, 0.2, 0.7);
  },
  multup(t, i = 0) {
    const k = Math.max(0, Math.min(7, i | 0));
    inst('marimba', t, PENT[k] - 12, 0.3, 0.9);
    inst('bell', t + 0.04, PENT[k] + 12, 0.3, 0.6);
  },

  // ----- dice, cards, chips and the other games' own sounds
  dicecup(t) {
    const b = fxb();
    for (let i = 0; i < 9; i++) noise(t + i * 0.05 + (i % 2) * 0.01, 0.04, b, { type: 'bandpass', freq: 2200 + ((i * 370) % 1800), q: 1.6, gain: 0.15, a: 0.001 });
    noise(t + 0.5, 0.12, b, { type: 'bandpass', freq: 700, sweep: 2500, q: 0.8, gain: 0.1 });
    for (let i = 0; i < 6; i++) {
      const at = t + 0.62 + i * (0.05 + i * 0.012);
      tone(at, 0.05, b, { f: 760 + ((i * 130) % 400), slide: 300, gain: 0.12 - i * 0.012, d: 0.04, s: 0.001, r: 0.02 });
      noise(at, 0.03, b, { type: 'bandpass', freq: 2600, q: 1.2, gain: 0.1 - i * 0.01 });
    }
  },
  dicepoint(t) {
    inst('bell', t, 84, 0.3, 0.8);
    inst('bell', t + 0.13, 91, 0.4, 0.8);
  },
  natural(t) {
    run('stab', t, [60, 64, 67], 0.0, 0.2, 0.9);
    run('bell', t + 0.1, [84, 88, 91, 96], 0.06, 0.3, 0.7);
    for (let i = 0; i < 4; i++) tone(t + 0.3 + i * 0.06, 0.1, fxb(), { f: 1760 + i * 200, gain: 0.07, d: 0.08, s: 0.001, r: 0.12, rev: 0.3 });
  },
  sevenout(t) {
    const b = fxb();
    tone(t, 0.7, b, { type: 'sawtooth', f: 330, slide: 110, gain: 0.09, a: 0.02, d: 0.5, s: 0.4, r: 0.1, lp: 900, rev: 0.2 });
    tone(t + 0.55, 0.3, b, { f: 90, slide: 45, gain: 0.4, d: 0.25, s: 0.001, r: 0.05 });
  },
  shuffle(t) {
    const b = fxb();
    for (let i = 0; i < 16; i++) noise(t + i * 0.028 + (i % 3) * 0.004, 0.03, b, { type: 'bandpass', freq: 2600 + (i % 4) * 500, q: 0.9, gain: 0.1 + (i < 8 ? i : 16 - i) * 0.012, a: 0.001 });
    noise(t + 0.5, 0.12, b, { type: 'bandpass', freq: 1200, sweep: 4200, q: 0.9, gain: 0.14 });
  },
  deal1(t) { noise(t, 0.08, fxb(), { type: 'bandpass', freq: 1000, sweep: 4200, q: 0.9, gain: 0.2 }); tone(t + 0.06, 0.03, fxb(), { f: 520, slide: 300, gain: 0.05, d: 0.03, s: 0.001, r: 0.01 }); },
  deal2(t) { noise(t, 0.07, fxb(), { type: 'bandpass', freq: 1400, sweep: 5200, q: 1.0, gain: 0.2 }); tone(t + 0.05, 0.03, fxb(), { f: 640, slide: 360, gain: 0.05, d: 0.03, s: 0.001, r: 0.01 }); },
  deal3(t) { noise(t, 0.1, fxb(), { type: 'bandpass', freq: 800, sweep: 3600, q: 0.8, gain: 0.2 }); tone(t + 0.07, 0.03, fxb(), { f: 460, slide: 260, gain: 0.05, d: 0.03, s: 0.001, r: 0.01 }); },
  blackjack(t) {
    run('stab', t, [64, 67, 72], 0.0, 0.25, 1);
    run('bell', t + 0.08, [91, 96, 100], 0.07, 0.4, 0.7);
    hit('crash', t + 0.1, 0.3);
  },
  push(t) {
    inst('vibes', t, 67, 0.4, 0.7);
    inst('vibes', t + 0.18, 67, 0.4, 0.6);
  },
  chip2(t) {
    noise(t, 0.04, fxb(), { freq: 3000, gain: 0.17 });
    tone(t, 0.05, fxb(), { f: 1500, slide: 800, gain: 0.1, d: 0.04, s: 0.001, r: 0.02 });
    tone(t + 0.04, 0.05, fxb(), { f: 2000, slide: 1000, gain: 0.07, d: 0.04, s: 0.001, r: 0.02 });
  },
  chip3(t) {
    noise(t, 0.05, fxb(), { freq: 4200, gain: 0.16 });
    tone(t, 0.05, fxb(), { f: 2100, slide: 1100, gain: 0.1, d: 0.04, s: 0.001, r: 0.02 });
    tone(t + 0.03, 0.05, fxb(), { f: 1700, slide: 900, gain: 0.06, d: 0.04, s: 0.001, r: 0.02 });
  },
  chipstack(t) {
    for (let i = 0; i < 4; i++) {
      noise(t + i * 0.05, 0.035, fxb(), { freq: 3200 + i * 300, gain: 0.14 });
      tone(t + i * 0.05, 0.05, fxb(), { f: 1400 + i * 220, slide: 800, gain: 0.08, d: 0.04, s: 0.001, r: 0.02 });
    }
  },
  chipslide(t) {
    noise(t, 0.2, fxb(), { type: 'lowpass', freq: 3500, sweep: 800, gain: 0.12, a: 0.03 });
  },
  cashout2(t) { run('bell', t, [84, 88, 91], 0.07, 0.3, 0.7); },
  cashout3(t) { inst('bell', t, 88, 0.4, 0.8); tone(t + 0.07, 0.3, fxb(), { f: 2093, gain: 0.12, d: 0.25, s: 0.001, r: 0.2, rev: 0.3 }); },
  cashout4(t) { run('marimba', t, [76, 83], 0.09, 0.3, 0.9); inst('glock', t + 0.18, 100, 0.3, 0.6); },
  peg(t, i = 0) {
    tone(t, 0.05, fxb(), { f: 880 + (Math.abs(i | 0) % 12) * 70, gain: 0.1, a: 0.001, d: 0.04, s: 0.001, r: 0.02 });
  },
  bucket(t, tier = 0) {
    const b = fxb();
    tone(t, 0.15, b, { f: 130, slide: 70, gain: 0.4, d: 0.12, s: 0.001, r: 0.05 });
    const k = Math.max(0, Math.min(3, tier | 0));
    run('bell', t + 0.04, [79, 84, 88, 91].slice(0, 1 + k), 0.07, 0.3, 0.7);
  },
  rocket(t, ms = 2000) {
    const b = fxb();
    const d = Math.max(0.5, Math.min(1.6, ms / 1000));
    noise(t, d, b, { type: 'lowpass', freq: 300, sweep: 2800, gain: 0.16, a: 0.3 });
    tone(t, d, b, { type: 'sawtooth', f: 90, slide: 700, gain: 0.05, a: 0.3, d: d * 0.6, s: 0.5, r: 0.1, lp: 1800 });
  },
  boom(t) {
    const b = fxb();
    tone(t, 0.9, b, { f: 80, slide: 30, gain: 0.34, a: 0.001, d: 0.7, s: 0.001, r: 0.15 });
    noise(t, 0.8, b, { type: 'lowpass', freq: 2400, gain: 0.14, rev: 0.35 });
  },
  gemget(t, i = 0) {
    const k = Math.max(0, Math.min(7, i | 0));
    inst('glock', t, PENT[k] + 12, 0.3, 0.9);
    inst('bell', t + 0.05, PENT[k] + 24, 0.3, 0.5);
  },
  mineboom(t) {
    SFX_EXTRA.boom(t);
    noise(t + 0.1, 0.4, fxb(), { freq: 5000, gain: 0.08 });
  },
  coinflip(t) {
    const b = fxb();
    for (let i = 0; i < 9; i++) tone(t + Math.pow(i / 9, 0.7) * 0.9, 0.05, b, { f: 2400 + (i % 2) * 300, gain: 0.07, d: 0.04, s: 0.001, r: 0.05, rev: 0.2 });
    tone(t + 1.0, 0.2, b, { f: 1568, gain: 0.12, d: 0.15, s: 0.001, r: 0.2, rev: 0.3 });
  },
  toggle(t) { tone(t, 0.04, fxb(), { type: 'triangle', f: 600, slide: 900, gain: 0.08, d: 0.03, s: 0.001, r: 0.01 }); },
  popup(t) { run('marimba', t, [72, 79], 0.06, 0.2, 0.7); },
  error(t) { tone(t, 0.18, fxb(), { type: 'square', f: 180, slide: 150, gain: 0.07, d: 0.14, s: 0.001, r: 0.04, lp: 1200 }); },
  unlock(t) { run('bell', t, [79, 84, 91], 0.09, 0.3, 0.8); inst('glock', t + 0.3, 103, 0.4, 0.7); },
};

// ---------------------------------------------------------------------------------------------
// the slot worlds' own sounds: spin, reel stop, win and loss, four for each of the nine worlds
// ---------------------------------------------------------------------------------------------
const whirr = (t, f0, f1, gain = 0.15, dur = 0.55) => noise(t, dur, fxb(), { type: 'bandpass', freq: f0, sweep: f1, q: 1.1, gain, a: dur * 0.4, rev: 0.12 });
const WORLDS = {
  vegas: {
    spin(t) { whirr(t, 400, 3000); for (let i = 0; i < 3; i++) hit('hat', t + 0.1 + i * 0.1, 0.6); },
    stop(t, i = 0) { inst('bell', t, PENT[(i | 0) % 5], 0.25, 0.8); tone(t, 0.1, fxb(), { f: 140, slide: 60, gain: 0.3, d: 0.08, s: 0.001, r: 0.04 }); },
    win(t, n = 1) { [72, 76, 79].forEach((m) => inst('brass', t, m, 0.35, 0.9)); run('vibes', t + 0.15, PENT.slice(0, 4 + Math.min(3, n | 0)), 0.07, 0.4, 0.8); },
    lose(t) { tone(t, 0.5, fxb(), { type: 'sawtooth', f: 247, slide: 165, gain: 0.07, a: 0.02, d: 0.35, s: 0.3, r: 0.1, lp: 900, rev: 0.15 }); },
  },
  neon: {
    spin(t) { tone(t, 0.6, fxb(), { type: 'sawtooth', f: 150, slide: 900, gain: 0.05, a: 0.3, d: 0.25, s: 0.4, r: 0.05, lp: 2400 }); whirr(t, 600, 4000, 0.08); },
    stop(t, i = 0) { inst('stab', t, PENT[(i | 0) % 5] - 12, 0.15, 0.9); },
    win(t, n = 1) { run('supersaw', t, [57, 60, 64, 69, 72, 76].slice(0, 4 + Math.min(2, n | 0)), 0.07, 0.25, 0.9); SFX_EXTRA.riser(t, 600); },
    lose(t) { tone(t, 0.6, fxb(), { type: 'sawtooth', f: 400, slide: 80, gain: 0.07, d: 0.5, s: 0.1, r: 0.1, lp: 1400 }); },
  },
  royal: {
    spin(t) { run('harpsi', t, [60, 62, 64, 65, 67, 69, 71, 72, 74], 0.045, 0.1, 0.8); },
    stop(t, i = 0) { inst('harpsi', t, PENT[(i | 0) % 5] - 12, 0.2, 0.9); },
    win(t, n = 1) { [62, 66, 69].forEach((m) => inst('strings', t, m, 0.9, 0.9)); run('harpsi', t, [74, 78, 81, 86, 90, 93].slice(0, 4 + Math.min(2, n | 0)), 0.06, 0.2, 0.9); inst('bell', t + 0.35, 98, 0.8, 0.6); },
    lose(t) { run('harpsi', t, [69, 62], 0.15, 0.2, 0.9); },
  },
  saloon: {
    spin(t) { run('honky', t, [60, 64, 67, 72, 67], 0.06, 0.15, 0.8); },
    stop(t, i = 0) { inst('honky', t, PENT[(i | 0) % 5] - 12, 0.2, 0.9); },
    win(t, n = 1) { run('honky', t, [72, 74, 76, 79, 76, 81, 84].slice(0, 5 + Math.min(2, n | 0)), 0.06, 0.2, 0.9); A.SFX.coins?.(t + 0.3, 20); },
    lose(t) { run('tuba', t, [48, 46, 43], 0.18, 0.3, 0.5); },
  },
  cosmos: {
    spin(t) { tone(t, 0.7, fxb(), { f: 300, slide: 1200, gain: 0.07, a: 0.3, d: 0.3, s: 0.4, r: 0.1, rev: 0.4, del: 0.3 }); whirr(t, 800, 5000, 0.07, 0.6); },
    stop(t, i = 0) { inst('glock', t, PENT[(i | 0) % 5], 0.3, 0.9); },
    win(t, n = 1) { run('glock', t, PENT.concat([91]).slice(0, 6 + Math.min(3, n | 0)), 0.065, 0.3, 0.9); inst('pad', t, 62, 1.2, 0.9); },
    lose(t) { tone(t, 0.7, fxb(), { f: 600, slide: 100, gain: 0.1, d: 0.6, s: 0.001, r: 0.1, rev: 0.4 }); },
  },
  deepsea: {
    spin(t) { for (let i = 0; i < 7; i++) inst('bubble', t + i * 0.07 + (i % 2) * 0.02, 62 + ((i * 5) % 14), 0.1, 0.8); },
    stop(t, i = 0) { inst('bubble', t, 60 + ((i | 0) % 5) * 3, 0.1, 1); },
    win(t, n = 1) { run('bubble', t, [60, 64, 67, 71, 74, 79].slice(0, 4 + Math.min(2, n | 0)), 0.06, 0.1, 0.9); tone(t + 0.3, 1.0, fxb(), { f: 1320, gain: 0.1, a: 0.01, d: 0.9, s: 0.001, r: 0.2, rev: 0.6 }); },
    lose(t) { tone(t, 0.9, fxb(), { f: 700, slide: 420, gain: 0.1, a: 0.01, d: 0.8, s: 0.001, r: 0.1, rev: 0.6 }); },
  },
  emerald: {
    spin(t) { tone(t, 0.3, fxb(), { type: 'sawtooth', f: 220, slide: 660, gain: 0.05, a: 0.05, d: 0.2, s: 0.4, r: 0.05, lp: 2400 }); hit('tom', t + 0.1, 0.5, 0); hit('tom', t + 0.22, 0.45, 1); },
    stop(t, i = 0) { inst('pizz', t, PENT[(i | 0) % 5], 0.2, 1); },
    win(t, n = 1) { run('fiddle', t, [74, 78, 81, 83, 86, 90].slice(0, 4 + Math.min(2, n | 0)), 0.08, 0.15, 0.9); hit('tom', t, 0.6, 0); hit('tom', t + 0.24, 0.5, 1); },
    lose(t) { tone(t, 0.5, fxb(), { type: 'sawtooth', f: 392, slide: 196, gain: 0.06, a: 0.04, d: 0.35, s: 0.2, r: 0.1, lp: 1800 }); inst('flute', t + 0.3, 62, 0.5, 0.8); },
  },
  blossom: {
    spin(t) { whirr(t, 900, 2200, 0.06, 0.6); run('koto', t, [62, 69, 74], 0.09, 0.3, 0.8); },
    stop(t, i = 0) { inst('koto', t, [74, 77, 79, 81, 86][(i | 0) % 5], 0.4, 0.9); },
    win(t, n = 1) { run('koto', t, [74, 77, 79, 81, 86, 89, 93].slice(0, 5 + Math.min(2, n | 0)), 0.07, 0.4, 0.9); inst('flute', t + 0.35, 86, 0.7, 0.7); inst('bell', t + 0.4, 98, 0.8, 0.5); },
    lose(t) { inst('koto', t, 62, 0.8, 0.9); whirr(t, 1200, 400, 0.05, 0.5); },
  },
  forge: {
    spin(t) { for (let i = 0; i < 4; i++) hit('tom', t + i * (0.14 - i * 0.025), 0.5 + i * 0.1, i % 2); whirr(t, 300, 1800, 0.07, 0.5); },
    stop(t) { hit('anvil', t, 0.6); },
    win(t, n = 1) { [40, 47, 52].forEach((m) => inst('brass', t, m + 12, 0.5, 1)); for (let i = 0; i < 3; i++) hit('anvil', t + 0.12 + i * 0.12, 0.5); noise(t + 0.2, 0.5, fxb(), { type: 'bandpass', freq: 4000, q: 0.6, gain: 0.06 }); },
    lose(t) { hit('tom', t, 0.7, 0); noise(t, 0.5, fxb(), { type: 'lowpass', freq: 2200, sweep: 300, gain: 0.14 }); },
  },
};
const worldSfx = () => {
  const out = {};
  for (const [w, set] of Object.entries(WORLDS)) for (const [k, fn] of Object.entries(set)) out[`w_${w}_${k}`] = fn;
  return out;
};

// ---------------------------------------------------------------------------------------------
// the same event, a different sound on a different screen
// ---------------------------------------------------------------------------------------------
const WORLD_OF = { triple: 'vegas', nudge: 'neon', wildtriple: 'royal', bellbonus: 'saloon', stardouble: 'cosmos', tworeel: 'deepsea', lucky5: 'emerald', cherryscatter: 'blossom', clusterpop: 'forge' };
/** The loop of the world a slot screen is in (undefined for any other screen). */
// the puzzle and logic games (and the picks that had no family) each get one of four quiet loops, chosen by a fixed hash of the route's name so a game and its Boost agree
const PUZZLE_ROUTES = new Set([
  'balancebeam', 'balancebeamboost', 'beadstring', 'beadstringboost', 'bitflip', 'bitflipboost', 'bracket', 'bracketboost', 'bridgehands', 'bridgehandsboost', 'chainreact', 'chainreactboost', 'cheapestroute', 'cheapestrouteboost', 'codebreaker', 'codebreakerboost', 'colorruns', 'colorrunsboost', 'compasspick', 'compasspickboost', 'cyclecount', 'cyclecountboost', 'dialspread', 'dialspreadboost', 'dominochain', 'dominochainboost', 'dominolinks', 'dominolinksboost', 'elevatorstops', 'elevatorstopsboost', 'evenoddsplit', 'evenoddsplitboost', 'gapfill', 'gapfillboost', 'geartrain', 'geartrainboost', 'hailstone', 'hailstoneboost', 'hatcheck', 'hatcheckboost', 'heapswaps', 'heapswapsboost', 'ladderclimb', 'ladderclimbboost', 'ladderrungs', 'ladderrungsboost', 'lanternrow', 'lanternrowboost', 'latincheck', 'latincheckboost', 'linkup', 'linkupboost', 'longestclimb', 'longestclimbboost', 'lowdrop', 'lowdropboost', 'luckypairs', 'luckypairsboost', 'magicsquare', 'magicsquareboost', 'mailboxmix', 'mailboxmixboost', 'mapcolors', 'mapcolorsboost', 'mirrormaze', 'mirrormazeboost', 'mirrorrun', 'mirrorrunboost', 'multiplierduo', 'multiplierduoboost', 'nimheaps', 'nimheapsboost', 'oddone', 'oddoneboost', 'orbitmatch', 'orbitmatchboost', 'packrip', 'pairingup', 'pairingupboost', 'pancakesort', 'pancakesortboost', 'parkinglot', 'parkinglotboost', 'ringecho', 'ringechoboost', 'rollingdie', 'rollingdieboost', 'roombooking', 'roombookingboost', 'ropeknots', 'ropeknotsboost', 'roundrobin', 'roundrobinboost', 'seatingchart', 'seatingchartboost', 'secondhigh', 'secondhighboost', 'slidepuzzle', 'slidepuzzleboost', 'stablematch', 'stablematchboost', 'stacksort', 'stacksortboost', 'subsetsum', 'subsetsumboost', 'sumedge', 'sumedgeboost', 'switchgrid', 'switchgridboost', 'symmetrygrid', 'symmetrygridboost', 'tangle', 'tangleboost', 'tidepools', 'tidepoolsboost', 'tightrope', 'tightropeboost', 'tileflip', 'tileflipboost', 'tilespiral', 'tilespiralboost', 'towermoves', 'towermovesboost', 'treeheight', 'treeheightboost', 'tugofwar', 'tugofwarboost', 'waterjugs', 'waterjugsboost', 'weighingscale', 'weighingscaleboost', 'zigzag', 'zigzagboost',
]);
const PUZZLE_LOOPS = ['thinkcap', 'clockwork', 'quiettiles', 'braingym'];
const puzzleLoop = (id) => {
  let h = 7;
  for (const c of String(id).replace(/boost$/, '')) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return PUZZLE_LOOPS[h % PUZZLE_LOOPS.length];
};
export const worldTrack = (id) => WORLD_OF[String(id).replace(/boost$/, '')] || (PUZZLE_ROUTES.has(id) ? puzzleLoop(id) : undefined);
const CARD_ROUTE = /card|poker|hilo|blackjack|baccarat|dragontiger|reddog|letitride|plus3|suit|ace|flush|felt/;
const routeId = () => (typeof location === 'undefined' ? '' : (location.hash.replace(/^#\/?/, '').split(/[/?]/)[0] || ''));
const last = {};
const rotate = (key, names) => {
  let i = Math.floor(Math.random() * names.length);
  if (i === last[key]) i = (i + 1) % names.length;
  last[key] = i;
  return names[i];
};
/** The sound to play for an event on this screen. A name the table lacks falls back to the event's own sound. */
export function remapSfx(name, SFX) {
  const id = routeId().replace(/boost$/, '');
  const w = WORLD_OF[id];
  if (w) {
    const k = { spin: 'spin', tick: 'stop', stop: 'stop', win: 'win', lose: 'lose', cashout: id === 'clusterpop' ? 'win' : null }[name];
    if (k && SFX[`w_${w}_${k}`]) return `w_${w}_${k}`;
  }
  let alt = name;
  if (name === 'chip') alt = rotate('chip', ['chip', 'chip2', 'chip3']);
  else if (name === 'cashout') alt = rotate('cashout', ['cashout', 'cashout2', 'cashout3', 'cashout4']);
  else if (name === 'dice') alt = 'dicecup';
  else if (name === 'flip' && /^coinflip/.test(id)) alt = 'coinflip';
  else if (/^craps/.test(id) && name === 'lose') alt = 'sevenout'; // the dice are thrown away on a seven-out
  else if (/^craps/.test(id) && name === 'chime') alt = 'dicepoint'; // the point is made
  else if (/^mines/.test(id) && name === 'bust') alt = 'mineboom';
  else if (/^mines/.test(id) && name === 'tick') alt = 'gemget'; // a safe tile turns over
  else if (/^crash/.test(id) && name === 'bust') alt = 'boom';
  else if (name === 'card' && CARD_ROUTE.test(id)) alt = rotate('card', ['card', 'deal1', 'deal2', 'deal3']);
  return SFX[alt] ? alt : name;
}

const SIGNATURE = /^(candy|candyfree|gem|gemhd|gemcrown|gemjackpot|gemstomp|gemvelvet|vault|vaultbonus)$/;
/** A second tune for a loop that has only one (js/audio.js gives one to the song packs' loops too). */
export function addSecondTune(name, def) {
  if (def.melodyB) return;
  const b = secondTune(name, def);
  if (!b) return;
  const t = twoTunes(Array.from(def.melody, (x) => Array.from(x)), b);
  def.melody = t.melody;
  def.bass = t.withLoop(def.bass);
  def.melodyB = b;
}
export function installExtra(api) {
  A = api;
  Object.assign(A.INST, NEW_INST);
  Object.assign(A.DRUM, NEW_DRUM);
  Object.assign(A.TRACKS, newTracks());
  // the feel lane's older loops get a second tune too, except the machines' own signature tunes (Gumdrop Falls, Gem Rush, Vault Rush), which stay as they are
  for (const [name, def] of Object.entries(A.TRACKS)) if (!SIGNATURE.test(name)) addSecondTune(name, def);
  Object.assign(A.SFX, SFX_EXTRA, worldSfx());
}
