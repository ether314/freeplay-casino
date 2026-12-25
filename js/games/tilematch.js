// Tile Match: eight tiles (four colors, each as a circle and a square); four are drawn, one at a time, and the draw is paid by its color pairs and shape split. Return 96.0000%, exact over all 70 draws
// (tools/simulate-tilematch.mjs). Shared with the player-favored Boost
// (js/games/tilematch-boost.js). The player picks Calm or Wild: two pay tables, same return.
import { h, fmt, sleep, toast, reducedMotion, modal, onSpace } from '../ui.js';
import { coinShower, winBanner as fxBanner } from '../fx.js';
const winBanner = (title, amount, tone = null, sub = null) => fxBanner(title, amount, tone, sub, 'numbers'); // the numbers family's banner colour, whatever screen is open
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { owedRound } from './owed.js';
import { isQuietWin, quietLine } from './playmode.js';
import { DICE, HANDS_TOTAL as ROLLS, HANDS, COUNTS, PAYS, WILD_PAYS, handOf, scoringAt, rollOf, returnFor, colorOf, shapeOf, COLORS, SHAPES } from './tilematch-math.js';

const CHIPS = [100, 500, 1000, 5000];
const fmtX = (n) => '×' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });

export function mount(root, ctx) {
  return mountTiles(root, ctx, { pays: PAYS, wild: WILD_PAYS, title: 'Tile Match', pct: 96 });
}

/** Shared by Tile Match (96%) and its Boost (102%): the same dice, bigger pays for the better hands. */
export function mountTiles(root, ctx, { pays: calmPays, wild: wildPays, title, pct }) {
  const { store } = ctx;
  const RISK_KEY = 'freeplay.tilematch.risk.v1';
  let risk = 'calm'; // calm | wild: two pay tables with the same return, the player's choice
  try { if (localStorage.getItem(RISK_KEY) === 'wild') risk = 'wild'; } catch { /* blocked storage: not remembered */ }
  const tables = () => (risk === 'wild' ? wildPays : calmPays);
  let bet = 500;
  let busy = false;
  let dead = false;
  const offSpace = onSpace(() => deal());
  const owed = owedRound();

  const GLYPH = ['●', '■'];
  const tiles = Array.from({ length: DICE }, (_, i) => h('div', { class: 'tmt-die empty', 'data-i': String(i), 'aria-hidden': 'true' }, h('b', { text: '' }), h('small', { text: '' })));
  const handEl = h('div', { class: 'tmt-hand', 'aria-hidden': 'true', text: 'Draw: –' });
  const board = h('div', { class: 'tmt-board', role: 'img', 'aria-label': 'Eight tiles, none drawn yet' }, h('div', { class: 'tmt-row' }, tiles), handEl);
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then draw four tiles. Color pairs and the shape split pay.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const dealBtn = h('button', { class: 'btn btn-primary big', text: 'Deal', onclick: () => deal() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const riskBtns = [['calm', 'Calm'], ['wild', 'Wild']].map(([id, label]) => h('button', { class: 'tmt-riskbtn', role: 'radio', 'data-risk': id, 'aria-checked': risk === id ? 'true' : 'false', text: label, onclick: () => pickRisk(id) }));
  const riskRow = h('div', { class: 'tmt-risk', role: 'radiogroup', 'aria-label': 'Pay table' }, riskBtns);
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  function show(i, face) {
    const t = tiles[i];
    t.className = 'tmt-die c' + colorOf(face);
    t.querySelector('b').textContent = GLYPH[shapeOf(face)];
    t.querySelector('small').textContent = COLORS[colorOf(face)] + ' ' + SHAPES[shapeOf(face)];
    t.dataset.face = String(face);
  }
  const clearDice = () => { tiles.forEach((t) => { t.className = 'tmt-die empty'; t.querySelector('b').textContent = ''; t.querySelector('small').textContent = ''; delete t.dataset.face; }); handEl.textContent = 'Draw: –'; };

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
    ['roll', 'faces', 'hand', 'lit'].forEach((k) => delete board.dataset[k]);
    clearDice();
    const picks = [];
    while (picks.length < DICE) { const c = randInt(8); if (!picks.includes(c)) picks.push(c); }
    const id = picks.reduce((m, c) => m | (1 << c), 0);
    const dice = rollOf(id);
    const pays = tables();
    const ret = returnFor(stake, id, pays);
    owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); }); // drawn: leaving before the reveal ends still settles it
    for (let i = 0; i < DICE; i++) {
      await sleep(reducedMotion() ? 0 : store.turboOn() ? 40 : 300);
      if (dead) return;
      show(i, dice[i]);
      if (!reducedMotion() && !store.turboOn()) sfx('tick');
    }
    await sleep(reducedMotion() ? 0 : store.turboOn() ? 100 : 320);
    if (dead) return;
    const hand = handOf(dice);
    const lit = scoringAt(dice);
    for (const i of lit) tiles[i].classList.add('scoring');
    handEl.textContent = `Draw: ${HANDS[hand]}`;
    await sleep(reducedMotion() ? 0 : store.turboOn() ? 80 : 260);
    if (dead) return;
    owed.pay();
    board.classList.add('done');
    board.dataset.roll = String(id);
    board.dataset.faces = dice.join('');
    board.dataset.hand = String(hand);
    board.dataset.lit = lit.join(',');
    board.setAttribute('aria-label', `Dice ${dice.join(', ')}: ${HANDS[hand]}.`);
    const band = hand;
    const pay = pays[band];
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
      const top = hand === 0 || hand === 3;
      sfx(top ? 'tier' : 'cashout', 3);
      message.className = 'dice-message win';
      message.textContent = `${line}! ${payText}. You win ${fmt(ret - stake)}.`;
      coinShower(top ? 90 : 50);
      if (hand === 3) winBanner('FOUR COLORS, ONE SHAPE', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  function showPaytable() {
    const rows = HANDS.map((lbl, i) => h('tr', {}, h('td', { text: lbl }), h('td', { text: fmtX(calmPays[i]) }), h('td', { text: wildPays[i] === 0 ? 'Nothing' : fmtX(wildPays[i]) }), h('td', { text: `${COUNTS[i].toLocaleString('en-US')} of ${ROLLS.toLocaleString('en-US')}` })));
    modal({
      title: `${title} paytable`,
      body: h('div', { class: 'paytable' },
        h('p', { class: 'muted', text: 'Eight tiles (red, blue, green and gold, each as a circle and a square) are in the bag and four are drawn: all 70 draws are equally likely. The draw pays by its color pairs and its split of circles and squares, as a multiple of your stake with the stake back inside it: two color pairs, one color pair (with 3 of one shape and 1 of the other, or 2 and 2), or all four colors (all one shape, 3 and 1, or 2 and 2). The tiles that make the pairs, or the odd one out, are lit.' }),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'Draw' }), h('th', { text: 'Calm pays' }), h('th', { text: 'Wild pays' }), h('th', { text: 'Rolls' }))), h('tbody', {}, rows)),
        h('p', { class: 'muted small', text: 'Calm and Wild have the same return; Wild pays nothing for a color pair with a 3-1 split.' }),
        h('p', { class: 'honest', text: `Long-run return is ${pct}%: on average ₿${pct} comes back for every ₿100 wagered, exact over all 70 equally likely rolls. Any single session swings far from that.` })),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  const hintText = () => `Four tiles from eight, and color pairs and the shape split pay. ${risk === 'wild' ? 'Wild: a color pair with a 3-1 split pays nothing, four colors of one shape pay ' + fmtX(tables()[3]) + '.' : 'Calm: two color pairs pay ' + fmtX(tables()[0]) + ', four colors of one shape pay ' + fmtX(tables()[3]) + '.'} A ${pct}% return either way; Space deals.`;
  const hintEl = h('p', { class: 'hint', text: hintText() });
  paint();
  root.append(
    h('section', { class: 'game tilematch' + (pct > 96 ? ' is-boost' : '') },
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
