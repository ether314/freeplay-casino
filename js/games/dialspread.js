// Dial Spread: three dials each show a digit 0 to 9. The spread (highest minus lowest) decides the pay: tight dials and wide dials both pay, the common
// middle spreads pay least. Three equal dials pay 20.7x, spreads of 1 or 9 pay 3x, 2 or 8 pay 1.2x, 3 or 7 pay 0.5x, 4 or 6 pay 0.2x, 5 pays 0.1x. Return 96.0000%,
// exact over all 1,000 outcomes (tools/simulate-dialspread.mjs). Shared with the player-favored Boost (js/games/dialspread-boost.js).
import { h, fmt, sleepHere, toast, reducedMotion, modal, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { owedRound } from './owed.js';
import { isQuietWin, quietLine } from './playmode.js';
import { DIALS, OUTCOMES, PAYS, WILD_PAYS, spread, returnFor } from './dialspread-math.js';

const CHIPS = [100, 500, 1000, 5000];
const fmtX = (n) => '×' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
const COUNTS = [10, 54, 96, 126, 144, 150, 144, 126, 96, 54]; // outcomes by spread, counted in tools/simulate-dialspread.mjs

export function mount(root, ctx) {
  return mountDials(root, ctx, { pays: PAYS, wild: WILD_PAYS, title: 'Dial Spread', pct: 96 });
}

/** Shared by Dial Spread (96%) and its Boost (102%): the same dials and rule, a bigger three-equal pay. */
export function mountDials(root, ctx, { pays: calmPays, wild: wildPays, title, pct }) {
  const { store } = ctx;
  const RISK_KEY = 'freeplay.dialspread.risk.v1';
  let risk = 'calm'; // calm | wild: two pay tables with the same return, the player's choice
  try { if (localStorage.getItem(RISK_KEY) === 'wild') risk = 'wild'; } catch { /* blocked storage: not remembered */ }
  const tables = () => (risk === 'wild' ? wildPays : calmPays);
  let bet = 500;
  let busy = false;
  let dead = false;
  const offSpace = onSpace(() => deal());
  const owed = owedRound();

  const dials = Array.from({ length: DIALS }, () => h('div', { class: 'ds-dial empty', 'aria-hidden': 'true' }, h('b', { text: '' })));
  const cells = Array.from({ length: 10 }, (_, i) => h('div', { class: 'ds-cell', 'data-n': String(i) }, h('span', { text: String(i) })));
  const scale = h('div', { class: 'ds-scale', 'aria-hidden': 'true' }, cells);
  const board = h('div', { class: 'ds-board', role: 'img', 'aria-label': 'Three dials, not spun yet' }, h('div', { class: 'ds-dials' }, dials), scale, h('div', { class: 'ds-note', 'aria-hidden': 'true', text: '' }));
  const note = board.querySelector('.ds-note');
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then spin three dials. Tight or wide spreads pay more.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const dealBtn = h('button', { class: 'btn btn-primary big', text: 'Spin', onclick: () => deal() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const riskBtns = [['calm', 'Calm'], ['wild', 'Wild']].map(([id, label]) => h('button', { class: 'ds-riskbtn', role: 'radio', 'data-risk': id, 'aria-checked': risk === id ? 'true' : 'false', text: label, onclick: () => pickRisk(id) }));
  const riskRow = h('div', { class: 'ds-risk', role: 'radiogroup', 'aria-label': 'Pay table' }, riskBtns);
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
    message.textContent = 'Spinning…';
    board.classList.remove('done');
    note.textContent = '';
    cells.forEach((c) => c.classList.remove('lit', 'span'));
    dials.forEach((d) => { d.className = 'ds-dial empty'; d.querySelector('b').textContent = ''; delete d.dataset.v; });
    const digits = Array.from({ length: DIALS }, () => randInt(10));
    const pays = tables();
    const ret = returnFor(stake, digits, pays);
    owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); }); // drawn: leaving before the reveal ends still settles it
    for (let i = 0; i < DIALS; i++) {
      // a quick roll of random digits, then the dial settles
      if (!reducedMotion()) {
        for (let k = 0; k < 4; k++) {
          dials[i].className = 'ds-dial rolling';
          dials[i].querySelector('b').textContent = String(randInt(10));
          await sleepHere(store.turboOn() ? 40 : 80, () => !dead);
          if (dead) return;
        }
      }
      dials[i].className = 'ds-dial';
      dials[i].dataset.v = String(digits[i]);
      dials[i].querySelector('b').textContent = String(digits[i]);
      sfx('card');
      await sleepHere(reducedMotion() ? 0 : store.turboOn() ? 80 : 180, () => !dead);
      if (dead) return;
    }
    const lo = Math.min(...digits), hi = Math.max(...digits);
    const r = spread(digits);
    owed.pay();
    cells.forEach((c, n) => { if (n >= lo && n <= hi) c.classList.add('span'); if (digits.includes(n)) c.classList.add('lit'); });
    note.textContent = `${hi} − ${lo} = ${r}`;
    board.classList.add('done');
    board.dataset.spread = String(r);
    board.setAttribute('aria-label', `Dials ${digits.join(', ')}. Spread ${r}.`);
    const pay = pays[r];
    const line = `${digits.join(' ')}: spread ${r}`;
    if (ret < stake) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${line}. ${pay === 0 ? 'Pays nothing' : 'Pays ' + fmtX(pay)}. ${quietLine(ret, stake)}.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${line}. ${pay === 0 ? 'Pays nothing' : 'Pays ' + fmtX(pay)}. ${quietLine(ret, stake)}.`;
    } else {
      sfx(r === 0 ? 'tier' : 'cashout', 3);
      message.className = 'dice-message win';
      message.textContent = `${line}! Pays ${fmtX(pay)}. You win ${fmt(ret - stake)}.`;
      coinShower(r === 0 ? 90 : 50);
      if (r === 0) winBanner('THREE ALIKE', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  function showPaytable() {
    const rows = calmPays.map((p, r) => h('tr', {}, h('td', { text: String(r) }), h('td', { text: fmtX(p) }), h('td', { text: wildPays[r] === 0 ? 'Nothing' : fmtX(wildPays[r]) }), h('td', { text: `${COUNTS[r]} of 1,000` })));
    modal({
      title: `${title} paytable`,
      body: h('div', { class: 'paytable' },
        h('p', { class: 'muted', text: 'Three dials each show a digit from 0 to 9, every dial drawn on its own (all 1,000 outcomes equally likely, repeats allowed). The spread is the highest digit minus the lowest, from 0 to 9. The pay depends on the spread, as a multiple of your stake with the stake back inside it. Tight spreads and wide spreads both pay; the common middle ones pay least.' }),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'Spread' }), h('th', { text: 'Calm pays' }), h('th', { text: 'Wild pays' }), h('th', { text: 'Outcomes' }))), h('tbody', {}, rows)),
        h('p', { class: 'muted small', text: 'A spread of 0 is three dials showing the same digit: 10 outcomes in 1,000 (1 in 100).' }),
        h('p', { class: 'honest', text: `Long-run return is ${pct}%: on average ₿${pct} comes back for every ₿100 wagered, exact over all ${OUTCOMES.toLocaleString('en-US')} equally likely outcomes. Any single session swings far from that.` })),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  const hintText = () => `Three dials, digits 0 to 9. The spread is highest minus lowest. ${risk === 'wild' ? 'Wild: spreads 3 to 7 pay nothing, 0 pays ' + fmtX(tables()[0]) + '.' : 'Calm: 0 pays ' + fmtX(tables()[0]) + ', 1 or 9 pays ' + fmtX(tables()[1]) + '.'} A ${pct}% return either way; Space spins.`;
  const hintEl = h('p', { class: 'hint', text: hintText() });
  paint();
  root.append(
    h('section', { class: 'game dialspread' },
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
