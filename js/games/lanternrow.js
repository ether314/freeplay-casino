// Lantern Row: twelve lanterns hang in a row, each lit or dark with equal chance, switched on one at a time. The game finds the longest gap, the most dark lanterns in a row, and outlines it.
// The gap pays by band; a very long dark gap is rare. Return 96.0000%, exact over all 4,096 rows (tools/simulate-lanternrow.mjs). Shared with the player-favored Boost
// (js/games/lanternrow-boost.js). The player picks Calm or Wild: two pay tables, same return.
import { h, fmt, sleep, toast, reducedMotion, modal, onSpace } from '../ui.js';
import { coinShower, winBanner as fxBanner } from '../fx.js';
const winBanner = (title, amount, tone = null, sub = null) => fxBanner(title, amount, tone, sub, 'numbers'); // the numbers family's banner colour, whatever screen is open
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { owedRound } from './owed.js';
import { LANTERNS, ROWS, BANDS, COUNTS, PAYS, WILD_PAYS, longestDark, bandOf, returnFor } from './lanternrow-math.js';
import { needStyle } from '../style-on-demand.js';

await needStyle('css/lanternrow.css'); // this game's sheet loads with the game, not with every page

const CHIPS = [100, 500, 1000, 5000];
const fmtX = (n) => '×' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });

export function mount(root, ctx) {
  return mountLanterns(root, ctx, { pays: PAYS, wild: WILD_PAYS, title: 'Lantern Row', pct: 96 });
}

/** Shared by Lantern Row (96%) and its Boost (102%): the same row, bigger pays for the longest gaps. */
export function mountLanterns(root, ctx, { pays: calmPays, wild: wildPays, title, pct }) {
  const { store } = ctx;
  const RISK_KEY = 'freeplay.lanternrow.risk.v1';
  let risk = 'calm'; // calm | wild: two pay tables with the same return, the player's choice
  try { if (localStorage.getItem(RISK_KEY) === 'wild') risk = 'wild'; } catch { /* blocked storage: not remembered */ }
  const tables = () => (risk === 'wild' ? wildPays : calmPays);
  let bet = 500;
  let busy = false;
  let dead = false;
  const owed = owedRound();
  const offSpace = onSpace(() => deal());

  const tiles = Array.from({ length: LANTERNS }, (_, i) => h('div', { class: 'lnt-lamp empty', 'data-i': String(i), 'aria-hidden': 'true', text: '' }));
  const counter = h('div', { class: 'lnt-count', 'aria-hidden': 'true', text: 'Longest dark gap: –' });
  const board = h('div', { class: 'lnt-board', role: 'img', 'aria-label': 'Twelve lanterns, not lit yet' }, h('div', { class: 'lnt-row' }, tiles), counter);
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then light the lanterns. The longest run of dark ones pays.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const dealBtn = h('button', { class: 'btn btn-primary big', text: 'Deal', onclick: () => deal() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const riskBtns = [['calm', 'Calm'], ['wild', 'Wild']].map(([id, label]) => h('button', { class: 'lnt-riskbtn', role: 'radio', 'data-risk': id, 'aria-checked': risk === id ? 'true' : 'false', text: label, onclick: () => pickRisk(id) }));
  const riskRow = h('div', { class: 'lnt-risk', role: 'radiogroup', 'aria-label': 'Pay table' }, riskBtns);
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  function setLamp(i, on) {
    const t = tiles[i];
    t.className = 'lnt-lamp ' + (on ? 'on' : 'off');
    t.textContent = on ? '●' : '○';
    t.dataset.lit = on ? '1' : '0';
  }
  const clearLamps = () => tiles.forEach((t) => { t.className = 'lnt-lamp empty'; t.textContent = ''; delete t.dataset.lit; });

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
    message.textContent = 'Lighting lanterns…';
    board.classList.remove('done');
    ['row', 'start', 'length'].forEach((k) => delete board.dataset[k]);
    counter.textContent = 'Longest dark gap: –';
    clearLamps();
    const row = Array.from({ length: LANTERNS }, () => randInt(2));
    const pays = tables();
    const ret = returnFor(stake, row, pays);
    owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); });
    for (let i = 0; i < LANTERNS; i++) {
      await sleep(reducedMotion() ? 0 : store.turboOn() ? 25 : 90);
      if (dead) return;
      setLamp(i, row[i] === 1);
      sfx('click');
    }
    await sleep(reducedMotion() ? 0 : store.turboOn() ? 100 : 300);
    if (dead) return;
    const { length, start } = longestDark(row);
    for (let k = 0; k < length; k++) {
      await sleep(reducedMotion() ? 0 : store.turboOn() ? 50 : 140);
      if (dead) return;
      tiles[start + k].classList.add('gap');
      counter.textContent = `Longest dark gap: ${k + 1}`;
      sfx('click');
    }
    await sleep(reducedMotion() ? 0 : store.turboOn() ? 100 : 260);
    if (dead) return;
    owed.pay();
    board.classList.add('done');
    board.dataset.row = row.join('');
    board.dataset.start = String(start);
    board.dataset.length = String(length);
    board.setAttribute('aria-label', `Lanterns ${row.map((v) => (v ? 'lit' : 'dark')).join(', ')}. Longest dark gap ${length}${length ? `, from lantern ${start + 1}` : ''}.`);
    counter.textContent = `Longest dark gap: ${length}`;
    const band = bandOf(length);
    const pay = pays[band];
    const line = length === LANTERNS ? 'Every lantern dark' : length === 0 ? 'Every lantern lit' : `Longest dark gap: ${length}`;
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
      const top = band >= 6;
      sfx(top ? 'tier' : 'cashout', 3);
      message.className = 'dice-message win';
      message.textContent = `${line}! ${payText}. You win ${fmt(ret - stake)}.`;
      coinShower(top ? 90 : 50);
      if (band === 8) winBanner('LONG NIGHT', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  function showPaytable() {
    const rows = BANDS.map((lbl, i) => h('tr', {}, h('td', { text: lbl }), h('td', { text: fmtX(calmPays[i]) }), h('td', { text: wildPays[i] === 0 ? 'Nothing' : fmtX(wildPays[i]) }), h('td', { text: `${COUNTS[i].toLocaleString('en-US')} of ${ROWS.toLocaleString('en-US')}` })));
    modal({
      title: `${title} paytable`,
      body: h('div', { class: 'paytable' },
        h('p', { class: 'muted', text: 'Twelve lanterns hang in a row and each is lit or dark with equal chance: all 4,096 rows are equally likely. The game finds the longest gap, the most dark lanterns in a row (the leftmost if two tie), and outlines it. The length of the gap pays, as a multiple of your stake with the stake back inside it. A row with no dark lantern, or just one gap of 1, is in the first band.' }),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'Dark in a row' }), h('th', { text: 'Calm pays' }), h('th', { text: 'Wild pays' }), h('th', { text: 'Rows' }))), h('tbody', {}, rows)),
        h('p', { class: 'muted small', text: 'Calm and Wild have the same return; Wild pays nothing when the longest dark gap is 2 or 3.' }),
        h('p', { class: 'honest', text: `Long-run return is ${pct}%: on average ₿${pct} comes back for every ₿100 wagered, exact over all 4,096 equally likely rows. Any single session swings far from that.` })),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  const hintText = () => `Twelve lanterns, each lit or dark; the longest run of dark ones pays. ${risk === 'wild' ? 'Wild: a longest gap of 2 or 3 pays nothing, 9 or more pays ' + fmtX(tables()[8]) + '.' : 'Calm: a longest gap of 2 pays ' + fmtX(tables()[1]) + ', 9 or more pays ' + fmtX(tables()[8]) + '.'} A ${pct}% return either way; Space deals.`;
  const hintEl = h('p', { class: 'hint', text: hintText() });
  paint();
  root.append(
    h('section', { class: 'game lanternrow' },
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
