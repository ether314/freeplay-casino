// An extra casino-lounge music bed (2026-12-17). It runs under the screen's own loop and does not replace it.
// Everything is synthesized with the Web Audio API: a bass line, a soft chord pad and a lead melody, in A minor, at 96 BPM.
// The melody comes from a fixed seed (mulberry32), so it is the same on every load and on every visit; no audio file is used.
//   createLoungeBed(ctx, dest) -> { start(), stop() }
// js/audio.js creates it once, with the music bus as dest, and calls start() while music is on and stop() when it is muted.

const BPM = 96;
const STEP = 60 / BPM / 2; // one eighth note, in seconds
const BAR_STEPS = 8; // eight eighths in a bar of 4/4
const BARS = 8; // the loop is eight bars, about twenty seconds
const STEPS = BAR_STEPS * BARS;
const LEVEL = 0.5; // the bed's own bus; sits well under the sound effects (see the levels on each voice below)
const LOOKAHEAD = 0.2; // seconds of notes scheduled ahead of the audio clock
const TICK_MS = 40;
const SEED = 0x5eed;

const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

// a small seeded generator (mulberry32): the same numbers every time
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

// A minor, four chords over two bars each: Am, F, Dm, E7. Voicings are MIDI notes; the bass root is the chord's low note.
const CHORDS = [
  { bass: 45, tones: [57, 60, 64, 67] }, // Am
  { bass: 41, tones: [53, 57, 60, 65] }, // F
  { bass: 38, tones: [50, 53, 57, 60] }, // Dm
  { bass: 40, tones: [52, 56, 59, 62] }, // E7
];
// bass pattern inside a bar: which eighths play, and which chord tone each plays (0 root, 1 fifth, 2 minor third up an octave)
const BASS_PATTERN = [
  [0, 0],
  [3, 1],
  [4, 0],
  [6, 2],
];
const LEAD_SCALE = [69, 72, 74, 76, 79, 81, 84]; // A4 up to C6, the minor pentatonic with the passing notes
const LEAD_MOVES = [-2, -1, -1, 0, 1, 1, 2]; // a gentle random walk: small steps, the odd leap

// The lead is built once from the seed: a note (a scale index) or null for a rest, for each of the loop's steps.
function buildLead() {
  const r = rng(SEED);
  const out = new Array(STEPS).fill(null);
  let idx = 2;
  for (let s = 0; s < STEPS; s++) {
    const beat = s % BAR_STEPS;
    const roll = r();
    const plays = beat === 0 || beat === 4 ? roll < 0.6 : roll < 0.34;
    if (!plays) continue;
    idx += LEAD_MOVES[Math.floor(r() * LEAD_MOVES.length)];
    idx = Math.max(0, Math.min(LEAD_SCALE.length - 1, idx));
    out[s] = LEAD_SCALE[idx];
  }
  return out;
}
const LEAD = buildLead();

// one synthesized note: an oscillator through a lowpass into a short envelope, tracked so stop() can cut it
function voice(ctx, bus, live, t, dur, midi, opts) {
  const osc = ctx.createOscillator();
  osc.type = opts.type;
  osc.frequency.value = mtof(midi);
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = opts.lp;
  const g = ctx.createGain();
  const end = t + dur + opts.release;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(opts.peak, t + opts.attack);
  g.gain.exponentialRampToValueAtTime(0.0001, end);
  osc.connect(lp).connect(g).connect(bus);
  osc.start(t);
  osc.stop(end + 0.05);
  live.push({ osc, end });
}

export function createLoungeBed(ctx, dest) {
  const bus = ctx.createGain();
  bus.gain.value = 0.0001;
  bus.connect(dest);
  const live = [];
  let timer = 0;
  let running = false;
  let next = 0;
  let step = 0;

  function playStep(s, t) {
    const beat = s % BAR_STEPS;
    const bar = Math.floor(s / BAR_STEPS) % BARS;
    const chord = CHORDS[Math.floor(bar / 2)];

    // the pad: the chord's tones, once at the start of each two-bar chord, held for the whole chord
    if (s % (BAR_STEPS * 2) === 0) {
      const hold = BAR_STEPS * 2 * STEP;
      chord.tones.forEach((m) => {
        voice(ctx, bus, live, t, hold, m, { type: 'triangle', peak: 0.05, attack: 0.8, release: 1.2, lp: 1400 });
        voice(ctx, bus, live, t, hold, m + 0.1, { type: 'sine', peak: 0.03, attack: 0.8, release: 1.2, lp: 1400 });
      });
    }

    // the bass: a short, walking figure under the chord
    const hit = BASS_PATTERN.find((p) => p[0] === beat);
    if (hit) {
      const root = chord.bass;
      const pitch = hit[1] === 0 ? root : hit[1] === 1 ? root + 7 : root + 15;
      voice(ctx, bus, live, t, STEP * 1.6, pitch, { type: 'triangle', peak: 0.16, attack: 0.008, release: 0.18, lp: 600 });
    }

    // the lead: a soft melody over the top, a flute-like sine with a little vibrato through the lowpass
    const note = LEAD[s];
    if (note) {
      voice(ctx, bus, live, t, STEP * 1.8, note, { type: 'sine', peak: 0.09, attack: 0.03, release: 0.4, lp: 2600 });
    }
  }

  function schedule() {
    const now = ctx.currentTime;
    // forget the notes that have already ended
    for (let i = live.length - 1; i >= 0; i--) if (live[i].end < now) live.splice(i, 1);
    while (next < now + LOOKAHEAD) {
      playStep(step, next);
      next += STEP;
      step = (step + 1) % STEPS;
    }
  }

  return {
    start() {
      if (running) return;
      running = true;
      const now = ctx.currentTime;
      bus.gain.cancelScheduledValues(now);
      bus.gain.setTargetAtTime(LEVEL, now, 0.3);
      if (next < now + 0.1) next = now + 0.1; // a restart begins on the next beat, never in the past
      schedule();
      if (!timer) timer = setInterval(schedule, TICK_MS);
    },
    stop() {
      if (!running) return;
      running = false;
      clearInterval(timer);
      timer = 0;
      const now = ctx.currentTime;
      bus.gain.cancelScheduledValues(now);
      bus.gain.setTargetAtTime(0.0001, now, 0.2);
      // notes already queued fade out with the bus, then end
      for (const v of live.splice(0)) {
        try {
          v.osc.stop(now + 0.6);
        } catch {
          /* already ended */
        }
      }
    },
  };
}
