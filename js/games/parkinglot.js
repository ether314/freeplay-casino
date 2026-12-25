// Parking Lot: six cars arrive one after another at a one-way street with six spots. Each car wants a random spot, drives forward from it to the first free spot and parks, or drives off
// if every spot from its wish to the end is taken. The number of cars turned away pays; a street where every car parks is the commonest result and the busiest streets are rare. Return 96.0000%,
// exact over all 46,656 lists of wishes (tools/simulate-parkinglot.mjs). Shared with the player-favored Boost (js/games/parkinglot-boost.js). The player picks Calm or Wild: two pay tables.
import { h, fmt, sleep, toast, reducedMotion, modal, onSpace } from '../ui.js';
import { coinShower, winBanner as fxBanner } from '../fx.js';
const winBanner = (title, amount, tone = null, sub = null) => fxBanner(title, amount, tone, sub, 'numbers'); // the numbers family's banner colour, whatever screen is open
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { owedRound } from './owed.js';
import { SPOTS, CARS, LISTS, COUNTS, PAYS, WILD_PAYS, park, returnFor } from './parkinglot-math.js';
import { needStyle } from '../style-on-demand.js';

await needStyle('css/parkinglot.css'); // this game's sheet loads with the game, not with every page

const CHIPS = [100, 500, 1000, 5000];
const fmtX = (n) => '×' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
const CAR_COLORS = ['#ffd777', '#7fe0a8', '#86bdff', '#ff8b95', '#d99ad8', '#ffb98a'];

export function mount(root, ctx) {
  return mountPark(root, ctx, { pays: PAYS, wild: WILD_PAYS, title: 'Parking Lot', pct: 96 });
}

/** Shared by Parking Lot (96%) and its Boost (102%): the same street and cars, bigger pays for the busiest streets. */
export function mountPark(root, ctx, { pays: calmPays, wild: wildPays, title, pct }) {
  const { store } = ctx;
  const RISK_KEY = 'freeplay.parkinglot.risk.v1';
  let risk = 'calm'; // calm | wild: two pay tables with the same return, the player's choice
  try { if (localStorage.getItem(RISK_KEY) === 'wild') risk = 'wild'; } catch { /* blocked storage: not remembered */ }
  const tables = () => (risk === 'wild' ? wildPays : calmPays);
  let bet = 500;
  let busy = false;
  let dead = false;
  const owed = owedRound();
  const offSpace = onSpace(() => deal());

  const slots = Array.from({ length: SPOTS }, (_, i) => h('div', { class: 'pkl-slot', 'data-spot': String(i + 1), 'aria-hidden': 'true' }, h('small', { text: String(i + 1) }), h('b', { text: '' })));
  const cars = Array.from({ length: CARS }, (_, i) => h('div', { class: 'pkl-car', 'data-i': String(i), 'aria-hidden': 'true', text: `Car ${i + 1}` }));
  const status = h('div', { class: 'pkl-status', 'aria-hidden': 'true', text: 'Cars: –' });
  const counter = h('div', { class: 'pkl-count', 'aria-hidden': 'true', text: 'Turned away: –' });
  const board = h('div', { class: 'pkl-board', role: 'img', 'aria-label': 'A street with six empty spots and six cars on their way' },
    h('div', { class: 'pkl-street' }, slots), h('div', { class: 'pkl-cars' }, cars), status, counter);
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then send in six cars. The cars turned away pay.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const dealBtn = h('button', { class: 'btn btn-primary big', text: 'Deal', onclick: () => deal() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const riskBtns = [['calm', 'Calm'], ['wild', 'Wild']].map(([id, label]) => h('button', { class: 'pkl-riskbtn', role: 'radio', 'data-risk': id, 'aria-checked': risk === id ? 'true' : 'false', text: label, onclick: () => pickRisk(id) }));
  const riskRow = h('div', { class: 'pkl-risk', role: 'radiogroup', 'aria-label': 'Pay table' }, riskBtns);
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  const clearBoard = () => {
    slots.forEach((sl) => { sl.className = 'pkl-slot'; sl.querySelector('b').textContent = ''; delete sl.dataset.car; });
    cars.forEach((c, i) => { c.className = 'pkl-car'; c.textContent = `Car ${i + 1}`; delete c.dataset.wish; delete c.dataset.spot; });
    status.textContent = 'Cars: –';
    counter.textContent = 'Turned away: –';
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
    message.textContent = 'Cars arriving…';
    board.classList.remove('done');
    ['wishes', 'spots', 'turned'].forEach((k) => delete board.dataset[k]);
    clearBoard();
    const wishes = Array.from({ length: CARS }, () => randInt(SPOTS));
    const { spots, turned } = park(wishes);
    const pays = tables();
    const ret = returnFor(stake, wishes, pays);
    owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); });
    for (let i = 0; i < CARS; i++) {
      await sleep(reducedMotion() ? 0 : store.turboOn() ? 80 : 560);
      if (dead) return;
      cars.forEach((c) => c.classList.remove('now'));
      const c = cars[i];
      c.classList.add('now');
      c.dataset.wish = String(wishes[i] + 1);
      c.dataset.spot = String(spots[i] + 1);
      if (spots[i] >= 0) {
        c.textContent = `Car ${i + 1}: wants ${wishes[i] + 1}, parks ${spots[i] + 1}`;
        c.classList.add('parked');
        const sl = slots[spots[i]];
        sl.classList.add('full');
        sl.dataset.car = String(i + 1);
        sl.style.setProperty('--car', CAR_COLORS[i]);
        sl.querySelector('b').textContent = String(i + 1);
        status.textContent = wishes[i] === spots[i] ? `Car ${i + 1} gets spot ${spots[i] + 1}` : `Car ${i + 1} wanted ${wishes[i] + 1}, drives on to ${spots[i] + 1}`;
      } else {
        c.textContent = `Car ${i + 1}: wants ${wishes[i] + 1}, no spot`;
        c.classList.add('away');
        status.textContent = `Car ${i + 1} wanted ${wishes[i] + 1}: no free spot, it drives off`;
      }
      counter.textContent = `Turned away: ${spots.slice(0, i + 1).filter((x) => x < 0).length}`;
      sfx('click');
    }
    cars.forEach((c) => c.classList.remove('now'));
    status.textContent = `${CARS - turned} parked`;
    await sleep(reducedMotion() ? 0 : store.turboOn() ? 80 : 280);
    if (dead) return;
    owed.pay();
    board.classList.add('done');
    board.dataset.wishes = wishes.map((w) => w + 1).join('');
    board.dataset.spots = spots.map((x) => (x < 0 ? '-' : x + 1)).join('');
    board.dataset.turned = String(turned);
    board.setAttribute('aria-label', `Six cars wanted spots ${wishes.map((w) => w + 1).join(', ')}. They parked in ${spots.map((x) => (x < 0 ? 'none' : x + 1)).join(', ')}. ${turned} car${turned === 1 ? '' : 's'} turned away.`);
    counter.textContent = `Turned away: ${turned}`;
    const band = turned;
    const pay = pays[band];
    const line = turned === 0 ? 'Every car parked' : `${turned} car${turned === 1 ? '' : 's'} turned away`;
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
      const top = turned >= 3;
      sfx(top ? 'tier' : 'cashout', 3);
      message.className = 'dice-message win';
      message.textContent = `${line}! ${payText}. You win ${fmt(ret - stake)}.`;
      coinShower(top ? 90 : 50);
      if (turned === 5) winBanner('GRIDLOCK', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  function showPaytable() {
    const rows = COUNTS.map((c, t) => h('tr', {}, h('td', { text: t === 0 ? 'None (all park)' : String(t) }), h('td', { text: fmtX(calmPays[t]) }), h('td', { text: wildPays[t] === 0 ? 'Nothing' : fmtX(wildPays[t]) }), h('td', { text: `${c.toLocaleString('en-US')} of ${LISTS.toLocaleString('en-US')}` })));
    modal({
      title: `${title} paytable`,
      body: h('div', { class: 'paytable' },
        h('p', { class: 'muted', text: 'A one-way street has six spots in a row, numbered 1 to 6, and six cars arrive one after another. Each car wants one of the six spots at random: all 46,656 lists of wishes are equally likely. A car drives forward from its wish to the first free spot and parks there; if every spot from its wish to the end is taken it drives off and is turned away. The number of cars turned away pays, as a multiple of your stake with the stake back inside it. In 16,807 of the lists (7 to the 5th power) every car parks.' }),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'Turned away' }), h('th', { text: 'Calm pays' }), h('th', { text: 'Wild pays' }), h('th', { text: 'Lists' }))), h('tbody', {}, rows)),
        h('p', { class: 'muted small', text: 'Calm and Wild have the same return; Wild pays nothing when 0 or 1 cars are turned away.' }),
        h('p', { class: 'honest', text: `Long-run return is ${pct}%: on average ₿${pct} comes back for every ₿100 wagered, exact over all 46,656 equally likely sets of lists. Any single session swings far from that.` })),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  const hintText = () => `Six cars each want a random spot on a one-way street and park at the first free one from there; the cars turned away pay. ${risk === 'wild' ? 'Wild: 0 or 1 turned away pays nothing, 5 pays ' + fmtX(tables()[5]) + '.' : 'Calm: all parked pays ' + fmtX(tables()[0]) + ', 5 turned away pays ' + fmtX(tables()[5]) + '.'} A ${pct}% return either way; Space deals.`;
  const hintEl = h('p', { class: 'hint', text: hintText() });
  clearBoard();
  paint();
  root.append(
    h('section', { class: 'game parkinglot' },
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
