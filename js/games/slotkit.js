// Shared slot presentation: reel mechanics, cabinet/stage layout, payline overlay, win highlights.
import { h, s, countUp, reducedMotion } from '../ui.js';
import { burst } from '../fx.js';
import { sfx } from '../audio.js';

export const LINE_COLORS = ['#ffe27a', '#7be8ff', '#ff8ad0', '#9dffb0', '#ffb36b', '#c4a3ff', '#ff7b7b', '#8ab4ff', '#f6ff8a', '#7bffe0'];

/** Five reels, each a column strip of <img> cells. rest = idle (static) state; spinReel animates one reel. */
export function createReels({ img, filler, onStop = null }) {
  const reels = [0, 1, 2, 3, 4].map(() => {
    const strip = h('div', { class: 'strip' });
    return { strip, el: h('div', { class: 'reel' }, strip) };
  });
  const reelsEl = h('div', { class: 'reels' }, reels.map((r) => r.el));

  function rest(i, col) {
    const { strip } = reels[i];
    strip.replaceChildren(img(filler()), ...col.map(img));
    strip.style.transform = 'translateY(-25%)';
    strip.style.filter = '';
  }

  function spinReel(i, finalCol, currentCol, duration) {
    const { strip, el } = reels[i];
    const list = [filler(), ...finalCol, ...Array.from({ length: 12 + i * 6 }, filler), ...currentCol];
    strip.replaceChildren(...list.map(img));
    const total = list.length;
    const from = -((total - 3) / total) * 100;
    const to = -(1 / total) * 100;
    el.classList.add('spinning');
    if (i === 0) sfx('spin');
    // the wind-up before a reel runs (as commercial reels do): a short pull back against the spin (about 0.6 of a symbol), then the run with a motion blur, then the settle with its overshoot
    const cell = 100 / total;
    // with reduced motion the reel moves in one plain ease: no pull-back, no blur, no overshoot (round-twenty-five item UB)
    const calm = reducedMotion();
    const anim = strip.animate(
      calm
        ? [{ transform: `translateY(${from}%)` }, { transform: `translateY(${to}%)` }]
        : [
          { transform: `translateY(${from}%)`, filter: 'blur(0px)' },
          { transform: `translateY(${from - cell * 0.6}%)`, filter: 'blur(0px)', offset: 0.07 },
          { transform: `translateY(${from * 0.55}%)`, filter: 'blur(4px)', offset: 0.5 },
          { transform: `translateY(${to}%)`, filter: 'blur(0px)' },
        ],
      { duration, easing: calm ? 'ease-out' : 'cubic-bezier(.3,.85,.35,1.1)', fill: 'forwards' },
    );
    return anim.finished.then(() => {
      anim.cancel();
      rest(i, finalCol);
      el.classList.remove('spinning');
      el.classList.add('thud');
      el.classList.toggle('star-land', finalCol.includes('star')); // a reel that lands a star sweeps teal (round-forty-five QA)
      if (onStop) onStop(i);
      else sfx('stop');
      setTimeout(() => el.classList.remove('thud', 'star-land'), 360);
    });
  }

  const cell = (reel, row) => reels[reel].strip.children[row + 1];
  return { reels, reelsEl, rest, spinReel, cell };
}

/** The stage: animated backdrop, cabinet frame with chasing lights, title plaque, HUD with balance/win/bet/spin. */
export function buildStage({ title, tagline, theme = 'gem', bare = false, reelsEl, winEl, betEl, spinBtn, bump, store, tools = null }) {
  const balEl = h('span', { class: 'hud-val' });
  const syncBalance = () => countUp(balEl, store.getState().balance, 500);
  syncBalance();
  const unsub = store.subscribe(syncBalance);

  // the win line is a polite status: a screen reader hears what paid (round-forty item JD)
  const winLines = h('div', { class: 'win-lines', text: tagline, role: 'status', 'aria-live': 'polite' });
  const paylines = s('svg', { class: 'paylines', 'aria-hidden': 'true' });
  const fxLayer = h('div', { class: 'fx-layer' });
  const reelsWrap = h('div', { class: 'reels-wrap' }, reelsEl, paylines, fxLayer);
  const cabinet = h(
    'div',
    { class: 'cabinet' + (bare ? ' bare' : '') },
    h('div', { class: 'plaque', role: 'heading', 'aria-level': '1' }, h('span', { class: 'logo', text: title })),
    h('div', { class: 'frame' }, reelsWrap),
    winLines,
    tools,
    h(
      'div',
      { class: 'hud' },
      h('div', { class: 'hud-cell' }, h('span', { class: 'label', text: 'BALANCE' }), balEl),
      h('div', { class: 'hud-cell win' }, h('span', { class: 'label', text: 'WIN' }), winEl),
      h('div', { class: 'hud-cell bet' }, h('span', { class: 'label', text: 'TOTAL BET' }), h('div', { class: 'bet-stepper' }, h('button', { class: 'step', 'aria-label': 'Lower bet', text: '−', onclick: () => bump(-1) }), betEl, h('button', { class: 'step', 'aria-label': 'Raise bet', text: '+', onclick: () => bump(1) }))),
      spinBtn,
    ),
  );
  const stage = h('div', { class: 'stage ' + theme }, h('div', { class: 'rays' }), h('div', { class: 'glints' }), cabinet);
  return { stage, cabinet, winLines, paylines, fxLayer, reelsWrap, destroy: unsub };
}

function geometry(kit, rl) {
  const box = kit.reelsWrap.getBoundingClientRect();
  const rects = rl.reels.map((r) => r.el.getBoundingClientRect());
  const cellH = rects[0].height / 3;
  const center = (reel, row) => [rects[reel].left - box.left + rects[reel].width / 2, rects[reel].top - box.top + cellH * row + cellH / 2];
  return { box, center };
}

export function clearWins(kit, rl) {
  kit.paylines.replaceChildren();
  kit.paylines.classList.remove('quiet');
  kit.cabinet.classList.remove('winning');
  for (const r of rl.reels) r.strip.querySelectorAll('.win, .win-soft').forEach((n) => n.classList.remove('win', 'win-soft'));
  kit.fxLayer?.querySelectorAll('.win-tag, .win-tag-x').forEach((n) => n.remove());
}

/**
 * Glowing lines through the winning cells, pulsing symbols, and sparkles.
 * quiet = the win pays no more than the bet: show which lines paid, but with no sound, sparkles or pulsing.
 */
export function showWins(kit, rl, wins, { quiet = false, sound = null } = {}) {
  const { box, center } = geometry(kit, rl);
  kit.paylines.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`);
  kit.paylines.classList.toggle('quiet', quiet);
  if (!quiet) {
    kit.cabinet.classList.add('winning');
    // a game can bring its own win sound (Gem Rush does); otherwise a star scatter pays its own chime, and a line the crown wild pays by itself gets the bonus sound
    if (sound) sound(wins);
    else sfx(wins.every((w) => w.type === 'scatter') ? 'chime' : wins.some((w) => w.type === 'line' && w.symbol === 'crown') ? 'bonus' : 'win', wins.length);
  }
  const seen = new Set();
  for (const w of wins) {
    if (w.type === 'line') {
      const pts = w.cells.map(([reel, row]) => center(reel, row));
      const d = pts.map((p, k) => `${k ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
      const color = LINE_COLORS[w.line % LINE_COLORS.length];
      kit.paylines.append(s('path', { d, class: 'pl-glow', stroke: color }), s('path', { d, class: 'pl-core' }));
    }
    for (const [reel, row] of w.cells) {
      const key = reel * 3 + row;
      if (seen.has(key)) continue;
      seen.add(key);
      rl.cell(reel, row)?.classList.add('win');
    }
  }
  [...seen].slice(0, 7).forEach((key) => {
    const [x, y] = center(Math.floor(key / 3), key % 3);
    burst(kit.fxLayer, x, y, 7);
  });
}

/**
 * The amount of each line win, as a small gold tag on the middle cell of its run (art lane, video target 3).
 * Tags that land on the same cell stack downward. A game calls this itself (Gem Rush does); the other games are unchanged.
 */
export function labelWins(kit, rl, wins, money, quiet = false) {
  const { center } = geometry(kit, rl);
  // one tag per middle cell: the sum of the wins through it, so a tag never reaches into the next row (round-thirty-six item FA).
  // A line through the cell makes the tag gold; a star win alone makes it teal (round-thirty-four item DE)
  const cells = new Map();
  for (const w of wins) {
    if ((w.type !== 'line' && w.type !== 'scatter') || !w.cells?.length) continue;
    const [reel, row] = w.cells[Math.floor((w.cells.length - 1) / 2)];
    const key = reel * 3 + row;
    const c = cells.get(key) ?? { reel, row, amount: 0, line: false, count: 0, stars: 0 };
    c.amount += w.amount;
    c.count += 1;
    if (w.type === 'scatter') c.stars = w.cells.length; // the star count of a star win on this cell (HF)
    c.line = c.line || w.type === 'line';
    cells.set(key, c);
  }
  for (const c of cells.values()) {
    const [x, y0] = center(c.reel, c.row);
    // the amount counts up from zero in 0.4 s under motion (round-twenty-nine item YD); reduced motion shows it at once
    const tag = h('span', { class: c.line ? 'win-tag' : 'win-tag scatter', text: money(0), 'aria-label': quiet ? `Quiet win, ${money(c.amount)}` : `${c.line ? 'Line' : 'Star'} win, ${money(c.amount)}` }); // a screen reader hears the kind and the amount; a quiet return says so (round-thirty-nine IF, round-forty JA)
    countUp(tag, c.amount, 400);
    tag.style.left = `${x}px`;
    tag.style.top = `${y0}px`;
    kit.fxLayer.append(tag);
    // two or more wins through the cell: a "×N" badge; a star win of four or five: a "★N" badge (HF). Beside the tag, not in it, so the figure stays the sum (round-thirty-seven item GA)
    const badgeText = c.count >= 2 ? `×${c.count}` : c.stars >= 4 ? `★${c.stars}` : null;
    if (badgeText) {
      const badge = h('span', { class: c.count >= 2 ? 'win-tag-x' : 'win-tag-x star', text: badgeText, 'aria-label': c.count >= 2 ? `${c.count} wins through this cell` : `${c.stars} stars` }); // the badge says what it counts (round-forty JB) // a star count takes the teal of a star tag (round-thirty-nine item IB)
      const onLeft = c.reel >= 3; // the rightmost reels put the badge on the left, so it stays in the reel window (HE)
      badge.style.left = `${onLeft ? x - 46 : x + 46}px`;
      if (onLeft) badge.style.transform = 'translate(-100%, -50%)';
      badge.style.top = `${y0}px`;
      kit.fxLayer.append(badge);
    }
  }
}

/** The most wins through one middle cell (round-forty-one item KD): the win line says so when it is two or more. */
export function mostWinsOneCell(wins) {
  const counts = new Map();
  for (const w of wins) {
    if ((w.type !== 'line' && w.type !== 'scatter') || !w.cells?.length) continue;
    const [reel, row] = w.cells[Math.floor((w.cells.length - 1) / 2)];
    const key = reel * 3 + row;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return Math.max(0, ...counts.values());
}

/** Highlight arbitrary cells (e.g. the bonus coins that trigger Hold & Win). */
export function flashCells(kit, rl, cells) {
  const { center } = geometry(kit, rl);
  kit.cabinet.classList.add('winning');
  for (const [reel, row] of cells) {
    rl.cell(reel, row)?.classList.add('win');
    const [x, y] = center(reel, row);
    burst(kit.fxLayer, x, y, 6);
  }
}
