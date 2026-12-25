// Seating Chart: five couples (ten guests) are seated at random in a row of ten seats, one guest at a time. The game counts the couples sitting side by side and lights each such pair gold.
// The count pays; all five couples together is a 1-in-945 result. Return 96.0000%, exact over all 3,628,800 seatings (tools/simulate-seatingchart.mjs). Shared with the player-favored Boost
// (js/games/seatingchart-boost.js). The player picks Calm or Wild: two pay tables, same return.
import { h, fmt, sleep, toast, reducedMotion, modal, onSpace } from '../ui.js';
import { coinShower, winBanner as fxBanner } from '../fx.js';
const winBanner = (title, amount, tone = null, sub = null) => fxBanner(title, amount, tone, sub, 'numbers'); // the numbers family's banner colour, whatever screen is open
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { owedRound } from './owed.js';
import { COUPLES, GUESTS, SEATINGS, NAMES, COUNTS, PAYS, WILD_PAYS, togetherAt, returnFor } from './seatingchart-math.js';
import { needStyle } from '../style-on-demand.js';

await needStyle('css/seatingchart.css'); // this game's sheet loads with the game, not with every page

const CHIPS = [100, 500, 1000, 5000];
const fmtX = (n) => '×' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });

export function mount(root, ctx) {
  return mountSeats(root, ctx, { pays: PAYS, wild: WILD_PAYS, title: 'Seating Chart', pct: 96 });
}

/** Shared by Seating Chart (96%) and its Boost (102%): the same room, bigger pays for the most couples together. */
export function mountSeats(root, ctx, { pays: calmPays, wild: wildPays, title, pct }) {
  const { store } = ctx;
  const RISK_KEY = 'freeplay.seatingchart.risk.v1';
  let risk = 'calm'; // calm | wild: two pay tables with the same return, the player's choice
  try { if (localStorage.getItem(RISK_KEY) === 'wild') risk = 'wild'; } catch { /* blocked storage: not remembered */ }
  const tables = () => (risk === 'wild' ? wildPays : calmPays);
  let bet = 500;
  let busy = false;
  let dead = false;
  const owed = owedRound();
  const offSpace = onSpace(() => deal());

  const tiles = Array.from({ length: GUESTS }, (_, i) => h('div', { class: 'sch-seat empty', 'data-i': String(i), 'aria-hidden': 'true', text: '' }));
  const counter = h('div', { class: 'sch-count', 'aria-hidden': 'true', text: 'Couples together: –' });
  const board = h('div', { class: 'sch-board', role: 'img', 'aria-label': 'Ten empty seats in a row' }, h('div', { class: 'sch-row' }, tiles), counter);
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then seat the guests. The couples who sit side by side pay.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const dealBtn = h('button', { class: 'btn btn-primary big', text: 'Deal', onclick: () => deal() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const riskBtns = [['calm', 'Calm'], ['wild', 'Wild']].map(([id, label]) => h('button', { class: 'sch-riskbtn', role: 'radio', 'data-risk': id, 'aria-checked': risk === id ? 'true' : 'false', text: label, onclick: () => pickRisk(id) }));
  const riskRow = h('div', { class: 'sch-risk', role: 'radiogroup', 'aria-label': 'Pay table' }, riskBtns);
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  function seat(i, guest) {
    const t = tiles[i];
    t.className = 'sch-seat c' + (guest >> 1);
    t.textContent = NAMES[guest];
    t.dataset.guest = String(guest);
  }
  const clearSeats = () => tiles.forEach((t) => { t.className = 'sch-seat empty'; t.textContent = ''; delete t.dataset.guest; });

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
    message.textContent = 'Seating guests…';
    board.classList.remove('done');
    ['seating', 'together', 'count'].forEach((k) => delete board.dataset[k]);
    counter.textContent = 'Couples together: –';
    clearSeats();
    const order = Array.from({ length: GUESTS }, (_, i) => i);
    for (let i = GUESTS - 1; i > 0; i--) { const j = randInt(i + 1); [order[i], order[j]] = [order[j], order[i]]; }
    const pays = tables();
    const ret = returnFor(stake, order, pays);
    owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); });
    for (let i = 0; i < GUESTS; i++) {
      await sleep(reducedMotion() ? 0 : store.turboOn() ? 25 : 130);
      if (dead) return;
      seat(i, order[i]);
      sfx('click');
    }
    await sleep(reducedMotion() ? 0 : store.turboOn() ? 100 : 300);
    if (dead) return;
    const at = togetherAt(order);
    let shown = 0;
    for (const i of at) {
      await sleep(reducedMotion() ? 0 : store.turboOn() ? 70 : 320);
      if (dead) return;
      tiles[i].classList.add('pair');
      tiles[i + 1].classList.add('pair');
      shown++;
      counter.textContent = `Couples together: ${shown}`;
      sfx('click');
    }
    await sleep(reducedMotion() ? 0 : store.turboOn() ? 100 : 260);
    if (dead) return;
    owed.pay();
    board.classList.add('done');
    const k = at.length;
    board.dataset.seating = order.join('');
    board.dataset.together = at.join(',');
    board.dataset.count = String(k);
    board.setAttribute('aria-label', `Seating ${order.map((g) => NAMES[g]).join(' ')}. ${k} couple${k === 1 ? '' : 's'} side by side${k ? `: ${at.map((i) => NAMES[order[i]][0]).join(', ')}` : ''}.`);
    counter.textContent = `Couples together: ${k}`;
    const band = k;
    const pay = pays[band];
    const line = k === 0 ? 'No couple sits together' : `${k} couple${k === 1 ? '' : 's'} side by side`;
    const payText = pay === 0 ? 'Pays nothing' : 'Pays ' + fmtX(pay);
    if (ret < stake) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${line}. ${payText}. ${quietLine(ret, stake)}.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${line}. ${payText}. ${quietLine(ret, stake)}.`;
    } else {
      const top = k >= 4;
      sfx(top ? 'tier' : 'cashout', 3);
      message.className = 'dice-message win';
      message.textContent = `${line}! ${payText}. You win ${fmt(ret - stake)}.`;
      coinShower(top ? 90 : 50);
      if (k === COUPLES) winBanner('ALL TOGETHER', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  function showPaytable() {
    const rows = COUNTS.map((c, k) => h('tr', {}, h('td', { text: k === 0 ? 'None' : String(k) }), h('td', { text: fmtX(calmPays[k]) }), h('td', { text: wildPays[k] === 0 ? 'Nothing' : fmtX(wildPays[k]) }), h('td', { text: `${c.toLocaleString('en-US')} of ${SEATINGS.toLocaleString('en-US')}` })));
    modal({
      title: `${title} paytable`,
      body: h('div', { class: 'paytable' },
        h('p', { class: 'muted', text: 'Five couples (ten guests, A1 and A2, B1 and B2, and so on) are seated at random in a row of ten seats: all 3,628,800 seatings are equally likely. The game counts the couples who end up in neighboring seats and lights each such pair. The number of couples together pays, as a multiple of your stake with the stake back inside it. All five together happens in 3,840 seatings.' }),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'Couples together' }), h('th', { text: 'Calm pays' }), h('th', { text: 'Wild pays' }), h('th', { text: 'Seatings' }))), h('tbody', {}, rows)),
        h('p', { class: 'muted small', text: 'Calm and Wild have the same return; Wild pays nothing when 0 or 1 couples sit together.' }),
        h('p', { class: 'honest', text: `Long-run return is ${pct}%: on average ₿${pct} comes back for every ₿100 wagered, exact over all 3,628,800 equally likely seatings. Any single session swings far from that.` })),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  const hintText = () => `Five couples seated at random in ten seats; the couples sitting side by side pay. ${risk === 'wild' ? 'Wild: 0 or 1 couples together pay nothing, all 5 pay ' + fmtX(tables()[5]) + '.' : 'Calm: no couple together pays ' + fmtX(tables()[0]) + ', all 5 pay ' + fmtX(tables()[5]) + '.'} A ${pct}% return either way; Space deals.`;
  const hintEl = h('p', { class: 'hint', text: hintText() });
  paint();
  root.append(
    h('section', { class: 'game seatingchart' },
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
