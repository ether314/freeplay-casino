// Domino Chain: three dominoes from the 28-tile double-six set. If all three join end to end in a loop (a ring) or a line (a chain), or two
// of them connect (a link), the hand pays. Return 96.0043%, exact over all 3,276 hands (tools/simulate-dominochain.mjs). Shared with the
// player-favored Boost (js/games/dominochain-boost.js), which only raises the ring's pay.
import { h, fmt, sleep, toast, reducedMotion, modal, onSpace } from '../ui.js';
import { coinShower, winBanner as fxBanner } from '../fx.js';
const winBanner = (title, amount, tone = null, sub = null) => fxBanner(title, amount, tone, sub, 'numbers'); // the numbers family's banner colour, whatever screen is open
import { sfx } from '../audio.js';
import { shuffle } from '../rng.js';
import { MIN_BET } from '../store.js';
import { owedRound } from './owed.js';
import { isQuietWin, quietLine } from './playmode.js';
import { TILES, HANDS, PAYS, WILD_PAYS, classify, returnFor } from './dominochain-math.js';

const CHIPS = [100, 500, 1000, 5000];
// pip positions in a 3 by 3 grid, cells 0..8 row by row
const PIPS = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];
const KIND_TEXT = { ring: 'A ring: all three join in a loop', chain: 'A chain: all three join in a line', link: 'A link: two of the tiles connect', none: 'No two tiles share a number' };
const fmtPay = (n) => n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });

const half = (n, cls = '') => h('div', { class: 'dm-half ' + cls, 'data-n': String(n) }, Array.from({ length: 9 }, (_, i) => h('i', { class: PIPS[n].includes(i) ? 'on' : '' })));
const dominoEl = (t, joinTop, joinBottom) => h('div', { class: 'dm-tile', role: 'img', 'aria-label': `Domino ${t[0]} and ${t[1]}` }, half(t[0], joinTop ? 'join' : ''), h('span', { class: 'dm-bar' }), half(t[1], joinBottom ? 'join' : ''));
const ghostEl = () => h('div', { class: 'dm-tile ghost', 'aria-hidden': 'true' });

export function mount(root, ctx) {
  return mountDomino(root, ctx, { pays: PAYS, wild: WILD_PAYS, title: 'Domino Chain', pct: 96 });
}

/** Shared by Domino Chain (96%) and its Boost (102%): the same dominoes and rules, a different ring pay. */
export function mountDomino(root, ctx, { pays: calmPays, wild: wildPays, title, pct }) {
  const { store } = ctx;
  const RISK_KEY = 'freeplay.dominochain.risk.v1';
  let risk = 'calm'; // calm | wild: two pay tables with the same return, the player's choice
  try { if (localStorage.getItem(RISK_KEY) === 'wild') risk = 'wild'; } catch { /* blocked storage: not remembered */ }
  const tables = () => (risk === 'wild' ? wildPays : calmPays);
  let bet = 500;
  let busy = false;
  let dead = false;
  const offSpace = onSpace(() => deal());
  const owed = owedRound();

  let slots = [ghostEl(), ghostEl(), ghostEl()];
  const row = h('div', { class: 'dm-row' }, slots);
  const show = () => row.replaceChildren(...slots);
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then deal three dominoes.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const dealBtn = h('button', { class: 'btn btn-primary big', text: 'Deal', onclick: () => deal() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const riskBtns = [['calm', 'Calm'], ['wild', 'Wild']].map(([id, label]) => h('button', { class: 'dm-riskbtn', role: 'radio', 'data-risk': id, 'aria-checked': risk === id ? 'true' : 'false', text: label, onclick: () => pickRisk(id) }));
  const riskRow = h('div', { class: 'dm-risk', role: 'radiogroup', 'aria-label': 'Pay table' }, riskBtns);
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
    slots = [ghostEl(), ghostEl(), ghostEl()];
    show();
    const hand = shuffle(TILES.map((t, i) => i)).slice(0, 3).map((i) => TILES[i]);
    const result = classify(hand);
    const pays = tables();
    const ret = returnFor(stake, hand, pays);
    owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); }); // drawn: leaving before the reveal ends still settles it
    const o = result.order;
    // which ends meet: in a chain or a ring tile i's bottom meets tile i+1's top (and the last bottom meets the first top in a ring)
    const joins = result.kind === 'ring' || result.kind === 'chain' ? { top: [false, true, true], bottom: [true, true, result.kind === 'ring'] } : { top: [false, false, false], bottom: [false, false, false] };
    if (result.kind === 'ring') joins.top[0] = true;
    for (let i = 0; i < 3; i++) {
      slots[i] = dominoEl(o[i], joins.top[i], joins.bottom[i]);
      if (result.kind === 'link' && i < 2) slots[i].classList.add('linked');
      show();
      sfx('card');
      await sleep(reducedMotion() ? 0 : store.turboOn() ? 90 : 220);
      if (dead) return;
    }
    owed.pay();
    row.classList.add('done', 'k-' + result.kind);
    const pay = pays[result.kind];
    if (ret === 0) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${KIND_TEXT.none}. Not this time.`;
    } else if (ret < stake) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${KIND_TEXT[result.kind]}. ${pay === 0 ? 'Pays nothing' : 'Pays ×' + fmtPay(pay)}. ${quietLine(ret, stake)}.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${KIND_TEXT[result.kind]}. ${pay === 0 ? 'Pays nothing' : 'Pays ×' + fmtPay(pay)}. ${quietLine(ret, stake)}.`;
    } else {
      sfx(result.kind === 'ring' ? 'tier' : 'cashout', 3);
      message.className = 'dice-message win';
      message.textContent = `${KIND_TEXT[result.kind]}! ${pay === 0 ? 'Pays nothing' : 'Pays ×' + fmtPay(pay)}. You win ${fmt(ret - stake)}.`;
      coinShower(result.kind === 'ring' ? 90 : 50);
      if (result.kind === 'ring') winBanner('RING', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  function showPaytable() {
    const rows = ['ring', 'chain', 'link', 'none'].map((k) => h('tr', {}, h('td', { text: { ring: 'Ring (loop of three)', chain: 'Chain (line of three)', link: 'Link (two connect)', none: 'No connection' }[k] }), h('td', { text: calmPays[k] ? `×${fmtPay(calmPays[k])}` : 'loses' }), h('td', { text: wildPays[k] ? `×${fmtPay(wildPays[k])}` : 'loses' }), h('td', { text: { ring: '35', chain: '756', link: '1,820', none: '665' }[k] })));
    modal({
      title: `${title} paytable`,
      body: h('div', { class: 'paytable' },
        h('p', { class: 'muted', text: 'Three dominoes are dealt from the 28 tiles of a double-six set. Two tiles connect when they share a number of pips. A ring joins all three end to end in a loop, a chain joins all three in a line, and a link is just two tiles that connect. The pays are multiples of your stake, stake back included.' }),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'Hand' }), h('th', { text: 'Calm pays' }), h('th', { text: 'Wild pays' }), h('th', { text: `of ${HANDS.toLocaleString('en-US')}` }))), h('tbody', {}, rows)),
        h('p', { class: 'honest', text: `Long-run return is ${pct}%: on average ₿${pct} comes back for every ₿100 wagered, exact over all ${HANDS.toLocaleString('en-US')} possible hands. Any single session swings far from that.` })),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  const hintText = () => { const t = tables(); return `Three dominoes: a ring pays ×${fmtPay(t.ring)}, a chain ×${fmtPay(t.chain)}, ${risk === 'wild' ? 'a link pays nothing' : 'a link ×' + fmtPay(t.link)}. A ${pct}% return either way; Space deals.`; };
  const hintEl = h('p', { class: 'hint', text: hintText() });
  paint();
  root.append(
    h('section', { class: 'game dominochain' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: `${pct}% return` }), h('button', { class: 'link', text: 'Paytable', onclick: showPaytable })),
      row,
      message,
      riskRow,
      h('div', { class: 'bj-panel' }, chipRow, h('div', { class: 'bet-line' }, h('span', { class: 'label', text: 'BET' }), betEl, h('div', { class: 'dice-bet-tools' }, halfBtn, dblBtn, clearBtn), dealBtn)),
      hintEl,
    ),
  );
  return { unmount() { dead = true; offSpace(); owed.close(); } };
}
