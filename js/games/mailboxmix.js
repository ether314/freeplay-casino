// Mailbox Mix: six letters (A to F) are put into six mailboxes at random, one box at a time. Follow each box to the letter inside and on to that letter's own box: the boxes fall into loops (cycles). The number of
// cycles pays, and the longest loop is lit gold. Return 96.0000%, exact over all 720 mixes (tools/simulate-mailboxmix.mjs). Shared with the player-favored Boost
// (js/games/mailboxmix-boost.js). The player picks Calm or Wild: two pay tables, same return.
import { h, fmt, sleep, toast, reducedMotion, modal, onSpace } from '../ui.js';
import { coinShower, winBanner as fxBanner } from '../fx.js';
const winBanner = (title, amount, tone = null, sub = null) => fxBanner(title, amount, tone, sub, 'numbers'); // the numbers family's banner colour, whatever screen is open
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { owedRound } from './owed.js';
import { BOXES, MIXES, COUNTS, PAYS, WILD_PAYS, cycleCount, litAt, returnFor } from './mailboxmix-math.js';
import { needStyle } from '../style-on-demand.js';

await needStyle('css/mailboxmix.css'); // this game's sheet loads with the game, not with every page

const CHIPS = [100, 500, 1000, 5000];
const fmtX = (n) => '×' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });

export function mount(root, ctx) {
  return mountMail(root, ctx, { pays: PAYS, wild: WILD_PAYS, title: 'Mailbox Mix', pct: 96 });
}

/** Shared by Mailbox Mix (96%) and its Boost (102%): the same mailboxes, bigger pays for one and for the most loops. */
export function mountMail(root, ctx, { pays: calmPays, wild: wildPays, title, pct }) {
  const { store } = ctx;
  const RISK_KEY = 'freeplay.mailboxmix.risk.v1';
  let risk = 'calm'; // calm | wild: two pay tables with the same return, the player's choice
  try { if (localStorage.getItem(RISK_KEY) === 'wild') risk = 'wild'; } catch { /* blocked storage: not remembered */ }
  const tables = () => (risk === 'wild' ? wildPays : calmPays);
  let bet = 500;
  let busy = false;
  let dead = false;
  const owed = owedRound();
  const offSpace = onSpace(() => deal());

  const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];
  const tiles = Array.from({ length: BOXES }, (_, i) => h('div', { class: 'mbx-guest empty', 'data-i': String(i), 'aria-hidden': 'true' }, h('small', { text: LETTERS[i] }), h('b', { text: '' })));
  const counter = h('div', { class: 'mbx-count', 'aria-hidden': 'true', text: 'Cycles: –' });
  const board = h('div', { class: 'mbx-board', role: 'img', 'aria-label': 'Six empty mailboxes' }, h('div', { class: 'mbx-row' }, tiles), h('div', { class: 'mbx-cap', 'aria-hidden': 'true', text: 'Box letter above, the letter inside below' }), counter);
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then mix the letters. The number of loops they form pays.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const dealBtn = h('button', { class: 'btn btn-primary big', text: 'Deal', onclick: () => deal() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const riskBtns = [['calm', 'Calm'], ['wild', 'Wild']].map(([id, label]) => h('button', { class: 'mbx-riskbtn', role: 'radio', 'data-risk': id, 'aria-checked': risk === id ? 'true' : 'false', text: label, onclick: () => pickRisk(id) }));
  const riskRow = h('div', { class: 'mbx-risk', role: 'radiogroup', 'aria-label': 'Pay table' }, riskBtns);
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  function give(i, hat) {
    const t = tiles[i];
    t.className = 'mbx-guest h' + hat;
    t.querySelector('b').textContent = LETTERS[hat];
    t.dataset.hat = String(hat);
  }
  const clearSeats = () => tiles.forEach((t) => { t.className = 'mbx-guest empty'; t.querySelector('b').textContent = ''; delete t.dataset.hat; });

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
    message.textContent = 'Mixing the letters…';
    board.classList.remove('done');
    ['hats', 'right', 'count'].forEach((k) => delete board.dataset[k]);
    counter.textContent = 'Cycles: –';
    clearSeats();
    const order = Array.from({ length: BOXES }, (_, i) => i);
    for (let i = BOXES - 1; i > 0; i--) { const j = randInt(i + 1); [order[i], order[j]] = [order[j], order[i]]; }
    const pays = tables();
    const ret = returnFor(stake, order, pays);
    owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); });
    for (let i = 0; i < BOXES; i++) {
      await sleep(reducedMotion() ? 0 : store.turboOn() ? 30 : 230);
      if (dead) return;
      give(i, order[i]);
      sfx('click');
    }
    await sleep(reducedMotion() ? 0 : store.turboOn() ? 100 : 300);
    if (dead) return;
    const at = litAt(order);
    const k = cycleCount(order);
    counter.textContent = `Cycles: ${k}`;
    let shown = 0;
    for (const i of at) {
      await sleep(reducedMotion() ? 0 : store.turboOn() ? 70 : 320);
      if (dead) return;
      tiles[i].classList.add('right');
      shown++;
      sfx('click');
    }
    await sleep(reducedMotion() ? 0 : store.turboOn() ? 100 : 260);
    if (dead) return;
    owed.pay();
    board.classList.add('done');
    board.dataset.hats = order.map((x) => LETTERS[x]).join('');
    board.dataset.right = at.join(',');
    board.dataset.count = String(k);
    board.setAttribute('aria-label', `Boxes A to F hold letters ${order.map((x) => LETTERS[x]).join(', ')}. ${k} cycle${k === 1 ? '' : 's'}.`);
    const band = k - 1;
    const pay = pays[band];
    const line = `${k} cycle${k === 1 ? '' : 's'}`;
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
      const top = k >= 5;
      sfx(top ? 'tier' : 'cashout', 3);
      message.className = 'dice-message win';
      message.textContent = `${line}! ${payText}. You win ${fmt(ret - stake)}.`;
      coinShower(top ? 90 : 50);
      if (k === BOXES) winBanner('SIX CYCLES', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  function showPaytable() {
    const rows = COUNTS.map((c, k) => h('tr', {}, h('td', { text: String(k + 1) }), h('td', { text: fmtX(calmPays[k]) }), h('td', { text: wildPays[k] === 0 ? 'Nothing' : fmtX(wildPays[k]) }), h('td', { text: `${c.toLocaleString('en-US')} of ${MIXES.toLocaleString('en-US')}` })));
    modal({
      title: `${title} paytable`,
      body: h('div', { class: 'paytable' },
        h('p', { class: 'muted', text: 'Six letters (A to F) are put into six mailboxes in a random order: all 720 mixes are equally likely. Follow a box to the letter inside it, then to that letter\'s own box, and on until you are back where you started: that is one loop, or cycle. The number of cycles pays, as a multiple of your stake with the stake back inside it, and the longest loop is lit.' }),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'Cycles' }), h('th', { text: 'Calm pays' }), h('th', { text: 'Wild pays' }), h('th', { text: 'Returns' }))), h('tbody', {}, rows)),
        h('p', { class: 'muted small', text: 'Calm and Wild have the same return; Wild pays nothing for one or two cycles.' }),
        h('p', { class: 'honest', text: `Long-run return is ${pct}%: on average ₿${pct} comes back for every ₿100 wagered, exact over all 720 equally likely returns. Any single session swings far from that.` })),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  const hintText = () => `Six letters mixed into six mailboxes; the number of loops pays. ${risk === 'wild' ? 'Wild: one or two cycles pay nothing, six cycles pay ' + fmtX(tables()[5]) + '.' : 'Calm: one cycle pays ' + fmtX(tables()[0]) + ', six cycles pay ' + fmtX(tables()[5]) + '.'} A ${pct}% return either way; Space deals.`;
  const hintEl = h('p', { class: 'hint', text: hintText() });
  paint();
  root.append(
    h('section', { class: 'game mailboxmix' },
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
