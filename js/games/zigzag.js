// Zigzag: six bars of heights 1 to 6 appear in a random order. Every bar where the direction changes (higher than both neighbors, or lower than both)
// is a turn, marked on screen. Fewer turns pay more: 0 turns pays 20.4x, 1 turn 4x, 2 turns 1x, 3 turns 0.5x, 4 turns 0.2x. Return 96.0000%, exact over all
// 720 orders (tools/simulate-zigzag.mjs). Shared with the player-favored Boost (js/games/zigzag-boost.js).
import { h, fmt, sleepHere, toast, reducedMotion, modal, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { shuffle } from '../rng.js';
import { MIN_BET } from '../store.js';
import { owedRound } from './owed.js';
import { isQuietWin, quietLine } from './playmode.js';
import { BARS, ORDERS, PAYS, WILD_PAYS, turns, returnFor } from './zigzag-math.js';

const CHIPS = [100, 500, 1000, 5000];
const fmtX = (n) => '×' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
const COUNTS = [2, 60, 236, 300, 122]; // orders by number of turns, counted in tools/simulate-zigzag.mjs

export function mount(root, ctx) {
  return mountZigzag(root, ctx, { pays: PAYS, wild: WILD_PAYS, title: 'Zigzag', pct: 96 });
}

/** Shared by Zigzag (96%) and its Boost (102%): the same bars and rule, a bigger no-turn pay. */
export function mountZigzag(root, ctx, { pays: calmPays, wild: wildPays, title, pct }) {
  const { store } = ctx;
  const RISK_KEY = 'freeplay.zigzag.risk.v1';
  let risk = 'calm'; // calm | wild: two pay tables with the same return, the player's choice
  try { if (localStorage.getItem(RISK_KEY) === 'wild') risk = 'wild'; } catch { /* blocked storage: not remembered */ }
  const tables = () => (risk === 'wild' ? wildPays : calmPays);
  let bet = 500;
  let busy = false;
  let dead = false;
  const offSpace = onSpace(() => deal());
  const owed = owedRound();

  const bars = Array.from({ length: BARS }, () => h('div', { class: 'zz-bar empty' }, h('b', { text: '' }), h('span', { class: 'zz-mark', 'aria-hidden': 'true', text: '' })));
  const board = h('div', { class: 'zz-board idle', role: 'img', 'aria-label': 'Six bars, not dealt yet' }, bars);
  // before the first deal: six gold bars at decorative heights, dimmed (idle): no number and no turn is shown
  const IDLE_HEIGHTS = [2, 4, 3, 6, 5, 1];
  bars.forEach((b, i) => { b.className = 'zz-bar idle'; b.style.setProperty('--h', String(IDLE_HEIGHTS[i])); });
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then deal six bars. Fewer turns pay more.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const dealBtn = h('button', { class: 'btn btn-primary big', text: 'Deal', onclick: () => deal() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const riskBtns = [['calm', 'Calm'], ['wild', 'Wild']].map(([id, label]) => h('button', { class: 'zz-riskbtn', role: 'radio', 'data-risk': id, 'aria-checked': risk === id ? 'true' : 'false', text: label, onclick: () => pickRisk(id) }));
  const riskRow = h('div', { class: 'zz-risk', role: 'radiogroup', 'aria-label': 'Pay table' }, riskBtns);
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  function pickRisk(id) {
    if (busy) return;
    risk = id;
    try { localStorage.setItem(RISK_KEY, id); } catch { /* blocked storage: the choice is just not remembered */ }
    riskBtns.forEach((b) => b.setAttribute('aria-checked', b.dataset.risk === id ? 'true' : 'false'));
    sfx('chip');
    hintEl.textContent = hintText();
  }
  function setBet(v) {
    if (busy) return;
    bet = Math.max(0, Math.min(v, Math.floor(store.getState().balance / 100) * 100));
    betEl.textContent = fmt(bet);
    paint();
  }
  function paint() {
    dealBtn.disabled = busy || bet < MIN_BET;
    clearBtn.disabled = busy || bet === 0;
    halfBtn.disabled = busy || bet < MIN_BET * 2;
    dblBtn.disabled = busy || bet === 0;
    chipRow.querySelectorAll('button').forEach((b) => (b.disabled = busy));
    riskBtns.forEach((b) => (b.disabled = busy));
  }

  async function deal() {
    if (busy || dead) return;
    if (!ctx.ensurePlayable()) return;
    if (bet < MIN_BET) return toast('Pick a bet first.');
    if (!store.placeBet(bet)) return toast('Not enough ₿ for that bet.');
    busy = true;
    const stake = bet;
    paint();
    message.className = 'dice-message';
    message.textContent = 'Dealing…';
    board.classList.remove('done', 'idle');
    bars.forEach((b) => { b.className = 'zz-bar empty'; b.style.removeProperty('--h'); b.querySelector('b').textContent = ''; b.querySelector('.zz-mark').textContent = ''; delete b.dataset.v; });
    const order = shuffle([1, 2, 3, 4, 5, 6]);
    const pays = tables();
    const ret = returnFor(stake, order, pays);
    owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); }); // drawn: leaving before the reveal ends still settles it
    for (let i = 0; i < BARS; i++) {
      await sleepHere(reducedMotion() ? 0 : store.turboOn() ? 60 : 160, () => !dead);
      if (dead) return;
      bars[i].className = 'zz-bar';
      bars[i].style.setProperty('--h', String(order[i]));
      bars[i].dataset.v = String(order[i]);
      bars[i].querySelector('b').textContent = String(order[i]);
      sfx('card');
    }
    await sleepHere(reducedMotion() ? 0 : store.turboOn() ? 100 : 260, () => !dead);
    if (dead) return;
    const n = turns(order);
    owed.pay();
    // mark the turning bars: a peak (higher than both neighbors) or a valley (lower than both)
    for (let i = 1; i < BARS - 1; i++) {
      const up = order[i] > order[i - 1], upNext = order[i + 1] > order[i];
      if (up !== upNext) {
        bars[i].classList.add('turn', up ? 'peak' : 'valley');
        bars[i].querySelector('.zz-mark').textContent = up ? '▲' : '▼';
      }
    }
    board.classList.add('done');
    board.dataset.turns = String(n);
    board.setAttribute('aria-label', `Bars ${order.join(', ')}. ${n} turn${n === 1 ? '' : 's'}.`);
    const pay = pays[n];
    const line = `${order.join(' ')}: ${n} turn${n === 1 ? '' : 's'}`;
    if (ret < stake) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${line}. ${pay === 0 ? 'Pays nothing' : 'Pays ' + fmtX(pay)}. ${quietLine(ret, stake)}.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${line}. ${pay === 0 ? 'Pays nothing' : 'Pays ' + fmtX(pay)}. ${quietLine(ret, stake)}.`;
    } else {
      sfx(n <= 1 ? 'tier' : 'cashout', 3);
      message.className = 'dice-message win';
      message.textContent = `${line}! Pays ${fmtX(pay)}. You win ${fmt(ret - stake)}.`;
      coinShower(n <= 1 ? 90 : 50);
      if (n <= 1) winBanner(n === 0 ? 'STRAIGHT LINE' : 'ONE TURN', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  function showPaytable() {
    const rows = calmPays.map((p, k) => h('tr', {}, h('td', { text: String(k) }), h('td', { text: fmtX(p) }), h('td', { text: wildPays[k] === 0 ? 'Nothing' : fmtX(wildPays[k]) }), h('td', { text: `${COUNTS[k]} of ${ORDERS}` })));
    modal({
      title: `${title} paytable`,
      body: h('div', { class: 'paytable' },
        h('p', { class: 'muted', text: 'Six bars of different heights, 1 to 6, stand in a random order (all 720 orders equally likely). A turn is a bar where the row changes direction: higher than both of its neighbors, or lower than both. The first and last bars cannot turn, so there are 0 to 4 turns. The pay is a multiple of your stake with the stake back inside it, and fewer turns pay more.' }),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'Turns' }), h('th', { text: 'Calm pays' }), h('th', { text: 'Wild pays' }), h('th', { text: 'Orders' }))), h('tbody', {}, rows)),
        h('p', { class: 'muted small', text: 'No turns means the bars only climb or only fall: 2 orders in 720, 1 in 360.' }),
        h('p', { class: 'honest', text: `Long-run return is ${pct}%: on average ₿${pct} comes back for every ₿100 wagered, exact over all 720 equally likely orders. Any single session swings far from that.` })),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  const hintText = () => `Six bars in a random order. A turn is a bar higher or lower than both neighbors. ${risk === 'wild' ? 'Wild: 3 or 4 turns pay nothing, no turns pays ' + fmtX(tables()[0]) + '.' : 'Calm: no turns pays ' + fmtX(tables()[0]) + ', 4 turns ' + fmtX(tables()[4]) + '.'} A ${pct}% return either way; Space deals.`;
  const hintEl = h('p', { class: 'hint', text: hintText() });
  paint();
  root.append(
    h('section', { class: 'game zigzag' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: `${pct}% return` }), h('button', { class: 'link', text: 'Paytable', onclick: showPaytable })),
      board,
      message,
      riskRow,
      h('div', { class: 'bj-panel' }, chipRow, h('div', { class: 'bet-line' }, h('span', { class: 'label', text: 'BET' }), betEl, h('div', { class: 'dice-bet-tools' }, halfBtn, dblBtn, clearBtn), dealBtn)),
      hintEl,
    ),
  );
  return { unmount() { dead = true; offSpace(); owed.close(); } };
}
