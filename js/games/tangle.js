// Tangle: five tiles numbered 1 to 5 are shuffled into a row. Each pair that stands in the wrong order is an inversion (0 to 10). Both a row in order
// (0) and a row exactly backwards (10) are rare and pay 27.5x; the pay falls as the row gets closer to a typical mix. Return 96.0000%, exact over all
// 120 orders (tools/simulate-tangle.mjs). Shared with the player-favored Boost (js/games/tangle-boost.js).
import { h, fmt, sleep, toast, reducedMotion, modal, onSpace } from '../ui.js';
import { coinShower, winBanner as fxBanner } from '../fx.js';
const winBanner = (title, amount, tone = null, sub = null) => fxBanner(title, amount, tone, sub, 'numbers'); // the numbers family's banner colour, whatever screen is open
import { sfx } from '../audio.js';
import { shuffle } from '../rng.js';
import { MIN_BET } from '../store.js';
import { owedRound } from './owed.js';
import { isQuietWin, quietLine } from './playmode.js';
import { TILES, ORDERS, MAX_INVERSIONS, PAYS, WILD_PAYS, inversionPairs, distance, returnFor } from './tangle-math.js';

const CHIPS = [100, 500, 1000, 5000];
const fmtX = (n) => '×' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
const MAHONIAN = [1, 4, 9, 15, 20, 22, 20, 15, 9, 4, 1]; // orders by number of inversions, counted in tools/simulate-tangle.mjs
const BANDS = [[0, '0 or 10 inversions', 2], [1, '1 or 9', 8], [2, '2 or 8', 18], [3, '3 or 7', 30], [4, '4 or 6', 40], [5, '5', 22]]; // [distance, label, orders]

export function mount(root, ctx) {
  return mountTangle(root, ctx, { pays: PAYS, wild: WILD_PAYS, title: 'Tangle', pct: 96 });
}

/** Shared by Tangle (96%) and its Boost (102%): the same tiles and rule, a bigger extreme pay. */
export function mountTangle(root, ctx, { pays: calmPays, wild: wildPays, title, pct }) {
  const { store } = ctx;
  const RISK_KEY = 'freeplay.tangle.risk.v1';
  let risk = 'calm'; // calm | wild: two pay tables with the same return, the player's choice
  try { if (localStorage.getItem(RISK_KEY) === 'wild') risk = 'wild'; } catch { /* blocked storage: not remembered */ }
  const tables = () => (risk === 'wild' ? wildPays : calmPays);
  let bet = 500;
  let busy = false;
  let dead = false;
  const offSpace = onSpace(() => deal());
  const owed = owedRound();

  const tiles = Array.from({ length: TILES }, () => h('div', { class: 'tg-tile empty', 'aria-hidden': 'true' }));
  const tags = h('div', { class: 'tg-tags', 'aria-hidden': 'true' });
  const board = h('div', { class: 'tg-board', role: 'img', 'aria-label': 'Five tiles, not dealt yet' }, h('div', { class: 'tg-row' }, tiles), tags);
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then deal five tiles. A tidy or a fully backwards row pays most.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const dealBtn = h('button', { class: 'btn btn-primary big', text: 'Deal', onclick: () => deal() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const riskBtns = [['calm', 'Calm'], ['wild', 'Wild']].map(([id, label]) => h('button', { class: 'tg-riskbtn', role: 'radio', 'data-risk': id, 'aria-checked': risk === id ? 'true' : 'false', text: label, onclick: () => pickRisk(id) }));
  const riskRow = h('div', { class: 'tg-risk', role: 'radiogroup', 'aria-label': 'Pay table' }, riskBtns);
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
    board.classList.remove('done');
    tags.replaceChildren();
    tiles.forEach((t) => { t.className = 'tg-tile empty'; t.textContent = ''; delete t.dataset.v; });
    const order = shuffle([1, 2, 3, 4, 5]);
    const pays = tables();
    const ret = returnFor(stake, order, pays);
    owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); }); // drawn: leaving before the reveal ends still settles it
    for (let i = 0; i < TILES; i++) {
      await sleep(reducedMotion() ? 0 : store.turboOn() ? 80 : 200);
      if (dead) return;
      tiles[i].className = 'tg-tile';
      tiles[i].dataset.v = String(order[i]);
      tiles[i].textContent = String(order[i]);
      sfx('card');
    }
    await sleep(reducedMotion() ? 0 : store.turboOn() ? 100 : 260);
    if (dead) return;
    const pairs = inversionPairs(order);
    const n = pairs.length;
    const d = distance(order);
    owed.pay();
    // one tag per inverted pair, naming the two numbers that stand the wrong way round
    pairs.forEach(([i, j]) => tags.append(h('span', { class: 'tg-tag', text: `${order[i]}>${order[j]}` })));
    if (n === 0) tags.append(h('span', { class: 'tg-tag ok', text: 'in order' }));
    board.classList.add('done');
    board.dataset.inv = String(n);
    board.setAttribute('aria-label', `Tiles ${order.join(', ')}. ${n} inversion${n === 1 ? '' : 's'}.`);
    const pay = pays[d];
    const line = `${order.join(' ')}: ${n} inversion${n === 1 ? '' : 's'}`;
    if (ret < stake) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${line}. ${pay === 0 ? 'Pays nothing' : 'Pays ' + fmtX(pay)}. ${quietLine(ret, stake)}.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${line}. ${pay === 0 ? 'Pays nothing' : 'Pays ' + fmtX(pay)}. ${quietLine(ret, stake)}.`;
    } else {
      sfx(d <= 1 ? 'tier' : 'cashout', 3);
      message.className = 'dice-message win';
      message.textContent = `${line}! Pays ${fmtX(pay)}. You win ${fmt(ret - stake)}.`;
      coinShower(d <= 1 ? 90 : 50);
      if (d === 0) winBanner(n === 0 ? 'PERFECT ORDER' : 'PERFECT REVERSE', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  function showPaytable() {
    const rows = BANDS.map(([dd, label, orders]) => h('tr', {}, h('td', { text: label }), h('td', { text: fmtX(calmPays[dd]) }), h('td', { text: wildPays[dd] === 0 ? 'Nothing' : fmtX(wildPays[dd]) }), h('td', { text: `${orders} of ${ORDERS}` })));
    modal({
      title: `${title} paytable`,
      body: h('div', { class: 'paytable' },
        h('p', { class: 'muted', text: 'Five tiles numbered 1 to 5 are shuffled into a row (all 120 orders equally likely). An inversion is a pair of tiles in the wrong order: a bigger number to the left of a smaller one. A row has 0 to 10 inversions. The pay depends on how far the count is from the middle, 5, as a multiple of your stake with the stake back inside it. A row in order (0) or exactly backwards (10) is the rarest.' }),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'Inversions' }), h('th', { text: 'Calm pays' }), h('th', { text: 'Wild pays' }), h('th', { text: 'Orders' }))), h('tbody', {}, rows)),
        h('p', { class: 'muted small', text: `Counts by inversions 0 to ${MAX_INVERSIONS}: ${MAHONIAN.join(', ')} (they add to ${ORDERS}).` }),
        h('p', { class: 'honest', text: `Long-run return is ${pct}%: on average ₿${pct} comes back for every ₿100 wagered, exact over all 120 equally likely orders. Any single session swings far from that.` })),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  const hintText = () => `Five tiles in a random order. Count the pairs standing the wrong way round. ${risk === 'wild' ? 'Wild: 4 to 6 inversions pay nothing, 0 or 10 pays ' + fmtX(tables()[0]) + '.' : 'Calm: 0 or 10 pays ' + fmtX(tables()[0]) + ', 1 or 9 ' + fmtX(tables()[1]) + '.'} A ${pct}% return either way; Space deals.`;
  const hintEl = h('p', { class: 'hint', text: hintText() });
  paint();
  root.append(
    h('section', { class: 'game tangle' },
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
