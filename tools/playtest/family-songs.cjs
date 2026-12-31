// A style per game family (js/songs/families.js). Opens every lobby route and reads the song it asks for, then holds the floor to:
//   - no two games side by side in a family's list (js/families.js, in lobby order) play the same song;
//   - a Boost plays its base game's song, and no song of one family is heard in another;
//   - each family has several songs, and every song of the pack is heard somewhere;
//   - games with a song of their own keep it;
//   - the pack's songs have titles of their own and eight bars of sixteen steps.
// Loudness is tracks.cjs's job (--all), and one song at a time is one-song-check.cjs's and sin-songs.cjs's.
// Usage: node tools/playtest/family-songs.cjs   (about 40 seconds)
const { run } = require('./sound-serve.cjs');

// the games that keep the song they had: route, title
const OWN = {
  gem3d: 'Gem Rush Anthem', gemhd: 'Gem Rush HD Anthem', gumdropfalls: 'Gumdrop Falls', vaultrush: 'Vault Heist', scratch: 'Lucky Scratch', triple: 'Neon Lights Swing', tworeel: 'Blue Hole',
  crash: 'Rocket Climb', mines: 'Minefield', horses: 'Paddock Gallop', keno: 'Lucky Draw', wheel: 'Wheel Spin', roulette: 'Red and Black', rps: 'Hand Game', walk: 'Ladder Walk', twobag: 'Bag Draw', andarbahar: 'Velvet Corner',
};
const FEWEST = { cards: 7, dice: 9, numbers: 8, wheels: 3, arcade: 5, slots: 16 };
// the one pair that is not a pair of neighbours here: Boost Dice is Dice's own Boost
const BOOST_OF = { boostdice: 'dice' };

run(async ({ browser, base, check }) => {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + '#/', { waitUntil: 'load' });
  await page.waitForSelector('a.tile', { timeout: 15000 });
  const ids = await page.$$eval('a.tile', (els) => [...new Set(els.map((e) => (e.getAttribute('href') || '').replace(/^#\//, '')).filter(Boolean))]);
  const seen = await page.evaluate(async (routes) => {
    const A = await import('/js/audio.js');
    const F = await import('/js/families.js');
    const lounge = Object.keys((await import('/js/songs/lounge.js')).default({}).screens);
    const pack = Object.keys((await import('/js/songs/families.js')).default({ build: (o) => o, DRUM: {} }).songs);
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    await A.setMusic(true);
    await wait(900);
    const titles = {};
    for (const id of routes) {
      location.hash = '#/' + id;
      await wait(40);
      titles[id] = A.getState().track;
    }
    const family = Object.fromEntries(routes.map((id) => [id, F.familyOf(id)]));
    const defs = Object.entries(A.TRACK_DEFS).map(([name, d]) => ({ name, title: d.title, bars: d.melody.length === 8 && Array.from(d.melody).every((b) => b.length === 16) }));
    return { titles, family, lists: F.FAMILIES, lounge, pack, defs };
  }, ids);
  const { titles, family, lists, lounge } = seen;
  check(ids.length > 400 && ids.every((id) => titles[id]), `every lobby route asks for a song (${ids.length} routes, silent: ${ids.filter((id) => !titles[id]).join(' ') || 'none'})`);

  const repeats = [];
  for (const list of Object.values(lists)) {
    for (let i = 1; i < list.length; i++) {
      const [a, b] = [list[i - 1], list[i]];
      // Slots picks a random Gem Rush tune; two routes the lounge pack claimed are its choice
      if (a === 'slots' || b === 'slots' || BOOST_OF[b] === a || (lounge.includes(a) && lounge.includes(b))) continue;
      if (titles[a] === titles[b]) repeats.push(`${a}+${b} (${titles[a]})`);
    }
  }
  check(repeats.length === 0, `no two neighbours in a family's list share a song (${repeats.length} do: ${repeats.slice(0, 8).join(', ')})`);

  const split = ids.filter((id) => id !== 'slotsboost').map((id) => [id, BOOST_OF[id] || (id.endsWith('boost') ? id.slice(0, -5) : null)])
    .filter(([id, of]) => of && titles[of] !== undefined && titles[id] !== titles[of]);
  check(split.length === 0, `a Boost plays its base game's song (${split.map(([id, of]) => `${id}/${of}`).join(', ') || 'all do'})`);

  const byTitle = {};
  for (const id of ids) if (!(id in OWN) && !lounge.includes(id) && id !== 'slots' && id !== 'slotsboost') (byTitle[titles[id]] ||= new Set()).add(family[id]);
  const ownTitles = new Set(Object.values(OWN));
  const crossed = Object.entries(byTitle).filter(([t, f]) => f.size > 1 && !ownTitles.has(t));
  check(crossed.length === 0, `no family borrows another's song (${crossed.map(([t, f]) => `${t}: ${[...f].join('+')}`).join(', ') || 'none does'})`);

  const counts = Object.fromEntries(Object.keys(FEWEST).map((f) => [f, new Set(ids.filter((id) => family[id] === f && id !== 'slots' && id !== 'slotsboost' && !lounge.includes(id)).map((id) => titles[id])).size]));
  check(Object.entries(FEWEST).every(([f, n]) => counts[f] >= n), `each family has several songs (${JSON.stringify(counts)}, at least ${JSON.stringify(FEWEST)})`);

  const heard = new Set(Object.values(titles));
  const unheard = seen.defs.filter((d) => seen.pack.includes(d.name) && !heard.has(d.title));
  check(seen.pack.length >= 28 && unheard.length === 0, `every one of the pack's ${seen.pack.length} songs is heard on some route (unheard: ${unheard.map((d) => d.name).join(' ') || 'none'})`);

  const lost = Object.entries(OWN).filter(([id, t]) => titles[id] !== t);
  check(lost.length === 0, `games with a song of their own keep it (${lost.map(([id, t]) => `${id}: ${titles[id]}, not ${t}`).join(', ') || 'all do'})`);

  const names = seen.defs.map((d) => d.title);
  check(new Set(names).size === names.length && seen.defs.filter((d) => seen.pack.includes(d.name)).every((d) => d.bars), 'every song has a title of its own, and the pack\'s songs eight bars of sixteen steps');
  check(errors.length === 0, `no page errors (${errors.join(' | ')})`);
});
