// Respin Wheel: a wheel of twelve sectors, ten prizes and two "Respin". Press Deal and the light runs round the wheel; a prize sector ends the round and pays, a Respin sector spins again for free. The whole round is drawn at
// Deal and owed until the light stops (owed.js), so leaving mid-spin pays it. Each prize ends the round with probability 1/10
// whatever the respins, so the return is (sum of the ten prize pays) / 10: 96.0000% for Calm and for Wild, 102.0000% for the Boost (tools/simulate-respinwheel.mjs). Shared with the player-favored Boost
// (js/games/respinwheel-boost.js). The player picks Calm or Wild. Play money only.
import { h, fmt, sleepHere, toast, reducedMotion, modal, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { owedRound } from './owed.js';
import { SECTORS, WHEEL, PAYS, WILD_PAYS, returnFor } from './respinwheel-math.js';

const CHIPS = [100, 500, 1000, 5000];
const fmtX = (n) => '×' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
const NS = 'http://www.w3.org/2000/svg';
const svg = (tag, attrs = {}) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };
const polar = (r, a) => [100 + r * Math.cos(a), 100 + r * Math.sin(a)];
const wedge = (s) => {
  const a0 = (s / SECTORS) * Math.PI * 2 - Math.PI / 2, a1 = ((s + 1) / SECTORS) * Math.PI * 2 - Math.PI / 2;
  const [x0, y0] = polar(88, a0), [x1, y1] = polar(88, a1);
  return `M100 100 L${x0.toFixed(2)} ${y0.toFixed(2)} A88 88 0 0 1 ${x1.toFixed(2)} ${y1.toFixed(2)} Z`;
};

export function mount(root, ctx) {
  return mountWheel(root, ctx, { pays: PAYS, wild: WILD_PAYS, title: 'Respin Wheel', pct: 96 });
}

/** Shared by Respin Wheel (96%) and its Boost (102%): the same wheel, bigger top prizes. */
export function mountWheel(root, ctx, { pays: calmPays, wild: wildPays, title, pct }) {
  const { store } = ctx;
  const RISK_KEY = 'freeplay.respinwheel.risk.v1';
  let risk = 'calm'; // calm | wild: two pay tables with the same return, the player's choice
  try { if (localStorage.getItem(RISK_KEY) === 'wild') risk = 'wild'; } catch { /* blocked storage: not remembered */ }
  const tables = () => (risk === 'wild' ? wildPays : calmPays);
  let bet = 500;
  let busy = false;
  let dead = false;
  let at = 0; // the sector the light last stopped on: the next spin starts there
  const owed = owedRound();
  const offSpace = onSpace(() => deal());

  const wheel = svg('svg', { viewBox: '0 0 200 200', class: 'rsw-svg', 'aria-hidden': 'true' });
  const cells = [];
  const labels = [];
  // the face is a render (art lane, tools/assets/game-pieces.py), the rim is the wheel family's (tools/assets/family_wheels.py; the Money
  // Wheel's if it does not load) and the hub cap is cut from the Money Wheel's rim picture (css/respinwheel.css); the drawn wedges stay on
  // top as the lights. Without the face, they are the wheel
  const face = svg('image', { href: 'assets/pieces/rsw-face.webp', x: '12', y: '12', width: '176', height: '176' });
  face.addEventListener('load', () => wheel.classList.add('has-art'));
  wheel.append(face);
  for (let s = 0; s < SECTORS; s++) {
    const c = svg('path', { d: wedge(s), class: 'rsw-cell' + (WHEEL[s] < 0 ? ' respin' : s % 2 ? ' odd' : ''), 'data-s': String(s) });
    const a = ((s + 0.5) / SECTORS) * Math.PI * 2 - Math.PI / 2;
    const [tx, ty] = polar(62, a);
    const t = svg('text', { x: tx.toFixed(1), y: (ty + 3).toFixed(1), class: 'rsw-lab', 'text-anchor': 'middle' });
    cells.push(c); labels.push(t); wheel.append(c, t);
  }
  // the family rim's clear middle (87.5% of it) meets the face's edge, 88 units out; the Money Wheel's is wider inside, so it takes a larger box
  const rim = svg('image', { class: 'rsw-rim', href: 'assets/families/wheels/rim.webp', x: '-0.5', y: '-0.5', width: '201', height: '201' });
  const money = { href: 'assets/wheel/rim.webp', x: '-5.3', y: '-5.3', width: '210.6', height: '210.6' };
  rim.addEventListener('error', () => Object.entries(money).forEach(([k, v]) => rim.setAttribute(k, v)), { once: true });
  wheel.append(svg('circle', { cx: '100', cy: '100', r: '9', class: 'rsw-hub' }), rim, svg('image', { class: 'rsw-cap', ...money }));
  const paintLabels = () => labels.forEach((t, s) => { t.textContent = WHEEL[s] < 0 ? '↻' : (tables()[WHEEL[s]] === 0 ? '0' : fmtX(tables()[WHEEL[s]]).slice(1)); });
  paintLabels();
  const handEl = h('div', { class: 'rsw-hand', 'aria-hidden': 'true', text: 'Spin: –' });
  const board = h('div', { class: 'rsw-board', role: 'img', 'aria-label': 'A prize wheel with two respin sectors' }, wheel, handEl);
  const message = h('div', { class: 'dice-message', text: 'Set your stake and press Deal. A Respin sector spins the wheel again, free.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const dealBtn = h('button', { class: 'btn btn-primary big', text: 'Deal', onclick: () => deal() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const riskBtns = [['calm', 'Calm'], ['wild', 'Wild']].map(([id, label]) => h('button', { class: 'rsw-riskbtn', role: 'radio', 'data-risk': id, 'aria-checked': risk === id ? 'true' : 'false', text: label, onclick: () => pickRisk(id) }));
  const riskRow = h('div', { class: 'rsw-risk', role: 'radiogroup', 'aria-label': 'Pay table' }, riskBtns);
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  function pickRisk(id) {
    if (busy) return;
    risk = id;
    try { localStorage.setItem(RISK_KEY, id); } catch { /* blocked storage: the choice is just not remembered */ }
    riskBtns.forEach((b) => b.setAttribute('aria-checked', b.dataset.risk === id ? 'true' : 'false'));
    paintLabels();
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

  /** The light runs from where it stopped to sector `s`, a turn and a bit at first speed, slowing down at the end. */
  async function runTo(s) {
    const quick = store.turboOn();
    const steps = (quick ? 0 : SECTORS) + ((s - at + SECTORS) % SECTORS || SECTORS);
    for (let k = 1; k <= steps; k++) {
      await sleepHere(quick ? 18 : 28 + 110 * (k / steps) ** 3, () => !dead);
      if (dead) return;
      cells.forEach((c) => c.classList.remove('lit'));
      cells[(at + k) % SECTORS].classList.add('lit');
      if (k % 2 === 0 || k === steps) sfx('tick');
    }
  }

  async function deal() {
    if (busy || dead) return;
    if (!ctx.ensurePlayable()) return;
    if (bet < MIN_BET) return toast('Pick a bet first.');
    if (!store.placeBet(bet)) return toast('Not enough ₿ for that bet.');
    busy = true;
    const stake = bet;
    const pays = tables();
    // the whole round is drawn now and only then shown: free spins until a prize sector comes up
    const spins = [randInt(SECTORS)];
    while (WHEEL[spins[spins.length - 1]] < 0) spins.push(randInt(SECTORS));
    const prize = WHEEL[spins[spins.length - 1]];
    const ret = returnFor(stake, prize, pays);
    owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); });
    paint();
    message.className = 'dice-message';
    message.textContent = 'Spinning…';
    board.classList.remove('done');
    ['spins', 'prize', 'sector'].forEach((k) => delete board.dataset[k]);
    cells.forEach((c) => c.classList.remove('lit', 'final'));
    for (let i = 0; i < spins.length; i++) {
      handEl.textContent = `Spin: ${i + 1}`;
      if (!reducedMotion()) await runTo(spins[i]);
      if (dead) return;
      cells.forEach((c) => c.classList.remove('lit'));
      cells[spins[i]].classList.add('lit');
      at = spins[i];
      if (i < spins.length - 1) {
        sfx('click');
        handEl.textContent = `Respin! (spin ${i + 2} next)`;
        message.textContent = 'Respin: the wheel spins again, free.';
        await sleepHere(reducedMotion() ? 0 : store.turboOn() ? 80 : 450, () => !dead);
        if (dead) return;
      }
    }
    await sleepHere(reducedMotion() ? 0 : store.turboOn() ? 60 : 250, () => !dead);
    if (dead) return;
    owed.pay();
    const last = spins[spins.length - 1];
    cells[last].classList.add('final');
    const pay = pays[prize];
    board.classList.add('done');
    board.dataset.spins = spins.join(',');
    board.dataset.prize = String(prize);
    board.dataset.sector = String(last);
    handEl.textContent = `Spins: ${spins.length}`;
    board.setAttribute('aria-label', `The wheel stopped on ${pay === 0 ? 'a blank' : fmtX(pay)} after ${spins.length} spin${spins.length === 1 ? '' : 's'}.`);
    const line = `${spins.length === 1 ? 'One spin' : spins.length + ' spins'}`;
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
      const top = pay >= 4;
      sfx(top ? 'tier' : 'cashout', 3);
      message.className = 'dice-message win';
      message.textContent = `${line}! ${payText}. You win ${fmt(ret - stake)}.`;
      coinShower(top ? 90 : 50);
      if (top) winBanner('THE TOP PRIZE', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  function showPaytable() {
    const values = [...new Set([...calmPays, ...wildPays])].sort((x, y) => y - x);
    const count = (arr, v) => arr.filter((x) => x === v).length;
    const body = values.map((v) => h('tr', {}, h('td', { text: v === 0 ? 'Blank' : fmtX(v) }), h('td', { text: `${count(calmPays, v)} of 10` }), h('td', { text: `${count(wildPays, v)} of 10` })));
    modal({
      title: `${title} paytable`,
      body: h('div', { class: 'paytable' },
        h('p', { class: 'muted', text: 'The wheel has 12 sectors: 10 prizes and 2 Respin. After Deal it spins. A prize sector ends the round and pays as a multiple of your stake with the stake back inside it; a Respin sector spins again for free, as often as it takes. Each of the 10 prizes is equally likely to be the one the round ends on, because the respins never favor any prize. Calm and Wild lay out the prizes differently.' }),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'Prize' }), h('th', { text: 'Calm prizes' }), h('th', { text: 'Wild prizes' }))), h('tbody', {}, body)),
        h('p', { class: 'muted small', text: 'Calm and Wild have the same return: the ten prize pays add up to 9.6 stakes in both (Boost 10.2), and a tenth of that comes back per round.' }),
        h('p', { class: 'honest', text: `Long-run return is ${pct}%: on average ₿${pct} comes back for every ₿100 wagered, exact: each prize ends a round with probability 1 in 10. Any single session swings far from that.` })),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  const hintText = () => `One wheel, two Respin sectors. ${risk === 'wild' ? 'Wild' : 'Calm'}: ${tables().filter((x) => x > 0).length} of 10 prizes pay, the top one ${fmtX(Math.max(...tables()))}. A ${pct}% return either way. Space deals.`;
  const hintEl = h('p', { class: 'hint', text: hintText() });
  paint();
  root.append(
    h('section', { class: 'game respinwheel' + (pct > 96 ? ' is-boost' : '') },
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
