// Each of the nine arcade mini-games has its own hit, tap, miss, lost life, finish and new-best effects, chosen by route, audible
// and silent by two seconds. Gem Echo's four gems keep their pitched notes, and a right tap is not cut off by a score sound.
// Usage: node tools/playtest/minigame-sfx.cjs
const { run } = require('./sound-serve.cjs');

const GAMES = ['catch', 'dig', 'echo', 'lockpick', 'memory', 'reaction', 'stack', 'strike', 'whack'];
// what js/minigames/cue.js and js/fx.js ask for in a round
const EVENTS = ['chime', 'coin', 'click', 'tick', 'bust', 'win', 'lose', 'bonus'];
const GEM_NOTES = [0, 2, 3, 5]; // js/minigames/cue.js
const PITCHES = [523.25, 659.26, 783.99, 1046.5]; // C, E, G and the C above, in the chime's octave

run(async ({ browser, base, check }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await context.addInitScript(() => {
    window.__sfxLog = [];
    // the frequency each oscillator of an off-line render is first given
    window.__freqs = [];
    const make = BaseAudioContext.prototype.createOscillator;
    BaseAudioContext.prototype.createOscillator = function () {
      const o = make.call(this);
      const set = o.frequency.setValueAtTime.bind(o.frequency);
      o.frequency.setValueAtTime = (v, t) => { window.__freqs.push(v); return set(v, t); };
      return o;
    };
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + '#/', { waitUntil: 'load' });
  await page.waitForTimeout(800);

  const out = await page.evaluate(async ([games, events, notes]) => {
    const A = await import('/js/audio.js');
    const names = {};
    const bad = [];
    const seen = new Set();
    for (const game of games) {
      history.replaceState(null, '', `#/${game}`);
      for (const event of [...events, ...(game === 'stack' ? ['stop'] : [])]) {
        const sound = A.effectFor?.(event) ?? event;
        names[`${game} ${event}`] = sound;
        if (seen.has(sound) || !A.sfxNames().includes(sound)) continue;
        seen.add(sound);
        const r = await A.renderSfx(sound);
        if (r.peak < 0.02 || r.seconds > 2) bad.push(`${sound} peak ${r.peak} for ${r.seconds} s`);
      }
    }
    history.replaceState(null, '', '#/echo');
    const sound = A.effectFor?.('chime') ?? 'chime';
    const pitches = [];
    for (const n of notes) {
      window.__freqs = [];
      await A.renderSfx(sound, n);
      pitches.push(window.__freqs[0]);
    }
    history.replaceState(null, '', '#/');
    return { names, bad, pitches, sounds: seen.size };
  }, [GAMES, EVENTS, GEM_NOTES]);

  const wrong = Object.entries(out.names).filter(([k, v]) => !v.startsWith(`mg_${k.split(' ')[0]}_`)).map(([k, v]) => `${k} -> ${v}`);
  check(wrong.length === 0, `each mini-game chooses its own sounds (${wrong.length} did not: ${wrong.slice(0, 6).join('; ')})`);
  check(out.sounds >= 63, `${out.sounds} different effects over the nine games`);
  check(out.bad.length === 0, `each is audible and silent by 2 s (${out.bad.slice(0, 4).join('; ')})`);
  check(out.pitches.every((f, i) => Math.abs(f - PITCHES[i]) < 1), `Gem Echo's four notes: ${out.pitches.map((f) => f?.toFixed(1)).join(', ')} Hz`);

  // a real game of Gem Echo: clear round one, then the first right tap of round two sounds its note and nothing else
  await page.evaluate(() => {
    location.hash = '#/echo';
    window.__lit = [];
    new MutationObserver((records) => {
      for (const r of records) if (r.target.classList?.contains('ge-pad') && r.target.classList.contains('on') && !(r.oldValue || '').split(' ').includes('on')) window.__lit.push(Number(r.target.dataset.i));
    }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class'], attributeOldValue: true });
  });
  await page.waitForSelector('.mg-overlay .btn-primary', { timeout: 15000 });
  await page.click('.mg-overlay .btn-primary');
  const turn = (round) => page.waitForFunction((n) => document.querySelector('.ge-status')?.textContent.startsWith(`Round ${n}: your turn`), round, { timeout: 30000 });
  await turn(1);
  const first = await page.evaluate(() => window.__lit.slice(0, 1));
  await page.evaluate(() => { window.__lit = []; });
  await page.click(`.ge-pad[data-i="${first[0]}"]`);
  await page.evaluate(() => { window.__lit = []; });
  await turn(2);
  const second = await page.evaluate(() => window.__lit[0]);
  await page.evaluate(() => { window.__sfxLog = []; });
  await page.click(`.ge-pad[data-i="${second}"]`);
  await page.waitForTimeout(300);
  const after = await page.evaluate(() => window.__sfxLog.map((e) => e.name));
  check(after.filter((n) => n === 'chime').length === 1 && !after.includes('coin'), `a right tap in round two asks for its note alone: ${after.join(', ')}`);
  check(errors.length === 0, `no page errors (${errors.slice(0, 2).join(' | ')})`);
});
