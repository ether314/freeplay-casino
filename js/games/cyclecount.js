// Cycle Count: five tiles numbered 1 to 5 are dealt into five slots. Follow the tiles (slot 1 holds a tile, go to that slot, and so on) and the slots split
// into cycles: chains that loop back. More cycles pays more: 1 cycle 0.2x, 2 cycles 0.4x, 3 cycles 1x, 4 cycles 3x, 5 cycles (every tile in its own slot)
// 25.4x. Return 96.0000%, exact over all 120 arrangements (tools/simulate-cyclecount.mjs). Shared with the player-favored Boost
// (js/games/cyclecount-boost.js). Each cycle is drawn as a colored chain under the slots.
import { h, fmt, sleep, toast, reducedMotion, modal, onSpace } from '../ui.js';
import { coinShower, winBanner as fxBanner } from '../fx.js';
const winBanner = (title, amount, tone = null, sub = null) => fxBanner(title, amount, tone, sub, 'numbers'); // the numbers family's banner colour, whatever screen is open
import { sfx } from '../audio.js';
import { shuffle } from '../rng.js';
import { MIN_BET } from '../store.js';
import { owedRound } from './owed.js';
import { isQuietWin, quietLine } from './playmode.js';
import { SLOTS, ARRANGEMENTS, PAYS, WILD_PAYS, cycleLists, returnFor } from './cyclecount-math.js';
import { needStyle } from '../style-on-demand.js';

await needStyle('css/cyclecount.css'); // this game's sheet loads with the game, not with every page

const CHIPS = [100, 500, 1000, 5000];
const fmtX = (n) => '×' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
const STIRLING = [0, 24, 50, 35, 10, 1]; // arrangements by number of cycles, counted in tools/simulate-cyclecount.mjs

export function mount(root, ctx) {
  return mountCycles(root, ctx, { pays: PAYS, wild: WILD_PAYS, title: 'Cycle Count', pct: 96 });
}

/** Shared by Cycle Count (96%) and its Boost (102%): the same tiles and rule, a bigger five-cycle pay. */
export function mountCycles(root, ctx, { pays: calmPays, wild: wildPays, title, pct }) {
  const { store } = ctx;
  const RISK_KEY = 'freeplay.cyclecount.risk.v1';
  let risk = 'calm'; // calm | wild: two pay tables with the same return, the player's choice
  try { if (localStorage.getItem(RISK_KEY) === 'wild') risk = 'wild'; } catch { /* blocked storage: not remembered */ }
  const tables = () => (risk === 'wild' ? wildPays : calmPays);
  let bet = 500;
  let busy = false;
  let dead = false;
  const offSpace = onSpace(() => deal());
  const owed = owedRound();

  const slotEls = Array.from({ length: SLOTS }, (_, i) => h('div', { class: 'cc-slot', 'aria-hidden': 'true' }, h('small', { text: String(i + 1) }), h('b', { class: 'cc-tile empty', text: '' })));
  const chains = h('div', { class: 'cc-chains', 'aria-hidden': 'true' });
  const board = h('div', { class: 'cc-board', role: 'img', 'aria-label': 'Five slots, not dealt yet' }, h('div', { class: 'cc-slots' }, slotEls), chains);
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then deal five tiles into five slots. More cycles pay more.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const dealBtn = h('button', { class: 'btn btn-primary big', text: 'Deal', onclick: () => deal() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const riskBtns = [['calm', 'Calm'], ['wild', 'Wild']].map(([id, label]) => h('button', { class: 'cc-riskbtn', role: 'radio', 'data-risk': id, 'aria-checked': risk === id ? 'true' : 'false', text: label, onclick: () => pickRisk(id) }));
  const riskRow = h('div', { class: 'cc-risk', role: 'radiogroup', 'aria-label': 'Pay table' }, riskBtns);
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
    chains.replaceChildren();
    slotEls.forEach((s) => { const t = s.querySelector('b'); t.className = 'cc-tile empty'; t.textContent = ''; delete t.dataset.v; });
    const tiles = shuffle([1, 2, 3, 4, 5]);
    const pays = tables();
    const ret = returnFor(stake, tiles, pays);
    owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); }); // drawn: leaving before the reveal ends still settles it
    for (let i = 0; i < SLOTS; i++) {
      await sleep(reducedMotion() ? 0 : store.turboOn() ? 80 : 200);
      if (dead) return;
      const t = slotEls[i].querySelector('b');
      t.className = 'cc-tile';
      t.dataset.v = String(tiles[i]);
      t.textContent = String(tiles[i]);
      sfx('card');
    }
    await sleep(reducedMotion() ? 0 : store.turboOn() ? 100 : 260);
    if (dead) return;
    const lists = cycleLists(tiles);
    const n = lists.length;
    owed.pay();
    // draw each cycle as a chain "1 → 3 → 2 → 1", and tint its tiles the same shade
    lists.forEach((cycle, k) => {
      chains.append(h('span', { class: `cc-chain k${k % 5}`, 'data-len': String(cycle.length), text: cycle.concat(cycle[0]).join(' → ') }));
      cycle.forEach((slot) => slotEls[slot - 1].querySelector('b').classList.add('k' + (k % 5)));
    });
    board.classList.add('done');
    board.dataset.cycles = String(n);
    board.setAttribute('aria-label', `Slots hold ${tiles.join(', ')}. ${n} cycle${n === 1 ? '' : 's'}.`);
    const pay = pays[n];
    const line = `${n} cycle${n === 1 ? '' : 's'}`;
    if (ret < stake) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${line}. ${pay === 0 ? 'Pays nothing' : 'Pays ' + fmtX(pay)}. ${quietLine(ret, stake)}.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${line}. ${pay === 0 ? 'Pays nothing' : 'Pays ' + fmtX(pay)}. ${quietLine(ret, stake)}.`;
    } else {
      sfx(n >= 4 ? 'tier' : 'cashout', 3);
      message.className = 'dice-message win';
      message.textContent = `${line}! Pays ${fmtX(pay)}. You win ${fmt(ret - stake)}.`;
      coinShower(n >= 4 ? 90 : 50);
      if (n >= 4) winBanner(n === 5 ? 'EVERY TILE HOME' : 'FOUR CYCLES', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  function showPaytable() {
    const rows = [5, 4, 3, 2, 1].map((k) => h('tr', {}, h('td', { text: String(k) }), h('td', { text: fmtX(calmPays[k]) }), h('td', { text: wildPays[k] === 0 ? 'Nothing' : fmtX(wildPays[k]) }), h('td', { text: `${STIRLING[k]} of ${ARRANGEMENTS}` })));
    modal({
      title: `${title} paytable`,
      body: h('div', { class: 'paytable' },
        h('p', { class: 'muted', text: 'Five tiles numbered 1 to 5 are dealt into five slots numbered 1 to 5, all 120 arrangements equally likely. Follow the tiles: slot 1 holds a tile, so go to that slot, which holds another tile, and carry on until you are back at slot 1. That loop is a cycle, and every slot belongs to exactly one. A tile in its own slot is a cycle of one. More cycles pay more, as a multiple of your stake with the stake back inside it.' }),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'Cycles' }), h('th', { text: 'Calm pays' }), h('th', { text: 'Wild pays' }), h('th', { text: 'Arrangements' }))), h('tbody', {}, rows)),
        h('p', { class: 'muted small', text: 'Five cycles is every tile in its own slot: 1 arrangement in 120.' }),
        h('p', { class: 'honest', text: `Long-run return is ${pct}%: on average ₿${pct} comes back for every ₿100 wagered, exact over all 120 equally likely arrangements. Any single session swings far from that.` })),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  const hintText = () => `Five tiles in five slots. Follow the tiles to find the loops. ${risk === 'wild' ? 'Wild: 1 or 2 cycles pay nothing, 5 cycles pays ' + fmtX(tables()[5]) + '.' : 'Calm: 1 cycle pays ' + fmtX(tables()[1]) + ', 5 cycles ' + fmtX(tables()[5]) + '.'} A ${pct}% return either way; Space deals.`;
  const hintEl = h('p', { class: 'hint', text: hintText() });
  paint();
  root.append(
    h('section', { class: 'game cyclecount' },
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
