// Tug of War: Red and Blue each roll a die in each of four rounds, one round at a time, and the flag moves by Red's roll minus Blue's (toward Red when positive). After four rounds how far the
// flag is from the middle pays; a flag dragged 14 or more steps away is the rare result. Return 96.0000%, exact over all 1,679,616 sets of rolls (tools/simulate-tugofwar.mjs). Shared with the
// player-favored Boost (js/games/tugofwar-boost.js). The player picks Calm or Wild: two pay tables, same return.
import { h, fmt, sleepHere, toast, reducedMotion, modal, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { owedRound } from './owed.js';
import { ROUNDS, SETS, BANDS, COUNTS, PAYS, WILD_PAYS, rollsOf, pull, bandOf, returnFor } from './tugofwar-math.js';
import { needStyle } from '../style-on-demand.js';

await needStyle('css/tugofwar.css'); // this game's sheet loads with the game, not with every page

const CHIPS = [100, 500, 1000, 5000];
const fmtX = (n) => '×' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });

export function mount(root, ctx) {
  return mountTug(root, ctx, { pays: PAYS, wild: WILD_PAYS, title: 'Tug of War', pct: 96 });
}

/** Shared by Tug of War (96%) and its Boost (102%): the same rope, bigger pays for the farthest flags. */
export function mountTug(root, ctx, { pays: calmPays, wild: wildPays, title, pct }) {
  const { store } = ctx;
  const RISK_KEY = 'freeplay.tugofwar.risk.v1';
  let risk = 'calm'; // calm | wild: two pay tables with the same return, the player's choice
  try { if (localStorage.getItem(RISK_KEY) === 'wild') risk = 'wild'; } catch { /* blocked storage: not remembered */ }
  const tables = () => (risk === 'wild' ? wildPays : calmPays);
  let bet = 500;
  let busy = false;
  let dead = false;
  const owed = owedRound();
  const offSpace = onSpace(() => deal());

  const cards = Array.from({ length: ROUNDS }, (_, i) => h('div', { class: 'tgw-card empty', 'data-i': String(i), 'aria-hidden': 'true' }, h('small', { text: `Round ${i + 1}` }), h('span', { class: 'tgw-red', text: '' }), h('span', { class: 'tgw-blue', text: '' }), h('b', { class: 'tgw-move', text: '' })));
  const marker = h('span', { class: 'tgw-flag', text: '⚑' });
  const track = h('div', { class: 'tgw-track', 'aria-hidden': 'true' }, h('span', { class: 'tgw-mid' }), marker);
  const sumEl = h('div', { class: 'tgw-sum', 'aria-hidden': 'true', text: 'Flag: 0' });
  const counter = h('div', { class: 'tgw-count', 'aria-hidden': 'true', text: 'Distance from the middle: –' });
  const board = h('div', { class: 'tgw-board', role: 'img', 'aria-label': 'Red and Blue, a flag in the middle' }, h('div', { class: 'tgw-row' }, cards), track, h('div', { class: 'tgw-ends', 'aria-hidden': 'true' }, h('span', { class: 'b', text: 'Blue' }), h('span', { class: 'r', text: 'Red' })), sumEl, counter);
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then start the tug. How far the flag ends from the middle pays.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const dealBtn = h('button', { class: 'btn btn-primary big', text: 'Deal', onclick: () => deal() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const riskBtns = [['calm', 'Calm'], ['wild', 'Wild']].map(([id, label]) => h('button', { class: 'tgw-riskbtn', role: 'radio', 'data-risk': id, 'aria-checked': risk === id ? 'true' : 'false', text: label, onclick: () => pickRisk(id) }));
  const riskRow = h('div', { class: 'tgw-risk', role: 'radiogroup', 'aria-label': 'Pay table' }, riskBtns);
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  const placeFlag = (pos) => { marker.style.left = `${50 + (Math.max(-20, Math.min(20, pos)) / 20) * 46}%`; };
  const clearCards = () => {
    cards.forEach((c) => { c.className = 'tgw-card empty'; ['.tgw-red', '.tgw-blue', '.tgw-move'].forEach((q) => { c.querySelector(q).textContent = ''; }); delete c.dataset.red; delete c.dataset.blue; });
    placeFlag(0);
    sumEl.textContent = 'Flag: 0';
    counter.textContent = 'Distance from the middle: –';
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
    message.textContent = 'Pulling…';
    board.classList.remove('done');
    ['rolls', 'flag', 'end', 'list'].forEach((k) => delete board.dataset[k]);
    clearCards();
    const id = Array.from({ length: ROUNDS * 2 }, () => randInt(6)).reduce((acc, d, i) => acc + d * 6 ** i, 0);
    const rounds = rollsOf(id);
    const g = pull(rounds);
    const pays = tables();
    const ret = returnFor(stake, id, pays);
    owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); });
    for (let i = 0; i < ROUNDS; i++) {
      await sleepHere(reducedMotion() ? 0 : store.turboOn() ? 50 : 520, () => !dead);
      if (dead) return;
      const c = cards[i];
      const [red, blue] = rounds[i];
      c.className = 'tgw-card';
      c.dataset.red = String(red);
      c.dataset.blue = String(blue);
      c.querySelector('.tgw-red').textContent = `Red ${red}`;
      c.querySelector('.tgw-blue').textContent = `Blue ${blue}`;
      const mv = red - blue;
      c.querySelector('.tgw-move').textContent = mv > 0 ? `+${mv}` : String(mv);
      placeFlag(g.flag[i + 1]);
      sumEl.textContent = `Flag: ${g.flag[i + 1] > 0 ? '+' : ''}${g.flag[i + 1]}`;
      if (!reducedMotion() && !store.turboOn()) sfx('tick');
    }
    await sleepHere(reducedMotion() ? 0 : store.turboOn() ? 100 : 300, () => !dead);
    if (dead) return;
    owed.pay();
    board.classList.add('done');
    const dist = Math.abs(g.end);
    board.dataset.rolls = rounds.map(([r, b]) => `${r}-${b}`).join(' ');
    board.dataset.flag = g.flag.join(',');
    board.dataset.end = String(g.end);
    board.dataset.list = String(id);
    board.setAttribute('aria-label', `Rounds ${rounds.map(([r, b]) => `Red ${r}, Blue ${b}`).join('; ')}. The flag ends ${dist === 0 ? 'in the middle' : dist + ' steps toward ' + (g.end > 0 ? 'Red' : 'Blue')}.`);
    sumEl.textContent = `Flag: ${g.end > 0 ? '+' : ''}${g.end}`;
    counter.textContent = `Distance from the middle: ${dist}`;
    const band = bandOf(g.end);
    const pay = pays[band];
    const line = dist === 0 ? 'The flag ends dead center' : `The flag ends ${dist} toward ${g.end > 0 ? 'Red' : 'Blue'}`;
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
      const top = band >= 8;
      sfx(top ? 'tier' : 'cashout', 3);
      message.className = 'dice-message win';
      message.textContent = `${line}! ${payText}. You win ${fmt(ret - stake)}.`;
      coinShower(top ? 90 : 50);
      if (band === 10) winBanner('RUNAWAY', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  function showPaytable() {
    const rows = BANDS.map((lbl, i) => h('tr', {}, h('td', { text: lbl }), h('td', { text: fmtX(calmPays[i]) }), h('td', { text: wildPays[i] === 0 ? 'Nothing' : fmtX(wildPays[i]) }), h('td', { text: `${COUNTS[i].toLocaleString('en-US')} of ${SETS.toLocaleString('en-US')}` })));
    modal({
      title: `${title} paytable`,
      body: h('div', { class: 'paytable' },
        h('p', { class: 'muted', text: 'Red and Blue each roll one die in each of four rounds: all 1,679,616 sets of eight rolls are equally likely. In a round the flag moves by Red\'s roll minus Blue\'s, toward Red when it is positive and toward Blue when it is negative. After four rounds the flag can be anywhere from 20 steps toward Blue to 20 toward Red. How far it is from the middle pays, as a multiple of your stake with the stake back inside it.' }),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'Flag is' }), h('th', { text: 'Calm pays' }), h('th', { text: 'Wild pays' }), h('th', { text: 'Sets' }))), h('tbody', {}, rows)),
        h('p', { class: 'muted small', text: 'Calm and Wild have the same return; Wild pays nothing when the flag ends dead center.' }),
        h('p', { class: 'honest', text: `Long-run return is ${pct}%: on average ₿${pct} comes back for every ₿100 wagered, exact over all 1,679,616 equally likely sets of rolls. Any single session swings far from that.` })),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  const hintText = () => `Red and Blue roll a die each round and the flag moves by the difference; how far it ends from the middle pays. ${risk === 'wild' ? 'Wild: a dead-center flag pays nothing, 14 or more away pays ' + fmtX(tables()[10]) + '.' : 'Calm: dead center pays ' + fmtX(tables()[0]) + ', 14 or more away pays ' + fmtX(tables()[10]) + '.'} A ${pct}% return either way; Space deals.`;
  const hintEl = h('p', { class: 'hint', text: hintText() });
  paint();
  root.append(
    h('section', { class: 'game tugofwar' },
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
