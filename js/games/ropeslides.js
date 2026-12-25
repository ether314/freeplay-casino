// Ropes and Slides: two dice are rolled, one at a time, and the roll is paid by the final square.
// The hand pays; both dice are lit gold. Return 96.0000%, exact over all 36 rolls (tools/simulate-ropeslides.mjs). Shared with the player-favored Boost
// (js/games/ropeslides-boost.js). The player picks Calm or Wild: two pay tables, same return.
import { h, fmt, sleepHere, toast, reducedMotion, modal, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { owedRound } from './owed.js';
import { isQuietWin, quietLine } from './playmode.js';
import { DICE, ROLLS, HANDS, COUNTS, PAYS, WILD_PAYS, handOf, scoringAt, rollOf, returnFor, route, JUMPS, END, SQUARES } from './ropeslides-math.js';
import { needStyle } from '../style-on-demand.js';

await needStyle('css/ropeslides.css'); // this game's sheet loads with the game, not with every page

const CHIPS = [100, 500, 1000, 5000];
const fmtX = (n) => '×' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });

export function mount(root, ctx) {
  return mountSlides(root, ctx, { pays: PAYS, wild: WILD_PAYS, title: 'Ropes and Slides', pct: 96 });
}

/** Shared by Ropes and Slides (96%) and its Boost (102%): the same dice, bigger pays for the better hands. */
export function mountSlides(root, ctx, { pays: calmPays, wild: wildPays, title, pct }) {
  const { store } = ctx;
  const RISK_KEY = 'freeplay.ropeslides.risk.v1';
  let risk = 'calm'; // calm | wild: two pay tables with the same return, the player's choice
  try { if (localStorage.getItem(RISK_KEY) === 'wild') risk = 'wild'; } catch { /* blocked storage: not remembered */ }
  const tables = () => (risk === 'wild' ? wildPays : calmPays);
  let bet = 500;
  let busy = false;
  let dead = false;
  const offSpace = onSpace(() => deal());
  const owed = owedRound();

  const PIPS = ['', '⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
  const squares = Array.from({ length: END + 1 }, (_, i) => h('div', { class: 'rsl-sq' + (i === 0 ? ' start' : '') + (i === END ? ' goal' : ''), 'data-sq': String(i), 'aria-hidden': 'true' }, h('b', { text: String(i) }), h('small', { text: i === 0 ? 'start' : i === END ? 'end' : JUMPS[i] !== undefined ? (JUMPS[i] > i ? '↑' : '↓') + JUMPS[i] : '' })));
  const track = h('div', { class: 'rsl-track', 'aria-hidden': 'true' }, squares);
  const setToken = (sq) => squares.forEach((c, i) => c.classList.toggle('tok', i === sq));
  const tiles = Array.from({ length: DICE }, (_, i) => h('div', { class: 'rsl-die empty', 'data-i': String(i), 'aria-hidden': 'true' }, h('b', { text: '' }), h('small', { text: '' })));
  const handEl = h('div', { class: 'rsl-hand', 'aria-hidden': 'true', text: 'Final square: –' });
  const board = h('div', { class: 'rsl-board', role: 'img', 'aria-label': 'A track of squares 0 to 12 with ropes and slides, no roll yet' }, h('div', { class: 'rsl-row' }, tiles), track, handEl);
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then roll two dice to move the token. The square it ends on pays.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const dealBtn = h('button', { class: 'btn btn-primary big', text: 'Deal', onclick: () => deal() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const riskBtns = [['calm', 'Calm'], ['wild', 'Wild']].map(([id, label]) => h('button', { class: 'rsl-riskbtn', role: 'radio', 'data-risk': id, 'aria-checked': risk === id ? 'true' : 'false', text: label, onclick: () => pickRisk(id) }));
  const riskRow = h('div', { class: 'rsl-risk', role: 'radiogroup', 'aria-label': 'Pay table' }, riskBtns);
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  function show(i, face) {
    const t = tiles[i];
    t.className = 'rsl-die f' + face;
    t.querySelector('b').textContent = PIPS[face];
    t.querySelector('small').textContent = String(face);
    t.dataset.face = String(face);
  }
  const clearDice = () => { tiles.forEach((t) => { t.className = 'rsl-die empty'; t.querySelector('b').textContent = ''; t.querySelector('small').textContent = ''; delete t.dataset.face; }); handEl.textContent = 'Final square: –'; };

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
    ['roll', 'faces', 'hand', 'lit', 'route', 'final'].forEach((k) => delete board.dataset[k]);
    clearDice();
    setToken(0);
    const id = Array.from({ length: DICE }, () => randInt(6)).reduce((acc, d, i) => acc + d * 6 ** i, 0);
    const dice = rollOf(id);
    const pays = tables();
    const ret = returnFor(stake, id, pays);
    owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); }); // drawn: leaving before the reveal ends still settles it
    if (!reducedMotion() && !store.turboOn()) sfx('dice'); // one per throw; in a blur the result's effect plays alone
    for (let i = 0; i < DICE; i++) {
      // the first die waits out the throw effect, so a slide's effect does not land on it
      await sleepHere(reducedMotion() ? 0 : store.turboOn() ? 40 : i === 0 ? 900 : 300, () => !dead);
      if (dead) return;
      show(i, dice[i]);
      const leg = i === 0 ? route(dice).first : route(dice).second;
      setToken(leg.landed);
      if (leg.to !== leg.landed) {
        await sleepHere(reducedMotion() ? 0 : store.turboOn() ? 40 : 300, () => !dead);
        if (dead) return;
        setToken(leg.to);
        if (!reducedMotion() && !store.turboOn()) sfx('tier', 1);
      }
    }
    await sleepHere(reducedMotion() ? 0 : store.turboOn() ? 100 : 320, () => !dead);
    if (dead) return;
    const hand = handOf(dice);
    const lit = scoringAt(dice);
    for (const i of lit) tiles[i].classList.add('scoring');
    handEl.textContent = `Final square: ${SQUARES[hand]}`;
    await sleepHere(reducedMotion() ? 0 : store.turboOn() ? 80 : 260, () => !dead);
    if (dead) return;
    owed.pay();
    board.classList.add('done');
    board.dataset.roll = String(id);
    board.dataset.faces = dice.join('');
    board.dataset.hand = String(hand);
    board.dataset.final = String(SQUARES[hand]);
    board.dataset.route = [route(dice).first.landed, route(dice).first.to, route(dice).second.landed, route(dice).second.to].join(',');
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
      const top = hand >= 5;
      sfx(top ? 'tier' : 'cashout', 3);
      message.className = 'dice-message win';
      message.textContent = `${line}! ${payText}. You win ${fmt(ret - stake)}.`;
      coinShower(top ? 90 : 50);
      if (hand === 6) winBanner('HOME ON THE END SQUARE', ret - stake);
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
        h('p', { class: 'muted', text: 'Two dice are rolled: all 36 rolls are equally likely. A token starts on square 0 of a track of squares 0 to 12 and moves by each of two dice, one after the other, stopping at square 12 at most. Squares 3 and 5 are the foot of a rope that lifts the token to 8 and 10; squares 7 and 11 are the top of a slide that drops it to 2 and 4. The square it ends on after the second die pays, as a multiple of your stake with the stake back inside it. Both dice are lit.' }),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'Final square' }), h('th', { text: 'Calm pays' }), h('th', { text: 'Wild pays' }), h('th', { text: 'Rolls' }))), h('tbody', {}, rows)),
        h('p', { class: 'muted small', text: 'Calm and Wild have the same return; Wild pays nothing when the token ends on square 2 or 4.' }),
        h('p', { class: 'honest', text: `Long-run return is ${pct}%: on average ₿${pct} comes back for every ₿100 wagered, exact over all 36 equally likely rolls. Any single session swings far from that.` })),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  const hintText = () => `A token on a track with ropes and slides, and its final square pays. ${risk === 'wild' ? 'Wild: squares 2 and 4 pay nothing, square 12 pays ' + fmtX(tables()[6]) + '.' : 'Calm: square 12 pays ' + fmtX(tables()[6]) + ', square 2 pays ' + fmtX(tables()[0]) + '.'} A ${pct}% return either way; Space deals.`;
  const hintEl = h('p', { class: 'hint', text: hintText() });
  paint();
  root.append(
    h('section', { class: 'game ropeslides' + (pct > 96 ? ' is-boost' : '') },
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
