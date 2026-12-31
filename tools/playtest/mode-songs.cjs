// The casino orchestra pack (js/songs/orchestra.js) and the choice of a song for each play mode (js/sound-modes.js). It plays real rounds
// through the store and reads the song the engine plays:
//   - GRAND SCREENS: Roulette and Baccarat, their Boosts included, start their own orchestra piece; Hot and Cold,
//     Dragon Tiger and Fan Tan keep the table loops.
//   - VARIETY: each of the seven modes is entered twenty times, each time on a new screen. Every entry plays one of the mode's three songs,
//     never the one it played the time before, and all three are heard.
//   - SILENCE: with the songs left to sound, each one is silent before the next starts, and never two lead into the music bus.
//
//   node tools/playtest/mode-songs.cjs        (about a minute and a half)
// Exit 1 on any failure.
const { run } = require('./sound-serve.cjs');

const MODES = {
  jackpot: ['Jackpot Parade', 'Golden Fanfare', 'Coronation Gold'],
  bigwin: ['Big Win Party', 'Champagne March', 'Bravo Encore'],
  highroller: ['High Stakes', 'Midnight Wager', 'Nerves of Brass'],
  hotstreak: ['On Fire', 'Galloping Strings', 'Cavalry Charge'],
  lowkey: ['Late Night', 'Quiet Nocturne', 'Lantern Serenade'],
  suspense: ['The Wire', 'Held Breath', 'The Last Card'],
  bonusrush: ['Free Spins Frenzy', 'Carnival Galop', 'Confetti Scherzo'],
};
const SCREENS = { roulette: 'Grand Hall Overture', rouletteboost: 'Grand Hall Overture', baccarat: 'Chandelier Promenade', baccaratboost: 'Chandelier Promenade' };
// the screens that still play the two table loops the orchestra pieces took over from Roulette and Baccarat
const LOOPS = { hotcold: 'Red and Black', hotcoldboost: 'Red and Black', dragontiger: 'Banker Waltz', dragontigerboost: 'Banker Waltz', fantan: 'Banker Waltz', fantanboost: 'Banker Waltz' };
const ENTRIES = 20;

// runs in the page before the engine: the music bus is known by its level (0.72), and what leads into it is kept
const SPY = () => {
  const connect = AudioNode.prototype.connect;
  const disconnect = AudioNode.prototype.disconnect;
  const into = new Map();
  let music = null;
  AudioNode.prototype.connect = function (dest, ...rest) {
    if (this instanceof GainNode && !music && Math.abs(this.gain.value - 0.72) < 0.001) music = this;
    if (dest instanceof AudioNode) (into.get(dest) || into.set(dest, new Set()).get(dest)).add(this);
    return connect.call(this, dest, ...rest);
  };
  AudioNode.prototype.disconnect = function (...args) {
    for (const sources of into.values()) sources.delete(this);
    return disconnect.apply(this, args);
  };
  window.__liveSongs = () => into.get(music)?.size || 0;
};

run(async ({ browser, base, check }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await context.addInitScript(SPY);
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(base + '#/lobby', { waitUntil: 'load' });
  await page.waitForTimeout(800);
  await page.evaluate(async () => { const A = await import('/js/audio.js'); await A.setSoundOn(true); });

  const go = async (route, ms = 200) => { await page.evaluate((r) => { location.hash = '#/' + r; }, route); await page.waitForTimeout(ms); };
  const now = () => page.evaluate(async () => { const A = await import('/js/audio.js'); return { mode: A.getMode(), track: A.getState().track }; });
  const round = async (stake, ret) => {
    await page.evaluate(async ([s, r]) => {
      const S = await import('/js/store.js');
      if (S.getState().balance < s + 500) S.topUp();
      S.placeBet(s);
      if (r > 0) S.payout(r);
      S.finishRound();
    }, [stake, ret]);
    await page.waitForTimeout(150);
    return now();
  };
  const ask = async (name, arg) => {
    await page.evaluate(async ([n, a]) => { const A = await import('/js/audio.js'); A.sfx(n, a); }, [name, arg]);
    await page.waitForTimeout(100);
    return now();
  };
  // a streak takes several rounds the first time, and one more on each new screen after that
  const streak = async (mode, ret) => {
    let n = await now();
    for (let i = 0; i < 8 && n.mode !== mode; i++) n = await round(100, ret);
    return n;
  };
  const ENTER = {
    jackpot: () => round(100, 10000),
    bigwin: () => round(100, 1000),
    highroller: () => round(3000, 3000),
    hotstreak: () => streak('hotstreak', 200),
    lowkey: () => streak('lowkey', 0),
    suspense: () => ask('tension', 3000),
    bonusrush: () => ask('bonus'),
  };
  let screen = 0;
  const newScreen = (ms) => go(['dice', 'hilo'][screen++ % 2], ms);

  // ---- the grand screens ----
  for (const [route, title] of Object.entries({ ...SCREENS, ...LOOPS })) {
    await go(route, 900);
    const n = await now();
    check(n.track === title, `${route} plays "${n.track}" (expected "${title}")`);
  }

  // ---- variety ----
  await newScreen(700);
  await newScreen(700);
  for (const [mode, titles] of Object.entries(MODES)) {
    const heard = [];
    for (let i = 0; i < ENTRIES; i++) {
      await newScreen();
      const n = await ENTER[mode]();
      heard.push(n.mode === mode ? n.track : `mode ${n.mode}`);
    }
    const strays = [...new Set(heard.filter((t) => !titles.includes(t)))];
    const repeats = heard.filter((t, i) => i && t === heard[i - 1]).length;
    const missing = titles.filter((t) => !heard.includes(t));
    check(!strays.length && !repeats && !missing.length, `${mode}: ${ENTRIES} entries, ${new Set(heard).size} songs, ${repeats} repeats${strays.length ? `, unexpected: ${strays}` : ''}${missing.length ? `, never heard: ${missing}` : ''}`);
  }

  // ---- silence: the songs are left to sound, two entries of each mode ----
  await newScreen(900);
  await page.evaluate(() => {
    window.__songLog = [];
    window.__most = 0;
    window.__sample = setInterval(() => { window.__most = Math.max(window.__most, window.__liveSongs()); }, 10);
  });
  const sounded = [];
  for (const mode of Object.keys(MODES)) {
    for (let i = 0; i < 2; i++) {
      await newScreen(400);
      const n = await ENTER[mode]();
      sounded.push(n.track);
      await page.waitForTimeout(500);
    }
  }
  await page.waitForTimeout(600);
  const { most, log } = await page.evaluate(() => { clearInterval(window.__sample); return { most: window.__most, log: window.__songLog.map((e) => `${e.ev} ${e.name}`) }; });
  check(most === 1, `never two songs into the music bus (most ${most})`);
  // the log opens in the middle of a song, so it may start with that song going silent
  const from = log[0]?.startsWith('silent') ? log.slice(1) : log;
  const paired = from.every((line, i) => (i % 2 ? line === from[i - 1].replace('start', 'silent') : line.startsWith('start')));
  check(from.length >= 28 && paired, `each song is silent before the next starts (${from.length} starts and silences${paired ? '' : ': ' + log.join(', ')})`);
  const orchestra = Object.values(MODES).flatMap((t) => t.slice(1));
  const played = new Set(sounded.filter((t) => orchestra.includes(t)));
  check(played.size >= 7, `${played.size} different orchestra songs sounded over the ${sounded.length} entries`);
  check(!errors.length, `no page error${errors.length ? ': ' + errors[0] : ''}`);
});
