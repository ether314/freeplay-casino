// High Striker: five swings. A marker rises and falls up a gauge; tap to stop it. The closer it stops to the middle, the
// more it scores: 30 points in the middle, falling by 1.5 for every point away, and nothing 20 points or more away.
// The gauge records where each swing stopped (data-pos), so a check can compare the score with the position.
// Points and XP only. Nothing here touches the dollar-token balance.
import * as store from '../store.js';
import { h } from '../ui.js';
import { frame, bestLabel, newBestHeading, onPress, preload } from './frame.js';
import * as cue from './cue.js';

const ID = 'strike';
const SWINGS = 5;

/** Points for a stop at `pos` (0 is the bottom of the gauge, 100 the top). */
export const strikeScore = (pos) => Math.max(0, Math.round(30 - Math.abs(pos - 50) * 1.5));
/** The most a perfect game scores: five stops in the middle. */
export const PERFECT = SWINGS * strikeScore(50);

export function mount(root, ctx) {
  preload(['assets/strike/gauge.webp', 'assets/strike/marker.webp']);
  const fr = frame({
    title: 'High Striker',
    timeLabel: 'Swing',
    rules: 'The marker rises and falls up the gauge. Tap to stop it. The middle scores the most, and the score falls off quickly away from it. Five swings. With the keyboard, Tab to the gauge and press Enter or Space. Switch away and the swing waits for you.',
  });
  root.append(fr.el);
  fr.best.textContent = bestLabel(store.getState().arcade.best[ID] ?? 0, PERFECT);
  fr.time.textContent = `1 of ${SWINGS}`;

  const marker = h('div', { class: 'hs-marker', 'aria-hidden': 'true' });
  const mark = h('span', { class: 'hs-best', 'aria-hidden': 'true', hidden: true }); // this game's best swing so far
  let closest = null; // how far from the middle that swing stopped
  const gauge = h('button', { class: 'hs-gauge', 'aria-label': 'Stop the marker', 'data-live': '0', ...onPress(stop) }, h('span', { class: 'hs-sweet', 'aria-hidden': 'true' }), mark, marker);
  const status = h('p', { class: 'hs-status', 'aria-live': 'polite', text: '' });
  fr.board.append(status, h('div', { class: 'hs-wrap' }, gauge));

  let swing = 0;
  let total = 0;
  let live = false;
  let t0 = 0;
  let period = 1600;
  let pos = 50;
  let raf = 0;
  let heldAt = 0; // when a pause stopped the marker, so it carries on from the same place

  // The marker moves on a sine wave. Each swing is a little quicker than the one before.
  // The position is a function of the clock, so a stop records the right place even if animation frames arrive late.
  const position = (now) => 50 + 50 * Math.sin((2 * Math.PI * (now - t0)) / period);
  function tick() {
    if (!live) return;
    const was = pos;
    // the clock now, not the frame's timestamp: that can be a little older than the swing's start, and stepping back over
    // the middle and forward again sounded two extra ticks
    pos = position(performance.now());
    marker.style.bottom = `${pos}%`;
    if ((was - 50) * (pos - 50) < 0) cue.miss(); // a tick as the marker passes the middle, for the ear (sound on)
    raf = requestAnimationFrame(tick);
  }

  function next() {
    swing += 1;
    period = Math.max(900, 1600 - (swing - 1) * 120);
    // Each swing starts somewhere else on its way up or down, so a stop cannot be timed without looking.
    const now = performance.now();
    t0 = now - Math.random() * period;
    pos = position(now);
    marker.style.bottom = `${pos}%`;
    live = true;
    gauge.dataset.live = '1';
    status.textContent = `Swing ${swing} of ${SWINGS}: tap to stop the marker.`;
    fr.time.textContent = `${swing} of ${SWINGS}`;
    raf = requestAnimationFrame(tick);
  }

  function stop() {
    if (!live || fr.clock.paused) return;
    live = false;
    cancelAnimationFrame(raf);
    pos = position(performance.now());
    const at = Math.round(pos * 10) / 10;
    const points = strikeScore(at);
    total += points;
    cue.tap();
    gauge.dataset.live = '0';
    gauge.dataset.pos = String(at);
    marker.style.bottom = `${at}%`;
    if (closest === null || Math.abs(at - 50) < closest) {
      closest = Math.abs(at - 50);
      mark.style.bottom = `${at}%`;
      mark.hidden = false;
    }
    fr.score.textContent = `${total} of ${PERFECT}`;
    status.textContent = `Stopped at ${at}: ${points} points.`;
    fr.later(() => (swing === SWINGS ? finish() : next()), 900);
  }

  fr.clock.onPause(() => {
    heldAt = performance.now();
    cancelAnimationFrame(raf);
  });
  fr.clock.onResume(() => {
    if (!live) return;
    t0 += performance.now() - heldAt;
    raf = requestAnimationFrame(tick);
  });

  function finish() {
    const xp = 10 + Math.min(40, Math.floor(total / 10));
    const r = store.recordArcade(ID, total, xp);
    if (total === PERFECT) store.addLifetime('perfects', 1); // lifetime perfect games
    cue.finish(total > 0);
    if (r.newBest && total > 0) cue.best();
    fr.best.textContent = bestLabel(r.best, PERFECT);
    status.textContent = 'All five swings done.';
    const off = closest === null ? null : Math.round(closest);
    const near = off === null ? '' : off === 0 ? ' Closest swing: dead middle.' : ` Closest swing: ${off} from the middle.`;
    fr.show(r.newBest && total > 0 ? newBestHeading(r, total) : 'Five swings done', `You scored ${total} points and earned ${xp} XP.${near}`, [
      { label: 'Play again', primary: true, onClick: start },
      { label: 'Lobby', onClick: () => (location.hash = '#/') },
    ]);
  }

  function start() {
    if (!ctx.ensurePlayable()) return;
    fr.clock.clear();
    cancelAnimationFrame(raf);
    swing = 0;
    total = 0;
    closest = null;
    mark.hidden = true;
    fr.hide();
    fr.score.textContent = `0 of ${PERFECT}`;
    next();
  }

  status.textContent = 'Five swings. Tap to stop the marker in the middle for the most points.';
  const toBeat = store.getState().arcade.best[ID];
  fr.show('High Striker', 'The marker rises and falls up the gauge. Tap to stop it as near the middle as you can. Five swings.' + (toBeat ? ` Your best: ${toBeat} points.` : ''), [{ label: 'Start', primary: true, onClick: start }]);

  return {
    unmount() {
      live = false;
      cancelAnimationFrame(raf);
      fr.dispose();
    },
  };
}

/** Tile art for the lobby: a gauge with the marker near the top. */
export const art = () =>
  h('div', { class: 'art art-strike' }, h('div', { class: 'art-rays' }), h('div', { class: 'hs-tile' }, h('span', { class: 'hs-tile-bar' }), h('span', { class: 'hs-tile-marker' })));
