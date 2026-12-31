// Lucky Five: five reels, three paylines. Each line takes the full bet and pays from the left: three or more of one
// symbol in a row. Reel stops are drawn when you spin. Strips and paytable are in lucky5-math.js; tools/simulate-lucky5.mjs
// enumerates all 3,200,000 stops: 96.1906%.
import { h, fmt, sleepHere, toast, reducedMotion, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { STRIP, STOPS, REELS, ROWS, lines, linePay, lineReturn, spinProfit, PAY, BOOST_PAY } from './lucky5-math.js';
import { owedRound } from './owed.js';

const CHIPS = [100, 500, 1000, 5000];
const SPIN_TICKS = 12;
const TICK_MS = 60;
const CELL = 'width:58px;height:58px;display:grid;place-items:center;border-radius:12px;background:#fff8e6;box-shadow:inset 0 0 0 2px #d9b25a;';
const WIN_CELL = 'box-shadow:inset 0 0 0 3px #ffe27a,0 0 14px rgba(255,226,138,.9);';
const symImg = (name) => h('img', { src: `assets/symbols/${name}.svg`, alt: name, draggable: 'false', style: 'width:72%;height:72%' });

/** Shared by Lucky Five (96%) and Lucky Five Boost (102%): same reels and lines, different paytable and labels. */
export function mountLucky5(root, ctx, { pay, title, subtitle, note }) {
  const { store } = ctx;
  let bet = 100;
  let busy = false;
  const owed = owedRound(); // what a round in flight still owes (js/games/owed.js)
  let dead = false;
  const offSpace = onSpace(() => spin());

  // grid[row][reel] holds each cell element; rows are the three paylines.
  const grid = Array.from({ length: ROWS }, () => Array.from({ length: REELS }, () => h('div', { class: 'lk-cell', style: CELL })));
  const gridEl = h('div', { class: 'lk-grid', style: 'display:grid;grid-template-columns:repeat(5,58px);gap:8px;justify-content:center;margin:18px 0' }, grid.flat());
  const message = h('div', { class: 'dice-message', text: 'Set your bet per line, then spin.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const wagerEl = h('span', { class: 'muted small', text: `Three lines: ${fmt(bet * 3)}` });
  const spinBtn = h('button', { class: 'btn btn-primary big', text: 'Spin', onclick: () => spin() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  function setBet(v) {
    if (busy) return;
    bet = Math.max(0, Math.min(v, Math.floor(store.getState().balance / 300) * 100));
    betEl.textContent = fmt(bet);
    wagerEl.textContent = `Three lines: ${fmt(bet * 3)}`;
    paint();
  }

  function paint() {
    spinBtn.disabled = busy || bet < MIN_BET;
    clearBtn.disabled = busy || bet === 0;
    halfBtn.disabled = busy || bet < MIN_BET * 2;
    dblBtn.disabled = busy || bet === 0;
    chipRow.querySelectorAll('button').forEach((b) => (b.disabled = busy));
  }

  const paintSymbols = (syms) => syms.forEach((row, r) => row.forEach((name, i) => grid[r][i].replaceChildren(symImg(name))));

  async function spin() {
    if (busy) return;
    if (!ctx.ensurePlayable()) return;
    if (bet < MIN_BET) return toast('Pick a bet first.');
    const wager = bet * 3;
    if (!store.placeBet(wager)) return toast('Not enough ₿ for that bet.');
    busy = true;
    const stake = bet;
    paint();
    grid.flat().forEach((c) => (c.style.cssText = CELL));
    message.className = 'dice-message';
    message.textContent = 'Spinning…';
    const stops = Array.from({ length: REELS }, () => randInt(STOPS));
    const syms = lines(stops);
    // each line pays its own bet; the round is decided, so leaving while the reels turn pays it (js/games/owed.js)
    const ret = syms.reduce((sum, line) => { const p = linePay(line, pay); return p > 0 ? sum + lineReturn(stake, p) : sum; }, 0);
    owed.set(() => {
      if (ret > 0) store.payout(ret);
      store.finishRound();
    });
    if (!reducedMotion()) {
      for (let t = 0; t < SPIN_TICKS; t++) {
        paintSymbols(Array.from({ length: ROWS }, () => Array.from({ length: REELS }, () => STRIP[randInt(STOPS)])));
        sfx('tick');
        await sleepHere(TICK_MS, () => !dead);
      }
    }
    paintSymbols(syms);
    sfx('spin');

    // A winning line lights up its row.
    let winLines = 0;
    syms.forEach((line, r) => {
      const p = linePay(line, pay);
      if (p > 0) {
        winLines++;
        line.forEach((_, i) => (grid[r][i].style.cssText = CELL + WIN_CELL));
      }
    });
    if (dead) return;
    owed.pay();
    const profit = ret - wager; // net for the spin
    if (winLines === 0) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = 'No line pays this spin. Not this time.';
    } else if (isQuietWin(ret, wager)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${winLines} line${winLines > 1 ? 's' : ''}. ${quietLine(ret, wager)}.`;
    } else {
      sfx('win');
      message.className = 'dice-message win';
      message.textContent = `${winLines} line${winLines > 1 ? 's' : ''} pay! You win ${fmt(profit)}.`;
      if (spinProfit(stops, pay) >= 10) {
        coinShower(90);
        winBanner('LUCKY FIVE', profit);
      }
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 300) * 100));
    paint();
  }

  // A resting layout, so the fifteen cells are not bare cream squares before the first spin (art lane, queue 573 item 160): the first stops, stepping by 7, whose
  // three lines pay nothing in this paytable, so the grid never looks like a win nobody played.
  const restingStops = () => {
    for (let k = 0; k < STOPS; k++) {
      const stops = Array.from({ length: REELS }, (_, i) => (k + i * 7) % STOPS);
      if (lines(stops).every((line) => linePay(line, pay) === 0)) return stops;
    }
    return Array(REELS).fill(0);
  };
  paintSymbols(lines(restingStops()));

  paint();
  root.append(
    h(
      'section',
      { class: 'game lucky5' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: subtitle })),
      gridEl,
      message,
      h('div', { class: 'bj-panel' }, chipRow, h('div', { class: 'bet-line' }, h('span', { class: 'label', text: 'BET PER LINE' }), betEl, h('div', { class: 'dice-bet-tools' }, halfBtn, dblBtn, clearBtn), spinBtn), wagerEl),
      // the pay table: what three, four or five of a symbol from the left pays, to one, on a line's bet
      h('table', {}, // no class: js/theme.js then keeps it light, like the page
        h('caption', { text: 'What a line pays, for the bet on that line' }),
        h('thead', {}, h('tr', {}, ['Symbol', '3 in a row', '4 in a row', '5 in a row'].map((t) => h('th', { scope: 'col', text: t })))),
        h('tbody', {}, Object.entries(pay).map(([name, p]) => h('tr', {}, h('th', { scope: 'row' }, symImg(name)), p.map((v) => h('td', { text: `${v.toLocaleString('en-US')}:1` })))))),
      h('p', { class: 'hint', text: note }),
    ),
  );
  return {
    unmount() {
      dead = true;
      owed.close();
      offSpace();
    },
  };
}

export function mount(root, ctx) {
  return mountLucky5(root, ctx, {
    pay: PAY,
    title: 'Lucky Five',
    subtitle: 'Five reels · three lines · 96.19% return',
    note: 'Five reels, three lines. Each line pays from the left: three or more of one symbol in a row. Each line takes the full bet, so a spin costs three bets. The return is 96.19% on average.',
  });
}
