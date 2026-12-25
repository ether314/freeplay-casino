// Mirror Run: seven symbols (A, B or C, each its own colour and shape) are drawn in a row. The game finds the longest stretch that reads the same forwards and backwards (a mirror run,
// like ABA or CABAC; one symbol alone counts as a run of 1) and lights it gold, the leftmost on a tie. Its length pays; the whole row a mirror is rare and pays most. Return 96.0000%, exact
// over all 2,187 rows (tools/simulate-mirrorrun.mjs). Shared with the player-favored Boost (js/games/mirrorrun-boost.js). The player picks Calm or Wild: two pay tables, same return.
import { h, fmt, sleep, toast, reducedMotion, modal, onSpace } from '../ui.js';
import { coinShower, winBanner as fxBanner } from '../fx.js';
const winBanner = (title, amount, tone = null, sub = null) => fxBanner(title, amount, tone, sub, 'numbers'); // the numbers family's banner colour, whatever screen is open
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { owedRound } from './owed.js';
import { LENGTH, STRINGS, COUNTS, PAYS, WILD_PAYS, longestMirror, returnFor } from './mirrorrun-math.js';
import { needStyle } from '../style-on-demand.js';

await needStyle('css/mirrorrun.css'); // this game's sheet loads with the game, not with every page

const CHIPS = [100, 500, 1000, 5000];
const fmtX = (n) => '×' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
const NAMES = ['A', 'B', 'C'];
const SHAPES = ['●', '▲', '■'];

export function mount(root, ctx) {
  return mountMirror(root, ctx, { pays: PAYS, wild: WILD_PAYS, title: 'Mirror Run', pct: 96 });
}

/** Shared by Mirror Run (96%) and its Boost (102%): the same row, bigger pays for the rarest lengths. */
export function mountMirror(root, ctx, { pays: calmPays, wild: wildPays, title, pct }) {
  const { store } = ctx;
  const RISK_KEY = 'freeplay.mirrorrun.risk.v1';
  let risk = 'calm'; // calm | wild: two pay tables with the same return, the player's choice
  try { if (localStorage.getItem(RISK_KEY) === 'wild') risk = 'wild'; } catch { /* blocked storage: not remembered */ }
  const tables = () => (risk === 'wild' ? wildPays : calmPays);
  let bet = 500;
  let busy = false;
  let dead = false;
  const owed = owedRound();
  const offSpace = onSpace(() => deal());

  const tiles = Array.from({ length: LENGTH }, (_, i) => h('div', { class: 'mr-tile empty', 'data-i': String(i), 'aria-hidden': 'true', text: '' }));
  const counter = h('div', { class: 'mr-count', 'aria-hidden': 'true', text: 'Longest mirror: –' });
  const board = h('div', { class: 'mr-board', role: 'img', 'aria-label': 'Seven symbols, not drawn yet' }, h('div', { class: 'mr-row' }, tiles), counter);
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then draw seven symbols. The longest run that reads the same backwards is lit gold.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const dealBtn = h('button', { class: 'btn btn-primary big', text: 'Deal', onclick: () => deal() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const riskBtns = [['calm', 'Calm'], ['wild', 'Wild']].map(([id, label]) => h('button', { class: 'mr-riskbtn', role: 'radio', 'data-risk': id, 'aria-checked': risk === id ? 'true' : 'false', text: label, onclick: () => pickRisk(id) }));
  const riskRow = h('div', { class: 'mr-risk', role: 'radiogroup', 'aria-label': 'Pay table' }, riskBtns);
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  function setTile(i, sym) {
    const t = tiles[i];
    t.className = 'mr-tile s' + sym;
    t.replaceChildren(NAMES[sym], h('i', { class: 'gs', text: SHAPES[sym] })); // css/shapegemskin.css draws the shape
    t.dataset.sym = NAMES[sym];
  }
  const clearTiles = () => tiles.forEach((t) => { t.className = 'mr-tile empty'; t.textContent = ''; delete t.dataset.sym; });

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
    message.textContent = 'Drawing symbols…';
    board.classList.remove('done');
    ['row', 'start', 'length'].forEach((k) => delete board.dataset[k]);
    counter.textContent = 'Longest mirror: –';
    clearTiles();
    const s = Array.from({ length: LENGTH }, () => randInt(3));
    const pays = tables();
    const ret = returnFor(stake, s, pays);
    owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); });
    for (let i = 0; i < LENGTH; i++) {
      await sleep(reducedMotion() ? 0 : store.turboOn() ? 30 : 90);
      if (dead) return;
      setTile(i, s[i]);
      sfx('click');
    }
    await sleep(reducedMotion() ? 0 : store.turboOn() ? 120 : 320);
    if (dead) return;
    const { length, start } = longestMirror(s);
    // grow the lit run outwards from its middle
    const mid = start + (length - 1) / 2;
    for (let r = (length % 2 ? 0 : 0.5); r <= (length - 1) / 2; r += 1) {
      await sleep(reducedMotion() ? 0 : store.turboOn() ? 70 : 180);
      if (dead) return;
      for (const i of [Math.round(mid - r), Math.round(mid + r)]) tiles[i].classList.add('lit');
      sfx('click');
    }
    await sleep(reducedMotion() ? 0 : store.turboOn() ? 100 : 260);
    if (dead) return;
    owed.pay();
    board.classList.add('done');
    board.dataset.row = s.map((x) => NAMES[x]).join('');
    board.dataset.start = String(start);
    board.dataset.length = String(length);
    board.setAttribute('aria-label', `Row ${board.dataset.row}. Longest mirror run ${length}, ${board.dataset.row.slice(start, start + length)}, starting at symbol ${start + 1}.`);
    counter.textContent = `Longest mirror: ${length}`;
    const pay = pays[length];
    const line = `Longest mirror run: ${length}${length === LENGTH ? ', the whole row' : ''}`;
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
      const top = length >= 7 || length === 1;
      sfx(top ? 'tier' : 'cashout', 3);
      message.className = 'dice-message win';
      message.textContent = `${line}! ${payText}. You win ${fmt(ret - stake)}.`;
      coinShower(top ? 90 : 50);
      if (length === LENGTH) winBanner('PERFECT MIRROR', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  function showPaytable() {
    const rows = COUNTS.map((c, len) => (len === 0 ? null : h('tr', {}, h('td', { text: len === 1 ? '1 (no pair or ABA)' : len === LENGTH ? '7 (whole row)' : String(len) }), h('td', { text: fmtX(calmPays[len]) }), h('td', { text: wildPays[len] === 0 ? 'Nothing' : fmtX(wildPays[len]) }), h('td', { text: `${c.toLocaleString('en-US')} of ${STRINGS.toLocaleString('en-US')}` })))).filter(Boolean);
    modal({
      title: `${title} paytable`,
      body: h('div', { class: 'paytable' },
        h('p', { class: 'muted', text: 'Seven symbols are drawn in a row, each one A, B or C with equal chance: all 2,187 rows are equally likely. A mirror run is a stretch of neighbors that reads the same forwards and backwards, like ABA or CABAC. The game lights the longest one (the leftmost if two tie), and its length pays as a multiple of your stake, with the stake back inside it.' }),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'Longest run' }), h('th', { text: 'Calm pays' }), h('th', { text: 'Wild pays' }), h('th', { text: 'Rows' }))), h('tbody', {}, rows)),
        h('p', { class: 'muted small', text: 'Calm and Wild have the same return; Wild pays nothing when the longest run is 3 or 4.' }),
        h('p', { class: 'honest', text: `Long-run return is ${pct}%: on average ₿${pct} comes back for every ₿100 wagered, exact over all 2,187 equally likely rows. Any single session swings far from that.` })),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  const hintText = () => `Seven symbols in a row; the longest run that reads the same backwards is lit. ${risk === 'wild' ? 'Wild: a longest run of 3 or 4 pays nothing, 7 pays ' + fmtX(tables()[7]) + '.' : 'Calm: a longest run of 1 pays ' + fmtX(tables()[1]) + ', 7 pays ' + fmtX(tables()[7]) + '.'} A ${pct}% return either way; Space deals.`;
  const hintEl = h('p', { class: 'hint', text: hintText() });
  paint();
  root.append(
    h('section', { class: 'game mirrorrun' },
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
