// Rolling Die: a die starts with the 1 on top and is rolled six times, each roll one square north, south, west or east at random. After each roll the number on top is noted. The six numbers are
// added; the total is spread around 21 and how far it is from 21 pays, with a far-off total the rare result. Return 96.0000%, exact over all 4,096 roll lists
// (tools/simulate-rollingdie.mjs). Shared with the player-favored Boost (js/games/rollingdie-boost.js). The player picks Calm or Wild: two pay tables, same return.
import { h, fmt, sleepHere, toast, reducedMotion, modal, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { owedRound } from './owed.js';
import { ROLLS, LISTS, MEAN, DIRS, BANDS, COUNTS, PAYS, WILD_PAYS, dirsOf, play, bandOf, returnFor } from './rollingdie-math.js';
import { needStyle } from '../style-on-demand.js';

await needStyle('css/rollingdie.css'); // this game's sheet loads with the game, not with every page

const CHIPS = [100, 500, 1000, 5000];
const fmtX = (n) => '×' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });

export function mount(root, ctx) {
  return mountDie(root, ctx, { pays: PAYS, wild: WILD_PAYS, title: 'Rolling Die', pct: 96 });
}

/** Shared by Rolling Die (96%) and its Boost (102%): the same die, bigger pays for the farthest totals. */
export function mountDie(root, ctx, { pays: calmPays, wild: wildPays, title, pct }) {
  const { store } = ctx;
  const RISK_KEY = 'freeplay.rollingdie.risk.v1';
  let risk = 'calm'; // calm | wild: two pay tables with the same return, the player's choice
  try { if (localStorage.getItem(RISK_KEY) === 'wild') risk = 'wild'; } catch { /* blocked storage: not remembered */ }
  const tables = () => (risk === 'wild' ? wildPays : calmPays);
  let bet = 500;
  let busy = false;
  let dead = false;
  const owed = owedRound();
  const offSpace = onSpace(() => deal());

  const ARROWS = { N: '↑', S: '↓', W: '←', E: '→' };
  const cards = Array.from({ length: ROLLS }, (_, i) => h('div', { class: 'rdl-card empty', 'data-i': String(i), 'aria-hidden': 'true' }, h('small', { text: `Roll ${i + 1}` }), h('span', { class: 'rdl-dir', text: '' }), h('b', { class: 'rdl-top', text: '' })));
  const sumEl = h('div', { class: 'rdl-sum', 'aria-hidden': 'true', text: 'Total: –' });
  const counter = h('div', { class: 'rdl-count', 'aria-hidden': 'true', text: 'Distance from 21: –' });
  const board = h('div', { class: 'rdl-board', role: 'img', 'aria-label': 'A die, not rolled yet' }, h('div', { class: 'rdl-row' }, cards), sumEl, counter);
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then roll the die six times. How far the total is from 21 pays.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const dealBtn = h('button', { class: 'btn btn-primary big', text: 'Deal', onclick: () => deal() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const riskBtns = [['calm', 'Calm'], ['wild', 'Wild']].map(([id, label]) => h('button', { class: 'rdl-riskbtn', role: 'radio', 'data-risk': id, 'aria-checked': risk === id ? 'true' : 'false', text: label, onclick: () => pickRisk(id) }));
  const riskRow = h('div', { class: 'rdl-risk', role: 'radiogroup', 'aria-label': 'Pay table' }, riskBtns);
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  const clearCards = () => {
    cards.forEach((c) => { c.className = 'rdl-card empty'; c.querySelector('.rdl-dir').textContent = ''; c.querySelector('.rdl-top').textContent = ''; delete c.dataset.top; delete c.dataset.dir; });
    sumEl.textContent = 'Total: –';
    counter.textContent = 'Distance from 21: –';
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
    message.textContent = 'Rolling…';
    board.classList.remove('done');
    ['rolls', 'tops', 'sum'].forEach((k) => delete board.dataset[k]);
    clearCards();
    const id = Array.from({ length: ROLLS }, () => randInt(4)).reduce((acc, d, i) => acc | (d << (2 * i)), 0);
    const dirs = dirsOf(id);
    const g = play(dirs);
    const pays = tables();
    const ret = returnFor(stake, id, pays);
    owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); });
    let running = 0;
    for (let i = 0; i < ROLLS; i++) {
      await sleepHere(reducedMotion() ? 0 : store.turboOn() ? 50 : 420, () => !dead);
      if (dead) return;
      const c = cards[i];
      c.className = 'rdl-card';
      c.dataset.dir = DIRS[dirs[i]];
      c.dataset.top = String(g.tops[i]);
      c.querySelector('.rdl-dir').textContent = ARROWS[DIRS[dirs[i]]];
      c.querySelector('.rdl-top').textContent = String(g.tops[i]);
      running += g.tops[i];
      sumEl.textContent = `Total: ${running}`;
      if (!reducedMotion() && !store.turboOn()) sfx('stop');
    }
    await sleepHere(reducedMotion() ? 0 : store.turboOn() ? 100 : 300, () => !dead);
    if (dead) return;
    owed.pay();
    board.classList.add('done');
    const dist = Math.abs(g.sum - MEAN);
    board.dataset.rolls = dirs.map((d) => DIRS[d]).join('');
    board.dataset.tops = g.tops.join('');
    board.dataset.sum = String(g.sum);
    board.dataset.list = String(id);
    board.setAttribute('aria-label', `Rolled ${dirs.map((d) => DIRS[d]).join(' ')}: tops ${g.tops.join(', ')}, total ${g.sum}, ${dist} from 21.`);
    sumEl.textContent = `Total: ${g.sum}`;
    counter.textContent = `Distance from 21: ${dist}`;
    const band = bandOf(g.sum);
    const pay = pays[band];
    const line = `Total ${g.sum}, ${dist === 0 ? 'right on 21' : dist + ' from 21'}`;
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
      if (band === 8) winBanner('FAR OFF', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  function showPaytable() {
    const rows = BANDS.map((lbl, i) => h('tr', {}, h('td', { text: lbl }), h('td', { text: fmtX(calmPays[i]) }), h('td', { text: wildPays[i] === 0 ? 'Nothing' : fmtX(wildPays[i]) }), h('td', { text: `${COUNTS[i].toLocaleString('en-US')} of ${LISTS.toLocaleString('en-US')}` })));
    modal({
      title: `${title} paytable`,
      body: h('div', { class: 'paytable' },
        h('p', { class: 'muted', text: 'A die starts with the 1 on top, the 2 facing north and the 3 facing east. It is rolled six times, each roll one square north, south, west or east with equal chance: all 4,096 roll lists are equally likely. After each roll the number on top is noted, and the six numbers are added. The total, from 9 to 33, centers on 21. How far the total is from 21 pays, as a multiple of your stake with the stake back inside it.' }),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'Total is' }), h('th', { text: 'Calm pays' }), h('th', { text: 'Wild pays' }), h('th', { text: 'Lists' }))), h('tbody', {}, rows)),
        h('p', { class: 'muted small', text: 'Calm and Wild have the same return; Wild pays nothing when the total is 0 or 1 from 21.' }),
        h('p', { class: 'honest', text: `Long-run return is ${pct}%: on average ₿${pct} comes back for every ₿100 wagered, exact over all 4,096 equally likely roll lists. Any single session swings far from that.` })),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  const hintText = () => `A die rolled six times in random directions; the total of the top faces, and how far it is from 21, pays. ${risk === 'wild' ? 'Wild: a total 0 or 1 from 21 pays nothing, 10 or more away pays ' + fmtX(tables()[8]) + '.' : 'Calm: a total right on 21 pays ' + fmtX(tables()[0]) + ', 10 or more away pays ' + fmtX(tables()[8]) + '.'} A ${pct}% return either way; Space deals.`;
  const hintEl = h('p', { class: 'hint', text: hintText() });
  paint();
  root.append(
    h('section', { class: 'game rollingdie' },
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
