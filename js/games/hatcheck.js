// Hat Check: seven guests hand in their hats (A to G) and the hats are given back at random, one guest at a time. The game counts the guests who get their own hat and lights each such guest gold.
// The count pays; all seven right is a 1-in-5,040 result. Return 96.0000%, exact over all 5,040 returns (tools/simulate-hatcheck.mjs). Shared with the player-favored Boost
// (js/games/hatcheck-boost.js). The player picks Calm or Wild: two pay tables, same return.
import { h, fmt, sleep, toast, reducedMotion, modal, onSpace } from '../ui.js';
import { coinShower, winBanner as fxBanner } from '../fx.js';
const winBanner = (title, amount, tone = null, sub = null) => fxBanner(title, amount, tone, sub, 'numbers'); // the numbers family's banner colour, whatever screen is open
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { owedRound } from './owed.js';
import { GUESTS, RETURNS, COUNTS, PAYS, WILD_PAYS, rightAt, returnFor } from './hatcheck-math.js';
import { needStyle } from '../style-on-demand.js';

await needStyle('css/hatcheck.css'); // this game's sheet loads with the game, not with every page

const CHIPS = [100, 500, 1000, 5000];
const fmtX = (n) => '×' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });

export function mount(root, ctx) {
  return mountHats(root, ctx, { pays: PAYS, wild: WILD_PAYS, title: 'Hat Check', pct: 96 });
}

/** Shared by Hat Check (96%) and its Boost (102%): the same cloakroom, bigger pays for the most hats returned right. */
export function mountHats(root, ctx, { pays: calmPays, wild: wildPays, title, pct }) {
  const { store } = ctx;
  const RISK_KEY = 'freeplay.hatcheck.risk.v1';
  let risk = 'calm'; // calm | wild: two pay tables with the same return, the player's choice
  try { if (localStorage.getItem(RISK_KEY) === 'wild') risk = 'wild'; } catch { /* blocked storage: not remembered */ }
  const tables = () => (risk === 'wild' ? wildPays : calmPays);
  let bet = 500;
  let busy = false;
  let dead = false;
  const owed = owedRound();
  const offSpace = onSpace(() => deal());

  const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];
  const tiles = Array.from({ length: GUESTS }, (_, i) => h('div', { class: 'hch-guest empty', 'data-i': String(i), 'aria-hidden': 'true' }, h('small', { text: LETTERS[i] }), h('b', { text: '' })));
  const counter = h('div', { class: 'hch-count', 'aria-hidden': 'true', text: 'Hats right: –' });
  const board = h('div', { class: 'hch-board', role: 'img', 'aria-label': 'Seven guests waiting for their hats' }, h('div', { class: 'hch-row' }, tiles), h('div', { class: 'hch-cap', 'aria-hidden': 'true', text: 'Guest above, the hat they are handed below' }), counter);
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then hand the hats back. The guests who get their own hat pay.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const dealBtn = h('button', { class: 'btn btn-primary big', text: 'Deal', onclick: () => deal() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const riskBtns = [['calm', 'Calm'], ['wild', 'Wild']].map(([id, label]) => h('button', { class: 'hch-riskbtn', role: 'radio', 'data-risk': id, 'aria-checked': risk === id ? 'true' : 'false', text: label, onclick: () => pickRisk(id) }));
  const riskRow = h('div', { class: 'hch-risk', role: 'radiogroup', 'aria-label': 'Pay table' }, riskBtns);
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  function give(i, hat) {
    const t = tiles[i];
    t.className = 'hch-guest h' + hat;
    t.querySelector('b').textContent = LETTERS[hat];
    t.dataset.hat = String(hat);
  }
  const clearSeats = () => tiles.forEach((t) => { t.className = 'hch-guest empty'; t.querySelector('b').textContent = ''; delete t.dataset.hat; });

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
    message.textContent = 'Handing back hats…';
    board.classList.remove('done');
    ['hats', 'right', 'count'].forEach((k) => delete board.dataset[k]);
    counter.textContent = 'Hats right: –';
    clearSeats();
    const order = Array.from({ length: GUESTS }, (_, i) => i);
    for (let i = GUESTS - 1; i > 0; i--) { const j = randInt(i + 1); [order[i], order[j]] = [order[j], order[i]]; }
    const pays = tables();
    const ret = returnFor(stake, order, pays);
    owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); });
    for (let i = 0; i < GUESTS; i++) {
      await sleep(reducedMotion() ? 0 : store.turboOn() ? 30 : 230);
      if (dead) return;
      give(i, order[i]);
      sfx('click');
    }
    await sleep(reducedMotion() ? 0 : store.turboOn() ? 100 : 300);
    if (dead) return;
    const at = rightAt(order);
    let shown = 0;
    for (const i of at) {
      await sleep(reducedMotion() ? 0 : store.turboOn() ? 70 : 320);
      if (dead) return;
      tiles[i].classList.add('right');
      shown++;
      counter.textContent = `Hats right: ${shown}`;
      sfx('click');
    }
    await sleep(reducedMotion() ? 0 : store.turboOn() ? 100 : 260);
    if (dead) return;
    owed.pay();
    board.classList.add('done');
    const k = at.length;
    board.dataset.hats = order.map((x) => LETTERS[x]).join('');
    board.dataset.right = at.join(',');
    board.dataset.count = String(k);
    board.setAttribute('aria-label', `Guests A to G were handed hats ${order.map((x) => LETTERS[x]).join(', ')}. ${k} guest${k === 1 ? '' : 's'} got their own hat${k ? `: ${at.map((i) => LETTERS[i]).join(', ')}` : ''}.`);
    counter.textContent = `Hats right: ${k}`;
    const band = k;
    const pay = pays[band];
    const line = k === 0 ? 'Nobody gets their own hat' : `${k} guest${k === 1 ? '' : 's'} got their own hat`;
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
      if (k === GUESTS) winBanner('ALL HATS HOME', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  function showPaytable() {
    const rows = COUNTS.map((c, k) => (k === 6 ? null : h('tr', {}, h('td', { text: k === 0 ? 'None' : String(k) }), h('td', { text: fmtX(calmPays[k]) }), h('td', { text: wildPays[k] === 0 ? 'Nothing' : fmtX(wildPays[k]) }), h('td', { text: `${c.toLocaleString('en-US')} of ${RETURNS.toLocaleString('en-US')}` })))).filter(Boolean);
    modal({
      title: `${title} paytable`,
      body: h('div', { class: 'paytable' },
        h('p', { class: 'muted', text: 'Seven guests (A to G) hand in their hats, and the hats are given back in a random order: all 5,040 returns are equally likely. The game counts the guests who get their own hat back and lights each one. The number right pays, as a multiple of your stake with the stake back inside it. Exactly six right cannot happen, because if six guests have their own hats the seventh must have his too; all seven right happens in 1 return of 5,040.' }),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'Hats right' }), h('th', { text: 'Calm pays' }), h('th', { text: 'Wild pays' }), h('th', { text: 'Returns' }))), h('tbody', {}, rows)),
        h('p', { class: 'muted small', text: 'Calm and Wild have the same return; Wild pays nothing when 0 or 1 guests get their own hat.' }),
        h('p', { class: 'honest', text: `Long-run return is ${pct}%: on average ₿${pct} comes back for every ₿100 wagered, exact over all 5,040 equally likely returns. Any single session swings far from that.` })),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  const hintText = () => `Seven hats handed back at random; the guests who get their own hat pay. ${risk === 'wild' ? 'Wild: 0 or 1 right pay nothing, all 7 pay ' + fmtX(tables()[7]) + '.' : 'Calm: none right pays ' + fmtX(tables()[0]) + ', all 7 pay ' + fmtX(tables()[7]) + '.'} A ${pct}% return either way; Space deals.`;
  const hintEl = h('p', { class: 'hint', text: hintText() });
  paint();
  root.append(
    h('section', { class: 'game hatcheck' + (pct > 96 ? ' is-boost' : '') },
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
