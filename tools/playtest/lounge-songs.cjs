// The sunny lounge pack (js/songs/lounge.js), checked in a headless browser:
//   - at least eight new songs beside Velvet Corner, each with its own title and eight full bars;
//   - every song of the pack is what some screen plays: the lobby takes its four in turn, and the Arcade hub, Play money and the
//     table screens below have their own picks (a Boost plays its base game's);
//   - the Arcade hub's and Play money's songs are not among the lobby's;
//   - walking those screens, the next song starts only when the last is silent, and no page error or console error is raised.
// Usage: node tools/playtest/lounge-songs.cjs   (about 40 seconds)
const { run } = require('./sound-serve.cjs');

const LOBBY = ['Lobby Groove', 'Harbor Breeze', 'Golden Hour Stroll', 'Velvet Corner'];
const SCREENS = { arcade: 'Boardwalk Strut', 'play-money': 'Terrace Siesta' };
const TABLES = {
  andarbahar: 'Lemon Grove', fantan: 'Promenade Swing', shutbox: 'Citrus Soda', yacht: 'Velvet Corner',
  reddog: 'Cabana Nights', letitride: 'Sundeck Groove', threecard: 'Straw Hat Shuffle',
};
for (const [id, title] of Object.entries(TABLES)) Object.assign(SCREENS, { [id]: title, [id + 'boost']: title });

run(async ({ browser, base, check }) => {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.addInitScript(() => { window.__songLog = []; });
  await page.goto(base + '#/', { waitUntil: 'load' });
  await page.waitForTimeout(600);

  const pack = await page.evaluate(async () => {
    const A = await import('/js/audio.js');
    const lounge = (await import('/js/songs/lounge.js')).default({ parseMelody: () => [], DRUM: {} });
    const titles = Object.values(A.TRACK_DEFS).map((d) => d.title);
    return Object.keys(lounge.songs).map((name) => {
      const d = A.TRACK_DEFS[name];
      const bars = d ? Array.from(d.melody, (b) => Array.from(b)) : [];
      return {
        name,
        title: d?.title,
        shared: titles.filter((t) => t === d?.title).length,
        full: bars.length === 8 && d.chords.length === 8 && bars.every((b) => b.length === 16) && bars.flat().filter(Boolean).length >= 20,
      };
    });
  });
  const added = pack.filter((s) => s.name !== 'velvet');
  check(added.length >= 8, `${added.length} songs beside Velvet Corner (at least eight)`);
  const bad = pack.filter((s) => !s.title || s.shared !== 1 || !s.full);
  check(!bad.length, `every song is installed with its own title and eight bars of tune (${bad.map((s) => s.name).join(', ') || 'all'})`);
  const heard = new Set([...LOBBY, ...Object.values(SCREENS)]);
  const unheard = pack.filter((s) => !heard.has(s.title)).map((s) => s.name);
  check(!unheard.length, `every song of the pack has a screen (${unheard.join(', ') || 'all'})`);

  // open a screen through the app's own router and read the song once it sounds
  const open = (route) => page.evaluate(async (id) => {
    const A = await import('/js/audio.js');
    location.hash = '#/' + id;
    await A.setMusic(true);
    await new Promise((r) => setTimeout(r, 650));
    return A.getState().track;
  }, route);

  // the lobby as it first loaded, then three more visits, then round to the first again
  const lobby = [await page.evaluate(async () => {
    const A = await import('/js/audio.js');
    await A.setMusic(true);
    await new Promise((r) => setTimeout(r, 650));
    return A.getState().track;
  })];
  for (let i = 0; i < 4; i++) {
    await open('progress');
    lobby.push(await open(''));
  }
  check(lobby.join() === [...LOBBY, LOBBY[0]].join(), `the lobby takes its songs in turn (${lobby.join(', ')})`);

  const wrong = [];
  for (const [id, title] of Object.entries(SCREENS)) {
    const got = await open(id);
    if (got !== title) wrong.push(`${id} plays ${got}, not ${title}`);
  }
  check(!wrong.length, `each screen plays its pick (${wrong.join('; ') || Object.keys(SCREENS).length + ' screens'})`);
  for (const id of ['arcade', 'play-money']) {
    const got = await open(id);
    check(!!got && !LOBBY.includes(got), `${id} has a song of its own, not one of the lobby's (${got})`);
  }

  const log = await page.evaluate(() => window.__songLog.map((e) => e.ev));
  const overlap = log.some((ev, i) => ev !== (i % 2 ? 'silent' : 'start'));
  check(log.length > 20 && !overlap, `one song at a time: ${log.length} starts and silences, strictly in turn`);
  check(!errors.length, `no page or console errors (${errors.slice(0, 3).join(' | ') || 'none'})`);
});
