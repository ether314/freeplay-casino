// The seven Sin slots each play their own song (js/songs/families.js), and only one song ever sounds while the player goes from one
// to the next. What sounds is counted in the audio graph (what leads into the music bus), not only in what the engine says.
// Usage: node tools/playtest/sin-songs.cjs   (about 30 seconds)
const { run } = require('./sound-serve.cjs');

const SINS = ['pride', 'greed', 'wrath', 'envy', 'sloth', 'gluttony', 'lust'];

// runs in the page before the engine: the music bus is known by its level (0.72), and what leads into it is kept
const SPY = () => {
  const connect = AudioNode.prototype.connect;
  const disconnect = AudioNode.prototype.disconnect;
  const into = new Set();
  let music = null;
  AudioNode.prototype.connect = function (dest, ...rest) {
    if (this instanceof GainNode && !music && Math.abs(this.gain.value - 0.72) < 0.001) music = this;
    if (music && dest === music) into.add(this);
    return connect.call(this, dest, ...rest);
  };
  AudioNode.prototype.disconnect = function (...args) {
    into.delete(this);
    return disconnect.apply(this, args);
  };
  window.__live = () => into.size;
  window.__songLog = [];
};

run(async ({ browser, base, check }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await context.addInitScript(SPY);
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(base + '#/', { waitUntil: 'load' });
  await page.waitForTimeout(800);
  const seen = await page.evaluate(async (sins) => {
    const A = await import('/js/audio.js');
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    let most = 0;
    const sample = setInterval(() => { most = Math.max(most, window.__live(), A.trackState().length); }, 10);
    await A.setSoundOn(true);
    await wait(900);
    const titles = {};
    const levels = {};
    const live = {};
    for (const id of sins) {
      location.hash = '#/' + id;
      await wait(1400);
      titles[id] = A.getState().track;
      live[id] = window.__live();
      let peak = 0;
      for (let i = 0; i < 40; i++) { peak = Math.max(peak, A.getLevel()); await wait(25); }
      levels[id] = +peak.toFixed(3);
    }
    clearInterval(sample);
    return { titles, levels, live, most, log: window.__songLog.map((e) => `${e.ev} ${e.name}`) };
  }, SINS);
  const titles = Object.values(seen.titles);
  check(titles.every(Boolean) && new Set(titles).size === SINS.length, `the seven sin routes play seven different songs (${JSON.stringify(seen.titles)})`);
  check(!titles.includes('Seven Chorale'), 'no sin route is left on the one song they shared');
  check(SINS.every((id) => seen.live[id] === 1) && seen.most === 1, `one thing sounds into the music bus on each, never two between them (${JSON.stringify(seen.live)}, most ${seen.most})`);
  check(SINS.every((id) => seen.levels[id] > 0.05), `each song is heard (${JSON.stringify(seen.levels)})`);
  const starts = seen.log.filter((l) => l.startsWith('start '));
  const paired = seen.log.every((line, i) => (i % 2 ? line === seen.log[i - 1].replace('start', 'silent') : line.startsWith('start ')));
  check(paired && new Set(starts.slice(-SINS.length)).size === SINS.length, `each song is silent before the next starts (${seen.log.join(', ')})`);
  check(errors.length === 0, `no page errors (${errors.join(' | ')})`);
});
