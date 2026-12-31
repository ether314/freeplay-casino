// Each game family has its own effects: on every route of a family an event (chip, card, dice, reel, wheel, peg, button, win ...)
// sounds as one of that family's takes, the takes rotate, no two families share one, and the sounds that answer one game's event
// (a slot world's reels, a seven-out, a mine, a coin toss) stay. An event keeps its priority whatever it sounds like.
// Usage: node tools/playtest/family-sfx.cjs
const { run } = require('./sound-serve.cjs');

// family -> the prefix of its own effects, the older effects it also takes, and the events it gives a sound
const WANT = {
  cards: ['cards_', ['deal1', 'deal2', 'deal3'], ['chip', 'card', 'click', 'flip', 'win', 'cashout', 'lose', 'tier', 'push']],
  dice: ['dice_', ['dicecup'], ['chip', 'dice', 'click', 'flip', 'win', 'cashout', 'lose', 'tier']],
  wheels: ['wheels_', [], ['chip', 'click', 'tick', 'card', 'spin', 'stop', 'wheel', 'wheeldrop', 'win', 'cashout', 'lose', 'tier']],
  slots: ['slots_', [], ['chip', 'click', 'spin', 'stop', 'win', 'bonus', 'cashout', 'lose']],
  arcade: ['arc_', [], ['chip', 'click', 'tick', 'coin', 'cashout', 'win', 'lose', 'bust', 'tier', 'peg', 'bucket', 'spin', 'card']],
  numbers: ['num_', [], ['chip', 'card', 'click', 'tick', 'win', 'cashout', 'lose', 'tier']],
};
// routes with sounds of their own, checked by name below (and by sin-sfx.cjs and minigame-sfx.cjs)
const OWN = /^(triple|nudge|wildtriple|bellbonus|stardouble|tworeel|lucky5|cherryscatter|clusterpop|pride|greed|wrath|envy|sloth|gluttony|lust|catch|dig|echo|lockpick|memory|reaction|stack|strike|whack)$/;
const SPECIAL = /^(craps|mines|crash|coinflip)/;

run(async ({ browser, base, check }) => {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.text().startsWith('sound pack:')) errors.push(m.text()); });
  await page.goto(base + '#/', { waitUntil: 'load' });
  await page.waitForTimeout(800);

  const out = await page.evaluate(async ([want, own, special]) => {
    const A = await import('/js/audio.js');
    const { FAMILIES } = await import('/js/families.js');
    // the address changes without a hashchange, so no game is mounted: only the choice of sound is read
    const at = (route) => history.replaceState(null, '', `#/${route}`);
    const takes = (name, times = 40) => [...new Set(Array.from({ length: times }, () => A.effectFor?.(name) ?? name))].sort();
    const wrong = [];
    const used = {};
    let routes = 0;
    for (const [family, [prefix, older, events]] of Object.entries(want)) {
      for (const id of FAMILIES[family]) {
        if (new RegExp(own).test(id) || new RegExp(special).test(id)) continue;
        routes++;
        for (const route of [id, `${id}boost`]) {
          at(route);
          for (const event of events) {
            for (const sound of takes(event, 6)) {
              if (!(sound.startsWith(prefix) || older.includes(sound))) wrong.push(`${route} ${event} -> ${sound}`);
              else if (sound.startsWith(prefix)) (used[sound] ||= new Set()).add(family);
            }
          }
        }
      }
    }
    at('blackjack');
    const chips = takes('chip');
    at('sicbo');
    const rolls = takes('dice');
    const quiet = [];
    const long = [];
    for (const sound of Object.keys(used)) {
      for (const arg of [undefined, 4]) {
        const r = await A.renderSfx(sound, arg);
        if (r.peak < 0.02) quiet.push(`${sound} ${r.peak}`);
        if (r.seconds > 2) long.push(`${sound} ${r.seconds}`);
      }
    }
    const kept = {};
    for (const [route, event] of [['triple', 'spin'], ['craps', 'lose'], ['mines', 'bust'], ['crash', 'bust'], ['coinflip', 'flip'], ['', 'click'], ['progress', 'win']]) {
      at(route);
      kept[`${route || 'lobby'} ${event}`] = takes(event, 6).join(',');
    }
    // the twin wheels ask for a 0.4 second spin so it ends before the next effect
    const spins = {};
    for (const sound of ['wheels_spin1', 'wheels_spin2']) {
      if (A.sfxNames().includes(sound)) spins[sound] = [(await A.renderSfx(sound, 0.4)).seconds, (await A.renderSfx(sound, 1.2)).seconds];
    }
    // played for real: what sounds is the family's take, under the event's own name and priority
    A.setMusic(false);
    A.setSoundOn(true);
    await new Promise((r) => setTimeout(r, 400));
    at('blackjack');
    A.stopSfx();
    A.sfx('win');
    A.sfx('click');
    const live = A.effectState();
    return { routes, wrong: wrong.slice(0, 8), wrongCount: wrong.length, shared: Object.entries(used).filter(([, f]) => f.size > 1).map(([s]) => s), count: Object.keys(used).length, chips, rolls, quiet, long, kept, spins, live };
  }, [WANT, OWN.source, SPECIAL.source]);

  check(out.routes > 200, `${out.routes} family routes checked, with their Boosts`);
  check(out.wrongCount === 0, `every event sounds as its family's (${out.wrongCount} did not: ${out.wrong.join('; ')})`);
  check(out.count >= 80, `${out.count} family effects in use`);
  check(out.shared.length === 0, `no two families share one (${out.shared.join(', ')})`);
  check(out.chips.length === 3 && out.rolls.length === 4, `the takes rotate: cards chip ${out.chips.join(', ')}; dice ${out.rolls.join(', ')}`);
  check(out.quiet.length === 0 && out.long.length === 0, `each is audible and silent by 2 s (${[...out.quiet, ...out.long].join(', ')})`);
  const kept = { 'triple spin': 'w_vegas_spin', 'craps lose': 'sevenout', 'mines bust': 'mineboom', 'crash bust': 'boom', 'coinflip flip': 'coinflip', 'lobby click': 'click', 'progress win': 'win' };
  const changed = Object.entries(kept).filter(([k, v]) => out.kept[k] !== v).map(([k]) => `${k} -> ${out.kept[k]}`);
  check(changed.length === 0, `a game's own sounds and the pages outside the families stay (${changed.join('; ')})`);
  check(Object.values(out.spins).length === 2 && Object.values(out.spins).every(([short, full]) => short < full && short <= 1.2), `a wheel spin keeps to the length asked: ${JSON.stringify(out.spins)}`);
  check(out.live?.name === 'win' && /^cards_win/.test(out.live?.sound || ''), `a win on blackjack sounds ${out.live?.sound} and a click does not cut it (${out.live?.name})`);
  check(errors.length === 0, `no page or pack errors (${errors.slice(0, 2).join(' | ')})`);
});
