// Original music + sound effects, synthesized live with the Web Audio API (no samples, no existing songs).
// Sound is ON by default. Browsers only let audio start after the visitor interacts with the page, so the first press, tap
// or key starts it (listenForFirstGesture). After that the music follows the screen.
//   setTrack('lobby' | 'gem' | 'vault' | 'lounge' | 'arcade' | null)   sfx(name, arg)   getLevel()
//   soundOn() / setSoundOn(on): the one switch the top bar and the M key use

import { installExtra, remapSfx, worldTrack } from './audio-extra.js';
import { createLoungeBed } from './music-extra.js';

const KEY = 'freeplay.audio';
const SETTINGS_VERSION = 2; // version 1 stored "off" by default; version 2 is on by default
const DEFAULTS = { v: SETTINGS_VERSION, music: true, fx: true, vol: 0.7 };
const state = (() => {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (saved && saved.v === SETTINGS_VERSION) return { ...DEFAULTS, ...saved };
    // an older saved choice was made against the old "off" default, so take the new default and keep only the volume
    return { ...DEFAULTS, vol: saved && typeof saved.vol === 'number' ? saved.vol : DEFAULTS.vol };
  } catch {
    return { ...DEFAULTS };
  }
})();
const listeners = new Set();
const save = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...state, v: SETTINGS_VERSION }));
  } catch {
    /* ignore */
  }
};
const notify = () => listeners.forEach((fn) => fn(getState()));

let ctx = null;
let master;
let analyser;
let musicBus;
let fxBus;
let reverbIn;
let delay;
let delayIn;
let noiseBuf;
let levelData;
let wanted = null;
let ducked = false;
let lounge = null; // the extra lounge bed (js/music-extra.js), under every screen's own loop
const instances = [];
let timer = 0;

const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const midi = (name) => {
  const m = /^([A-G])([#b]?)(-?\d)$/.exec(name);
  return m ? 12 * (Number(m[3]) + 1) + NOTE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) : null;
};

// ---------------------------------------------------------------------------------------------
// graph
// ---------------------------------------------------------------------------------------------
function ensure() {
  if (ctx) return true;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = state.vol * 0.9;
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -16;
  comp.knee.value = 14;
  comp.ratio.value = 4;
  comp.attack.value = 0.004;
  comp.release.value = 0.22;
  analyser = ctx.createAnalyser();
  analyser.fftSize = 512;
  levelData = new Uint8Array(analyser.fftSize);
  master.connect(comp).connect(analyser).connect(ctx.destination);

  musicBus = ctx.createGain();
  musicBus.gain.value = 0.72;
  musicBus.connect(master);
  fxBus = ctx.createGain();
  fxBus.gain.value = 0.9;
  fxBus.connect(master);
  lounge = createLoungeBed(ctx, musicBus);

  // reverb from a synthetic impulse response
  const len = Math.floor(ctx.sampleRate * 2.4);
  const ir = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = ir.getChannelData(c);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2);
  }
  reverbIn = ctx.createGain();
  const conv = ctx.createConvolver();
  conv.buffer = ir;
  const revOut = ctx.createGain();
  revOut.gain.value = 0.34;
  reverbIn.connect(conv).connect(revOut).connect(master);

  // feedback delay
  delayIn = ctx.createGain();
  delay = ctx.createDelay(1.5);
  delay.delayTime.value = 0.34;
  const fb = ctx.createGain();
  fb.gain.value = 0.36;
  const fbLp = ctx.createBiquadFilter();
  fbLp.type = 'lowpass';
  fbLp.frequency.value = 3000;
  const dOut = ctx.createGain();
  dOut.gain.value = 0.32;
  delayIn.connect(delay);
  delay.connect(fbLp).connect(fb).connect(delay);
  delay.connect(dOut).connect(master);

  noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const nd = noiseBuf.getChannelData(0);
  for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;

  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.visibilityState === 'hidden') ctx.suspend();
    else if (state.music || state.fx) ctx.resume();
  });
  return true;
}

// ---------------------------------------------------------------------------------------------
// voices
// ---------------------------------------------------------------------------------------------
function adsr(param, t, peak, a, d, s, hold, r) {
  const sus = Math.max(0.0001, peak * s);
  // The decay's end is worked out once and the hold's end taken from it. They used to be two sums, t + Math.max(a + d, hold) and
  // t + a + d, which are the same moment when the decay outlasts the hold but can differ by one rounding step. For some start times
  // the hold's end then came first, the browser set the level there, and the decay had nothing left to do: the note stayed at its
  // peak until then and was cut off, instead of fading. It depended on how long the audio had been running: every marimba note
  // (a 0.002, d 0.3) from 8 to 16 seconds and from 128 to 256 seconds in, every bell (d 1.1) from 32 to 64 and from 256 to 512
  // (found by tools/playtest/gumdropfalls-sounds.cjs, 2026-12-13).
  const decayEnd = t + a + d;
  const end = Math.max(decayEnd, t + hold);
  param.cancelScheduledValues(t);
  param.setValueAtTime(0.0001, t);
  param.linearRampToValueAtTime(peak, t + a);
  param.exponentialRampToValueAtTime(sus, decayEnd);
  param.setValueAtTime(sus, end);
  param.exponentialRampToValueAtTime(0.0001, end + r);
  return end + r;
}

function route(node, bus, rev = 0, del = 0) {
  node.connect(bus);
  if (rev) {
    const g = ctx.createGain();
    g.gain.value = rev;
    node.connect(g).connect(reverbIn);
  }
  if (del) {
    const g = ctx.createGain();
    g.gain.value = del;
    node.connect(g).connect(delayIn);
  }
}

function tone(t, dur, bus, o) {
  const { type = 'sine', f, gain = 0.2, a = 0.005, d = 0.1, s = 0.3, r = 0.1, detune = 0, rev = 0, del = 0, lp = 0, lpTo = 0, slide = 0 } = o;
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(f, t);
  if (slide) osc.frequency.exponentialRampToValueAtTime(slide, t + Math.max(0.02, dur));
  osc.detune.value = detune;
  const g = ctx.createGain();
  g.gain.value = 0; // silent until the envelope starts: a gain is 1 until its first scheduled value, and the source can start a sample before it
  const stop = adsr(g.gain, t, gain, a, d, s, dur, r);
  if (lp) {
    const fl = ctx.createBiquadFilter();
    fl.type = 'lowpass';
    fl.Q.value = 0.9;
    fl.frequency.setValueAtTime(lp, t);
    if (lpTo) fl.frequency.exponentialRampToValueAtTime(lpTo, t + Math.max(0.05, dur));
    osc.connect(fl).connect(g);
  } else osc.connect(g);
  route(g, bus, rev, del);
  osc.start(t);
  osc.stop(stop + 0.05);
}

function noise(t, dur, bus, { type = 'highpass', freq = 6000, q = 0.7, gain = 0.2, a = 0.001, rev = 0, sweep = 0 } = {}) {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  const fl = ctx.createBiquadFilter();
  fl.type = type;
  fl.Q.value = q;
  fl.frequency.setValueAtTime(freq, t);
  if (sweep) fl.frequency.exponentialRampToValueAtTime(sweep, t + dur);
  const g = ctx.createGain();
  // silent until the envelope starts. A gain is 1 until its first scheduled value, and the noise could start a sample before it:
  // one sample at full level, a tick up to three times the effect's own peak, on about one play in three
  // (found by tools/playtest/gumdropfalls-sounds.cjs, 2026-12-13)
  g.gain.value = 0;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(gain, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(fl).connect(g);
  route(g, bus, rev);
  src.start(t, Math.random() * 0.5, dur + 0.05);
}

const DRUM = {
  kick(t, v, bus) {
    tone(t, 0.16, bus, { f: 160, slide: 42, gain: 0.95 * v, a: 0.001, d: 0.12, s: 0.001, r: 0.12 });
    noise(t, 0.02, bus, { freq: 3000, gain: 0.12 * v });
  },
  snare(t, v, bus) {
    noise(t, 0.17, bus, { type: 'bandpass', freq: 1900, q: 0.8, gain: 0.5 * v, rev: 0.12 });
    tone(t, 0.1, bus, { type: 'triangle', f: 200, slide: 150, gain: 0.35 * v, d: 0.08, s: 0.001, r: 0.05 });
  },
  clap(t, v, bus) {
    for (let i = 0; i < 3; i++) noise(t + i * 0.011, 0.08, bus, { type: 'bandpass', freq: 1500, q: 1.1, gain: 0.34 * v, rev: i === 2 ? 0.22 : 0 });
  },
  hat(t, v, bus) {
    noise(t, 0.045, bus, { freq: 7500, gain: 0.2 * v });
  },
  ohat(t, v, bus) {
    noise(t, 0.22, bus, { freq: 7000, gain: 0.17 * v });
  },
  shaker(t, v, bus) {
    noise(t, 0.05, bus, { type: 'bandpass', freq: 5200, q: 1.5, gain: 0.14 * v, a: 0.012 });
  },
  rim(t, v, bus) {
    tone(t, 0.04, bus, { type: 'square', f: 1250, gain: 0.1 * v, d: 0.03, s: 0.001, r: 0.02 });
  },
  conga(t, v, bus, hi) {
    tone(t, 0.12, bus, { f: hi ? 330 : 230, slide: hi ? 290 : 190, gain: 0.34 * v, d: 0.1, s: 0.001, r: 0.04, rev: 0.1 });
    noise(t, 0.02, bus, { type: 'bandpass', freq: 1800, gain: 0.08 * v });
  },
  crash(t, v, bus) {
    noise(t, 1.4, bus, { freq: 5500, gain: 0.24 * v, rev: 0.3 });
  },
};

const INST = {
  bass(t, m, dur, v, bus) {
    const f = mtof(m);
    tone(t, dur, bus, { type: 'sawtooth', f, gain: 0.2 * v, a: 0.004, d: 0.08, s: 0.55, r: 0.06, lp: 1100, lpTo: 260 });
    tone(t, dur, bus, { f, gain: 0.3 * v, a: 0.004, d: 0.1, s: 0.7, r: 0.06 });
  },
  upright(t, m, dur, v, bus) {
    const f = mtof(m);
    tone(t, dur, bus, { type: 'triangle', f, gain: 0.34 * v, a: 0.01, d: 0.25, s: 0.3, r: 0.12, lp: 700 });
    noise(t, 0.03, bus, { type: 'lowpass', freq: 900, gain: 0.08 * v });
  },
  epiano(t, m, dur, v, bus) {
    const f = mtof(m);
    const car = ctx.createOscillator();
    const mod = ctx.createOscillator();
    const mg = ctx.createGain();
    car.frequency.value = f;
    mod.frequency.value = f;
    mg.gain.setValueAtTime(f * 2.2, t);
    mg.gain.exponentialRampToValueAtTime(f * 0.25, t + 0.4);
    mod.connect(mg).connect(car.frequency);
    const g = ctx.createGain();
    g.gain.value = 0; // silent until the envelope starts (see noise, below)
    const stop = adsr(g.gain, t, 0.2 * v, 0.004, 0.6, 0.22, dur, 0.4);
    car.connect(g);
    route(g, bus, 0.28, 0.1);
    car.start(t);
    mod.start(t);
    car.stop(stop + 0.05);
    mod.stop(stop + 0.05);
    tone(t, 0.25, bus, { f: f * 4, gain: 0.03 * v, d: 0.12, s: 0.001, r: 0.05 });
  },
  marimba(t, m, dur, v, bus) {
    const f = mtof(m);
    tone(t, dur, bus, { f, gain: 0.32 * v, a: 0.002, d: 0.3, s: 0.001, r: 0.06, rev: 0.22, del: 0.22 });
    tone(t, 0.15, bus, { f: f * 4, gain: 0.12 * v, a: 0.001, d: 0.08, s: 0.001, r: 0.03, rev: 0.1 });
  },
  vibes(t, m, dur, v, bus) {
    const f = mtof(m);
    tone(t, dur + 0.3, bus, { f, gain: 0.26 * v, a: 0.003, d: 0.9, s: 0.1, r: 0.3, rev: 0.4, del: 0.18 });
    tone(t, 0.3, bus, { f: f * 4, gain: 0.07 * v, d: 0.2, s: 0.001, r: 0.1, rev: 0.3 });
  },
  bell(t, m, dur, v, bus) {
    const f = mtof(m);
    [[1, 0.22], [2.76, 0.09], [5.4, 0.045]].forEach(([k, g]) => tone(t, 0.1, bus, { f: f * k, gain: g * v, a: 0.002, d: 1.1, s: 0.001, r: 0.4, rev: 0.5, del: 0.3 }));
  },
  pad(t, m, dur, v, bus) {
    const f = mtof(m);
    [-9, 9].forEach((dt) => tone(t, dur, bus, { type: 'sawtooth', f, detune: dt, gain: 0.032 * v, a: 0.35, d: 0.4, s: 0.85, r: 0.6, lp: 1500, rev: 0.4 }));
  },
  brass(t, m, dur, v, bus) {
    const f = mtof(m);
    [-10, 0, 10].forEach((dt) => tone(t, dur, bus, { type: 'sawtooth', f, detune: dt, gain: 0.07 * v, a: 0.012, d: 0.12, s: 0.55, r: 0.08, lp: 600, lpTo: 2600, rev: 0.18 }));
  },
  lead(t, m, dur, v, bus) {
    const f = mtof(m);
    tone(t, dur, bus, { type: 'square', f, gain: 0.07 * v, a: 0.005, d: 0.12, s: 0.55, r: 0.1, lp: 3600, rev: 0.2, del: 0.3 });
    tone(t, dur, bus, { type: 'sawtooth', f, detune: 7, gain: 0.06 * v, a: 0.005, d: 0.12, s: 0.55, r: 0.1, lp: 3000 });
  },
  pluck(t, m, dur, v, bus) {
    const f = mtof(m);
    tone(t, 0.15, bus, { type: 'triangle', f, gain: 0.14 * v, a: 0.002, d: 0.14, s: 0.001, r: 0.04, rev: 0.25, del: 0.36 });
  },
};

// ---------------------------------------------------------------------------------------------
// tracks (each bar is 16 sixteenth-note steps; melodies are written as 16 tokens per bar:
// a note name starts a note, "-" holds it, "." is a rest)
// ---------------------------------------------------------------------------------------------
const parseMelody = (bars) =>
  bars.map((line) => {
    const toks = line.trim().split(/\s+/);
    const ev = new Array(16).fill(null);
    for (let s = 0; s < 16; s++) {
      const m = toks[s] && midi(toks[s]);
      if (m == null) continue;
      let len = 1;
      while (toks[s + len] === '-') len++;
      ev[s] = { m, len };
    }
    return ev;
  });

const TRACKS = {
  // jazzy funk groove, C major
  lobby: {
    title: 'Lobby Groove',
    gain: 0.65, // lane notes item 89: a full-loop mean reads about 0.36 at 0.85, so this brings the lobby to about 0.28
    bpm: 106,
    swing: 0.17,
    bars: 8,
    chords: [
      { root: 48, third: 4, notes: [64, 67, 71, 74] },
      { root: 45, third: 3, notes: [60, 64, 67, 71] },
      { root: 50, third: 3, notes: [65, 69, 72, 76] },
      { root: 43, third: 4, notes: [65, 71, 74, 76] },
      { root: 48, third: 4, notes: [64, 67, 71, 74] },
      [{ root: 52, third: 3, notes: [59, 62, 64, 67] }, { root: 45, third: 4, notes: [61, 64, 67, 69] }],
      { root: 50, third: 3, notes: [65, 69, 72, 76] },
      { root: 43, third: 4, notes: [65, 71, 74, 76] },
    ],
    drums: { kick: 'x.....x..x.x....', snare: '....X..g.g..X..g', hat: 'x.x.x.x.x.x.x.x.', ohat: '..............o.', shaker: 'gggggggggggggggg' },
    bass: (c, nc, s) => ({ 0: [c.root, 3], 6: [c.root + 12, 1], 8: [c.root, 2], 10: [c.root + 7, 2], 14: [nc.root - 1, 1] })[s],
    bassInst: 'bass',
    comp: { inst: 'epiano', pat: 'X..x..x...x.....', vel: 0.55 },
    pad: true,
    leadInst: 'marimba',
    melody: parseMelody([
      'E5 . . G5 . . A5 . G5 . . E5 . . D5 .',
      'C5 . . D5 . . E5 . . . G5 - - . . .',
      'A4 . . C5 . . E5 . D5 . . C5 . . A4 .',
      'B4 . . D5 . . G5 - - . . . F5 . E5 .',
      'E5 . . G5 . . A5 . B5 . . A5 . . G5 .',
      'E5 . . . G5 . . . C#5 . . E5 . . A5 .',
      'F5 . . A5 . . C6 . A5 . . F5 . . D5 .',
      'E5 . . D5 . . C5 . . . B4 - - . . .',
    ]),
    extra(inst, t, s, bar, loop, chord) {
      if (loop % 2 === 1 && s % 4 === 2) INST.bell(t, chord.notes[(s >> 2) % 4] + 12, 0.4, 0.5, inst.pump);
    },
  },

  // a smoky card-room ballad for the card games: D minor, upright bass, electric piano lead
  felt: {
    title: 'Card Room',
    bpm: 76,
    swing: 0.24,
    bars: 8,
    chords: [
      { root: 38, third: 3, notes: [57, 60, 62, 65] },
      { root: 43, third: 4, notes: [59, 62, 65, 67] },
      { root: 36, third: 4, notes: [59, 60, 64, 67] },
      { root: 41, third: 4, notes: [57, 60, 64, 65] },
      { root: 46, third: 4, notes: [58, 62, 65, 69] },
      { root: 45, third: 4, notes: [55, 61, 64, 67] },
      { root: 38, third: 3, notes: [57, 60, 62, 65] },
      { root: 45, third: 4, notes: [55, 61, 64, 67] },
    ],
    drums: { kick: 'g.......g.......', snare: '....g.......g...', hat: 'x.x.x.x.x.x.x.x.' },
    bass: (c, nc, s) => ({ 0: [c.root, 3], 4: [c.root + c.third, 3], 8: [c.root + 7, 3], 12: [nc.root + (nc.root > c.root ? -1 : 1), 3] })[s],
    bassInst: 'upright',
    comp: { inst: 'vibes', pat: 'X.....x....x....', vel: 0.45 },
    pad: true,
    leadInst: 'epiano',
    melody: parseMelody([
      'F5 . . . A5 . . D6 - - - . C6 . . .',
      'B5 . . . G5 . . D5 - - - . F5 . . .',
      'E5 . . G5 . . C6 - - - - . . B5 . .',
      'A5 . . . C6 . . A5 . . F5 - - - . .',
      'D6 . . F6 . . D6 . . Bb5 - - - . . .',
      'C#6 . . E6 . . A5 - - . . C#6 . . . .',
      'D6 . . . A5 . . F5 . . . A5 - - . .',
      'E5 . . G5 . . A5 . . C#6 - - - - . .',
    ]),
    extra(inst, t, s, bar, loop, chord) {
      if (loop % 2 === 1 && s === 10) INST.bell(t, chord.notes[2] + 12, 0.4, 0.35, inst.pump);
    },
  },

  // a bouncy dice-and-coins tune: C major, marimba lead, plucked comping
  tumble: {
    title: 'Dice Hall',
    gain: 0.95, // 0.75 until 2026-12-13: once notes kept their fade (see adsr) tools/playtest/tracks.cjs read this loop at 0.189 to 0.195, on the guard's lower limit of 0.2; it now reads 0.238 and 0.249
    bpm: 112,
    swing: 0.14,
    bars: 8,
    chords: [
      { root: 48, third: 4, notes: [64, 67, 72, 76] },
      { root: 41, third: 4, notes: [65, 69, 72, 77] },
      { root: 43, third: 4, notes: [62, 67, 71, 74] },
      { root: 48, third: 4, notes: [64, 67, 72, 76] },
      { root: 45, third: 3, notes: [64, 69, 72, 76] },
      { root: 41, third: 4, notes: [65, 69, 72, 77] },
      { root: 50, third: 3, notes: [62, 65, 69, 74] },
      { root: 43, third: 4, notes: [62, 67, 71, 74] },
    ],
    drums: { kick: 'x.....x.x.....x.', snare: '....X.......X...', hat: 'x.x.x.x.x.x.x.x.', ohat: '..............o.', shaker: 'gggggggggggggggg' },
    bass: (c, nc, s) => ({ 0: [c.root, 2], 6: [c.root + 12, 1], 8: [c.root, 2], 12: [c.root + 7, 2] })[s],
    bassInst: 'bass',
    comp: { inst: 'pluck', pat: 'x..x..x...x.....', vel: 0.5 },
    pad: false,
    leadInst: 'marimba',
    melody: parseMelody([
      'E5 . G5 . C6 . G5 . E5 . G5 . C6 . . .',
      'F5 . A5 . C6 . A5 . F5 . A5 . F6 . . .',
      'D5 . G5 . B5 . G5 . D6 . B5 . G5 . . .',
      'C6 . G5 . E5 . G5 . C6 - - - . . . .',
      'E5 . A5 . C6 . A5 . E6 . C6 . A5 . . .',
      'A5 . C6 . F6 . C6 . A5 . C6 . F5 . . .',
      'D6 . F6 . A5 . D6 . F6 . A5 . D5 . . .',
      'D6 . B5 . G5 . B5 . D6 - - - . . . .',
    ]),
    extra(inst, t, s, bar, loop, chord) {
      if (loop % 2 === 1 && s % 4 === 2) INST.bell(t, chord.notes[(s >> 2) % 4] + 12, 0.35, 0.45, inst.pump);
    },
  },

  // a brisk loop for the rolls of two, three and six dice: D major, 120 bpm, vibes over a driving beat
  rally: {
    title: 'Dice Rally',
    gain: 0.56, // 0.42 until 2026-12-13: once notes kept their fade (see adsr) tools/playtest/tracks.cjs read this loop at 0.18 to 0.186, on the guard's lower limit of 0.2; it now reads 0.242 and 0.243
    bpm: 120,
    swing: 0.1,
    bars: 8,
    chords: [
      { root: 38, third: 4, notes: [62, 66, 69, 74] }, // D
      { root: 43, third: 4, notes: [59, 62, 67, 71] }, // G
      { root: 45, third: 4, notes: [61, 64, 69, 73] }, // A
      { root: 47, third: 3, notes: [59, 62, 66, 71] }, // Bm
      { root: 43, third: 4, notes: [59, 62, 67, 71] }, // G
      { root: 38, third: 4, notes: [62, 66, 69, 74] }, // D
      { root: 40, third: 3, notes: [59, 64, 67, 71] }, // Em
      { root: 45, third: 4, notes: [61, 64, 69, 73] }, // A
    ],
    drums: { kick: 'x...x...x..x....', snare: '....X.......X...', hat: 'x.x.x.x.x.x.x.x.', ohat: '.......o.......o', shaker: 'g.g.g.g.g.g.g.g.' },
    bass: (c, nc, s) => ({ 0: [c.root, 2], 4: [c.root + 12, 1], 8: [c.root, 2], 10: [c.root + 7, 1], 12: [c.root + 12, 1], 14: [c.root + 7, 1] })[s],
    bassInst: 'bass',
    comp: { inst: 'pluck', pat: 'x.x..x..x.x..x..', vel: 0.45 },
    pad: false,
    leadInst: 'vibes',
    melody: parseMelody([
      'D5 . F#5 . A5 . . . D6 . . . A5 . F#5 .',
      'B5 . D6 . G6 . . . D6 . B5 . D6 . . .',
      'C#6 . E6 . A6 . . . G6 . E6 . C#6 . . .',
      'B5 . D6 . F#6 . . . B6 . . . F#6 . D6 .',
      'G5 . B5 . D6 . . . G6 . . D6 . B5 . .',
      'A5 . D6 . F#6 . . . D6 . . . A5 . F#5 .',
      'G5 . E6 . G6 . . . B6 . A6 . G6 . E6 .',
      'A5 . C#6 . E6 . . . A6 . . . E6 . C#6 .',
    ]),
    extra(inst, t, s, bar, loop, chord) {
      if (bar === 7 && s === 12) INST.bell(t, chord.notes[1] + 12, 0.3, 0.4, inst.pump); // a ping before the turnaround
    },
  },

  // a slow, dark chorale for the seven sins: F# minor, a low upright bass, vibes over the pads
  sins: {
    title: 'Seven Chorale',
    bpm: 98,
    swing: 0.06,
    bars: 8,
    chords: [
      { root: 42, third: 3, notes: [54, 57, 61, 64] },
      { root: 38, third: 4, notes: [54, 58, 61, 66] },
      { root: 40, third: 3, notes: [55, 59, 62, 64] },
      { root: 37, third: 4, notes: [56, 59, 62, 68] },
      { root: 42, third: 3, notes: [54, 57, 61, 64] },
      { root: 45, third: 4, notes: [57, 61, 64, 69] },
      { root: 38, third: 4, notes: [54, 58, 61, 66] },
      { root: 42, third: 3, notes: [54, 57, 61, 64] },
    ],
    drums: { kick: 'x.......x.......', snare: '....X.......X...', hat: '................' },
    bass: (c, nc, s) => ({ 0: [c.root, 3], 8: [c.root + 7, 2], 12: [nc.root + (nc.root > c.root ? -1 : 1), 2] })[s],
    bassInst: 'upright',
    comp: { inst: 'epiano', pat: 'X...............', vel: 0.4 },
    pad: true,
    leadInst: 'vibes',
    melody: parseMelody([
      'C#6 . . . B5 . . . A5 - - - . . . .',
      'F#5 . . A5 . . C#6 - - - . . E5 . . .',
      'G5 . . . B5 . . . D6 - - - . . . .',
      'C#6 . . E6 . . . D6 . . B5 . . . . .',
      'A5 . . . G5 . . . F#5 - - - . . . .',
      'E5 . . . G5 . . A5 . . C#6 - - - . .',
      'D6 . . . C#6 . . . B5 - - - . . . .',
      'F#5 - - - - - . . . . . . . . . .',
    ]),
    extra(inst, t, s, bar, loop, chord) {
      if (loop % 2 === 1 && s === 8) INST.bell(t, chord.notes[2] + 12, 0.5, 0.35, inst.pump);
    },
  },

  // a calm, bright loop for keno: E-flat major, a vibes lead over soft pads, a slow shaker and a distant bell
  keno: {
    title: 'Lucky Draw',
    gain: 0.8,
    bpm: 92,
    swing: 0.10,
    bars: 8,
    chords: [
      { root: 51, third: 4, notes: [63, 67, 70, 74] },
      { root: 46, third: 3, notes: [62, 65, 70, 73] },
      { root: 48, third: 3, notes: [60, 63, 67, 72] },
      { root: 51, third: 4, notes: [63, 67, 70, 74] },
      { root: 44, third: 4, notes: [60, 64, 68, 71] },
      { root: 46, third: 3, notes: [62, 65, 70, 73] },
      { root: 51, third: 4, notes: [63, 67, 70, 74] },
      { root: 51, third: 4, notes: [63, 67, 70, 74] },
    ],
    drums: { kick: 'x.......x.......', snare: '....g.......g...', hat: 'x.x.x.x.x.x.x.x.', shaker: 'gggggggggggggggg' },
    bass: (c, nc, s) => ({ 0: [c.root, 2], 8: [c.root + 7, 2], 12: [nc.root + (nc.root > c.root ? -1 : 1), 2] })[s],
    bassInst: 'upright',
    comp: { inst: 'epiano', pat: 'X.....x.....x...', vel: 0.4 },
    pad: true,
    leadInst: 'vibes',
    melody: parseMelody([
      'Bb5 . . Eb5 . . G5 . F5 . . Eb5 . . . .',
      'D5 . . F5 . . Bb5 - - . . Ab5 . G5 . .',
      'Bb5 . . . C6 . . Bb5 . . G5 . . F5 . .',
      'Eb5 . . G5 . . Bb5 - - - . . Ab5 . . .',
      'C6 . . Bb5 . . Ab5 . G5 . . F5 . . Eb5 .',
      'G5 . . Bb5 . . Eb6 - - . . D6 . . C6 .',
      'Bb5 . . Ab5 . . G5 . . F5 . . Eb5 . . .',
      'Eb5 - - - - - . . . . . . . . . .',
    ]),
    extra(inst, t, s, bar, loop, chord) {
      if (loop % 2 === 1 && s === 6) INST.bell(t, chord.notes[1] + 12, 0.45, 0.35, inst.pump);
    },
  },

  // a climbing loop for Crash: B major, a quick bass and a bright brass lead, a rising pulse under the climb
  crash: {
    title: 'Rocket Climb',
    bpm: 118,
    swing: 0.02,
    bars: 8,
    chords: [
      { root: 47, third: 4, notes: [59, 63, 66, 70] },
      { root: 44, third: 3, notes: [56, 59, 63, 68] },
      { root: 49, third: 3, notes: [61, 64, 68, 73] },
      { root: 46, third: 4, notes: [58, 62, 65, 70] },
      { root: 52, third: 4, notes: [64, 68, 71, 76] },
      { root: 54, third: 3, notes: [66, 69, 73, 78] },
      { root: 49, third: 3, notes: [61, 64, 68, 73] },
      { root: 47, third: 4, notes: [59, 63, 66, 70] },
    ],
    drums: { kick: 'x..x..x.x..x..x.', snare: '....X.......X...', hat: 'x.x.x.x.x.x.x.x.', ohat: '..............o.', shaker: 'gggggggggggggggg' },
    bass: (c, nc, s) => ({ 0: [c.root, 2], 4: [c.root + 12, 1], 8: [c.root, 2], 12: [c.root + 7, 2] })[s],
    bassInst: 'bass',
    comp: { inst: 'pluck', pat: 'x.x.x.x.x.x.x.x.', vel: 0.45 },
    pad: false,
    leadInst: 'brass',
    melody: parseMelody([
      'B5 . D#6 . F#6 . B6 . A6 . F#6 . D#6 . B5 .',
      'G#5 . B5 . E6 . G#6 . F#6 . E6 . D#6 . B5 .',
      'C#6 . E6 . G#6 . C#7 . B6 . G#6 . E6 . C#6 .',
      'D#6 . F#6 . A6 . D#7 . C#7 . A6 . F#6 . D#6 .',
      'E6 . G#6 . B6 . E7 . D#7 . B6 . G#6 . E6 .',
      'F#6 . A6 . C#7 . F#7 . E7 . C#7 . A6 . F#6 .',
      'G#6 . B6 . D#7 . G#7 . F#7 . D#7 . B6 . G#6 .',
      'B5 . D#6 . F#6 . B6 - - . . . . . . .',
    ]),
    extra(inst, t, s, bar, loop, chord) {
      if (s === 0 && bar % 4 === 3) INST.bell(t, chord.notes[0] + 24, 0.3, 0.4, inst.pump);
    },
  },

  // a tense, low loop for Mines: D minor, a sparse pulse and a low bell, so a reveal feels like a step on a floor
  minefield: {
    title: 'Minefield',
    gain: 2, // a fresh page reads about 0.10 at 0.85 (the in-sequence readings were inflated by the previous loop's tails)
    bpm: 84,
    swing: 0.0,
    bars: 8,
    chords: [
      { root: 38, third: 3, notes: [50, 53, 57, 60] },
      { root: 41, third: 3, notes: [53, 57, 60, 65] },
      { root: 38, third: 3, notes: [50, 53, 57, 60] },
      { root: 46, third: 4, notes: [58, 62, 65, 70] },
      { root: 43, third: 4, notes: [55, 59, 62, 67] },
      { root: 41, third: 3, notes: [53, 57, 60, 65] },
      { root: 38, third: 3, notes: [50, 53, 57, 60] },
      { root: 38, third: 3, notes: [50, 53, 57, 60] },
    ],
    drums: { kick: 'x...............', snare: '........g.......', hat: '................' },
    bass: (c, nc, s) => ({ 0: [c.root, 3] })[s],
    bassInst: 'upright',
    comp: { inst: 'pluck', pat: '..x.......x.....', vel: 0.35 },
    pad: true,
    leadInst: 'bell',
    melody: parseMelody([
      'D4 . . . . . . . A4 . . . . . . .',
      'F4 . . . . . . . . . . C5 . . . .',
      'D4 . . . . . E4 . . . . . . . . .',
      'Bb4 . . . . . . . A4 . . . . . . .',
      'G4 . . . . . . . . . F4 . . . . .',
      'F4 . . . . . . . E4 . . . . . . .',
      'D4 . . . . . . . . . . . C4 . . .',
      'A4 - - - - - - - - - - - - - - -',
    ]),
    extra(inst, t, s, bar, loop, chord) {
      if (loop % 2 === 1 && s === 0 && bar === 0) INST.bell(t, chord.notes[0] + 12, 0.6, 0.3, inst.pump);
    },
  },

  // a light, playful loop for the scratch card: G major, 108 bpm, a marimba lead and a shaker, with a bright bell
  scratchfun: {
    title: 'Lucky Scratch',
    bpm: 108,
    swing: 0.12,
    bars: 8,
    chords: [
      { root: 43, third: 4, notes: [55, 59, 62, 67] },
      { root: 45, third: 3, notes: [57, 60, 64, 69] },
      { root: 47, third: 3, notes: [59, 62, 66, 71] },
      { root: 48, third: 4, notes: [60, 64, 67, 72] },
      { root: 50, third: 3, notes: [62, 65, 69, 74] },
      { root: 52, third: 4, notes: [64, 67, 71, 76] },
      { root: 50, third: 3, notes: [62, 65, 69, 74] },
      { root: 43, third: 4, notes: [55, 59, 62, 67] },
    ],
    drums: { kick: 'x.....x.x.......', snare: '....X.......X...', hat: 'x.x.x.x.x.x.x.x.', shaker: 'gggggggggggggggg' },
    bass: (c, nc, s) => ({ 0: [c.root, 2], 8: [c.root + 7, 2], 12: [c.root + 12, 1] })[s],
    bassInst: 'upright',
    comp: { inst: 'vibes', pat: 'X..x..x...x.....', vel: 0.4 },
    pad: false,
    leadInst: 'marimba',
    melody: parseMelody([
      'G5 . . B5 . . D6 . . . B5 . G5 . . .',
      'A5 . . . C6 . . E6 . . . C6 . . A5 .',
      'B5 . . D6 . . G6 . . . D6 . . B5 . .',
      'C6 . . . E6 . . . G6 . . . E6 . . .',
      'D6 . . F#6 . . . A6 . . . F#6 . . D6 .',
      'E6 . . . G6 . . . B6 . . . G6 . . .',
      'D6 . . . B5 . . . G5 . . . D5 . . .',
      'G5 - - - - - - - - - - - - - - -',
    ]),
    extra(inst, t, s, bar, loop, chord) {
      if (loop % 2 === 1 && s === 6) INST.bell(t, chord.notes[2] + 12, 0.35, 0.4, inst.pump);
    },
  },

  // a ticking carousel loop for the wheel: F major, 100 bpm, a marimba lead over a plucked tick
  wheelspin: {
    title: 'Wheel Spin',
    gain: 2.7, // 1.9 until 2026-12-13: once notes kept their fade (see adsr) tools/playtest/tracks.cjs read this loop at 0.18 to 0.194, under the guard's lower limit of 0.2; 2.45 read 0.211 and 0.224, and this reads 0.23
    bpm: 100,
    swing: 0.08,
    bars: 8,
    chords: [
      { root: 41, third: 4, notes: [53, 57, 60, 65] },
      { root: 43, third: 3, notes: [55, 58, 62, 67] },
      { root: 45, third: 3, notes: [57, 60, 64, 69] },
      { root: 41, third: 4, notes: [53, 57, 60, 65] },
      { root: 46, third: 4, notes: [58, 62, 65, 70] },
      { root: 48, third: 3, notes: [60, 64, 67, 72] },
      { root: 50, third: 3, notes: [62, 65, 69, 74] },
      { root: 41, third: 4, notes: [53, 57, 60, 65] },
    ],
    drums: { kick: 'x.....x.....x...', snare: '....X.......X...', hat: 'x.x.x.x.x.x.x.x.', shaker: 'gggggggggggggggg' },
    bass: (c, nc, s) => ({ 0: [c.root, 2], 8: [c.root + 7, 2] })[s],
    bassInst: 'upright',
    comp: { inst: 'pluck', pat: 'x.x.x.x.x.x.x.x.', vel: 0.4 },
    pad: false,
    leadInst: 'marimba',
    melody: parseMelody([
      'F5 . . . . A5 . . C6 . . . . A5 . .',
      'G5 . . . . Bb5 . . D6 . . . . Bb5 . .',
      'A5 . . . . C6 . . E6 . . . . C6 . .',
      'F5 . . . A5 . . . C6 . . . F6 . . .',
      'Bb5 . . . . D6 . . F6 . . . . D6 . .',
      'C6 . . . . E6 . . G6 . . . . E6 . .',
      'D6 . . . C6 . . . A5 . . . F5 . . .',
      'F5 - - - - - - - - - - - - - - -',
    ]),
    extra(inst, t, s, bar, loop, chord) {
      if (loop % 2 === 1 && s === 10) INST.bell(t, chord.notes[1] + 12, 0.3, 0.4, inst.pump);
    },
  },

  // a swing tune for roulette: B-flat major, 100 bpm, a vibes lead over a walking upright bass
  redblack: {
    title: 'Red and Black',
    gain: 0.75,
    bpm: 100,
    swing: 0.2,
    bars: 8,
    chords: [
      { root: 46, third: 4, notes: [58, 62, 65, 70] },
      { root: 43, third: 3, notes: [55, 58, 62, 67] },
      { root: 45, third: 3, notes: [57, 60, 64, 69] },
      { root: 51, third: 4, notes: [63, 67, 70, 75] },
      { root: 53, third: 4, notes: [65, 69, 72, 77] },
      { root: 51, third: 3, notes: [63, 67, 70, 75] },
      { root: 50, third: 3, notes: [62, 65, 69, 74] },
      { root: 46, third: 4, notes: [58, 62, 65, 70] },
    ],
    drums: { kick: 'x.......x.......', snare: '....g.......g...', hat: 'x.x.x.x.x.x.x.x.', ohat: '..............o.', shaker: 'gggggggggggggggg' },
    bass: (c, nc, s) => ({ 0: [c.root, 3], 4: [c.root + c.third, 3], 8: [c.root + 7, 3], 12: [nc.root + (nc.root > c.root ? -1 : 1), 3] })[s],
    bassInst: 'upright',
    comp: { inst: 'epiano', pat: 'X.....x.....x...', vel: 0.45 },
    pad: true,
    leadInst: 'vibes',
    melody: parseMelody([
      'Bb5 . . D6 . . F6 . . . D6 . Bb5 . . .',
      'C6 . . Eb6 . . G6 . . . Eb6 . . C6 . .',
      'D6 . . F6 . . A6 . . . F6 . D6 . . .',
      'Eb6 . . . G6 . . . Bb6 . . . G6 . . .',
      'F6 . . A6 . . C7 . . . A6 . . F6 . .',
      'Eb6 . . G6 . . Bb6 . . . G6 . . . . .',
      'D6 . . . Bb5 . . . G5 . . . D5 . . .',
      'Bb5 - - - - - - - - - - - - - - -',
    ]),
    extra(inst, t, s, bar, loop, chord) {
      if (loop % 2 === 1 && s === 8) INST.bell(t, chord.notes[2] + 12, 0.35, 0.35, inst.pump);
    },
  },

  // a graceful table tune for Baccarat and Dragon Tiger: E major, 90 bpm, a soft piano and a vibes lead
  banker: {
    title: 'Banker Waltz',
    bpm: 90,
    swing: 0.16,
    bars: 8,
    chords: [
      { root: 40, third: 4, notes: [52, 56, 59, 64] },
      { root: 45, third: 4, notes: [57, 61, 64, 69] },
      { root: 44, third: 3, notes: [56, 59, 63, 68] },
      { root: 42, third: 3, notes: [54, 57, 61, 66] },
      { root: 40, third: 4, notes: [52, 56, 59, 64] },
      { root: 51, third: 3, notes: [63, 66, 70, 75] },
      { root: 45, third: 4, notes: [57, 61, 64, 69] },
      { root: 40, third: 4, notes: [52, 56, 59, 64] },
    ],
    drums: { kick: 'g.......g.......', snare: '....g.......g...', hat: 'x.x.x.x.x.x.x.x.' },
    bass: (c, nc, s) => ({ 0: [c.root, 3], 8: [c.root + 7, 2] })[s],
    bassInst: 'upright',
    comp: { inst: 'epiano', pat: 'X.....x.....x...', vel: 0.45 },
    pad: true,
    leadInst: 'vibes',
    melody: parseMelody([
      'E5 . . . G#5 . . . B5 . . . G#5 . . .',
      'A5 . . . C#6 . . . E6 . . . C#6 . . .',
      'G#5 . . . B5 . . . D#6 . . . B5 . . .',
      'F#5 . . . A5 . . . C#6 . . . . A5 . .',
      'E5 . . . G#5 . . . B5 . . . E6 . . .',
      'D#6 . . . C#6 . . . B5 . . . G#5 . . .',
      'A5 . . . F#5 . . . D5 . . . B4 . . .',
      'E5 - - - - - - - - - - - - - - -',
    ]),
    extra(inst, t, s, bar, loop, chord) {
      if (loop % 2 === 1 && s === 4) INST.bell(t, chord.notes[2] + 12, 0.4, 0.3, inst.pump);
    },
  },

  // a bouncy loop for the coin games: A-flat major, 116 bpm, a marimba lead over a plucked, quick pulse
  cointoss: {
    title: 'Heads or Tails',
    bpm: 116,
    swing: 0.1,
    bars: 8,
    chords: [
      { root: 44, third: 4, notes: [56, 60, 63, 68] },
      { root: 46, third: 3, notes: [58, 62, 65, 70] },
      { root: 48, third: 3, notes: [60, 64, 67, 72] },
      { root: 46, third: 4, notes: [58, 62, 65, 70] },
      { root: 44, third: 4, notes: [56, 60, 63, 68] },
      { root: 43, third: 3, notes: [55, 58, 62, 67] },
      { root: 48, third: 3, notes: [60, 64, 67, 72] },
      { root: 44, third: 4, notes: [56, 60, 63, 68] },
    ],
    drums: { kick: 'x.....x.x.......', snare: '....X.......X...', hat: 'x.x.x.x.x.x.x.x.', shaker: 'gggggggggggggggg' },
    bass: (c, nc, s) => ({ 0: [c.root, 2], 6: [c.root + 12, 1], 8: [c.root, 2], 12: [c.root + 7, 2] })[s],
    bassInst: 'bass',
    comp: { inst: 'pluck', pat: 'x..x..x...x.....', vel: 0.45 },
    pad: false,
    leadInst: 'marimba',
    melody: parseMelody([
      'Ab5 . . C6 . . Eb6 . . . C6 . Ab5 . . .',
      'Bb5 . . D6 . . F6 . . . D6 . . Bb5 . .',
      'C6 . . Eb6 . . G6 . . . Eb6 . C6 . . .',
      'Bb5 . . . F5 . . . D6 . . . F5 . . .',
      'Ab5 . . C6 . . Eb6 . . . Ab6 . . Eb6 . .',
      'G6 . . F6 . . Eb6 . . . D6 . . Bb5 . .',
      'C6 . . . Ab5 . . . Eb5 . . . C5 . . .',
      'Ab5 - - - - - - - - - - - - - - -',
    ]),
    extra(inst, t, s, bar, loop, chord) {
      if (loop % 2 === 1 && s === 10) INST.bell(t, chord.notes[1] + 12, 0.3, 0.4, inst.pump);
    },
  },

  // a tense, bright loop for the total games (over or under, lucky seven, high total): G minor, 104 bpm, a bell and vibes
  totals: {
    title: 'Total Roll',
    bpm: 104,
    swing: 0.06,
    bars: 8,
    chords: [
      { root: 43, third: 3, notes: [55, 58, 62, 67] },
      { root: 41, third: 4, notes: [53, 57, 60, 65] },
      { root: 39, third: 4, notes: [51, 55, 58, 63] },
      { root: 38, third: 3, notes: [50, 53, 57, 62] },
      { root: 43, third: 3, notes: [55, 58, 62, 67] },
      { root: 48, third: 4, notes: [60, 64, 67, 72] },
      { root: 39, third: 4, notes: [51, 55, 58, 63] },
      { root: 43, third: 3, notes: [55, 58, 62, 67] },
    ],
    drums: { kick: 'x.......x.x.....', snare: '....g.......g...', hat: 'x.x.x.x.x.x.x.x.', ohat: '..............o.' },
    bass: (c, nc, s) => ({ 0: [c.root, 2], 8: [c.root + 7, 2] })[s],
    bassInst: 'upright',
    comp: { inst: 'vibes', pat: 'X.x...x.x...x...', vel: 0.4 },
    pad: true,
    leadInst: 'bell',
    melody: parseMelody([
      'G5 . . . Bb5 . . . D6 . . . Bb5 . . .',
      'F5 . . . A5 . . . C6 . . . A5 . . .',
      'Eb5 . . G5 . . Bb5 . . . G5 . . Eb5 . .',
      'D5 . . . F5 . . . A5 . . . F5 . . .',
      'G5 . . . D6 . . . Bb5 . . . G5 . . .',
      'C6 . . Bb5 . . A5 . . . G5 . . F5 . .',
      'Eb5 . . . G5 . . . Bb5 . . . G5 . . .',
      'G5 - - - - - - - - - - - - - - -',
    ]),
    extra(inst, t, s, bar, loop, chord) {
      if (s === 4 && bar % 4 === 1) INST.bell(t, chord.notes[0] + 12, 0.3, 0.35, inst.pump);
    },
  },

  // a calm loop for the progress page: C major, 80 bpm, a soft piano and a marimba lead, a slow pulse
  progress: {
    title: 'Your Progress',
    gain: 1.7, // three windows read about 0.15 at full gain
    bpm: 80,
    swing: 0.08,
    bars: 8,
    chords: [
      { root: 48, third: 4, notes: [60, 64, 67, 71] },
      { root: 45, third: 3, notes: [57, 60, 64, 69] },
      { root: 41, third: 4, notes: [53, 57, 60, 65] },
      { root: 43, third: 3, notes: [55, 59, 62, 67] },
      { root: 40, third: 3, notes: [52, 55, 59, 64] },
      { root: 38, third: 4, notes: [50, 54, 57, 62] },
      { root: 36, third: 4, notes: [48, 52, 55, 60] },
      { root: 48, third: 4, notes: [60, 64, 67, 71] },
    ],
    drums: { kick: 'x.......x.......', hat: '..x...x...x...x.' },
    bass: (c, nc, s) => ({ 0: [c.root, 3], 8: [c.root + 7, 3] })[s],
    bassInst: 'upright',
    comp: { inst: 'epiano', pat: 'X.......x.......', vel: 0.4 },
    pad: true,
    leadInst: 'marimba',
    melody: parseMelody([
      'C5 . . . . . E5 . . . G5 . . . . .',
      'A4 . . . . . C5 . . . E5 . . . . .',
      'F5 . . . . . A5 . . . C6 . . . . .',
      'G5 . . . . . B5 . . . D6 . . . . .',
      'E5 . . . . . G5 . . . C6 . . . . .',
      'D5 . . . . . F5 . . . A5 . . . . .',
      'C5 . . . . . G5 . . . E5 . . . . .',
      'C5 - - - - - - - - - - - - - - -',
    ]),
    extra(inst, t, s, bar, loop, chord) {
      if (loop % 2 === 1 && s === 0 && bar === 4) INST.bell(t, chord.notes[0] + 12, 0.5, 0.3, inst.pump);
    },
  },

  // a crisp, patterned loop for the dice games that match faces: A major, 100 bpm, a pluck and a marimba lead
  patterns: {
    title: 'Pattern Dice',
    gain: 1.25, // a full-loop mean reads about 0.35 at 1.35, on the edge of the band; this brings it to about 0.32
    bpm: 100,
    swing: 0.07,
    bars: 8,
    chords: [
      { root: 45, third: 4, notes: [57, 61, 64, 69] },
      { root: 47, third: 3, notes: [59, 62, 66, 71] },
      { root: 37, third: 4, notes: [61, 64, 68, 73] },
      { root: 47, third: 3, notes: [59, 62, 66, 71] },
      { root: 45, third: 4, notes: [57, 61, 64, 69] },
      { root: 42, third: 3, notes: [54, 57, 61, 66] },
      { root: 47, third: 3, notes: [59, 62, 66, 71] },
      { root: 45, third: 4, notes: [57, 61, 64, 69] },
    ],
    drums: { kick: 'x...x...x...x...', snare: '....X.......X...', hat: 'x.x.x.x.x.x.x.x.', ohat: '..............o.' },
    bass: (c, nc, s) => ({ 0: [c.root, 2], 8: [c.root + 12, 1], 12: [c.root + 7, 2] })[s],
    bassInst: 'bass',
    comp: { inst: 'pluck', pat: 'x.x.x.x.x.x.x.x.', vel: 0.42 },
    pad: false,
    leadInst: 'marimba',
    melody: parseMelody([
      'A5 . . C#6 . . E6 . . . C#6 . A5 . . .',
      'B5 . . D6 . . F#6 . . . D6 . . B5 . .',
      'C#6 . . E6 . . A6 . . . E6 . C#6 . . .',
      'B5 . . . D6 . . . G#6 . . . D6 . . .',
      'A5 . . C#6 . . E6 . . . A6 . . E6 . .',
      'F#6 . . E6 . . D6 . . . C#6 . . A5 . .',
      'B5 . . . G#5 . . . E5 . . . B4 . . .',
      'A5 - - - - - - - - - - - - - - -',
    ]),
    extra(inst, t, s, bar, loop, chord) {
      if (loop % 2 === 1 && s === 6) INST.bell(t, chord.notes[2] + 12, 0.3, 0.4, inst.pump);
    },
  },

  // a smooth poker-room loop: A-flat major, 96 bpm, a vibes lead over a soft piano and a walking bass
  poker: {
    title: 'Poker Face',
    gain: 0.8,
    bpm: 96,
    swing: 0.18,
    bars: 8,
    chords: [
      { root: 44, third: 4, notes: [56, 60, 63, 68] },
      { root: 46, third: 3, notes: [58, 62, 65, 70] },
      { root: 48, third: 3, notes: [60, 64, 67, 72] },
      { root: 46, third: 4, notes: [58, 62, 65, 70] },
      { root: 44, third: 4, notes: [56, 60, 63, 68] },
      { root: 42, third: 3, notes: [54, 58, 61, 66] },
      { root: 46, third: 3, notes: [58, 62, 65, 70] },
      { root: 44, third: 4, notes: [56, 60, 63, 68] },
    ],
    drums: { kick: 'g.......g.......', snare: '....g.......g...', hat: 'x.x.x.x.x.x.x.x.', shaker: 'gggggggggggggggg' },
    bass: (c, nc, s) => ({ 0: [c.root, 3], 4: [c.root + c.third, 3], 8: [c.root + 7, 3], 12: [nc.root + (nc.root > c.root ? -1 : 1), 3] })[s],
    bassInst: 'upright',
    comp: { inst: 'epiano', pat: 'X.....x.....x...', vel: 0.42 },
    pad: true,
    leadInst: 'vibes',
    melody: parseMelody([
      'Ab5 . . . C6 . . . Eb6 . . . C6 . . .',
      'Bb5 . . . D6 . . . F6 . . . D6 . . .',
      'C6 . . Eb6 . . G6 . . . Eb6 . . C6 . .',
      'Bb5 . . . F5 . . . D6 . . . Bb5 . . .',
      'Ab5 . . . C6 . . . Eb6 . . . Ab6 . . .',
      'G6 . . F6 . . Eb6 . . . D6 . . C6 . .',
      'Bb5 . . . G5 . . . Eb5 . . . Bb5 . . .',
      'Ab5 - - - - - - - - - - - - - - -',
    ]),
    extra(inst, t, s, bar, loop, chord) {
      if (loop % 2 === 1 && s === 8) INST.bell(t, chord.notes[2] + 12, 0.35, 0.35, inst.pump);
    },
  },

  // a bright gallop for the horse race: D major, a gallop kick and a brass lead
  paddock: {
    title: 'Paddock Gallop',
    bpm: 124,
    swing: 0.04,
    bars: 8,
    chords: [
      { root: 50, third: 3, notes: [62, 66, 69, 74] },
      { root: 47, third: 3, notes: [59, 62, 66, 71] },
      { root: 43, third: 4, notes: [55, 59, 62, 67] },
      { root: 45, third: 3, notes: [57, 61, 64, 69] },
      { root: 50, third: 3, notes: [62, 66, 69, 74] },
      { root: 47, third: 3, notes: [59, 62, 66, 71] },
      { root: 43, third: 4, notes: [55, 59, 62, 67] },
      { root: 50, third: 3, notes: [62, 66, 69, 74] },
    ],
    drums: { kick: 'x..x..x.x..x..x.', snare: '....X.......X...', hat: 'x.x.x.x.x.x.x.x.', ohat: '..............o.', shaker: 'gggggggggggggggg' },
    bass: (c, nc, s) => ({ 0: [c.root, 2], 4: [c.root + 12, 1], 8: [c.root, 2], 12: [c.root + 7, 2] })[s],
    bassInst: 'bass',
    comp: { inst: 'pluck', pat: 'x.x.x.x.x.x.x.x.', vel: 0.5 },
    pad: false,
    leadInst: 'brass',
    melody: parseMelody([
      'D5 . F#5 . A5 . D6 . C#6 . A5 . F#5 . E5 .',
      'G5 . B5 . D6 . B5 . A5 . F#5 . D5 - . .',
      'A5 . C#6 . E6 . C#6 . B5 . G5 . E5 . - .',
      'D6 . C#6 . B5 . A5 . G5 . F#5 . E5 . D5 .',
      'A5 . B5 . C#6 . D6 . E6 . D6 . C#6 . A5 .',
      'F#5 . A5 . D6 . F#6 . E6 . D6 . C#6 . A5 .',
      'B5 . D6 . F#6 . D6 . B5 . G5 . A5 - . .',
      'D5 . F#5 . A5 . D6 . A5 . F#5 . D5 - - .',
    ]),
    extra(inst, t, s, bar, loop, chord) {
      if (s === 0 && loop % 2 === 1) INST.brass(t, chord.notes[0] + 12, 0.3, 0.6, inst.pump);
    },
  },

  // driving arcade electro, A minor
  gem: {
    title: 'Gem Rush Anthem',
    bpm: 126,
    swing: 0.03,
    bars: 8,
    pump: 0.42,
    chords: [
      { root: 45, notes: [57, 60, 64] },
      { root: 41, notes: [53, 57, 60] },
      { root: 48, notes: [60, 64, 67] },
      { root: 43, notes: [55, 59, 62] },
      { root: 45, notes: [57, 60, 64] },
      { root: 41, notes: [53, 57, 60] },
      { root: 43, notes: [55, 59, 62] },
      { root: 40, notes: [52, 56, 59, 62] },
    ],
    drums: { kick: 'x...x...x...x...', clap: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.', ohat: '..o...o...o...o.', shaker: 'g.g.g.g.g.g.g.g.' },
    bass: (c, nc, s) => (s % 2 === 0 ? [c.root + (s % 8 === 6 ? 12 : 0), 1] : null),
    bassInst: 'bass',
    pad: true,
    leadInst: 'lead',
    arp: (c, s) => (s % 2 === 0 ? c.notes[(s >> 1) % c.notes.length] + (s % 8 >= 4 ? 24 : 12) : null),
    melody: parseMelody([
      'A5 . . . C6 . E6 . D6 . C6 . A5 . . .',
      'F5 . . . A5 . C6 . A5 . F5 . . . . .',
      'G5 . . . C6 . E6 . G6 . E6 . C6 . . .',
      'D6 . . . B5 . G5 . B5 . D6 - - . . .',
      'A5 . C6 . E6 . A6 . G6 . E6 . C6 . A5 .',
      'F6 . E6 . C6 . A5 . C6 . F6 - - . . .',
      'G6 . D6 . B5 . G5 . D5 . G5 - - . . .',
      'E6 . . . D6 . B5 . G#5 . . . B5 . E6 .',
    ]),
  },

  // the Gem Rush anthem, faster, for the HD machine (same key and pattern, 134 bpm)
  gemhd: {
    title: 'Gem Rush HD Anthem',
    bpm: 134,
    swing: 0.03,
    bars: 8,
    pump: 0.42,
    chords: [
      { root: 45, notes: [57, 60, 64] },
      { root: 41, notes: [53, 57, 60] },
      { root: 48, notes: [60, 64, 67] },
      { root: 43, notes: [55, 59, 62] },
      { root: 45, notes: [57, 60, 64] },
      { root: 41, notes: [53, 57, 60] },
      { root: 43, notes: [55, 59, 62] },
      { root: 40, notes: [52, 56, 59, 62] },
    ],
    drums: { kick: 'x...x...x...x...', clap: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.', ohat: '..o...o...o...o.', shaker: 'g.g.g.g.g.g.g.g.' },
    bass: (c, nc, s) => (s % 2 === 0 ? [c.root + (s % 8 === 6 ? 12 : 0), 1] : null),
    bassInst: 'bass',
    pad: true,
    leadInst: 'lead',
    arp: (c, s) => (s % 2 === 0 ? c.notes[(s >> 1) % c.notes.length] + (s % 8 >= 4 ? 24 : 12) : null),
    melody: parseMelody([
      'A5 . . . C6 . E6 . D6 . C6 . A5 . . .',
      'F5 . . . A5 . C6 . A5 . F5 . . . . .',
      'G5 . . . C6 . E6 . G6 . E6 . C6 . . .',
      'D6 . . . B5 . G5 . B5 . D6 - - . . .',
      'A5 . C6 . E6 . A6 . G6 . E6 . C6 . A5 .',
      'F6 . E6 . C6 . A5 . C6 . F6 - - . . .',
      'G6 . D6 . B5 . G5 . D5 . G5 - - . . .',
      'E6 . . . D6 . B5 . G#5 . . . B5 . E6 .',
    ]),
  },

  // Gem Rush's other tunes (art lane, 2026-11-23): a bright G-major march and a shuffle. Gem Rush picks one at random when it opens (trackFor).
  gemcrown: {
    title: 'Crown Rush',
    gain: 0.7, // set by the feel lane (a minimal change to the art lane's tune): a full-loop mean reads about 0.39 at full gain
    bpm: 132,
    swing: 0.04,
    bars: 8,
    pump: 0.35,
    chords: [
      { root: 43, notes: [55, 59, 62] },
      { root: 40, notes: [52, 55, 59] },
      { root: 48, notes: [55, 60, 64] },
      { root: 38, notes: [50, 54, 57] },
      { root: 43, notes: [55, 59, 62] },
      { root: 40, notes: [52, 55, 59] },
      { root: 48, notes: [55, 60, 64] },
      { root: 38, notes: [50, 54, 57] },
    ],
    drums: { kick: 'x.......x...x...', snare: '....X.......X...', hat: 'x.x.x.x.x.x.x.x.', ohat: '..o...o...o...o.', shaker: 'g.g.g.g.g.g.g.g.' },
    bass: (c, nc, s) => (s % 4 === 0 ? [c.root, 2] : s % 4 === 2 ? [c.root + 12, 1] : null),
    bassInst: 'upright',
    comp: { inst: 'epiano', vel: 0.42, pat: 'X...X...X...X...' },
    leadInst: 'marimba',
    arp: (c, s) => (s % 4 === 2 ? c.notes[(s >> 2) % c.notes.length] + 24 : null),
    melody: parseMelody([
      'G5 . B5 . D6 . B5 . G5 . A5 . B5 . . .',
      'E5 . G5 . B5 . G5 . E5 . G5 . A5 . . .',
      'C6 . . . B5 . A5 . G5 . A5 . C6 - - .',
      'D6 . B5 . D6 . E6 . D6 . B5 . A5 . G5 .',
      'D5 . . . G5 . B5 . D6 . B5 . G5 . . .',
      'E5 . G5 . B5 . E6 . D6 . B5 . G5 . E5 .',
      'C6 . B5 . A5 . G5 . A5 . C6 - - . . .',
      'D5 . . . D6 . B5 . A5 . G5 . D5 - - .',
    ]),
  },
  // Gem Rush's shuffle (art lane, 2026-11-23): seventh chords, a vibes lead and a swung ride
  gemjackpot: {
    title: 'Jackpot Swing',
    gain: 0.55, // set by the feel lane (a minimal change to the art lane's tune): a fresh page reads about 0.48 at full gain
    bpm: 112,
    swing: 0.2,
    bars: 8,
    pump: 0,
    chords: [
      { root: 38, notes: [50, 53, 57, 60] },
      { root: 43, notes: [55, 59, 62, 65] },
      { root: 36, notes: [48, 51, 55, 58] },
      { root: 41, notes: [53, 57, 60, 63] },
      { root: 46, notes: [58, 62, 65, 69] },
      { root: 45, notes: [57, 61, 64, 67] },
      { root: 38, notes: [50, 53, 57, 60] },
      { root: 43, notes: [55, 59, 62, 65] },
    ],
    drums: { kick: 'x.......x.......', snare: '....X.......X...', hat: 'x.x.x.x.x.x.x.x.', shaker: 'g.g.g.g.g.g.g.g.', rim: '....r.......r...' },
    bass: (c, nc, s) => (s % 4 === 0 ? [c.root, 2] : s % 4 === 2 ? [c.root + 7, 1] : null),
    bassInst: 'upright',
    comp: { inst: 'epiano', vel: 0.4, pat: '..X...X...X..X..' },
    leadInst: 'vibes',
    melody: parseMelody([
      'A5 . . C6 . D6 . C6 . A5 . F5 . . . .',
      'B5 . D6 . F6 . D6 . B5 . . G5 . . . .',
      'C6 . D#6 . G5 . C6 . A#5 . G5 . . . . .',
      'A5 . C6 . E6 . A5 . C6 . D6 - - . . .',
      'D6 . . . F6 . D6 . A#5 . . . D6 - - .',
      'E6 . C#6 . A5 . C#6 . E6 . G6 . E6 . . .',
      'F6 . . . D6 . C6 . A5 . . . F5 . A5 .',
      'G5 . B5 . D6 . F6 . D6 . B5 . G5 . D5 .',
    ]),
  },
  // Gem Rush's fast tune (art lane, 2026-11-23): four on the floor in E minor, with a pumping bass and a pluck arpeggio
  gemstomp: {
    title: 'Star Scatter Stomp',
    bpm: 150,
    swing: 0,
    bars: 8,
    pump: 0.5,
    chords: [
      { root: 40, notes: [52, 55, 59] },
      { root: 48, notes: [55, 60, 64] },
      { root: 43, notes: [55, 59, 62] },
      { root: 38, notes: [50, 54, 57] },
      { root: 40, notes: [52, 55, 59] },
      { root: 48, notes: [55, 60, 64] },
      { root: 45, notes: [57, 60, 64] },
      { root: 47, notes: [59, 63, 66, 69] },
    ],
    drums: { kick: 'x...x...x...x...', clap: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.', ohat: '..o...o...o...o.' },
    bass: (c, nc, s) => (s % 2 === 0 ? [c.root + (s % 8 === 6 ? 12 : 0), 1] : null),
    bassInst: 'bass',
    pad: false,
    leadInst: 'lead',
    arp: (c, s) => (s % 2 === 1 ? c.notes[(s >> 1) % c.notes.length] + 12 : null),
    melody: parseMelody([
      'E5 . G5 . B5 . E6 . D6 . B5 . G5 . E5 .',
      'C6 . B5 . G5 . C6 . B5 . G5 . E5 . . .',
      'G5 . B5 . D6 . G6 - - . D6 . B5 . G5 .',
      'F#5 . A5 . C6 . A5 . F#5 . E5 . . . . .',
      'E6 . D6 . B5 . G5 . E5 . G5 . B5 . . .',
      'C6 . . . B5 . A5 . G5 . A5 . C6 - - .',
      'D6 . B5 . G5 . D5 . E5 . G5 . B5 . E5 .',
      'B5 . D6 . F#6 - - . E6 . D6 . B5 - - .',
    ]),
  },
  // Gem Rush's lounge tune (art lane, 2026-11-23): slow D-minor sevenths with a soft pad, a bell lead and a brushed rim
  gemvelvet: {
    title: 'Velvet Crown',
    gain: 1.18, // 1 until 2026-12-13: once notes kept their fade (see adsr) tools/playtest/tracks.cjs read this loop at 0.2 to 0.211, on the guard's lower limit of 0.2; it now reads 0.236 and 0.241
    bpm: 84,
    swing: 0.12,
    bars: 8,
    pump: 0,
    chords: [
      { root: 38, notes: [50, 53, 57, 60] },
      { root: 46, notes: [58, 62, 65, 69] },
      { root: 43, notes: [55, 58, 62, 65] },
      { root: 45, notes: [57, 61, 64, 67] },
      { root: 38, notes: [50, 53, 57, 60] },
      { root: 46, notes: [58, 62, 65, 69] },
      { root: 41, notes: [53, 57, 60, 64] },
      { root: 45, notes: [57, 61, 64, 67] },
    ],
    drums: { kick: 'x.......x.......', rim: '..r.....r.r.....', ohat: '..o...o...o...o.', shaker: 'g.g.g.g.g.g.g.g.' },
    bass: (c, nc, s) => (s === 0 ? [c.root, 4] : s === 8 ? [c.root + 7, 3] : null),
    bassInst: 'upright',
    comp: { inst: 'epiano', vel: 0.36, pat: 'X.......X.......' },
    pad: true,
    leadInst: 'bell',
    melody: parseMelody([
      'D5 . . F5 . A5 . . C6 . A5 . F5 . . .',
      'A#5 . D6 . F6 . . D6 . A#5 . . G5 . . .',
      'G5 . . A#5 . D6 . . C6 . A#5 . G5 . . .',
      'E6 . C#6 . A5 . . G5 . A5 - - . . . .',
      'F6 . . D6 . C6 . A5 . . . F5 . D5 . .',
      'D6 . A#5 . F5 . . G5 . A#5 . D6 - - . .',
      'A5 . . F5 . C6 . E6 . C6 . A5 . . . .',
      'C#6 . E6 . G6 . E6 . C#6 . A5 - - . . .',
    ]),
  },
  // bright arcade pulse, C major: for the free-play games (Gem Stack, Coin Pusher)
  arcade: {
    title: 'Coin Rush',
    bpm: 138,
    swing: 0,
    bars: 8,
    pump: 0.5,
    chords: [
      { root: 48, notes: [60, 64, 67] },
      { root: 45, notes: [57, 60, 64] },
      { root: 53, notes: [65, 69, 72] },
      { root: 55, notes: [67, 71, 74] },
      { root: 48, notes: [60, 64, 67] },
      { root: 45, notes: [57, 60, 64] },
      { root: 53, notes: [65, 69, 72] },
      { root: 55, notes: [67, 71, 74] },
    ],
    drums: { kick: 'x...x...x...x...', clap: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.', ohat: '..o...o...o...o.', shaker: 'g.g.g.g.g.g.g.g.' },
    bass: (c, nc, s) => (s % 4 === 0 ? [c.root, 1] : s % 4 === 2 ? [c.root + 7, 1] : null),
    bassInst: 'bass',
    leadInst: 'lead',
    arp: (c, s) => (s % 2 === 1 ? c.notes[(s >> 1) % c.notes.length] + 12 : null),
    melody: parseMelody([
      'C5 . E5 . G5 . C6 . G5 . E5 . C5 . . .',
      'D5 . E5 . G5 . A5 . G5 . E5 . D5 . C5 - -',
      'A4 . C5 . E5 . A5 . E5 . C5 . A4 . . .',
      'G4 . A4 . C5 . E5 - - . D5 . C5 . A4 .',
      'F5 . A5 . C6 . A5 . F5 . A5 . C6 . . .',
      'G5 . B5 . D6 . B5 . G5 . D5 . G5 - - .',
      'E5 . G5 . C6 . G5 . E5 . C5 - - . . .',
      'G5 . D5 . B4 . D5 . G4 . B4 . D5 - - .',
    ]),
  },

  // heist funk, D minor
  vault: {
    title: 'Vault Heist',
    gain: 0.75, // a fresh page reads about 0.19 at 0.55
    bpm: 112,
    swing: 0.12,
    bars: 8,
    chords: [
      { root: 50, third: 3, notes: [62, 65, 69, 72] },
      { root: 50, third: 3, notes: [62, 65, 69, 72] },
      { root: 43, third: 3, notes: [58, 62, 65, 67] },
      { root: 45, third: 4, notes: [61, 64, 67, 69] },
      { root: 50, third: 3, notes: [62, 65, 69, 72] },
      { root: 46, third: 4, notes: [58, 62, 65, 70] },
      { root: 43, third: 3, notes: [58, 62, 65, 67] },
      { root: 45, third: 4, notes: [61, 64, 67, 69] },
    ],
    drums: { kick: 'x.....x.x.x.....', snare: '....X.......X..g', hat: 'x.x.x.x.x.x.x.x.', ohat: '..............o.', rim: '..g..g..g..g..g.' },
    conga: 'g..x..g..x..g.x.',
    bass: (c, nc, s) => ({ 0: [c.root, 2], 3: [c.root, 1], 6: [c.root + c.third, 1], 8: [c.root + 5, 2], 10: [c.root + 7, 1], 12: [c.root + 5, 1], 14: [c.root + c.third, 1] })[s],
    bassInst: 'bass',
    comp: { inst: 'brass', pat: 'X..x..x.....x...', vel: 0.8, up: 12 },
    leadInst: 'marimba',
    melody: parseMelody([
      'D5 . F5 . A5 . . G5 . F5 . . D5 . . .',
      'C5 . D5 . F5 . . . . . A5 - - . . .',
      'G5 . Bb5 . D6 . . C6 . Bb5 . . G5 . . .',
      'E5 . G5 . A5 . . C#6 . A5 . . G5 . . .',
      'D5 . F5 . A5 . D6 . C6 . A5 . F5 . D5 .',
      'D6 . . C6 . Bb5 . . A5 . . F5 . . . .',
      'G5 . Bb5 . D6 . F6 . D6 . Bb5 . G5 . . .',
      'A5 . . . E5 . G5 . A5 . C#6 . E6 - - .',
    ]),
    extra(inst, t, s, bar, loop, chord) {
      if (loop % 2 === 1 && s % 8 === 4) INST.bell(t, chord.notes[2] + 12, 0.4, 0.45, inst.pump);
    },
  },

  // Vault Heist at a faster pace, for the Hold & Win bonus (the same pattern, 140 bpm)
  vaultbonus: {
    title: 'Hold and Win',
    gain: 0.65, // a fresh page reads about 0.19 at 0.5
    bpm: 140,
    swing: 0.12,
    bars: 8,
    chords: [
      { root: 50, third: 3, notes: [62, 65, 69, 72] },
      { root: 50, third: 3, notes: [62, 65, 69, 72] },
      { root: 43, third: 3, notes: [58, 62, 65, 67] },
      { root: 45, third: 4, notes: [61, 64, 67, 69] },
      { root: 50, third: 3, notes: [62, 65, 69, 72] },
      { root: 46, third: 4, notes: [58, 62, 65, 70] },
      { root: 43, third: 3, notes: [58, 62, 65, 67] },
      { root: 45, third: 4, notes: [61, 64, 67, 69] },
    ],
    drums: { kick: 'x.....x.x.x.....', snare: '....X.......X..g', hat: 'x.x.x.x.x.x.x.x.', ohat: '..............o.', rim: '..g..g..g..g..g.' },
    conga: 'g..x..g..x..g.x.',
    bass: (c, nc, s) => ({ 0: [c.root, 2], 3: [c.root, 1], 6: [c.root + c.third, 1], 8: [c.root + 5, 2], 10: [c.root + 7, 1], 12: [c.root + 5, 1], 14: [c.root + c.third, 1] })[s],
    bassInst: 'bass',
    comp: { inst: 'brass', pat: 'X..x..x.....x...', vel: 0.8, up: 12 },
    leadInst: 'marimba',
    melody: parseMelody([
      'D5 . F5 . A5 . . G5 . F5 . . D5 . . .',
      'C5 . D5 . F5 . . . . . A5 - - . . .',
      'G5 . Bb5 . D6 . . C6 . Bb5 . . G5 . . .',
      'E5 . G5 . A5 . . C#6 . A5 . . G5 . . .',
      'D5 . F5 . A5 . D6 . C6 . A5 . F5 . D5 .',
      'D6 . . C6 . Bb5 . . A5 . . F5 . . . .',
      'G5 . Bb5 . D6 . F6 . D6 . Bb5 . G5 . . .',
      'A5 . . . E5 . G5 . A5 . C#6 . E6 - - .',
    ]),
    extra(inst, t, s, bar, loop, chord) {
      if (loop % 2 === 1 && s % 8 === 4) INST.bell(t, chord.notes[2] + 12, 0.4, 0.45, inst.pump);
    },
  },

  // smooth lounge swing, F major (for the tables)
  lounge: {
    title: 'Velvet Table',
    bpm: 88,
    swing: 0.27,
    bars: 8,
    chords: [
      { root: 41, third: 4, notes: [57, 60, 64, 65] },
      { root: 38, third: 3, notes: [57, 60, 62, 65] },
      { root: 43, third: 3, notes: [58, 62, 65, 67] },
      { root: 48, third: 4, notes: [58, 60, 64, 67] },
      { root: 41, third: 4, notes: [57, 60, 64, 65] },
      { root: 46, third: 4, notes: [58, 62, 65, 69] },
      [{ root: 43, third: 3, notes: [58, 62, 65, 67] }, { root: 48, third: 4, notes: [58, 60, 64, 67] }],
      { root: 41, third: 4, notes: [57, 60, 64, 65] },
    ],
    drums: { kick: 'g.......g.......', snare: '....g.......g...', hat: 'x.x.x.x.x.x.x.x.' },
    bass: (c, nc, s) => ({ 0: [c.root, 3], 4: [c.root + c.third, 3], 8: [c.root + 7, 3], 12: [nc.root + (nc.root > c.root ? -1 : 1), 3] })[s],
    bassInst: 'upright',
    comp: { inst: 'epiano', pat: 'X.....x....x....', vel: 0.5 },
    pad: true,
    leadInst: 'vibes',
    melody: parseMelody([
      'A5 . . . . . G5 . F5 . . . E5 . . .',
      'D5 . . F5 . . A5 - - - . . . . . .',
      'G5 . . . Bb5 . . D6 - - - . C6 . Bb5 .',
      'G5 . . . E5 . . . . . G5 - - . . .',
      'A5 . . . C6 . . A5 . . F5 . . . A5 .',
      'D6 . . . Bb5 . . . A5 - - - . . . .',
      'G5 . . Bb5 . . D6 . . . E5 . . G5 . .',
      'F5 - - - - - . . . . . . . . . .',
    ]),
    extra(inst, t, s, bar, loop, chord) {
      if (loop % 2 === 1 && s === 6) INST.bell(t, chord.notes[3] + 12, 0.4, 0.4, inst.pump);
    },
  },
  // a quick hand game for Rock Paper Scissors: a bright, bouncy G major with a plucked comp and a light bell (item 178)
  rps: {
    title: 'Hand Game',
    bpm: 112,
    gain: 0.65, // item 178: a full-loop mean reads about 0.43 at full gain, above the band; this brings it to about 0.28
    swing: 0.12,
    bars: 8,
    chords: [
      { root: 43, third: 4, notes: [55, 59, 62, 67] },
      { root: 40, third: 3, notes: [52, 55, 59, 64] },
      { root: 36, third: 4, notes: [48, 52, 55, 60] },
      { root: 38, third: 4, notes: [50, 54, 57, 62] },
      { root: 43, third: 4, notes: [55, 59, 62, 67] },
      { root: 40, third: 3, notes: [52, 55, 59, 64] },
      [{ root: 36, third: 4, notes: [48, 52, 55, 60] }, { root: 38, third: 4, notes: [50, 54, 57, 62] }],
      { root: 43, third: 4, notes: [55, 59, 62, 67] },
    ],
    drums: { kick: 'g.....g...g.....', snare: '....g.......g...', hat: 'x.x.x.x.x.x.x.x.' },
    bass: (c, nc, s) => ({ 0: [c.root, 2], 6: [c.root + 7, 2], 8: [c.root + c.third, 2], 14: [c.root + 7, 2] })[s],
    bassInst: 'upright',
    comp: { inst: 'epiano', pat: 'x.x.x.x.x.x.x.x.', vel: 0.4 },
    pad: false,
    leadInst: 'vibes',
    melody: parseMelody([
      'E5 . G5 . A5 . G5 . B5 . A5 . G5 . E5 .',
      'D5 . G5 . A5 . C6 . B5 . G5 . A5 . D5 .',
      'E5 . G5 . B5 . D6 . C6 . B5 . A5 . G5 .',
      'C5 . E5 . G5 . A5 . G5 . E5 . C5 . D5 .',
      'E5 . G5 . A5 . G5 . B5 . A5 . G5 . E5 .',
      'D5 . G5 . A5 . C6 . B5 . G5 . A5 . D5 .',
      'E5 . G5 . B5 . D6 . C6 . B5 . A5 - - -',
      'G5 - - - - - - - - - - - - - - -',
    ]),
    extra(inst, t, s, bar, loop, chord) {
      if (s === 10 && bar % 4 === 3) INST.bell(t, chord.notes[1] + 12, 0.3, 0.35, inst.pump);
    },
  },
  // a stepping loop for Random Walk: a steady bass that steps like the walk, a soft D minor (item 179)
  walk: {
    title: 'Ladder Walk',
    gain: 0.7, // item 179: the first setting; measured by tracks.cjs --all
    bpm: 96,
    swing: 0.2,
    bars: 8,
    chords: [
      { root: 38, third: 3, notes: [50, 53, 57, 62] },
      { root: 34, third: 4, notes: [46, 50, 53, 58] },
      { root: 41, third: 4, notes: [53, 57, 60, 65] },
      { root: 36, third: 4, notes: [48, 52, 55, 60] },
      { root: 38, third: 3, notes: [50, 53, 57, 62] },
      { root: 43, third: 3, notes: [55, 58, 62, 67] },
      [{ root: 45, third: 4, notes: [57, 61, 64, 69] }, { root: 38, third: 3, notes: [50, 53, 57, 62] }],
      { root: 38, third: 3, notes: [50, 53, 57, 62] },
    ],
    drums: { kick: 'g.......g...g...', snare: '....g.......g...', hat: 'x.x.x.x.x.x.x.x.' },
    bass: (c, nc, s) => ({ 0: [c.root, 2], 4: [c.root + 7, 2], 8: [c.root + c.third, 2], 12: [c.root + 7, 2] })[s],
    bassInst: 'upright',
    comp: { inst: 'epiano', pat: 'X...x...X...x...', vel: 0.4 },
    pad: false,
    leadInst: 'vibes',
    melody: parseMelody([
      'D5 . E5 . F5 . E5 . D5 . C5 . D5 . - -',
      'Bb4 . C5 . D5 . C5 . Bb4 . A4 . Bb4 . - -',
      'F5 . G5 . A5 . G5 . F5 . E5 . F5 . - -',
      'G5 . A5 . Bb5 . A5 . G5 . F5 . E5 . D5 .',
      'D5 . E5 . F5 . E5 . D5 . C5 . D5 . - -',
      'Bb4 . C5 . D5 . C5 . Bb4 . A4 . Bb4 . - -',
      'D5 . F5 . A5 . F5 . D5 - - - - - - -',
      'D5 - - - - - - - - - - - - - - -',
    ]),
    extra(inst, t, s, bar, loop, chord) {
      if (s === 6 && bar % 2 === 1) INST.bell(t, chord.notes[2] + 12, 0.25, 0.3, inst.pump);
    },
  },
  // a shuffle for Two From the Bag: six balls, a draw, a bright A minor with a swung hat and a plucked comp (item 180)
  bag: {
    title: 'Bag Draw',
    gain: 0.7, // item 180: the first setting; measured by tracks.cjs --all
    bpm: 104,
    swing: 0.25,
    bars: 8,
    chords: [
      { root: 45, third: 3, notes: [57, 60, 64, 69] },
      { root: 41, third: 4, notes: [53, 57, 60, 65] },
      { root: 36, third: 4, notes: [48, 52, 55, 60] },
      { root: 43, third: 4, notes: [55, 59, 62, 67] },
      { root: 45, third: 3, notes: [57, 60, 64, 69] },
      { root: 38, third: 3, notes: [50, 53, 57, 62] },
      [{ root: 40, third: 4, notes: [52, 56, 59, 64] }, { root: 45, third: 3, notes: [57, 60, 64, 69] }],
      { root: 45, third: 3, notes: [57, 60, 64, 69] },
    ],
    drums: { kick: 'g.....g.g.....g.', snare: '....g.......g...', hat: 'x.x.x.x.x.x.x.x.' },
    bass: (c, nc, s) => ({ 0: [c.root, 2], 6: [c.root + 7, 2], 8: [c.root + c.third, 2], 12: [c.root + 7, 2] })[s],
    bassInst: 'upright',
    comp: { inst: 'epiano', pat: 'x..x..x..x..x...', vel: 0.4 },
    pad: false,
    leadInst: 'vibes',
    melody: parseMelody([
      'A4 . C5 . E5 . C5 . A4 . G4 . A4 - - -',
      'F4 . A4 . C5 . A4 . F4 . E4 . F4 - - -',
      'E4 . G4 . C5 . G4 . E4 . D4 . C4 - - -',
      'G4 . B4 . D5 . B4 . G4 . F4 . G4 - - -',
      'A4 . C5 . E5 . C5 . A4 . G4 . A4 - - -',
      'D4 . F4 . A4 . F4 . D4 . C4 . D4 - - -',
      'E4 . G4 . B4 . D5 . B4 . G4 . E4 . . .',
      'A4 - - - - - - - - - - - - - - -',
    ]),
    extra(inst, t, s, bar, loop, chord) {
      if (s === 10 && bar % 4 === 1) INST.bell(t, chord.notes[1] + 12, 0.3, 0.35, inst.pump);
    },
  },

  // Gumdrop Falls (art lane, 2026-12-13, the owner's cascade slot): a bouncy music-box tune in F major, marimba over off-beat chords
  candy: {
    title: 'Gumdrop Falls',
    gain: 0.7, // 0.57 until 2026-12-13: once notes kept their fade (see adsr) tools/playtest/tracks.cjs read this loop at 0.19 to 0.196, on the guard's lower limit of 0.2; it now reads 0.234 and 0.24
    bpm: 118,
    swing: 0.14,
    bars: 8,
    chords: [
      { root: 41, third: 4, notes: [60, 65, 69, 72] },
      { root: 36, third: 4, notes: [60, 64, 67, 72] },
      { root: 38, third: 3, notes: [62, 65, 69, 74] },
      { root: 46, third: 4, notes: [62, 65, 70, 74] },
      { root: 41, third: 4, notes: [60, 65, 69, 72] },
      { root: 43, third: 3, notes: [62, 67, 70, 74] },
      { root: 36, third: 4, notes: [60, 64, 67, 72] },
      [{ root: 36, third: 4, notes: [60, 64, 67, 72] }, { root: 36, third: 4, notes: [58, 64, 67, 72] }],
    ],
    drums: { kick: 'x.....x.x.......', clap: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.', shaker: '.g.g.g.g.g.g.g.g', rim: '..g.......g..g..' },
    bass: (c, nc, s) => ({ 0: [c.root, 2], 3: [c.root + 12, 1], 6: [c.root + 7, 2], 8: [c.root, 2], 11: [c.root + 12, 1], 14: [nc.root + 12, 1] })[s],
    bassInst: 'bass',
    comp: { inst: 'epiano', pat: '..x...x...x...x.', vel: 0.34 },
    pad: false,
    arp: (c, s) => (s % 4 === 1 ? c.notes[(s >> 2) % 4] + 12 : null),
    leadInst: 'marimba',
    melody: parseMelody([
      'A5 . C6 . A5 . F5 . G5 . A5 . C6 - . .',
      'G5 . E5 . C5 . E5 . G5 - - . E5 . D5 .',
      'F5 . A5 . D6 . A5 . F5 . A5 . D6 - . .',
      'D6 . Bb5 . F5 . Bb5 . D6 - - . C6 . Bb5 .',
      'A5 . C6 . F6 . C6 . A5 . C6 . F6 - . .',
      'G5 . Bb5 . D6 . Bb5 . G5 . A5 . Bb5 - . .',
      'C6 . . G5 . . E5 . G5 . . C6 . . E6 .',
      'D6 . C6 . Bb5 . G5 . E5 - - . . . . .',
    ]),
    extra(inst, t, s, bar, loop, chord) {
      if (s === 0 && bar % 2 === 0) INST.bell(t, chord.notes[3] + 12, 0.4, 0.4, inst.pump);
      if (loop % 2 === 1 && s === 10) INST.bell(t, chord.notes[1] + 24, 0.3, 0.3, inst.pump);
    },
  },

  // Gumdrop Falls' free spins: the same tune a tone up (G major) and faster, four on the floor with brass stabs
  candyfree: {
    title: 'Sugar Rush',
    gain: 0.75, // 0.63 until 2026-12-13: once notes kept their fade (see adsr) tools/playtest/tracks.cjs read this loop at 0.193 to 0.209, on the guard's lower limit of 0.2; it now reads 0.232 and 0.236
    bpm: 134,
    swing: 0.1,
    bars: 8,
    pump: 0.8,
    chords: [
      { root: 43, third: 4, notes: [62, 67, 71, 74] },
      { root: 38, third: 4, notes: [62, 66, 69, 74] },
      { root: 40, third: 3, notes: [64, 67, 71, 76] },
      { root: 36, third: 4, notes: [64, 67, 72, 76] },
      { root: 43, third: 4, notes: [62, 67, 71, 74] },
      { root: 45, third: 3, notes: [64, 69, 72, 76] },
      { root: 38, third: 4, notes: [62, 66, 69, 74] },
      [{ root: 38, third: 4, notes: [62, 66, 69, 74] }, { root: 38, third: 4, notes: [60, 66, 69, 74] }],
    ],
    drums: { kick: 'x...x...x...x...', clap: '....X.......X...', hat: '..x...x...x...x.', ohat: '..............o.', shaker: 'gggggggggggggggg' },
    bass: (c, nc, s) => ({ 0: [c.root, 1], 2: [c.root + 12, 1], 4: [c.root, 1], 6: [c.root + 12, 1], 8: [c.root, 1], 10: [c.root + 12, 1], 12: [c.root + 7, 1], 14: [nc.root + 12, 1] })[s],
    bassInst: 'bass',
    comp: { inst: 'brass', pat: 'X.....x...x.....', vel: 0.5, up: 12 },
    pad: false,
    arp: (c, s) => (s % 2 === 1 ? c.notes[(s >> 1) % 4] + 12 : null),
    leadInst: 'marimba',
    melody: parseMelody([
      'B5 . D6 . B5 . G5 . A5 . B5 . D6 - . .',
      'A5 . F#5 . D5 . F#5 . A5 - - . F#5 . E5 .',
      'G5 . B5 . E6 . B5 . G5 . B5 . E6 - . .',
      'E6 . C6 . G5 . C6 . E6 - - . D6 . C6 .',
      'B5 . D6 . G6 . D6 . B5 . D6 . G6 - . .',
      'A5 . C6 . E6 . C6 . A5 . B5 . C6 - . .',
      'D6 . . A5 . . F#5 . A5 . . D6 . . F#6 .',
      'E6 . D6 . C6 . A5 . F#5 - - . . . . .',
    ]),
    extra(inst, t, s, bar, loop, chord) {
      if (s % 8 === 0) INST.bell(t, chord.notes[3] + 12, 0.3, 0.4, inst.pump);
    },
  },
};

// ---------------------------------------------------------------------------------------------
// game families: the shared lounge track is split by what the game is
// ---------------------------------------------------------------------------------------------
// About 100 games share the lounge track. main.js passes each game's id and its track here; card games get the card-room
// ballad, dice and coin games the dice-hall tune, and anything else keeps the track it was given. Cards are tested
// first, and "ace" must not match inside "faces" (the die-face games).
const FAMILIES = [
  // single games and boosts, matched exactly (item 177): the free-play games share the arcade loop, a boost plays its base game's loop
  [/^rps(boost)?$/, 'rps'], // Rock Paper Scissors and its boost: the Hand Game loop (item 178)
  [/^(walk|edgewalk)(boost)?$/, 'walk'], // Random Walk and Edge Walk, with their boosts: the Ladder Walk loop (items 179, 180)
  [/^twobag(boost)?$/, 'bag'], // Two From the Bag and its boost: the Bag Draw loop (item 180)
  [/^(bingo|lottery|lockpick|memory)$/, 'arcade'],
  [/^minesboost$/, 'minefield'],
  [/^rouletteboost$/, 'redblack'],
  [/^pickthree(boost)?$/, 'keno'], // pick numbers, count the matches: the keno loop
  [/^vaultkey(boost)?$/, 'vault'], // find the key, then open a vault door
  [/coin|heads|tails|exactlytwo|firsttail|longestrun|rollflip/, 'cointoss'], // the coin games (Exactly Two counts three coins) get their own loop, before the dice rule
  [/overunder|luckyseven|sevenoreleven|hightotal|over14|oddtotal|thirteen|lowthree|lowdice|overunderboost/, 'totals'], // the total games
  [/bothbig|eitherbig|justonebig|bigdie|odddie|pairparity|anypair|allsame|alldiff|doubles|nosix|loneone|dicethirteen|quadheads|tripleheads|doubleheads|twofaces|threefaces|fourfaces|fivefaces|facepick|doublepick|triplepick/, 'patterns'], // the face-matching games
  [/threecard|fivecard|plus3|threecolor|letitride|flush|samesuit|samecolor|suithunt|acehunt|aceorking|aces5|twinorsuit|doubleace|samehalf|bothblack/, 'poker'], // the poker-style card games
  [/(?<!f)ace|card|suit|baccarat|blackjack|hilo|reddog|redfive|twin|flush|bothblack|samecolor|neighbour|bothhigh|bothlow|pickcolor|pickrank|dragontiger|starpair|topcard|^faces(boost)?$|^oddthree(boost)?$|^rising(boost)?$/, 'felt'], // Face Cards, Odd Three and Rising Three are card games, not dice
  [/twodice|diceduel|dicerun|sixsymbols|sixcount/, 'rally'], // the two-, three- and six-dice rolls get their own loop, before the general dice rule
  [/dice|repeatroll|sumtoten|topdie|newhigh|sixagain|die$|doubles|sicbo|craps|faces?|sixsymbols|sixcount|luckyseven|sevenoreleven|nosix|loneone|bothbig|eitherbig|justonebig|coin|heads|tails|exactlytwo|samehalf|overunder|chuckaluck|thirteen|hightotal|oddthree|over14|lowthree|oddtotal|pairparity|anypair|allsame|alldiff|rising/, 'tumble'],
];
// Gem Rush plays one of these tunes, picked at random each time the game opens (art lane, 2026-11-23)
const GEM_RUSH_TUNES = ['gem', 'gemcrown', 'gemjackpot', 'gemstomp', 'gemvelvet'];
export function trackFor(id, track) {
  const world = worldTrack(id); // the nine small slots each play their own world's loop
  if (world) return world;
  if (id === 'slots') return GEM_RUSH_TUNES[Math.floor(Math.random() * GEM_RUSH_TUNES.length)];
  if (track !== 'lounge') return track;
  for (const [re, name] of FAMILIES) if (re.test(id)) return name;
  return track;
}

// ---------------------------------------------------------------------------------------------
// scheduler
// ---------------------------------------------------------------------------------------------
const chordAt = (def, bar, s) => {
  const c = def.chords[bar];
  return Array.isArray(c) ? c[s < 8 ? 0 : 1] : c;
};

function playStep(inst) {
  const { def } = inst;
  const s = inst.step % 16;
  const bar = Math.floor(inst.step / 16) % def.bars;
  const loop = Math.floor(inst.step / (16 * def.bars));
  const t = inst.next;
  const sd = 60 / def.bpm / 4;
  const chord = chordAt(def, bar, s);
  const nextChord = chordAt(def, (bar + 1) % def.bars, 0);
  const bus = inst.bus;
  const D = def.drums;
  const vel = (c) => (c === 'X' ? 1 : c === 'g' ? 0.38 : c === 'o' ? 0.9 : 0.78);
  const hit = (name, pat, fn) => {
    const c = pat && pat[s];
    if (c && c !== '.') fn(t, vel(c), bus);
    return c && c !== '.';
  };
  const fill = bar === def.bars - 1 && s >= 12;
  if (hit('kick', D.kick, DRUM.kick) && def.pump) {
    inst.pump.gain.cancelScheduledValues(t);
    inst.pump.gain.setValueAtTime(def.pump, t);
    inst.pump.gain.linearRampToValueAtTime(1, t + sd * 2.4);
  }
  if (!fill) hit('snare', D.snare, DRUM.snare);
  else DRUM.snare(t, 0.4 + (s - 12) * 0.2, bus);
  hit('clap', D.clap, DRUM.clap);
  hit('hat', D.hat, DRUM.hat);
  hit('ohat', D.ohat, DRUM.ohat);
  hit('shaker', D.shaker, DRUM.shaker);
  hit('rim', D.rim, DRUM.rim);
  if (def.conga && def.conga[s] !== '.') DRUM.conga(t, vel(def.conga[s]), bus, s % 4 === 3);
  if (bar === 0 && s === 0 && loop > 0) DRUM.crash(t, 0.55, bus);

  const b = def.bass?.(chord, nextChord, s, bar, loop);
  if (b) INST[def.bassInst](t, b[0], b[1] * sd * 0.95, 0.9, bus);

  const cp = def.comp;
  if (cp && cp.pat[s] !== '.') {
    const v = cp.vel * (cp.pat[s] === 'X' ? 1 : 0.7);
    const dur = cp.inst === 'brass' ? sd * 1.4 : sd * (cp.pat[s] === 'X' ? 5 : 2.2);
    chord.notes.forEach((n, i) => INST[cp.inst](t + i * 0.006, n + (cp.up || 0), dur, v, inst.pump));
  }
  if (def.pad && s === 0) {
    const pc = chordAt(def, bar, 0);
    pc.notes.forEach((n) => INST.pad(t, n, sd * 15, 0.9, inst.pump));
  }
  if (def.arp) {
    const n = def.arp(chord, s);
    if (n != null) INST.pluck(t, n, sd, 0.85, inst.pump);
  }
  const mel = def.melody[bar][s];
  if (mel) INST[def.leadInst](t, mel.m, mel.len * sd * 0.9, 0.9, inst.pump);
  def.extra?.(inst, t, s, bar, loop, chord);

  // swung timing: odd sixteenths arrive late
  inst.step++;
  inst.next += sd * (s % 2 === 0 ? 1 + def.swing : 1 - def.swing);
}

function tick() {
  if (!ctx) return;
  for (const inst of instances) {
    if (inst.stopping) continue;
    while (inst.next < ctx.currentTime + 0.16) playStep(inst);
  }
}

function startTrack(name) {
  const def = TRACKS[name];
  if (!def || !ensure()) return;
  if (instances.some((i) => i.name === name && !i.stopping)) return;
  for (const old of instances) fadeOut(old);
  const bus = ctx.createGain();
  bus.gain.setValueAtTime(0.0001, ctx.currentTime);
  bus.gain.linearRampToValueAtTime(def.gain ?? 1, ctx.currentTime + 0.7); // a track may set its own gain to balance its loudness
  bus.connect(musicBus);
  const pump = ctx.createGain();
  pump.connect(bus);
  instances.push({ name, def, bus, pump, step: 0, next: ctx.currentTime + 0.1, stopping: false });
  delay.delayTime.setTargetAtTime((60 / def.bpm) * 0.75, ctx.currentTime, 0.05);
  if (!timer) timer = setInterval(tick, 30);
  notify();
}

function fadeOut(inst) {
  if (inst.stopping) return;
  inst.stopping = true;
  inst.bus.gain.cancelScheduledValues(ctx.currentTime);
  inst.bus.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.22);
  setTimeout(() => {
    inst.bus.disconnect();
    const i = instances.indexOf(inst);
    if (i >= 0) instances.splice(i, 1);
    if (!instances.length && timer) {
      clearInterval(timer);
      timer = 0;
    }
  }, 1800);
}

function stopMusic() {
  for (const i of instances) fadeOut(i);
}

// ---------------------------------------------------------------------------------------------
// sound effects
// ---------------------------------------------------------------------------------------------
const PENTA = [72, 74, 76, 79, 81, 84, 86, 88];
const SFX = {
  click(t) {
    tone(t, 0.03, fxBus, { type: 'triangle', f: 900, gain: 0.08, d: 0.025, s: 0.001, r: 0.01 });
  },
  chip(t) {
    noise(t, 0.04, fxBus, { freq: 3500, gain: 0.18 });
    tone(t, 0.05, fxBus, { f: 1800, slide: 900, gain: 0.1, d: 0.04, s: 0.001, r: 0.02 });
    tone(t + 0.035, 0.05, fxBus, { f: 2200, slide: 1100, gain: 0.07, d: 0.04, s: 0.001, r: 0.02 });
  },
  card(t) {
    noise(t, 0.09, fxBus, { type: 'bandpass', freq: 1200, sweep: 5000, q: 0.9, gain: 0.22 });
  },
  // sfx('spin', len) takes an optional length in seconds (default 0.7) so a caller can end it before its next effect
  spin(t, len = 0.7) {
    noise(t, len, fxBus, { type: 'bandpass', freq: 300, sweep: 2600, q: 1.1, gain: 0.2, a: 0.25, rev: 0.15 });
    tone(t, Math.min(0.6, len), fxBus, { type: 'sawtooth', f: 110, slide: 220, gain: 0.05, a: 0.2, d: 0.3, s: 0.2, r: 0.1, lp: 900 });
  },
  stop(t) {
    tone(t, 0.14, fxBus, { f: 150, slide: 55, gain: 0.45, d: 0.12, s: 0.001, r: 0.05 });
    noise(t, 0.04, fxBus, { freq: 2200, gain: 0.12 });
  },
  respin(t) {
    noise(t, 0.35, fxBus, { type: 'bandpass', freq: 500, sweep: 3200, q: 1.3, gain: 0.14, a: 0.12 });
  },
  coin(t) {
    tone(t, 0.12, fxBus, { f: 1568, gain: 0.15, d: 0.1, s: 0.001, r: 0.15, rev: 0.25 });
    tone(t + 0.05, 0.3, fxBus, { f: 2093, gain: 0.14, d: 0.25, s: 0.001, r: 0.25, rev: 0.3 });
  },
  chime(t, idx = 0) {
    const m = PENTA[Math.abs(idx | 0) % PENTA.length];
    INST.bell(t, m, 0.4, 0.8, fxBus);
  },
  win(t, n = 1) {
    const len = Math.min(8, 4 + (n | 0));
    for (let i = 0; i < len; i++) INST.bell(t + i * 0.085, PENTA[i % PENTA.length] - (i > 4 ? 0 : 0), 0.3, 0.8, fxBus);
    tone(t, 0.5, fxBus, { type: 'triangle', f: mtof(60), gain: 0.12, d: 0.4, s: 0.2, r: 0.3, rev: 0.3 });
  },
  lose(t) {
    tone(t, 0.25, fxBus, { type: 'triangle', f: 330, slide: 247, gain: 0.12, d: 0.2, s: 0.001, r: 0.1, rev: 0.2 });
    tone(t + 0.14, 0.35, fxBus, { type: 'triangle', f: 247, slide: 185, gain: 0.1, d: 0.3, s: 0.001, r: 0.1, rev: 0.2 });
  },
  bonus(t) {
    noise(t, 1.1, fxBus, { type: 'bandpass', freq: 400, sweep: 5000, q: 1.2, gain: 0.2, a: 0.5, rev: 0.3 });
    [60, 64, 67, 72].forEach((m, i) => INST.brass(t + 1.0 + i * 0.01, m, 0.7, 0.9, fxBus));
    INST.bell(t + 1.0, 96, 0.5, 0.8, fxBus);
  },
  big(t) {
    // fanfare: timpani roll into a brass arpeggio with bells
    for (let i = 0; i < 14; i++) tone(t + i * 0.055, 0.1, fxBus, { f: 110, slide: 80, gain: 0.12 + i * 0.012, d: 0.08, s: 0.001, r: 0.05 });
    const line = [60, 64, 67, 72, 76, 79, 84];
    line.forEach((m, i) => {
      INST.brass(t + 0.7 + i * 0.1, m, 0.28, 0.9, fxBus);
      INST.bell(t + 0.7 + i * 0.1, m + 12, 0.3, 0.7, fxBus);
    });
    [60, 64, 67, 72].forEach((m) => INST.brass(t + 1.5, m + 12, 1.4, 1, fxBus));
    INST.bell(t + 1.5, 100, 1.2, 0.9, fxBus);
    DRUM.crash(t + 1.5, 0.7, fxBus);
  },
  coins(t, n = 40) {
    const count = Math.min(26, Math.max(6, (n / 4) | 0));
    for (let i = 0; i < count; i++) {
      const at = t + Math.pow(i / count, 0.8) * 1.6 + Math.random() * 0.05;
      const hi = Math.random() < 0.5;
      tone(at, 0.1, fxBus, { f: hi ? 2093 : 1760 + Math.random() * 300, gain: 0.07 + Math.random() * 0.05, d: 0.08, s: 0.001, r: 0.12, rev: 0.3 });
    }
  },
  wheel(t, ms = 5000) {
    // decelerating wooden ticks, then the ball dropping into its pocket
    const total = ms / 1000;
    let at = 0;
    let rate = 15;
    while (at < total - 0.5) {
      tone(t + at, 0.03, fxBus, { type: 'square', f: 1500 + Math.random() * 200, gain: 0.05, d: 0.02, s: 0.001, r: 0.01 });
      at += 1 / rate;
      rate = Math.max(2.2, rate * 0.985);
    }
    tone(t + total - 0.35, 0.15, fxBus, { f: 260, slide: 110, gain: 0.3, d: 0.1, s: 0.001, r: 0.05 });
    for (let i = 0; i < 3; i++) tone(t + total - 0.2 + i * 0.07, 0.04, fxBus, { f: 700 - i * 150, gain: 0.12 - i * 0.03, d: 0.03, s: 0.001, r: 0.02 });
  },
  // a coin spinning in the air: quickening metallic ticks, then a ring when it lands
  flip(t) {
    let at = 0;
    let rate = 9;
    while (at < 0.8) {
      tone(t + at, 0.025, fxBus, { type: 'square', f: 2600 + Math.random() * 300, gain: 0.04, d: 0.02, s: 0.001, r: 0.01 });
      at += 1 / rate;
      rate *= 1.12;
    }
    INST.bell(t + 0.85, 84, 0.6, 0.7, fxBus);
  },
  // a dice tick: a short dry click, with a hint of wood
  tick(t) {
    noise(t, 0.02, fxBus, { type: 'bandpass', freq: 2400, q: 2, gain: 0.16 });
    tone(t, 0.03, fxBus, { type: 'triangle', f: 1200, gain: 0.06, d: 0.02, s: 0.001, r: 0.01 });
  },
  // a crash: a fast falling siren and a low thud
  bust(t) {
    tone(t, 0.9, fxBus, { type: 'sawtooth', f: 520, slide: 70, gain: 0.1, a: 0.01, d: 0.6, s: 0.1, r: 0.25, lp: 1400 });
    DRUM.kick(t + 0.75, 0.6, fxBus); // the kick was 0.9 and the bust's peak sat at the 0.9 guard (item 211)
    noise(t + 0.75, 0.5, fxBus, { freq: 900, gain: 0.12, rev: 0.2 });
  },
  // a scratch: a short, rough burst of filtered noise
  scratch(t) {
    noise(t, 0.09, fxBus, { type: 'bandpass', freq: 2600, sweep: 1200, q: 0.8, gain: 0.16, a: 0.005 });
  },
  // dice: a few short rattles, like dice tumbling in a cup
  dice(t) {
    [0, 0.045, 0.1, 0.135, 0.19].forEach((dt, i) => noise(t + dt, 0.035, fxBus, { type: 'bandpass', freq: 1900 + i * 260, q: 1.4, gain: 0.2 - i * 0.02, a: 0.001 }));
  },
  // Gem Rush (art lane, 2026-11-23): the drum ratchets while it turns, its ticks slowing as it comes to rest (ms = how long it turns)
  ratchet(t, ms = 1200) {
    const total = ms / 1000;
    let at = 0;
    let rate = 26;
    while (at < total - 0.1) {
      tone(t + at, 0.02, fxBus, { type: 'square', f: 2100 + Math.random() * 260, gain: 0.03, d: 0.015, s: 0.001, r: 0.01 });
      at += 1 / rate;
      rate = Math.max(5, rate * 0.975);
    }
  },
  // a drum comes to rest: a wooden knock whose pitch rises a little for each reel to the right
  reelstop(t, idx = 0) {
    const k = Math.min(4, idx | 0);
    tone(t, 0.12, fxBus, { f: 220 + k * 22, slide: 110 + k * 10, gain: 0.34, d: 0.09, s: 0.001, r: 0.04 });
    noise(t, 0.035, fxBus, { type: 'bandpass', freq: 1400 + k * 380, q: 1.6, gain: 0.16 });
    tone(t + 0.02, 0.05, fxBus, { type: 'triangle', f: 880 + k * 110, gain: 0.07, d: 0.03, s: 0.001, r: 0.02 });
  },
  // a gem catching the light: a glassy ring, higher for the rarer gems (kind 0 = ruby up to 4 = diamond)
  gemring(t, kind = 0) {
    const f = [1319, 1568, 1760, 2093, 2637][Math.abs(kind | 0) % 5];
    tone(t, 0.5, fxBus, { f, gain: 0.1, d: 0.42, s: 0.05, r: 0.4, rev: 0.4 });
    tone(t, 0.3, fxBus, { f: f * 2.76, gain: 0.03, d: 0.2, s: 0.001, r: 0.3, rev: 0.3 });
  },
  // a star scatter: a quick sparkle run that climbs and fizzes out
  shimmer(t) {
    for (let i = 0; i < 7; i++) tone(t + i * 0.042, 0.12, fxBus, { type: 'triangle', f: 1046 * Math.pow(1.122, i), gain: 0.07, d: 0.09, s: 0.001, r: 0.09, rev: 0.35 });
    noise(t + 0.27, 0.4, fxBus, { type: 'bandpass', freq: 4000, sweep: 9000, q: 2, gain: 0.08, a: 0.05, rev: 0.4 });
  },
  // the crown wild: a short royal fanfare, two brass notes, a longer third, and a bell on top
  royal(t) {
    INST.brass(t, 67, 0.22, 0.9, fxBus);
    INST.brass(t + 0.2, 72, 0.22, 0.9, fxBus);
    INST.brass(t + 0.4, 76, 0.5, 1, fxBus);
    INST.bell(t + 0.4, 88, 0.8, 0.8, fxBus);
    DRUM.clap(t + 0.4, 0.8, fxBus);
  },
  // a win that grows with its size: 1 a small bell pair, 2 a rising run, 3 a chord swell with bells, 4 a mega chord and a coin cascade
  tier(t, n = 1) {
    const k = Math.max(1, Math.min(4, n | 0));
    if (k === 1) {
      INST.bell(t, 79, 0.35, 0.7, fxBus);
      INST.bell(t + 0.09, 84, 0.4, 0.7, fxBus);
    } else if (k === 2) {
      [72, 76, 79, 84, 88].forEach((m, i) => INST.bell(t + i * 0.07, m, 0.4, 0.8, fxBus));
      tone(t, 0.4, fxBus, { type: 'triangle', f: mtof(55), gain: 0.1, d: 0.3, s: 0.2, r: 0.3, rev: 0.3 });
    } else if (k === 3) {
      [60, 64, 67, 72].forEach((m) => INST.brass(t, m, 0.9, 0.85, fxBus));
      [72, 76, 79, 84, 88, 91].forEach((m, i) => INST.bell(t + 0.18 + i * 0.06, m, 0.45, 0.8, fxBus));
      DRUM.kick(t, 0.5, fxBus);
    } else {
      SFX.big(t);
      SFX.coins(t + 0.2, 60);
    }
  },
  // anticipation (Gem Rush, art lane 2026-11-23): a riser under the last drum while it turns slowly (ms = how long it runs), then a thump
  tension(t, ms = 1000) {
    const total = Math.max(0.3, ms / 1000);
    tone(t, total, fxBus, { type: 'sawtooth', f: 196, slide: 784, gain: 0.06, a: total * 0.7, d: total, s: 0.25, r: 0.1, lp: 1800 });
    for (let i = 0; i < Math.floor(total * 9); i++) tone(t + i / 9, 0.03, fxBus, { type: 'square', f: 1400 + i * 35, gain: 0.025 + i * 0.002, d: 0.02, s: 0.001, r: 0.01 });
    DRUM.kick(t + total, 0.9, fxBus);
  },
  // a cash out: a quick rising bell run
  cashout(t) {
    [72, 76, 79, 84].forEach((m, i) => INST.bell(t + i * 0.06, m, 0.35, 0.7, fxBus));
  },
  // ---- Gumdrop Falls (art lane, 2026-12-13, the owner's cascade slot): a candy set, all synthesized, timed to the grid's motion ----
  // the old symbols drop out through the floor: a soft falling rush
  gfwhoosh(t) {
    noise(t, 0.42, fxBus, { type: 'bandpass', freq: 2600, sweep: 420, q: 0.8, gain: 0.2, a: 0.06 });
    tone(t, 0.36, fxBus, { f: 520, slide: 170, gain: 0.09, a: 0.03, d: 0.3, s: 0.001, r: 0.05 });
  },
  // a column lands: a plop over a soft thud, a step higher for each column to the right (col = 0..5)
  gfdrop(t, col = 0) {
    const c = Math.max(0, Math.min(5, col | 0));
    tone(t, 0.07, fxBus, { f: 250 + c * 24, slide: 520 + c * 46, gain: 0.13, a: 0.002, d: 0.06, s: 0.001, r: 0.03 });
    tone(t, 0.09, fxBus, { f: 150, slide: 70, gain: 0.2, a: 0.001, d: 0.07, s: 0.001, r: 0.04 });
    noise(t, 0.025, fxBus, { type: 'bandpass', freq: 1500 + c * 160, q: 1.2, gain: 0.05 });
  },
  // a lollipop lands: a bright chime, a note higher for each one in view (n = 0..5)
  gflolly(t, n = 0) {
    const m = [79, 83, 86, 91, 95, 98][Math.max(0, Math.min(5, n | 0))];
    INST.bell(t, m, 0.4, 0.75, fxBus);
    tone(t, 0.12, fxBus, { f: mtof(m + 12), gain: 0.06, d: 0.1, s: 0.001, r: 0.1, rev: 0.3 });
    noise(t, 0.12, fxBus, { freq: 8000, gain: 0.05, rev: 0.2 });
  },
  // a candy bomb lands: a rubbery bounce with a fizz
  gfbombland(t) {
    tone(t, 0.16, fxBus, { type: 'triangle', f: 196, slide: 392, gain: 0.2, a: 0.003, d: 0.12, s: 0.001, r: 0.06, rev: 0.15 });
    tone(t + 0.09, 0.12, fxBus, { type: 'triangle', f: 392, slide: 294, gain: 0.12, d: 0.1, s: 0.001, r: 0.05 });
    noise(t, 0.3, fxBus, { type: 'bandpass', freq: 5200, sweep: 8200, q: 2, gain: 0.05, a: 0.02 });
  },
  // a cascade pays: a marimba run that starts a tone higher on each cascade of the spin (n = 0, 1, 2 ...)
  gfwin(t, n = 0) {
    const base = 72 + 2 * Math.max(0, Math.min(7, n | 0));
    [0, 4, 7, 12, 16].forEach((k, i) => INST.marimba(t + i * 0.07, base + k, 0.2, 0.75, fxBus));
    tone(t + 0.36, 0.25, fxBus, { f: mtof(base + 24), gain: 0.06, d: 0.2, s: 0.001, r: 0.2, rev: 0.4 });
  },
  // the winners burst: a handful of bubble pops and a puff of sugar
  gfpop(t, n = 0) {
    const up = Math.max(0, Math.min(7, n | 0)) * 40;
    for (let i = 0; i < 6; i++) {
      const at = t + i * 0.024 + Math.random() * 0.012;
      tone(at, 0.05, fxBus, { f: 380 + i * 95 + up, slide: 1250 + i * 170 + up * 2, gain: 0.17, a: 0.001, d: 0.04, s: 0.001, r: 0.02 });
    }
    noise(t, 0.16, fxBus, { freq: 5200, gain: 0.09, rev: 0.2 });
  },
  // a bomb goes off: a thump, a fizz that opens up, and a bell that is higher for a bigger multiplier (level = 0..6)
  gfbomb(t, level = 0) {
    const lv = Math.max(0, Math.min(6, level | 0));
    DRUM.kick(t, 0.85, fxBus);
    noise(t, 0.4, fxBus, { type: 'bandpass', freq: 700, sweep: 6500, q: 0.7, gain: 0.2, rev: 0.25 });
    INST.bell(t + 0.03, 76 + lv * 2, 0.4, 0.8, fxBus);
    tone(t, 0.22, fxBus, { type: 'sawtooth', f: 180, slide: 720 + lv * 120, gain: 0.07, a: 0.01, d: 0.18, s: 0.001, r: 0.05, lp: 2400 });
  },
  // the multiplier flies to the win bar: a quick rising swish
  gffly(t) {
    noise(t, 0.32, fxBus, { type: 'bandpass', freq: 900, sweep: 5600, q: 1.4, gain: 0.22, a: 0.04 });
    tone(t, 0.3, fxBus, { f: 480, slide: 1560, gain: 0.13, a: 0.02, d: 0.25, s: 0.001, r: 0.04 });
  },
  // the multiplier lands on the bar (final = 0), then the win is multiplied (final = 1): a ding, then a stab with bells
  gfmult(t, final = 0) {
    if (!final) {
      INST.bell(t, 88, 0.3, 0.7, fxBus);
      tone(t, 0.06, fxBus, { type: 'triangle', f: 1320, gain: 0.08, d: 0.05, s: 0.001, r: 0.03 });
      return;
    }
    [65, 69, 72, 77].forEach((m) => INST.brass(t, m, 0.32, 0.8, fxBus));
    [89, 93, 96].forEach((m, i) => INST.bell(t + i * 0.05, m, 0.4, 0.75, fxBus));
    DRUM.kick(t, 0.7, fxBus);
    noise(t, 0.5, fxBus, { freq: 6000, gain: 0.1, rev: 0.3 });
  },
  // four or more lollipops pay: a quick run of bells
  gfscatter(t) {
    [79, 83, 86, 91, 95].forEach((m, i) => INST.bell(t + i * 0.075, m, 0.35, 0.75, fxBus));
  },
  // the free spins start: a riser into a fanfare in F
  gftrigger(t) {
    noise(t, 0.9, fxBus, { type: 'bandpass', freq: 500, sweep: 6000, q: 1.2, gain: 0.16, a: 0.5, rev: 0.3 });
    [65, 69, 72, 77, 81].forEach((m, i) => {
      INST.brass(t + 0.85 + i * 0.11, m, 0.24, 0.85, fxBus);
      INST.bell(t + 0.85 + i * 0.11, m + 12, 0.3, 0.6, fxBus);
    });
    [65, 69, 72, 77].forEach((m) => INST.brass(t + 1.45, m + 12, 1.1, 0.95, fxBus));
    INST.bell(t + 1.45, 101, 1.0, 0.8, fxBus);
    DRUM.crash(t + 1.45, 0.6, fxBus);
    DRUM.kick(t + 1.45, 0.9, fxBus);
  },
  // five more free spins: a short happy run
  gfretrigger(t) {
    [72, 76, 79, 84, 88].forEach((m, i) => INST.marimba(t + i * 0.06, m, 0.2, 0.8, fxBus));
    INST.bell(t + 0.32, 96, 0.5, 0.8, fxBus);
    [72, 76, 79].forEach((m) => INST.brass(t + 0.32, m, 0.4, 0.6, fxBus));
  },
  // the win screen: a fanfare and a shower of coins, longer for a bigger win (tier = 0..3)
  gfbig(t, tier = 0) {
    const k = Math.max(0, Math.min(3, tier | 0));
    [65, 69, 72, 77].forEach((m, i) => {
      INST.brass(t + i * 0.09, m, 0.26, 0.9, fxBus);
      INST.bell(t + i * 0.09, m + 12, 0.3, 0.6, fxBus);
    });
    [65, 69, 72, 77].forEach((m) => INST.brass(t + 0.42, m + 12, 0.9, 0.95, fxBus));
    DRUM.crash(t + 0.42, 0.6, fxBus);
    for (let r = 0; r <= k; r++) SFX.coins(t + 0.5 + r * 1.1, 60 + k * 16);
  },
  // one of the three stars pops in (i = 0, 1, 2)
  gfstar(t, i = 0) {
    const m = [84, 88, 91][Math.max(0, Math.min(2, i | 0))];
    INST.bell(t, m, 0.4, 0.85, fxBus);
    tone(t, 0.05, fxBus, { f: mtof(m - 12), slide: mtof(m), gain: 0.1, a: 0.001, d: 0.04, s: 0.001, r: 0.02 });
    noise(t, 0.1, fxBus, { freq: 7000, gain: 0.05 });
  },
  // the free spins are over: a closing cadence (B flat, C, F)
  gftotal(t) {
    [[58, 62, 65, 70], [60, 64, 67, 72], [65, 69, 72, 77]].forEach((chord, i) => chord.forEach((m) => INST.brass(t + i * 0.28, m + (i === 2 ? 12 : 0), i === 2 ? 1.1 : 0.24, 0.85, fxBus)));
    INST.bell(t + 0.56, 101, 1.0, 0.8, fxBus);
    DRUM.crash(t + 0.56, 0.55, fxBus);
  },
};

// the second sound bank (js/audio-extra.js, art lane, 2026-12-14): more instruments and drums, the slot worlds' and mode loops, and many more effects;
// it adds to the tables above and to FAMILIES, and remaps a sound by the screen it plays on (a chip, a die, a reel stop each sound like their game)
installExtra({ TRACKS, SFX, INST, DRUM, FAMILIES, tone, noise, parseMelody, midi, mtof, PENTA, fxBus: () => fxBus, musicBus: () => musicBus, ctx: () => ctx });

/** The track definitions, for the checks in tools/ (the melodies must have 16 steps a bar). */
export const TRACK_DEFS = TRACKS;
/** Every effect's name (the checks in tools/ fire each one). */
export const sfxNames = () => Object.keys(SFX);

// listeners see every sfx call, with the sound on or off, so js/fx.js can light the screen for a result too
const sfxListeners = new Set();
export function onSfx(fn) {
  sfxListeners.add(fn);
}

export function sfx(name, arg) {
  // a test can set window.__sfxLog = [] to record each call; off by default, so nothing changes for a player
  if (typeof window !== 'undefined' && Array.isArray(window.__sfxLog)) window.__sfxLog.push({ name, t: performance.now() });
  for (const fn of sfxListeners) {
    try {
      fn(name, arg);
    } catch (e) {
      console.warn('sfx listener failed', e);
    }
  }
  if (!state.fx || !ctx || ctx.state !== 'running') return;
  try {
    SFX[remapSfx(name, SFX)]?.(ctx.currentTime + 0.01, arg);
  } catch (e) {
    console.warn('sfx failed', name, e);
  }
}

// ---------------------------------------------------------------------------------------------
// public controls
// ---------------------------------------------------------------------------------------------
export const getState = () => ({ ...state, track: instances.find((i) => !i.stopping)?.def.title || null, running: !!ctx && ctx.state === 'running' });
export const onChange = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

// the lounge bed plays only while music is on and the context is running; muting it stops it cleanly
function syncLounge() {
  if (!lounge) return;
  if (state.music && ctx.state === 'running') lounge.start();
  else lounge.stop();
}

async function apply() {
  if (!(state.music || state.fx)) {
    stopMusic();
    syncLounge();
    notify();
    return;
  }
  if (!ensure()) return;
  try {
    await ctx.resume();
  } catch {
    /* needs a user gesture: the next click retries */
  }
  if (state.music && wanted) startTrack(wanted);
  else if (!state.music) stopMusic();
  syncLounge();
  notify();
}

export function setMusic(on) {
  state.music = !!on;
  save();
  return apply();
}

/** The one switch: music and effects together. */
export const soundOn = () => state.music || state.fx;
export function setSoundOn(on) {
  state.music = !!on;
  state.fx = !!on;
  save();
  return apply();
}

/**
 * Browsers start audio only after a gesture. The first press, tap or key creates the audio context and starts the current
 * screen's music, so sound is on for everyone from their first interaction, on every screen.
 */
let gestureListening = false;
export function listenForFirstGesture() {
  if (gestureListening || typeof window === 'undefined') return;
  gestureListening = true;
  const unlock = () => {
    for (const ev of ['pointerdown', 'keydown', 'touchend']) document.removeEventListener(ev, unlock, true);
    if (!ensure()) return;
    ctx.resume().then(() => {
      if (state.music && wanted) startTrack(wanted);
      syncLounge();
      notify();
    }, () => {});
  };
  for (const ev of ['pointerdown', 'keydown', 'touchend']) document.addEventListener(ev, unlock, true);
}
export function setFx(on) {
  state.fx = !!on;
  save();
  const p = apply();
  if (on) setTimeout(() => sfx('chip'), 60);
  return p;
}
export function setVolume(v) {
  state.vol = Math.max(0, Math.min(1, v));
  save();
  if (master) master.gain.setTargetAtTime(state.vol * 0.9 * (ducked ? 0.25 : 1), ctx.currentTime, 0.05);
  notify();
}
/** The track that should play on the current screen (starts it right away if music is on). */
let baseTrack = null; // the loop the screen asked for; a mode (setMode) plays over it
let modeNow = null;
export function setTrack(name) {
  baseTrack = name;
  modeNow = null; // a new screen, or a game's own track change, ends any mode
  wanted = name;
  if (state.music && ctx && ctx.state === 'running') {
    if (name) startTrack(name);
    else stopMusic();
  }
}
/** A mode (jackpot, hot streak, high stakes ...) plays its own loop over the screen's; setMode(null), setTrack (a new screen) or a game's own setTrack ends it. */
export function setMode(name) {
  const next = name && TRACKS[name] ? name : null;
  if (next === modeNow) return;
  modeNow = next;
  wanted = next || baseTrack;
  if (state.music && ctx && ctx.state === 'running') {
    if (wanted) startTrack(wanted);
    else stopMusic();
  }
}
export const getMode = () => modeNow;
/** Lower everything while a dialog (reality check, break, limit) is on screen. */
// the music (not the sound effects) drops to 30% for a moment, so a big-win fanfare reads over it; then it comes back
const MUSIC_LEVEL = 0.72;
let musicDuckTimer = 0;
export function duckMusicFor(ms) {
  if (!ctx || !musicBus) return;
  musicBus.gain.setTargetAtTime(MUSIC_LEVEL * 0.3, ctx.currentTime, 0.08);
  clearTimeout(musicDuckTimer);
  musicDuckTimer = setTimeout(() => {
    if (ctx && musicBus) musicBus.gain.setTargetAtTime(MUSIC_LEVEL, ctx.currentTime, 0.3);
  }, ms);
}
export const musicGain = () => (musicBus ? musicBus.gain.value : null);
/** The loops still playing, each with its bus gain (for tests of the fades): the new loop, and any loop still fading out. */
export const trackState = () => instances.map((i) => ({ name: i.name, stopping: i.stopping, gain: +i.bus.gain.value.toFixed(3) }));
/** Whether the sound is ducked for a dialog (a read-only check for the tests). */
export const isDucked = () => ducked;
export function duck(on) {
  ducked = !!on;
  if (master) master.gain.setTargetAtTime(state.vol * 0.9 * (ducked ? 0.25 : 1), ctx.currentTime, 0.15);
}
/** 0..1 loudness, for the equalizer bars. */
export function getLevel() {
  if (!analyser || ctx.state !== 'running') return 0;
  analyser.getByteTimeDomainData(levelData);
  let sum = 0;
  for (let i = 0; i < levelData.length; i++) {
    const v = (levelData[i] - 128) / 128;
    sum += v * v;
  }
  return Math.min(1, Math.sqrt(sum / levelData.length) * 3.2);
}

// Sound is on by default: the first press, tap or key starts it (browsers need a gesture before audio can play).
listenForFirstGesture();
