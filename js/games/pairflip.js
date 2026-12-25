// Pair Flip: twelve face-down tiles hide six symbols, each on two tiles, shuffled every round. Press Deal, choose a mode (flip 2, 3 or 4 tiles), then flip that many tiles yourself. Flip 2 wins if the tiles match
// (pays 10.56x), flip 3 wins if any two match (3.52x), flip 4 wins if you find two pairs (31.68x). Every mode returns 96.0000%, exact whichever tiles you flip (tools/simulate-pairflip.mjs). Shared with the
// player-favored Boost (js/games/pairflip-boost.js). Play money only.
import { h, fmt, sleep, toast, reducedMotion, modal, onSpace } from '../ui.js';
import { coinShower, winBanner as fxBanner } from '../fx.js';
const winBanner = (title, amount, tone = null, sub = null) => fxBanner(title, amount, tone, sub, 'numbers'); // the numbers family's banner colour, whatever screen is open
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { TILES, SYMBOLS, MODES, PAYS, WINS_OF, SUBSETS_OF, wins, returnFor } from './pairflip-math.js';
import { owedRound } from './owed.js';

const CHIPS = [100, 500, 1000, 5000];
const fmtX = (n) => '×' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
const GLYPHS = ['●', '■', '▲', '◆', '✚', '★'];
const NAMES = ['circle', 'square', 'triangle', 'diamond', 'cross', 'star'];
const ODDS = ['1 in 11', '3 in 11', '1 in 33'];

export function mount(root, ctx) {
  return mountPairs(root, ctx, { pays: PAYS, title: 'Pair Flip', pct: 96 });
}

/** Shared by Pair Flip (96%) and its Boost (102%): the same tiles, bigger pays for each mode. */
export function mountPairs(root, ctx, { pays, title, pct }) {
  const { store } = ctx;
  let bet = 500;
  let busy = false; // a round is in play (from Deal to the result)
  let dead = false;
  let phase = 'idle'; // idle | mode | flip | wait
  let round = null; // { stake, layout, mode, flipped }
  const owed = owedRound(); // what a round in flight still owes (js/games/owed.js)
  const owe = (ret) => owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); });
  const offSpace = onSpace(() => { if (phase === 'idle') deal(); });

  const tiles = Array.from({ length: TILES }, (_, i) => h('button', { class: 'pfl-tile', 'data-tile': String(i), 'aria-label': `Tile ${i + 1}, face down`, disabled: true, onclick: () => flip(i) }, h('b', { text: '?' })));
  const modes = MODES.map((k, m) => h('button', { class: 'pfl-mode', 'data-mode': String(m), 'aria-label': `Flip ${k} tiles, wins ${ODDS[m]}, pays ${fmtX(pays[m])}`, disabled: true, onclick: () => chooseMode(m) }, h('b', { text: `Flip ${k}` }), h('small', { text: fmtX(pays[m]) })));
  const board = h('div', { class: 'pfl-board', role: 'group', 'aria-label': 'Twelve face-down tiles' }, h('div', { class: 'pfl-grid' }, tiles), h('div', { class: 'pfl-modes' }, modes));
  const message = h('div', { class: 'dice-message', text: 'Set your stake and press Deal. Then choose how many tiles to flip.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const dealBtn = h('button', { class: 'btn btn-primary big', text: 'Deal', onclick: () => deal() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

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
    modes.forEach((c) => (c.disabled = phase !== 'mode'));
    tiles.forEach((c, i) => (c.disabled = phase !== 'flip' || (round && round.flipped.includes(i))));
  }
  const resetTiles = () => tiles.forEach((c, i) => { c.className = 'pfl-tile'; c.querySelector('b').textContent = '?'; c.setAttribute('aria-label', `Tile ${i + 1}, face down`); });
  const show = (i, sym, cls) => { const c = tiles[i]; c.classList.add('up', 's' + sym); if (cls) c.classList.add(cls); c.querySelector('b').textContent = GLYPHS[sym]; c.setAttribute('aria-label', `Tile ${i + 1}: ${NAMES[sym]}`); };

  function deal() {
    if (busy || dead || phase !== 'idle') return;
    if (!ctx.ensurePlayable()) return;
    if (bet < MIN_BET) return toast('Pick a bet first.');
    if (!store.placeBet(bet)) return toast('Not enough ₿ for that bet.');
    busy = true;
    board.classList.remove('done');
    ['layout', 'mode', 'flipped', 'win'].forEach((k) => delete board.dataset[k]);
    resetTiles();
    modes.forEach((c) => c.classList.remove('picked', 'won', 'lost'));
    // shuffle six symbols twice over onto twelve tiles
    const layout = Array.from({ length: TILES }, (_, i) => Math.floor(i / 2));
    for (let i = TILES - 1; i > 0; i--) { const j = randInt(i + 1); [layout[i], layout[j]] = [layout[j], layout[i]]; }
    round = { stake: bet, layout, mode: -1, flipped: [] };
    owe(round.stake); // nothing is face up yet: leaving gives the stake back
    board.dataset.layout = layout.join('');
    phase = 'mode';
    message.className = 'dice-message';
    message.textContent = 'Twelve tiles are face down. Choose how many to flip: 2, 3 or 4.';
    sfx('click');
    paint();
  }

  function chooseMode(m) {
    if (phase !== 'mode' || dead) return;
    round.mode = m;
    modes[m].classList.add('picked');
    board.dataset.mode = String(MODES[m]);
    phase = 'flip';
    message.textContent = `Flip ${MODES[m]} tiles: tap them one by one. ${m === 0 ? 'Match the two.' : m === 1 ? 'Any two matching wins.' : 'Find two pairs.'}`;
    sfx('click');
    paint();
  }

  async function flip(i) {
    if (phase !== 'flip' || dead || round.flipped.includes(i)) return;
    round.flipped.push(i);
    show(i, round.layout[i], 'chosen');
    sfx('card');
    const need = MODES[round.mode];
    // a tile shows: leaving now takes the other flips in board order (every face-down tile is alike) and pays them, as playing on would
    const picks = [...round.flipped];
    for (let k = 0; picks.length < need; k++) if (!picks.includes(k)) picks.push(k);
    owe(returnFor(round.stake, round.layout, picks, round.mode, pays));
    if (round.flipped.length < need) {
      message.textContent = `${need - round.flipped.length} more to flip.`;
      paint();
      return;
    }
    phase = 'wait';
    paint();
    await sleep(reducedMotion() ? 0 : store.turboOn() ? 80 : 500);
    if (dead) return;
    const { stake, layout, mode, flipped } = round;
    const win = wins(layout, flipped, mode);
    // reveal the rest of the board dimly
    tiles.forEach((c, k) => { if (!flipped.includes(k)) show(k, layout[k], 'rest'); });
    const ret = returnFor(stake, layout, flipped, mode, pays);
    owed.pay();
    board.classList.add('done');
    board.dataset.flipped = flipped.join(',');
    board.dataset.win = win ? '1' : '0';
    modes[mode].classList.add(win ? 'won' : 'lost');
    board.setAttribute('aria-label', `You flipped ${MODES[mode]} tiles: ${win ? 'a win' : 'no win'}.`);
    const payText = win ? 'Pays ' + fmtX(pays[mode]) : 'No prize';
    const line = win ? (mode === 2 ? 'Two pairs' : mode === 1 ? 'A matching pair' : 'A match') : 'No match';
    if (!win) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${line}. ${payText}. ${quietLine(ret, stake)}.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${line}. ${payText}. ${quietLine(ret, stake)}.`;
    } else {
      sfx(mode === 2 ? 'tier' : 'cashout', 3);
      message.className = 'dice-message win';
      message.textContent = `${line}! ${payText}. You win ${fmt(ret - stake)}.`;
      coinShower(mode === 2 ? 90 : 50);
      if (mode === 2) winBanner('TWO PAIRS', ret - stake);
    }
    phase = 'idle';
    busy = false;
    round = null;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  function showPaytable() {
    const rows = MODES.map((k, m) => h('tr', {}, h('td', { text: `Flip ${k}` }), h('td', { text: m === 0 ? 'the two match' : m === 1 ? 'any two of the three match' : 'two pairs' }), h('td', { text: `${WINS_OF[m]} of ${SUBSETS_OF[m]} (${ODDS[m]})` }), h('td', { text: fmtX(pays[m]) })));
    modal({
      title: `${title} paytable`,
      body: h('div', { class: 'paytable' },
        h('p', { class: 'muted', text: 'Twelve tiles lie face down and hide six symbols, each on two tiles, shuffled for every round. You choose a mode, then flip that many tiles. A win pays a multiple of your stake with the stake back inside it. Because the tiles are shuffled, no choice of tiles is better than another: the odds depend only on the mode.' }),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'Mode' }), h('th', { text: 'You win if' }), h('th', { text: 'Choices of tiles' }), h('th', { text: 'Pays' }))), h('tbody', {}, rows)),
        h('p', { class: 'muted small', text: 'Every mode has exactly the same return: the pay is the odds against, times the return.' }),
        h('p', { class: 'honest', text: `Long-run return is ${pct}% whichever mode you choose: on average ₿${pct} comes back for every ₿100 wagered, exact over every choice of tiles. Any single session swings far from that.` })),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  const hintEl = h('p', { class: 'hint', text: `Flip 2 and match them: ${fmtX(pays[0])}. Flip 3 and find a pair: ${fmtX(pays[1])}. Flip 4 and find two pairs: ${fmtX(pays[2])}. A ${pct}% return whichever mode. Space deals.` });
  paint();
  void SYMBOLS;
  root.append(
    h('section', { class: 'game pairflip' + (pct > 96 ? ' is-boost' : '') },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: `${pct}% return` }), h('button', { class: 'link', text: 'Paytable', onclick: showPaytable })),
      board,
      message,
      h('div', { class: 'bj-panel' }, chipRow, h('div', { class: 'bet-line' }, h('span', { class: 'label', text: 'BET' }), betEl, h('div', { class: 'dice-bet-tools' }, halfBtn, dblBtn, clearBtn), dealBtn)),
      hintEl,
    ),
  );
  return {
    unmount() {
      dead = true;
      offSpace();
      // the stake back before the first tile; after that the flips are finished for you and paid
      owed.close();
      round = null;
    },
  };
}
