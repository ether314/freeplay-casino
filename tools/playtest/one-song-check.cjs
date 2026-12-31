// The sound rules of js/audio.js, checked in a headless browser:
//   - one song at a time, never a bed or layer under it, and the next starts only when the last is silent;
//   - two open tabs never both play;
//   - one effect at a time, a lower priority dropped, and the song dipped while an effect plays;
//   - the song and effect packs (js/songs/, js/sfx/) are installed.
// What sounds is counted in the audio graph itself (what leads into the music bus and into the effects bus), not only in what the
// engine says of itself. Usage: node tools/playtest/one-song-check.cjs   (about 20 seconds)
const { run } = require('./sound-serve.cjs');

// runs in the page before the engine: the buses are known by their levels (music 0.72, effects 0.9), and what leads into each is kept
const SPY = () => {
  const connect = AudioNode.prototype.connect;
  const disconnect = AudioNode.prototype.disconnect;
  const into = new Map();
  const bus = {};
  AudioNode.prototype.connect = function (dest, ...rest) {
    if (this instanceof GainNode && !bus.music && Math.abs(this.gain.value - 0.72) < 0.001) bus.music = this;
    else if (this instanceof GainNode && !bus.fx && Math.abs(this.gain.value - 0.9) < 0.001) bus.fx = this;
    if (dest instanceof AudioNode) (into.get(dest) || into.set(dest, new Set()).get(dest)).add(this);
    return connect.call(this, dest, ...rest);
  };
  AudioNode.prototype.disconnect = function (...args) {
    for (const sources of into.values()) sources.delete(this);
    return disconnect.apply(this, args);
  };
  window.__live = (name) => into.get(bus[name])?.size || 0;
  // every source started, so a part that joins the effect playing can be told from one that was dropped
  window.__started = 0;
  for (const proto of [OscillatorNode.prototype, AudioBufferSourceNode.prototype]) {
    const start = proto.start;
    proto.start = function (...args) {
      window.__started++;
      return start.apply(this, args);
    };
  }
  window.__songLog = [];
};

run(async ({ browser, base, check }) => {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  await context.addInitScript(SPY);
  const errors = [];
  const open = async (hash) => {
    const page = await context.newPage();
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto(base + hash, { waitUntil: 'load' });
    await page.waitForTimeout(800);
    return page;
  };
  const a = await open('#/');

  const songs = await a.evaluate(async () => {
    const A = await import('/js/audio.js');
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    let most = 0;
    let told = 0;
    const sample = setInterval(() => { most = Math.max(most, window.__live('music')); told = Math.max(told, A.trackState().length); }, 10);
    await A.setSoundOn(true);
    await wait(900);
    const first = window.__live('music');
    for (const [name, ms] of [['gem', 900], ['arcade', 100], ['lobby', 60], ['felt', 700]]) { A.setTrack(name); await wait(ms); }
    A.setMode('jackpot');
    await wait(700);
    A.setMode(null);
    await wait(700);
    const playing = A.getState().track;
    await A.setMusic(false);
    await wait(600);
    const muted = window.__live('music');
    await A.setMusic(true);
    await wait(900);
    clearInterval(sample);
    return { first, most, told, playing, muted, again: window.__live('music'), log: window.__songLog.map((e) => `${e.ev} ${e.name}`) };
  });
  check(songs.first === 1 && songs.again === 1, `one thing sounds into the music bus while music is on (${songs.first}, ${songs.again})`);
  check(songs.most === 1 && songs.told === 1, `never two while songs change (most ${songs.most}, engine says ${songs.told})`);
  check(songs.playing === 'Card Room' && songs.muted === 0, `the last song asked for plays (${songs.playing}) and muting leaves none (${songs.muted})`);
  const paired = songs.log.every((line, i) => line === (i % 2 ? songs.log[i - 1].replace('start', 'silent') : line) && line.startsWith(i % 2 ? 'silent' : 'start'));
  check(songs.log.length >= 9 && paired, `each song is silent before the next starts (${songs.log.join(', ')})`);

  const fx = await a.evaluate(async () => {
    const A = await import('/js/audio.js');
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const now = () => A.effectState()?.name || null;
    const out = {};
    await wait(600);
    out.before = A.musicGain();
    A.sfx('jackpot', 2);
    await wait(250);
    out.during = A.musicGain();
    A.sfx('click');
    out.lower = now();
    A.stopSfx();
    A.sfx('click');
    A.sfx('jackpot', 2);
    out.higher = now();
    A.sfx('jackpot', 1);
    out.same = now();
    out.left = A.effectState()?.left;
    await wait(2300);
    out.ended = now();
    out.after = A.musicGain();
    for (const name of ['win', 'coins', 'big', 'wheel', 'spin', 'jackpot', 'bonus', 'tier']) { A.sfx(name); await wait(20); }
    await wait(100);
    out.stacked = window.__live('fx');
    return out;
  });
  check(fx.lower === 'jackpot', `a lower priority effect is dropped while a higher one plays (${fx.lower})`);
  check(fx.higher === 'jackpot' && fx.same === 'jackpot', `a higher or equal one replaces it (${fx.higher}, ${fx.same})`);
  check(fx.stacked === 1, `one effect sounds after eight in a row (${fx.stacked})`);
  check(fx.left > 0 && fx.left <= 2 && fx.ended === null, `an effect is over within two seconds (${fx.left} left at its start, then ${fx.ended})`);
  check(fx.before > 0.6 && fx.during < 0.35 && fx.after > 0.6, `the song dips while an effect plays (${[fx.before, fx.during, fx.after].map((v) => v.toFixed(2)).join(', ')})`);

  // a short effect made only of noise is over when its noise is: it does not hold the dip or the priority for two seconds
  const short = await a.evaluate(async () => {
    const A = await import('/js/audio.js');
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    A.stopSfx();
    A.sfx('card');
    const left = A.effectState()?.left;
    A.sfx('big');
    await wait(100);
    await A.setFx(false);
    await wait(150);
    const off = { state: A.effectState(), live: window.__live('fx') };
    await A.setFx(true);
    return { left, off };
  });
  check(short.left > 0 && short.left < 0.5, `a short noise effect ends when its sound does (${short.left} s left at its start)`);
  check(short.off.state === null && short.off.live === 0, `switching effects off cuts the one playing (${JSON.stringify(short.off)})`);

  // a cue that follows another effect is heard: it replaces it, or sounds inside it when it is a part of it
  const cues = await a.evaluate(async () => {
    const A = await import('/js/audio.js');
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const after = async (first, ms, next, arg) => {
      A.stopSfx();
      await wait(50);
      A.sfx(first);
      await wait(ms);
      const before = window.__started;
      A.sfx(next, arg);
      const now = A.effectState();
      return { name: now?.name, left: now?.left, started: window.__started - before, live: window.__live('fx') };
    };
    const out = {
      replaced: [await after('gfwin', 600, 'gfpop'), await after('gfbombland', 60, 'gfdrop')].map((r) => r.name),
      parts: [await after('big', 450, 'countup', 14), await after('gfbig', 500, 'gfstar', 0), await after('gfbig', 690, 'gfstar', 2), await after('gfbomb', 205, 'gffly')],
      dropped: await after('jackpot', 100, 'countup', 14),
    };
    A.stopSfx();
    return out;
  });
  check(`${cues.replaced}` === 'gfpop,gfbombland', `the candy burst follows its win and a bomb's landing outlasts the next thud (${cues.replaced})`);
  check(cues.parts.every((p) => p.started > 0 && p.live === 1 && p.left > 0 && p.left <= 2) && `${cues.parts.map((p) => p.name)}` === 'big,gfbig,gfbig,gfbomb', `count-up, stars and flying number sound inside their effect (${cues.parts.map((p) => `${p.name} ${p.started} ${p.left}`).join(', ')})`);
  check(cues.dropped.started === 0 && cues.dropped.name === 'jackpot', `a part whose effect is not playing is still dropped under a higher one (${cues.dropped.name}, ${cues.dropped.started})`);

  // the stingers of js/sound-modes.js wait out a higher effect, and the song is back once each effect has ended
  for (const [what, name] of [['high stakes', 'highrollin'], ['level up', 'levelup'], ['100x win', 'jackpot']]) {
    const page = await (await browser.newContext()).newPage();
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(base + '#/dice', { waitUntil: 'load' });
    await page.waitForTimeout(800);
    const seen = await page.evaluate(async (name) => {
      const A = await import('/js/audio.js');
      const S = await import('/js/store.js');
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      await A.setSoundOn(true);
      await wait(900);
      const heard = new Set();
      let quiet = performance.now();
      let low = 0;
      const sample = setInterval(() => {
        const playing = A.effectState();
        if (playing) {
          heard.add(playing.name);
          quiet = performance.now();
        } else if (performance.now() - quiet > 700) low += A.musicGain() < 0.6 ? 1 : 0;
      }, 20);
      if (name === 'levelup') {
        S.unlockAchievement('one-song-check', 200);
        await wait(1500);
        A.sfx('jackpot', 2);
      } else {
        S.placeBet(name === 'jackpot' ? 100 : 3000);
        S.payout(name === 'jackpot' ? 10000 : 6000);
        S.finishRound();
        if (name === 'highrollin') A.sfx('win'); // the game's own result sound
      }
      await wait(6500);
      clearInterval(sample);
      return { heard: [...heard], low };
    }, name);
    check(seen.heard.includes(name), `${what}: ${name} is heard (${seen.heard})`);
    check(seen.low === 0, `${what}: the song is not left dipped after an effect ends (${seen.low} low samples)`);
    await page.context().close();
  }

  // a mode that ends while the tab is hidden does not come back with the tab
  const hidden = await a.evaluate(async () => {
    const A = await import('/js/audio.js');
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const show = (v) => {
      Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => v });
      document.dispatchEvent(new Event('visibilitychange'));
    };
    A.setMode('jackpot');
    await wait(900);
    show('hidden');
    await wait(200);
    A.setMode(null);
    await wait(200);
    show('visible');
    await wait(900);
    delete document.visibilityState;
    return { playing: A.trackState().map((s) => s.name), live: window.__live('music') };
  });
  check(hidden.live === 1 && hidden.playing.length === 1 && hidden.playing[0] !== 'jackpot', `the tab comes back to the screen's song, not the mode that ended (${hidden.playing}, ${hidden.live})`);

  const packs = await a.evaluate(async () => {
    const A = await import('/js/audio.js');
    const [songPacks, sfxPacks] = [await import('/js/songs/index.js'), await import('/js/sfx/index.js')];
    return { songs: songPacks.SONG_PACKS.length, sfx: sfxPacks.SFX_PACKS.length, route: A.trackFor('andarbahar', 'lounge'), velvet: A.TRACK_DEFS.velvet?.title };
  });
  check(packs.songs === 4 && packs.sfx === 4 && packs.route === 'velvet' && packs.velvet === 'Velvet Corner', `the packs are installed and give their screens their songs (${JSON.stringify(packs)})`);

  // two tabs: a press in one takes the song, and the other is silent first
  const b = await open('#/dice');
  const live = async () => [await a.evaluate(() => window.__live('music')), await b.evaluate(() => window.__live('music'))];
  await a.keyboard.press('Shift');
  await a.waitForTimeout(900);
  const alone = await live();
  await b.keyboard.press('Shift');
  await b.waitForTimeout(1400);
  const second = await live();
  const panel = (page) => page.evaluate(() => document.querySelector('.snd-now')?.textContent || '');
  const told = [await panel(a), await panel(b)];
  check(told[0] === 'Playing in another tab' && told[1].startsWith('Now playing: '), `the silent tab's sound panel says where the song is (${told.join(' | ')})`);
  await a.keyboard.press('Shift');
  await a.waitForTimeout(1400);
  const back = await live();
  check(`${alone}` === '1,0' && `${second}` === '0,1' && `${back}` === '1,0', `the tab last pressed has the only song (${alone} | ${second} | ${back})`);
  const events = [];
  for (const [tab, page] of [['a', a], ['b', b]]) events.push(...(await page.evaluate(() => window.__songLog)).map((e) => ({ ...e, tab })));
  events.sort((x, y) => x.t - y.t || (x.ev === 'silent' ? -1 : 1));
  const sounding = new Set();
  let both = 0;
  for (const e of events) {
    if (e.ev === 'start') sounding.add(e.tab);
    else sounding.delete(e.tab);
    both = Math.max(both, sounding.size);
  }
  check(both === 1 && events.some((e) => e.tab === 'b'), `the two tabs' songs never overlap (most at once ${both})`);
  check(errors.length === 0, `no errors (${errors.slice(0, 2).join(' | ')})`);
});
