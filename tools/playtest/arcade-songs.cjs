// The bright arcade pop pack (js/songs/arcade.js), checked in a headless browser:
//   - at least eight songs, each with its own title, eight bars of sixteen steps and a second tune;
//   - the free-play arcade games, Crash, Plinko and their Boosts start the pack's songs, a Boost its base game's; no other lobby
//     route does; games next to each other on this list differ, and every song of the pack is on some route;
//   - each song can be heard, and walking between them never has two: each is silent before the next starts.
// Loudness is tracks.cjs's job: TRACKS_ONLY=<names> node tools/playtest/tracks.cjs --all
// Usage: node tools/playtest/arcade-songs.cjs   (about a minute)
const { run } = require('./sound-serve.cjs');

const ROUTES = ['crash', 'crashboost', 'plinko', 'plinkoboost', 'gemstack', 'gembreaker', 'bingo', 'marbles', 'lottery', 'penalty',
  'gemswap', 'pachinko', 'coinpusher', 'whack', 'stack', 'reaction', 'catch', 'echo', 'strike', 'lockpick', 'dig', 'memory'];

run(async ({ browser, base, check }) => {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.addInitScript(() => { window.__songLog = []; });
  await page.goto(base + '#/', { waitUntil: 'load' });
  await page.waitForSelector('a.tile', { timeout: 15000 });
  const ids = await page.$$eval('a.tile', (els) => [...new Set(els.map((e) => (e.getAttribute('href') || '').replace(/^#\//, '')).filter(Boolean))]);

  const pack = await page.evaluate(async () => {
    const A = await import('/js/audio.js');
    // the pack's own names, read with a stand-in kit so nothing is installed twice
    const kit = { INST: {}, DRUM: {}, tone() {}, noise() {}, parseMelody: (b) => b, build: (o) => o };
    const names = Object.keys((await import('/js/songs/arcade.js')).default(kit).songs);
    const titles = Object.values(A.TRACK_DEFS).map((d) => d.title);
    return names.map((name) => {
      const d = A.TRACK_DEFS[name];
      const first = Array.from(d.melody, (b) => Array.from(b));
      const eight = (m) => m?.length === 8 && m.every((b) => b.length === 16);
      return {
        name,
        title: d.title,
        own: titles.filter((t) => t === d.title).length === 1,
        shape: d.bars === 8 && d.chords.length === 8 && eight(first) && first.flat().filter(Boolean).every((e) => e.m >= 48 && e.m <= 96 && e.len >= 1),
        second: eight(d.melodyB) && JSON.stringify(d.melodyB) !== JSON.stringify(first),
      };
    });
  });
  const failing = (key) => pack.filter((s) => !s[key]).map((s) => s.name).join(' ') || 'none';
  check(pack.length >= 8, `the arcade pack has at least eight songs (${pack.length})`);
  check(pack.every((s) => s.own), `each has a title of its own (not: ${failing('own')})`);
  check(pack.every((s) => s.shape), `each is eight bars of sixteen steps with notes in range (not: ${failing('shape')})`);
  check(pack.every((s) => s.second), `each has a second tune for its next time round (not: ${failing('second')})`);

  const titles = await page.evaluate(async (routes) => {
    const A = await import('/js/audio.js');
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    await A.setMusic(true);
    await wait(900);
    const out = {};
    for (const id of routes) {
      location.hash = '#/' + id;
      await wait(40);
      out[id] = A.getState().track;
    }
    location.hash = '#/';
    await wait(900);
    return out;
  }, ids);
  const mine = new Set(pack.map((s) => s.title));
  const without = ROUTES.filter((id) => !mine.has(titles[id]));
  check(without.length === 0, `the arcade games, Crash, Plinko and their Boosts play the pack (not: ${without.map((id) => `${id} (${titles[id]})`).join(', ') || 'none'})`);
  const others = ids.filter((id) => !ROUTES.includes(id) && mine.has(titles[id]));
  check(ids.length > 400 && others.length === 0, `no other lobby route does (${others.slice(0, 8).join(' ') || 'none'} of ${ids.length})`);
  const split = ROUTES.filter((id) => id.endsWith('boost') && titles[id] !== titles[id.slice(0, -5)]);
  check(split.length === 0, `a Boost plays its base game's song (not: ${split.join(' ') || 'none'})`);
  // the comments on the engine's own two loops in js/audio.js (and REVIEW.md) name the routes that still play them
  for (const [title, kept] of [['Coin Rush', ['bucketpick', 'dartaim']], ['Rocket Climb', ['balloonpump']]]) {
    const want = kept.flatMap((id) => [id, id + 'boost']).sort().join(' ');
    const got = ids.filter((id) => titles[id] === title).sort().join(' ');
    check(got === want, `${title} still plays on ${want} (on: ${got || 'none'})`);
  }
  const single = ROUTES.filter((id) => !id.endsWith('boost'));
  const repeats = single.filter((id, i) => i && titles[id] === titles[single[i - 1]]);
  check(repeats.length === 0, `games next to each other differ (same as the one before: ${repeats.join(' ') || 'none'})`);
  const unheard = pack.filter((s) => !ROUTES.some((id) => titles[id] === s.title)).map((s) => s.name);
  check(pack.length > 0 && unheard.length === 0, `every song of the pack is on some route (unheard: ${unheard.join(' ') || 'none'})`);

  const played = await page.evaluate(async (names) => {
    const A = await import('/js/audio.js');
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    window.__songLog.length = 0;
    let most = 0;
    const counting = setInterval(() => { most = Math.max(most, A.trackState().length); }, 10);
    const peaks = {};
    for (const name of names) {
      A.setTrack(name);
      await wait(700); // the one before fades out, this one comes in
      let peak = 0;
      const until = performance.now() + 1200;
      while (performance.now() < until) { peak = Math.max(peak, A.getLevel()); await wait(25); }
      peaks[name] = { peak: +peak.toFixed(3), playing: A.trackState().map((s) => s.name).join() };
    }
    clearInterval(counting);
    return { peaks, most, log: window.__songLog.map((e) => `${e.ev} ${e.name}`) };
  }, pack.map((s) => s.name));
  const quiet = Object.entries(played.peaks).filter(([name, p]) => p.peak < 0.1 || p.playing !== name);
  check(pack.length > 0 && quiet.length === 0, `each song starts and can be heard (not: ${quiet.map(([n, p]) => `${n} ${p.peak} ${p.playing}`).join(', ') || 'none'})`);
  const starts = played.log.filter((l) => l.startsWith('start '));
  // after the first line (the lobby's song going silent) the log must read silent x, start y, silent y, start z ...
  const paired = played.log.every((l, i) => (i === 0 ? l.startsWith('silent ') : i % 2 ? l.startsWith('start ') : l === played.log[i - 1].replace('start ', 'silent ')));
  check(played.most === 1 && starts.length >= pack.length && paired, `never two songs, each silent before the next (most ${played.most}: ${played.log.join(', ')})`);
  check(errors.length === 0, `no page errors (${errors.slice(0, 3).join(' | ')})`);
});
