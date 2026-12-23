// Gem Pairs: a 4×4 memory game with eight pairs of the casino symbols. Fewer attempts score more.
// Points and XP only. Nothing here touches the dollar-token balance.
import * as store from '../store.js';
import { h } from '../ui.js';
import { frame, bestLabel, newBestHeading, arrowGrid } from './frame.js';
import * as cue from './cue.js';
import { chipBurst, winSparkles } from '../fx.js';

const ID = 'memory';
const SYMBOLS = ['diamond', 'cherry', 'bell', 'coin', 'crown', 'seven', 'star', 'bar'];
// each symbol's Blender render (art lane)
const R3 = 'assets/symbols-3d/webp/';
const PIC = { diamond: 'assets/pieces/gem-diamond.webp', cherry: 'assets/slotscenes/sym-vegas-cherry.webp', bell: 'assets/slotscenes/sym-vegas-bell.webp', coin: `${R3}coin-128.webp`, crown: `${R3}crown-128.webp`, seven: `${R3}seven-128.webp`, star: `${R3}star-128.webp`, bar: `${R3}bars-128.webp` };
const IDEAL = 8; // attempts if every pair is found at once
const top = 120; // score for the ideal run; each extra attempt costs 4

const shuffle = (a) => {
  const b = a.slice();
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
};

export function scoreFor(attempts) {
  return Math.max(0, top - 4 * Math.max(0, attempts - IDEAL));
}

const name = (sym) => sym[0].toUpperCase() + sym.slice(1);

export function mount(root, ctx) {
  const fr = frame({
    title: 'Gem Pairs',
    timeLabel: 'Attempts',
    rules: 'Find the eight matching pairs. Each attempt costs a little, so fewer attempts score more. The top score is 120. With the keyboard, Tab to a card, move with the arrow keys and press Enter.',
  });
  fr.el.classList.toggle('calm', !!store.getState().settings.reducedEffects);
  root.append(fr.el);
  fr.best.textContent = bestLabel(store.getState().arcade.best[ID] ?? 0, top);
  fr.time.textContent = '';

  // The attempts so far sit in the HUD's Time stat: each extra attempt costs a little, so the count is what the score is made of.
  const attemptsText = (n) => String(n);
  const grid = h('div', { class: 'gp-grid' });
  // the pairs found this round, in the order they were found
  const found = h('div', { class: 'gp-found', role: 'img', 'aria-label': 'Pairs found: none yet' });
  fr.board.append(grid, found);
  arrowGrid(grid, 4);
  fr.time.textContent = attemptsText(0);
  fr.score.textContent = `${scoreFor(0)} of ${top}`;

  let cards = [];
  let open = [];
  let matched = 0;
  let attempts = 0;
  let busy = false;
  let waiting = null; // a card tapped while a pair was still being looked at: it turns when the pair is done
  let running = false;
  let timers = [];

  const later = (fn, ms) => timers.push(setTimeout(fn, ms));

  function flip(c) {
    if (!running || c.up || c.gone) return;
    if (busy) {
      waiting = c;
      return;
    }
    c.up = true;
    c.el.classList.add('up');
    c.el.setAttribute('aria-label', name(c.sym)); // a turned card is named: its picture alone says nothing to a screen reader
    open.push(c);
    if (open.length < 2) return;
    attempts += 1;
    fr.score.textContent = `${scoreFor(attempts)} of ${top}`;
    fr.time.textContent = attemptsText(attempts);
    busy = true;
    const [a, b] = open;
    if (a.sym === b.sym) {
      later(() => {
        a.gone = b.gone = true;
        a.el.classList.add('match');
        b.el.classList.add('match');
        winSparkles(a.el, 8); // a found pair sparkles on its card (item 209; the sparkles stay off with reduced motion)
        for (const c of [a, b]) c.el.setAttribute('aria-label', `${name(c.sym)}, matched`);
        fr.say(`${name(a.sym)}: a pair.`);
        matched += 1; // the feel layer (js/fx.js) already chimes once per matched pair, so no cue here
        store.addLifetime('pairs', 1); // lifetime pairs matched over all rounds
        found.append(h('img', { src: PIC[a.sym], alt: '', draggable: 'false' }));
        found.setAttribute('aria-label', `Pairs found: ${matched} of ${SYMBOLS.length}`);
        open = [];
        busy = false;
        if (matched === SYMBOLS.length) finish();
        else turnWaiting();
      }, 380);
    } else {
      later(() => {
        cue.miss();
        a.up = b.up = false;
        fr.say(`No match: ${name(a.sym)} and ${name(b.sym)}.`);
        for (const c of [a, b]) c.el.setAttribute('aria-label', 'Hidden card');
        a.el.classList.remove('up');
        b.el.classList.remove('up');
        open = [];
        busy = false;
        turnWaiting();
      }, 800);
    }
  }

  function turnWaiting() {
    const c = waiting;
    waiting = null;
    if (c) flip(c);
  }

  function deal() {
    timers.forEach(clearTimeout);
    timers = [];
    grid.replaceChildren();
    const deck = shuffle([...SYMBOLS, ...SYMBOLS]);
    cards = deck.map((sym) => {
      const img = h('img', { src: PIC[sym], alt: '', draggable: 'false' });
      const el = h('button', { class: 'gp-card', 'aria-label': 'Hidden card', onclick: () => flip(c) }, h('span', { class: 'gp-back' }), h('span', { class: 'gp-front' }, img));
      const c = { sym, el, up: false, gone: false };
      return c;
    });
    grid.replaceChildren(...cards.map((c) => c.el));
    found.replaceChildren();
    found.setAttribute('aria-label', 'Pairs found: none yet');
    open = [];
    waiting = null;
    matched = 0;
    attempts = 0;
    fr.time.textContent = attemptsText(0);
    busy = false;
  }

  function start() {
    if (!ctx.ensurePlayable()) return;
    deal();
    fr.hide();
    fr.score.textContent = `${scoreFor(0)} of ${top}`;
    running = true;
  }

  function finish() {
    running = false;
    store.addLifetime('memoryGames', 1); // lifetime Gem Pairs games finished
    const score = scoreFor(attempts);
    const xp = 10 + Math.min(40, Math.floor(score / 5));
    const r = store.recordArcade(ID, score, xp);
    cue.finish(true);
    chipBurst(root); // the board is cleared: the coins fly (item 184; a celebration, no money)
    if (r.newBest) cue.best();
    fr.best.textContent = bestLabel(r.best, top);
    // a clear with no miss says so, whether or not it is a new best
    const heading = attempts === IDEAL ? 'Perfect pairs' : r.newBest && score > 0 ? newBestHeading(r, score) : 'All pairs found';
    later(() => {
      fr.show(heading, `You found every pair in ${attempts} attempts: ${score} points and ${xp} XP.`, [
        { label: 'Play again', primary: true, onClick: start },
        { label: 'Lobby', onClick: () => (location.hash = '#/') },
      ]);
    }, 500);
  }

  // the best run so far, in the game's own terms: each attempt past the eighth cost four points
  const best = store.getState().arcade.best[ID] ?? 0;
  const record = best > 0 ? ` Your best: ${IDEAL + Math.round((top - best) / 4)} attempts.` : '';
  fr.show('Gem Pairs', `Turn two cards at a time. Find all eight pairs in as few attempts as you can.${record}`, [{ label: 'Start', primary: true, onClick: start }]);

  return {
    unmount() {
      running = false;
      timers.forEach(clearTimeout);
      fr.dispose();
    },
  };
}

/** Tile art for the lobby: two face-down cards and one face-up gem. */
export const art = () =>
  h(
    'div',
    { class: 'art art-memory' },
    h('div', { class: 'art-rays' }),
    h('div', { class: 'gp-tile' }, h('span', { class: 'gp-t back' }), h('span', { class: 'gp-t front' }, h('img', { src: PIC.diamond, alt: '', draggable: 'false' })), h('span', { class: 'gp-t back' })),
  );
