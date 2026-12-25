// Scratch Six: a card with six covered cells, each hiding a star, a moon or a sun. Press Deal, then scratch the cells one by one (tap each, or press Space for the next); four or more of the same symbol pay.
// Return 96.0000% for Calm and for Wild, exact over all 729 cards (tools/simulate-scratchsix.mjs). Shared with the player-favored Boost (js/games/scratchsix-boost.js). The player picks Calm or Wild: two pay tables,
// same return. Leaving before any cell is scratched returns the stake; after the first, the card pays as drawn, so a losing card cannot be dropped. Play money only.
import { h, fmt, sleepHere, toast, reducedMotion, modal, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { CELLS, CARDS, HANDS, COUNTS, PAYS, WILD_PAYS, cardOf, handOf, scoringAt, returnFor } from './scratchsix-math.js';
import { owedRound } from './owed.js';

const CHIPS = [100, 500, 1000, 5000];
const fmtX = (n) => '×' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
const GLYPH = ['★', '☾', '☀'];
const NAME = ['star', 'moon', 'sun'];

export function mount(root, ctx) {
  return mountCard(root, ctx, { pays: PAYS, wild: WILD_PAYS, title: 'Scratch Six', pct: 96 });
}

/** Shared by Scratch Six (96%) and its Boost (102%): the same card, bigger pays for the better cards. */
export function mountCard(root, ctx, { pays: calmPays, wild: wildPays, title, pct }) {
  const { store } = ctx;
  const RISK_KEY = 'freeplay.scratchsix.risk.v1';
  let risk = 'calm'; // calm | wild: two pay tables with the same return, the player's choice
  try { if (localStorage.getItem(RISK_KEY) === 'wild') risk = 'wild'; } catch { /* blocked storage: not remembered */ }
  const tables = () => (risk === 'wild' ? wildPays : calmPays);
  let bet = 500;
  let busy = false; // from Deal to the result
  let dead = false;
  let round = null; // { stake, id, cells, open: Set, table }
  const owed = owedRound();
  const owe = (ret) => owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); });
  const offSpace = onSpace(() => { if (!round && !busy) deal(); else if (round) { const i = round.cells.findIndex((_, k) => !round.open.has(k)); if (i >= 0) scratch(i); } });

  const tiles = Array.from({ length: CELLS }, (_, i) => h('button', { class: 'scx-cell covered', 'data-i': String(i), disabled: true, 'aria-label': `Cell ${i + 1}, covered`, onclick: () => scratch(i) }, h('b', { text: '' })));
  const handEl = h('div', { class: 'scx-hand', 'aria-hidden': 'true', text: 'Card: –' });
  const board = h('div', { class: 'scx-board', role: 'group', 'aria-label': 'A scratch card with six covered cells' }, h('div', { class: 'scx-row' }, tiles), handEl);
  const message = h('div', { class: 'dice-message', text: 'Set your stake and press Deal. Then scratch the six cells: four alike or more pays.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const dealBtn = h('button', { class: 'btn btn-primary big', text: 'Deal', onclick: () => deal() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const riskBtns = [['calm', 'Calm'], ['wild', 'Wild']].map(([id, label]) => h('button', { class: 'scx-riskbtn', role: 'radio', 'data-risk': id, 'aria-checked': risk === id ? 'true' : 'false', text: label, onclick: () => pickRisk(id) }));
  const riskRow = h('div', { class: 'scx-risk', role: 'radiogroup', 'aria-label': 'Pay table' }, riskBtns);
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  const clearCells = () => { tiles.forEach((t, i) => { t.className = 'scx-cell covered'; t.querySelector('b').textContent = ''; t.setAttribute('aria-label', `Cell ${i + 1}, covered`); delete t.dataset.symbol; }); handEl.textContent = 'Card: –'; };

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
    tiles.forEach((t, i) => (t.disabled = !(round && !round.open.has(i) && !round.settling)));
  }

  function deal() {
    if (busy || dead || round) return;
    if (!ctx.ensurePlayable()) return;
    if (bet < MIN_BET) return toast('Pick a bet first.');
    if (!store.placeBet(bet)) return toast('Not enough ₿ for that bet.');
    busy = true;
    board.classList.remove('done');
    ['card', 'cells', 'hand', 'lit', 'open'].forEach((k) => delete board.dataset[k]);
    clearCells();
    const id = randInt(CARDS);
    round = { stake: bet, id, cells: cardOf(id), open: new Set(), table: tables(), settling: false };
    owe(round.stake); // nothing is scratched yet: leaving gives the stake back
    board.dataset.card = String(id);
    board.dataset.open = '0';
    message.className = 'dice-message';
    message.textContent = 'Scratch the six cells. Four alike or more pays.';
    sfx('click');
    paint();
  }

  async function scratch(i) {
    if (!round || round.open.has(i) || round.settling || dead) return;
    const sym = round.cells[i];
    round.open.add(i);
    if (round.open.size === 1) owe(returnFor(round.stake, round.id, round.table)); // a cell shows: from now on leaving pays the card
    const t = tiles[i];
    t.className = 'scx-cell s' + sym;
    t.querySelector('b').textContent = GLYPH[sym];
    t.dataset.symbol = String(sym);
    t.setAttribute('aria-label', `Cell ${i + 1}: a ${NAME[sym]}`);
    board.dataset.open = String(round.open.size);
    sfx('click');
    if (round.open.size < CELLS) { message.textContent = `${CELLS - round.open.size} cell${CELLS - round.open.size === 1 ? '' : 's'} left to scratch.`; paint(); return; }
    round.settling = true;
    paint();
    const { stake, id, cells, table } = round;
    await sleepHere(reducedMotion() ? 0 : store.turboOn() ? 60 : 300, () => !dead);
    if (dead) return;
    const hand = handOf(cells);
    const lit = scoringAt(cells);
    for (const k of lit) tiles[k].classList.add('scoring');
    handEl.textContent = `Card: ${HANDS[hand]}`;
    const ret = returnFor(stake, id, table);
    owed.pay();
    board.classList.add('done');
    board.dataset.cells = cells.join('');
    board.dataset.hand = String(hand);
    board.dataset.lit = lit.join(',');
    board.setAttribute('aria-label', `The card: ${cells.map((c) => NAME[c]).join(', ')}: ${HANDS[hand]}.`);
    const pay = table[hand];
    const line = HANDS[hand];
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
      const top = hand >= 2;
      sfx(top ? 'tier' : 'cashout', 3);
      message.className = 'dice-message win';
      message.textContent = `${line}! ${payText}. You win ${fmt(ret - stake)}.`;
      coinShower(top ? 90 : 50);
      if (hand === 3) winBanner('SIX ALIKE', ret - stake);
    }
    busy = false;
    round = null;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  function showPaytable() {
    const rows = HANDS.map((lbl, i) => h('tr', {}, h('td', { text: lbl }), h('td', { text: calmPays[i] === 0 ? 'Nothing' : fmtX(calmPays[i]) }), h('td', { text: wildPays[i] === 0 ? 'Nothing' : fmtX(wildPays[i]) }), h('td', { text: `${COUNTS[i].toLocaleString('en-US')} of ${CARDS}` })));
    modal({
      title: `${title} paytable`,
      body: h('div', { class: 'paytable' },
        h('p', { class: 'muted', text: 'Each of the six cells hides a star, a moon or a sun, all equally likely: all 729 cards are equally likely. Scratch every cell. Four or more of the same symbol pay, as a multiple of your stake with the stake back inside it; the more alike, the more it pays.' }),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'Most alike' }), h('th', { text: 'Calm pays' }), h('th', { text: 'Wild pays' }), h('th', { text: 'Cards' }))), h('tbody', {}, rows)),
        h('p', { class: 'muted small', text: 'Calm and Wild have the same return; Wild pays nothing for four alike.' }),
        h('p', { class: 'honest', text: `Long-run return is ${pct}%: on average ₿${pct} comes back for every ₿100 wagered, exact over all 729 equally likely cards. Any single session swings far from that.` })),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  const hintText = () => `Scratch six cells; four alike or more pays. ${risk === 'wild' ? 'Wild: four alike pays nothing, five pay ' + fmtX(tables()[2]) + ' and six ' + fmtX(tables()[3]) + '.' : 'Calm: four alike pays ' + fmtX(tables()[1]) + ', six ' + fmtX(tables()[3]) + '.'} A ${pct}% return either way. Space deals and scratches.`;
  const hintEl = h('p', { class: 'hint', text: hintText() });
  paint();
  root.append(
    h('section', { class: 'game scratchsix' + (pct > 96 ? ' is-boost' : '') },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: `${pct}% return` }), h('button', { class: 'link', text: 'Paytable', onclick: showPaytable })),
      board,
      message,
      riskRow,
      h('div', { class: 'bj-panel' }, chipRow, h('div', { class: 'bet-line' }, h('span', { class: 'label', text: 'BET' }), betEl, h('div', { class: 'dice-bet-tools' }, halfBtn, dblBtn, clearBtn), dealBtn)),
      hintEl,
    ),
  );
  return {
    unmount() {
      dead = true;
      offSpace();
      // the stake back if nothing was scratched; the card's pay once a cell shows
      owed.close();
      round = null;
    },
  };
}
