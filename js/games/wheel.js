// Lucky Wheel: one spin, five segments. The segment chances and multipliers are fixed below and add up to a 102% return.
// Player-favoured: over time the house pays back more than it takes. Stakes are whole tokens so payouts are exact cents.
import { h, s, fmt, sleep, toast, reducedMotion, onSpace, CURRENCY } from '../ui.js';
import { coinShower, winBanner, resultGlow } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';

// chance in hundredths (sums to 100), multiplier on the stake (0 = lose). Sum of chance × multiplier = 102.
export const SEGMENTS = [
  { chance: 45, mult: 0, label: '0×', color: '#2a1648' },
  { chance: 40, mult: 1.25, label: '1.25×', color: '#1fa874' },
  { chance: 10, mult: 2.2, label: '2.2×', color: '#7b3fe4' },
  { chance: 4, mult: 4.5, label: '4.5×', color: '#f0a516' },
  { chance: 1, mult: 12, label: '12×', color: '#ff4fa3' },
];
export const RTP = SEGMENTS.reduce((a, s) => a + (s.chance / 100) * s.mult, 0);
const SPIN_MS = 4200;

/** Picks a segment index from a draw of 0..99 (hundredths of chance). */
export const pickSegment = (draw) => {
  let acc = 0;
  for (let i = 0; i < SEGMENTS.length; i++) {
    acc += SEGMENTS[i].chance;
    if (draw < acc) return i;
  }
  return SEGMENTS.length - 1;
};

const point = (r, deg) => {
  const a = ((deg - 90) * Math.PI) / 180;
  return [100 + r * Math.cos(a), 100 + r * Math.sin(a)];
};

function buildWheel() {
  const svg = s('svg', { class: 'wheel-svg', viewBox: '0 0 200 200', 'aria-hidden': 'true' });
  let start = 0;
  for (const seg of SEGMENTS) {
    const end = start + (seg.chance / 100) * 360;
    const [x0, y0] = point(96, start);
    const [x1, y1] = point(96, end);
    const large = end - start > 180 ? 1 : 0;
    svg.append(s('path', { d: `M100 100 L${x0} ${y0} A96 96 0 ${large} 1 ${x1} ${y1} Z`, fill: seg.color, stroke: '#d9b25a', 'stroke-width': 1.2 }));
    const mid = (start + end) / 2;
    const [tx, ty] = point(62, mid);
    const t = s('text', { x: tx, y: ty, 'text-anchor': 'middle', 'dominant-baseline': 'middle', 'font-size': seg.chance < 5 ? 9 : 12, 'font-weight': 800, fill: '#fff', transform: `rotate(${mid} ${tx} ${ty})`, 'font-family': 'system-ui, sans-serif' });
    t.textContent = seg.label;
    svg.append(t);
    start = end;
  }
  svg.append(s('circle', { cx: 100, cy: 100, r: 14, fill: '#d9b25a' }), s('circle', { cx: 100, cy: 100, r: 6, fill: '#7a5320' }));
  return { svg };
}

/** Centre angle (degrees clockwise from the top) of each segment. */
function centres() {
  let acc = 0;
  return SEGMENTS.map((seg) => {
    const span = (seg.chance / 100) * 360;
    const c = acc + span / 2;
    acc += span;
    return c;
  });
}

export function mount(root, ctx) {
  const { store } = ctx;
  let bet = 500;
  let busy = false;
  let angle = 0;
  const centre = centres();
  const offSpace = onSpace(() => spin());

  const wheel = buildWheel();
  const spinBox = h('div', { class: 'wheel-spin' }, wheel.svg);
  const pointer = h('div', { class: 'wheel-pointer', 'aria-hidden': 'true' });
  const message = h('div', { class: 'dice-message', text: 'Set your stake and spin.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const rows = SEGMENTS.map((seg) => h('tr', {}, h('td', { text: seg.label }), h('td', { text: seg.chance + '%' }), h('td', { text: seg.mult ? fmt(Math.floor(bet * seg.mult)) : fmt(0) })));
  const payTable = h('table', { class: 'wheel-table' }, h('thead', {}, h('tr', {}, h('th', { text: 'Segment' }), h('th', { text: 'Chance' }), h('th', { text: 'Pays on your stake' }))), h('tbody', {}, rows));
  const spinBtn = h('button', { class: 'btn btn-primary big', text: 'Spin', onclick: () => spin() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const chipRow = h('div', { class: 'chips' }, [100, 500, 1000, 5000].map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: CURRENCY + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  function setBet(v) {
    if (busy) return;
    bet = Math.max(0, Math.min(v, Math.floor(store.getState().balance / 100) * 100));
    betEl.textContent = fmt(bet);
    rows.forEach((tr, i) => (tr.lastChild.textContent = SEGMENTS[i].mult ? fmt(Math.floor(bet * SEGMENTS[i].mult)) : fmt(0)));
    paint();
  }

  function paint() {
    spinBtn.disabled = busy || bet < MIN_BET;
    clearBtn.disabled = busy || bet === 0;
    halfBtn.disabled = busy || bet < MIN_BET * 2;
    dblBtn.disabled = busy || bet === 0;
    chipRow.querySelectorAll('button').forEach((b) => (b.disabled = busy));
  }

  async function spin() {
    if (busy) return;
    if (!ctx.ensurePlayable()) return;
    if (bet < MIN_BET) return toast('Pick a bet first.');
    if (!store.placeBet(bet)) return toast('Not enough crypto tokens for that bet.');
    busy = true;
    const stake = bet;
    paint();
    message.className = 'dice-message';
    message.textContent = 'Spinning…';

    const idx = pickSegment(randInt(100));
    const cur = angle % 360;
    const delta = (((-centre[idx] - cur) % 360) + 360) % 360; // land the segment centre under the pointer
    angle += 360 * 5 + delta;
    spinBox.style.transform = `rotate(${angle}deg)`;
    sfx('spin');
    if (!reducedMotion()) await sleep(SPIN_MS);

    const seg = SEGMENTS[idx];
    const ret = seg.mult ? Math.floor(stake * seg.mult) : 0;
    if (ret > 0) store.payout(ret);
    store.finishRound();
    resultGlow(root, ret, stake);
    if (!ret) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = 'Nothing this time. The wheel keeps spinning.';
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${seg.label}. ${quietLine(ret, stake)}.`;
    } else {
      sfx('win');
      message.className = 'dice-message win';
      message.textContent = `${seg.label}! You win ${fmt(ret - stake)}.`;
      if (seg.mult >= 4) {
        coinShower(90);
        winBanner(seg.mult >= 12 ? 'JACKPOT WHEEL' : 'BIG SPIN', ret - stake);
      }
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  paint();
  root.append(
    h(
      'section',
      { class: 'game wheel-game' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: 'Lucky Wheel' }), h('span', { class: 'muted small', text: '102% return · player-favoured' })),
      h('div', { class: 'wheel-screen' }, h('div', { class: 'wheel-stage' }, spinBox, pointer), message),
      h('div', { class: 'dice-panel' }, payTable),
      h('div', { class: 'bj-panel' }, chipRow, h('div', { class: 'bet-line' }, h('span', { class: 'label', text: 'BET' }), betEl, h('div', { class: 'dice-bet-tools' }, halfBtn, dblBtn, clearBtn), spinBtn)),
      h('p', { class: 'hint', text: 'Player-favoured: the segments are weighted so the wheel returns 102% on average. Each spin is random from your browser’s crypto RNG. Play money, limits still apply.' }),
    ),
  );
  return {
    unmount() {
      offSpace();
    },
  };
}
