// Multiplier Duo: a prize card and a multiplier card are turned over; the spin pays prize times multiplier. Return 96.0000%, exact over
// all 100 pairs (tools/simulate-multiplierduo.mjs). Shared with the player-favored Boost (js/games/multiplierduo-boost.js), which only
// raises the top prize card.
import { h, fmt, sleepHere, toast, reducedMotion, modal, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { owedRound } from './owed.js';
import { isQuietWin, quietLine } from './playmode.js';
import { PRIZES, MULTS, WILD, multipleFor, returnFor } from './multiplierduo-math.js';

const CHIPS = [100, 500, 1000, 5000];
const fmtX = (n) => '×' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
const count = (arr) => Object.entries(arr.reduce((m, v) => ((m[v] = (m[v] || 0) + 1), m), {})).sort((a, b) => a[0] - b[0]);

export function mount(root, ctx) {
  return mountDuo(root, ctx, { prizes: PRIZES, wild: WILD, title: 'Multiplier Duo', pct: 96 });
}

/** Shared by Multiplier Duo (96%) and its Boost (102%): the same cards and rule, a bigger top prize. */
export function mountDuo(root, ctx, { prizes: calmPrizes, wild, title, pct }) {
  const { store } = ctx;
  const RISK_KEY = 'freeplay.multiplierduo.risk.v1';
  let risk = 'calm'; // calm | wild: two sets of strips with the same return, the player's choice
  try { if (localStorage.getItem(RISK_KEY) === 'wild') risk = 'wild'; } catch { /* blocked storage: not remembered */ }
  const strips = () => (risk === 'wild' ? wild : { prizes: calmPrizes, mults: MULTS });
  let bet = 500;
  let busy = false;
  let dead = false;
  const offSpace = onSpace(() => deal());
  const owed = owedRound();

  const prizeCard = h('div', { class: 'md-card prize', 'data-state': 'down' }, h('small', { text: 'PRIZE' }), h('b', { text: '?' }));
  const multCard = h('div', { class: 'md-card mult', 'data-state': 'down' }, h('small', { text: 'MULTIPLIER' }), h('b', { text: '?' }));
  const total = h('div', { class: 'md-total', 'aria-hidden': 'true', text: '' });
  const row = h('div', { class: 'md-row' }, prizeCard, h('span', { class: 'md-x', 'aria-hidden': 'true', text: '×' }), multCard);
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then deal. Prize times multiplier.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const dealBtn = h('button', { class: 'btn btn-primary big', text: 'Deal', onclick: () => deal() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const riskBtns = [['calm', 'Calm'], ['wild', 'Wild']].map(([id, label]) => h('button', { class: 'md-riskbtn', role: 'radio', 'data-risk': id, 'aria-checked': risk === id ? 'true' : 'false', text: label, onclick: () => pickRisk(id) }));
  const riskRow = h('div', { class: 'md-risk', role: 'radiogroup', 'aria-label': 'Card strips' }, riskBtns);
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
  const turn = (card, text, state) => {
    card.querySelector('b').textContent = text;
    card.dataset.state = state;
  };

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
    turn(prizeCard, '?', 'down');
    turn(multCard, '?', 'down');
    const { prizes, mults } = strips();
    const p = randInt(prizes.length);
    const m = randInt(mults.length);
    const ret = returnFor(stake, p, m, prizes, mults);
    owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); }); // drawn: leaving before the reveal ends still settles it
    const gap = reducedMotion() ? 0 : store.turboOn() ? 220 : 520;
    await sleepHere(gap, () => !dead);
    if (dead) return;
    turn(prizeCard, fmtX(prizes[p]), prizes[p] === 0 ? 'blank' : 'up');
    prizeCard.dataset.i = String(p);
    sfx('card');
    await sleepHere(gap, () => !dead);
    if (dead) return;
    turn(multCard, fmtX(mults[m]), mults[m] >= 10 ? 'big' : mults[m] > 1 ? 'up' : 'plain');
    multCard.dataset.i = String(m);
    sfx('card');
    await sleepHere(gap / 2, () => !dead);
    if (dead) return;
    const mult = multipleFor(p, m, prizes, mults);
    owed.pay();
    const line = `${fmtX(prizes[p])} prize × ${fmtX(mults[m])} multiplier = ${fmtX(mult)}`;
    if (ret === 0) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${line}. A blank prize pays nothing.`;
    } else if (ret < stake) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${line}. ${quietLine(ret, stake)}.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${line}. ${quietLine(ret, stake)}.`;
    } else {
      sfx(mult >= 8 ? 'tier' : 'cashout', 3);
      message.className = 'dice-message win';
      message.textContent = `${line}! You win ${fmt(ret - stake)}.`;
      coinShower(mult >= 8 ? 90 : 50);
      if (mult >= 8) winBanner('MULTIPLIER', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  function showPaytable() {
    const both = (calm, wildArr, label) => {
      const cc = Object.fromEntries(count(calm)), wc = Object.fromEntries(count(wildArr));
      const vals = [...new Set([...Object.keys(cc), ...Object.keys(wc)])].map(Number).sort((a, b) => a - b);
      return vals.map((v) => h('tr', {}, h('td', { text: label(v) }), h('td', { text: cc[v] ? `${cc[v]} in 10` : '–' }), h('td', { text: wc[v] ? `${wc[v]} in 10` : '–' })));
    };
    const pr = both(calmPrizes, wild.prizes, (v) => (v ? fmtX(v) : 'blank (pays nothing)'));
    const mr = both(MULTS, wild.mults, (v) => fmtX(v));
    const best = (a, b) => Math.max(...a) * Math.max(...b);
    modal({
      title: `${title} paytable`,
      body: h('div', { class: 'paytable' },
        h('p', { class: 'muted', text: 'Two cards are turned over, each drawn on its own from a strip of ten. The pay is the prize card times the multiplier card, as a multiple of your stake with the stake back inside it. A blank prize pays nothing, whatever the multiplier.' }),
        h('h3', { text: 'Prize card' }), h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'Card' }), h('th', { text: 'Calm' }), h('th', { text: 'Wild' }))), h('tbody', {}, pr)),
        h('h3', { text: 'Multiplier card' }), h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'Card' }), h('th', { text: 'Calm' }), h('th', { text: 'Wild' }))), h('tbody', {}, mr)),
        h('p', { class: 'muted small', text: `The best pair pays ${fmtX(best(calmPrizes, MULTS))} on Calm and ${fmtX(best(wild.prizes, wild.mults))} on Wild (1 pair in 100 either way).` }),
        h('p', { class: 'honest', text: `Long-run return is ${pct}%: on average ₿${pct} comes back for every ₿100 wagered, exact over all 100 equally likely pairs. Any single session swings far from that.` })),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  const hintText = () => { const t = strips(); return `A prize card times a multiplier card. ${risk === 'wild' ? 'Wild: seven blank prizes in ten, a x11 multiplier' : 'Calm: five blank prizes in ten, a x10 multiplier'}; the best pair pays ${fmtX(Math.max(...t.prizes) * Math.max(...t.mults))}. A ${pct}% return either way; Space deals.`; };
  const hintEl = h('p', { class: 'hint', text: hintText() });
  paint();
  root.append(
    h('section', { class: 'game multiplierduo' },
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
