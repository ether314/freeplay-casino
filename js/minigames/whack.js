// Whack-a-Gem: nine holes, 30 seconds. Gems pop up for +10, crowns for +30, a rare golden gem for +50, bombs cost 15.
// Points and XP only. Nothing here touches the dollar-token balance.
import * as store from '../store.js';
import { h } from '../ui.js';
import { frame, newBestHeading, onPress, numberKeys, preload } from './frame.js';
import * as cue from './cue.js';
import { winSparkles } from '../fx.js';

const ID = 'whack';
const ROUND_MS = 30000;
const PTS = { gem: 10, gold: 50, crown: 30, bomb: -15 };
const ICON = { gem: 'assets/pieces/gem-diamond.webp', gold: 'assets/pieces/gem-gold.webp', crown: 'assets/symbols-3d/webp/crown-128.webp' }; // the rendered gems (art lane)
const GOLD_LIFE = 0.65; // a golden gem hides sooner than the others

export function mount(root, ctx) {
  preload([...Object.values(ICON), 'assets/pieces/bomb.webp', 'assets/whack/holes.webp']);
  const fr = frame({
    title: 'Whack-a-Gem',
    rules: 'Tap a gem while it is up: +10. A crown is worth +30, and a rare golden gem +50, but it hides sooner. Bombs cost 15. Misses are free. You have 30 seconds. With the keyboard, keys 1 to 9 tap the holes row by row (a number pad works as it is laid out), or Tab to a hole and press Enter. Switch away and the round waits for you.',
  });
  root.append(fr.el);

  const holes = [];
  const grid = h('div', { class: 'wg-grid' });
  for (let i = 0; i < 9; i++) {
    const item = h('span', { class: 'wg-item' });
    const hole = h('button', { class: 'wg-hole', 'aria-label': `Hole ${i + 1}`, ...onPress(() => hit(i)) }, h('span', { class: 'wg-mound' }), item);
    holes.push({ hole, item, kind: null, timer: 0 });
    grid.append(hole);
  }
  fr.board.append(grid);
  fr.best.textContent = String(store.getState().arcade.best[ID] ?? 0);
  fr.time.textContent = '30.0s';

  let score = 0;
  let endAt = 0;
  let running = false;
  let tick = 0;
  let spawnTimer = 0;
  let left = 0; // the time left when a pause began

  const kindAt = () => {
    const r = Math.random();
    return r < 0.6 ? 'gem' : r < 0.66 ? 'gold' : r < 0.84 ? 'crown' : 'bomb';
  };

  function clearHole(x) {
    fr.clock.cancel(x.timer);
    x.kind = null;
    x.hole.classList.remove('up');
    x.item.replaceChildren();
    x.item.className = 'wg-item';
  }

  function spawn() {
    const free = holes.filter((x) => !x.kind);
    if (!free.length) return;
    const x = free[Math.floor(Math.random() * free.length)];
    const kind = kindAt();
    const elapsed = ROUND_MS - (endAt - Date.now());
    const life = Math.max(550, 950 - (elapsed / ROUND_MS) * 400) * (kind === 'gold' ? GOLD_LIFE : 1);
    x.kind = kind;
    if (kind !== 'bomb') rose += 1;
    x.item.className = 'wg-item ' + kind;
    x.item.replaceChildren(kind === 'bomb' ? h('span', { class: 'wg-bomb', 'aria-hidden': 'true' }) : h('img', { src: ICON[kind], alt: '', draggable: 'false' }));
    x.hole.classList.add('up');
    x.timer = fr.later(() => clearHole(x), life);
  }

  function scheduleSpawn() {
    if (!running) return;
    const elapsed = ROUND_MS - (endAt - Date.now());
    const gap = Math.max(330, 800 - (elapsed / ROUND_MS) * 450);
    spawnTimer = fr.later(() => {
      spawn();
      scheduleSpawn();
    }, gap);
  }

  function popText(hole, text, kind) {
    const p = h('span', { class: 'wg-pop ' + kind, text });
    hole.append(p);
    setTimeout(() => p.remove(), 650);
  }

  let roundGold = 0; // golden gems caught this round, named on the result
  let warned = false; // the ten-second line is said once a round
  let rose = 0; // gems and crowns that came up this round (bombs are not for tapping), and how many were tapped
  let tapped = 0;
  function hit(i) {
    if (!running || fr.clock.paused) return;
    const x = holes[i];
    if (!x.kind) return;
    const kind = x.kind;
    const pts = PTS[kind];
    score = Math.max(0, score + pts);
    if (kind === 'bomb') cue.lose(); // a gem or a crown is sounded by the feel layer, from the score
    if (kind === 'bomb') fr.say(`Bomb. Score ${score}.`);
    popText(x.hole, (pts > 0 ? '+' : '') + pts, kind);
    if (kind !== 'bomb') tapped += 1;
    if (kind === 'gold') roundGold += 1;
    if (kind === 'gold' && !store.getState().settings.reducedEffects) winSparkles(x.hole, 10); // off with reduced motion too
    clearHole(x);
    fr.score.textContent = String(score);
  }

  // Time stands still while the player cannot see the holes.
  fr.clock.onPause(() => {
    if (!running) return;
    left = Math.max(0, endAt - Date.now());
    clearInterval(tick);
  });
  fr.clock.onResume(() => {
    if (!running) return;
    endAt = Date.now() + left;
    tick = setInterval(update, 100);
  });

  function update() {
    const left = Math.max(0, endAt - Date.now());
    fr.time.textContent = (left / 1000).toFixed(1) + 's';
    if (left <= 0) return finish();
    if (left <= 10000 && !warned) {
      warned = true;
      fr.say('Ten seconds left.');
    }
  }

  function start() {
    if (!ctx.ensurePlayable()) return;
    fr.clock.clear();
    holes.forEach(clearHole);
    score = 0;
    roundGold = 0;
    warned = false;
    rose = 0;
    tapped = 0;
    fr.score.textContent = '0';
    fr.hide();
    endAt = Date.now() + ROUND_MS;
    running = true;
    update();
    clearInterval(tick);
    tick = setInterval(update, 100);
    scheduleSpawn();
    spawn();
  }

  function finish() {
    if (!running) return;
    running = false;
    clearInterval(tick);
    fr.clock.cancel(spawnTimer);
    holes.forEach(clearHole);
    fr.time.textContent = '0.0s';
    const xp = 10 + Math.min(40, Math.floor(score / 10));
    const r = store.recordArcade(ID, score, xp);
    cue.finish(score > 0);
    if (r.newBest && score > 0) cue.best();
    fr.best.textContent = String(r.best);
    const heading = r.newBest && score > 0 ? newBestHeading(r, score) : 'Time!';
    const gold = roundGold ? ` ${roundGold} golden ${roundGold === 1 ? 'gem' : 'gems'} among them.` : '';
    const hits = rose ? ` You tapped ${tapped} of the ${rose} gems and crowns that came up.` : '';
    fr.show(heading, `You scored ${score} and earned ${xp} XP.${hits}${gold}`, [
      { label: 'Play again', primary: true, onClick: start },
      { label: 'Lobby', onClick: () => (location.hash = '#/') },
    ]);
  }

  const toBeat = store.getState().arcade.best[ID];
  fr.show('Whack-a-Gem', 'Gems pop out of nine holes. Tap them before they hide. Bombs cost points, so watch for the black ones.' + (toBeat ? ` Your best: ${toBeat} points.` : ''), [{ label: 'Start', primary: true, onClick: start }]);

  const dropKeys = numberKeys(holes.length, hit, { pad: true });
  return {
    unmount() {
      running = false;
      dropKeys();
      clearInterval(tick);
      holes.forEach(clearHole);
      fr.dispose();
    },
  };
}

/** Tile art for the lobby. */
export const art = () =>
  h(
    'div',
    { class: 'art art-whack' },
    h('div', { class: 'art-rays' }),
    h('div', { class: 'wg-tile' }, [0, 1, 2, 3].map((i) => h('span', { class: 'wg-tile-hole' + (i === 1 ? ' up' : i === 2 ? ' bomb' : '') }))),
  );
