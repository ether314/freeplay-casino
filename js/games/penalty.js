// Penalty Shootout: a free-play mini game. Tap a zone of the goal to take the kick. The keeper dives to one side at random, and a
// shot into the side he dives to is often saved. Build a streak of goals; your best streak is kept in this browser. Free play:
// nothing is staked or paid. The kick rule is in penalty-rules.js and its odds are checked in tools/check-penalty.mjs.
import { h, s, sleep, reducedMotion } from '../ui.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { COLUMNS, kick } from './penalty-rules.js';
import { keeperSvg } from '../keeperart.js';
import { resultGlow, chipBurst, winSparkles } from '../fx.js';

const BEST_KEY = 'freeplay.penalty.best';
const KICK_MS = 480; // the ball's flight
const COL_X = { left: 17, centre: 50, right: 83 }; // percent across the goal
const ROW_Y = { high: 30, low: 70 }; // percent down the goal
const random = () => randInt(1_000_000) / 1_000_000;

const readBest = () => {
  try {
    return Number(localStorage.getItem(BEST_KEY)) || 0;
  } catch {
    return 0;
  }
};
const writeBest = (n) => {
  try {
    localStorage.setItem(BEST_KEY, String(n));
  } catch {
    /* not saved: fine */
  }
};

// SVG needs the SVG helper: h() makes HTML elements, which would not draw the shapes.
const ball = () =>
  h('div', { class: 'pen-ball' }, s('svg', { viewBox: '0 0 40 40', 'aria-hidden': 'true' }, [
    s('circle', { cx: 20, cy: 20, r: 18, fill: '#fff' }),
    ...[[20, 9], [30, 16], [26, 28], [14, 28], [10, 16]].map(([x, y]) => s('circle', { cx: x, cy: y, r: 3.2, fill: '#222' })),
  ]));

// The keeper's figure is drawn by js/keeperart.js (art lane); css/scene.css tilts it into the dive by the --dive variable set below.
function keeperEl() {
  return h('div', { class: 'pen-keeper', 'aria-hidden': 'true' }, keeperSvg());
}

export function mount(root, ctx) {
  let busy = false;
  let goals = 0;
  let shots = 0;
  let streak = 0;
  let best = readBest();
  let alive = true;

  const keeper = keeperEl();
  const ballEl = ball();
  // Zones run top to bottom (high, then low) and left to right, so the grid reads like the goal.
  const zones = [];
  for (const row of ['high', 'low'])
    for (const column of COLUMNS) {
      const btn = h('button', { class: 'pen-zone', type: 'button', 'aria-label': `Shoot ${row} ${column === 'centre' ? 'middle' : column}`, onclick: () => shoot({ column, row }) });
      zones.push({ row, column, btn });
    }
  const zoneGrid = h('div', { class: 'pen-zones' }, zones.map((z) => z.btn));
  const goal = h('div', { class: 'pen-goal' }, h('div', { class: 'pen-net' }), zoneGrid, keeper, ballEl);
  const pitch = h('div', { class: 'pen-pitch' }, h('span', { class: 'pen-spot' }));
  const goalsEl = h('span', { class: 'gs-score', text: '0' });
  const streakEl = h('span', { class: 'gs-best', text: 'Streak 0' });
  const bestEl = h('span', { class: 'gs-best', text: 'Best streak ' + best });
  const message = h('div', { class: 'dice-message', text: 'Pick a corner of the goal to shoot at.' });
  const banner = h('div', { class: 'pen-banner', 'aria-live': 'polite', text: '' });
  const stage = h('div', { class: 'pen-stage' }, goal, pitch, banner);

  function setKeeper(column) {
    keeper.style.left = `${COL_X[column]}%`;
    keeper.style.setProperty('--dive', column === 'left' ? '-1' : column === 'right' ? '1' : '0');
  }

  function placeBall(x, y, { flight = true } = {}) {
    ballEl.style.transition = reducedMotion() || !flight ? 'none' : `left ${KICK_MS}ms cubic-bezier(.2,.7,.3,1), top ${KICK_MS}ms cubic-bezier(.2,.7,.3,1), transform ${KICK_MS}ms`;
    ballEl.style.left = `${x}%`;
    ballEl.style.top = `${y}%`;
  }

  function resetField() {
    placeBall(50, 112, { flight: false });
    setKeeper('centre');
    banner.textContent = '';
    banner.className = 'pen-banner';
    goal.classList.remove('goal-scored');
  }

  async function shoot(shot) {
    if (busy || !alive || !ctx.ensureNoBreak()) return;
    busy = true;
    shots++;
    resetField();
    zones.forEach((z) => (z.btn.disabled = true));
    await sleep(60);

    const r = kick(shot, random);
    // the keeper dives first, then the ball goes
    setKeeper(r.dive);
    sfx('tick');
    placeBall(COL_X[shot.column], ROW_Y[shot.row]);
    await sleep(reducedMotion() ? 0 : KICK_MS);
    if (!alive) return;

    if (r.goal) {
      goals++;
      streak++;
      goalsEl.textContent = String(goals);
      goal.classList.add('goal-scored');
      // every goal glows and sparkles (resultGlow); a streak of three or a new best throws a bigger coin burst, with extra sparks
      const big = streak >= 3 || streak > best;
      resultGlow(stage, 2, 1);
      chipBurst(stage, big ? 18 : 10);
      if (big) winSparkles(stage, 16);
      sfx(streak >= 3 ? 'chime' : 'cashout');
      banner.textContent = streak >= 3 ? `GOAL! Streak ${streak}` : 'GOAL!';
      banner.className = 'pen-banner win';
      message.className = 'dice-message win';
      message.textContent = `${shot.row === 'high' ? 'Top' : 'Low'} ${shot.column === 'centre' ? 'middle' : shot.column} and in.`;
    } else {
      streak = 0;
      // the keeper gets a hand to it: the ball stops at the glove
      placeBall(COL_X[r.dive] + (r.dive === 'left' ? 6 : r.dive === 'right' ? -6 : 0), ROW_Y[shot.row] + 2);
      sfx('bust');
      banner.textContent = 'SAVED!';
      banner.className = 'pen-banner lose';
      message.className = 'dice-message lose';
      message.textContent = `He dived ${r.dive === 'centre' ? 'to the middle' : `${r.dive}`} and got it.`;
    }
    streakEl.textContent = `Streak ${streak}`;
    if (streak > best) {
      best = streak;
      writeBest(best);
      bestEl.textContent = 'Best streak ' + best;
    }
    await sleep(reducedMotion() ? 0 : 700);
    if (!alive) return;
    zones.forEach((z) => (z.btn.disabled = false));
    busy = false;
  }

  root.append(
    h(
      'section',
      { class: 'game penalty' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: 'Penalty Shootout' }), h('span', { class: 'muted small', text: 'Free play · no tokens' })),
      h('div', { class: 'gs-hud' }, h('div', { class: 'gs-stat' }, h('span', { class: 'label', text: 'GOALS' }), goalsEl), h('div', { class: 'gs-stat gs-stat-right' }, streakEl, bestEl)),
      stage,
      message,
      h('p', { class: 'hint', text: 'Tap a zone of the goal to shoot there. The keeper dives one way at random. A low shot to the side he dives to is saved 80% of the time, a high one 60%. Nothing here uses tokens or pays out.' }),
    ),
  );
  resetField();
  return {
    unmount() {
      alive = false;
    },
  };
}
