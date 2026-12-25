// Elevator Stops: six riders get into an elevator and each presses one of eight floors at random, one rider at a time. The elevator then rides up and stops once at every floor that was pressed. The
// number of different stops pays; everyone going to the same floor is a 1-in-32,768 jackpot. Return 96.0000%, exact over all 262,144 button lists (tools/simulate-elevatorstops.mjs). Shared with
// the player-favored Boost (js/games/elevatorstops-boost.js). The player picks Calm or Wild: two pay tables, same return.
import { h, fmt, sleep, toast, reducedMotion, modal, onSpace } from '../ui.js';
import { coinShower, winBanner as fxBanner } from '../fx.js';
const winBanner = (title, amount, tone = null, sub = null) => fxBanner(title, amount, tone, sub, 'numbers'); // the numbers family's banner colour, whatever screen is open
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { owedRound } from './owed.js';
import { RIDERS, FLOORS, LISTS, COUNTS, PAYS, WILD_PAYS, stopsOf, returnFor } from './elevatorstops-math.js';
import { needStyle } from '../style-on-demand.js';

await needStyle('css/elevatorstops.css'); // this game's sheet loads with the game, not with every page

const CHIPS = [100, 500, 1000, 5000];
const fmtX = (n) => '×' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });

export function mount(root, ctx) {
  return mountLift(root, ctx, { pays: PAYS, wild: WILD_PAYS, title: 'Elevator Stops', pct: 96 });
}

/** Shared by Elevator Stops (96%) and its Boost (102%): the same elevator, bigger pays for the fewest stops. */
export function mountLift(root, ctx, { pays: calmPays, wild: wildPays, title, pct }) {
  const { store } = ctx;
  const RISK_KEY = 'freeplay.elevatorstops.risk.v1';
  let risk = 'calm'; // calm | wild: two pay tables with the same return, the player's choice
  try { if (localStorage.getItem(RISK_KEY) === 'wild') risk = 'wild'; } catch { /* blocked storage: not remembered */ }
  const tables = () => (risk === 'wild' ? wildPays : calmPays);
  let bet = 500;
  let busy = false;
  let dead = false;
  const owed = owedRound();
  const offSpace = onSpace(() => deal());

  const floorsEl = Array.from({ length: FLOORS }, (_, i) => h('div', { class: 'elv-floor', 'data-floor': String(i + 1), 'aria-hidden': 'true' }, h('small', { text: String(i + 1) }), h('b', { text: '' })));
  const riders = Array.from({ length: RIDERS }, (_, i) => h('div', { class: 'elv-rider', 'data-i': String(i), 'aria-hidden': 'true', text: `Rider ${i + 1}` }));
  const status = h('div', { class: 'elv-status', 'aria-hidden': 'true', text: 'Stops: –' });
  const counter = h('div', { class: 'elv-count', 'aria-hidden': 'true', text: 'Different floors: –' });
  const board = h('div', { class: 'elv-board', role: 'img', 'aria-label': 'An elevator and eight floors, no buttons pressed yet' }, h('div', { class: 'elv-shaft' }, floorsEl), h('div', { class: 'elv-riders' }, riders), status, counter);
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then press six buttons. The different floors the elevator stops at pay.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const dealBtn = h('button', { class: 'btn btn-primary big', text: 'Deal', onclick: () => deal() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const riskBtns = [['calm', 'Calm'], ['wild', 'Wild']].map(([id, label]) => h('button', { class: 'elv-riskbtn', role: 'radio', 'data-risk': id, 'aria-checked': risk === id ? 'true' : 'false', text: label, onclick: () => pickRisk(id) }));
  const riskRow = h('div', { class: 'elv-risk', role: 'radiogroup', 'aria-label': 'Pay table' }, riskBtns);
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  const tally = (list) => { const n = new Array(FLOORS).fill(0); list.forEach((f) => n[f]++); return n; };
  function showFloors(list, stops = []) {
    const n = tally(list);
    floorsEl.forEach((el, i) => {
      el.className = 'elv-floor' + (n[i] ? ' hit' : '') + (stops.includes(i) ? ' stop' : '');
      el.querySelector('b').textContent = n[i] ? '●'.repeat(n[i]) : '';
      el.dataset.n = String(n[i]);
    });
  }
  const clearLift = () => {
    showFloors([]);
    riders.forEach((r, i) => { r.className = 'elv-rider'; r.textContent = `Rider ${i + 1}`; delete r.dataset.floor; });
    status.textContent = 'Stops: –';
    counter.textContent = 'Different floors: –';
  };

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
    message.textContent = 'Pressing buttons…';
    board.classList.remove('done');
    ['floors', 'stops', 'count'].forEach((k) => delete board.dataset[k]);
    clearLift();
    const list = Array.from({ length: RIDERS }, () => randInt(FLOORS));
    const pays = tables();
    const ret = returnFor(stake, list, pays);
    owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); });
    for (let i = 0; i < RIDERS; i++) {
      await sleep(reducedMotion() ? 0 : store.turboOn() ? 50 : 380);
      if (dead) return;
      riders.forEach((r) => r.classList.remove('now'));
      riders[i].classList.add('now', 'set');
      riders[i].textContent = `Rider ${i + 1}: floor ${list[i] + 1}`;
      riders[i].dataset.floor = String(list[i] + 1);
      showFloors(list.slice(0, i + 1));
      sfx('click');
    }
    riders.forEach((r) => r.classList.remove('now'));
    await sleep(reducedMotion() ? 0 : store.turboOn() ? 100 : 320);
    if (dead) return;
    const stops = stopsOf(list);
    const reached = [];
    for (const f of stops) {
      await sleep(reducedMotion() ? 0 : store.turboOn() ? 60 : 280);
      if (dead) return;
      reached.push(f);
      showFloors(list, reached);
      status.textContent = `Stop at floor ${f + 1}`;
      counter.textContent = `Different floors: ${reached.length}`;
      sfx('click');
    }
    await sleep(reducedMotion() ? 0 : store.turboOn() ? 80 : 240);
    if (dead) return;
    owed.pay();
    board.classList.add('done');
    const k = stops.length;
    board.dataset.floors = list.map((f) => f + 1).join('');
    board.dataset.stops = stops.map((f) => f + 1).join(',');
    board.dataset.count = String(k);
    board.setAttribute('aria-label', `Riders pressed floors ${list.map((f) => f + 1).join(', ')}. The elevator stops at ${stops.map((f) => f + 1).join(', ')}: ${k} different floor${k === 1 ? '' : 's'}.`);
    status.textContent = `Stopped at ${k} floor${k === 1 ? '' : 's'}`;
    counter.textContent = `Different floors: ${k}`;
    const band = k;
    const pay = pays[band];
    const line = k === 1 ? 'Everyone goes to the same floor' : `The elevator stops at ${k} different floors`;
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
      const top = k <= 2;
      sfx(top ? 'tier' : 'cashout', 3);
      message.className = 'dice-message win';
      message.textContent = `${line}! ${payText}. You win ${fmt(ret - stake)}.`;
      coinShower(top ? 90 : 50);
      if (k === 1) winBanner('ONE STOP', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  function showPaytable() {
    const rows = COUNTS.map((c, k) => (k === 0 ? null : h('tr', {}, h('td', { text: k === 1 ? '1 (all the same floor)' : String(k) }), h('td', { text: fmtX(calmPays[k]) }), h('td', { text: wildPays[k] === 0 ? 'Nothing' : fmtX(wildPays[k]) }), h('td', { text: `${c.toLocaleString('en-US')} of ${LISTS.toLocaleString('en-US')}` })))).filter(Boolean);
    modal({
      title: `${title} paytable`,
      body: h('div', { class: 'paytable' },
        h('p', { class: 'muted', text: 'Six riders get into an elevator and each presses the button for one of eight floors with equal chance: all 262,144 lists of buttons are equally likely. The elevator stops once at every floor that was pressed. The number of different floors it stops at pays, as a multiple of your stake with the stake back inside it. All six riders pressing the same floor is the rare result.' }),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'Different floors' }), h('th', { text: 'Calm pays' }), h('th', { text: 'Wild pays' }), h('th', { text: 'Lists' }))), h('tbody', {}, rows)),
        h('p', { class: 'muted small', text: 'Calm and Wild have the same return; Wild pays nothing when the elevator makes 4 stops.' }),
        h('p', { class: 'honest', text: `Long-run return is ${pct}%: on average ₿${pct} comes back for every ₿100 wagered, exact over all 262,144 equally likely lists. Any single session swings far from that.` })),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  const hintText = () => `Six riders press one of eight floors each; the number of different floors the elevator stops at pays. ${risk === 'wild' ? 'Wild: 4 stops pay nothing, 1 stop pays ' + fmtX(tables()[1]) + '.' : 'Calm: 4 stops pay ' + fmtX(tables()[4]) + ', 1 stop pays ' + fmtX(tables()[1]) + '.'} A ${pct}% return either way; Space deals.`;
  const hintEl = h('p', { class: 'hint', text: hintText() });
  paint();
  root.append(
    h('section', { class: 'game elevatorstops' },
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
