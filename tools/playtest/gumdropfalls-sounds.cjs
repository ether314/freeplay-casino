// Gumdrop Falls' sound effects, read as waveforms. Nobody can listen in a headless session, so this records what the sound engine
// really sends to the speakers for each of the game's fifteen effects (every value of an effect's argument: the column, the cascade,
// the bomb's size ...) and checks what a waveform can prove:
//   - it is audible (peak 0.02 or more) and does not clip (peak 0.98 or less);
//   - it ends cleanly: the level in the last 5 ms before silence is 0.03 or less (a sound cut off while still loud ends in a click);
//   - it carries no DC offset (mean within 0.01 of zero);
//   - it has no tick: no single sample standing five times above its neighbours. js/audio.js let a noise burst sound for one sample
//     at full gain before its envelope began, about one play in three, which this check found on 2026-12-13;
//   - where the design says "a step higher each time" (a column further right, a later cascade, a bigger bomb, the next lollipop,
//     the next star), the sound's pitch rises with the argument. For one tuned note (a bell) the pitch is its strongest note, the
//     tallest peak of its spectrum between 300 Hz and 5 kHz; for a sweep or a run of notes (the plop, the pops, the marimba run)
//     it is the centroid of its spectrum between 100 Hz and 4 kHz.
//   - it is the same sound whenever it is played. A set of the effects is recorded again about 9, 33 and 129 seconds after the audio
//     started (and compared with each other and with the main recording): peak within 5%, length within 0.15 s. js/audio.js worked
//     out one moment of a note's envelope as two sums that could differ by a rounding step, and for some start times the note then
//     held its peak and was cut off instead of fading: every marimba note from 8 to 16 s and from 128 to 256 s after the audio
//     started, every bell from 32 to 64 s (found 2026-12-13, when the win chime read twice as loud in its first seconds);
// It cannot say whether a sound is pleasant: that stays a person's check (REVIEW.md).
// Serves the repo on a free port for the run only. About three minutes (each take waits for silence; the last set waits for the audio's 129th second).
// Usage: node tools/playtest/gumdropfalls-sounds.cjs [--wav DIR] [--only gfpop,gfwin] [--control]
//   --wav DIR   also writes each recording as a 16-bit WAV file into DIR (for a spectrogram)
//   --only a,b  checks only the named effects (and skips the three moments, which need the whole run's length)
//   --control   cuts one effect off while it is loud and passes only if the check reports the click
//   --music     checks the game's two music loops instead (about a minute and a half): each is played from its start for two
//               passes and a second, and fails if it clips, carries a tick, or its second pass differs from its first (level in
//               100 ms steps). A loop is the same notes each time round, so the passes differ only when a note's sound depends
//               on when it is played: the lost fade described above made the first pass louder from its 8th second.
//   --all       checks every other effect in the engine's table instead (the other games' sounds), each played once with no argument,
//               against the same rules: audible, no clipping, a clean ending, no DC offset, no tick. A report for the feel lane.
//   --echo      measures the engine's echo on the game's sounds instead (about two minutes). The echo's own output is recorded beside
//               the speakers'. It fails if an effect's echo is less than 15 dB under the effect (an echo is a tail, not a second
//               hit), or if a bomb's echo is less than 20 dB under the tick of its number landing 0.66 s later. It then reports,
//               as a measurement, what the echo does at the game's two changes of loop: the calls the engine makes to the echo
//               in that step are noted and made again while one bell's echo is ringing, and the echo's pitch is tracked.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png' };
const arg = (name, def) => { const i = process.argv.indexOf('--' + name); return i > 0 && process.argv[i + 1] && !process.argv[i + 1].startsWith('--') ? process.argv[i + 1] : def; };
const WAV = arg('wav', null), ONLY = arg('only', null), CONTROL = process.argv.includes('--control'), MUSIC = process.argv.includes('--music');
const ECHO_MODE = process.argv.includes('--echo');
const ALL = process.argv.includes('--all');
const U = null; // an effect with no argument
// each effect with the values of its argument, and, where its pitch must rise with the argument, what the argument is and which
// measure reads the pitch ('note': the strongest note; 'sweep': the centroid)
const GAME_SOUNDS = [
  ['gfwhoosh', [U]],
  ['gfdrop', [0, 1, 2, 3, 4, 5], 'a column further right', 'sweep'],
  ['gflolly', [0, 1, 2, 3, 4, 5], 'the next lollipop', 'note'],
  ['gfbombland', [U]],
  ['gfwin', [0, 1, 2, 3, 4, 5, 6, 7], 'a later cascade', 'sweep'], // a run of five notes has no one strongest note: the centroid reads the whole run
  ['gfpop', [0, 1, 2, 3, 4, 5, 6, 7], 'a later cascade', 'sweep'],
  ['gfbomb', [0, 1, 2, 3, 4, 5, 6], 'a bigger bomb', 'note'],
  ['gffly', [U]],
  ['gfmult', [0, 1]],
  ['gfscatter', [U]],
  ['gftrigger', [U]],
  ['gfretrigger', [U]],
  ['gfbig', [0, 1, 2, 3]],
  ['gfstar', [0, 1, 2], 'the next star', 'note'],
  ['gftotal', [U]],
];
// --all: every other effect in the engine's table, played with no argument (the names are read from the source, as sfxlevels.cjs does)
const engineNames = () => {
  const src = fs.readFileSync(path.join(ROOT, 'js', 'audio.js'), 'utf8'), from = src.indexOf('const SFX = {'), to = src.indexOf('\n};', from);
  return [...src.slice(from, to).matchAll(/^  ([a-zA-Z_0-9]+)\(/gm)].map((m) => m[1]);
};
const SOUNDS = (ALL ? engineNames().filter((name) => !name.startsWith('gf')).map((name) => [name, [U]]) : GAME_SOUNDS).filter(([name]) => !ONLY || ONLY.split(',').includes(name));

// The effects played again at set moments (seconds since the audio started), one in each of three spans in which the old envelope
// lost a voice's fade: 8 to 16 (the marimba), 32 to 64 (bells and the plain tones) and 128 to 256 (the marimba again). The first
// span is short, so only the first two are played in it.
const MOMENTS = [8.2, 33, 129];
const AGAIN = [['gfwin', 0], ['gfpop', 0], ['gfdrop', 0], ['gflolly', 0], ['gfbomb', 0], ['gfmult', 0], ['gfstar', 0], ['gfscatter', U]];

const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});

// Runs in the page before any script: whatever is connected to the speakers is also sent to a recorder, and Math.random is fixed
// (the noise in some effects is random, as sfxlevels.cjs notes). The recorder is an audio worklet: it runs on the audio thread and
// posts every block of 128 frames, so a busy page cannot drop one (a ScriptProcessor on the page's own thread did).
const TAP = () => {
  let seed = 12345;
  Math.random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  // every recording starts from the same point of the sequence, so two steps of one effect differ only by their argument: the pops'
  // six bubbles start at random moments, and without this two takes of one step read up to 10 Hz apart, as much as a step is worth
  window.__reseed = () => { seed = 12345; };
  window.__rec = { on: false, left: [], right: [], rate: 0, ready: false, echoOn: false, echo: [] };
  const connect = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function (dest, ...rest) {
    const out = connect.call(this, dest, ...rest);
    try {
      // for --echo: the engine's echo is the one delay line whose output passes a gain on its way out, and the master level is the
      // gain that feeds the compressor
      if (this instanceof DelayNode && dest instanceof GainNode && !window.__echo) window.__echo = { delay: this, out: dest };
      if (this instanceof GainNode && dest instanceof DynamicsCompressorNode && !window.__master) window.__master = this;
      if (dest instanceof AudioDestinationNode && !dest.context.__tap) {
        const ctx = dest.context, src = this;
        ctx.__tap = true;
        const code = "registerProcessor('gdf-tap', class extends AudioWorkletProcessor { process(inputs) { const i = inputs[0]; const L = i && i[0] ? i[0].slice() : new Float32Array(128); const R = i && i[1] ? i[1].slice() : L.slice(); this.port.postMessage([L, R], [L.buffer, R.buffer]); return true; } });";
        ctx.audioWorklet.addModule(URL.createObjectURL(new Blob([code], { type: 'application/javascript' }))).then(() => {
          const tap = new AudioWorkletNode(ctx, 'gdf-tap', { numberOfInputs: 1, numberOfOutputs: 1, channelCount: 2, channelCountMode: 'explicit' }), mute = ctx.createGain();
          mute.gain.value = 0;
          tap.port.onmessage = (e) => { const R = window.__rec; if (!R.on) return; R.left.push(e.data[0]); R.right.push(e.data[1]); };
          connect.call(src, tap); // the same signal the speakers get
          connect.call(tap, mute); // a recorder only runs while it leads to the speakers; through a silent gain
          connect.call(mute, ctx.destination);
          if (window.__echo) {
            // a second recorder on the echo's own output, filled only while --echo asks for it
            const tap2 = new AudioWorkletNode(ctx, 'gdf-tap', { numberOfInputs: 1, numberOfOutputs: 1, channelCount: 2, channelCountMode: 'explicit' }), mute2 = ctx.createGain();
            mute2.gain.value = 0;
            tap2.port.onmessage = (e) => { const R = window.__rec; if (R.echoOn) R.echo.push(e.data[0]); };
            connect.call(window.__echo.out, tap2);
            connect.call(tap2, mute2);
            connect.call(mute2, ctx.destination);
          }
          window.__rec.rate = ctx.sampleRate;
          window.__rec.ctx = ctx; // for its clock: the check plays some effects at set moments after the audio started
          window.__rec.ready = true;
        });
      }
    } catch (e) { /* the recorder is the test's; a failure here shows as "nothing recorded" */ }
    return out;
  };
};

// Runs in the page: waits until nothing has sounded for 700 ms (ten seconds at most). The engine's echo repeats a sound every
// 0.34 to 0.54 s, each time a third as loud, so a shorter silence can sit between two echoes: the next recording then held the
// last sound's echo (a pop read 0.215 after a bell and 0.198 alone, forty takes alike).
const QUIET = async () => {
  const R = window.__rec, wait = (ms) => new Promise((r) => setTimeout(r, ms));
  for (let tries = 0; tries < 14; tries++) {
    R.left = []; R.on = true;
    await wait(700);
    R.on = false;
    let peak = 0;
    for (const c of R.left) for (let i = 0; i < c.length; i++) peak = Math.max(peak, Math.abs(c[i]));
    if (R.left.length && peak < 0.001) return true;
  }
  return false;
};

// Runs in the page (--echo): turns the music on, changes the loop as the game does, and notes every call the engine makes in that
// step to the echo's time and to its output level: the method, its arguments and the audio clock when it was made.
const CHANGE = async ({ from, to }) => {
  const A = await import('/js/audio.js'), wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const E = window.__echo, ctx = window.__rec.ctx, calls = [];
  const METHODS = ['setValueAtTime', 'linearRampToValueAtTime', 'exponentialRampToValueAtTime', 'setTargetAtTime', 'cancelScheduledValues', 'cancelAndHoldAtTime'];
  A.setTrack(from);
  await A.setMusic(true);
  await wait(1500);
  const before = E.delay.delayTime.value;
  for (const [key, param] of [['time', E.delay.delayTime], ['level', E.out.gain]]) for (const m of METHODS) param[m] = function (...args) { calls.push({ key, m, args, now: ctx.currentTime }); return AudioParam.prototype[m].apply(this, args); };
  A.setTrack(to);
  await wait(1500);
  for (const param of [E.delay.delayTime, E.out.gain]) for (const m of METHODS) delete param[m];
  const after = E.delay.delayTime.value;
  await A.setMusic(false);
  return { calls, before: +before.toFixed(4), after: +after.toFixed(4), level: E.out.gain.value };
};

// Runs in the page (--echo): plays one effect with the echo's time set as a loop sets it, and records the speakers and the echo's own
// output (scaled by the master level, so the two compare). With `replay`, the calls the engine made to the echo at a change of loop
// are made again `at` seconds after the effect starts. `window` is a span of seconds after the sound's start to read the echo's peak in.
const ECHO = async ({ name, value, time, level, secs, replay, at, window: span, keep }) => {
  const A = await import('/js/audio.js'), wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const R = window.__rec, E = window.__echo, ctx = R.ctx, TIME_ARG = { cancelScheduledValues: 0, cancelAndHoldAtTime: 0 };
  const rest = () => { for (const [param, v] of [[E.delay.delayTime, time], [E.out.gain, level]]) { param.cancelScheduledValues(ctx.currentTime); param.setValueAtTime(v, ctx.currentTime); } };
  rest();
  // silence on both recorders first: an echo outlasts its sound
  for (let i = 0; i < 20; i++) {
    R.left = []; R.right = []; R.echo = []; R.on = true; R.echoOn = true;
    await wait(700);
    R.on = false; R.echoOn = false;
    let p = 0;
    for (const c of R.left.concat(R.echo)) for (let k = 0; k < c.length; k += 2) p = Math.max(p, Math.abs(c[k]));
    if (p < 0.0005) break;
  }
  R.left = []; R.right = []; R.echo = []; R.on = true; R.echoOn = true;
  await wait(120);
  window.__reseed();
  if (value === null) A.sfx(name); else A.sfx(name, value);
  if (replay) {
    await wait(at * 1000);
    const now = ctx.currentTime;
    for (const c of replay) { const args = c.args.slice(), i = TIME_ARG[c.m] ?? 1; args[i] = args[i] - c.now + now; (c.key === 'time' ? E.delay.delayTime : E.out.gain)[c.m](...args); }
    await wait((secs - at) * 1000);
  } else await wait(secs * 1000);
  R.on = false; R.echoOn = false;
  const flat = (a) => { const o = new Float32Array(a.length * 128); a.forEach((c, i) => o.set(c, i * 128)); return o; };
  const main = flat(R.left), echo = flat(R.echo), rate = R.rate, scale = window.__master ? window.__master.gain.value : 1;
  rest();
  let s0 = -1, mp = 0, mat = 0;
  for (let i = 0; i < main.length; i++) { const v = Math.abs(main[i]); if (s0 < 0 && v > 0.002) s0 = i; if (v > mp) { mp = v; mat = i; } }
  if (s0 < 0) return { name, value, silent: true };
  let ep = 0, eat = 0, e0 = -1, wp = 0;
  for (let i = 0; i < echo.length; i++) {
    const v = Math.abs(echo[i]) * scale;
    if (e0 < 0 && v > 0.0005) e0 = i;
    if (v > ep) { ep = v; eat = i; }
    if (span && i >= s0 + span[0] * rate && i < s0 + span[1] * rate && v > wp) wp = v;
  }
  return { name, value, rate, scale: +scale.toFixed(3), peak: +mp.toFixed(4), peakAt: +((mat - s0) / rate).toFixed(3), echoPeak: +ep.toFixed(5), echoAt: +((eat - s0) / rate).toFixed(3), echoFirst: e0 < 0 ? null : +((e0 - s0) / rate).toFixed(3), inWindow: +wp.toFixed(5), echo: keep ? Array.from(echo.subarray(s0)).map((v) => v * scale) : null };
};

// Runs in the page: plays a music loop from its start and returns the peak, the ticks and the level of each 100 ms of two passes.
const LOOP = async ({ name }) => {
  const A = await import('/js/audio.js');
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const R = window.__rec, def = A.TRACK_DEFS[name];
  const loop = (def.bars * 240) / def.bpm; // seconds: a bar is 16 steps, four steps to a beat
  A.setTrack(name); // the music is off, so this only names the loop; switching the music on starts it from its first step
  R.left = []; R.right = []; R.on = true;
  await A.setMusic(true);
  const c0 = R.ctx.currentTime;
  while (R.ctx.currentTime < c0 + 1.2 + 2 * loop + 0.4) await wait(200);
  R.on = false;
  await A.setMusic(false);
  const n = R.left.length * 128, L = new Float32Array(n), Rt = new Float32Array(n);
  R.left.forEach((c, i) => L.set(c, i * 128)); R.right.forEach((c, i) => Rt.set(c, i * 128));
  const rate = R.rate;
  let peak = 0, ticks = 0, tick = 0;
  for (let i = 0; i < n; i++) {
    const a = Math.max(Math.abs(L[i]), Math.abs(Rt[i]));
    if (a > peak) peak = a;
    if (a < 0.02) continue;
    let near = 0.002;
    for (let k = -4; k <= 4; k++) { const j = i + k; if (k && j >= 0 && j < n) near = Math.max(near, Math.abs(L[j]), Math.abs(Rt[j])); }
    if (a > 5 * near) { ticks++; tick = Math.max(tick, a); }
  }
  // two passes, the first starting a second in (the loop fades in over 0.7 s), each as the level of its 100 ms steps
  const start = Math.round(1.2 * rate), len = Math.round(loop * rate), step = Math.round(0.1 * rate);
  const levels = (from) => { const out = []; for (let i = from; i + step <= from + len && i + step <= n; i += step) { let sq = 0; for (let j = i; j < i + step; j++) { const x = (L[j] + Rt[j]) / 2; sq += x * x; } out.push(Math.sqrt(sq / step)); } return out; };
  const one = levels(start), two = levels(start + len);
  return { name, title: def.title, loop: +loop.toFixed(2), from: +c0.toFixed(1), peak: +peak.toFixed(3), ticks, tick: +tick.toFixed(3), one: one.map((x) => +x.toFixed(4)), two: two.map((x) => +x.toFixed(4)) };
};

// Runs in the page: plays one effect and returns what its waveform measures.
const PLAY = async ({ name, value, wav, cutMs }) => {
  const A = await import('/js/audio.js');
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const R = window.__rec;
  if (!window.__heard) { window.__heard = []; A.onSfx((n) => window.__heard.push(n)); }
  window.__heard.length = 0;
  R.left = []; R.right = []; R.on = true;
  await wait(150);
  window.__reseed();
  if (value === null) A.sfx(name); else A.sfx(name, value);
  const t0 = performance.now();
  // until 400 ms of silence have followed some sound, or eight seconds
  for (;;) {
    await wait(100);
    const el = performance.now() - t0;
    if (cutMs && el >= cutMs) break; // the control: stop listening while the sound is still loud
    if (el > 8000) break;
    const blocks = R.left.length, need = Math.ceil((0.4 * R.rate) / 128);
    if (el < 500 || blocks < need + 2) continue;
    let quiet = true, heard = false;
    for (let b = 0; b < blocks; b++) { const L = R.left[b]; for (let i = 0; i < L.length; i += 4) if (Math.abs(L[i]) > 0.001) { heard = true; if (b >= blocks - need) quiet = false; break; } }
    if (heard && quiet) break;
  }
  R.on = false;
  const n = R.left.length * 128, L = new Float32Array(n), Rt = new Float32Array(n);
  R.left.forEach((c, i) => L.set(c, i * 128)); R.right.forEach((c, i) => Rt.set(c, i * 128));
  const rate = R.rate;
  let peak = 0, first = -1, last = -1;
  for (let i = 0; i < n; i++) { const a = Math.max(Math.abs(L[i]), Math.abs(Rt[i])); if (a > peak) peak = a; if (a > 0.001) { if (first < 0) first = i; last = i; } }
  if (first < 0) return { name, value, silent: true, rate };
  let sum = 0, sq = 0;
  for (let i = first; i <= last; i++) { const x = (L[i] + Rt[i]) / 2; sum += x; sq += x * x; }
  const len = last - first + 1;
  // the level in the 5 ms before the last audible sample: small after a decay, large when a sound is cut off
  let tail = 0;
  for (let i = Math.max(first, last - Math.round(rate * 0.005)); i <= last; i++) tail = Math.max(tail, Math.abs(L[i]), Math.abs(Rt[i]));
  // a tick: one sample that stands five times above its four neighbours on each side (a source heard for a sample before its
  // envelope starts makes one; nothing in a tone or in filtered noise does)
  let ticks = 0, tick = 0;
  for (let i = first; i <= last; i++) {
    const a = Math.max(Math.abs(L[i]), Math.abs(Rt[i]));
    if (a < 0.02) continue;
    let near = 0.002;
    for (let k = -4; k <= 4; k++) { const j = i + k; if (k && j >= 0 && j < n) near = Math.max(near, Math.abs(L[j]), Math.abs(Rt[j])); }
    if (a > 5 * near) { ticks++; tick = Math.max(tick, a); }
  }
  // still sounding where the recording stops
  const open = last >= n - 2;
  // the spectrum: Hann windows of 4096 samples over the sound, magnitudes summed
  const N = 4096, mag = new Float64Array(N / 2), re = new Float64Array(N), im = new Float64Array(N);
  const fft = () => {
    for (let i = 1, j = 0; i < N; i++) { let bit = N >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
    for (let size = 2; size <= N; size <<= 1) {
      const ang = (-2 * Math.PI) / size, wr = Math.cos(ang), wi = Math.sin(ang);
      for (let s = 0; s < N; s += size) {
        let cr = 1, ci = 0;
        for (let k = 0; k < size / 2; k++) {
          const a = s + k, b = a + size / 2, tr = re[b] * cr - im[b] * ci, ti = re[b] * ci + im[b] * cr;
          re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti;
          const ncr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = ncr;
        }
      }
    }
  };
  for (let s = first; s < last; s += N / 2) {
    for (let i = 0; i < N; i++) { const k = s + i; re[i] = k <= last && k < n ? ((L[k] + Rt[k]) / 2) * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (N - 1))) : 0; im[i] = 0; }
    fft();
    for (let i = 0; i < N / 2; i++) mag[i] += Math.hypot(re[i], im[i]);
  }
  let num = 0, den = 0, numAll = 0, denAll = 0, top = 0, note = 0;
  for (let i = 1; i < N / 2; i++) {
    const f = (i * rate) / N;
    numAll += f * mag[i]; denAll += mag[i];
    if (f >= 100 && f <= 4000) { num += f * mag[i]; den += mag[i]; }
    if (f >= 300 && f <= 5000 && mag[i] > top) { top = mag[i]; note = f; }
  }
  const out = { name, value, rate, seconds: +(len / rate).toFixed(3), peak: +peak.toFixed(3), rms: +Math.sqrt(sq / len).toFixed(4), dc: +(sum / len).toFixed(4), tail: +tail.toFixed(4), ticks, tick: +tick.toFixed(3), open, sweep: Math.round(num / (den || 1)), note: Math.round(note), bright: Math.round(numAll / (denAll || 1)), others: (window.__heard || []).filter((x) => x !== name) };
  if (wav) {
    // 16-bit stereo, from 50 ms before the sound to its end
    const a = Math.max(0, first - Math.round(rate * 0.05)), b = last + 1, frames = b - a, buf = new DataView(new ArrayBuffer(44 + frames * 4));
    const str = (o, s) => { for (let i = 0; i < s.length; i++) buf.setUint8(o + i, s.charCodeAt(i)); };
    str(0, 'RIFF'); buf.setUint32(4, 36 + frames * 4, true); str(8, 'WAVEfmt '); buf.setUint32(16, 16, true); buf.setUint16(20, 1, true); buf.setUint16(22, 2, true);
    buf.setUint32(24, rate, true); buf.setUint32(28, rate * 4, true); buf.setUint16(32, 4, true); buf.setUint16(34, 16, true); str(36, 'data'); buf.setUint32(40, frames * 4, true);
    for (let i = 0; i < frames; i++) { buf.setInt16(44 + i * 4, Math.max(-1, Math.min(1, L[a + i])) * 32767, true); buf.setInt16(46 + i * 4, Math.max(-1, Math.min(1, Rt[a + i])) * 32767, true); }
    let bin = ''; const bytes = new Uint8Array(buf.buffer);
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    out.wav = btoa(bin);
  }
  return out;
};

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const fails = [], errors = [];
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    await page.addInitScript(TAP);
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(base + '#/lobby', { waitUntil: 'load' });
    await page.waitForTimeout(800);
    // the one switch turns music and effects on together, so the music is switched off after it, and its last notes are left to end
    const quiet = await page.evaluate(async () => {
      const A = await import('/js/audio.js'), wait = (ms) => new Promise((r) => setTimeout(r, ms));
      await A.setSoundOn(true);
      await wait(300);
      await A.setMusic(false);
      const R = window.__rec;
      for (let i = 0; i < 40 && !R.ready; i++) await wait(100);
      if (!R.ready) return { ok: false, state: 'the recorder did not start' };
      for (let tries = 0; tries < 12; tries++) {
        await wait(500);
        R.left = []; R.on = true;
        await wait(400);
        R.on = false;
        let peak = 0;
        for (const c of R.left) for (let i = 0; i < c.length; i++) peak = Math.max(peak, Math.abs(c[i]));
        if (R.left.length && peak < 0.001) return { ok: true, state: A.getState() };
      }
      return { ok: false, state: A.getState() };
    });
    if (!quiet.ok) throw new Error('the engine was not silent with the music off: ' + JSON.stringify(quiet.state));
    if (WAV) fs.mkdirSync(WAV, { recursive: true });
    if (CONTROL) {
      // the closing cadence holds its last chord for over a second: the recording stops 0.9 s in, so it ends while loud
      const m = await page.evaluate(PLAY, { name: 'gftotal', value: null, wav: false, cutMs: 900 });
      const seen = !m.silent && (m.tail > 0.03 || m.open);
      console.log(`control: gftotal stopped 0.9 s in ends at level ${m.tail}${m.open ? ', still sounding where the recording stops' : ''}: ${seen ? 'reported' : 'NOT reported'}`);
      if (!seen) process.exitCode = 1;
      return;
    }
    if (MUSIC) {
      for (const name of ['candy', 'candyfree']) {
        if (!(await page.evaluate(QUIET))) fails.push(`${name}: the engine was not silent before the loop`);
        const m = await page.evaluate(LOOP, { name });
        const steps = Math.min(m.one.length, m.two.length);
        const mean = (a) => a.slice(0, steps).reduce((x, y) => x + y, 0) / steps;
        const a = mean(m.one), b = mean(m.two);
        // a step differs when the two passes are more than a third apart (and the louder is above a whisper)
        let off = 0, worst = 0;
        for (let i = 0; i < steps; i++) { const hi = Math.max(m.one[i], m.two[i]), d = hi > 0.01 ? Math.abs(m.one[i] - m.two[i]) / hi : 0; if (d > 0.33) off++; worst = Math.max(worst, d); }
        console.log(`${name} ("${m.title}"): a loop of ${m.loop} s from ${m.from} s after the audio started; peak ${m.peak}; ${m.ticks} tick(s); level ${a.toFixed(4)} on the first pass and ${b.toFixed(4)} on the second; ${off} of ${steps} steps more than a third apart (the widest ${(worst * 100).toFixed(0)}%)`);
        if (m.peak > 0.98) fails.push(`${name}: clips (peak ${m.peak})`);
        if (m.ticks) fails.push(`${name}: ${m.ticks} tick(s), the largest ${m.tick}`);
        if (steps < 100) fails.push(`${name}: only ${steps} steps of each pass were recorded`);
        if (Math.abs(a - b) > 0.05 * Math.max(a, b)) fails.push(`${name}: the two passes differ in level (${a.toFixed(4)} and ${b.toFixed(4)})`);
        if (off > steps * 0.03) fails.push(`${name}: ${off} of ${steps} steps differ between the two passes`);
      }
      if (errors.length) fails.push('page errors: ' + errors.join(' | '));
      if (fails.length) { console.log('FAIL'); fails.forEach((f) => console.log('  ' + f)); process.exitCode = 1; }
      else console.log('gumdropfalls music: ok (two loops: no clipping, no ticks, the second pass the same as the first)');
      return;
    }
    if (ECHO_MODE) {
      if (!(await page.evaluate(() => !!window.__echo))) throw new Error('the engine\'s echo was not found (a delay line whose output passes a gain)');
      // what the engine does to the echo at the game's two changes of loop, and the echo's time in each loop
      const toFree = await page.evaluate(CHANGE, { from: 'candy', to: 'candyfree' });
      const toBase = await page.evaluate(CHANGE, { from: 'candyfree', to: 'candy' });
      const BASE = toBase.after, FREE = toFree.after, LEVEL = toBase.level;
      const said = (c) => c.calls.map((x) => `${x.key}.${x.m}(${x.args.map((v, i) => (i === ({ cancelScheduledValues: 0, cancelAndHoldAtTime: 0 }[x.m] ?? 1) ? 'now' + (v - x.now > 0.0005 ? '+' + (v - x.now).toFixed(3) : '') : +(+v).toFixed(4))).join(', ')})`).join('; ') || 'nothing';
      console.log(`the echo's time: ${BASE} s under "candy" (the base game), ${FREE} s under "candyfree" (the free spins); its output level ${LEVEL}`);
      // 1. each effect's echo against the effect, in the loop it is heard under
      const IN_FREE = new Set(['gfbomb', 'gffly', 'gfmult', 'gfretrigger', 'gftotal']);
      console.log('effect          peak    echo     under    first echo at');
      const dB = (a, b) => 20 * Math.log10(a / b);
      for (const [name, values] of SOUNDS) {
        const value = values[0];
        const m = await page.evaluate(ECHO, { name, value, time: IN_FREE.has(name) ? FREE : BASE, level: LEVEL, secs: name === 'gftrigger' || name === 'gftotal' ? 3.6 : 2.4 });
        const label = value === null ? name : `${name}(${value})`;
        if (m.silent) { fails.push(`${label}: nothing was recorded`); continue; }
        const under = m.echoPeak > 0.0005 ? dB(m.peak, m.echoPeak) : Infinity;
        console.log(`${label.padEnd(15)} ${m.peak.toFixed(3).padStart(5)}   ${m.echoPeak > 0.0005 ? m.echoPeak.toFixed(4) : '  none'}   ${Number.isFinite(under) ? (under.toFixed(1) + ' dB').padStart(7) : '      -'}   ${m.echoPeak > 0.0005 ? m.echoFirst + ' s' : '-'}`);
        if (under < 15) fails.push(`${label}: its echo is ${under.toFixed(1)} dB under it (peak ${m.echoPeak} against ${m.peak}); 15 dB or more is wanted`);
      }
      // 2. a bomb's echo when its number lands: the tick comes 0.66 s after the bang (0.24 s growing, 0.42 s in flight), in the free spins
      const bomb = await page.evaluate(ECHO, { name: 'gfbomb', value: 3, time: FREE, level: LEVEL, secs: 2.4, window: [0.58, 0.78] });
      const tick = await page.evaluate(ECHO, { name: 'gfmult', value: 0, time: FREE, level: LEVEL, secs: 2.4 });
      const clear = bomb.inWindow > 0 ? dB(tick.peak, bomb.inWindow) : Infinity;
      console.log(`a bomb's echo when its number lands (0.58 to 0.78 s after the bang): ${bomb.inWindow} against the tick's ${tick.peak}, ${Number.isFinite(clear) ? clear.toFixed(1) + ' dB under' : 'silent'}`);
      if (clear < 20) fails.push(`a bomb's echo is ${clear.toFixed(1)} dB under the tick of its number landing; 20 dB or more is wanted`);
      // 3. the echo at a change of loop. One bell (the first star, 1046.5 Hz) is played, and 0.45 s on, with its first echo ringing,
      // the engine's own calls are made again. The echo's strongest note between 500 and 2400 Hz is read every 20 ms over 46 ms.
      const N = 2048, re = new Float64Array(N), im = new Float64Array(N);
      const fft = () => {
        for (let i = 1, j = 0; i < N; i++) { let bit = N >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
        for (let size = 2; size <= N; size <<= 1) {
          const ang = (-2 * Math.PI) / size, wr = Math.cos(ang), wi = Math.sin(ang);
          for (let st = 0; st < N; st += size) { let cr = 1, ci = 0; for (let k = 0; k < size / 2; k++) { const a = st + k, b = a + size / 2, tr = re[b] * cr - im[b] * ci, ti = re[b] * ci + im[b] * cr; re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti; const ncr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = ncr; } }
        }
      };
      const noteAt = (x, from, rate) => {
        let sq = 0;
        for (let i = 0; i < N; i++) { const v = x[from + i] || 0; sq += v * v; re[i] = v * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (N - 1))); im[i] = 0; }
        fft();
        let top = 0, at = 0;
        const mag = (i) => Math.hypot(re[i], im[i]);
        for (let i = Math.ceil((500 * N) / rate); i <= Math.floor((2400 * N) / rate); i++) if (mag(i) > top) { top = mag(i); at = i; }
        const a = mag(at - 1), b = mag(at), c = mag(at + 1), d = a - 2 * b + c;
        return { hz: ((at + (d ? (0.5 * (a - c)) / d : 0)) * rate) / N, rms: Math.sqrt(sq / N) };
      };
      const AT = 0.45;
      const bends = [];
      for (const [label, from, change] of [['base game to free spins', BASE, toFree], ['free spins to base game', FREE, toBase]]) {
        const still = await page.evaluate(ECHO, { name: 'gfstar', value: 0, time: from, level: LEVEL, secs: 1.6, keep: true });
        const moved = await page.evaluate(ECHO, { name: 'gfstar', value: 0, time: from, level: LEVEL, secs: 1.6, keep: true, replay: change.calls, at: AT });
        let worst = 0, worstHz = 0, ms = 0, heard = 0;
        const track = [];
        for (let k = 0; k * 0.02 <= 0.4; k++) {
          const i = Math.round((AT + k * 0.02) * still.rate), a = noteAt(still.echo, i, still.rate), b = noteAt(moved.echo, i, still.rate);
          if (a.rms < 0.0005 || b.rms < 0.0005) continue;
          const semis = 12 * Math.log2(b.hz / a.hz);
          track.push(Math.round(b.hz));
          heard = Math.max(heard, b.rms);
          if (Math.abs(semis) > Math.abs(worst)) { worst = semis; worstHz = b.hz; }
          if (Math.abs(semis) > 0.5) ms = k * 20 + 46;
        }
        bends.push({ label, worst, ms });
        console.log(`a change of loop, ${label}: the engine calls ${said(change)}. A bell's echo (${noteAt(still.echo, Math.round(AT * still.rate), still.rate).hz.toFixed(0)} Hz, level ${heard.toFixed(4)} against the bell's ${still.peak}) ${Math.abs(worst) > 0.5 ? `bends by up to ${Math.abs(worst).toFixed(1)} semitones (${worstHz.toFixed(0)} Hz) and is last more than half a semitone out ${ms} ms after the change (a bent echo is itself echoed one echo later), every 20 ms: ${track.join(', ')} Hz` : 'keeps its pitch (within half a semitone)'}`);
      }
      if (errors.length) fails.push('page errors: ' + errors.join(' | '));
      if (fails.length) { console.log('FAIL'); fails.forEach((f) => console.log('  ' + f)); process.exitCode = 1; }
      else console.log(`gumdropfalls echo: ok (every effect's echo 15 dB or more under it; a bomb's echo 20 dB or more under its number's tick). Measured, not failed: at a change of loop a ringing echo ${bends.some((b) => Math.abs(b.worst) > 0.5) ? `bends by up to ${Math.max(...bends.map((b) => Math.abs(b.worst))).toFixed(1)} semitones` : 'keeps its pitch'}`);
      return;
    }
    console.log('effect          seconds   peak    rms     end     note   sweep  bright');
    let count = 0;
    const intruders = new Set();
    const clock = () => page.evaluate(() => window.__rec.ctx.currentTime);
    const labelOf = (name, value) => (value === null ? name : `${name}(${value})`);
    // a recording that another of the page's sounds fell into is taken again (up to three times)
    const record = async (name, value, wav) => {
      let m;
      for (let tries = 0; tries < 3; tries++) {
        await page.evaluate(QUIET); // silence between effects, long enough for the last one's echoes to end
        const at = await clock();
        m = await page.evaluate(PLAY, { name, value, wav });
        m.at = at;
        if (m.silent || !m.others.length) break;
        m.others.forEach((x) => intruders.add(x));
        await page.waitForTimeout(2500);
      }
      if (!m.silent && m.others.length) fails.push(`${labelOf(name, value)}: another sound (${m.others.join(', ')}) played during each of three recordings`);
      return m;
    };
    // the same effects again at each moment; a moment the run has already passed is played at once
    const heard = {}; // label -> [{ at, peak, seconds }]
    const moments = [];
    const again = async (k) => {
      const now = await clock();
      if (now < MOMENTS[k]) await page.waitForTimeout((MOMENTS[k] - now) * 1000 + 30);
      const from = await clock();
      for (const [name, value] of k === 0 ? AGAIN.slice(0, 2) : AGAIN) {
        const m = await record(name, value, false);
        count++;
        if (m.silent) { fails.push(`${labelOf(name, value)}: nothing was recorded ${Math.round(m.at)} s in`); continue; }
        (heard[labelOf(name, value)] ||= []).push({ at: m.at, peak: m.peak, seconds: m.seconds });
      }
      moments.push(`${from.toFixed(1)} to ${(await clock()).toFixed(1)}`);
    };
    const MOMENTS_ON = !ONLY && !ALL;
    let next = 0;
    if (MOMENTS_ON) { await again(0); next = 1; }
    for (const [name, values, rising, measure] of SOUNDS) {
      const got = [];
      for (const value of values) {
        if (MOMENTS_ON && next < MOMENTS.length && (await clock()) >= MOMENTS[next]) await again(next++);
        const m = await record(name, value, !!WAV);
        const label = labelOf(name, value);
        if (!m.silent && AGAIN.some(([n, v]) => n === name && v === value)) (heard[label] ||= []).push({ at: m.at, peak: m.peak, seconds: m.seconds });
        if (!m.silent) m.pitch = measure === 'note' ? m.note : m.sweep;
        count++;
        if (m.silent) { fails.push(`${label}: nothing was recorded`); continue; }
        if (WAV && m.wav) fs.writeFileSync(path.join(WAV, `${name}${value === null ? '' : '-' + value}.wav`), Buffer.from(m.wav, 'base64'));
        got.push(m);
        console.log(`${label.padEnd(15)} ${String(m.seconds).padStart(6)}  ${String(m.peak).padStart(6)}  ${String(m.rms).padStart(6)}  ${String(m.tail).padStart(6)}  ${String(m.note).padStart(6)}  ${String(m.sweep).padStart(6)}  ${String(m.bright).padStart(6)}`);
        if (m.peak < 0.02) fails.push(`${label}: too quiet to hear (peak ${m.peak})`);
        if (m.peak > 0.98) fails.push(`${label}: clips (peak ${m.peak})`);
        if (m.open) fails.push(`${label}: still sounding after eight seconds`);
        else if (m.tail > 0.03) fails.push(`${label}: cut off while loud, which clicks (level ${m.tail} in its last 5 ms)`);
        if (Math.abs(m.dc) > 0.01) fails.push(`${label}: a DC offset of ${m.dc}`);
        if (m.ticks) fails.push(`${label}: ${m.ticks} tick(s), the largest ${m.tick} (one sample standing alone above its neighbours)`);
      }
      if (rising && got.length === values.length) {
        const down = [];
        for (let i = 1; i < got.length; i++) if (got[i].pitch <= got[i - 1].pitch) down.push(`${values[i - 1]} to ${values[i]} (${got[i - 1].pitch} to ${got[i].pitch} Hz)`);
        if (down.length) fails.push(`${name}: the pitch does not rise for ${rising}: ${down.join(', ')}`);
        else console.log(`  ${name}: higher for ${rising}, ${got[0].pitch} to ${got[got.length - 1].pitch} Hz in ${got.length} steps`);
      }
    }
    if (MOMENTS_ON) {
      while (next < MOMENTS.length) await again(next++);
      // each effect's takes against its quietest: a note that lost its fade is louder and longer
      const off = [];
      for (const [label, takes] of Object.entries(heard)) {
        const base = takes.reduce((a, b) => (b.peak < a.peak ? b : a));
        for (const t of takes) if (t.peak > base.peak * 1.05 || Math.abs(t.seconds - base.seconds) > 0.15) off.push(`${label} ${Math.round(t.at)} s in: peak ${t.peak}, ${t.seconds} s (${Math.round(base.at)} s in: peak ${base.peak}, ${base.seconds} s)`);
      }
      const spans = [[8, 16], [32, 64], [128, 256]].map(([lo, hi]) => Object.values(heard).flat().filter((t) => t.at >= lo && t.at < hi).length);
      if (spans.some((n) => !n)) fails.push(`the moments: no effect was played in one of the three spans (8 to 16, 32 to 64, 128 to 256 s in: ${spans.join(', ')} takes), so the check did not run`);
      if (off.length) fails.push(`${off.length} take(s) differ with the moment they were played: ${off.join('; ')}`);
      else console.log(`  the same whenever played: ${Object.keys(heard).length} effects, ${Object.values(heard).flat().length} takes, again at ${moments.join(', ')} s after the audio started (${spans.join(', ')} takes in the three spans)`);
    } else console.log(ALL ? '  (--all: each effect once, with no argument; the three moments were not played)' : '  (--only: the three moments were not played)');
    if (intruders.size) console.log(`  (recordings taken again because the page played ${[...intruders].join(', ')} meanwhile)`);
    if (errors.length) fails.push('page errors: ' + errors.join(' | '));
    if (fails.length) { console.log('FAIL'); fails.forEach((f) => console.log('  ' + f)); process.exitCode = 1; }
    else console.log(`${ALL ? 'the engine\'s other sounds' : 'gumdropfalls sounds'}: ok (${count} recordings of ${SOUNDS.length} effects: audible, no clipping, no ticks, clean endings, no DC offset${ALL ? '' : ', pitch rising where the design says so'}${MOMENTS_ON ? ', the same whenever played' : ''})`);
  } catch (e) {
    console.log('FATAL ' + e.message);
    process.exitCode = 1;
  } finally {
    await browser.close();
    server.close();
  }
});
