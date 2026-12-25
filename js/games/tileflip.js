// Tile Flip: eight face-down tiles hold four symbols, two of each. Pay the stake, then flip any three tiles. A pair among them pays by its symbol
// (star 5x, crown 2x, gem 1.2x, coin 0.76x, stake back inside); no pair loses. Return 96.0000%, exact (tools/simulate-tileflip.mjs). Which tiles
// you tap cannot change the odds, because the arrangement behind them is shuffled when you deal. Shared with the player-favored Boost
// (js/games/tileflip-boost.js). Leaving mid-round never loses the stake: the round is finished for you and paid.
import { h, fmt, sleep, toast, reducedMotion, modal, onSpace } from '../ui.js';
import { coinShower, winBanner as fxBanner } from '../fx.js';
const winBanner = (title, amount, tone = null, sub = null) => fxBanner(title, amount, tone, sub, 'numbers'); // the numbers family's banner colour, whatever screen is open
import { sfx } from '../audio.js';
import { shuffle } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { SYMBOLS, PAYS, WILD_PAYS, TILES, PICK, ARRANGEMENT, pairOf, returnFor } from './tileflip-math.js';
import { owedRound } from './owed.js';

const CHIPS = [100, 500, 1000, 5000];
const GLYPH = ['★', '♛', '◆', '●'];
const WORD = ['star', 'crown', 'gem', 'coin'];
const fmtX = (n) => '×' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });

export function mount(root, ctx) {
  return mountTiles(root, ctx, { pays: PAYS, wild: WILD_PAYS, title: 'Tile Flip', pct: 96 });
}

/** Shared by Tile Flip (96%) and its Boost (102%): the same board and rule, different pair pays. */
export function mountTiles(root, ctx, { pays: calmPays, wild: wildPays, title, pct }) {
  const { store } = ctx;
  const RISK_KEY = 'freeplay.tileflip.risk.v1';
  let risk = 'calm'; // calm | wild: two pay tables with the same return, the player's choice (locked once a round is dealt)
  try { if (localStorage.getItem(RISK_KEY) === 'wild') risk = 'wild'; } catch { /* blocked storage: not remembered */ }
  const tables = () => (risk === 'wild' ? wildPays : calmPays);
  const payWord = (p) => (p === 0 ? 'nothing' : fmtX(p));
  let bet = 500;
  let busy = false; // a deal or a result is being shown
  const owed = owedRound(); // what a round in flight still owes (js/games/owed.js)
  let dead = false;
  let round = null; // { stake, layout, flipped: [tile indexes], settled }
  const offSpace = onSpace(() => primary());

  const tiles = Array.from({ length: TILES }, (_, i) => h('button', { class: 'tf-tile', 'data-i': String(i), 'aria-label': `Tile ${i + 1}, face down`, disabled: true, onclick: () => flip(i) }, h('span', { class: 'tf-face', 'aria-hidden': 'true', text: '?' })));
  const board = h('div', { class: 'tf-board' }, tiles);
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then deal. Flip any three tiles and look for a pair.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const dealBtn = h('button', { class: 'btn btn-primary big', text: 'Deal', onclick: () => primary() });
  const autoBtn = h('button', { class: 'btn btn-ghost', text: 'Flip for me', onclick: () => autoFlip() });
  autoBtn.hidden = true;
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const riskBtns = [['calm', 'Calm'], ['wild', 'Wild']].map(([id, label]) => h('button', { class: 'tf-riskbtn', role: 'radio', 'data-risk': id, 'aria-checked': risk === id ? 'true' : 'false', text: label, onclick: () => pickRisk(id) }));
  const riskRow = h('div', { class: 'tf-risk', role: 'radiogroup', 'aria-label': 'Pay table' }, riskBtns);
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  const playing = () => !!round && !round.settled;
  function pickRisk(id) {
    if (busy || playing()) return;
    risk = id;
    try { localStorage.setItem(RISK_KEY, id); } catch { /* blocked storage: the choice is just not remembered */ }
    riskBtns.forEach((b) => b.setAttribute('aria-checked', b.dataset.risk === id ? 'true' : 'false'));
    sfx('chip');
    hintEl.textContent = hintText();
  }
  function setBet(v) {
    if (busy || playing()) return;
    bet = Math.max(0, Math.min(v, Math.floor(store.getState().balance / 100) * 100));
    betEl.textContent = fmt(bet);
    paint();
  }
  function paint() {
    const idle = !busy && !playing();
    dealBtn.disabled = !idle || bet < MIN_BET;
    clearBtn.disabled = !idle || bet === 0;
    halfBtn.disabled = !idle || bet < MIN_BET * 2;
    dblBtn.disabled = !idle || bet === 0;
    chipRow.querySelectorAll('button').forEach((b) => (b.disabled = !idle));
    riskBtns.forEach((b) => (b.disabled = !idle));
    autoBtn.hidden = !playing();
    tiles.forEach((t, i) => (t.disabled = !playing() || busy || round.flipped.includes(i)));
  }

  function primary() {
    if (dead || document.querySelector('.modal-backdrop')) return;
    if (!busy && !playing()) deal();
    else if (playing() && !busy) autoFlip();
  }

  function deal() {
    if (busy || playing() || dead) return;
    if (!ctx.ensurePlayable()) return;
    if (bet < MIN_BET) return toast('Pick a bet first.');
    if (!store.placeBet(bet)) return toast('Not enough ₿ for that bet.');
    const layout = shuffle([...ARRANGEMENT]);
    round = { stake: bet, layout, flipped: [], settled: false };
    owed.set(() => finish()); // leaving, or closing the tab, flips the rest and pays
    tiles.forEach((t, i) => { t.className = 'tf-tile'; t.querySelector('.tf-face').textContent = '?'; t.setAttribute('aria-label', `Tile ${i + 1}, face down`); });
    board.classList.remove('done');
    message.className = 'dice-message';
    message.textContent = `Flip ${PICK} tiles: ${PICK} left. A pair pays by its symbol.`;
    sfx('card');
    paint();
  }

  const show = (i, dim) => {
    const s = round.layout[i];
    const t = tiles[i];
    t.classList.add('up', 's' + s);
    if (dim) t.classList.add('dim');
    t.querySelector('.tf-face').textContent = GLYPH[s];
    t.setAttribute('aria-label', `Tile ${i + 1}, ${WORD[s]}`);
  };

  async function flip(i) {
    if (!playing() || busy || round.flipped.includes(i) || dead) return;
    round.flipped.push(i);
    show(i, false);
    sfx('card');
    const left = PICK - round.flipped.length;
    if (left > 0) {
      const syms = round.flipped.map((k) => round.layout[k]);
      message.textContent = pairOf(syms) >= 0 ? `A pair of ${WORD[pairOf(syms)]}s! ${left} left to flip.` : `Flip ${left} more tile${left > 1 ? 's' : ''}.`;
      paint();
      return;
    }
    busy = true;
    paint();
    await sleep(reducedMotion() ? 0 : store.turboOn() ? 120 : 350);
    if (dead) return;
    finish();
    busy = false;
    paint();
  }

  function autoFlip() {
    if (!playing() || busy) return;
    const next = tiles.findIndex((_, i) => !round.flipped.includes(i));
    if (next >= 0) flip(next);
  }

  /** Settle the round: pays the stake back or the pair's pay, shows the other tiles, and writes the result. Safe to call once. */
  function finish() {
    if (!round || round.settled) return;
    while (round.flipped.length < PICK) round.flipped.push(tiles.findIndex((_, i) => !round.flipped.includes(i))); // leaving early: the next tiles are flipped for you
    round.settled = true;
    owed.clear();
    const { stake, layout, flipped } = round;
    const syms = flipped.map((k) => layout[k]);
    const s = pairOf(syms);
    const pays = tables();
    const ret = returnFor(stake, syms, pays);
    if (ret > 0) store.payout(ret);
    store.finishRound();
    if (dead) return;
    flipped.forEach((k) => show(k, false));
    for (let i = 0; i < TILES; i++) if (!flipped.includes(i)) show(i, true);
    flipped.forEach((k) => { if (s >= 0 && layout[k] === s) tiles[k].classList.add('hit'); });
    board.classList.add('done');
    if (s < 0) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = 'No pair among the three. Not this time.';
    } else if (ret < stake) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `A pair of ${WORD[s]}s pays ${payWord(pays[s])}. ${quietLine(ret, stake)}.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `A pair of ${WORD[s]}s pays ${payWord(pays[s])}. ${quietLine(ret, stake)}.`;
    } else {
      sfx(s === 0 ? 'tier' : 'cashout', 3);
      message.className = 'dice-message win';
      message.textContent = `A pair of ${WORD[s]}s pays ${payWord(pays[s])}! You win ${fmt(ret - stake)}.`;
      coinShower(s === 0 ? 90 : 50);
      if (s === 0) winBanner('PAIR OF STARS', ret - stake);
    }
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  function showPaytable() {
    const rows = SYMBOLS.map((_, s) => h('tr', {}, h('td', {}, h('i', { class: 'tf-sym s' + s, text: GLYPH[s] }), ` ${WORD[s]}`), h('td', { text: fmtX(calmPays[s]) }), h('td', { text: wildPays[s] === 0 ? 'Nothing' : fmtX(wildPays[s]) }), h('td', { text: '6 in 56 (10.71%)' })));
    modal({
      title: `${title} paytable`,
      body: h('div', { class: 'paytable' },
        h('p', { class: 'muted', text: 'Eight tiles lie face down: four symbols, two tiles of each, shuffled when you deal. You flip any three. If two of the three show the same symbol, that pair pays by its symbol, as a multiple of your stake with the stake back inside it. With no pair, the stake is lost.' }),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'Pair' }), h('th', { text: 'Calm pays' }), h('th', { text: 'Wild pays' }), h('th', { text: 'Chance' }))), h('tbody', {}, rows)),
        h('p', { class: 'muted small', text: 'A pair shows in 24 of the 56 possible three-tile picks (42.86%). Which tiles you tap changes nothing: the order behind them is random.' }),
        h('p', { class: 'honest', text: `Long-run return is ${pct}%: on average ₿${pct} comes back for every ₿100 wagered, exact over all 56 equally likely picks. Any single session swings far from that.` })),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  const hintText = () => `Eight tiles, four symbols. Flip any three: a pair pays by its symbol. ${risk === 'wild' ? 'Wild: a coin pair pays nothing, a star pair ' + fmtX(tables()[0]) + '.' : 'Calm: a star pair pays ' + fmtX(tables()[0]) + ', a coin pair ' + fmtX(tables()[3]) + '.'} A ${pct}% return either way; Space deals and flips.`;
  const hintEl = h('p', { class: 'hint', text: hintText() });
  paint();
  root.append(
    h('section', { class: 'game tileflip' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: `${pct}% return` }), h('button', { class: 'link', text: 'Paytable', onclick: showPaytable })),
      board,
      message,
      riskRow,
      h('div', { class: 'bj-panel' }, chipRow, h('div', { class: 'bet-line' }, h('span', { class: 'label', text: 'BET' }), betEl, h('div', { class: 'dice-bet-tools' }, halfBtn, dblBtn, clearBtn), dealBtn, autoBtn)),
      hintEl,
    ),
  );
  return {
    unmount() {
      dead = true;
      offSpace();
      owed.close(); // leaving mid-round never loses the stake
    },
  };
}
