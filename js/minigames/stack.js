// Stack Tower: a slab slides across the stage. Drop it on the one below; the overhang is cut away.
// A perfect drop keeps its full width. Miss the tower completely and it ends. Points and XP only.
import * as store from '../store.js';
import { h, isModalOpen } from '../ui.js';
import { frame, newBestHeading, preload } from './frame.js';
import * as cue from './cue.js';

const ID = 'stack';
const STAGE_W = 300;
const VIEW_H = 380;
const BLOCK_H = 26;
const BASE_W = 180;
const PERFECT_PX = 2.5;
/** How fast the slab slides, in px a second, at a height of `score` slabs. */
export const slabSpeed = (score) => Math.min(420, 140 + score * 9);
/** How far off a drop may be and still be perfect: never less than half of what the slab moves between two frames at 60 a
 * second, so a fast slab cannot step over the window. */
export const perfectWindow = (speed) => Math.max(PERFECT_PX, speed / 120);

export function mount(root, ctx) {
  preload(['gold', 'pink', 'cyan'].map((c) => `assets/stack/slab-${c}.webp`));
  const fr = frame({
    title: 'Stack Tower',
    timeLabel: 'Perfect',
    rules: 'Tap, click or press Space to drop each slab onto the one below. The overhang falls away. A perfect drop keeps its full width. Miss the tower completely and it ends. Switch away and the round waits for you.',
  });
  root.append(fr.el);

  const tower = h('div', { class: 'st-tower' });
  fr.board.classList.add('st-board');
  fr.board.setAttribute('tabindex', '0');
  fr.board.setAttribute('role', 'application');
  fr.board.setAttribute('aria-label', 'Tower: press Space or tap to drop a slab');
  fr.board.append(tower);
  // The best in slabs, as the Arcade table names it: "10 slabs".
  const slabs = (n) => `${n} ${n === 1 ? 'slab' : 'slabs'}`;
  fr.best.textContent = slabs(store.getState().arcade.best[ID] ?? 0);
  fr.time.textContent = '0 perfect';

  let blocks = [];
  let mover = null;
  let score = 0;
  let perfects = 0; // perfect drops this game, shown in the Time stat
  let inRow = 0; // perfect drops one after another: named on the board from the second, worth nothing extra
  let longRow = 0; // the longest such run of this game, named on the result
  let running = false;
  let raf = 0;
  let last = 0;

  const place = (el, left, width, idx) => {
    el.style.left = left + 'px';
    el.style.width = width + 'px';
    el.style.bottom = idx * BLOCK_H + 'px';
  };

  // Keep the top of the tower in view: once it is taller than the stage, slide the whole tower down.
  function camera() {
    const need = (blocks.length + 2) * BLOCK_H;
    tower.style.transform = `translateY(${Math.max(0, need - VIEW_H)}px)`;
  }

  function newMover() {
    const top = blocks[blocks.length - 1];
    const el = h('div', { class: 'st-block st-moving' });
    tower.append(el);
    // Alternate the starting side so the slab always crosses the whole stage.
    mover = { el, width: top.width, x: score % 2 ? STAGE_W - top.width : 0, dir: score % 2 ? -1 : 1 };
    place(el, mover.x, mover.width, blocks.length);
  }

  function sayRun(text) {
    fr.board.querySelectorAll('.st-run').forEach((el) => el.remove());
    const el = h('p', { class: 'st-run', role: 'status', text });
    fr.board.append(el);
    fr.later(() => el.remove(), 1100);
  }

  function chip(left, width, bottom) {
    const el = h('div', { class: 'st-chip' });
    el.style.left = left + 'px';
    el.style.width = width + 'px';
    el.style.bottom = bottom + 'px';
    tower.append(el);
    fr.later(() => el.remove(), 700);
  }

  function frameLoop(now) {
    if (!running) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const speed = slabSpeed(score);
    mover.x += mover.dir * speed * dt;
    if (mover.x <= 0) {
      mover.x = 0;
      mover.dir = 1;
    }
    if (mover.x + mover.width >= STAGE_W) {
      mover.x = STAGE_W - mover.width;
      mover.dir = -1;
    }
    mover.el.style.left = mover.x + 'px';
    raf = requestAnimationFrame(frameLoop);
  }

  function drop() {
    if (!running || !mover || fr.clock.paused) return;
    const top = blocks[blocks.length - 1];
    const topEnd = top.left + top.width;
    const mEnd = mover.x + mover.width;
    const a = Math.max(top.left, mover.x);
    const b = Math.min(topEnd, mEnd);
    const overlap = b - a;
    const bottom = blocks.length * BLOCK_H;

    if (overlap <= 0.5) {
      // Missed the tower: the slab falls and the round ends.
      mover.el.classList.add('st-fall');
      end();
      return;
    }

    const off = perfectWindow(slabSpeed(score));
    const perfect = Math.abs(mover.x - top.left) <= off && Math.abs(mEnd - topEnd) <= off;
    if (!perfect) {
      if (mover.x < top.left) chip(mover.x, top.left - mover.x, bottom);
      if (mEnd > topEnd) chip(topEnd, mEnd - topEnd, bottom);
    }
    const left = perfect ? top.left : a;
    const width = perfect ? top.width : overlap;
    mover.el.classList.remove('st-moving');
    if (perfect) mover.el.classList.add('st-perfect');
    place(mover.el, left, width, blocks.length);
    blocks.push({ el: mover.el, left, width });
    if (perfect) {
      cue.hit();
      perfects += 1;
      fr.time.textContent = `${perfects} perfect`;
      inRow += 1;
      longRow = Math.max(longRow, inRow);
      if (inRow > 1) sayRun(`${inRow} in a row`);
    }
    else {
      inRow = 0;
      cue.tap();
    }
    score = blocks.length - 1;
    fr.score.textContent = String(score);
    // every tenth slab wears its height, so a tall tower reads at a glance
    if (score % 10 === 0) {
      const mark = h('span', { class: 'st-mark', 'aria-hidden': 'true', text: String(score) });
      mark.style.bottom = score * BLOCK_H + 'px';
      tower.append(mark);
    }
    camera();
    newMover();
  }

  function end() {
    running = false;
    cancelAnimationFrame(raf);
    const xp = 10 + Math.min(40, score * 2);
    const r = store.recordArcade(ID, score, xp);
    store.addLifetime('slabs', score); // lifetime slabs stacked over all rounds
    cue.finish(score > 0);
    if (r.newBest && score > 0) cue.best();
    fr.best.textContent = slabs(r.best);
    const heading = r.newBest && score > 0 ? newBestHeading(r, score) : 'The tower fell';
    fr.later(() => {
      const run = longRow > 1 ? ` Longest perfect run: ${longRow} in a row.` : '';
      const top = score ? ` The top slab was ${Math.max(1, Math.round((blocks.at(-1).width / BASE_W) * 100))}% as wide as the base.` : '';
      fr.show(heading, `You stacked ${score} slab${score === 1 ? '' : 's'} and earned ${xp} XP.${top}${run}`, [
        { label: 'Try again', primary: true, onClick: start },
        { label: 'Lobby', onClick: () => (location.hash = '#/') },
      ]);
    }, 650);
  }

  fr.clock.onPause(() => cancelAnimationFrame(raf));
  fr.clock.onResume(() => {
    if (!running) return;
    last = performance.now();
    raf = requestAnimationFrame(frameLoop);
  });

  function start() {
    if (!ctx.ensurePlayable()) return;
    fr.clock.clear();
    tower.replaceChildren();
    tower.style.transform = 'translateY(0px)';
    blocks = [];
    const base = h('div', { class: 'st-block' });
    tower.append(base);
    place(base, (STAGE_W - BASE_W) / 2, BASE_W, 0);
    blocks.push({ el: base, left: (STAGE_W - BASE_W) / 2, width: BASE_W });
    // a line at the top of the best tower, so there is something to climb past
    const best = store.getState().arcade.best[ID] ?? 0;
    if (best > 0) {
      const line = h('span', { class: 'st-best', 'aria-hidden': 'true' }, h('b', { text: `Best ${best}` }));
      line.style.bottom = (best + 1) * BLOCK_H + 'px';
      tower.append(line);
    }
    score = 0;
    perfects = 0;
    inRow = 0;
    longRow = 0;
    fr.board.querySelectorAll('.st-run').forEach((el) => el.remove());
    fr.time.textContent = '0 perfect';
    fr.score.textContent = '0';
    fr.hide();
    newMover();
    running = true;
    last = performance.now();
    raf = requestAnimationFrame(frameLoop);
  }

  // Taps on the stage drop the slab, except taps on the overlay buttons.
  const onPointer = (e) => {
    if (e.button || e.target.closest('.mg-overlay')) return; // a right or middle click is not a drop, as on the other boards
    drop();
  };
  const onKey = (e) => {
    if (e.code !== 'Space' || e.repeat) return;
    if (e.target.closest && e.target.closest('button, a, input')) return;
    if (!running || isModalOpen()) return; // Space meant for a dialog never drops a slab behind it
    e.preventDefault();
    drop();
  };
  fr.stage.addEventListener('pointerdown', onPointer);
  window.addEventListener('keydown', onKey);

  const tall = store.getState().arcade.best[ID];
  fr.show('Stack Tower', 'Drop each slab on the one below and keep the tower lined up. Press, tap or Space to drop.' + (tall ? ` Your tallest tower: ${tall} ${tall === 1 ? 'slab' : 'slabs'}.` : ''), [{ label: 'Start', primary: true, onClick: start }]);

  return {
    unmount() {
      running = false;
      cancelAnimationFrame(raf);
      fr.dispose();
      window.removeEventListener('keydown', onKey);
      fr.stage.removeEventListener('pointerdown', onPointer);
    },
  };
}

/** Tile art for the lobby: a small tower of slabs. */
export const art = () =>
  h(
    'div',
    { class: 'art art-stack' },
    h('div', { class: 'art-rays' }),
    h('div', { class: 'st-tile' }, h('i', { class: 'a' }), h('i', { class: 'b' }), h('i', { class: 'c' })),
  );
